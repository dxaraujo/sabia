---
{"resumo": "Levanta as regras e os exemplos pela sa-entrevistar: rodada curta no bug e no P, Example Mapping no M e no G; cada regra vale pela decisão de uma pessoa."}
---
## Entrada

A linha e a ficha da fatia ou do bug (Pedido e, na fatia de épico, os artefatos afetados); na fatia de épico, o
`prd.md` e a ficha do pai.

## Faça

0. **A tarefa começa agora.** Na linha `<id> · especificação` do ciclo, `iniciada_em` = hoje e o Responsável, só se vazios (a linha nasce se falta; sem
   sprint aberta, siga), pelo passo `commit-na-branch-base` (commit `backlog: especificação <id>`), sem perguntar: quem pediu o refinamento já
   disse sim. O quadro passa a mostrar o item em Em especificação.
1. Use a `sa-entrevistar.entrevistar`: até 5 perguntas por rodada, cada uma com a recomendação; os fatos do código
   ela busca pela `sa-pesquisar`.
2. Bug ou P: uma rodada curta, direto nos exemplos que viram cenário; Regras e Decisões só para o que não cabe num cenário. M ou G: Example Mapping (regras, exemplos e perguntas).
3. Cada regra entra em `regras` (`numero`, `texto`, `fonte`: `D-nn` ou `<sigla>-<id>`). A decisão de uma pessoa vai para as
   `decisoes` da ficha (`numero`, `decisao`, `por_que`, `quem`, `quando`, `fonte`); sem fonte e sem decisão, a pergunta fica
   para o passo `duvidas`.
4. O que não pode mudar vai para Não muda.
5. **Item migrado** (o id está na tabela Itens do `cobertura.md` ou, com a `migration/`, a ficha tem `tipo_fatia`): as linhas dele no `mapa-migracao.md` dizem as regras, o lugar no legado e a situação
   no sistema novo. Confira cada uma no código de hoje, pela `sa-pesquisar`, e corrija a situação e o lugar no `confronto.md`, não na ficha.
   Cada regra da ficha cita na `fonte` o id da regra do legado (`BIB-EMP-02`, `DES-01`). Regra a mais ou a menos muda também a cobertura. Tudo
   `já existe` → mostre à pessoa: o item vira só a conferência com o legado, ou sai do projeto. O tamanho é o do que falta. As linhas do Não vai
   da mesma casa não viram cenário nem código. Com a `migration/`, a `fonte` é `<unit>/requirements.md § <id>`, e o que não
   vira cenário nem código é o `nao_implementar` da ficha (as descartadas da unit).
6. **Conferência da atualização de versão** (o item está na coluna Item do `<planejamento>/cenarios.md`): cada linha
   dele vira uma regra com o id na frente, `texto` = `CEN-01 · <o que diz>` e `fonte` = `cenarios.md`. A linha sem item, ou item de conferência
   sem linha, volta à pessoa: cenário que ninguém confere aparece no farol da virada.

## Saída

Regras, exemplos aceitos, Não muda, Decisões e as perguntas sem resposta → passo `cenarios`.

Pergunta sem resposta segue para o passo `duvidas`.
