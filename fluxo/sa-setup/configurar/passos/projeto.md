---
{"resumo": "Propõe tipos, stack, módulos e regras críticas com a fonte e mescla no ## Projeto do .sabia/sabia.md."}
---
## Entrada

O repositório.

## Faça

**Antes, os repositórios.** O produto está só neste repositório? Com outros (backend e frontend separados, por exemplo), pergunte de cada um o
nome curto, a url do git (a mesma que o time usa, sem usuário nem senha) e o caminho a partir desta raiz (sugira `repos/<nome>`). Este é o
principal, o que guarda o `.sabia/` e as specs, e pode não ter código. O que ainda não está nesta máquina: com o "sim", `git clone <url>
<caminho>`, porque os itens abaixo leem cada um. Um repositório só → a chave `repositorios` não entra.

Com mais de um, faça os itens 1 e 3 em cada repositório: tipos, stack e regras críticas com o nome dele na frente (`frontend: Angular 20`), e os
módulos como `<repositório>` ou `<repositório>/<módulo>`.

1. Leia o `README*`, o `AGENTS.md` e o steering do projeto (se houver, só como fonte), o `CONTRIBUTING*`, os arquivos de build da raiz e dos módulos (`pom.xml`,
   `build.gradle*`, `package.json`, `pyproject.toml`, `go.mod`, `*.csproj`, `Cargo.toml`, `Makefile`), a árvore de
   pastas (2 a 3 níveis) e `git log --oneline -20`. `AGENTS.md` ou steering próprio (`.kiro/steering/*.md` fora do
   `sabia.md`) mostram que o projeto já tem IA configurada: liste-os no W1 e use-os como steering de base, sem alterar. Vale também para o `CLAUDE.md` e os outros arquivos de entrada que o Reversa cria: o Sabiá nunca os altera, e o passo `ponteiros` os liga aos alvos. O que falta, o passo `steering` cria.
2. **Projeto do zero** (🌱): não há o que ler. Entreviste pelo cartão W1-Z, uma pergunta por mensagem: o que o
   sistema faz e para quem; objetivos e o que fica fora; o tipo (tabela de tipos do
   [toolkits.md](~/.sabia/framework/skills/sa-setup/references/toolkits.md)); a stack, com linguagem, framework,
   banco e versões (sugira pela `stack` dos toolkits instalados, se houver, e pelo padrão de mercado do tipo); os
   módulos planejados; as regras críticas que já se sabem. Tudo com a fonte 🙋. O `## Projeto` ganha a linha
   `| Situação | do zero — o esqueleto é o primeiro item do backlog | sa-setup |`.
3. Com código, proponha no cartão W1 tipos (tabela de tipos do
   [toolkits.md](~/.sabia/framework/skills/sa-setup/references/toolkits.md)), stack, módulos e regras críticas (as
   que, violadas, causam perda de dado, duplicidade ou falha em produção), cada um com a fonte.
4. Com o "ok", monte a seção `## Projeto` do `.sabia/sabia.md` por mescla: acrescente o que falta e nunca reescreva
   o que já existe. O `AGENTS.md` do projeto não é alterado.

## Saída

O `## Projeto` montado → passo `comandos`.

## Pare se

- O principal é outro repositório → o Sabiá se configura nele.
- Nunca reescreva o que a seção `## Projeto` já tem, nem altere o `AGENTS.md`.
