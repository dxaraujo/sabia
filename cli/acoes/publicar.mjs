// A parte do git de quem grava pelo painel (as ações do quadro e o Publicar das cerimônias): a base em dia antes, o commit e o
// push depois. O `git` é a função que roda um comando na raiz do projeto e devolve { status, stdout, stderr }.

const falha = (r) => (r.stderr || r.stdout || r.error?.message || "falhou").trim().split("\n").at(-1);

/** Traz a branch base do remoto antes de gravar, como o Atualizar do `fluxo/commit-na-branch-base.md`: `git pull
 *  --rebase` avança a base e põe em cima do remoto o commit local que ficou sem publicar, sem commit de merge. O que
 *  não fecha sozinho (conflito) é desfeito com `git rebase --abort`, e a branch base fica como estava. Com a branch de
 *  `integracao`, o merge dela que ainda não foi publicado nunca passa pelo rebase, que o desfaria com cópias dos commits
 *  das outras equipes: sem nada novo no remoto, a base fica como está; com o remoto à frente, recusa. */
export function atualizarBase(git, integracao = null) {
  if (integracao) {
    const fetch = git("fetch", "--quiet");
    if (fetch.status !== 0) throw new Error(`git fetch: ${falha(fetch)}`);
    if (git("rev-list", "--merges", "@{upstream}..HEAD").stdout.trim()) {
      if (git("rev-list", "--count", "HEAD..@{upstream}").stdout.trim() === "0") return;
      throw new Error(`há um merge ainda não publicado na branch base, e o remoto andou: refaça o merge da ${integracao} sobre o remoto e publique antes de gravar`);
    }
  }
  const pull = git("pull", "--rebase");
  if (pull.status === 0) return;
  git("rebase", "--abort");
  throw new Error(`git pull --rebase: ${falha(pull)}`);
}

/** O erro de depois da gravação: os arquivos ficam alterados, e a mensagem diz onde parou, por quê e o que fazer. */
export const gravouSemCommit = (onde, motivo, caminhos, mensagem) => new Error(`os arquivos foram alterados, mas deu erro na hora do commit (${onde}: ${motivo}). Ficaram alterados: ${caminhos.join(", ")}. Resolva a causa e faça o commit "${mensagem}", ou desfaça a alteração: até lá, o painel não grava`);

/** Tira do repositório as pastas da mudança; os `alterados` já estão gravados, e o erro diz quais são. */
export function removerPastas(git, pastas, { alterados, mensagem }) {
  for (const pasta of pastas) {
    const r = git("rm", "-r", "--quiet", pasta);
    if (r.status !== 0) throw gravouSemCommit(`git rm ${pasta}`, falha(r), alterados, mensagem);
  }
}

/** O commit e o push. Com `soOsCaminhos`, o commit leva só os `caminhos` e as `removidas`, mesmo que haja mais no índice. Se só o
 *  push falha, o commit fica nesta máquina e o erro diz isso. */
export function commitEPush(git, { mensagem, caminhos, removidas, soOsCaminhos = false }) {
  const mexidos = [...caminhos, ...removidas], add = git("add", "--", ...caminhos);
  const commit = add.status === 0 ? git("commit", "--quiet", "-m", mensagem, ...(soOsCaminhos ? ["--", ...mexidos] : [])) : add;
  if (commit.status !== 0) throw gravouSemCommit("git commit", falha(commit), mexidos, mensagem);
  const push = git("push", "--quiet");
  if (push.status !== 0) throw new Error(`o commit "${mensagem}" ficou só nesta máquina; o push falhou: ${falha(push)}`);
}
