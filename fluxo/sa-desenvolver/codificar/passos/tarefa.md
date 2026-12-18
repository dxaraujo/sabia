---
{"resumo": "Uma tarefa por vez, num subagente: TDD pelo ponto de teste e backpressure do trecho tocado; a sessão principal confere, marca, grava o Retomar e faz um commit pequeno."}
---
## Entrada

A primeira tarefa não marcada do `tasks.md` (`N.M` ou `[R<n>]`); no trivial, a mudança pedida é a tarefa única.

## Faça

**Sessão principal**, antes:

1. Grave Fase `implementando`, salvo na Fase `retrabalho`, que fica.
2. Lance o subagente da tarefa (`sa-desenvolver.codificar.tarefa`) com: a tarefa, a pasta de trabalho, o `design.md`
   (pontos de teste, análogo), o `research.md`, o delta, os Comandos de build e teste do `.sabia/sabia.md` e, se a
   tarefa casa com um desvio de toolkit do seu prompt (sem agente: a seção Desvios de toolkit do `.sabia/sabia.md`), a
   skill do desvio, sem marca no `tasks.md` e sem perguntar.

**Subagente da tarefa**, só esta tarefa:

3. Com a skill do desvio, quando veio, faça o ciclo por ela.
4. **Vermelho**: o teste pelo ponto de teste do `design.md` (interface pública, sem mock de detalhe interno), que
   falha pelo motivo certo. O teste de um cenário leva o `CT-nn` no nome (com `ct_no_teste: true` no `acordos.json`, a
   marca `<id> CT-nn`). Defeito: o teste que reproduz e a correção fecham no mesmo ciclo.
5. **Verde**: a menor mudança de produção, imitando o análogo do `design.md`.
6. **Arrumar** só o que acabou de escrever, com os testes verdes.
7. **Backpressure**: compile e rode os testes do trecho tocado (Comandos do `.sabia/sabia.md`, na coluna do módulo de
   cada arquivo alterado; a tarefa que toca dois módulos, ou dois repositórios, roda as duas). Lint e cobertura não rodam
   por tarefa. Vermelho → corrija antes de devolver.
8. Nunca enfraqueça, desabilite ou apague um teste para ficar verde. Sem commit, push, MR, `tasks.md` nem `status.md`.
   O plano é o `design.md`: não o reapresente. Não fale com a pessoa: toda dúvida vai no retorno. Banco só em
   consulta. Fora do escopo da tarefa (refatorar o vizinho, corrigir um defeito alheio, mudar o plano): não faça, anote.
9. Falta algo para fazer a tarefa (tabela, coluna, regra, nome) → não invente: pare e devolva esperado × encontrado ×
   por que importa, com `arquivo:linha`.
10. Devolva, curto: os arquivos tocados, com uma linha sobre cada um; o comando do backpressure com o resultado; o que
    a skill do desvio pede no relatório, se veio; e, se houve, o desvio, a DDL de que a tarefa precisa, o teste que
    parece errado e o que ficou fora do escopo.

**Sessão principal**, depois:

11. `git status --porcelain`: só os arquivos devolvidos mudaram. Rode o backpressure do trecho (a evidência é de quem
    faz o commit).
12. Fora do escopo, vermelho ou arquivo a mais → lance a tarefa de novo, uma vez, com a falha; de novo → passo `desvio`.
    Desvio devolvido → passo `desvio`; DDL → passo `banco`.
13. Verde → marque `- [x]` no `tasks.md`, atualize o Retomar do `status.md` e faça um commit pequeno (padrão de commit do
    `sabia.md`; o id da tarefa do EWM só com `id_no_commit: true` no `acordos.json`).
    Com mais de um repositório, o código vai num commit no repositório dele, e a marca, num do principal.
14. Refatoração preparatória só como tarefa do plano, em commit separado.
15. **No manual**: este passo é da pessoa; o fluxo espera o "terminei".

## Saída

Tarefa marcada e commitada → a próxima tarefa, ou o passo da saída que casar.

## Pare se

- Teste que parece errado: a pessoa decide → pergunte e volte à tarefa com a resposta. Na IA autopilot → grave o
  Retomar e pare com `precisa da pessoa: teste que parece errado`.
- No manual → o fluxo espera o "terminei".
