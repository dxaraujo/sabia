// A conferência do planejamento da equipe: as regras do backlog.md (skills/sa-triar/references/backlog.md) num lugar só,
// as mesmas que o aplicativo Sabiá usa na carga inicial. `sabia planejamento conferir` mostra tudo; o `sabia gravar commit`
// recusa o que o commit traria de novo. No item encerrado, o campo que falta é aviso: não se inventa dado de trabalho antigo.
import fs from "node:fs";
import path from "node:path";
import { editarTabela } from "./acoes.mjs";
import { idDoNome, mesmoId, partesDoId } from "./equipes.mjs";
import { rastroDe } from "./item.mjs";
import { modoGravado } from "./modo.mjs";
import { lerRoadmap } from "./roadmap.mjs";
import { lerMotivo, lerTexto, semValor, statusColuna, tabela } from "./status.mjs";

const TERMINAIS = ["concluida", "cancelada"];
const FATIA = ["nova", "aceita", "elegivel", "em-andamento", "impedida", ...TERMINAIS];
const STATUS = { "épico": ["a-moldar", "em-especificacao", "fatiado", "impedida", ...TERMINAIS], fatia: FATIA, bug: FATIA,
  "sustentação": ["nova", "em-andamento", "impedida", ...TERMINAIS] };
const SERIES = { "épico": ["ep"], fatia: ["ft"], bug: ["ft"], "sustentação": ["at", "im", "bd", "in", "op", "ex"] };
const COM_TAMANHO = ["aceita", "elegivel", "em-andamento", "concluida"];
const TITULO = 120, MOTIVO = 300;
const ehData = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x ?? "") && !Number.isNaN(Date.parse(x)) && new Date(x).toISOString().startsWith(x);
const min = (x) => String(x ?? "").toLowerCase();

/** Os limites dos acordos; a chave que falta fica com o padrão. A sprint e a reserva só valem no scrum. */
function conferirAcordos(texto) {
  const diz = (campo, motivo) => ({ arquivo: "acordos.json", item: null, campo, motivo, trava: true });
  let a; try { a = JSON.parse(texto); } catch { a = null; }
  if (!a || typeof a !== "object") return [diz(null, "o arquivo não existe ou não pode ser lido")];
  const modo = modoGravado(a), fora = (v, de, ate, passo = 1) => v !== undefined && !(Number.isInteger(v) && v >= de && v <= ate && v % passo === 0);
  return [!modo && diz("modo", "o modo é kanban ou scrum"),
    modo === "scrum" && fora(a.timebox_semanas, 1, 5) && diz("timebox_semanas", "a sprint dura de 1 a 5 semanas"),
    modo === "scrum" && fora(a.reserva_capacidade_pct, 5, 30, 5) && diz("reserva_capacidade_pct", "a reserva de capacidade vai de 5% a 30%, de 5 em 5"),
    fora(a.alertas?.mr_parado_dias, 1, 5) && diz("alertas.mr_parado_dias", "o alerta de MR parado vai de 1 a 5 dias")].filter(Boolean);
}

/** Confere os textos do planejamento. `fontes`: { backlog, equipe, acordos, roadmap, fichas, registros } (os textos, e os nomes dos
 *  arquivos das duas pastas). → [{ arquivo, item, campo, motivo, trava }]. */
export function conferirFontes({ backlog, equipe, acordos, roadmap = "", fichas = [], registros = [] }) {
  const out = conferirAcordos(acordos), linhas = tabela(backlog ?? "", "id");
  let membros = [];
  try { membros = JSON.parse(equipe).membros.map((m) => min(m.usuario)); }
  catch { out.push({ arquivo: "equipe.json", item: null, campo: null, motivo: "o arquivo não existe ou não pode ser lido", trava: true }); }
  const membro = (x) => membros.includes(min(x)), releases = lerRoadmap(roadmap).releases.map((r) => r.release);
  const comFicha = new Set(fichas.map(idDoNome)), comRegistro = new Set(registros.map(idDoNome)), vistos = new Set();
  for (const l of linhas) {
    const id = l.id, status = statusColuna(l.status), encerrado = TERMINAIS.includes(status);
    const diz = (campo, motivo, trava = true) => out.push({ arquivo: "backlog.md", item: id, campo, motivo, trava });
    // o que falta no encerrado é aviso; o valor que não existe na regra trava em qualquer item
    const falta = (campo, motivo) => diz(campo, motivo, !encerrado);
    const partes = partesDoId(id);
    if (!partes) diz("id", "o id está fora do formato");
    if (vistos.has(min(id))) diz("id", "o id está repetido");
    vistos.add(min(id));
    if (semValor(l["título"])) diz("título", "falta o título");
    else if (l["título"].length > TITULO) diz("título", `o título passa de ${TITULO} caracteres`);
    if (!STATUS[l.tipo]) { diz("tipo", `o tipo "${l.tipo ?? ""}" não existe`); continue; }
    if (partes && !SERIES[l.tipo].includes(partes.serie)) diz("tipo", `o tipo "${l.tipo}" não é da série ${partes.serie}`);
    if (!STATUS[l.tipo].includes(status)) diz("status", `o status "${l.status ?? ""}" não existe para ${l.tipo}`);
    if (!semValor(l.prioridade) && l.prioridade !== "crítica") diz("prioridade", "a prioridade é crítica ou vazia");
    if (["fatia", "bug"].includes(l.tipo)) {
      if (!semValor(l.tamanho) && !["P", "M", "G"].includes(l.tamanho)) diz("tamanho", "o tamanho é P, M ou G");
      else if (semValor(l.tamanho) && COM_TAMANHO.includes(status)) falta("tamanho", "falta o tamanho");
    } else if (!semValor(l.tamanho)) falta("tamanho", `${l.tipo} não tem tamanho`);
    if (semValor(l.relator)) falta("relator", "falta quem pediu");
    else if (/^externo:/.test(l.relator)) { if (!l.relator.slice(8).trim()) falta("relator", "diga a área ou o nome depois de externo:"); }
    else if (!membro(l.relator)) falta("relator", `quem pediu (${l.relator}) não está no equipe.json: use um usuario dele ou "externo: <área ou nome>"`);
    if (semValor(l["responsável"])) { if (["em-andamento", "concluida"].includes(status) && l.tipo !== "épico") falta("responsável", "falta o responsável"); }
    else if (!membro(l["responsável"])) falta("responsável", `o responsável (${l["responsável"]}) não está no equipe.json`);
    if (!semValor(l.pai) && !linhas.some((x) => mesmoId(x.id, l.pai) && x.tipo === "épico")) falta("pai", `o pai ${l.pai} não é um épico do backlog`);
    if (!semValor(l.release) && !releases.includes(l.release)) falta("release", `a release ${l.release} não está no roadmap.md`);
    if (!semValor(l.ib) && !/^\d{1,12}$/.test(l.ib)) diz("ib", "o ib é só o número");
    if (semValor(l.entrou_em)) falta("entrou_em", "falta o dia em que entrou no backlog");
    else if (!ehData(l.entrou_em)) diz("entrou_em", "a data de entrada não é AAAA-MM-DD");
    if (!semValor(l.concluida_em) && !ehData(l.concluida_em)) diz("concluida_em", "a data de conclusão não é AAAA-MM-DD");
    else if (status === "concluida" && semValor(l.concluida_em)) falta("concluida_em", "falta o dia da conclusão");
    const m = lerMotivo(l.motivo);
    if ((m?.texto?.length ?? 0) > MOTIVO) diz("motivo", `o motivo passa de ${MOTIVO} caracteres`);
    if (status === "cancelada" && !m?.texto) falta("motivo", "falta o motivo do cancelamento");
    if (status === "impedida") {
      if (!m?.texto) falta("motivo", "falta o motivo do impedimento");
      if (!ehData(m?.desde)) falta("motivo", 'falta o "desde AAAA-MM-DD" do impedimento');
      if (!STATUS[l.tipo].includes(m?.de) || ["impedida", ...TERMINAIS].includes(m?.de)) falta("motivo", 'falta o "de <status anterior>" do impedimento');
    }
    if (["fatia", "bug"].includes(l.tipo) && !comFicha.has(min(id))) falta("ficha", "falta a ficha em fatias/");
    if (l.tipo === "sustentação" && !comRegistro.has(min(id))) falta("registro", "falta o registro em sustentacao/");
  }
  return out;
}

const ler = (f) => { try { return lerTexto(f); } catch { return ""; } };
const nomes = (d) => { try { return fs.readdirSync(d); } catch { return []; } };
/** As fontes como estão na pasta. */
export const fontesDaPasta = (raiz, plan) => ({ backlog: ler(path.join(raiz, plan, "backlog.md")), equipe: ler(path.join(raiz, plan, "equipe.json")),
  acordos: ler(path.join(raiz, plan, "acordos.json")), roadmap: ler(path.join(raiz, plan, "roadmap.md")), fichas: nomes(path.join(raiz, plan, "fatias")), registros: nomes(path.join(raiz, plan, "sustentacao")) });
/** As fontes como estão no último commit; `git(...args)` → { ok, texto }. */
export function fontesDoGit(git, plan, ref = "HEAD") {
  const texto = (f) => { const r = git("show", `${ref}:${plan}/${f}`); return r.ok ? r.texto.replace(/\r\n?/g, "\n") : ""; };
  const pasta = (d) => { const r = git("ls-tree", "--name-only", ref, `${plan}/${d}/`); return r.ok ? r.texto.split("\n").filter(Boolean).map((f) => path.posix.basename(f)) : []; };
  return { backlog: texto("backlog.md"), equipe: texto("equipe.json"), acordos: texto("acordos.json"), roadmap: texto("roadmap.md"), fichas: pasta("fatias"), registros: pasta("sustentacao") };
}

export const linhaDoProblema = (p) => `${p.arquivo}${p.item ? ` · ${p.item}` : ""}: ${p.motivo}`;
const chave = (p) => [p.arquivo, min(p.item), p.campo, p.motivo].join("|");
/** O que trava em `agora` e não estava em `antes`. */
export function problemasNovos(antes, agora) {
  const velhos = new Set(conferirFontes(antes).filter((p) => p.trava).map(chave));
  return conferirFontes(agora).filter((p) => p.trava && !velhos.has(chave(p)));
}

/** O único acerto que não pede decisão: o relator vazio de quem tem `cadastro por <usuario>` na obs é quem cadastrou, a
 *  mesma regra do painel. → { texto, acertos: [{ id, relator }] }. */
export function acertarRelator(backlog) {
  const acertos = [];
  const texto = editarTabela(backlog, "id", (ls, cab) => {
    if (!cab.includes("relator")) return;
    for (const l of ls) {
      const quem = semValor(l.relator) && rastroDe(l.obs).cadastro?.quem;
      if (quem) { l.relator = quem; acertos.push({ id: l.id, relator: quem }); }
    }
  });
  return { texto, acertos };
}

/** `sabia planejamento conferir`, de uma equipe. Com `gravar`, acerta o que não pede decisão, sem commit. */
export function conferirPlanejamento(raiz, eq, { gravar = false } = {}) {
  const plan = eq.planejamento, arquivo = path.join(raiz, plan, "backlog.md");
  const antes = ler(arquivo), { texto, acertos } = antes ? acertarRelator(antes) : { texto: antes, acertos: [] };
  if (gravar && acertos.length) fs.writeFileSync(arquivo, fs.readFileSync(arquivo, "utf8").includes("\r\n") ? texto.replace(/\n/g, "\r\n") : texto);
  const todos = conferirFontes(fontesDaPasta(raiz, plan));
  return { equipe: eq.sigla, certo: !todos.some((p) => p.trava), pendencias: todos.filter((p) => p.trava), avisos: todos.filter((p) => !p.trava), acertos, gravado: gravar && acertos.length > 0 };
}
export function textoDaConferencia(r) {
  const n = r.acertos.length;
  return [...r.pendencias.map((p) => `✗ ${linhaDoProblema(p)}`), ...r.avisos.map((p) => `! ${linhaDoProblema(p)}`),
    ...(n ? [r.gravado ? `✓ quem pediu preenchido com quem cadastrou, sem commit: ${r.acertos.map((a) => a.id).join(", ")}`
      : `→ dá para preencher quem pediu com quem cadastrou (${r.acertos.map((a) => a.id).join(", ")}): sabia planejamento conferir --gravar`] : []),
    r.certo ? `✓ ${r.equipe}: o planejamento está pronto` : `${r.equipe}: ${r.pendencias.length === 1 ? "1 pendência" : `${r.pendencias.length} pendências`} no planejamento`].join("\n");
}
