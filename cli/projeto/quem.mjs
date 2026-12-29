// Quem está no computador e o que pode gravar no projeto.
import fs from "node:fs";
import path from "node:path";
import { equipeDoCli, planDe } from "./equipes.mjs";
import { FORA_DA_EQUIPE, lerPerfil, SEM_PERFIL } from "./perfil.mjs";
import { lerTexto } from "./texto.mjs";

/** Quem está no quadro: o `usuario` do perfil desta máquina (`.sabia/local/perfil.json`), procurado no `equipe.json`.
 *  Nulo sem o perfil ou fora da equipe: o quadro fica só leitura. */
export function usuarioDaMaquina(raiz, equipe = null) { return identidade(raiz, equipe).usuario; }

/** A busca de quem está no quadro, com o que ela leu: → { usuario, motivo }. O `motivo` diz por que ninguém foi
 *  achado (sem o perfil, o perfil inválido, o equipe.json ilegível ou sem o usuário), para a pessoa corrigir. */
export function identidade(raiz, equipe = null) {
  let perfil;
  try { perfil = lerPerfil(raiz); } catch (e) { return { usuario: null, motivo: e.message }; }
  if (!perfil) return { usuario: null, motivo: SEM_PERFIL };
  const f = path.join(raiz, planDe(raiz, { equipe }), "equipe.json");
  let todos = [];
  try { todos = JSON.parse(lerTexto(f).replace(/^\uFEFF/, "")).membros; if (!Array.isArray(todos)) throw new Error("sem a lista membros"); }
  catch (e) { return { usuario: null, motivo: fs.existsSync(f) ? `${FORA_DA_EQUIPE}: o arquivo não pôde ser lido (${e.message})` : FORA_DA_EQUIPE }; }
  const m = todos.find((x) => x.usuario === perfil.usuario);
  if (m && m.ativo !== false) return { usuario: { usuario: m.usuario, nome: m.nome, produto: m.produto === true, desenvolvedor: m.desenvolvedor === true, especificador: m.especificador === true }, motivo: null };
  return { usuario: null, motivo: `${FORA_DA_EQUIPE}: ${perfil.usuario} ${m ? "está nele com ativo: false" : "não está nele"}` };
}

/** O quadro só grava na branch base da equipe (`equipes[].branch_base` do agentes.json), com a árvore limpa. */
export function podeGravar(raiz, exec, usuario, equipe = null) {
  if (!usuario) return { ok: false, motivo: identidade(raiz, equipe).motivo ?? FORA_DA_EQUIPE };
  const git = (...a) => exec("git", ["-C", raiz, ...a]);
  const atual = git("rev-parse", "--abbrev-ref", "HEAD");
  if (atual.status !== 0) return { ok: false, motivo: "a pasta não é um repositório git" };
  const eq = equipeDoCli(raiz, { equipe }), base = eq?.branch_base ?? null;  // sem agentes.json, vale a branch atual
  if (base && atual.stdout.trim() !== base) return { ok: false, motivo: `o projeto está na branch ${atual.stdout.trim()}; o quadro ${eq.sigla ? `da equipe ${eq.sigla} ` : ""}grava só na ${base}` };
  if (git("status", "--porcelain").stdout.trim()) return { ok: false, motivo: "há alteração pendente no projeto: faça o commit ou desfaça antes" };
  return { ok: true, motivo: null };
}
