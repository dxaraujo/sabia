---
{"resumo": "Mostra a proposta (chave, datas, meta, tabela, reserva de capacidade e capacidade) e espera o ok de quem tem produto."}
---
## Entrada

Virada, capacidade, linhas, responsáveis e meta.

## Faça

Mostre na tela:

```
<AAAA>/Sprint <nn> · <início> → <fim> · <meta>
| Item | Título | Tipo | Tam. | Trabalho | Responsável |     (migrados primeiro)
Reserva de capacidade: <n> itens (<p>%) · migrados <n>     (só com atendimento migrado)
Capacidade: vazão prevista <n> · migrados <n> · sobra <n>
```

`<AAAA>` é o ano de início; `<nn>` é a próxima sprint do ano, com 2 dígitos (ano novo → 01). O início é o dia
seguinte ao fim da anterior; sem anterior, pergunte a data. O fim = início + `timebox_semanas` − 1 dia. No reabastecimento,
mostre só as linhas novas, com a chave e a meta da sprint aberta.

Peça o "ok" a quem tem `produto`. No reabastecimento, quem não tem a booleana grava com a anuência de quem tem: pergunte o nome,
que precisa ter `produto` no `equipe.json`, e nunca presuma. Sem o "ok" nem a anuência: diga quem aprova (nomes do `equipe.json`) e não grave.

## Saída

"ok" → passo `gravar`. Ajuste → esta proposta de novo. Sem o "ok", ou sem a booleana e sem a anuência → o fluxo termina sem gravar.

## Pare se

Sem o "ok" → nada é gravado.
