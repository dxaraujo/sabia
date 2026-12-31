---
{"resumo": "Monta o rascunho com todos os épicos e fatias verticais, com tamanho e fonte; nenhuma linha do inventário fica de fora sem a pessoa dizer."}
---
## Entrada

O inventário confirmado. Com a `migration/`, sem molde: as decisões do passo `origem-reversa` e os Épicos por contexto.

## Faça

1. Escreva `.sabia/local/projeto.md` pelo template `sa-planejamento/projeto.md`. A pasta não vai ao git.
2. **Épicos** `E1`, `E2`…: um por resultado que o cliente reconhece. **Fatias** `F1`, `F2`…: verticais, verificáveis
   sozinhas, com o título do comportamento. O tamanho é P, M ou G; maior que G se divide. A primeira fatia do projeto é a
   mais fina que prova o caminho inteiro.
3. O item que já está no `backlog.md` entra com o id dele, e a célula vazia não apaga o que ele tem.
4. **Fonte** em toda fatia: o trecho do inventário. Confira a volta: cada linha do inventário está em pelo menos uma
   fatia. As que ficaram de fora vão à pessoa: "entra em qual fatia, ou não vai?".
5. Mostre a tabela inteira e deixe a pessoa ajustar em lote (juntar, dividir, tirar, mudar tamanho).

**Origem Reversa**, também:

- Ponha no topo `**Extração:** <pasta>`: com ela, o `npx sabia projeto` recusa o rascunho enquanto houver regra 🟢 fora
  dos itens, do "já existe" e do "não vai", lacuna 🔴 sem dono ou a linha `**Quando discordam:**` por preencher (sem a
  `migration/`, também a regra sem casa no molde). Ponha também `**Confronto:** <arquivo>` e `**Virada:** <ref>`, o item que
  desliga o legado.
- Um épico por **casa da grade** (grupo · categoria), na ordem de quem depende de quem; casa grande demais, mais de um. Cada
  grupo é uma release. As fatias saem das regras e dos critérios de aceite da casa. Com a `migration/`, não há molde: um épico
  por **contexto** (`npx sabia reversa migracao`, Épicos por contexto; o contexto grande, ele avisa: divida pelas units), com o contexto na Fonte da linha do épico (`BC-01
  Circulação`; sem contextos, a unit), mais os de fundação, paridade e troca (a Fonte diz `fundação`, `paridade` ou `troca`). A
  fatia que cita regra fica sob o épico do contexto da unit dela; a que não cita, sob o de fundação, paridade ou troca, salvo a de
  especificação. Na **Fonte**, os ids: `BIB-EMP-01..07`,
  `emprestimo/RF-02` (vale pelas regras da Origem do requisito), `emprestimo/R3` (a regra sem id próprio). Só a fatia e o bug
  cobrem regra; o épico, não.
- Com a `migration/`, a tabela de itens ganha as colunas **Tipo de fatia** (fundação, especificação, implementação ou paridade;
  obrigatória em toda fatia) e **Verificação** (padrão ou reforçada; vazia, sai da conta).
- Com a `migration/`, o tamanho da fatia que leva cenários sai da conta deles (os de `parity_tests/` das regras que ela cita; o
  Esquema do Cenário vale 1 e o `@meta` não conta): P até 5, M de 6 a 12, G acima de 12 ou com decisão aberta. O declarado
  diferente é aviso, e vale o declarado; a fatia sem cenário segue o declarado. A fatia G ou de paridade (e a de integração
  externa ou sincronização com o legado) tem a verificação reforçada: com `padrão`, o `npx sabia projeto` avisa.
- Com a `migration/`, a fatia de integração externa ou de sincronização com o legado (das Bordas com o legado e do Backfill e
  delta da migração) ganha `sim` na coluna **Integração**: é G e reforçada; o declarado diferente, o `npx sabia projeto` avisa.
- Com a `migration/`, a regra sem cenário em `parity_tests/` vai a uma fatia de implementação da unit dela, que depende (Depende
  de) da fatia de especificação do mesmo épico; a de especificação é uma por épico e escreve os cenários no `.feature` daquela.
  Sem isso, o `npx sabia projeto` recusa. No projeto já gravado, o `npx sabia planejamento conferir` avisa a regra da fatia de
  implementação ou de paridade que nenhum cenário do `.feature` dela cita (`@EMP-03`), salvo na que ainda espera a de especificação.
- O título da fatia diz o comportamento ("Empréstimo bloqueado para quem tem multa em aberto"), sem o prefixo das regras
  ("Regras EMP", "EMP-01..03"); o do épico, sem número de sequência ("Empréstimo 2", "1. Empréstimo"). Com a `migration/`, o
  `npx sabia projeto` recusa os dois; no projeto já gravado, o `npx sabia planejamento conferir` avisa.
- O que não é unit também é item: a fundação (acesso, integrações), a carga dos dados e a virada. A ordem padrão é
  fundação → dados → regras → telas → virada.
- As tabelas Perguntas, Já existe e Não vai do template: o que já existe leva o lugar no sistema novo, e cada pergunta com o dono e as fatias que ela segura.
  O prazo da pergunta sai do cronograma: a véspera do período da primeira fatia que ela segura. A pergunta segura as fatias das
  regras que ela cita na Fonte (com a `migration/`, sem isso o `npx sabia projeto` recusa).
- A ficha da fatia cita os ids das regras, a casa do molde e as perguntas que a seguram, e a verificação dela já compara com o legado: não crie item só de "testar paridade", salvo um antes
  da virada, que confere o Já existe. Regra que diz o que o sistema não faz pede um cenário que falha se ele fizer. Com a
  `migration/`, não há casa: a ficha leva as regras inteiras (com a fonte no `requirements.md` da unit), o tipo, a verificação
  e o não implementar (as descartadas da unit dela), e o épico já nasce com o pitch e o PRD aprovados.
- Corte de escopo é linha do Não vai, com o motivo e quem aprovou, nunca item apagado em silêncio.
- Com a `migration/`, leia a Justificativa de cada `BR-DESCARTAR` e proponha quais são código morto (a rotina que ninguém chama,
  o caminho que não deve voltar); quem tem `produto` confirma, e a linha do Não vai ganha `sim` na coluna **Código morto**. Cada
  uma vai a uma fatia de paridade do épico de paridade, que a cita na Fonte e leva o cenário negativo (falha se ela voltar); sem
  isso, o `npx sabia projeto` recusa. As outras descartadas só vão ao Não implementar.
- Com a `migration/`, o processo do escopo sem extração (Processos sem extração do `npx sabia reversa migracao`) vira pergunta a
  quem tem `produto` ("nova extração ou fora desta migração?"), com o processo na Fonte e a release em Segura, ou linha do Não
  vai; sem isso, o `npx sabia projeto` recusa. O épico de troca leva as seis fatias do plano (Fatias da troca): o comparador, a
  decisão em paralelo, o roteamento, o plano de volta, a homologação com usuários e a decisão de seguir (a Virada); faltando
  alguma pelo título, o `npx sabia projeto` avisa.

- O que o sistema novo já faz de cada regra fica no `confronto.md` e no `mapa-migracao.md`. Não o ponha no título, nas tags
  nem na obs: o backlog e o quadro não mostram isso.

## Saída

Os itens com o ok → passo `precedencias`.
