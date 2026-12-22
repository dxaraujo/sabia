---
{"resumo": "Cadastro comum: o único jeito de registrar item; grava o tipo, a linha e o corpo mínimo na branch base e volta a quem incluiu."}
---
## Entrada

Incluída por toda skill que registra item; não é chamada de skill: roda dentro do passo que a inclui e volta a ele.
Recebe de quem inclui: tipo, título, corpo mínimo, relator e, se houver, origem, pai, `ib`, as tags e o pedido de urgência
(com o porquê). Quem inclui pode gravar na mesma gravação os campos que já decidiu (status `aceita`, tamanho,
prioridade, pai) e as próprias linhas.

## Faça

1. **Tipo.** `épico`, `fatia`, `bug` ou `sustentação`. Na sustentação vem também a categoria (`AT` · `IM` · `BD` ·
   `IN` · `OP` · `EX`, da seção Sustentação do `sabia.md`), que define a série. Sem tipo, pergunte à pessoa com a
   recomendação: trabalho sem mudança no repositório é sustentação; defeito é bug; o resto que cabe em G é fatia;
   maior que G é épico.
2. **Duplicado.** Busca leve no `backlog.md` da branch base (título parecido ou `ib` igual, inclusive canceladas). Achou
   um aberto → mostre e pergunte "é o mesmo?"; com o "sim", não crie e devolva o id existente. Achou um terminal →
   crie o novo com `origem <id>` na `obs`.
3. **Id.** Lido depois do pull do commit direto na branch base: próximo id = maior id da série no `backlog.md` + 1,
   contando as canceladas. Séries: épico → `ep-nn`; fatia e bug → `ft-nnn`; sustentação → `<categoria>-nnn`. Com a
   chave `equipes`, o id leva a sigla da equipe (`cor-ft-031`) e conta só a série da sigla; com `ids_com_sigla: false`,
   também os antigos sem sigla (`ft-031` → `pab-ft-032`). A sigla vem do `npx sabia equipe`. O id
   nunca muda: troca de série é linha nova com `veio de <id>`, e a antiga fica `cancelada` com `virou <novo id>`.
   Push recusado: o id se recalcula.
4. **Linha.** No fim da tabela (a ordem é a prioridade; quem tem `produto` reordena pela `sa-refinar.ajustar`):
   status `nova` (épico: `a-moldar`); tamanho e responsável vazios; prioridade vazia, salvo o urgente (abaixo); `pai` =
   `ep-nn` aberto ou vazio (só fatia e bug); `release` = a do épico pai, ou vazia (quem tem `produto` a muda depois); `depende de` vazia, ou os ids que a pessoa disser; relator = `usuario` do `equipe.json` ou `externo: <área ou nome>`;
   `ib` = só o número, quando veio do EWM; `tags` = as que a pessoa deu, conferidas antes com `npx sabia tags --parecidas
   <tag…>` (a nova parecida com uma já gravada: mostre as parecidas e pergunte se usa uma delas ou cria a nova; nunca
   troque sozinho), separadas por `, `; `obs` `origem <id>` quando nasceu do trabalho em outro item e sempre `cadastro por <usuario> em <hoje>`, com
   o `usuario` do `equipe.json` de quem está na sessão (o relator é quem pediu; este é quem cadastrou); `entrou_em` =
   hoje e `concluida_em` vazia.
   **Urgente** (fatia, bug ou sustentação; épico nunca), sempre com o porquê: quem cadastra e tem `produto` grava a
   prioridade `crítica` e `urgente: <porquê>` na `obs`; quem não tem deixa a prioridade vazia e grava
   `pedido como urgente por <usuario>: <porquê>` na `obs`, e a triagem decide com quem tem `produto`
   (`sa-triar.triar`, na classificação).
5. **Corpo.** Fatia: ficha curta `<planejamento>/fatias/<id>-<slug>.md` (`cor-ft-031-exportar-extrato.md`, título `# cor-ft-031 · …`) com a seção Entrada (pedido · quem
   pediu · requisito, se souber). Bug: a mesma ficha, com Entrada (passos · atual · esperado · reproduzido: sim | não
   | detalhe insuficiente). Sustentação: registro `<planejamento>/sustentacao/<ID>-<slug>.md`, pelo template
   `sa-atender/registro.md`, com o cabeçalho Categoria · Origem · Pedido por · Prazo · Responsável e a seção Pedido.
   Épico: só a linha. `slug` = título em kebab-case, sem acento, até 5 palavras. Dado de cliente nunca vai ao git:
   fica em `.sabia/local/sustentacao/<ID>/`.
6. **Gravar.** Pelo commit direto na branch base (`backlog: cadastro <id>`), ou junto com as linhas de quem incluiu, num
   commit só. Sem a pessoa (a sessão na IA autopilot, ou um subagente), não grave: siga a regra Sem a pessoa do commit direto na branch base.

## Saída

"cadastrado `<id>` · `<tipo>` · `<status>`" e volta ao passo que incluiu. A triagem da fatia ou do bug `nova` é pela
`sa-triar.triar`; a sustentação nova já está na fila da `sa-atender.atender`.

## Pare se

- A gravação na branch base parou (fora da branch base sem o "sim", árvore suja, pull ou push recusado duas vezes) → mostre o que
  gravaria e volte a quem incluiu sem o id.
