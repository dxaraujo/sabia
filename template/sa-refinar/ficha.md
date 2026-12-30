---
{"resumo": "Ficha da fatia e do bug em JSON, do tamanho do item: Pedido, o nome do .feature com os cenários CT-nnn e Não muda; no M e no G, também Regras e Decisões; artefatos afetados e Em aberto só quando existem."}
---
# Ficha — `<planejamento>/fatias/ft-nnn-<slug>/ft-nnn-<slug>.json`

Toda fatia e todo bug têm ficha. Ela orienta quem desenvolve, para o agente não inventar regra nem se perder: o que não
serve a isso fica fora. Nasce curta no cadastro (só o Pedido), cresce no detalhar e é editável até alguém puxar (status
`em-andamento`). Fica direto na branch base.

O schema é o `schemas/ficha.schema.json`. **Campo sem conteúdo não aparece**, e campo fora do schema é recusado; o `npx sabia planejamento conferir` diz o que está errado. Pelo tamanho:

| Tamanho | Campos |
|---|---|
| P e bug | Pedido · Cenários · Não muda, se houver |
| M e G | os de cima, mais Regras e Decisões |
| qualquer um, só quando existem | Artefatos afetados (requisito tocado) · Em aberto (pergunta sem resposta) · Regras e Decisões no P, quando uma regra não cabe num cenário ou alguém decidiu algo que não é óbvio |

## Formato: P

```json
{
  "$schema": "https://raw.githubusercontent.com/dxaraujo/sabia/main/schemas/ficha.schema.json",
  "id": "cor-ft-032",
  "titulo": "Mostrar o teto do desconto na tela da parcela",
  "tipo": "fatia",
  "pai": "cor-ep-03",
  "aprovado_por": "ana.souza",
  "aprovado_em": "2026-10-15",
  "pedido": "Quem atende precisa ver o teto do desconto antes de informar o valor.",
  "cenarios": "cor-ft-032-mostrar-o-teto-do-desconto.feature",
  "nao_muda": "- O cálculo dos juros de atraso."
}
```

E o `cor-ft-032-mostrar-o-teto-do-desconto.feature`, ao lado, pelo template `sa-refinar/feature.md`:

```gherkin
# language: pt
@cor-ft-032
Funcionalidade: Mostrar o teto do desconto na tela da parcela

  @CT-001
  Cenário: O teto aparece ao lado do valor
    Dado uma parcela de R$ 1.000,00
    Quando a tela da parcela abre
    Então aparece "Desconto até R$ 100,00"
```

No bug, no lugar do `pedido`:

```json
{
  "id": "cor-ft-033",
  "titulo": "O desconto some ao salvar a parcela",
  "tipo": "bug",
  "passos": ["Abrir uma parcela vencida", "Informar o desconto de R$ 50,00", "Salvar"],
  "atual": "O desconto some ao salvar.",
  "esperado": "O desconto continua na parcela.",
  "reproduzido": "sim",
  "cenarios": "cor-ft-033-o-desconto-some-ao-salvar.feature"
}
```

O `esperado` vira o `CT-001` do `.feature`, que o refinamento escreve (no bug recém-cadastrado, a ficha ainda não tem o campo). Os `passos` servem para achar o defeito, escrever o teste e provar a correção: a `sa-verificar` os repete.

## Formato: M ou G

```json
{
  "id": "cor-ft-031",
  "titulo": "Limitar o desconto de pontualidade",
  "tipo": "fatia",
  "pai": "cor-ep-03",
  "aprovado_por": "ana.souza",
  "aprovado_em": "2026-10-15",
  "especificacao": "IA supervisionada",
  "pedido": "O desconto de pontualidade não pode passar de 10% da parcela, antes da campanha de renegociação.",
  "requisito_citado": "REG-2101",
  "regras": [
    { "numero": 1, "texto": "O desconto de pontualidade nunca passa de 10% do valor da parcela", "fonte": "D-01" },
    { "numero": 2, "texto": "O teto vale por parcela, não por contrato", "fonte": "D-02" }
  ],
  "cenarios": "cor-ft-031-limitar-o-desconto-de-pontualidade.feature",
  "nao_muda": "- O cálculo dos juros de atraso.",
  "artefatos_afetados": [
    { "requisito": "REG-2101", "acao": "altera", "versao": "2026-10-12T14:03" },
    { "requisito": "MSG-desconto-02", "acao": "inclui" }
  ],
  "em_aberto": [
    { "pergunta": "O teto vale para contratos renegociados?", "para_quem": "ana.souza", "bloqueia": "CT-002" }
  ],
  "decisoes": [
    { "numero": 1, "decisao": "Teto de 10% do valor da parcela", "por_que": "acima disso o desconto exige renegociação do contrato", "quem": "ana.souza (P.O.)", "quando": "2026-10-15", "fonte": "conversa" },
    { "numero": 2, "decisao": "O teto vale por parcela", "quem": "ana.souza (P.O.)", "quando": "2026-10-15", "fonte": "cor-ata-03" }
  ]
}
```

Os cenários, no `cor-ft-031-limitar-o-desconto-de-pontualidade.feature`, com os vários valores num Esquema do Cenário:

```gherkin
# language: pt
@cor-ft-031
Funcionalidade: Limitar o desconto de pontualidade

  @CT-001 @REG-2101
  Esquema do Cenário: O desconto aplicado respeita o teto de 10% da parcela
    Dado uma parcela de R$ 1.000,00 com desconto de pontualidade calculado em R$ <calculado>
    Quando o pagamento é feito até o vencimento
    Então o desconto aplicado é de R$ <aplicado>

    Exemplos:
      | calculado | aplicado |
      | 150,00    | 100,00   |
      | 50,00     | 50,00    |

  @CT-002 @REG-2101
  Cenário: Contrato renegociado
    Dado um contrato renegociado com parcela de R$ 1.000,00
    Quando o pagamento é feito até o vencimento
    Então o desconto segue a regra do contrato
```

Os `comentarios` são da `sa-status.comentar` e do quadro (`autor`, `quando`, `texto`): quem muda a ficha os mantém como estão, e eles não contam
para a aprovação.

## Campos

| Campo | Valores | Quem preenche |
|---|---|---|
| `id` · `titulo` · `tipo` | os da linha do `backlog.md`; o tipo é `fatia` ou `bug` | o cadastro |
| `aprovado_por` · `aprovado_em` | o `usuario` de qualquer pessoa do `equipe.json` (a da sessão, que disse o sim) e o dia, AAAA-MM-DD. Mudança em Pedido, Regras, Cenários (o `.feature`), Não muda, Decisões ou artefato afetado novo tira os dois; a especificação, a versão de referência e o Em aberto resolvido sem mudar regra não tiram | `sa-refinar.detalhar` · Quadro Kanban (aprovar e tirar a aprovação) |
| `pai` | `ep-nn`, o da linha do backlog | `sa-refinar.fatiar` · `sa-triar.triar` · Quadro Kanban (aceitar na triagem) |
| `especificacao` | `IA supervisionada` · `IA autopilot` · `manual`; a recomendada é a `autonomia` do `.sabia/local/perfil.json` de quem conduz. Só existe com artefatos afetados. Fixa até o fim da especificação e independente da autonomia da codificação. No `IA autopilot`, só a edição do texto vai a um subagente, sem perguntas (`sa-especificar.elm.editar`); a sessão principal grava e a pessoa aprova | `sa-refinar.detalhar` |
| `pedido` | na fatia, o que se quer e para quê, em uma ou duas frases. No item de um projeto planejado, termina com `Fonte: <de onde saiu>` | o cadastro · `sa-triar.triar` · `sabia projeto` |
| `passos` · `atual` · `esperado` · `reproduzido` | no bug; `reproduzido` ∈ `sim` · `não` · `detalhe insuficiente` (só este dispensa os passos e o esperado) | o cadastro · `sa-triar.triar` |
| `requisito_citado` | o requisito que o pedido cita (opcional) | o cadastro · `sa-triar.triar` |
| `regras` | `numero` (o n do `R<n>`), `texto` e `fonte` (`D-nn`, o id do requisito ou, no item migrado, o da regra do legado) | `sa-refinar.detalhar` |
| `cenarios` | o nome do `.feature` da pasta da fatia (`<id>-<slug>.feature`), com os cenários em Gherkin pelo template `sa-refinar/feature.md`: um por `CT-nnn`, com a tag `@CT-nnn`; o que veio de um critério da história, também com `@HF-<id>:<h.n>`, e com os passos inteiros. A numeração é sequencial e não muda; o teste e o `CT.csv` usam `<id> CT-nnn` | `sa-refinar.detalhar` |
| `nao_muda` | o que não pode mudar (regressão), em Markdown simples | `sa-refinar.detalhar` |
| `artefatos_afetados` | um por requisito tocado: `requisito` (`<sigla>-<id>`, com `<sigla>` ∈ `HF` · `UC` · `REG` · `MSG` · `EL` · `GL` · `RF` · `RNF`), `acao` (`inclui` · `altera` · `exclui`) e `versao` (o modificado_em do DOORS; sem ela no requisito novo e sem ELM). Nenhum requisito tocado: o campo não aparece | `sa-refinar.detalhar` · `sa-refinar.fatiar` |
| `em_aberto` | `pergunta`, `para_quem` e `bloqueia` (`esta fatia` · `CT-nnn` · `<sigla>-<id>`; o que não bloqueia nada não leva o campo) | `sa-refinar.detalhar` · `sa-entrevistar.entrevistar` |
| `decisoes` | `numero` (o n do `D-nn`), `decisao`, `por_que`, `quem` (`<nome> (<papel>)` ou `suposição`), `quando` (AAAA-MM-DD) e `fonte` (`conversa` · `ata-nn [mm:ss]` · `e-mail` · `protótipo v<N>`) | `sa-refinar.detalhar` · `sa-entrevistar.entrevistar` · `sa-especificar.reuniao` |

## Item migrado

Sem a `migration/` do Reversa, a ficha só cita: os ids das regras do legado na `Fonte:` do pedido e na `fonte` de cada regra, a casa do molde (`CASA-nn`), a pergunta
(`PER-nn`) e a descoberta (`DES-nn`). O texto fica no `cobertura.md`, no `molde-migracao.md`, no `confronto.md` e no `mapa-migracao.md`. As
regras de cada item valem pela cobertura: a ficha que diverge dela aparece como aviso no `npx sabia planejamento conferir`.

Com a `migration/`, não há molde e o `npx sabia projeto` grava na ficha da fatia as regras inteiras (`texto` e a `fonte`
`<unit>/requirements.md § <id>`, de onde a cobertura lê o que o item cobre), o `tipo_fatia` (`fundação` · `especificação` ·
`implementação` · `paridade`), a `verificacao` (`padrão` · `reforçada`: dupla revisão e homologação obrigatória; a fatia G, a de
paridade e a de integração externa ou sincronização com o legado são `reforçada`) e o `nao_implementar` (os ids das descartadas da
unit da fatia de implementação; na de paridade, as de código morto que ela cita), além dos `cenarios` copiados de
`parity_tests/`. O `sabia atualizar` não acrescenta esses campos às fichas antigas.
