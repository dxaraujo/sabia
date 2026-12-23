---
{"resumo": "Na branch base de uma equipe que já existe, atualizada, roda o sabia equipes adicionar e mostra o que ele mudou."}
---
## Entrada

A sigla, o nome, a branch base e a de integração, se há.

## Faça

1. Esteja na branch base de uma equipe que já existe (na segunda equipe, a da primeira), com a árvore limpa (`git status
   --porcelain`) e em dia: `npx sabia gravar preparar`.
2. Avise: quem tem commit local no planejamento publica antes. Mostre o que vai mudar (a pasta que se move, a que nasce,
   as branches) e peça o "sim".
3. Rode `npx sabia equipes adicionar <sigla> --nome "<nome>" --base <branch> -y`, com `--integracao <branch>` se a
   pessoa a quis.
4. Mostre `git status --short` resumido e os avisos do CLI: os arquivos que citam o caminho antigo e os links que quebram.
   Proponha a correção de cada um; com o "sim", corrija e ponha no índice.
5. Branch base com outro nome num repositório → grave `branches_base` (`{"<repositório>": "<branch>"}`) na equipe nova do
   `agentes.json`, rode `npx sabia agentes gerar --gravar`, troque a tabela da seção Repositórios do `sabia.md` pela que ele imprimiu e
   ponha os dois arquivos no índice.

## Saída

Tudo no índice, com a mensagem de commit que o CLI mostrou (no passo da gravação, o commit vai sem dizer os arquivos) → passo `commit-na-branch-base`.

## Pare se

- O CLI recusou → mostre o motivo como veio; sigla ou branch → passo `dados`; alteração sem commit ou arquivos soltos →
  a pessoa resolve antes.
- Nunca mova a pasta nem edite `equipes` à mão, salvo o `branches_base` do item 5.
