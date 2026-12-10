---
{"resumo": "Devolve a quem chamou com a situação do protótipo; aprovado com o prd.md já aprovado, oferece a sa-prd.mudanca."}
---
## Entrada

A resposta registrada (passo `aprovacao`) ou nada a registrar (passo `registrar`).

## Faça

- **Aprovado.** Devolva a quem chamou, que segue. Com a linha `regra nova da v<N> aprovada` no Em aberto, ofereça a
  `sa-refinar.detalhar` (as Regras e os Cenários passam a dizer o que a tela aprovada mostra). Se o `prd.md` já está
  aprovado e a EL muda, ofereça a `sa-prd.mudanca`.
- **Ajuste sem a versão nova.** A próxima versão é nossa: pergunte "gero a v<N+1> com o ajuste agora?". Sim → passo
  `gerar`. Não → devolva com "ajuste pedido: gerar a v<N+1>"; a pendência fica no Em aberto e bloqueia só as EL.
- **Aguardando.** Devolva com "aguardando o cliente".
- **Pedido direto.** Termine com o resumo: versão, resposta e o que bloqueia.

## Saída

Devolvido a quem chamou, ou o resumo no pedido direto.

## Pare se

Nenhum caso próprio deste passo.
