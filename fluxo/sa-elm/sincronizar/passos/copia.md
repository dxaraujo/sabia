---
{"resumo": "Atualiza a cópia baixada do DOORS, para comparar com o que está lá agora."}
---
## Entrada

O alvo do pedido.

## Faça

- Um requisito só → `elm_ler_req(<número>)`, e grave o que veio num arquivo de `.sabia/local/`; ele entra com `--arquivo` nos comandos
  dos próximos passos.
- Uma funcionalidade ou tudo, sem pasta local → o mesmo, um por um, só dos que têm número no ELM.
- Uma funcionalidade ou tudo, com pasta local → a `sa-elm.baixar`, no modo bundle, sem perguntar: o pedido já é este, e ela só lê do ELM.

## Pare se

- ELM fora do ar → diga a idade da cópia que há e pergunte se a comparação vale com ela; nesse caso, só mostre, sem acertar nada.
