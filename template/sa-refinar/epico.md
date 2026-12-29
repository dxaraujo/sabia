---
{"resumo": "Ficha do épico em JSON, na pasta dele: pedido, limite de investimento, decisão de investimento, aprovação do PRD, requisitos, Decisões, Em aberto e Mudanças do PRD."}
---
# Ficha do épico — `<planejamento>/epicos/ep-nn-<slug>/ep-nn-<slug>.json`

Guarda o que é estruturado do épico. O `pitch.md` e o `prd.md`, na mesma pasta, são o texto para quem lê e aprova, e não repetem o que está aqui.
Nasce no cadastro, só com `id`, `titulo` e `pedido`, direto na branch base. Quem pediu e a data ficam no `backlog.md`.

O schema é o `schemas/epico.schema.json`. **Campo sem conteúdo não aparece**, e campo fora do schema é recusado; o `npx sabia planejamento conferir` diz
o que está errado.

## Formato

```json
{
  "$schema": "https://raw.githubusercontent.com/dxaraujo/sabia/main/schemas/epico.schema.json",
  "id": "cor-ep-04",
  "titulo": "Renegociação de dívidas pelo app",
  "pedido": "O cliente com parcela atrasada quer renegociar pelo app, sem ligar para a central",
  "limite_de_investimento": "6 semanas",
  "investimento": { "decisao": "investir", "por": "ana.souza", "em": "2026-10-22" },
  "prd": { "aprovado_por": "ana.souza", "aprovado_em": "2026-11-03" },
  "requisitos": [
    { "requisito": "HF-renegociacao-01", "acao": "inclui", "o_que_muda": "o cliente renegocia pelo app, sem ligar para a central", "fonte": "D-01" },
    { "requisito": "REG-2101", "acao": "altera", "o_que_muda": "o desconto máximo passa de 10% para 15%", "fonte": "cor-ata-03 [12:40]" }
  ],
  "mudancas": [
    { "versao": 1, "data": "2026-10-28", "o_que_mudou": "primeira versão", "origem": "pedido" }
  ],
  "decisoes": [
    { "numero": 1, "decisao": "Só contratos de pessoa física", "por_que": "os de empresa têm outra alçada", "quem": "ana.souza (P.O.)", "quando": "2026-10-20", "fonte": "conversa" }
  ],
  "em_aberto": [
    { "pergunta": "O acordo cancelado volta à dívida original?", "para_quem": "ana.souza", "bloqueia": "HF-renegociacao-01" }
  ]
}
```

Os `comentarios` são da `sa-status.comentar` e do quadro (`autor`, `quando`, `texto`): quem muda a ficha os mantém como estão, e eles não contam
para a aprovação.

## Campos

| Campo | Valores | Quem preenche |
|---|---|---|
| `id` · `titulo` | os da linha do `backlog.md` | o cadastro |
| `pedido` | o que a pessoa trouxe, como veio. Ninguém o reescreve ao moldar: o que se apurou vai no Problema do pitch. O épico antigo pode não ter, e só avisa | o cadastro |
| `limite_de_investimento` | `<n> semanas`: o tempo que se aceita investir | `sa-refinar.moldar` |
| `investimento` | a decisão de quem tem `produto`, que é também a aprovação do pitch: `decisao` (`investir` · `cancelar`), `por` (o `usuario`), `em` (AAAA-MM-DD) e, ao cancelar, `motivo`. Não existe até a decisão | `sa-refinar.moldar` · Quadro Kanban |
| `prd` | `aprovado_por` e `aprovado_em`, de quem tem `produto`. Mudança no PRD ou nos requisitos depois da aprovação tira o campo, acrescenta uma versão em `mudancas` e pede a aprovação de novo | `sa-prd.prd` · `sa-prd.mudanca` · Quadro Kanban |
| `requisitos` | um por requisito que o épico muda: `requisito` (`<sigla>-<id>`), `acao` (`inclui` · `altera` · `exclui`), `o_que_muda` em uma frase e `fonte`. O texto e o título ficam no arquivo do requisito. O id não muda nem é reaproveitado, e o existente que não muda não entra | `sa-prd.prd` |
| `mudancas` | as versões do PRD: `versao` (o n do `v<n>`), `data`, `o_que_mudou` e `origem` (`pedido` · `ata-nn` · `protótipo v<N>` · `ft-nnn`) | `sa-prd.prd` · `sa-prd.mudanca` |
| `decisoes` | `numero` (o n do `D-nn`, uma sequência só no épico), `decisao`, `por_que`, `quem` (`<nome> (<papel>)` ou `suposição`), `quando` (AAAA-MM-DD) e `fonte` (`conversa` · `ata-nn [mm:ss]` · `e-mail` · `protótipo v<N>`) | `sa-refinar.moldar` · `sa-prd.prd` · `sa-entrevistar.entrevistar` · `sa-especificar.reuniao` · `sa-especificar.prototipo` |
| `em_aberto` | `pergunta`, `para_quem` e `bloqueia` (`investir` · `<sigla>-<id>` · `ft-nnn`; o que não bloqueia nada não leva o campo). Inclui `aprovação do cliente da v<N>` | os mesmos das decisões |
