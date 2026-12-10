---
{"resumo": "Registro do item de Sustentação (AT · IM · BD · IN · OP · EX) em .sabia/planejamento/sustentacao/<ID>-<slug>.md: cabeçalho, Pedido, Critério de pronto, Atividade, Resposta, Horas e Lições aprendidas, sem status e sem dado de cliente."}
---
# Registro de Sustentação

`.sabia/planejamento/sustentacao/<ID>-<slug>.md`, o mesmo formato para as seis categorias. Gravado por commit direto na branch base. Não tem status: a situação está no `backlog.md`. Dado de cliente nunca entra: fica em
`.sabia/local/sustentacao/<ID>/`, fora do git.

```markdown
# AT-012 · Extração de contas bloqueadas em setembro

**Categoria:** AT (Atendimento) · **Origem:** chamado 4521 · **Pedido por:** área de segurança · **Prazo:** 2026-10-16 · **Responsável:** joao.lima

## Pedido
<o que o cliente precisa, sem dado pessoal>

## Critério de pronto
Planilha com as contas bloqueadas por tentativas, por dia.

## Atividade
- 2026-10-14 · `select count(*) from conta where situacao = 'B' and dt_bloqueio between …` → 1.284 contas; arquivo em `.sabia/local/sustentacao/AT-012/` · próximo: rascunho da resposta
- 2026-10-14 · `BloqueioService.java:88` bloqueia na 3ª tentativa e grava `dt_bloqueio` · próximo: —

## Resposta
<texto enviado, sem dado que identifique pessoas>

## Horas
| Data | Horas |
|---|---|
| 2026-10-14 | 2 |

## Lições aprendidas
| Lição | Regra proposta |
|---|---|
```

Seção sem conteúdo fica só com o título.

A seção `## Comentários`, quando existe, é a última e é da `sa-status.comentar` e do quadro (um
`### AAAA-MM-DD HH:MM · <usuario>` por comentário): quem reescreve o documento a mantém como está, e ela não conta
para a aprovação.

| Campo | Significado | Valores | Preenche |
|---|---|---|---|
| Categoria | Confirmada antes de gravar; define a série do id e não muda | AT (Atendimento) · IM (Implantação) · BD (Banco de dados) · IN (Infra) · OP (Operação) · EX (Apoio a outros times) | cadastro comum, pela `sa-atender.atender` ou pela `sa-triar.triar` |
| Origem | De onde veio o pedido | `chamado <n>` · `EWM <n>` · `pedido` · `origem <id>` (desdobramento ou DDL de fatia) | cadastro comum |
| Pedido por | Área ou papel, sem nome de pessoa | texto | cadastro comum |
| Prazo | Data-limite | `AAAA-MM-DD` · `—` | cadastro comum · `sa-atender.atender` |
| Responsável | Quem atende | `usuario` do `equipe.json` · `—` | `sa-atender.atender` · Quadro Kanban (assumir) |
| Pedido | O que o cliente precisa, sem dado pessoal | texto | cadastro comum |
| Critério de pronto | Quando se considera resolvido | uma frase | `sa-atender.atender` |
| Atividade | O que foi feito: consultas, pesquisa de código (`arquivo:linha`), passos em ambiente (o que · onde · resultado), troca de responsável, regra em aberto ao P.O. | linhas `AAAA-MM-DD · feito · próximo` | `sa-atender.atender` · fechar a sessão da `sa-status` |
| Resposta | Texto enviado, sem dado que identifique pessoas; no cancelado, `cancelado: <motivo>` | texto | `sa-atender.atender` · Quadro Kanban (concluir e cancelar) |
| Horas | Horas informadas pela pessoa (opcional; nunca bloqueia) | tabela Data \| Horas (`AAAA-MM-DD` \| decimal) | `sa-atender.atender` |
| Lições aprendidas | Candidatas às Regras aprendidas, para a curadoria na retrospectiva | tabela Lição \| Regra proposta | `sa-atender.atender` |
