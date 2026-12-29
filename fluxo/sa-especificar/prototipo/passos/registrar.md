---
{"resumo": "Os arquivos soltos na pasta do protótipo (na fatia e no bug, prototipos/ da pasta da fatia; no épico, prototipos/<id>-<slug>/ do planejamento) viram a versão vN (a maior + 1), conferidos como fictícios, e o Em aberto da ficha do item ganha a espera do cliente."}
---
## Entrada

A pasta do protótipo (a regra do fluxo) e a ficha do item.

## Faça

1. **Versão nova.** Os arquivos soltos (fora de uma pasta `v<N>/`) são a versão nova, com `v<N>` = a maior + 1 (a
   primeira é `v1`). Link no lugar do arquivo → peça a exportação da versão.
2. **Dado fictício.** O que o passo `gerar` escreveu já é fictício: não pergunte. O feito fora: mostre o que ele traz (telas,
   campos com valor de exemplo) e pergunte se todo dado é fictício.
3. **Registrar.** Mova os arquivos, o HTML e as capturas juntos, para `<pasta do protótipo>/v<N>/`. No
   `em_aberto` da ficha do item, a pergunta `ajuste da v<N-1>: … · aguardando a v<N>`, se há, vira
   `aprovação do cliente da v<N>`, para `cliente`, com `bloqueia` = os ids das EL (ou `investir`, no épico a moldar); sem ela, nasce. Grave
   os arquivos e a ficha já aqui, pelo commit direto na branch base (passo `gravar`, commit `<id> protótipo v<N>`), e
   volte aqui: a resposta do cliente costuma vir em outra sessão.
4. **Sem arquivo novo.** Uma versão com `aprovação do cliente da v<N>` no Em aberto → passo `aprovacao`. Nenhuma →
   diga "ponha os arquivos da versão em `<pasta do protótipo>/`", com o caminho resolvido, e devolva.

**Tarefa de prototipação.** No mesmo commit, a linha `<id> · prototipação` do ciclo, se o passo `gerar` não a abriu: a mesma regra dele.

## Saída

Versão registrada, ou uma já aguardando o cliente → passo `aprovacao`. Nada a registrar → passo `devolver`.

## Pare se

- Dado real no protótipo → não registre, peça outra versão com dado fictício e pare.
