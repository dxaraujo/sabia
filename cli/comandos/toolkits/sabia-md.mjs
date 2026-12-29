// As partes do .sabia/sabia.md que o CLI escreve: as equipes, os repositórios, os toolkits e a Sustentação.
import fs from "node:fs";
import path from "node:path";
import { tabelaDeEquipes } from "../../instalacao/agentes.mjs";
import { tabelaDeRepositorios } from "../../projeto/repositorios.mjs";
import { comFimDeLinha, lerTexto } from "../../projeto/texto.mjs";
import { manifestoDoCfg, nomeDaSkill } from "./copias.mjs";

/** Troca o corpo gerado de uma seção do sabia.md (a tabela ou o "Nenhum."), com a introdução inteira, de um ou mais
 * parágrafos; sem corpo gerado, a introdução é o primeiro parágrafo. A seção que não existe fica de fora. */
const corpo = (md, titulo, texto) => md.replace(new RegExp(`(## ${titulo}\\n\\n)([\\s\\S]*?)(?=\\n## |$)`), (sec, cab, resto) => {
  const g = resto.search(/^(\||Nenhum\.)/m), i = g >= 0 ? g : resto.indexOf("\n\n") + 2;
  return i >= 2 || g === 0 ? `${cab}${resto.slice(0, i)}${texto}\n` : sec;
});

/** As tabelas Equipes e Repositórios do sabia.md, do agentes.json. */
export const comEquipesERepos = (md, cfg) => { const repos = tabelaDeRepositorios(cfg); md = corpo(md, "Equipes", tabelaDeEquipes(cfg).join("\n")); return repos.length ? corpo(md, "Repositórios", repos.join("\n")) : md; };

/** A seção Sustentação com as categorias fixas do modelo; do projeto ficam só os exemplos de cada uma e o que estiver
 *  fora da tabela. A descrição editada volta à do modelo, e a categoria que falta entra. */
export const comSustentacao = (md, modelo) => {
  const secaoDe = (t) => t.match(/^## Sustentação\n[\s\S]*?(?=\n## |(?![\s\S]))/m)?.[0], atual = secaoDe(md), fixa = secaoDe(modelo);
  if (!atual || !fixa) return md;
  const linhas = (t) => t.split("\n").filter((l) => l.startsWith("|")), celulas = (l) => l.split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim());
  const [cab, ...resto] = linhas(atual).map(celulas), col = (cab ?? []).indexOf("Exemplos do projeto");
  const exemplo = new Map(resto.map((c) => [c[0], col < 0 ? "" : c[col] ?? ""]).filter(([, x]) => x && x !== "—" && !/^(<.*>|:?-+:?)$/.test(x)));
  const intro = fixa.slice(0, fixa.indexOf("\n|")).trimEnd(), nova = linhas(fixa).map((l) => { const c = celulas(l), x = exemplo.get(c[0]); return x ? `| ${c[0]} | ${c[1]} | ${x} |` : l; });
  const depois = atual.includes("\n|") ? atual.slice(atual.lastIndexOf("\n|") + 1).split("\n").slice(1).join("\n").trim() : "";
  return md.replace(atual, () => `${intro}\n\n${nova.join("\n")}${depois ? `\n\n${depois}` : ""}\n`);
};

/** A linha "Gerado pela `sa-setup` (Sabiá x.y.z) em AAAA-MM-DD" com a versão do agentes.json; a data muda só quando a versão muda. */
const comVersaoNoCabecalho = (md, versao) => (versao ? md.replace(/^(> Gerado pela `sa-setup` \(Sabiá )([^)]+)(\) em )(\d{4}-\d{2}-\d{2})/m,
  (l, a, v, b) => (v === versao ? l : `${a}${versao}${b}${new Date().toISOString().slice(0, 10)}`)) : md);

/** As seções geradas do sabia.md: as tabelas de equipes, de repositórios e de desvios vêm do agentes.json a de tipos, do gerador e as
 *  categorias da Sustentação, do modelo do framework. */
export function atualizarSabiaMd(cfg, tabelaTipos = [], fw = null) {
  const f = path.join(process.cwd(), ".sabia", "sabia.md");
  if (!fs.existsSync(f)) return;
  // um passo de toolkit que não está mais em toolkits (o validar do gerador acusa) não entra na tabela
  const desvios = (cfg.passos || []).filter((p) => cfg.toolkits?.[p.toolkit]).flatMap((p) => {
    const m = manifestoDoCfg(cfg, p.toolkit), s = (m.skills || []).find((x) => x.caminho === p.skill);
    const cel = (x) => String(x ?? "—").replace(/\|/g, "\\|");  // nunca "undefined" numa célula
    return s?.passo ? [`| \`${cel(s.passo.passo)}\` | \`${cel(p.toolkit)}\` ${cel(m.versao)} | ${cel(s.passo.para)} | \`${cel(nomeDaSkill(p.skill))}\` |`] : [];
  });
  const tipos = tabelaTipos.join("\n");
  const cru = fs.readFileSync(f, "utf8");
  let md = lerTexto(f);
  md = comEquipesERepos(md, cfg);
  const modelo = fw && path.join(fw, "skills", "sa-setup", "assets", "steering", "sabia.md");
  if (modelo && fs.existsSync(modelo)) md = comSustentacao(md, lerTexto(modelo));
  md = comVersaoNoCabecalho(md, cfg.sabia);
  md = corpo(md, "Desvios de toolkit", desvios.length ? ["| Passo | Toolkit | Para | Skill |", "|---|---|---|---|", ...desvios].join("\n") : "Nenhum.");
  fs.writeFileSync(f, comFimDeLinha(corpo(md, "Tipos com skill de toolkit", tipos || "Nenhum."), cru));
}
