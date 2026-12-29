// A atualização dos arquivos do projeto: de qualquer versão direto ao formato de hoje. Cada acerto reconhece o que está diferente, converte
// o que é mecânico e devolve o que mudou. A ordem é a da dependência entre eles, não a das versões. Só o `sabia atualizar` usa esta pasta:
// nada do uso diário importa daqui. O que sai do Sabiá sem mudar arquivo se declara no impactos.json, na versão em que saiu.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { numerarMigracao } from "../conferencia/conferencia.mjs";
import { AGENTES_JSON, PLANEJAMENTO, lerEquipes } from "../projeto/equipes.mjs";
import { itensDoBacklog } from "../calculo/roadmap.mjs";
import { migrarCfg } from "./agentes.mjs";
import { acertarTamanhos, gravarModo, modoAMigrar } from "./acordos.mjs";
import { converterDocumentos } from "./documentos.mjs";
import { acertarEpicos, requisitosSoNoPrd } from "./epicos.mjs";
import { acertarAdrs, acertarIds } from "./ids.mjs";
import { acertarExemplos, branchesPorAtualizar, requisitosEmDocs } from "./projeto.mjs";
import { acertarPassos, copiasDePassoJuntado } from "./passos.mjs";
import { cenariosEmGherkin, ctComTresDigitos } from "./cenarios.mjs";
import { acertarRelator, colunasDeId, completarColunas, renomearCenarios } from "./planejamento.mjs";
import { porLevar } from "./requisitos.mjs";
import { pastasDasFatias } from "./pastas-das-fatias.mjs";
import { acertarToolkits, trazerToolkits } from "./toolkits.mjs";
import { preencherDependes, releasesParaColuna, tabelaParaSecoes } from "./roadmap.mjs";
import { comFimDeLinha, lerTexto, plural } from "../projeto/texto.mjs";
import { versaoMenor } from "../projeto/framework.mjs";
import { lerRoadmap, releasesDosItens } from "../projeto/releases.mjs";

const regravar = (f, texto) => fs.writeFileSync(f, comFimDeLinha(texto, fs.readFileSync(f, "utf8")));
/** O backlog e o roadmap de uma equipe, quando ela tem os dois. */
function osDois(raiz, eq) {
  const [B, R] = ["backlog.md", "roadmap.md"].map((f) => path.join(raiz, eq.planejamento, f));
  return fs.existsSync(B) && fs.existsSync(R) ? { B, R } : null;
}

/** Os acertos de cada equipe, na ordem. `impacto` é o que a pessoa lê antes do sim; `acertar(raiz, equipe, escolhas)` grava e devolve
 *  as linhas do que mudou (nenhuma: o projeto já está certo). */
const ACERTOS = [
  { impacto: "Todo id leva a sigla da equipe (FT-031 → pab-ft-031): nos arquivos do Sabiá, no nome deles e nas marcas CT-nn dos testes. Os commits, os MRs antigos e os títulos no ELM ficam como estão; a branch aberta, você renomeia.",
    acertar: acertarIds },
  { impacto: "O ADR leva a sigla da equipe no nome.", acertar: acertarAdrs },
  { impacto: "O acordos.json diz o modo (kanban ou scrum) e o escopo (aberto ou fechado) da equipe.",
    acertar(raiz, eq, { modos = {} }) {
      return modoAMigrar(raiz, [eq]).map((m) => {
        const modo = m.modo ?? modos[eq.sigla] ?? "kanban";
        gravarModo(raiz, m.arquivo, { modo, escopo: m.escopo });
        return `modo ${modo}${m.sprints ? " (a equipe já tem sprint)" : ""}, escopo ${m.escopo}`;
      });
    } },
  { impacto: "Os tamanhos P, M e G passam a números: P em horas, M e G em dias. Confira com a equipe.",
    acertar(raiz, eq) {
      const f = path.join(raiz, eq.planejamento, "acordos.json"); if (!fs.existsSync(f)) return [];
      const { texto, tamanhos: t } = acertarTamanhos(fs.readFileSync(f, "utf8").replace(/^\uFEFF/, ""));
      if (!t) return [];
      fs.writeFileSync(f, texto);
      return [`tamanhos: P ${t.P} h · M ${t.M} ${t.M === 1 ? "dia" : "dias"} · G ${t.G} dias`];
    } },
  { impacto: "O backlog.md tem todas as colunas; a que falta entra vazia.",
    acertar(raiz, eq) {
      const f = path.join(raiz, eq.planejamento, "backlog.md"); if (!fs.existsSync(f)) return [];
      const { texto, faltavam } = completarColunas(lerTexto(f));
      if (!faltavam.length) return [];
      regravar(f, texto);
      return [`${plural(faltavam.length, "coluna nova", "colunas novas")} no backlog: ${faltavam.join(", ")}`];
    } },
  { impacto: "O roadmap.md em tabela passa a ter uma seção por release. O Início e o Fim de cada uma ficam com você.",
    acertar(raiz, eq) {
      const f = path.join(raiz, eq.planejamento, "roadmap.md"), m = fs.existsSync(f) && tabelaParaSecoes(lerTexto(f));
      if (!m) return [];
      regravar(f, m.texto);
      return m.avisos;
    } },
  { impacto: "A release de cada item sai da lista do roadmap.md e vai para a coluna release do backlog. A release não tem mais tags.",
    acertar(raiz, eq) {
      const d = osDois(raiz, eq), m = d && releasesParaColuna(lerTexto(d.R), lerTexto(d.B));
      if (!m) return [];
      regravar(d.R, m.roadmap); regravar(d.B, m.backlog);
      return [...m.por.map((x) => `release ${x.release} em ${plural(x.ids.length, "item", "itens")} (${x.ids.slice(0, 4).join(", ")}${x.ids.length > 4 ? "…" : ""})`),
        ...m.tags.map((x) => `a ${x.release} não tem mais tags (eram ${x.tags.join(", ")}); as dos itens ficam`),
        ...(m.ficou.length ? [`${m.ficou.join(", ")} ficou na lista, sem release no backlog: confira`] : [])];
    } },
  { impacto: "O roadmap.md diz de quais releases cada uma depende. Vem das precedências dos itens: confira.",
    acertar(raiz, eq) {
      const d = osDois(raiz, eq); if (!d) return [];
      const lido = lerRoadmap(lerTexto(d.R)), itens = itensDoBacklog(lerTexto(d.B)), de = releasesDosItens(lido, itens).de;
      const m = preencherDependes(lerTexto(d.R), lido.releases, itens.map((x) => ({ ...x, release: de.get(x.id.toLowerCase()) ?? null })));
      if (!m) return [];
      regravar(d.R, m.texto);
      return [m.postos.map(([r, ds]) => `${r} espera ${ds.join(" e ")}`).join("; ")];
    } },
  { impacto: "Todo item diz quem pediu. Onde falta, vale quem cadastrou.",
    acertar(raiz, eq) {
      const f = path.join(raiz, eq.planejamento, "backlog.md"); if (!fs.existsSync(f)) return [];
      const { texto, acertos } = acertarRelator(lerTexto(f));
      if (!acertos.length) return [];
      regravar(f, texto);
      return [`${plural(acertos.length, "item", "itens")}: ${acertos.map((a) => a.id).join(", ")}`];
    } },
  { impacto: "A ficha, o registro da sustentação e o status passam de Markdown para JSON. A DoR sai, e a Entrada e o Objetivo viram o Pedido.",
    acertar(raiz, eq) {
      const f = path.join(raiz, eq.planejamento, "backlog.md"); if (!fs.existsSync(f)) return [];
      const { convertidos, avisos } = converterDocumentos(raiz, eq.planejamento, lerTexto(f));
      return [...(convertidos.length ? [`${plural(convertidos.length, "documento", "documentos")} em JSON`] : []), ...avisos];
    } },
  { impacto: "O épico ganha uma ficha em JSON, na pasta dele, com a decisão de investimento, a aprovação do PRD, os requisitos, as decisões, as perguntas, as mudanças e os comentários. O pitch.md e o prd.md ficam só com o texto.",
    acertar(raiz, eq) {
      const f = path.join(raiz, eq.planejamento, "backlog.md"); if (!fs.existsSync(f)) return [];
      const { fichas, avisos } = acertarEpicos(raiz, eq.planejamento, lerTexto(f));
      return [...(fichas.length ? [`${plural(fichas.length, "épico", "épicos")} com ficha`] : []), ...avisos];
    } },
  { impacto: "Cada fatia e cada bug ganha a pasta própria, fatias/<id>-<slug>/, com a ficha, o status, a pesquisa, o CT.csv, os requisitos e os protótipos. Na pasta da spec fica só o que o Kiro ou o OpenSpec exige.",
    acertar(raiz, eq) { const { itens, avisos } = pastasDasFatias(raiz, eq.planejamento); return [...(itens.length ? [`${plural(itens.length, "item", "itens")} com a pasta própria`] : []), ...avisos]; } },
  { impacto: "Os cenários saem da ficha e vão para o <id>-<slug>.feature da pasta da fatia, em Gherkin, um por CT com a tag @CT-nnn; a ficha só diz o nome do arquivo. O CT.csv deixa o formato de importação do ELM e passa a ter uma coluna por informação.",
    acertar(raiz, eq) {
      const { fichas, cts, avisos } = cenariosEmGherkin(raiz, eq.planejamento);
      return [...(fichas.length ? [`${plural(fichas.length, "ficha", "fichas")} com os cenários no .feature`] : []), ...(cts.length ? [`${plural(cts.length, "CT.csv", "CT.csv")} no formato novo`] : []), ...avisos];
    } },
  { impacto: "Na migração do legado, cada pergunta, descoberta e casa do molde tem um id fixo, que a ficha cita.",
    acertar(raiz, eq) {
      const dir = path.join(raiz, eq.planejamento), f = path.join(dir, "cobertura.md"), novo = fs.existsSync(f) ? colunasDeId(lerTexto(f)) : null;
      if (novo) regravar(f, novo);
      return numerarMigracao(dir, { gravar: true });
    } },
  { impacto: "Na atualização de versão de um sistema, os cenários ficam no cenarios.md.",
    acertar: (raiz, eq) => (renomearCenarios(raiz, eq.planejamento) ? ["mapa-migracao.md → cenarios.md"] : []) },
];

/** Os acertos do que é do projeto inteiro, no mesmo formato, sem a equipe. */
const DO_PROJETO = [
  { impacto: "No sabia.md, os exemplos de cada categoria da sustentação ficam na coluna Exemplos do projeto.",
    acertar: (raiz) => (acertarExemplos(raiz) ? ["sabia.md: a coluna dos exemplos com o nome de hoje"] : []) },
  { impacto: "Alguns passos dos fluxos foram juntados a outros. O que o projeto inseriu depois deles passa ao passo de hoje.", acertar: acertarPassos },
  { impacto: "O toolkit fica dentro do projeto e vai com ele no git, e não mais na pasta do usuário.", acertar: trazerToolkits },
  { impacto: "O toolkit não traz mais agente: a skill do passo vai ao subagente que faz a tarefa.", acertar: acertarToolkits },
  { impacto: "O caso de teste tem três dígitos: CT-01 passa a CT-001 no planejamento e nas specs. O código do projeto não muda, e o teste marcado com CT-01 continua valendo pelo CT-001.",
    acertar: (raiz) => { const m = ctComTresDigitos(raiz); return m.length ? [`CT-nnn em ${plural(m.length, "arquivo", "arquivos")}`] : []; } },
];

/** As equipes do agentes.json, já no formato de hoje: o arquivo só é regravado no fim. Com erro nele, lança: pular a equipe calado deixaria
 *  os arquivos dela para trás. Sem o arquivo (antes da sa-setup), a pasta padrão. `cfg`: a configuração que ainda não foi gravada. */
function equipesDoProjeto(raiz, cfg) {
  const f = path.join(raiz, AGENTES_JSON);
  if (!cfg && !fs.existsSync(f)) return [{ sigla: null, planejamento: PLANEJAMENTO }];
  return lerEquipes(migrarCfg(cfg ?? JSON.parse(fs.readFileSync(f, "utf8").replace(/^\uFEFF/, ""))).cfg).equipes;
}

/** As equipes sem modo gravado e sem sprint: só a pessoa sabe. → [sigla] */
export const semModo = (raiz, cfg) => modoAMigrar(raiz, equipesDoProjeto(raiz, cfg)).filter((m) => m.pergunta).map((m) => m.sigla);

/** Leva os arquivos do projeto ao formato de hoje. Rodar de novo não muda nada. `escolhas`: { modos: { sigla: modo }, cfg }. → [{ impacto, linhas }], só do que mudou. */
export function acertarArquivos(raiz, escolhas = {}) {
  const eqs = equipesDoProjeto(raiz, escolhas.cfg);
  return [...DO_PROJETO.map(({ impacto, acertar }) => ({ impacto, linhas: acertar(raiz) })),
    ...ACERTOS.map(({ impacto, acertar }) => ({ impacto, linhas: eqs.flatMap((eq) => acertar(raiz, eq, escolhas).map((l) => (eq.sigla ? `${eq.sigla}: ${l}` : l))) }))].filter((a) => a.linhas.length);
}

/** O que os acertos não resolvem sozinhos e o `planejamento conferir` não vê. → [texto] */
export function faltaNaMao(raiz) {
  const eqs = equipesDoProjeto(raiz), emCurso = eqs.flatMap((eq) => { const f = path.join(raiz, eq.planejamento, "backlog.md"); return fs.existsSync(f) ? itensDoBacklog(lerTexto(f)).filter((l) => ["em-andamento", "impedida"].includes(l.status)).map((l) => l.id) : []; });
  return [...copiasDePassoJuntado(raiz), ...requisitosEmDocs(raiz), ...eqs.flatMap((eq) => [...requisitosSoNoPrd(raiz, eq.planejamento), ...porLevar(raiz, eq.planejamento)]), ...branchesPorAtualizar(raiz, emCurso)];
}

const LIDOS = [".sabia", ".kiro/specs", "openspec"];
/** O .sabia/local guarda as worktrees da pessoa: dele, a cópia leva só os loops abertos. */
const naCopia = (rel) => rel !== ".sabia/framework" && (!rel.startsWith(".sabia/local/") || /^\.sabia\/local\/loop-[^/]*\.json$/.test(rel));
/** O que o `acertarArquivos` faria, sem tocar no projeto: roda numa cópia temporária dos arquivos do Sabiá. */
export function previaDosArquivos(raiz, escolhas = {}) {
  const copia = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-previa-"));
  try {
    for (const d of LIDOS) if (fs.existsSync(path.join(raiz, d)))
      fs.cpSync(path.join(raiz, d), path.join(copia, d), { recursive: true, filter: (f) => naCopia(path.relative(raiz, f).split(path.sep).join("/")) });
    return acertarArquivos(copia, escolhas);
  } finally { fs.rmSync(copia, { recursive: true, force: true }); }
}

export const IMPACTOS = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "impactos.json"), "utf8"));
/** O que muda para quem sai da versão `de`, além dos arquivos, na ordem das versões. */
export const impactosDesde = (de) => IMPACTOS.filter((x) => versaoMenor(de, x.versao)).flatMap((x) => x.impactos);
