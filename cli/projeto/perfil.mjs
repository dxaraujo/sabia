// O perfil da pessoa nesta máquina (.sabia/local/perfil.json, fora do git): o usuário do GitLab, as equipes em que ela
// trabalha, a ativa e a autonomia que prefere. Quando o pedido não diz a equipe (nem por --equipe nem pela sigla do id),
// é a `ativa` daqui que vale; sem o arquivo, quem chama manda preenchê-lo (npx sabia perfil, ou a sa-status.perfil).
import fs from "node:fs";
import path from "node:path";
import { lerTexto } from "./texto.mjs";
import { lerJson } from "./json.mjs";

export const PERFIL = ".sabia/local/perfil.json";
const SCHEMA_PERFIL = "https://raw.githubusercontent.com/dxaraujo/sabia/main/schemas/perfil.schema.json";
export const AUTONOMIAS = ["IA supervisionada", "IA autopilot", "manual"];
/** Quem não está no equipe.json pelo `usuario` do perfil: o quadro, a página do item e os passos ficam só leitura. */
export const FORA_DA_EQUIPE = `o usuario do ${PERFIL} não está no equipe.json`;
/** O que dizer sem o perfil: preenchê-lo. */
export const SEM_PERFIL = `esta máquina não tem o ${PERFIL}: preencha com npx sabia perfil --usuario <usuário do GitLab> --equipes <siglas> --ativa <sigla> --autonomia <autonomia> (a sa-status.perfil pergunta)`;
const CHAVES = ["$schema", "usuario", "equipes", "ativa", "autonomia"];
const USUARIO = /^[A-Za-z0-9_.-]+$/;

/** A raiz que guarda o perfil: dentro da worktree do autopilot (`.sabia/local/wt/<id>[/<repositório>]`), a do projeto. */
export function raizDoPerfil(raiz) {
  const r = path.resolve(raiz), m = r.split(path.sep).join("/").match(/^(.*?)\/\.sabia\/local\/wt\//);
  return m ? path.resolve(m[1] || "/") : r;
}

/** O que está errado no perfil; com `siglas` (as equipes do projeto), confere também as siglas. */
export function errosDoPerfil(p, siglas = null) {
  if (!p || typeof p !== "object" || Array.isArray(p)) return [`um objeto {"usuario", "equipes", "ativa", "autonomia"}`];
  const erros = [], fora = Object.keys(p).filter((k) => !CHAVES.includes(k));
  if (fora.length) erros.push(`chave desconhecida: ${fora.join(", ")}`);
  if (typeof p.usuario !== "string" || !USUARIO.test(p.usuario)) erros.push("usuario: o seu usuário do GitLab (letras, números, _ . -)");
  if (!Array.isArray(p.equipes) || !p.equipes.length || !p.equipes.every((s) => typeof s === "string" && s.trim())) erros.push("equipes: a lista das siglas das equipes em que você trabalha");
  else {
    const min = p.equipes.map((s) => s.toLowerCase());
    if (new Set(min).size !== min.length) erros.push("equipes: sigla repetida");
    const desconhecidas = siglas ? min.filter((s) => !siglas.includes(s)) : [];
    if (desconhecidas.length) erros.push(`equipes: ${desconhecidas.join(", ")} não é equipe do projeto (${siglas.join(", ")})`);
    if (typeof p.ativa !== "string" || !min.includes(p.ativa.toLowerCase())) erros.push(`ativa: uma das suas equipes (${min.join(", ")})`);
  }
  if (!AUTONOMIAS.includes(p.autonomia)) erros.push(`autonomia: ${AUTONOMIAS.map((a) => `"${a}"`).join(", ")}`);
  return erros;
}

const normal = (p) => ({ usuario: p.usuario, equipes: p.equipes.map((s) => s.toLowerCase()), ativa: p.ativa.toLowerCase(), autonomia: p.autonomia });

/** O perfil desta máquina, com as siglas em minúsculas; sem o arquivo, null. Inválido, lança dizendo o que corrigir. */
export function lerPerfil(raiz, siglas = null) {
  const f = path.join(raizDoPerfil(raiz), PERFIL);
  if (!fs.existsSync(f)) return null;
  let p;
  try { p = lerJson(f); } catch (e) { throw new Error(`${PERFIL}: ${e.message}`); }
  const erros = errosDoPerfil(p, siglas);
  if (erros.length) throw new Error(`${PERFIL}: ${erros.join("; ")} — corrija com npx sabia perfil`);
  return normal(p);
}

/** Junta o `pedido` ao perfil que existe, valida contra as `siglas` do projeto e grava. A `ativa` pedida entra nas
 *  equipes se faltar; com uma equipe só (no projeto ou no perfil), ela é a ativa. → o perfil gravado. */
export function gravarPerfil(raiz, pedido, siglas) {
  const f = path.join(raizDoPerfil(raiz), PERFIL);
  let p = {};
  if (fs.existsSync(f)) try { p = lerJson(f); } catch { p = {}; }  // o ilegível é refeito com o pedido
  for (const k of ["usuario", "equipes", "ativa", "autonomia"]) if (pedido[k] !== undefined) p[k] = pedido[k];
  const equipes = (Array.isArray(p.equipes) ? p.equipes : []).map((s) => String(s).trim().toLowerCase()).filter(Boolean);
  const ativa = typeof p.ativa === "string" ? p.ativa.trim().toLowerCase() : null;
  if (pedido.ativa !== undefined && ativa && !equipes.includes(ativa)) equipes.push(ativa);
  if (!equipes.length && siglas.length === 1) equipes.push(siglas[0]);
  p = { ...p, equipes, ativa: ativa && equipes.includes(ativa) ? ativa : equipes.length === 1 ? equipes[0] : ativa };
  const erros = errosDoPerfil(p, siglas);
  if (erros.length) throw new Error(`perfil: ${erros.join("; ")}`);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify({ $schema: SCHEMA_PERFIL, ...normal(p) }, null, 2) + "\n");
  return normal(p);
}

export const comTelas = (raiz) => { try { return /^\|\s*Telas\s*\|\s*`?sim/m.test(lerTexto(path.join(raiz, ".sabia/sabia.md"))); } catch { return false; } };
