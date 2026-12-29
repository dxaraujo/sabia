# Pontos de História do IB

Todo IB que o Sabiá cria leva o campo **Pontos de História**. No `pa`, o campo está em `campos` e em `obrigatorios`
do tipo `ib` e nunca em `padroes`: o valor é de cada item e chega por parâmetro na criação.

O Sabiá continua sem estimar em pontos: o tamanho do item é `P` · `M` · `G` (chave `tamanhos` do `acordos.json`) e a
previsão da sprint é por vazão. Os pontos são a tradução do tamanho para o campo que o ELM cobra.

## Escala

A da project area, lida na descoberta (`elm_setup_descobrir`, `valores_de`): `0 pt` · `1 pt` · `2 pts` · `3 pts` ·
`5 pts` · `8 pts` · `13 pts` · `20 pts` · `40 pts` · `100 pts`. Passe o valor como a PA o escreve; valor fora da
lista não existe.

## Qual valor sugerir

A faixa vem do tamanho. **Comece sempre pelo menor valor da faixa** e suba um degrau por regra atendida, lida da ficha,
do `backlog.md` ou do pitch; sem a regra atendida, não suba. Diga na prévia a regra que fez subir.

| Item | Tamanho | Começa em | Sobe para | Quando sobe |
|---|---|---|---|---|
| fatia ou bug | `P` (horas; trilha `trivial` ou `rapida`) | `1 pt` | `2 pts` | a ficha tem regra de negócio ou mais de um cenário `CT-nnn`, ou a trilha é `rapida` |
| | | | `3 pts` | além disso, tem artefato afetado (requisito que muda) ou mudança de dado |
| fatia ou bug | `M` (≈ 1 dia; trilha `completo`) | `3 pts` | `5 pts` | tem artefato afetado ou mais de três cenários `CT-nnn` |
| | | | `8 pts` | além disso, tem mudança de dado, integração com outro sistema ou risco dito na ficha |
| fatia ou bug | `G` (2–3 dias; trilha `completo`) | `8 pts` | `13 pts` | tem mudança de dado, integração com outro sistema, risco dito na ficha ou mais de um módulo tocado |
| épico | — | `20 pts` | `40 pts` | o pitch prevê de 4 a 6 fatias, ou o épico já tem esse número de fatias |
| | | | `100 pts` | mais de 6 fatias, ou mais de um módulo ou sistema envolvido |
| sustentação (`AT` · `IM` · `BD` · `IN` · `OP` · `EX`) | — | `1 pt` | `2 pts` | há script, carga ou implantação a aplicar |
| | | | `3 pts` | além disso, mais de um ambiente ou outra equipe envolvida |
| fatia ou bug sem tamanho (ainda `nova`) | — | pergunte | — | — |

A trilha e o tamanho andam juntos (`sa-desenvolver.iniciar`): `trivial` e `rapida` são sempre `P`; `completo` é `M` ou
`G`. Todo IB tem pontos, por regra da empresa: o Sabiá nunca sugere `0 pt` nem deixa o campo vazio. Ficha ainda sem os
dados da regra (item só triado) → fica no menor valor da faixa, e os pontos são revistos quando o tamanho é confirmado.
Item que pede mais de `13 pts` não é fatia: é candidato a épico (`sa-refinar.detalhar.duvidas`).

## Como preencher

- A sugestão vai na prévia da criação do IB, com a origem: `Pontos de História: 5 pts (tamanho M; subiu por artefato afetado)`. O "sim" da prévia
  vale para ela; `pontos <valor>` troca antes de gravar. No lote, uma coluna Pontos na prévia e uma confirmação só.
- O valor é sempre o que a pessoa confirmou. Na IA autopilot, a oferta não é feita: vai ao Em aberto do `status.json`
  como `ELM a fazer: <a oferta>`, com a sugestão da tabela, para a pessoa (`sa-desenvolver.encerrar`).
- **Quando o tamanho muda ou a ficha passa a atender uma regra de subida** (confirmado no `sa-desenvolver.iniciar`, corrigido na `sa-refinar.ajustar`, número de fatias do épico depois de
  fatiar, fatia dividida ou juntada) e o item tem IB: ofereça "deseja atualizar os Pontos de História do IB <n> de <x> para
  <y>?" (`elm_atualizar_wi`). A resposta nunca trava o fluxo.
- **Importação do EWM**: os pontos do WI sugerem o tamanho — `1 pt` e `2 pts` → `P`; `3 pts` e `5 pts` →
  `M`; `8 pts` e `13 pts` → `G`; `20 pts` ou mais → candidato a épico; `0 pt` ou vazio → sem sugestão. A triagem confirma.
- **`pa` sem o campo** em `obrigatorios` do `ib`: diga "o pa está sem Pontos de História no IB" e ofereça a
  `sa-elm.setup` (na sessão sem agente); o IB nasce sem os pontos e a pendência fica dita.
