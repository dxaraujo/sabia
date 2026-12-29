---
{"resumo": "Template do MR (.gitlab/merge_request_templates/Default.md): título <ft-nnn> — <título> e as seções O quê · Porquê · Evidência · Risco · Foco · Artefatos afetados."}
---
```markdown
ft-<nnn> — <título>

## O quê
<1–3 linhas do comportamento entregue>

## Porquê
<motivo, do Pedido da ficha> · Ficha: [ft-<nnn>](<caminho da ficha>) · Spec: <pasta da spec | trivial: sem pasta>

## Evidência
- CI: <pipeline do último commit: verde | vermelho | sem CI: suíte local verde> (baseline: último pipeline da branch base)
- Revisão do agente (sa-revisar.revisar, critérios de revisão C): <VEREDITO> · achados aceitos: <[R1], … | nenhum> · descartados: <motivo | nenhum>
- Verificação do agente (sa-verificar.verificar):
  | CT-nnn | Resultado | Esperado × obtido | Evidência |
  |---|---|---|---|
  <a ✅ · r ❌ · e ⚠️ · p 🔁> · VERIFICACAO: <ACEITO | REJEITADO | AMBIENTE>
- revisão humana: <— | 🔎 da revisão humana, quando houve>

## Risco
- Reversível: <sim | não — <o que fazer>>
- DDL: <— | bd-nnn>
- ADRs: <<sigla>-NNNN, … | —>

## Foco
<ordem de leitura sugerida, do teste do cenário principal ao código que ele exercita>
1. `<arquivo de teste>`
2. `<arquivo de produção>`

## MRs do item
<só no item em mais de um repositório: uma linha por MR, `<repositório>: <url>` · Spec: <link da pasta na branch do principal>; num só, tire a seção>

## Artefatos afetados
<<sigla>-<id> · inclui | altera | exclui, como na ficha · <arquivos que o cumprem>; sem requisito tocado, tire a seção>

## Lições aprendidas
<só na trilha trivial: lição · regra proposta | —>

## Desvios e Em aberto
<só na trilha trivial da IA autopilot, que não tem status.json: Desvios (data · tipo · o quê · decisão) e Em aberto
(pergunta · para quem · bloqueia), com os cadastrar: … e os ELM a fazer: …; senão, tire a seção>
```

A primeira linha é o título do MR; o resto é a descrição. O MR é para uma pessoa ler o código: pequeno, com a
evidência e o caminho de leitura, sem despejar o plano. Evidência com dado real nunca vai ao MR: só o resumo, sem
identificar pessoas.
