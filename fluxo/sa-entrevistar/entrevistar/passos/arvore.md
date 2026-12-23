---
{"resumo": "Monta a árvore só do trecho tocado, responde sozinho o que tem fonte pela sa-pesquisar.pesquisar e separa a regra de negócio da lacuna de rotina."}
---
## Entrada

O item e o documento (Decisões, Em aberto) e a ATA do item, se existir.

## Faça

1. **Ler.** As Decisões e o Em aberto já gravados e a ATA. Para "responder o em aberto", a árvore são as linhas do Em
   aberto.
2. **Árvore.** Só do trecho tocado: escopo → atores → comportamento → exceções → dados → integrações → não funcionais
   → fora de escopo. Ordene para que a resposta de cima mude as de baixo.
3. **Pistas.** Use as que o documento e a pessoa já deram, sem perguntar antes; só as peça se a pesquisa não achar o trecho.
4. **Fatos.** O que tem fonte, responda sozinho com a `sa-pesquisar.pesquisar`, num subagente de contexto novo, cópia
   deste agente, com a skill `sa-pesquisar`: o vigente (o oficial dos requisitos → specs arquivadas → pasta local do ELM → ELM ao vivo), o código, os ADRs e o
   GL ou o glossário. Confira o `git status` antes e depois: a pesquisa não muda nada. Sem a ferramenta de subagente, ou
   já num subagente (que não lança outro), rode a `sa-pesquisar.pesquisar` você mesmo, só em leitura. Fato encontrado
   vira Decisão com a fonte e não ocupa a pessoa. Com a extração do Reversa, o `questions.md` e o `gaps.md` do trecho tocado
   entram na árvore: o 🟢 responde sozinho, o 🟡 se confere no código e o 🔴 vai à pessoa ([reversa.md](~/.sabia/framework/skills/sabia/references/reversa.md)).
5. **Separar.** Regra de negócio sem fonte → vai à pessoa. Lacuna de rotina → suposição, com a recomendação.

## Saída

A árvore ordenada, com o que tem fonte respondido → passo `rodadas`.
