# 3.9.4: as decisões do Daniel (29/12/2026)

- A 3.9.4 leva as cinco entregas de `docs/planejamento-da-migracao.md`, uma por commit na branch `v3.9.4` (worktree `~/Pessoal/sabia-394`).
- O cenário de `migration/parity_tests/` é copiado para o `.feature` da fatia, com os passos completos, o `@CT-nnn` e a tag de origem
  `@paridade:<arquivo>:<título>` (os espaços do título viram `_`).
- A fatia de especificação conta no cronograma com o mesmo peso das outras.
- O relatório para a direção sai sob pedido (comando e painel), e qualquer pessoa pode gerá-lo; sem rotina.
- No projeto já gravado antes da mudança, o agente pergunta e decide com quem está na sessão (refazer ou acrescentar).
- O limite de 2 a 5 releases continua valendo fora da migração; na migração, sem limite.
- O cenário da regra com decisão humana pendente entra no total do burn-up já; a pendência aparece à parte.
- O título e a funcionalidade do requisito vêm da extração (`requirements.md` da unit).
- O assunto de cada REG é o contexto, como no `sa-especificar.documentar`: o grupo de regras de uma mesma fatia; a unit é a funcionalidade
  do id (`REG-emprestimo-01`).
- Todos os requisitos nascem na montagem (R1). Na migração, toda fatia que toca o requisito o tem como `altera` nos Artefatos afetados
  (MODIFIED no delta); o `inclui` não é usado na migração. Muda o R5. A conferir na entrega 3: o `openspec archive` com MODIFIED de um
  requisito que ainda não está em `openspec/specs/` (se recusar, a montagem leva os requisitos também à spec base).
