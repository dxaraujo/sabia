# O que a decisão 18 (cenários em Gherkin) muda no plano da 3.9.4

O plano é `~/Pessoal/sabia/docs/planejamento-da-migracao.md` (commit `c479e3cf`, na `main`). Ele foi escrito antes da decisão 18 e supõe
que os cenários moram na ficha. Na 3.9.3 eles passam ao `.feature` da pasta da fatia, com `@CT-nnn`, e a ficha só diz o nome do arquivo.

| Item do plano | Hoje no plano | Com a decisão 18 |
|---|---|---|
| Ficha da fatia (o `oneOf` de `cenarios`) | o cenário ganha um terceiro ramo, `{ feature, titulo }` | sai: `cenarios` já é o nome do `.feature` da fatia, e não há lista na ficha para ganhar ramo |
| 16, a citação | `emprestimo.feature › <título do cenário>`, com a linha só como ajuda | o cenário de paridade entra no `.feature` da fatia com os passos e duas tags: `@CT-nnn` e a origem, por exemplo `@parity:emprestimo.feature:<título>` (o nome a decidir) |
| 16, a ligação com a regra | o id da regra no título ou num comentário logo acima | o id vira tag (`@BR-MIGRAR-001`, `@EMP-03`), como a `@REG-…` da decisão 18 |
| 16, o cenário que cobre mais de uma fatia | dividido | igual: cada fatia leva a parte dela no próprio `.feature` |
| 17, a especificação escreve os cenários "na ficha" da fatia de implementação | na ficha | no `.feature` da fatia de implementação |
| 15, o tamanho pelos cenários | contados na ficha | contados no `.feature`; o "Esquema do Cenário" vale 1, e isso já é o formato da decisão 18 |
| 23, o burn-up por cenários | os cenários das fatias | os cenários (`@CT-nnn`) dos `.feature` das fatias; o leitor de Gherkin da 3.9.3 (`cli/projeto/cenarios.mjs`) já os conta |
| `extracao.json` guarda os cenários de cada fatia | a lista | pode guardar só os `@CT-nnn` de cada `.feature` |
| "Os cenários vêm só dos `.feature`" | os `.feature` de `migration/parity_tests/` | continua: eles são a fonte; o `.feature` da fatia é a parte que ela leva, com a origem na tag |

Fica como está: os tipos de fatia, a verificação padrão ou reforçada, as releases, a troca, o descarte com prova e o burn-up único.

A decidir na 3.9.4: copiar o cenário de `parity_tests/` para o `.feature` da fatia (o que a decisão 18 pede, com a tag de origem) ou
só apontar para ele; e o nome da tag de origem.
