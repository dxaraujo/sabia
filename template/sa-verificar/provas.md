---
{"resumo": "Provas da migração, um arquivo por item: cada regra do legado que ele cobre, onde ficou no sistema novo, a prova, o resultado e a data. É de onde saem o mapa de-para e o batimento."}
---
# Provas — `<planejamento>/provas/<id>.md`

```markdown
# Provas — bib-ft-012

| Regra | Onde | Prova | Resultado | Em |
|---|---|---|---|---|
| BIB-EMP-04, BIB-EMP-05 | `PrazoService.calcular` | CT-01, comparado com o legado | igual | 2026-11-12 |
| BIB-EMP-06 | `PrazoService.renovar` | CT-03 | diferença aceita: a mensagem mudou (bia.lima) | 2026-11-12 |
| BIB-NEG-01 | `PrazoService.renovar` | CT-04, falha se a renovação passar do teto | igual | 2026-11-12 |
```

- **Regra**: os ids da Conferência com o legado da ficha, com vírgula ou intervalo.
- **Onde**: o lugar no sistema novo. Vai ao mapa de-para no lugar do que o confronto dizia.
- **Prova**: o cenário ou a comparação que a mostrou. Sem prova, a linha não conta.
- **Resultado**: `igual` · `diferença aceita: <qual e quem aceitou>` · qualquer outra coisa é falha, e diz o que deu.
- Nova conferência é linha nova: vale a mais recente. A que falhou tira o "provada" da regra e vira bug.
- As regras do Já existe do `cobertura.md` se provam em `<planejamento>/provas/ja-existe.md`, na verificação do item da virada.
