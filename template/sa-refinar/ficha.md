---
{"resumo": "Ficha da fatia e do bug, do tamanho do item: Pedido, Cenários CT-nn e Não muda; no M e no G, também Regras e Decisões; artefatos afetados e Em aberto só quando existem."}
---
# Ficha — `<planejamento>/fatias/ft-nnn-<slug>.md`

Toda fatia e todo bug têm ficha. Ela orienta quem desenvolve, para o agente não inventar regra nem se perder: o que não
serve a isso fica fora. Nasce curta no cadastro (só o Pedido), cresce no detalhar e é editável até alguém puxar (status
`em-andamento`). Fica direto na branch base.

**Seção sem conteúdo não aparece.** Pelo tamanho:

| Tamanho | Seções |
|---|---|
| P e bug | Pedido · Cenários · Não muda, se houver |
| M e G | as de cima, mais Regras e Decisões |
| qualquer um, só quando existem | Artefatos afetados (requisito tocado) · Em aberto (pergunta sem resposta) · Regras e Decisões no P, quando uma regra não cabe num cenário ou alguém decidiu algo que não é óbvio |

## Formato: P ou bug

```markdown
# ft-032 · Mostrar o teto do desconto na tela da parcela

**Aprovado:** ana.souza · 2026-10-15
**Tipo:** fatia · **Pai:** ep-03

## Pedido
Quem atende precisa ver o teto do desconto antes de informar o valor.
**Quem pediu:** área financeira

## Cenários
**CT-01 · O teto aparece ao lado do valor**
Dado uma parcela de R$ 1.000,00
Quando a tela da parcela abre
Então aparece "Desconto até R$ 100,00"

## Não muda
- O cálculo dos juros de atraso.
```

No bug, o Pedido é `**Passos:** … · **Atual:** … · **Esperado:** … · **Reproduzido:** …`, e o esperado vira o `CT-01`.

## Formato: M ou G

```markdown
# ft-031 · Limitar o desconto de pontualidade

**Aprovado:** ana.souza · 2026-10-15
**Tipo:** fatia · **Pai:** ep-03 · **Especificação:** IA supervisionada

## Pedido
O desconto de pontualidade não pode passar de 10% da parcela, antes da campanha de renegociação.
**Quem pediu:** área financeira · **Requisito citado:** REG-2101

## Regras
- R1 · O desconto de pontualidade nunca passa de 10% do valor da parcela · fonte: D-01
- R2 · O teto vale por parcela, não por contrato · fonte: D-02

## Cenários
**CT-01 · Desconto acima do teto é limitado**
Dado uma parcela de R$ 1.000,00 com desconto de pontualidade calculado em R$ 150,00
Quando o pagamento é feito até o vencimento
Então o desconto aplicado é de R$ 100,00

**CT-02 · Desconto abaixo do teto não muda**
Dado uma parcela de R$ 1.000,00 com desconto de pontualidade calculado em R$ 50,00
Quando o pagamento é feito até o vencimento
Então o desconto aplicado é de R$ 50,00

## Não muda
- O cálculo dos juros de atraso.

## Artefatos afetados
- REG-2101 · altera · versão de referência 2026-10-12T14:03
- MSG-desconto-02 · inclui · versão de referência —

## Em aberto
| Pergunta | Para quem | Bloqueia |
|---|---|---|
| O teto vale para contratos renegociados? | ana.souza | CT-02 |

## Decisões
| D-nn | Decisão | Por quê | Quem | Quando | Fonte |
|---|---|---|---|---|---|
| D-01 | Teto de 10% do valor da parcela | acima disso o desconto exige renegociação do contrato | ana.souza (P.O.) | 2026-10-15 | conversa |
| D-02 | O teto vale por parcela | — | ana.souza (P.O.) | 2026-10-15 | ata-03 |
```

A seção `## Comentários`, quando existe, é a última e é da `sa-status.comentar` e do quadro (um
`### AAAA-MM-DD HH:MM · <usuario>` por comentário): quem reescreve o documento a mantém como está, e ela não conta
para a aprovação.

## Campos

| Campo | Valores | Quem preenche |
|---|---|---|
| título | `# ft-<nnn> · <título>`, o título da linha do `backlog.md` | o cadastro |
| Aprovado | `<usuario> · AAAA-MM-DD` de qualquer pessoa do `equipe.json` (a da sessão, que disse o sim) · `—`; logo abaixo do título. Mudança em Pedido, Regras, Cenários, Não muda, Decisões ou artefato afetado novo volta a `—`; Especificação, versão de referência e Em aberto resolvido sem mudar regra não tiram | `sa-refinar.detalhar` · `sa-refinar.fatiar` · Quadro Kanban (aprovar e tirar a aprovação) |
| Tipo | `fatia` · `bug` | o cadastro |
| Pai | `ep-nn` · `—` | `sa-refinar.fatiar` · `sa-triar.triar` · Quadro Kanban (aceitar na triagem) |
| Especificação | `IA supervisionada` · `IA autopilot` · `manual`; a recomendada é a `autonomia` do `.sabia/local/perfil.json` de quem conduz. A linha só existe com artefatos afetados com `inclui`, `altera` ou `exclui`. Fixa até o fim da especificação e independente da autonomia da codificação. No `IA autopilot`, só a edição do texto vai a um subagente, sem perguntas (`sa-especificar.elm.editar`); a sessão principal grava e a pessoa aprova cada arquivo | `sa-refinar.detalhar` |
| Pedido | fatia: o que se quer e para quê, em uma ou duas frases · Quem pediu · Requisito citado (opcional). bug: Passos · Atual · Esperado · Reproduzido (`sim` · `não` · `detalhe insuficiente`) · Requisito citado (opcional) | o cadastro · `sa-triar.triar` |
| No sistema novo | só no item migrado, logo depois do Pedido: tabela `Regra \| Situação \| Onde`, com Situação ∈ `já existe` · `tem parte` · `faz diferente` · `não achada` · `a conferir` · `sem par` · `sem confronto`. Não vai ao backlog nem ao quadro | `sabia projeto` · `sa-refinar.detalhar` |
| Não implementar | só no item migrado: tabela `Regra \| O que era \| Por que não vai`, as regras da mesma parte do legado que ficaram de fora. Nenhuma vira cenário nem código | `sabia projeto` |
| Regras | `R<n> · <texto> · fonte: <D-nn \| <sigla>-<id>>` | `sa-refinar.detalhar` |
| Cenários | `**CT-nn · <título>**` + Dado / Quando / Então, com o Então verificável e com valores. O cenário que já está na história do requisito não é copiado: `**CT-nn · <título>** · HF-emprestimo-04 1.2`. O `CT-nn` é sequencial na ficha; o teste e o `CT.csv` usam `ft-<nnn> CT-nn` | `sa-refinar.detalhar` |
| Não muda | lista do que não pode mudar (regressão) | `sa-refinar.detalhar` |
| Artefatos afetados | uma linha por requisito tocado: `<sigla>-<id> · inclui \| altera \| exclui · versão de referência <modificado_em do DOORS \| —>`, com `<sigla>` ∈ `HF` · `UC` · `REG` · `MSG` · `EL` · `GL` · `RF` · `RNF` e o id do arquivo do requisito (`REG-2101`, `HF-emprestimo-04`); versão `—` no requisito novo e sem ELM. Nenhum requisito tocado: a seção não aparece | `sa-refinar.detalhar` · `sa-refinar.fatiar` |
| Em aberto | tabela `Pergunta \| Para quem \| Bloqueia`, com Bloqueia ∈ `esta fatia` · `CT-nn` · `<sigla>-<id>` · `nada` | `sa-refinar.detalhar` · `sa-entrevistar.entrevistar` |
| Decisões | tabela `D-nn \| Decisão \| Por quê \| Quem \| Quando \| Fonte`; `D-nn` sequencial no arquivo; Quem = `<nome> (<papel>)` ou `suposição`; Quando = AAAA-MM-DD; Fonte ∈ `conversa` · `ata-nn [mm:ss]` · `e-mail` · `protótipo v<N>` | `sa-refinar.detalhar` · `sa-entrevistar.entrevistar` · `sa-especificar.reuniao` |

## Ficha de versão anterior

A ficha com Entrada, Objetivo ou DoR continua valendo como está: a Entrada e o Objetivo são o Pedido, e a DoR não é mais
lida. Não a reescreva só para trocar o formato; ao mudá-la por outro motivo, passe-a ao formato de agora.
