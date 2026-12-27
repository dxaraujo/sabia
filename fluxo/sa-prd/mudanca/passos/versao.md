---
{"resumo": "Tira a aprovação do PRD da ficha do épico e acrescenta em mudancas a versão nova com data, o que mudou e a origem."}
---
## Entrada

O PRD aprovado, a ficha do épico e o pedido de mudança, com a origem.

## Faça

1. **Aprovação.** O `prd` sai da ficha do épico.
2. **Mudanças.** Em `mudancas`, uma nova, com `versao` = a maior + 1, `data`, `o_que_mudou` e `origem` ∈
   `pedido` · `ata-nn` · `protótipo v<N>` · `ft-nnn`.
3. **Gravar.** Pelo commit direto na branch base (passo `gravar`, commit `ep-nn PRD v<N> em mudança`), e volte aqui.

## Saída

O PRD sem aprovação e com a versão nova → passo `editar`.
