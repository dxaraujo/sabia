# F11 — Painel

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M2 — Multiplanejamento · publicação na **3.0.0** |
| **Branch** | `sabia3/f11-painel-equipes` (a partir de `sabia3/integracao`) |
| **Depende de** | [F07](F07-cli-por-equipe.md) |
| **Tamanho** | G → 11a, 11b |
| **Decisões da demanda** | Q16, Q18 |

**Na demanda (seção 10):** **Painel:** seletor de equipe, roadmap de todas as equipes, comandos com id completo, gravação pela base da equipe

## Escopo

**11a — Por equipe (M).** Seletor no topo, rota `/<sigla>/…`, abre na equipe ativa; o quadro e as abas leem a pasta
da equipe; comandos copiados com o id completo.

**11b — Roadmap de todas (M).** Aba só leitura com as releases de todas as equipes numa linha do tempo, lidas do
`roadmap.md` de cada uma (da base de cada equipe no remoto, como no impedimento). Sem acesso ao remoto de uma equipe, a linha dela aparece
"não atualizada", sem quebrar a página.

## Mudanças em relação ao plano

Nenhuma até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
