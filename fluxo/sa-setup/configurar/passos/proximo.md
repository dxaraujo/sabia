---
{"resumo": "Oferece seguir para a sa-planejamento.inicial; se veio só aplicar os dados do ELM, encerra."}
---
## Entrada

O commit feito ou recusado.

## Faça

1. Veio só para aplicar os dados de uma `sa-elm.setup` → diga o que mudou e encerre.
2. Sem `.sabia/planejamento/equipe.json` → ofereça seguir para a `sa-planejamento.inicial` (no agente
   `sa-especificador`), que cria o `equipe.json` (`usuario`, as booleanas `desenvolvedor` · `especificador` ·
   `produto` e o `elm_login` opcional) e o `acordos.json`.
3. Com a equipe → mostre a tabela "Quero… / Diga" do cartão final: "nova demanda: …" (`sa-triar`), "minha próxima"
   (`sa-status`), "onde parei?" (`sa-status`).

Com ELM e bundle com mais de 7 dias: "o bundle do ELM é de <n> dias atrás. Deseja atualizá-lo agora?" (`sa-elm.baixar`).

## Saída

Sim → passa a `sa-planejamento.inicial`. Só os dados do ELM → fim.

## Pare se

- Nada.
