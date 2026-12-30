---
{"resumo": "Migração: descobre, regra a regra, o que o sistema novo já faz, com o lugar no código, e grava o confronto com a data e o commit em que foi olhado."}
---
## Entrada

O molde fechado (com a `migration/`, não há molde: as decisões do passo `origem-reversa`) e o código do sistema novo. O sistema
novo ainda não existe → siga ao passo `itens`. Existe, mas não tem nada do que migra: pergunte à pessoa e, com o sim, siga ao
passo `itens` sem confronto.

## Faça

1. **Já existe um confronto?** O `confronto*.md`, `cruzamento*.md` ou `comparacao*.md` da extração sai no inventário, com a
   situação de cada regra ou de cada tema. Procure também nas outras branches do repositório dela. Marca própria vale pelo que a
   legenda do arquivo diz; sem legenda, pergunte. O comando avisa quando o código citado mudou depois dele: essas se refazem.
2. **Por tema primeiro.** Para cada casa da grade (com a `migration/`, cada contexto), mostre o que ela pede em uma linha e pergunte se o sistema novo já atende
   outro caso assim. "Não" fecha a casa inteira; "sim" ou "não sei" vai regra a regra.
3. Procure cada regra em todos estes lugares, não só no código: tabelas de domínio e de parâmetro, configuração, definição de
   processo, telas, testes e o guia de como estender o sistema. Regra em tabela é carga, não código.
4. Escreva `.sabia/local/confronto.md`:

   ```
   # Confronto com o sistema novo

   **Sistema novo:** <pasta do repositório> · commit <hash>

   | Regra | Estado | Onde |
   |---|---|---|
   | BIB-EMP-01 | já existe | `LimiteService.java:18` |
   | BIB-EMP-02 | não achada | procurei "prazo" em regras, parâmetros e telas |
   ```

   Estado ∈ `já existe` · `tem parte` · `faz diferente` · `não achada` · `a conferir` · `sem par`. Na `não achada`, o Onde diz o
   que foi procurado: não achar não prova que não existe.
5. Mostre o resumo por casa (ou por contexto) e confirme com a pessoa. `já existe` só sai do projeto com o "sim" dela e o lugar no código;
   `tem parte` e `faz diferente` são item, com o tamanho só do que falta (na `faz diferente`, vale a política do passo
   `origem-reversa`); `sem par`: pergunte se vai ao "não vai".

## Saída

O confronto com o ok → passo `itens`. Ao gravar o projeto, ele e o molde (sem a `migration/`) passam para a pasta do planejamento.
