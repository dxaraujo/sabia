---
{"resumo": "Os arquivos soltos na pasta do protótipo (na fatia e no bug, prototipos/ da pasta da spec; no épico, prototipos/<id>-<slug>/ do planejamento) viram a versão vN (a maior + 1), conferidos como fictícios, e o Em aberto do documento ganha a espera do cliente."}
---
## Entrada

A pasta do protótipo (a regra do fluxo) e o documento do item.

## Faça

1. **Versão nova.** Os arquivos soltos (fora de uma pasta `v<N>/`) são a versão nova, com `v<N>` = a maior + 1 (a
   primeira é `v1`). Link no lugar do arquivo → peça a exportação da versão.
2. **Dado fictício.** Mostre o que o protótipo traz (telas, campos com valor de exemplo) e pergunte se todo dado é
   fictício.
3. **Registrar.** Com o "sim": mova os arquivos, o HTML e as capturas juntos, para `<pasta do protótipo>/v<N>/`. No Em
   aberto do documento, a linha `ajuste da v<N-1>: … · aguardando a v<N>`, se há, vira
   `aprovação do cliente da v<N> | cliente | <ids das EL> (ou investir, no pitch; ou nada)`; sem ela, a linha nasce. Grave
   os arquivos e o documento já aqui, pelo commit direto na branch base (passo `gravar`, commit `<id> protótipo v<N>`), e
   volte aqui: a resposta do cliente costuma vir em outra sessão.
4. **Sem arquivo novo.** Uma versão com `aprovação do cliente da v<N>` no Em aberto → passo `aprovacao`. Nenhuma →
   diga "ponha os arquivos da versão em `<pasta do protótipo>/`", com o caminho resolvido, e devolva.

**Tarefa de especificação.** No mesmo commit, abra a tarefa pela regra do template `sa-planejamento/sprint.md`: na linha
`<id> · especificação` da sprint aberta, `iniciada_em` = hoje, só se está vazia. A linha nasce se falta, com o
Responsável = o usuário da sessão, se está no `equipe.json` (senão `—`); sem sprint aberta, siga.

## Saída

Versão registrada, ou uma já aguardando o cliente → passo `aprovacao`. Nada a registrar → passo `devolver`.

## Pare se

- Dado real no protótipo → não registre, peça outra versão com dado fictício e pare.
