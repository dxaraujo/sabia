---
{"resumo": "Lê o MR (O quê · Porquê · Evidência · Risco · Foco · Artefatos afetados, conflitos e threads abertas), o CI do último commit e faz git fetch da branch, sem checkout nem commit."}
---
## Entrada

O MR aberto da branch `<id>` e a pessoa que pode revisar (passo `revisor`).

## Faça

1. Leia o MR pelo `gitlabpr` (`gitlab_obter_mr`): O quê · Porquê · Evidência (CI e o bloco 🔎) · Risco · Foco · Artefatos afetados,
   os conflitos e as threads abertas (`gitlab_comentarios_mr`: o que já foi comentado, por quem e se está resolvido, para
   não repetir achado). Sem o MCP, a pessoa informa o estado do MR.
   Com mais de um repositório, leia os MRs do item (a lista `repositorios` do `status.json`; nos outros, o `gitlabpr` com `projeto` = o `remoto` dele): a
   revisão é do conjunto. Um já mesclado fica só como contexto.
2. Validação do último commit: com CI declarado no `.sabia/sabia.md` (linha CI dos Comandos), o pipeline, lido pelo MCP
   do CI; sem CI, a saída da suíte completa na Evidência do MR.
3. `git fetch origin <branch>`, sem checkout e sem commit (em cada repositório do item, `git -C <pasta> fetch origin <branch>`):
   a spec e os arquivos se leem por `git show origin/<branch>:<caminho>`.
4. Já são achados: Evidência sem o bloco 🔎 da verificação do agente, CI vermelho e conflito com a branch base.
5. MR em Draft: avise que o autor ainda não pediu revisão e só siga com o "sim".

## Saída

O MR lido e os primeiros achados → passo `criterios-revisao`.

## Pare se

- MR em Draft sem o "sim" → pare.
