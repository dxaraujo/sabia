---
{"resumo": "Regras comuns aos fluxos da sa-plano."}
---
# Regras comuns da `sa-plano`

Leia antes: `.sabia/sabia.md` (Projeto, Especificação, Comandos, Regras aprendidas do repositório), as da equipe (`<planejamento>/regras-aprendidas.md`) e o `.sabia/config/agentes.json`
(`formato_spec`, `validar_spec`, `elm`). Sem o `.sabia/sabia.md` → ofereça a `sa-setup.configurar` e pare.

- O texto do requisito é do refinamento: o plano o cita e nunca o reescreve (no OpenSpec, a cópia no delta é do
  `npx sabia requisitos delta`). Texto que precisa
  mudar vira Em aberto ao especificador.
- Regra sem decisão fica Em aberto ao P.O. e para só o que depende dela.
- Plano curto: quem aprova lê tudo numa sentada. Seção sem conteúdo não aparece.
- Tudo na branch `<id>`, no MR do código: não há MR de spec separado.
- **Autonomia, subagentes e loop:** valem as regras da [`sa-desenvolver`](~/.sabia/framework/fluxo/sa-desenvolver/regras.md)
  (IA autopilot, Subagentes, Loop do item). Na IA autopilot, o plano roda na worktree `.sabia/local/wt/<id>`, quem
  aprova é a recomendação, registrada em Desvios, e as ofertas do ELM viram `ELM a fazer: …` em Em aberto. A pesquisa
  e a revisão rodam num subagente com a skill do papel (`sa-pesquisar.pesquisar`, `sa-revisar.revisar`).
