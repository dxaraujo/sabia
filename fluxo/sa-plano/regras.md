---
{"resumo": "Regras comuns aos fluxos da sa-plano."}
---
# Regras comuns da `sa-plano`

Leia antes: `.sabia/sabia.md` (Projeto, Especificação, Comandos, Regras aprendidas do repositório), as da equipe (`<planejamento>/regras-aprendidas.md`) e o `.sabia/config/agentes.json`
(`formato_spec`, `validar_spec`, `elm`). Sem o `.sabia/sabia.md` → ofereça a `sa-setup.configurar` e pare.

- **Validação da spec:** só no OpenSpec com `validar_spec: true`, pelo CLI:
  `openspec validate <id>-<slug> --type change --strict --no-interactive`, com o comando e a saída como
  evidência. Reprovada → o plano não é aprovado. No Kiro não há validador em linha de comando: vale a revisão do
  agente (`sa-revisar.revisar`, critérios de revisão L).

- O texto do requisito é do refinamento: o plano copia o aprovado para o delta e nunca o reescreve. Texto que precisa
  mudar vira Em aberto ao especificador.
- Nunca invente regra, valor ou ator. Regra sem decisão fica Em aberto ao P.O. e para só o que depende dela.
- Plano curto: quem aprova lê tudo numa sentada. Seção fixa sem conteúdo leva `Não se aplica.`.
- Tudo na branch `<id>`, no MR do código: não há MR de spec separado.
- **Autonomia, subagentes e loop:** valem as regras da [`sa-desenvolver`](~/.sabia/framework/fluxo/sa-desenvolver/regras.md)
  (IA autopilot, Subagentes, Loop do item). Na IA autopilot, o plano roda na worktree `.sabia/local/wt/<id>`, quem
  aprova é a recomendação, registrada em Desvios, e as ofertas do ELM viram `ELM a fazer: …` em Em aberto. A pesquisa
  e a revisão rodam num subagente com a skill do papel (`sa-pesquisar.pesquisar`, `sa-revisar.revisar`).
