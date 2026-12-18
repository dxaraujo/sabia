# F11 — Painel

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | concluída |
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

- **D1 — Com uma equipe, nada muda:** os endereços continuam sem prefixo, sem seletor e sem a aba nova.
- **D2 — Sem equipe ativa, a página inicial pergunta** de qual equipe é, em vez de o comando falhar. A sigla igual a uma
  rota do painel (`item`, `vivo`, `acao`) tem o prefixo `/equipe-<sigla>/`.
- **D3 — Review e retrospectiva também ficam em `/<sigla>/`,** cada uma com a memória dela. A sprint passada abria na
  equipe ativa, e não na do endereço (falha da F07): corrigido.
- **D4 — O roadmap de todas é lido quando a aba abre,** por `roadmap.json`, e não a cada montagem do quadro: um
  `git fetch` para todas as equipes, com validade de um minuto e espera de até 15 segundos. O leitor (`cli/remoto.mjs`)
  serve também à F13.
- **D5 — A linha do tempo é por mês.** Cada equipe conta as suas sprints, então o mesmo número não é a mesma data. A
  sprint que já existe dá a data; a que ainda não foi planejada é estimada a partir da última da equipe, com a mesma
  duração e o número recomeçando na virada do ano (≈). Previsão sem sprint nem data fica em "Sem data".
- **D6 — Sem a branch base da equipe no remoto,** a linha dela mostra a pasta desta máquina, marcada "não atualizada".
- **D7 — Os comandos copiados** já usavam o id do backlog, que nasce completo: só ganharam teste.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
| 18/12 | (este MR) | 11a: `/<sigla>/`, seletor, item, gravação e cerimônias por equipe. 11b: `cli/remoto.mjs` e a aba Roadmap das equipes. Testes com git e servidor de verdade, e as páginas conferidas no Chrome. 239 testes passam. |
