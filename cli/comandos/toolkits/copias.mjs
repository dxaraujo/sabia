// As cópias dos toolkits no projeto e a entrada de cada um no agentes.json.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { AGENTES_DO_PAPEL } from "../../instalacao/agentes.mjs";
import { lerOrigem, manifestoTk, pastaTk } from "./guardados.mjs";
import { PASTAS_DE_SKILLS, pastasDasSkills } from "../../instalacao/pastas.mjs";
import { unicos } from "../../projeto/json.mjs";

// Cada versão de um toolkit tem a sua pasta, ~/.sabia/toolkits/<nome>/<versão>/, e cada projeto aponta para a dele.
export const cfgDoProjeto = () => path.join(process.cwd(), ".sabia", "config", "agentes.json");

export const noProjeto = () => fs.existsSync(cfgDoProjeto());

/** A pasta real do toolkit citado no agentes.json. */
export const pastaReal = (nome, t) => path.resolve(process.cwd(), t.pasta ?? pastaNoProjeto(nome));

export const manifestoDoCfg = (cfg, nome) => {
  const f = path.join(pastaReal(nome, cfg.toolkits[nome]), "toolkit.json");
  if (!fs.existsSync(f)) throw new Error(`${nome} ${cfg.toolkits[nome].versao ?? ""}: ${cfg.toolkits[nome].pasta ?? "a pasta"}/toolkit.json não existe — use: sabia toolkits instalar`);
  return JSON.parse(fs.readFileSync(f, "utf8"));
};

/** O toolkit baixado sem a cópia no projeto: a pasta sumiu.
 * O toolkit escrito no próprio projeto (sem fonte) nunca está fora do lugar. */
export const foraDoLugar = (nome, t, cfg) => {
  if (!t.fonte) return false;
  const f = path.join(process.cwd(), t.pasta ?? pastaNoProjeto(nome), "toolkit.json");
  if (!fs.existsSync(f)) return true;
  // a setup mudou a pasta das skills (pasta_skills), ou alguém apagou uma: a cópia é refeita
  const m = JSON.parse(fs.readFileSync(f, "utf8"));
  return Boolean(cfg) && pastasDasSkills(cfg).some((p) => skillsDoTk(m).some((s) => !fs.existsSync(path.join(process.cwd(), p, s, "SKILL.md"))));
};

export const nomeDaSkill = (caminho) => path.basename(path.dirname(caminho));

// No projeto: o manifesto em .sabia/toolkits/<nome>/ e as skills em .agents/skills/<skill>/, versionados com ele; quem
// clona já tem tudo. A pasta da versão em ~/.sabia/toolkits/ é só o cache de onde a cópia sai.
export const pastaNoProjeto = (nome) => `.sabia/toolkits/${nome}`;


/** As pastas de skill do toolkit (`skills/<x>/…` → x), as que vão para .agents/skills/. */
const skillsDoTk = (m) => [...new Set((m?.skills || []).map((s) => s.caminho.split("/")).filter((p) => p[0] === "skills" && p.length >= 3).map((p) => p[1]))];

/** Como o agente cita a skill: a do toolkit baixado vem da pasta de skills do projeto (`pasta_skills`); a do toolkit
 * escrito no projeto, da pasta dele. */
const idDaSkill = (cfg, nome, caminho) => {
  const pasta = cfg.toolkits[nome].pasta;
  return `skill://${cfg.toolkits[nome].fonte && caminho.startsWith("skills/") ? `${pastasDasSkills(cfg)[0]}/${caminho.slice(7)}` : `${pasta}/${caminho}`}`;
};

/** Das skills do toolkit, a quem cada uma também pertence: outro toolkit do projeto pode trazer a mesma (receitas do
 * ECC repetem skills); ela só sai do projeto, e dos agentes, quando nenhum deles a traz. */
const donosDasSkills = (cfg, exceto) => {
  const d = {};
  for (const n of Object.keys(cfg.toolkits || {})) if (n !== exceto) for (const s of skillsDoTk(manifestoDoCfgSeHouver(cfg, n))) (d[s] ||= []).push(n);
  return d;
};

/** Tira o toolkit do agentes.json: a entrada, os passos e as skills ligadas aos agentes (menos as que outro toolkit traz). */
export function tirarDoCfg(cfg, nome, m = manifestoDoCfgSeHouver(cfg, nome)) {
  const outros = donosDasSkills(cfg, nome);
  const ids = new Set(skillsDoTk(m).filter((s) => !outros[s]).flatMap((s) => PASTAS_DE_SKILLS.map((p) => `skill://${p}/${s}/`)));
  delete cfg.toolkits?.[nome];
  cfg.passos = (cfg.passos || []).filter((p) => p.toolkit !== nome);
  for (const a of Object.values(cfg.agentes || {}))
    if (a.skills) a.skills = a.skills.filter((s) => !s.startsWith(`skill://${pastaNoProjeto(nome)}/`) && ![...ids].some((p) => s.startsWith(p)));
}

const entradaCfg = (nome, versao) => {
  const o = lerOrigem(nome, versao);
  // o projeto guarda de onde veio o toolkit, nunca o endereço do índice: `indice: true` só diz que o atualizar procura a
  // versão nova pelo nome, nos índices que cada pessoa configurou
  return { pasta: pastaNoProjeto(nome), versao, ...(o ? { sha: o.sha, fonte: { ...(o.indice ? { indice: true } : {}), url: o.url, ref: o.ref, subpasta: o.subpasta } } : {}) };
};

/** Antes de mexer em nada: a skill que o projeto já tem em .agents/skills/ e não é de toolkit nenhum não é sobrescrita. */
export function conferirCopia(cfg, nome, m) {
  const t = cfg.toolkits?.[nome], minhas = t ? skillsDoTk(manifestoDoCfgSeHouver(cfg, nome)) : [];
  const outros = donosDasSkills(cfg, nome);
  for (const s of skillsDoTk(m)) {
    if (minhas.includes(s) || outros[s]) continue;
    for (const p of pastasDasSkills(cfg)) if (fs.existsSync(path.join(process.cwd(), p, s)))
      throw new Error(`${p}/${s} já existe neste projeto e não é de toolkit: renomeie-a ou tire-a antes de instalar ${nome}`);
  }
}

/** Copia a versão do cache para o projeto: o manifesto (e o que mais houver fora de skills/) em .sabia/toolkits/<nome>/
 * e cada skill na pasta de skills do projeto (`pasta_skills`: .agents/skills/, ou a de cada ferramenta); a skill da
 * versão anterior que a nova não traz sai, se outro toolkit não a tiver, e a que ficou numa pasta que não é mais a
 * escolhida (a setup mudou a pasta) também. */
export function copiarParaProjeto(cfg, nome, versao) {
  const de = pastaTk(nome, versao), m = manifestoTk(nome, versao), raiz = process.cwd(), pastas = pastasDasSkills(cfg);
  const destino = path.join(raiz, pastaNoProjeto(nome)), outros = donosDasSkills(cfg, nome);
  const velhas = fs.existsSync(path.join(destino, "toolkit.json")) ? skillsDoTk(JSON.parse(fs.readFileSync(path.join(destino, "toolkit.json"), "utf8"))) : [];
  const novas = skillsDoTk(m);
  for (const p of PASTAS_DE_SKILLS) {
    // na pasta escolhida, sai a skill que a versão nova não traz; nas outras, todas as do toolkit (cópia de antes da troca)
    const saem = pastas.includes(p) ? velhas.filter((s) => !novas.includes(s)) : unicos([...velhas, ...novas]);
    for (const s of saem) if (!outros[s]) fs.rmSync(path.join(raiz, p, s), { recursive: true, force: true });
  }
  for (const p of pastas) for (const s of skillsDoTk(m)) {
    const alvo = path.join(raiz, p, s);
    if (outros[s] && !velhas.includes(s) && fs.existsSync(alvo)) continue;  // já veio com outro toolkit
    fs.rmSync(alvo, { recursive: true, force: true });
    fs.mkdirSync(path.dirname(alvo), { recursive: true });
    fs.cpSync(path.join(de, "skills", s), alvo, { recursive: true });
  }
  fs.rmSync(destino, { recursive: true, force: true });
  fs.mkdirSync(destino, { recursive: true });
  for (const f of fs.readdirSync(de)) if (f !== "skills") fs.cpSync(path.join(de, f), path.join(destino, f), { recursive: true });
  const sobra = path.join(de, "skills");  // o que houver em skills/ fora das pastas de skill (raro) fica junto do manifesto
  if (fs.existsSync(sobra)) for (const f of fs.readdirSync(sobra)) if (!skillsDoTk(m).includes(f)) fs.cpSync(path.join(sobra, f), path.join(destino, "skills", f), { recursive: true });
}

/** Guarda o que a cópia vai mexer (a pasta de cada toolkit e as das skills dele, em todas as pastas de skills) e
 * devolve uma função que põe tudo de volta: o gerador que recusa não deixa cópia pela metade no projeto. */
export function guardarCopia(nomes, manifestos) {
  const raiz = process.cwd(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-copia-"));
  const caminhos = unicos(nomes.flatMap((n, i) => [pastaNoProjeto(n), ...PASTAS_DE_SKILLS.flatMap((p) => manifestos[i].flatMap(skillsDoTk).map((s) => `${p}/${s}`))]));
  for (const c of caminhos) if (fs.existsSync(path.join(raiz, c))) fs.cpSync(path.join(raiz, c), path.join(tmp, c), { recursive: true });
  return {
    desfazer() {
      for (const c of caminhos) {
        fs.rmSync(path.join(raiz, c), { recursive: true, force: true });
        if (fs.existsSync(path.join(tmp, c))) fs.cpSync(path.join(tmp, c), path.join(raiz, c), { recursive: true });
      }
      fs.rmSync(tmp, { recursive: true, force: true });
    },
    descartar() { fs.rmSync(tmp, { recursive: true, force: true }); },
  };
}

/** Tira do projeto a cópia do toolkit: a pasta do manifesto e as skills que nenhum outro toolkit traz. */
export function tirarDoProjeto(cfgAntes, nome) {
  const t = cfgAntes.toolkits?.[nome];
  if (!t?.fonte) return;  // o toolkit escrito no projeto é da pessoa: fica
  const outros = donosDasSkills(cfgAntes, nome), raiz = process.cwd();
  for (const s of skillsDoTk(manifestoDoCfgSeHouver(cfgAntes, nome))) if (!outros[s]) for (const p of pastasDasSkills(cfgAntes)) fs.rmSync(path.join(raiz, p, s), { recursive: true, force: true });
  fs.rmSync(path.join(raiz, t.pasta), { recursive: true, force: true });
}

/** Liga a skill: `passo` vai a `passos`, e a skill vai aos agentes dos seus papéis. → ["<skill> → <agente>"] */
function ligarSkill(cfg, nome, s) {
  const ligadas = [];
  if (s.passo && !(cfg.passos ||= []).some((p) => p.toolkit === nome && p.skill === s.caminho)) cfg.passos.push({ toolkit: nome, skill: s.caminho });
  for (const ag of new Set((s.papeis || []).flatMap((p) => AGENTES_DO_PAPEL[p] ?? []))) {
    const a = ((cfg.agentes ||= {})[ag] ||= {}), id = idDaSkill(cfg, nome, s.caminho);
    if (!(a.skills ||= []).includes(id)) a.skills.push(id);
    ligadas.push(`${nomeDaSkill(s.caminho)} → ${ag}`);
  }
  return ligadas;
}

export function porNoCfg(cfg, nome, m) {
  tirarDoCfg(cfg, nome);
  cfg.toolkits = { ...cfg.toolkits, [nome]: entradaCfg(nome, m.versao) };
  return (m.skills || []).flatMap((s) => ligarSkill(cfg, nome, s));
}

/** Troca a versão sem desfazer o que a pessoa escolheu: as ligações ficam, sai o que deixou de existir e entra o que é novo. */
export function moverNoCfg(cfg, nome, m0, m1) {
  const velha = cfg.toolkits[nome].pasta, antes = new Map((m0.skills || []).map((s) => [s.caminho, s])), agora = new Map((m1.skills || []).map((s) => [s.caminho, s]));
  const outros = donosDasSkills(cfg, nome);
  cfg.toolkits[nome] = entradaCfg(nome, m1.versao);
  // a ligação antiga, pelo caminho que ela citava (a pasta do toolkit ou .agents/skills/), vira a nova
  const relDe = (s) => {
    if (s.startsWith(`skill://${velha}/`)) return s.slice(velha.length + 9);
    const p = PASTAS_DE_SKILLS.find((x) => s.startsWith(`skill://${x}/`));
    const rel = p ? `skills/${s.slice(`skill://${p}/`.length)}` : null;
    return rel && (antes.has(rel) || agora.has(rel)) ? rel : null;
  };
  for (const a of Object.values(cfg.agentes || {}))
    if (a.skills) a.skills = unicos(a.skills.flatMap((s) => {
      const rel = relDe(s);
      if (rel === null) return [s];
      if (agora.has(rel)) return [idDaSkill(cfg, nome, rel)];
      return outros[nomeDaSkill(rel)] ? [s] : [];
    }));
  cfg.passos = (cfg.passos || []).filter((p) => p.toolkit !== nome || agora.get(p.skill)?.passo);
  for (const s of agora.values()) {
    if (!antes.has(s.caminho)) ligarSkill(cfg, nome, s);
    else if (s.passo && !antes.get(s.caminho).passo) cfg.passos.push({ toolkit: nome, skill: s.caminho });
  }
}

export function manifestoDoCfgSeHouver(cfg, nome) {
  try { return manifestoDoCfg(cfg, nome); } catch { return null; }
}
