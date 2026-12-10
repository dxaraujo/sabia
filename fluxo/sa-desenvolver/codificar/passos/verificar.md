---
{"resumo": "Verificação do agente: sa-verificar.verificar no subagente sa-verificador, bloco 🔎 por CT-nn e CT.csv na rápida e no completo."}
---
## Entrada

A branch revisada, sem BLOQUEANTE aberto.

## Faça

1. Grave Fase `verificando`.
2. **Ambiente.** Com mais de um módulo na Verificação de aceite (ex.: API e front-end), suba você, antes de chamar:
   a linha Dependências de cada módulo, se a pasta não tem as dependências, e cada Executar em segundo plano, na ordem
   das colunas, com a saída em `.sabia/local/logs/<módulo>.log`; espere cada URL de teste responder. Com um módulo só,
   o verificador sobe. No autopilot, tudo dentro da worktree.
3. Chame a `sa-verificar.verificar` no subagente `sa-verificador`, dizendo o que já está no ar: ele exercita os
   cenários pelas URLs de teste e devolve o bloco 🔎. No fim, derrube o que subiu.
4. Por cenário: ✅ aceito · ❌ rejeitado · ⚠️ ambiente · 🔁 possível alteração. Fecho: `ACEITO`, `REJEITADO` ou
   `AMBIENTE`. Rápida e completo: o verificador grava o `CT.csv`; trivial: só a evidência, que vai ao MR.
5. ❌ → tarefa. 🔁 → decida antes do MR: código errado vira ❌; a spec muda → Em aberto ao especificador.
   "Fora dos cenários" do 🔎 → passo `cadastro` (`obs` `origem FT-nnn`).
6. `AMBIENTE`: fora do autopilot, a pessoa decide; no autopilot, devolve à pessoa.
7. Commit do `CT.csv` na branch.

## Saída

`ACEITO` → passo `licoes-aprendidas`.

## Pare se

- `AMBIENTE` sem o "sim" de seguir.
