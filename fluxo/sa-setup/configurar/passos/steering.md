---
{"resumo": "Monta os arquivos de orientação do agente que faltam, por alvo: product.md, tech.md e structure.md no Kiro, AGENTS.md no opencode; nunca reescreve um que existe."}
---
## Entrada

Os alvos, o `## Projeto` e o `## Comandos` montados, a linha 9 do W1 (IA já configurada) e, no projeto do zero, as
respostas da entrevista do passo `projeto`.

## Faça

1. **O que falta, por alvo.** Cada alvo tem o seu steering quando:
   - Kiro → `.kiro/steering/` tem `product.md`, `tech.md` e `structure.md`. Falta só um → só esse é montado;
   - opencode → a raiz tem `AGENTS.md` (ou `CLAUDE.md`, que o opencode lê quando não há `AGENTS.md`).
   O projeto que já tem `AGENTS.md` ou `CLAUDE.md` e usa o Kiro tem steering de base pelo passo `ponteiros`: o trio do
   Kiro só é montado se a pessoa pedir (`<n>: gerar` no W1). Nada falta → ➖ e o passo segue.
2. **Monte** pelos modelos, sem `<…>` sobrando:
   [product.md](~/.sabia/framework/skills/sa-setup/assets/steering/projeto/product.md),
   [tech.md](~/.sabia/framework/skills/sa-setup/assets/steering/projeto/tech.md),
   [structure.md](~/.sabia/framework/skills/sa-setup/assets/steering/projeto/structure.md) e
   [AGENTS.md](~/.sabia/framework/skills/sa-setup/assets/steering/projeto/AGENTS.md). Com os dois alvos, o
   conteúdo é o mesmo, dividido no trio e junto no `AGENTS.md`. O `AGENTS.md` criado aqui começa com a linha
   `<!-- criado pela sa-setup do Sabiá -->` (o passo `ponteiros` a usa).
   - **Projeto com código:** do que o passo `projeto` leu (README, build, árvore de pastas, `git log`) e do código
     vizinho. Cada afirmação tem fonte no repositório; o que não tem fica fora, nunca inventado.
   - **Projeto do zero:** das respostas da entrevista. A Estrutura é a que a stack escolhida usa por padrão, marcada
     `(planejada — o esqueleto a confirma)`; a demanda do esqueleto (passo `proximo`)
     atualiza o arquivo quando o código chega.
   - Os comandos não são copiados: o arquivo aponta para o `## Comandos` do `.sabia/sabia.md`.
3. **Mostre no W8**, um bloco por arquivo, com o conteúdo inteiro. A pessoa corrige linha a linha antes do "ok".

Grave com o "ok" do cartão W8, no passo `sabia-md`.

## Saída

→ passo `sabia-md`.

## Pare se

- Nunca reescreva nem complete um arquivo de steering que já existe, nem o `AGENTS.md` ou o `CLAUDE.md` do projeto:
  só cria o que falta.
