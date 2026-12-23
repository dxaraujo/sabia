---
{"resumo": "Uma tabela por funcionalidade: o conferido no código se aprova de uma vez; aprovado fica no oficial como implementado."}
---
## Entrada

Os requisitos escritos, sem dúvida aberta.

## Faça

1. Mostre a tabela da funcionalidade: Requisito · Título · Condições · Origem (código, extração 🟢, documento conferido) · Arquivos ligados. Dê
   o caminho de cada arquivo, para quem quiser ler inteiro, e mostre o texto do que a pessoa pedir.
2. Pergunte uma vez: "Aprovo os <n> de uma vez, ou quer tirar algum?". Só entra na aprovação em grupo o que foi conferido no código; o que
   depende da palavra de alguém é mostrado inteiro, um por um.
3. Com o "sim": `npx sabia requisitos aprovar <requisitos> --implementado`. O que não foi aprovado fica no mesmo lugar, em análise.
4. O documento antigo cujo conteúdo passou inteiro → pergunte se ele sai (`git rm`); sem o "sim", fica onde está.

## Saída

Os arquivos que os comandos listam → passo `gravar`, commit `requisitos: documenta <funcionalidade>`.
