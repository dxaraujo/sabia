---
{"resumo": "Na branch base (troca com o sim e fica nela até o devolver), diz onde está cada requisito da ficha e o que falta em cada um."}
---
## Entrada

Os artefatos afetados da ficha.

## Faça

1. **Branch base.** `npx sabia gravar preparar --id <id>`, com a pergunta que ele pedir. A sessão fica na base até o
   passo `devolver`: as gravações deste fluxo levam `--ficar`.
2. **Situação.** `npx sabia requisitos situacao <id>` lista cada requisito da ficha, o arquivo e o que falta: sem arquivo, ou só no
   oficial e com texto a mudar → passo `baixar`; cópia sem aprovação → passo `conferir` antes de aprovar; aprovado, na cópia ou
   no oficial, sem nada a mudar → nada a fazer.

## Saída

A situação de cada requisito → passo `baixar`. Todos editados, algum sem aprovação → passo `conferir`. Todos aprovados →
passo `devolver`. Fatia `concluida` com `Publicação: pendente` → passo `conferir`, só para o requisito que a publicação
pulou.

## Pare se

- Fora da branch base sem o "sim" à troca, ou com alteração que não é deste fluxo na árvore → diga o que falta e pare.
