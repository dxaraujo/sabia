---
{"resumo": "Confere os índices cadastrados; sem nenhum, cadastra o que a pessoa disser."}
---
## Entrada

O pedido do passo `inicio`.

## Faça

1. `npx sabia toolkits indice`: lista os índices cadastrados em `~/.sabia/indices.json`. O Sabiá não traz nenhum: cada
   casa tem o seu (o interno, com os toolkits dela; o público, com as receitas do ECC), e a pessoa pode ter vários.
2. Nenhum, ou o pedido é "cadastrar o índice" → cartão T1: pergunte o endereço (url git ou pasta). Com a resposta,
   `npx sabia toolkits indice <url>`; o CLI abre o índice antes de gravar e diz quantos toolkits achou.

## Saída

Com ao menos um índice → passo `listar`. "Cadastrar o índice" sozinho → fim, dizendo quantos toolkits o índice tem.

## Pare se

- O índice não abre (rede, VPN, credencial git): mostre a causa do CLI, sem tentar outro caminho.
