---
{"resumo": "MR aberto com thread não resolvida, CI vermelho, conflito ou atrás da base num projeto fast-forward: Fase retrabalho, conversas e achados 'corrige' viram tarefas [R<n>] e a branch se reconcilia por rebase na branch base."}
---
## Entrada

O MR da branch (link no `status.md`; no trivial, pela branch), lido pelo `gitlabpr` (`gitlab_obter_mr`). Sem o
MCP, a pessoa diz o estado.

## Faça

Com mais de um repositório, leia o MR de cada linha da tabela: o retrabalho é só nos que têm achado, e a tarefa diz em qual. O que já foi
mesclado não reabre: mudança nele pede uma branch `<id>` nova pela base e outro MR (troque o MR da linha e registre em Desvios, Tipo `repositório`).

Sem MR aberto, ou MR sem thread aberta, CI verde, sem conflito e em dia com a base (quando o projeto é fast-forward
ou semi-linear) → nada a fazer; siga.

1. Grave Fase `retrabalho` no `status.md`. O passo `tarefa` não a troca; os passos `revisar` e `verificar` gravam
   `revisando` e `verificando`, e o passo `mr`, a Fase `pr-aberto`.
2. Leia as conversas abertas do MR (`gitlab_comentarios_mr(so_abertas=true)`): cada uma vem com o arquivo, a linha
   e o texto do revisor. Sem o MCP, a pessoa cola os comentários.
   Cada achado triado como `corrige` na `sa-revisar.mr`, e cada conversa aberta do revisor que pede mudança, vira uma
   tarefa `[R<n>]` no `tasks.md`; no trivial, corrija direto. A conversa do revisor com destino `volta-plano` →
   `sa-plano.replanejar`; com `volta-spec` → Em aberto ao especificador (`MR !<iid>: <a conversa>` · Bloqueia: MR).
   **IA autopilot**: a conversa que pergunta ou discute, sem pedir mudança, vai ao Em aberto (`MR !<iid>: <a conversa>`
   · Para quem: o revisor · Bloqueia: MR). Responder e resolver as conversas é da pessoa.
3. Validação vermelha (o pipeline, se há CI declarado; senão, a suíte local): a falha vira tarefa.
4. Conflito, ou a branch atrás da base num projeto fast-forward ou semi-linear (o `gitlab_mesclar_mr` recusou):
   commit do `status.md` e do `tasks.md` (o git não faz rebase com a árvore suja), o rebase do passo `atualizar` (com
   o "sim"), resolva e rode o backpressure do trecho, e publique
   com `--force-with-lease`. O rebase muda os commits: o GitLab pode zerar a aprovação, conforme o projeto.
5. No fim, o mesmo MR é atualizado (passo `mr`).

## Saída

Tarefas de retrabalho no `tasks.md` (ou nada a fazer) → passo `tarefa`; conversa `volta-plano` → `sa-plano.replanejar`.

## Pare se

- MR fechado sem merge → mostre e pare.
