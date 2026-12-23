---
{"resumo": "Completo: a sa-revisar.revisar com os critérios de revisão L, uma vez, no plano inteiro, num subagente com a skill do papel, e a triagem dos achados. Rápida: só a pedido."}
---
## Entrada

O plano inteiro.

## Faça

1. **Completo** → lance, sem perguntar, a `sa-revisar.revisar` (critérios de revisão L) num subagente, com a pasta de trabalho e o plano. Uma
   vez: depois do ajuste, confira só o que mudou. **Rápida** → siga para o passo `aprovar`; a revisão é só a pedido.
2. Achados triados: `corrige` → ajusta o plano; `volta-spec` → Em aberto ao especificador; regra sem decisão → Em
   aberto ao P.O.

## Saída

Achado `corrige` ou BLOQUEANTE aberto → passo `escrever`. Senão → passo `aprovar`, com o que a revisão achou na mesma pergunta.

## Pare se

- BLOQUEANTE que depende do especificador ou do P.O. (`volta-spec` ou regra sem decisão), e nada do plano anda sem ele → Em aberto
  registrado: o passo `escrever` não muda o texto aprovado.
- Sem a ferramenta de subagente → diga que o plano segue sem a revisão do agente e vá ao passo `aprovar`.
