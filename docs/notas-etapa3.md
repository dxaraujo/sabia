# Notas de trabalho — Etapa 3 (3.1.0)

Diário para retomar se a sessão cair. Atualizado a cada passo. Testes: `node --test` em `cli/`.
Validar: `node -e 'import("./compilar.mjs").then(({carregar,validar})=>console.log(validar(carregar("..")).join("\n")||"ok"))'` em `cli/`.

## Feito (commits locais, nada enviado ao remoto)

- `0946c6c` kanban.md, quadro kanban, Monte Carlo semanal inicial
- `475a40b` telas no kanban (métricas de fluxo, entregas do backlog, Equipe 2 semanas, sem review/retro)
- `66cb9e3` previsão D13 revista + D22 (`amostraDaPrevisao`, `previsaoDe`, `previsao.a_partir_de`)
- `41b1efa` capacidade de 85% (`historico.capacidade_85`) e linha de corte no backlog (`corteDoBacklog`, `DOC.corte`)
- `daab048` burn-up em kanban + definido (`burnupDe` em roadmap.mjs, SVG na lista do roadmap)
- `64d9c01` tempo em revisão e retrabalho (`revisaoDoLoop`, `revisaoDaExecucao` em loop.mjs; `revisaoDosItens`,
  `execucoesDe` em metricas.mjs; tile "Tempo em revisão" na tela Métricas; a linha Execução ganha
  `· N voltas de revisão · em revisão XhYY`)
- (este passo) envelhecimento (`envelhecimentoDe`) e dispersão (`fluxo.dispersao`) em metricas.mjs, SVGs na tela Métricas

## Próximos passos (em ordem)

1. `cli/exemplos.mjs` (fora do `files` do package.json): gera os 4 projetos (kanban/scrumban × aberto/definido) com
   datas relativas a hoje, em `/private/var/folders/cz/7nxmdbyj7_v5xzj0zwmm9x3c0000gn/T/opencode/exemplos/` ou na pasta
   passada. Arquivos por projeto: `.sabia/config/agentes.json` (equipes: sigla, nome, planejamento `.sabia/planejamento`,
   branch_base main; ids_com_sigla false), `.sabia/sabia.md`, `.sabia/planejamento/{backlog.md, acordos.json,
   equipe.json, roadmap.md, kanban.md | sprints/AAAA/sprint-nn.md, historico-de-entregas.md (scrumban),
   regras-aprendidas.md (scrumban)}`, fichas em `fatias/`, pitch em `epicos/`.
2. Teste de fumaça: rodar `telasCliente` (telas.mjs) com DOM falso sobre os 4 exemplos (`statusDoProjeto` +
   `documentosDoProjeto`), desenhando todas as telas, para pegar erro de JS no cliente.
3. Pendências do kanban: esconder review/retro no `painel.mjs` (~linha 60, `ligarCerimonia`); textos de ajuda no
   `sabia.mjs` (~2163-2184).
4. Fonte: `template/sa-planejamento/kanban.md`; fluxos que param no kanban (sa-planejamento.sprint/.review/
   .retrospectiva, sa-elm.iteracao, sa-status.licoes-aprendidas); fluxos gravam a linha do kanban.md; lição no
   `.sabia/sabia.md` no kanban; sa-setup/sa-planejamento.inicial perguntam modo e escopo; sa-elm.setup/.item com as
   iterações opcionais.
5. CHANGELOG (passar de scrumban a kanban à mão); `node sabia.mjs skills medir`; marcar ✅ no plano.

## Pendências que precisam do usuário

- (nenhuma por enquanto)
