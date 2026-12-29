// Os toolkits do projeto no formato de hoje: a cópia dentro dele, sem os agentes que o toolkit trazia e com o id de hoje no passo.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { AGENTES_JSON } from "../projeto/equipes.mjs";
import { comFimDeLinha } from "../projeto/texto.mjs";
import { pastasDasSkills, SKILLS_DO_PROJETO } from "../instalacao/pastas.mjs";
import { lerJsonOuNulo } from "../projeto/json.mjs";

const TAREFA = { de: "sa-codificar.codificar.tarefa", para: "sa-desenvolver.codificar.tarefa" };
const gravar = (f, j) => fs.writeFileSync(f, comFimDeLinha(`${JSON.stringify(j, null, 2)}\n`, fs.readFileSync(f, "utf8")));
const noProjeto = (nome) => `.sabia/toolkits/${nome}`;
const existe = (...p) => fs.existsSync(path.join(...p));
/** As pastas de skill do toolkit: `skills/<x>/SKILL.md` → x. */
const skillsDe = (m) => [...new Set((m.skills ?? []).map((s) => String(s.caminho).split("/")).filter((p) => p[0] === "skills" && p.length >= 3).map((p) => p[1]))];

/** A pasta do toolkit na máquina: a que o agentes.json cita ou a da versão, dentro dela. → caminho ou null */
function naMaquina(nome, t) {
  const base = t.pasta ? path.join(os.homedir(), t.pasta.slice(2)) : path.join(os.homedir(), ".sabia", "toolkits", nome);
  return [base, path.join(base, String(t.versao ?? ""))].find((d) => existe(d, "toolkit.json")) ?? null;
}

/** Copia o toolkit para o projeto; a skill que o projeto já tem fica como está. */
function copiar(raiz, cfg, nome, de) {
  for (const f of fs.readdirSync(de)) if (f !== "skills") fs.cpSync(path.join(de, f), path.join(raiz, noProjeto(nome), f), { recursive: true });
  for (const s of skillsDe(lerJsonOuNulo(path.join(de, "toolkit.json")))) for (const p of pastasDasSkills(cfg))
    if (existe(de, "skills", s) && !existe(raiz, p, s)) fs.cpSync(path.join(de, "skills", s), path.join(raiz, p, s), { recursive: true });
}

/** O toolkit que o agentes.json busca na pasta do usuário vem para o projeto. O que não está nesta máquina fica sem a cópia, e o gerador diz
 *  como trazer. → [linha] */
export function trazerToolkits(raiz) {
  const f = path.join(raiz, AGENTES_JSON), cfg = lerJsonOuNulo(f);
  const linhas = Object.entries(cfg?.toolkits ?? {}).filter(([, t]) => !t.pasta || t.pasta.startsWith("~/")).map(([nome, t]) => {
    const de = naMaquina(nome, t), o = de && lerJsonOuNulo(path.join(de, ".origem.json")), antiga = `skill://${(t.pasta ?? `~/.sabia/toolkits/${nome}/${t.versao}`).replace(/\/+$/, "")}/`;
    if (de) copiar(raiz, cfg, nome, de);
    Object.assign(t, { pasta: noProjeto(nome), fonte: t.fonte ?? (o ? { ...(o.indice ? { indice: true } : {}), url: o.url, ref: o.ref, subpasta: o.subpasta } : { indice: true }) });
    for (const a of Object.values(cfg.agentes ?? {})) if (a.skills) a.skills = a.skills.map((s) => (!s.startsWith(antiga) ? s
      : `skill://${s.slice(antiga.length).replace(/^skills\//, `${pastasDasSkills(cfg)[0]}/`).replace(/^(?!\.)/, `${noProjeto(nome)}/`)}`));
    return de ? `toolkit ${nome}: copiado para o projeto` : `toolkit ${nome}: não está nesta máquina; traga-o com npx sabia toolkits instalar`;
  });
  if (linhas.length) gravar(f, cfg);
  return linhas;
}

/** Tira do toolkit.json os agentes e o `agente` do passo, e os arquivos gerados deles. → linha ou null */
function tirarAgentes(raiz, nome, m, passos) {
  if (!m.agentes && !passos.some((p) => "agente" in p)) return null;
  const saem = (m.agentes ?? []).map((a) => a?.nome).filter((x) => /^[a-z0-9][a-z0-9-]*$/.test(x ?? "") && !x.startsWith("sa-"));
  for (const x of saem) for (const f of [`.kiro/agents/${x}.json`, `.opencode/agents/${x}.md`]) fs.rmSync(path.join(raiz, f), { force: true });
  delete m.agentes; for (const p of passos) delete p.agente;
  return `toolkit ${nome}: ${saem.length ? `sai o agente ${saem.join(", ")}` : "sai o agente do passo"}`;
}

/** Leva o passo da tarefa ao id de hoje. → linha ou null */
function acertarPasso(nome, passos) {
  const antigos = passos.filter((p) => p.passo === TAREFA.de);
  for (const p of antigos) p.passo = TAREFA.para;
  return antigos.length ? `toolkit ${nome}: o passo ${TAREFA.de} agora é ${TAREFA.para}` : null;
}

/** Com a skill em .agents/skills/, a cópia dela em .opencode/skills/ sairia em dobro. → linha ou null */
function tirarCopias(raiz, nome, m, cfg) {
  if (pastasDasSkills(cfg)[0] !== SKILLS_DO_PROJETO) return null;
  const sobram = skillsDe(m).filter((s) => existe(raiz, SKILLS_DO_PROJETO, s) && existe(raiz, ".opencode/skills", s, "SKILL.md"));
  for (const s of sobram) fs.rmSync(path.join(raiz, ".opencode/skills", s), { recursive: true });
  return sobram.length ? `toolkit ${nome}: sai a cópia em .opencode/skills/ de ${sobram.join(", ")}` : null;
}

/** O toolkit.json de cada toolkit do projeto. → [linha] */
export function acertarToolkits(raiz) {
  const cfg = lerJsonOuNulo(path.join(raiz, AGENTES_JSON)) ?? {};
  return (existe(raiz, ".sabia/toolkits") ? fs.readdirSync(path.join(raiz, ".sabia/toolkits")) : []).flatMap((nome) => {
    const f = path.join(raiz, noProjeto(nome), "toolkit.json"), m = lerJsonOuNulo(f); if (!m) return [];
    const passos = (m.skills ?? []).map((s) => s.passo).filter(Boolean), mudou = [tirarAgentes(raiz, nome, m, passos), acertarPasso(nome, passos)].filter(Boolean);
    if (mudou.length) gravar(f, m);
    return [...mudou, tirarCopias(raiz, nome, m, cfg)].filter(Boolean);
  });
}
