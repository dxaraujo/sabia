---
{"resumo": "Confere os índices cadastrados; sem nenhum, cadastra o que a pessoa disser."}
---
## Entrada

O pedido do passo `inicio`.

## Faça

1. `npx sabia toolkits indice`: lista os índices. O público, com as receitas do ECC, vem no Sabiá; o da casa, com os
   toolkits dela, a pessoa cadastra, e a lista junta os dois.
2. Só o público, a pessoa pediu um toolkit que não está nele, ou o pedido é "cadastrar o índice" → cartão T1: pergunte
   o endereço do índice da casa (url git ou pasta). Com a resposta, `npx sabia toolkits indice <url>`; o CLI abre o
   índice antes de gravar e diz quantos toolkits achou. Sem resposta, siga com o público.

## Saída

Com ao menos um índice → passo `listar`. "Cadastrar o índice" sozinho → fim, dizendo quantos toolkits o índice tem.

## Pare se

- O índice não abre (rede, VPN, credencial git): mostre a causa do CLI, sem tentar outro caminho.
