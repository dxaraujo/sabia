---
{"fluxo": "atender", "dono": "sa-desenvolvedor",
 "quando": ["Sustentação das seis categorias (AT · IM · BD · IN · OP · EX): registrar o pedido, puxar, atender com a IA como auxílio e concluir", "atender o at-012", "registra um pedido de sustentação", "aplicar o bd-004", "conclui o im-007"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa", "elm-pela-sa-elm"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "nenhuma", "branch": "nao", "saidas": {"id de Sustentação já registrado, nova ou em-andamento": "puxar", "pedido em texto, ou id que não existe": "registrar"}},
   {"id": "registrar", "saidas": {"só registrar, sem atender agora": "fim", "pedido que muda o código: cadastrado como bug ou fatia": "fim", "a gravação na branch base parou": "fim"}},
   {"id": "puxar", "saidas": {"reserva de capacidade estourada sem quem tem produto na sessão": "fim", "a decisão é esperar": "fim"}},
   {"id": "assumir", "chama": "sa-elm.item", "saidas": {"fora do equipe.json, ou responsável de outra pessoa sem o \"sim\"": "fim", "a gravação na branch base parou": "fim"}},
   {"id": "executar", "chama": "sa-pesquisar.pesquisar", "travas": ["um-nivel-de-subagente"], "saidas": {"a sessão termina antes de resolver (commit '<ID> registrar sessão')": "fim", "resolvido ou retirado, nada fora do escopo": "finalizar"}},
   {"id": "fora-do-escopo", "saidas": {"categoria errada: o item ficou 'cancelada · virou <novo id>'": "commit-na-branch-base"}},
   {"id": "finalizar", "chama": "sa-elm.finalizar"},
   {"id": "desdobramentos", "saidas": {"nenhum desdobramento": "commit-na-branch-base"}},
   {"id": "cadastro", "de": "cadastro"},
   {"id": "commit-na-branch-base", "de": "commit-na-branch-base"}
 ]}
---
# Atender — Sustentação sem perder o rastro

Um fluxo só para as seis categorias da Sustentação: AT (Atendimento) · IM (Implantação) · BD (Banco de dados) · IN
(Infra) · OP (Operação) · EX (Apoio a outros times). A categoria só muda o registro. Qualquer pessoa registra o
pedido aqui; quem atende puxa dentro da reserva de capacidade, faz o trabalho com a IA só como auxílio e declara resolvido. Assumir (com a regra da reserva de capacidade) e
concluir com a Resposta também se fazem pelo Quadro Kanban (`sabia painel`), com as mesmas regras dos passos `puxar`,
`assumir` e `finalizar`.

Entra um id (`AT-`, `IM-`, `BD-`, `IN-`, `OP-` ou `ex-nnn`) ou um pedido em texto. Pedido em texto, ou id que não
existe, vai para o passo `registrar`. O estado vai por commit direto na branch base (passo `commit-na-branch-base`).

Leia antes o `.sabia/sabia.md` (seção Sustentação: Categoria · Descrição · Exemplos do projeto). Sem ele, ofereça a
`sa-setup.configurar` e pare.

Aceita: item de Sustentação `nova` ou `em-andamento`.

## Entrada: desvios do fluxo

- `ep-nn` ou `ft-nnn` → não é Sustentação: veja `sa-status <id>` ■

## Arquivos

- `<planejamento>/sustentacao/<ID>-<slug>.md` — o registro, no template `sa-atender/registro.md`. Gravado direto
  na branch base.
- A linha do item no `backlog.md` e a linha `atendimento` no `sprint-<nn>.md` aberto.
- `.sabia/local/sustentacao/<ID>/` — extrações, telas e respostas com dado real. Fora do git.

## Regras

- O atendimento é da pessoa. O agente não roda script, deploy, DDL nem comando em ambiente e não responde ao cliente.
- Quem declara resolvido é sempre a pessoa que atende, nunca a IA.
- Dado de cliente nunca vai ao git. No registro ficam só a consulta, a contagem, o caminho e um resumo anônimo.
- Banco só em leitura.
- A categoria é confirmada antes de gravar e não muda depois.
- O ELM aparece só como oferta da `sa-elm`, e a resposta nunca trava o fluxo.
