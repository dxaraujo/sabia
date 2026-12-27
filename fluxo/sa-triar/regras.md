---
{"resumo": "Regras comuns aos fluxos da sa-triar: base, ids, nada inventado, sem ELM nem sprint."}
---
# Regras comuns da `sa-triar`

Valem em todos os fluxos da skill.

Leia antes o `.sabia/sabia.md`. Sem ele, ofereça a `sa-setup` ("configurar o Sabiá") e pare. Formato do
`backlog.md`, status por tipo e convenções da `obs`: [backlog.md](~/.sabia/framework/skills/sa-triar/references/backlog.md).
Corpo da fatia e do bug: o template `sa-refinar/ficha.md` (só os campos do Pedido). Corpo da sustentação: o template
`sa-atender/registro.md`.

- Triar não começa nada: não cria branch, pasta de spec nem `status.json`, não grava no `sprint-<nn>.md` e não fala
  com o ELM (só oferece, pela `sa-elm.item`, ler o WI, criar só o IB e comentar no WI).
- O `backlog.md` e os corpos só mudam por commit direto na branch base. O id nunca muda nem se reaproveita.
- Nunca invente dado de work item, regra ou comportamento esperado: sem fonte e sem pessoa, fica `falta: …`.
- Trilha (trivial · rápida · completo) e autonomia (IA supervisionada · IA autopilot · manual) não são da triagem: são de
  quem puxa.
