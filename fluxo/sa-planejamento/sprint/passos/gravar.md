---
{"resumo": "Monta o sprint-<nn>.md (ou só as linhas novas) e o backlog.md dos itens que a virada tirou; mostra as releases atrasadas ou em risco."}
---
## Entrada

A proposta com o "ok".

## Faça

1. **`sprint-<nn>.md`** em `<planejamento>/sprints/<AAAA>/`, pelo template `sa-planejamento/sprint.md`: cabeçalho
   `# <AAAA>/Sprint <nn> · AAAA-MM-DD → AAAA-MM-DD`, `**Meta:**`, `**Reserva de capacidade:** <n> itens (<p>%)` (com ` · migrados <n>` quando há atendimento migrado), `**Capacidade:** vazão prevista <n> · migrados <n> · sobra <n>`
   (os números da proposta: é o previsto que as métricas comparam com o realizado), a tabela `## Itens`
   (Item · Trabalho · Responsável · Tarefas · iniciada_em · concluida_em, com as datas vazias) e as seções vazias `## Review`, `## Retro` e `## Métricas`. No reabastecimento, só
   acrescente as linhas. A coluna Tarefas fica vazia: quem puxa preenche pela `sa-elm.item`.
2. **`backlog.md`**: os itens que a virada tirou da sprint (`em-andamento` → `elegivel`).
3. **`roadmap.md`**, só se existe: a previsão não se grava (o painel a calcula). Rode `npx sabia roadmap --json` e, se
   alguma release está `atrasada` (passou do Fim sem concluir) ou `em risco` (a previsão depois do Fim), mostre-as
   (`<release> · Fim <data> · previsão <data ou faixa>`) e pergunte "replanejar o roadmap?". Com o sim, depois do
   commit, siga para a `sa-planejamento.inicial` (o roadmap); o roadmap não entra neste commit.
4. Mensagem: `<AAAA>/Sprint <nn>: planejamento` (ou `: reabastecimento`; com a anuência, `: reabastecimento (anuência de <usuario>)`). Grave tudo num commit só, pelo passo
   `commit-na-branch-base`.

## Saída

Os arquivos e a mensagem → passo `commit-na-branch-base`.

## Pare se

Sem condição própria.
