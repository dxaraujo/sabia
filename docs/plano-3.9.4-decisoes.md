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
- Entrega 1, itens 1 e 4 (respostas de 29/12):
  - a extração dos testes (`EXTRACAO` de `cli/migracao/reversa.test.mjs`) é reescrita no formato do Reversa (Origem
    `_reversa_sdd/<unit>/requirements.md § seção`, regras com id nas units), e os testes mudam junto;
  - com `migration/`: a regra descartada sai da lista de regras e fica só em `descartadas` (texto e motivo, para o "Não vai"); a com
    decisão humana pendente fica e segura a fatia; a sem decisão sai, e o aviso "não decidiu N regras" continua, com os ids;
  - a Origem que só existe no catálogo da raiz: o catálogo serve de reserva para o texto, a confiança e a evidência (não é mais fonte de
    regras);
  - o id continua o da unit (`EMP-03`, `<unit>/Rn`), e o `BR-MIGRAR-nnn` fica como apelido.
- Entrega 1, perguntas com a `migration/` (resposta de 30/12): as perguntas do `<unit>/questions.md` saem; as perguntas vêm do
  `ambiguity_log.md` da `migration/` e da seção "Riscos e Lacunas" do `requirements.md` (o que só está lá vira pergunta).
