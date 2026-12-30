---
{"resumo": "Transforma cada exemplo aceito num cenário CT-nnn do .feature da fatia, em Gherkin (Dado · Quando · Então), com o Então verificável; a ficha só diz o nome do arquivo."}
---
## Entrada

Os exemplos aceitos no passo `regras`; na fatia de épico, os cenários do PRD dos requisitos que ela toca.

## Faça

1. Escreva os cenários no `<id>-<slug>.feature` da pasta da fatia (`<planejamento>/fatias/<id>-<slug>/`), pelo template
   `sa-refinar/feature.md`, e ponha o nome dele no campo `cenarios` da ficha. Cada exemplo aceito vira um Cenário com a tag
   `@CT-nnn` (fora do arquivo, `<id> CT-nnn`), o título e os passos Dado · Quando · Então, com o Então verificável e com valores.
   Vários valores para o mesmo comportamento: um Esquema do Cenário com Exemplos.
   No item migrado (o id está no `cobertura.md`), pelo menos um cenário compara o resultado com o do sistema antigo
   para a mesma entrada, com valores; havendo teste de paridade já escrito na extração, parta dele.
   Com a `migration/`, o `npx sabia projeto` já copiou ao `.feature` da fatia os cenários de `parity_tests/` das regras dela,
   inteiros, com a tag `@paridade:<arquivo>:<título>`: não os divida nem renumere. Na fatia de especificação (uma por épico),
   os cenários das regras sem cenário vão ao `.feature` da fatia de implementação que depende dela (o caminho daquela), não
   ao da própria.
2. O `CT-nnn` é o id que o teste automatizado marca e que o `CT.csv` liga (`sa-verificar`). Não renumere um `CT-nnn`
   que já existe: cenário novo continua a série.
3. Na fatia de épico, partem dos cenários do PRD dos requisitos que ela toca. Do UC, o fluxo básico e cada FA
   e FE que a fatia leva viram um cenário. O cenário que vem de um critério da história leva a tag `@HF-<id>:<h.n>`
   (`@HF-emprestimo-04:1.2`) e os passos inteiros: a história é a forma do requisito, e o `.feature`, a da fatia.
4. Mudar o `.feature` de uma ficha aprovada tira a aprovação, como mudar as Regras.

## Saída

O `.feature` e o campo `cenarios` da ficha → passo `artefatos`.

Exemplo sem Então verificável volta como pergunta ao passo `duvidas`.
