// A gravação de uma ação do painel: um commit direto na branch base, com push, como o `fluxo/commit-na-branch-base.md`:
// só na branch base, com a árvore limpa, depois do pull.
import fs from "node:fs";
import path from "node:path";
import { equipeDoCli, integracaoDe, planDe } from "../projeto/equipes.mjs";
import { MAPA } from "../migracao/mapa.mjs";
import { requisitosDaAcao } from "../requisitos/requisitos.mjs";
import { refazerMapa } from "../migracao/sincronia.mjs";
import { statusDoProjeto } from "../situacao/status.mjs";
import { preparar } from "./catalogo.mjs";
import { atualizarBase, commitEPush, gravouSemCommit, removerPastas } from "./publicar.mjs";
import { comFimDeLinha } from "../projeto/texto.mjs";
import { podeGravar } from "../projeto/quem.mjs";

const lerSeHouver = (f) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null);

/** Faz a mudança: confere a branch e a árvore, `git pull --rebase` (`atualizarBase`), grava, commit e push. O que falha
 *  depois da gravação não desfaz nada: o erro diz o que mudou e onde parou. Só a recusa da regra dos requisitos devolve os
 *  arquivos ao que eram. Se só o push falha, o commit fica local e o erro diz isso. */
export function executar(raiz, pedido, { exec, usuario, agora = new Date(), equipe = null }) {
  const pode = podeGravar(raiz, exec, usuario, equipe);
  if (!pode.ok) throw new Error(pode.motivo);
  const git = (...a) => exec("git", ["-C", raiz, ...a]), hoje = agora.toISOString().slice(0, 10);
  atualizarBase(git, integracaoDe(raiz));
  // concluir a fatia ou o bug depende do MR mesclado
  const mesclados = pedido.tipo === "concluir" ? itensMesclados({ projeto: raiz, exec, agora, usuario, equipe }) : null;
  const mudanca = preparar(raiz, { ...pedido, sonda: false }, { usuario, agora, mesclados, equipe, exec });
  const antes = gravarArquivos(raiz, git, mudanca), caminhos = Object.keys(antes);
  // o mapa da migração e os requisitos acompanham a mudança no mesmo commit
  const mapa = atualizarMapa(raiz, { equipe, hoje, caminhos, commit: mudanca.commit });
  if (mapa) { antes[mapa.arquivo] = mapa.antes; caminhos.push(mapa.arquivo); }
  let requisitos;
  try { requisitos = requisitosDaAcao(raiz, pedido, { hoje, equipe }); } catch (e) { devolverArquivos(raiz, git, antes, mudanca.remover); throw e; }
  // a árvore estava limpa: o que está no índice é só o desta mudança
  commitEPush(git, { mensagem: mudanca.commit, caminhos: [...new Set([...caminhos, ...requisitos.caminhos])], removidas: mudanca.remover });
  return { commit: mudanca.commit, avisos: [...mudanca.avisos, ...requisitos.avisos], ...(mudanca.id ? { id: mudanca.id } : {}) };
}

/** Os itens com o MR já mesclado, pelo quadro (o GitLab ou, sem ele, o git): id → { em }. */
const itensMesclados = (opcoes) => Object.fromEntries(statusDoProjeto(opcoes).quadro.itens.filter((c) => c.mesclado).map((c) => [c.id, c.mesclado]));

/** Grava os arquivos e tira as pastas da mudança. → { caminho: o texto de antes }, nulo no arquivo que ela cria. */
function gravarArquivos(raiz, git, { arquivos, remover, commit }) {
  const antes = Object.fromEntries(Object.keys(arquivos).map((c) => [c, lerSeHouver(path.join(raiz, c))]));
  for (const [c, texto] of Object.entries(arquivos)) {
    fs.mkdirSync(path.dirname(path.join(raiz, c)), { recursive: true });
    fs.writeFileSync(path.join(raiz, c), comFimDeLinha(texto, antes[c]));
  }
  removerPastas(git, remover, { alterados: Object.keys(arquivos), mensagem: commit });
  return antes;
}

/** Na migração, refaz o mapa de cenários quando a mudança toca o planejamento. → { arquivo, antes } ou nulo, se nada mudou. */
function atualizarMapa(raiz, { equipe, hoje, caminhos, commit }) {
  const dela = equipeDoCli(raiz, { equipe }), pasta = dela?.planejamento ?? planDe(raiz), arquivo = `${pasta}/${MAPA}`;
  if (caminhos.includes(arquivo) || !caminhos.some((c) => c.startsWith(`${pasta}/`))) return null;
  const antes = lerSeHouver(path.join(raiz, arquivo));
  try { return refazerMapa(raiz, pasta, { hoje, equipe: dela?.sigla }) ? { arquivo, antes } : null; }
  catch (e) { throw gravouSemCommit(`refazer o ${MAPA}`, e.message, caminhos, commit); }
}

/** Devolve os arquivos ao que eram: o que a ação criou é apagado. */
function devolverArquivos(raiz, git, antes, removidas) {
  for (const [c, texto] of Object.entries(antes)) {
    if (texto === null) fs.rmSync(path.join(raiz, c), { force: true });
    else fs.writeFileSync(path.join(raiz, c), texto);
  }
  git("reset", "--quiet");
  for (const pasta of removidas) git("checkout", "--", pasta);
}
