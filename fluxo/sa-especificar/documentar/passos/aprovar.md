---
{"resumo": "Uma tabela por funcionalidade: o conferido no código se aprova de uma vez; aprovado vai direto a docs/requisitos/."}
---
## Entrada

Os requisitos escritos, sem dúvida aberta.

## Faça

1. Mostre a tabela da funcionalidade: Requisito · Título · Condições · Origem (código, extração 🟢, documento conferido) · Arquivos ligados. Dê
   o caminho de cada arquivo, para quem quiser ler inteiro, e mostre o texto do que a pessoa pedir.
2. Pergunte uma vez: "Aprovo os <n> de uma vez, ou quer tirar algum?". Só entra na aprovação em grupo o que foi conferido no código; o que
   depende da palavra de alguém é mostrado inteiro, um por um.
3. Com o "sim": `npx sabia requisitos aprovar <requisitos>` e, em seguida, `npx sabia requisitos mover <requisitos>`, que os leva a
   `docs/requisitos/<funcionalidade>/`. O que não foi aprovado fica em `<planejamento>/requisitos/`, em análise.
4. O documento antigo cujo conteúdo passou inteiro → pergunte se ele sai (`git rm`); sem o "sim", fica onde está.

## Saída

Os arquivos que os comandos listam → passo `gravar`, commit `requisitos: documenta <funcionalidade>`.
