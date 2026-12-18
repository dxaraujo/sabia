---
{"resumo": "Entrada do configurar: inicial, atualização ou aplicar os dados de uma sa-elm.setup; sempre na sessão sem agente."}
---
## Entrada

Um pedido: "configurar o Sabiá" (inicial), "atualizar a configuração do Sabiá", "regenerar os agentes", "ligar o
toolkit", ou a passagem da `sa-elm.setup` chamada direto, com os dados do ELM para aplicar.

## Faça

1. Dentro de um agente `sa-*` → diga que a `sa-setup` roda na sessão sem agente, porque grava o harness que os
   agentes não editam, e pare.
2. Leia o [wizard.md](~/.sabia/framework/skills/sa-setup/references/wizard.md) antes da primeira mensagem.
3. Raiz do repositório: `git rev-parse --show-toplevel`. Sem git → avise que o fluxo depende de branch e MR e
   ofereça criar o repositório na pasta atual: `git init` com o sim da pessoa (a branch base é decidida no passo
   `git`). Sem o sim → fim.
4. **Projeto do zero:** a raiz não tem código, só `.git/`, `.gitignore`, `.gitattributes`, `README*`, `LICENSE*`
   e pastas de ferramenta (`.kiro/`, `.opencode/`, `.sabia/`, `.vscode/`, `.idea/`). Guarde o modo 🌱: os passos
   `projeto`, `comandos`, `git`, `verificacao`, `steering`, `backlog`, `conferir` e `proximo` têm o caminho dele.
5. **Sabiá 2:** o `.sabia/config/agentes.json` existe sem a chave `equipes` → diga que o projeto ainda é do Sabiá 2 e
   que a migração é do CLI: `npx sabia atualizar` na raiz, que pede a sigla, cadastra a equipe e gera a
   `.sabia/migracao-v3.md`; depois, volte a "atualizar a configuração do Sabiá". Pare.
6. Veio da `sa-elm.setup` → guarde os dados (chave `elm`, texto da seção ELM): o passo `elm` os usa sem
   chamar de novo.

## Saída

Sessão sem agente → passo `pre-checagem`. Dentro de um agente, ou sem git e sem o sim para o `git init` → fim.

## Pare se

- Dentro de um agente `sa-*`: diga e pare.
- Projeto do Sabiá 2 (sem a chave `equipes`): o `npx sabia atualizar` vem antes.
