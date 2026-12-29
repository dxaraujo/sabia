---
{"resumo": "Trata o que ficou aberto: investigação técnica, protótipo ou reunião para dúvida grande, Em aberto para regra sem fonte, dividir ou virar épico para o que passa de G."}
---
## Entrada

As perguntas sem resposta e o tamanho estimado depois dos passos anteriores.

## Faça

| Caso | O que fazer |
|---|---|
| dúvida grande de código | investigação técnica pela `sa-pesquisar.pesquisar`, num subagente de contexto novo, cópia deste agente, com a skill `sa-pesquisar`, que devolve os fatos aqui; confira o `git status` antes e depois (nada muda); sem a ferramenta de subagente, rode-a você mesmo, só em leitura |
| tela nova ou dúvida grande de tela | protótipo pela `sa-especificar.prototipo`, a partir da base; é aprovado com a ficha |
| reunião com transcrição | ATA pela `sa-especificar.reuniao`, que leva as decisões à ficha |
| regra sem fonte | `em_aberto` da ficha: a `pergunta`, o `para_quem` (quem tem `produto`) e o `bloqueia` (`CT-nnn` ou `esta fatia`); para só o que depende dela |
| muitas regras ou mais que G, com corte possível | dividir pela `sa-refinar.ajustar` |
| mais que G, sem corte | vira épico: a linha `ep-nn` `a-moldar` e a ficha, com o pedido da fatia, nascem pelo passo `cadastro`, com `veio de ft-nnn`, e a fatia fica `cancelada` com `virou ep-nn`, no mesmo commit |

Dúvida grande não faz o item virar épico: só o tamanho maior que G.

## Saída

Resposta que muda regras ou cenários → passo `regras`. Dividir → passa à `sa-refinar.ajustar`. Vira épico → passo
`cadastro`. Os demais → passo `ficha`.

O que fica aberto vai para Em aberto da ficha.
