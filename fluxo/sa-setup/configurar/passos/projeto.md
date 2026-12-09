---
{"resumo": "Propõe tipos, stack, módulos e regras críticas com a fonte e mescla no ## Projeto do .sabia/sabia.md."}
---
## Entrada

O repositório.

## Faça

1. Leia o `README*`, o `AGENTS.md` e o steering do projeto (se houver, só como fonte), o `CONTRIBUTING*`, os arquivos de build da raiz e dos módulos (`pom.xml`,
   `build.gradle*`, `package.json`, `pyproject.toml`, `go.mod`, `*.csproj`, `Cargo.toml`, `Makefile`), a árvore de
   pastas (2 a 3 níveis) e `git log --oneline -20`. `AGENTS.md` ou steering próprio (`.kiro/steering/*.md` fora do
   `sabia.md`) mostram que o projeto já tem IA configurada: liste-os no W1 e use-os como steering de base, sem alterar. Vale também para o `CLAUDE.md` e os outros arquivos de entrada que o Reversa cria: o Sabiá não os cria nem altera, e o passo `ponteiros` os liga aos alvos.
2. Proponha no cartão W1 tipos (tabela de tipos do
   [toolkits.md](~/.sabia/framework/skills/sa-setup/references/toolkits.md)), stack, módulos e regras críticas (as
   que, violadas, causam perda de dado, duplicidade ou falha em produção), cada um com a fonte.
3. Com o "ok", monte a seção `## Projeto` do `.sabia/sabia.md` por mescla: acrescente o que falta e nunca reescreva
   o que já existe. O `AGENTS.md` do projeto não é alterado.

## Saída

O `## Projeto` montado → passo `comandos`.

## Pare se

- Nunca reescreva o que a seção `## Projeto` já tem, nem altere o `AGENTS.md`.
