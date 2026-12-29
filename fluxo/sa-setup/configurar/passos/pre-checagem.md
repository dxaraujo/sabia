---
{"resumo": "Confere o ambiente da máquina (git, Node com npm, uv, a ferramenta), mostra numa tabela o que tem e o que falta e oferece instalar; depois alvos e versão do Sabiá; com agentes.json existente, entra em atualização."}
---
## Entrada

A raiz do repositório.

## Faça

1. **Ambiente da máquina.** Rode os comandos fixos abaixo, cada um sozinho, e leia só a versão que eles imprimem.
   Nada é gravado: o resultado só vai para a tabela **Ambiente da máquina** do cartão W0.

   | Item | Comando | Precisa? |
   |---|---|---|
   | git | `git --version` | sim |
   | Node.js | `node --version` | sim, 18 ou mais novo |
   | npm | `npm --version` | sim |
   | uv | `uv --version` | sim: roda o script de transcrição da `sa-especificar` |
   | uvx | `uvx --version` | sim: sobe os MCPs `gitlabpr` e `elm` |
   | Kiro CLI (Kiro) | `kiro-cli --version` | com o Kiro nos alvos, se a sessão não é da IDE; valida os agentes no passo `conferir` |
   | opencode (opencode) | `opencode --version` | com o opencode nos alvos |
   | openspec | `openspec --version` | não; o passo `formato-spec` o exige se o formato for OpenSpec |
   | node-pty | `npm ls -g --depth=0 node-pty @lydell/node-pty` | não; o terminal do agente no `sabia painel` |
   | Chrome (Playwright) | Linux/WSL: `google-chrome --version` · macOS: `ls "/Applications/Google Chrome.app"` · Windows: `Test-Path "$env:ProgramFiles\Google\Chrome\Application\chrome.exe"` | não; desejável com front-end — o passo `navegador` liga o MCP do Playwright |

   O comando que não existe ou falha → ❌ no obrigatório, ➖ no opcional. Node abaixo do 18 → ❌ com a versão achada.
   As variáveis de credencial dos MCPs não entram aqui: o agente não as lê, e o MCP as testa na etapa 3.
2. **Faltou algo obrigatório** → o cartão de bloqueio W0-B, com os comandos de instalação do sistema da pessoa
   (Linux ou WSL pelo `uname -s` e `/proc/version`; macOS; Windows pelo PowerShell), e a pergunta se instala agora.
   Com o sim, rode um comando por vez, mostrando cada um antes; o que pede senha de administrador (`sudo`, instalador
   gráfico) a pessoa roda. Depois, rode de novo os comandos do item 1 e mostre a tabela atualizada. O opcional que
   falta só ganha a sugestão na linha, sem perguntar.
3. **Alvos** (`alvos` do `agentes.json`: `kiro` · `opencode`): os do `.sabia/instalacao.json`, que o
   `npx sabia instalar` gravou com as skills em `.agents/skills/` e os MCPs de cada um (`.kiro/settings/mcp.json`,
   `opencode.json`). A ferramenta desta sessão fora deles → o comando `npx sabia atualizar -a <esta>` (acrescenta; as de antes ficam)
   na raiz. Sem o `.sabia/instalacao.json`, o Sabiá não está no projeto: o comando `npx sabia instalar` e pare.
   O Kiro vale só no motor v3 (a IDE ou `kiro-cli chat --agent-engine v3`).
4. **Versão:** a instalada é o `versao` do `.sabia/instalacao.json`. Projeto configurado com outra (o `sabia` do
   `agentes.json`) → ⚠️: regenere os agentes com a instalada; para outra versão, `npx sabia@<versão> atualizar`.
5. **Modo:** projeto do zero (passo `inicio`) → 🌱, com a tabela de etapas do W0 e a linha "a pasta está vazia: eu
   pergunto o produto e a stack, e o esqueleto do código vira o primeiro item do backlog". Com
   `.sabia/config/agentes.json` → atualização: mostre a configuração atual (cartão W0-A) e pergunte o
   que muda ("nada: só regenerar os agentes" é resposta válida). Nos passos seguintes, só o que muda é perguntado; o
   resto vem do que está gravado. O `## Projeto` com a linha Situação `do zero` e a raiz agora com código → ⚠️ nas
   linhas 1 e 2 do W0-A ("o esqueleto chegou: refazer Projeto e Comandos"); refeitas, a linha Situação sai.

## Saída

Pré-checagem com o "ok" → passo `projeto`. Falta uma ferramenta obrigatória e a pessoa não instala agora, ou o Sabiá
não está no projeto (sem `.sabia/instalacao.json`) → diga como instalar e fim.

## Pare se

- Falta git, Node 20.12+ com npm, uv ou uvx, e a pessoa não instala: sem eles, o gerador, os MCPs e a transcrição não rodam.
- Um comando de instalação falhou: mostre o erro, a página oficial da ferramenta, e não tente outro caminho sozinho.
