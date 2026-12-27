---
{"resumo": "Registro do item de Sustentação (AT · IM · BD · IN · OP · EX) em JSON, em <planejamento>/sustentacao/<ID>-<slug>.json: Pedido, Critério de pronto, Atividade, Resposta, Horas e Lições aprendidas, sem status e sem dado de cliente."}
---
# Registro de Sustentação

`<planejamento>/sustentacao/<ID>-<slug>.json`, o mesmo formato para as seis categorias. Gravado por commit direto na branch base. Não tem status: a situação está no `backlog.md`. Dado de cliente nunca entra: fica em
`.sabia/local/sustentacao/<ID>/`, fora do git.

```json
{
  "$schema": "https://raw.githubusercontent.com/dxaraujo/sabia/main/schemas/registro.schema.json",
  "id": "cor-at-012",
  "titulo": "Extração de contas bloqueadas em setembro",
  "origem": "chamado 4521",
  "pedido_por": "área de segurança",
  "prazo": "2026-10-16",
  "responsavel": "joao.lima",
  "pedido": "<o que o cliente precisa, sem dado pessoal>",
  "criterio_de_pronto": "Planilha com as contas bloqueadas por tentativas, por dia.",
  "atividade": [
    { "data": "2026-10-14", "feito": "`select count(*) from conta where situacao = 'B' and dt_bloqueio between …` → 1.284 contas; arquivo em `.sabia/local/sustentacao/cor-at-012/`", "proximo": "rascunho da resposta" },
    { "data": "2026-10-14", "feito": "`BloqueioService.java:88` bloqueia na 3ª tentativa e grava `dt_bloqueio`" }
  ],
  "resposta": "<texto enviado, sem dado que identifique pessoas>",
  "horas": [{ "data": "2026-10-14", "horas": 2 }],
  "licoes_aprendidas": [{ "licao": "<o que se aprendeu>", "regra_proposta": "<a regra que a equipe passaria a seguir>" }]
}
```

O schema é o `schemas/registro.schema.json`. Campo sem conteúdo não aparece, e campo fora do schema é recusado (`npx sabia planejamento conferir`).

Os `comentarios` são da `sa-status.comentar` e do quadro (`autor`, `quando`, `texto`): quem muda o registro os mantém como estão, e eles não contam
para a aprovação.

| Campo | Significado | Valores | Preenche |
|---|---|---|---|
| `id` | A série é a categoria, confirmada antes de gravar, e não muda | AT (Atendimento) · IM (Implantação) · BD (Banco de dados) · IN (Infra) · OP (Operação) · EX (Apoio a outros times) | cadastro comum, pela `sa-atender.atender` ou pela `sa-triar.triar` |
| `origem` | De onde veio o pedido | `chamado <n>` · `EWM <n>` · `pedido` · `origem <id>` (desdobramento ou DDL de fatia) | cadastro comum |
| `pedido_por` | Área ou papel, sem nome de pessoa | texto | cadastro comum |
| `prazo` | Data-limite | `AAAA-MM-DD` | cadastro comum · `sa-atender.atender` |
| `responsavel` | Quem atende, o mesmo do backlog | `usuario` do `equipe.json` | `sa-atender.atender` · Quadro Kanban (assumir) |
| `pedido` | O que o cliente precisa, sem dado pessoal | texto | cadastro comum |
| `criterio_de_pronto` | Quando se considera resolvido | uma frase | `sa-atender.atender` |
| `atividade` | O que foi feito: consultas, pesquisa de código (`arquivo:linha`), passos em ambiente (o que · onde · resultado), troca de responsável, regra em aberto ao P.O. | `data` · `feito` · `proximo` | `sa-atender.atender` · fechar a sessão da `sa-status` |
| `resposta` | Texto enviado, sem dado que identifique pessoas; no cancelado, `cancelado: <motivo>` | texto | `sa-atender.atender` · Quadro Kanban (concluir e cancelar) |
| `horas` | Horas informadas pela pessoa (opcional; nunca bloqueia) | `data` · `horas` (decimal) | `sa-atender.atender` |
| `licoes_aprendidas` | Candidatas às Regras aprendidas, para a curadoria na retrospectiva | `licao` · `regra_proposta` | `sa-atender.atender` |
