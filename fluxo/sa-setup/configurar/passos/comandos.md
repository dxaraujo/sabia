---
{"resumo": "Detecta e roda uma vez os comandos e mescla a tabela ## Comandos do .sabia/sabia.md (Ação × módulo)."}
---
## Entrada

Os tipos e módulos do passo `projeto`.

## Faça

1. Proponha (do build, do README, do `AGENTS.md` se houver, ou dos `comandos` do toolkit detectado): dependências,
   compilar, testes, teste do trecho tocado (`{alvo}`), lint e cobertura com o gate, uma coluna por módulo. Todo comando
   roda da raiz e leva o módulo nele mesmo, sem `cd` (`mvn -f backend/pom.xml -q test`, `npm --prefix frontend test`);
   o comando do toolkit, escrito para a raiz do módulo, ganha esse ajuste ao entrar na coluna. Dependências é o que
   prepara uma pasta recém-clonada ou uma worktree nova (`npm ci`; `—` quando o build já baixa, como no Maven).
   **Com mais de um repositório**, as colunas são `<repositório>` ou `<repositório>/<módulo>`, e o comando continua a rodar da raiz do principal,
   com o caminho do repositório nele (`npm --prefix repos/frontend test`, `mvn -f repos/backend/pom.xml -q test`). O principal sem código não
   tem coluna.
2. **Projeto do zero** (🌱): proponha os comandos padrão da stack escolhida (ou os `comandos` do toolkit dela) e
   não rode: Status `⏸️ sem código — confirmados na primeira atualização depois do esqueleto`. O teste do trecho
   tocado fica com o `{alvo}` no formato da ferramenta de teste.
3. Com código e o "ok", rode cada um uma vez (o teste do trecho com um teste que já existe; diga qual) e mostre o status e o
   tempo. `pular` fecha sem rodar, com ⏸️. Falhou → o cartão de bloqueio; a pessoa decide.
4. Monte a tabela `## Comandos` do `.sabia/sabia.md` (Ação × módulo) por mescla: é o steering que o Kiro sempre
   carrega (o Kiro não lê o `AGENTS.md`). É a base do backpressure em camadas: o trecho tocado a cada alteração e a
   suíte completa antes do MR.
5. **CI.** Pergunte "há um MCP de CI configurado, que lê o resultado do pipeline?". Sim: qual MCP, qual tool e como
   usar (o que passar: job, branch ou commit; o que ela devolve). Confira que a tool existe no agente e, com o "ok",
   chame-a uma vez para o último pipeline da branch base. Grave logo abaixo da tabela a linha
   `**CI:** MCP <nome> — <tool> · como usar: <...>`. Não, ou não sabe: `**CI:** não há`. Os passos que precisam do
   pipeline (baseline, validar, revisão do MR e merge) usam esse MCP do jeito gravado; sem CI declarado, o fluxo vale
   igual, com a suíte completa local. Com mais de um repositório, o pipeline é de cada um: diga na mesma linha como passar o projeto
   ao MCP, e qual repositório não tem CI.

## Saída

A tabela montada → passo `git`.

## Pare se

- Nunca feche com "não rodados" depois de um "ok", menos no projeto do zero, em que não há o que rodar.
