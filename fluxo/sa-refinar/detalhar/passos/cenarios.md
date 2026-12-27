---
{"resumo": "Transforma cada exemplo aceito num cenário CT-nn, Dado · Quando · Então, com o Então verificável."}
---
## Entrada

Os exemplos aceitos no passo `regras`; na fatia de épico, os cenários do PRD dos requisitos que ela toca.

## Faça

1. Cada exemplo aceito vira um item de `cenarios`, com o `numero` do CT-nn (fora da ficha,
   `ft-nnn CT-nn`), o `titulo`, o `dado`, o `quando` e o `entao`, com o Então verificável e com valores.
   No item migrado (o id está no `cobertura.md`), pelo menos um cenário compara o resultado com o do sistema antigo
   para a mesma entrada, com valores; havendo teste de paridade já escrito na extração, parta dele.
2. O `CT-nn` é o id que o teste automatizado marca e que o `CT.csv` liga (`sa-verificar`). Não renumere um `CT-nn`
   que já existe: cenário novo continua a série.
3. Na fatia de épico, partem dos cenários do PRD dos requisitos que ela toca. Do UC, o fluxo básico e cada FA
   e FE que a fatia leva viram um cenário. O que já está escrito na história do requisito se cita, sem copiar: só `numero`, `titulo` e `requisito`
   (`HF-emprestimo-04 1.2`).

## Saída

Os `cenarios` → passo `artefatos`.

Exemplo sem Então verificável volta como pergunta ao passo `duvidas`.
