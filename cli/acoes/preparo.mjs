// O preparo de uma ação: o que ela lê do projeto e o que ela muda, sem gravar nada no disco. É o `p` que cada ação recebe.
import fs from "node:fs";
import path from "node:path";
import { trabalhoDe } from "../projeto/ciclo.mjs";
import { ehData } from "../projeto/datas.mjs";
import { mesmoId, planDe } from "../projeto/equipes.mjs";
import { abrir, serializar } from "../projeto/ficha.mjs";
import { FORA_DA_EQUIPE } from "../projeto/perfil.mjs";
import { editarTabela, semValor, tabela } from "../projeto/tabela.mjs";
import { tagsEmUso } from "../projeto/tags.mjs";
import { lerTexto } from "../projeto/texto.mjs";
import { arquivosDoItem } from "./documentos.mjs";
import { junta } from "./texto.mjs";
import { IMPEDIDOS } from "./tipos.mjs";
import { TERMINAL } from "../projeto/backlog.mjs";

/** O erro da ação que deixa tudo como estava: o lote e a planilha a pulam, em vez de parar. */
export const NADA_MUDOU = "nada mudou";

export class Preparo {
  /** `dados` é o que a pessoa informou. `textos` (caminho → texto) vale no lugar do arquivo do disco: é como o lote encadeia
   *  as ações, cada uma sobre o que a anterior deixou. `memo` guarda o que já foi lido, para a sonda de muitos itens
   *  seguidos não reler o projeto. */
  constructor(raiz, dados, { usuario, agora = new Date(), textos = {}, mesclados = null, memo = null, equipe = null, exec }) {
    Object.assign(this, { raiz, dados, usuario, agora, textos, mesclados, equipe, exec, memo: memo ?? {} });
    this.hoje = agora.toISOString().slice(0, 10);
    // a pasta da equipe: tudo o que a ação lê e grava fica nela
    this.pasta = this.lembra("#plan", () => planDe(raiz, { equipe }));
    this.arquivoDoBacklog = `${this.pasta}/backlog.md`;
    if (!this.existe(this.arquivoDoBacklog)) throw new Error(`${this.arquivoDoBacklog} não existe`);
    this.backlog = this.ler(this.arquivoDoBacklog);
    // `itens` e `item` são o backlog de antes da ação e não mudam: a mudança vai em `backlog`, por `naLinha` e `editarBacklog`
    this.itens = textos[this.arquivoDoBacklog] === undefined ? this.lembra("#itens", () => tabela(this.backlog, "id")) : tabela(this.backlog, "id");
    this.item = null;
    this.mudanca = { arquivos: {}, remover: [], commit: "", avisos: [] };
  }

  // ---------- a leitura ----------

  lembra(chave, ler) { return (this.memo[chave] ??= ler()); }
  existe(rel) { return fs.existsSync(path.join(this.raiz, rel)); }
  ler(rel) { return this.textos[rel] ?? this.lembra(rel, () => lerTexto(path.join(this.raiz, rel))); }
  /** O arquivo existe no disco, no lote ou no que esta ação já mudou. */
  temTexto(rel) { return this.mudanca.arquivos[rel] !== undefined || this.textos[rel] !== undefined || this.existe(rel); }
  /** O texto com o que esta ação já mudou nele. */
  textoAtual(rel) { return this.mudanca.arquivos[rel] ?? this.ler(rel); }
  /** O id digitado como está no backlog: vale sem contar maiúscula. O que não está lá volta como veio. */
  idDoBacklog(id) { return id ? this.itens.find((l) => mesmoId(l.id, id))?.id ?? id : id; }
  get tagsEmUso() { return tagsEmUso(this.itens); }

  // ---------- o item da ação ----------

  escolherItem(id) {
    this.item = this.itens.find((l) => mesmoId(l.id, id)) ?? null;
    if (!this.item) throw new Error(`${id ?? "o item"} não está no backlog`);
  }
  get terminal() { return TERMINAL.has(this.item.status); }
  get impedido() { return IMPEDIDOS.includes(this.item.status); }
  get naTriagem() { return this.item.status === "nova"; }
  get temFatiaAberta() { return this.itens.some((l) => l.pai === this.item.id && !TERMINAL.has(l.status)); }
  /** O item como as recusas o dizem: `pab-ft-001 (fatia aceita)`. */
  get descricao() { return `${this.item.id} (${this.item.tipo || "sem tipo"} ${this.item.status || "sem status"})`; }

  /** O ciclo onde a tarefa grava: a sprint aberta (scrum) ou o kanban.md (kanban). */
  get ciclo() { return this.lembra("#sprints", () => trabalhoDe(this.raiz, this.hoje, this.pasta))[0] ?? null; }
  get tarefas() { return (this.ciclo?.itens ?? []).filter((x) => x.Item === this.item.id); }
  get tarefasAbertas() { return this.tarefas.filter((x) => !ehData(x.concluida_em)); }
  /** O responsável da tarefa em curso; sem tarefa em curso, o do item. */
  get responsavel() {
    const emCurso = this.tarefasAbertas.find((x) => ehData(x.iniciada_em) && !semValor(x["Responsável"])), doItem = this.item["responsável"];
    return emCurso?.["Responsável"] ?? (semValor(doItem) ? null : doItem);
  }

  // ---------- o que se exige: cada uma lança o motivo da recusa ----------

  exigirAberto() { if (this.terminal) throw new Error(`${this.item.id} está ${this.item.status}`); }
  exigirEquipe() { if (!this.usuario) throw new Error(FORA_DA_EQUIPE); }
  exigirProduto() {
    this.exigirEquipe();
    if (this.usuario.produto !== true) throw new Error("isso é de quem tem produto");
  }
  exigirDesenvolvedor() {
    this.exigirEquipe();
    if (this.usuario.desenvolvedor !== true) throw new Error("isso é de quem é desenvolvedor");
  }
  exigirProdutoOuResponsavel() {
    this.exigirEquipe();
    const dono = this.responsavel;
    if (!this.usuario.produto && dono !== this.usuario.usuario) throw new Error(`isso é de quem tem produto${dono ? ` ou de ${dono}` : ""}`);
  }
  /** A triagem é de qualquer pessoa da equipe, como na sa-triar; depois dela, de quem tem produto ou do responsável. */
  exigirQuemCuidaDoItem() { if (this.naTriagem) this.exigirEquipe(); else this.exigirProdutoOuResponsavel(); }

  // ---------- a mudança ----------

  gravar(rel, texto) { this.mudanca.arquivos[rel] = texto; }
  avisar(aviso) { this.mudanca.avisos.push(aviso); }
  editarBacklog(fn) { this.backlog = editarTabela(this.backlog, "id", fn); }
  /** A linha do item no backlog passa por `fn`, que recebe também as outras. */
  naLinha(fn) { this.editarBacklog((ls) => { fn(ls.find((l) => l.id === this.item.id), ls); }); }
  comentarNaObs(linha, texto) { linha.obs = junta(semValor(linha.obs) ? "" : linha.obs, texto); }

  get documentos() { return (this.caminhos ??= arquivosDoItem(this.raiz, this.item, this.pasta)); }
  /** O texto do documento do item (`ficha`, `epico`, `pitch`, `prd` ou `registro`); nulo se o arquivo não existe. */
  documento(tipo) {
    const f = this.documentos[tipo];
    return f && this.temTexto(f) ? this.textoAtual(f) : null;
  }
  /** Muda só os campos ditos da ficha ou do registro; o campo vazio sai do arquivo. */
  mudarDocumento(tipo, campos) {
    const f = this.documentos[tipo], atual = abrir(f, this.documento(tipo));
    this.gravar(f, serializar(tipo, { ...atual, ...(typeof campos === "function" ? campos(atual) : campos) }));
  }

  /** A mudança pronta: { arquivos: {caminho: texto}, remover: [pastas], commit, avisos }. */
  terminar() {
    if (this.backlog !== this.ler(this.arquivoDoBacklog)) this.gravar(this.arquivoDoBacklog, this.backlog);
    if (!Object.keys(this.mudanca.arquivos).length) throw new Error(NADA_MUDOU);
    return this.mudanca;
  }
}
