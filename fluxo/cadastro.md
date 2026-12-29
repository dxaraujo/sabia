---
{"resumo": "Cadastro comum: o único jeito de registrar item; grava o tipo, a linha e o corpo mínimo na branch base e volta a quem incluiu."}
---
## Entrada

Roda dentro do passo que a inclui e volta a ele. Recebe tipo, título, corpo mínimo, relator e, se houver, origem, pai,
`ib`, tags e o pedido de urgência (com o porquê). Quem inclui pode levar na mesma gravação os campos que já decidiu
(status `aceita`, tamanho, prioridade, pai) e as próprias linhas.

## Faça

1. **Tipo.** `épico`, `fatia`, `bug` ou `sustentação`. Na sustentação vem também a categoria (`AT` · `IM` · `BD` ·
   `IN` · `OP` · `EX`, da seção Sustentação do `sabia.md`), que define a série. Sem tipo, pergunte à pessoa com a
   recomendação: trabalho sem mudança no repositório é sustentação; defeito é bug; o resto que cabe em G é fatia;
   maior que G é épico.
2. **Duplicado.** Busca leve no `backlog.md` da branch base (título parecido ou `ib` igual, inclusive canceladas) e no `pedido` das fichas dos épicos abertos. Achou
   um aberto → mostre e pergunte "é o mesmo?"; com o "sim", não crie e devolva o id existente. Achou um terminal →
   crie o novo com `origem <id>` na `obs`. Na troca de série, o item do `veio de <id>` não conta como duplicado.
3. **Id.** O próximo da série que o `npx sabia gravar preparar` imprime, com a sigla da equipe (`cor-ft-031`). Séries:
   épico → `ep`; fatia e bug → `ft`; sustentação → a categoria. O id nunca muda: troca de série é linha nova com
   `veio de <id>`, e a antiga fica `cancelada` com `virou <novo id>`.
4. **Linha.** No fim da tabela (a ordem é a prioridade; quem tem `produto` reordena pela `sa-refinar.ajustar`):
   status `nova` (épico: `a-moldar`); tamanho e responsável vazios; prioridade vazia, salvo o urgente (abaixo); `pai` =
   `ep-nn` aberto ou vazio (só fatia e bug); `release` = a do épico pai, ou vazia (quem tem `produto` a muda depois); `depende de` vazia, ou os ids que a pessoa disser; relator = `usuario` do `equipe.json` ou `externo: <área ou nome>`;
   `ib` = só o número, quando veio do EWM; `tags` = as que a pessoa deu, conferidas antes com `npx sabia tags --parecidas
   <tag…>` (parecida com uma já gravada: pergunte se usa essa ou cria a nova), separadas por `, `; `obs`
   `origem <id>` quando nasceu do trabalho em outro item e sempre `cadastro por <usuario> em <hoje>`, com quem está na
   sessão (o relator é quem pediu); `entrou_em` =
   hoje e `concluida_em` vazia.
   **Urgente** (fatia, bug ou sustentação; épico nunca), sempre com o porquê: quem cadastra e tem `produto` grava a
   prioridade `crítica` e `urgente: <porquê>` na `obs`; quem não tem deixa a prioridade vazia e grava
   `pedido como urgente por <usuario>: <porquê>` na `obs`, e a triagem decide com quem tem `produto`
   (`sa-triar.triar`, na classificação).
5. **Corpo.** Fatia: ficha curta `<planejamento>/fatias/<id>-<slug>/<id>-<slug>.json` (`cor-ft-031-exportar-extrato.json`), pelo template `sa-refinar/ficha.md`, com `id`, `titulo`, `tipo`,
   `pai` e `pedido` (e `requisito_citado`, se souber). Bug: a mesma ficha, com `passos`, `atual`, `esperado` e `reproduzido` (`sim` | `não`
   | `detalhe insuficiente`) no lugar do `pedido`. Sustentação: registro `<planejamento>/sustentacao/<ID>-<slug>.json`, pelo template
   `sa-atender/registro.md`, com `origem`, `pedido_por`, `prazo` e `pedido`. O campo sem conteúdo não aparece.
   Épico: a ficha `<planejamento>/epicos/<id>-<slug>/<id>-<slug>.json`, pelo template `sa-refinar/epico.md`, só com `id`, `titulo` e
   `pedido`: o que a pessoa trouxe, até 600 caracteres numa linha. O pitch vem depois, ao moldar. `slug` = título em kebab-case, sem acento, até 5 palavras. Dado de cliente nunca vai ao git:
   fica em `.sabia/local/sustentacao/<ID>/`.
   **Item que vira épico**, em qualquer etapa: a ficha do épico leva o pedido inteiro do item, sem corte (do bug, um texto com `passos`,
   `atual`, `esperado` e `reproduzido`), e a linha leva o título, o relator, o `ib`, as `tags` e, na `obs`, o `origem <id>` que o item tinha; a urgência não. `entrou_em` é hoje.
6. **Gravar.** Pelo commit direto na branch base (`backlog: cadastro <id>`), ou junto com as linhas de quem incluiu, num
   commit só. Sem a pessoa (a sessão na IA autopilot, ou um subagente), não grave: siga a regra dela no commit direto na branch base.

## Saída

"cadastrado `<id>` · `<tipo>` · `<status>`" e volta ao passo que incluiu. A triagem da fatia ou do bug é da
`sa-triar.triar`; a sustentação já está na fila da `sa-atender.atender`.

## Pare se

- Sem título ou sem o pedido, em qualquer tipo → "dê um título ao item" ou "descreva o pedido", e nada grava.
- A gravação na branch base parou → mostre o que gravaria e volte a quem incluiu sem o id.
