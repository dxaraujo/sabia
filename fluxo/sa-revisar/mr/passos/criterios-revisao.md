---
{"resumo": "Chama a sa-revisar.revisar num subagente de contexto novo, cópia do agente, com os critérios de revisão C sobre o diff da branch do MR; o relatório apoia a pessoa e não substitui a revisão dela."}
---
## Entrada

O MR lido (passo `ler`).

## Faça

1. Anote o `git status`. Lance a `sa-revisar.revisar` num subagente de contexto novo, cópia deste agente, com a skill
   `sa-revisar`, com os critérios de revisão C, o item `ft-nnn`, o diff `git diff origin/<branch_base>...origin/<branch>`,
   o link do MR e o resultado do CI lido. Com mais de um repositório, um diff por repositório, com a pasta e a branch
   base de cada um.
2. Na volta, confira o `git status`: a revisão não muda nada. Arquivo mudado → diga qual e não use o relatório.
3. Sem a ferramenta de subagente, a revisão do agente não roda nesta sessão: diga isso e siga só com a revisão da
   pessoa.
4. Mostre o relatório à pessoa junto com os achados do passo `ler`. Ele apoia a revisão dela e não a substitui: a
   pessoa lê o diff (pela ordem do Foco) e acrescenta os próprios achados.

## Saída

A lista de achados, do relatório e da pessoa → passo `veredito`.

## Pare se

—
