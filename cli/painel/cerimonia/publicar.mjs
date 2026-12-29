// O Publicar: grava a seção no arquivo da sprint e, na review, a nova ordem do backlog, num commit só.
import fs from "node:fs";
import path from "node:path";
import { prepararLote } from "../../acoes/catalogo.mjs";
import { atualizarBase, commitEPush, removerPastas } from "../../acoes/publicar.mjs";
import { integracaoDe } from "../../projeto/equipes.mjs";
import { comFimDeLinha } from "../../projeto/texto.mjs";
import { podePublicar } from "./dados.mjs";
import { MODOS } from "./etapas.mjs";
import { comASecao } from "./secao.mjs";

/** A mensagem de commit que a página propõe: a do fluxo, `<AAAA>/Sprint <nn>: retrospectiva` (ou `review`). */
export const mensagemPadrao = (dados) => `${dados.sprint.chave}: ${MODOS[dados.modo].commit}`;

/** Publicar: só aqui o `sprint-<nn>.md` muda. Depois do `git pull --rebase` (`atualizarBase`), grava a seção como está na página e faz
 *  o commit só do que a página mudou, com a mensagem que a pessoa confirmou, e o push na branch base. `acoes` são as
 *  mudanças do backlog da review (`acoesDoBacklog`): entram no mesmo commit, pelas regras do `acoes/`; a que a
 *  regra recusa (o backlog mudou no pull) cancela o Publicar antes de gravar. Se o commit falha, os arquivos
 *  ficam gravados e o erro diz isso; se só o push falha, o commit fica local e o erro diz isso. */
export function publicar(raiz, dados, estado, { exec, usuario, mensagem, acoes = [] }) {
  const pode = podePublicar(raiz, exec, usuario, dados.equipe ?? null);
  if (!pode.ok) throw new Error(pode.motivo);
  const git = (...a) => exec("git", ["-C", raiz, ...a]);
  const arquivo = dados.sprint.arquivo, texto = String(mensagem ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, 300) || mensagemPadrao(dados);
  atualizarBase(git, integracaoDe(raiz));
  const lote = acoes.length ? prepararLote(raiz, acoes, { usuario, equipe: dados.equipe ?? null }) : { arquivos: {}, remover: [], avisos: [] };
  // cru: o arquivo como está no disco, para manter o fim de linha dele; a regra trabalha com LF
  const cru = {}, ler = (c) => (cru[c] ??= fs.readFileSync(path.join(raiz, c), "utf8")).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n"), antes = { [arquivo]: ler(arquivo) }, depois = { ...lote.arquivos, [arquivo]: comASecao(dados, estado, lote.arquivos[arquivo] ?? antes[arquivo]) };
  const caminhos = Object.keys(depois);
  for (const c of caminhos) antes[c] ??= ler(c);
  if (caminhos.every((c) => depois[c] === antes[c]) && !lote.remover.length && !git("status", "--porcelain", "--", arquivo).stdout.trim()) throw new Error(`nada a publicar: a seção ${dados.secao} do ${path.basename(arquivo)} já está assim no repositório`);
  for (const c of caminhos) fs.writeFileSync(path.join(raiz, c), comFimDeLinha(depois[c], cru[c]));
  // a pasta da spec do item cancelado sai no mesmo commit
  removerPastas(git, lote.remover, { alterados: caminhos, mensagem: texto });
  // a árvore pode ter outra mudança da pessoa: o commit é só do que a página mudou
  commitEPush(git, { mensagem: texto, caminhos, removidas: lote.remover, soOsCaminhos: true });
  return { commit: texto, ...(lote.avisos.length ? { avisos: lote.avisos } : {}) };
}
