---
{"resumo": "Parte do pedido da ficha do épico e escreve o pitch.md de uma página e o limite, as decisões e o que ficou em aberto, com as perguntas pela sa-entrevistar e o vigente; regra sem fonte fica em aberto."}
---
## Entrada

O épico `a-moldar` (linha e `obs`; o `veio de ft-nnn` traz a ficha de origem), a ficha dele, com o `pedido`, e o `pitch.md`, se já existe.

## Faça

1. **Pedido.** Comece pelo `pedido` da ficha: é o que a pessoa trouxe. O Problema do pitch é o que a moldagem apurou; o `pedido`
   não muda. O `pitch.md` nasce ao lado da ficha, pelo template `sa-refinar/pitch.md`. No épico antigo, sem o `pedido`, pergunte qual foi e
   grave só se a pessoa souber; sem a ficha, ela nasce aqui, pelo template `sa-refinar/epico.md`. Na retomada, siga do que já está escrito.
2. **O texto**, no pitch, em uma página: Problema · Esboço da solução · Riscos · Fora do escopo. **O estruturado**, na ficha: o
   `limite_de_investimento` (`<n> semanas`), as `decisoes` e o `em_aberto`; o `investimento` só nasce no passo `decisao`. O que não tem conteúdo não
   aparece.
3. **Perguntas** pela `sa-entrevistar.entrevistar`: até 5 por rodada, cada uma com a recomendação; os fatos do código
   ela busca pela `sa-pesquisar`. Regra sem fonte fica no `em_aberto` da ficha.
4. **Vigente**: o oficial (`npx sabia requisitos situacao`), as specs arquivadas e, com os requisitos no ELM, a pasta local deles. Pasta
   desatualizada, pelo critério da `sa-elm.regras`: mostre a data e pergunte se baixa. A
   resposta não trava o pitch.
5. **Dúvida que só o cliente resolve**: ofereça a `sa-especificar.prototipo`, que devolve aqui.
6. **Quem moldou**: na `obs` da linha do épico, `refinamento por <usuario> em <hoje>`, com o `usuario` do
   `equipe.json` de quem conduziu (troca a anotação anterior), gravada com o pitch.

## Saída

O `pitch.md` e a ficha escritos → passo `decisao`. A gravação vem depois da decisão, num commit só; sem decisão nesta sessão,
os dois gravam sozinhos (`ep-nn pitch`).

Pergunta sem resposta fica em Em aberto.
