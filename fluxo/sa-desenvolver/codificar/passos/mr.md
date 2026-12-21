---
{"resumo": "Texto do MR pelo template (O quê · Porquê · Evidência · Risco · Foco · Artefatos afetados), commit, push, conferência no remoto e MR pelo gitlabpr."}
---
## Entrada

A branch verificada, com lições aprendidas e as-built, o resumo da revisão do agente e o bloco 🔎.

## Faça

1. Texto pelo `.gitlab/merge_request_templates/Default.md` do projeto ou, sem ele, pelo template
   `sa-desenvolver/pr.md`. Título `<ft-nnn> — <título>`. Seções: O quê · Porquê · Evidência (CI, 🔎, revisão do agente) ·
   Risco (Reversível?, DDL pendente `bd-nnn`, ADRs) · Foco (como ler) · Artefatos afetados · Lições aprendidas (só no trivial)
   · Desvios e Em aberto (só no trivial da IA autopilot, que não tem `status.md`).
2. Entrega, nesta ordem:
   1. commit do que faltar, com a árvore limpa;
   2. push da branch (com o "sim");
   3. conferência no remoto: `git fetch` e `git rev-parse HEAD` = `git rev-parse origin/<branch>`;
   4. MR pelo `gitlabpr`: já existe (retrabalho) → o push o atualizou, atualize a descrição; senão
      `gitlab_criar_mr` (destino `<branch_base>`, `remover_origem: true`: o MR já nasce com "apagar a branch de origem após o
      merge" marcado). Sem o MCP, a pessoa abre o MR com essa opção marcada e passa o link.
   **Tags.** Com `tags_no_mr` do `acordos.json` ligado (o padrão; `false` desliga), as `tags` do item no `backlog.md` vão
   como `labels` no `gitlab_criar_mr`, e a descrição ganha, logo abaixo do título, a linha `Tags: <tags> · Release:
   <release do roadmap.md em que o item está, ou —>` (na sub-release, `<sub> · dentro de <release>`). As tags das
   releases não entram nas labels. No retrabalho, a linha se atualiza na descrição.
   **Com mais de um repositório**, um MR em cada um que tem commit, o do principal entre eles (só com a spec, quando ele não tem código).
   Todos com o mesmo título, cada um com a Evidência do repositório dele e a seção MRs do item. Abra primeiro os dos outros e por último o do
   principal; depois, complete a seção em cada descrição, porque o link só existe com o MR aberto (sem como editar pelo MCP, um comentário no MR
   com os links). A linha da spec é o link da pasta na branch do principal.
   Repositório da tabela sem commit nenhum → com o "sim", tire a linha e apague a branch dele.
3. No `status.md`: com mais de um repositório, o MR (`!<iid> <url>`) e o Estado `aberto` de cada linha da tabela, e no campo MR o do principal. Fase `pr-aberto`, MR `!<iid> <url>` e o Retomar; commit e push.

**`elm/` antes do MR** (só com ELM). Confira cada arquivo de `elm/` da fatia: `status: stable` com `verified`, na branch
base, e nenhuma decisão nova (Desvios do `status.md`, Decisões da ficha) que mude a regra de um artefato afetado sem o
arquivo ter sido reaprovado depois dela. Falta algo → o MR abre com o aviso no topo ("`elm/` pendente: <ids> — <rascunho
| desatualizado pela D-nn | fora da branch base>"), o Em aberto do `status.md` ganha a linha ao especificador com
`Bloqueia: merge`, e diga "editar o elm/ da <id>" no `sa-especificador`. Reaprovado → a `sa-plano.replanejar` recopia o
delta.

## Saída

MR aberto ou atualizado → passo `avisar`.

## Pare se

- Um dos MRs não abriu → grave os que abriram na tabela, diga qual falta e pare: a próxima entrada abre só o que falta.
- Push sem o "sim" → não há MR: pare com o título e o texto prontos.
- Remoto diferente do local → diga o que falta e pare.
