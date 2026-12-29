// O cadastro comum (`fluxo/cadastro.md`) sem agente: o próximo id da série, a linha no fim do backlog e o corpo mínimo (a
// ficha curta da fatia, do bug e do épico, o registro da sustentação). Quem é da equipe cria.
import path from "node:path";
import { equipeDoCli, proximoId, siglaDe } from "../projeto/equipes.mjs";
import { fichaDaPasta, serializar } from "../projeto/ficha.mjs";
import { celulaDeTags, conferirTags, textoDasPendentes } from "../projeto/tags.mjs";
import { lerTexto, limpo, slugDe } from "../projeto/texto.mjs";
import { releaseDoItem } from "./releases.mjs";
import { comRastro, junta } from "./texto.mjs";
import { TERMINAL } from "../projeto/backlog.mjs";
import { dataReal } from "../projeto/datas.mjs";

const TIPOS = ["fatia", "bug", "épico", "sustentação"];
// as seis categorias da Sustentação: são a série do id
const CATEGORIAS = ["AT", "IM", "BD", "IN", "OP", "EX"];

export const criar = {
  semItem: true,
  conferir(p) { p.exigirEquipe(); },
  mudar(p) {
    const { dados, usuario } = p, tipo = dados.item, titulo = limpo(dados.titulo, 120), pedido = limpo(dados.pedido, 600);
    if (!TIPOS.includes(tipo)) throw new Error("escolha o tipo: fatia, bug, épico ou sustentação");
    if (!titulo) throw new Error("dê um título ao item");
    if (!pedido) throw new Error("descreva o pedido");
    const serie = serieDoId(tipo, dados.categoria), relator = relatorDe(p), { ib, pai, origem, prazo } = vinculosDe(p, tipo), urgencia = urgenciaDe(p, tipo);
    const id = proximoId(p.itens.map((l) => l.id), serie, equipeDoCli(p.raiz, { equipe: p.equipe })?.sigla ?? siglaDe(p.raiz));
    // a tag nova parecida com uma já gravada só entra confirmada
    const { tags, pendentes } = conferirTags(dados.tags, p.tagsEmUso, dados.tags_novas_confirmadas);
    if (pendentes.length) throw new Error(textoDasPendentes(pendentes));
    p.editarBacklog((ls) => [...ls, {
      id, "título": titulo, tipo, status: tipo === "épico" ? "a-moldar" : "nova", prioridade: urgencia.prioridade, pai,
      release: (pai && releaseDoItem(p, pai)) || "",  // com pai, nasce na release do épico
      relator, ib, tags: celulaDeTags(tags), obs: comRastro(junta(origem && `origem ${origem}`, urgencia.marca), "cadastro", usuario.usuario, p.hoje), entrou_em: p.hoje,
    }]);
    // a linha do backlog vai primeiro no commit; depois, o documento do item
    p.gravar(p.arquivoDoBacklog, p.backlog);
    const doc = documentoNovo(p, { id, tipo, titulo, pedido, pai, relator, prazo });
    if (p.existe(doc.arquivo)) throw new Error(`${doc.arquivo} já existe`);
    p.gravar(doc.arquivo, doc.texto);
    p.mudanca.id = id;
    p.avisar(tipo === "sustentação" ? `${id} já está na fila da sa-atender` : tipo === "épico" ? `${id} entra a moldar: o pitch é da sa-refinar.moldar` : `${id} entra como nova: a triagem é da sa-triar`);
    if (urgencia.aviso) p.avisar(`${id} ${urgencia.aviso}`);
    return `backlog: cadastro ${id}`;
  },
};

function serieDoId(tipo, categoria) {
  if (tipo === "épico") return "EP";
  if (tipo !== "sustentação") return "FT";
  if (!CATEGORIAS.includes(String(categoria ?? ""))) throw new Error(`a categoria da sustentação é uma de ${CATEGORIAS.join(", ")}`);
  return categoria;
}

/** Quem pediu: vazio é quem cadastra; senão, um usuario do equipe.json ou `externo: <área ou nome>`. */
function relatorDe(p) {
  const quem = limpo(p.dados.quem, 80), externo = quem.match(/^externo\s*:\s*(.*)$/i);
  if (externo) {
    if (!externo[1].trim()) throw new Error("diga de onde vem o pedido externo: externo: <área ou nome>");
    return `externo: ${externo[1].trim()}`;
  }
  if (!quem || quem === p.usuario.usuario) return p.usuario.usuario;
  let membros = [];
  try { membros = JSON.parse(lerTexto(path.join(p.raiz, p.pasta, "equipe.json"))).membros.filter((m) => m.ativo !== false).map((m) => m.usuario); } catch { /* sem equipe.json, ninguém mais é da equipe */ }
  if (!membros.includes(quem)) throw new Error(`${quem} não é da equipe: quem pediu é um usuario do equipe.json ou externo: <área ou nome>`);
  return quem;
}

/** Os campos opcionais: o nº no EWM, o épico pai (fatia e bug, só épico aberto), o item de origem e o prazo (sustentação). */
function vinculosDe(p, tipo) {
  const { dados, itens } = p, ib = limpo(dados.ib, 20), pai = p.idDoBacklog(limpo(dados.pai, 20)), origem = p.idDoBacklog(limpo(dados.origem, 20)), prazo = limpo(dados.prazo, 10);
  if (ib && !/^\d{1,12}$/.test(ib)) throw new Error("o nº no EWM (IB) é só o número");
  const mesmoIb = ib && itens.find((l) => l.ib === ib && !TERMINAL.has(l.status));
  if (mesmoIb) throw new Error(`o IB ${ib} já está no ${mesmoIb.id}, aberto: é o mesmo item?`);
  if (pai) {
    if (tipo !== "fatia" && tipo !== "bug") throw new Error("só fatia e bug têm épico pai");
    const epico = itens.find((l) => l.id === pai);
    if (epico?.tipo !== "épico") throw new Error(`${pai} não é um épico do backlog`);
    if (TERMINAL.has(epico.status)) throw new Error(`o épico ${pai} está ${epico.status}: o pai é um épico aberto`);
  }
  if (origem && !itens.some((l) => l.id === origem)) throw new Error(`${origem} não está no backlog`);
  if (prazo && tipo !== "sustentação") throw new Error("só a sustentação tem prazo");
  if (prazo && !dataReal(prazo)) throw new Error("o prazo é uma data (AAAA-MM-DD)");
  return { ib, pai, origem, prazo };
}

/** Quem tem produto grava a prioridade crítica direto; quem não tem deixa o pedido marcado na obs, e a triagem decide. */
function urgenciaDe({ dados, usuario }, tipo) {
  if (dados.urgente !== true) return { prioridade: "", marca: "", aviso: null };
  const porque = limpo(dados.porque, 200);
  if (tipo === "épico") throw new Error("o épico não é urgente: a urgência é de fatia, bug ou sustentação");
  if (!porque) throw new Error("diga por que é urgente");
  return usuario.produto
    ? { prioridade: "crítica", marca: `urgente: ${porque}`, aviso: "entra urgente (prioridade crítica): a política do acordos.json deixa puxar acima do WIP" }
    : { prioridade: "", marca: `pedido como urgente por ${usuario.usuario}: ${porque}`, aviso: "entra pedido como urgente: quem tem produto confirma na triagem" };
}

function documentoNovo({ dados, pasta }, { id, tipo, titulo, pedido, pai, relator, prazo }) {
  const esperado = limpo(dados.esperado, 300), passos = limpo(dados.passos, 300), origem = limpo(dados.origem_pedido, 120), nome = `${id}-${slugDe(titulo)}.json`;
  if (tipo !== "bug" && (esperado || passos)) throw new Error("esperado e passos são do bug");
  if (tipo !== "sustentação" && origem) throw new Error("a origem do pedido é da sustentação");
  if (tipo === "épico") return { arquivo: fichaDaPasta(`${pasta}/epicos/${id}-${slugDe(titulo)}`), texto: serializar("epico", { id, titulo, pedido }) };
  if (tipo === "sustentação") return { arquivo: `${pasta}/sustentacao/${nome}`, texto: serializar("registro", { id, titulo, origem, pedido_por: relator, prazo, pedido }) };
  // o `passos` do quadro é uma linha só: "1. abrir 2. salvar" vira um passo por número
  const lista = passos.split(/(?:^|\s)\d+[.)]\s+/).map((x) => x.trim()).filter(Boolean);
  const corpo = tipo === "bug" ? { passos: lista, atual: pedido, esperado, reproduzido: "detalhe insuficiente" } : { pedido };
  return { arquivo: fichaDaPasta(`${pasta}/fatias/${id}-${slugDe(titulo)}`), texto: serializar("ficha", { id, titulo, tipo, pai, ...corpo }) };
}

