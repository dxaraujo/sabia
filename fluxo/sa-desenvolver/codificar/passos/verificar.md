---
{"resumo": "Verificação do agente: sa-verificar.verificar num subagente com a skill do papel, bloco 🔎 por CT-nnn e CT.csv na rápida e no completo."}
---
## Entrada

A branch revisada, sem BLOQUEANTE aberto.

## Faça

1. Grave Fase `verificando`, com commit e push: o quadro lê a branch publicada.
2. **Ambiente.** Com mais de um módulo na Verificação de aceite (ex.: API e front-end), suba você, antes de chamar:
   a linha Dependências de cada módulo, se a pasta não tem as dependências, e cada Executar em segundo plano, na ordem
   das colunas, com a saída em `.sabia/local/logs/<id>/<módulo>.log`; espere cada URL de teste responder. Porta
   ocupada (outra sessão verificando) → ⚠️ ambiente. Com um módulo só, o verificador sobe.
3. Lance a `sa-verificar.verificar` num subagente, com a pasta de trabalho, o protótipo, se há, e o que já está no ar: ele exercita os
   cenários pelas URLs de teste e devolve o bloco 🔎. No fim, derrube o que subiu.
   Sem a ferramenta de subagente, exercite você os cenários e registre em Desvios (Tipo `subagente`): o MR diz que o aceite não foi independente.
4. Por cenário: ✅ aceito · ❌ rejeitado · ⚠️ ambiente · 🔁 possível alteração. Fecho: `VERIFICACAO: ACEITO`,
   `VERIFICACAO: REJEITADO` ou `VERIFICACAO: AMBIENTE`. Rápida e completo: o verificador grava o `CT.csv`; trivial: só
   a evidência, que vai ao MR.
5. ❌ → tarefa. 🔁 → decida antes do MR: código errado vira ❌; a spec muda → Em aberto ao especificador.
   "Fora dos cenários" do 🔎 → passo `cadastro` (`obs` `origem ft-nnn`).
6. `AMBIENTE`: a pessoa decide (na IA autopilot, `precisa da pessoa: ambiente`).
7. Commit do `CT.csv` na branch. O cenário que o 🔎 trouxe com um `CT-nnn` novo (o que o `.feature` não tinha) vai ao `.feature` da fatia,
   num commit na branch base (`commit-na-branch-base`).

## Saída

`ACEITO` → passo `mr`.

## Pare se

- `AMBIENTE` sem o "sim" de seguir.
