// `sabia skills`, `sabia agentes` e `sabia rota`: os fluxos do framework, para quem os adapta.
import fs from "node:fs";
import path from "node:path";
import { gerarProjeto } from "../instalacao/agentes.mjs";
import { medir } from "../instalacao/compilar.mjs";
import { frameworkEmbutido } from "../projeto/framework.mjs";
import { ctx, raizDe } from "./contexto.mjs";
import { rota, rotaFluxo, rotaMapa } from "./rota.mjs";
import { unicos } from "../projeto/json.mjs";
import { LIMITE_DESCRICAO, validarSkillsDaPasta } from "../instalacao/descricao.mjs";
import { PASTAS_DE_SKILLS } from "../instalacao/pastas.mjs";
import { baseDe as baseDaCopia, copiaDe } from "../instalacao/override.mjs";

/** As palavras que o agente lê por fluxo, na fonte do framework (o do --framework, o do repositório ou o embutido). */
function medirFluxos(fluxo, o) {
  const fw = o.framework ? path.resolve(o.framework) : frameworkEmbutido();
  let r = medir(fw);
  if (fluxo) r = r.filter((x) => x.fluxo === fluxo || x.fluxo.startsWith(`${fluxo}.`));
  if (!r.length) throw new Error(`nenhum fluxo ${fluxo}: use o id sa-x.fluxo ou a skill sa-x`);
  if (o.json) return ctx.log(JSON.stringify(r, null, 2));
  const col = (v, n) => String(v).padStart(n);
  ctx.log([`${"fluxo".padEnd(30)} ${col("passos", 6)} ${col("palavras", 8)} ${col("trilha", 6)} ${col("na trilha", 9)} ${col("Pare se vazio", 13)}`,
    ...r.map((x) => `${x.fluxo.padEnd(30)} ${col(x.passos, 6)} ${col(x.palavras, 8)} ${col(x.trilha, 6)} ${col(x.palavras_trilha, 9)} ${col(x.pare_se_vazio, 13)}`),
    `total: ${r.reduce((n, x) => n + x.palavras, 0)} palavras em ${r.length} fluxo(s); ${r.reduce((n, x) => n + x.pare_se_vazio, 0)} "Pare se" vazio`].join("\n"));
}

/** As pastas de skills que o Kiro e o opencode leem no projeto, mais as dadas na linha; cada SKILL.md com a description
 *  acima do limite é um erro. Sai com 1 se há algum (serve de portão no CI). */
function validarSkillsDoProjeto(pastas, o) {
  const raiz = raizDe(o);
  const alvos = unicos(pastas.length ? pastas.map((p) => path.resolve(raiz, p)) : PASTAS_DE_SKILLS.map((p) => path.join(raiz, p)));
  const erros = alvos.flatMap((p) => validarSkillsDaPasta(p));
  const rel = (f) => path.relative(raiz, f).split(path.sep).join("/") || f;
  if (o.json) { ctx.log(JSON.stringify({ limite: LIMITE_DESCRICAO, pastas: alvos.map(rel), erros: erros.map((x) => ({ ...x, arquivo: rel(x.arquivo) })) }, null, 2)); return erros.length ? 1 : 0; }
  const lidas = alvos.filter((p) => fs.existsSync(p));
  if (!lidas.length) { ctx.log(`nenhuma pasta de skills: ${alvos.map(rel).join(", ")}`); return 0; }
  if (!erros.length) { ctx.log(`✓ toda description cabe em ${LIMITE_DESCRICAO} caracteres (${lidas.map(rel).join(", ")})`); return 0; }
  ctx.log([...erros.map((x) => `✗ ${rel(x.arquivo)}:${x.linha}: ${x.mensagem}`), `${erros.length} skill(s) acima do limite: encurte a description`].join("\n"));
  return 1;
}

export const COMANDOS_FLUXOS = {
  agentes: ([sub, id], o) => {
    if (sub === "gerar") ctx.log(gerarProjeto({ projeto: o.projeto, config: o.config, alvo: o.alvo, framework: o.framework, gravar: o.gravar }).texto);
    else throw new Error("use: sabia agentes gerar [--gravar] — veja: sabia agentes -h");
  },
  skills: ([sub, id, ...mais], o) => {
    if (sub === "validar") return validarSkillsDoProjeto([id, ...mais].filter(Boolean), o);
    if (sub === "medir") return medirFluxos(id, o);
    if (sub === "copiar" && id) ctx.log(copiaDe(id, { projeto: o.projeto, framework: o.framework }));
    else if (sub === "base" && id) ctx.log(baseDaCopia(id, o.framework, o.projeto));
    else throw new Error("use: sabia skills validar, sabia skills medir, sabia skills copiar <id> ou sabia skills base <id> — veja: sabia skills -h");
  },
  rota: ([arquivo], o) => {
    if (!arquivo && !o.fluxo && !o.mapa) throw new Error("diga o arquivo, o --fluxo ou o --mapa — veja: sabia rota -h");
    ctx.log(o.mapa ? rotaMapa(o) : o.fluxo ? rotaFluxo(o.fluxo, o) : rota(arquivo, o));
  },
};
