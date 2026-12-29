---
{"resumo": "Pitch do épico (Shape Up), uma página de texto para quem decide o investimento: problema, esboço da solução, riscos e fora do escopo."}
---
# Pitch — `<planejamento>/epicos/ep-nn-<slug>/pitch.md`

Uma página de texto, escrita na moldagem do épico, direto na branch base, para quem decide se vale investir. Parte do `pedido`, que
está na ficha (`sa-refinar/epico.md`) desde o cadastro; o `prd.md` nasce ao investir. Ao cancelar, a pasta fica.

## Formato

```markdown
# cor-ep-04 · Renegociação de dívidas pelo app

## Problema
Clientes com parcelas atrasadas ligam para a central para renegociar: 3.000 ligações por mês, 12 minutos cada.

## Esboço da solução
- Simulação de renegociação no app, com as condições vigentes.
- Aceite com assinatura digital.
- Aviso à cobrança quando o acordo é fechado.

## Riscos
- Integração com a assinatura digital ainda não usada neste produto.

## Fora do escopo
- Renegociação de contratos de empresa.
```

As seções orientam a escrita, e a que não tem conteúdo não aparece. O limite e a decisão de investimento, as Decisões, o Em aberto e os comentários
ficam na ficha do épico, e não aqui.

| Seção | O que traz |
|---|---|
| Problema | quem sofre, quando e quanto custa hoje |
| Esboço da solução | os elementos da solução, sem detalhe |
| Riscos | os buracos de coelho conhecidos |
| Fora do escopo | o que fica fora |
