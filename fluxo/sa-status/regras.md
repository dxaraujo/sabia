---
{"resumo": "Regras comuns aos fluxos da sa-status: só leitura (salvo o fechar-sessao, o perfil, a situacao e o comentar), coleta única, pasta da spec, quem pode e nada inventado."}
---
# Regras comuns da `sa-status`

Valem em todos os fluxos da skill.

- **Só leitura**: nenhum fluxo grava arquivo, branch nem ELM, salvo a `sa-status.fechar-sessao` (Retomar e `tasks.md`,
  com o "ok"), a `sa-status.perfil` (o `.sabia/local/perfil.json`, fora do git), a `sa-status.situacao` (a linha do item no `backlog.md` e, na devolução, as do `sprint-<nn>.md`, com o "sim") e a
  `sa-status.comentar` (a seção Comentários do documento do item, com o "sim"). O EWM é da `sa-elm`.
- **Coleta única**: todos os fluxos leem pela coleta da `sa-status.painel` (do `sa-status.painel.backlog-e-sprint` ao
  `sa-status.painel.mesmo-requisito`), sempre da branch base remota depois do `git fetch --quiet`. Sem rede, a branch base local,
  com o aviso "dados locais".
- **Modo da equipe** (`npx sabia equipe`): no `kanban` não há sprint. Onde um passo lê a sprint aberta, leia o
  `<planejamento>/kanban.md` inteiro; as datas do ciclo são as da semana atual; não mostre meta, dias restantes, reserva
  de capacidade nem fim do ciclo.
- **Itens que impedem**: o id no `por` da coluna `motivo`, da própria equipe ou de outra, é conferido pela seção "Itens
  que impedem" do [backlog.md](~/.sabia/framework/skills/sa-triar/references/backlog.md). Só aviso: quem libera é a pessoa, e nada
  é gravado no planejamento da outra equipe.
- **Pasta da spec** pelo `formato_spec` do `agentes.json`: Kiro `.kiro/specs/<id>-<slug>/`; OpenSpec
  `openspec/changes/<id>-<slug>/` (arquivada: `openspec/changes/archive/*-<id>-<slug>/`). A trilha trivial não
  tem pasta: a autonomia e a Fase saem do loop e, sem ele, a fase sai do MR.
- **Identidade**: a regra do `sa-status.painel.identidade`, citada pelas outras skills.
- **Quem pode**, pelas booleanas do `equipe.json`: `desenvolvedor` para `sa-desenvolver.*` e `sa-revisar.mr`; `produto`
  para decisão de investimento e aprovações de pitch e PRD; `especificador` para aprovar os requisitos; `desenvolvedor` ou `especificador` para a `sa-elm.publicar`; cadastro, triagem,
  aprovação da ficha e revisão humana, qualquer pessoa. Quem tem `produto` é o dono da documentação e da
  especificação: pode também o que cabe ao `especificador`, e não o que cabe ao `desenvolvedor`.
- **O ELM é em duas partes** (chave `elm` do `agentes.json`): sem os itens de trabalho nele, horas e Tarefas não aparecem; sem os
  requisitos nele, a publicação pendente não aparece.
- **Nunca invente** dado de item: o que não está no `backlog.md`, nos `sprint-<nn>.md`, no `kanban.md`, no `status.md`, no MR ou no
  loop (`npx sabia loop mostrar <id> --json`, de `.sabia/local/loop-<id>.json`) não existe para a skill.
- **Encadeamento**: seguir pela skill dona na mesma sessão só quando é a mesma tarefa; outra tarefa → a frase para a
  sessão nova (`vamos trabalhar na <id>`).
