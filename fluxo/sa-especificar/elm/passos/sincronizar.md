---
{"resumo": "Só no manual, na volta do 'alterei': traz do DOORS o texto atual de cada requisito para a cópia da fatia e anota que os dois estão iguais."}
---
## Entrada

O "alterei ft-nnn" (nesta ou em outra sessão), a ficha com Especificação `manual` e as cópias com commit de referência.

## Faça

1. **Trazer.** Para cada artefato afetado, peça à `sa-elm.baixar` (modo artefato) o texto atual e o `modificado_em` e troque o
   corpo e o título da cópia pelos lidos.
2. **Por ação.** Altera: atualize a versão de referência na linha dos artefatos afetados. Inclui: pergunte o número que o
   especificador criou no DOORS e traga o texto; o id daqui não muda. Exclui: pergunte se foi para a lixeira do DOORS.
3. **Anotar.** `npx sabia requisitos publicado <requisito> --item <id> --elm <número> --visto <modificado_em>`: com os dois iguais, a
   `sa-elm.publicar` não reenvia.
4. **Gravar.** Pelo commit direto na branch base (passo `gravar`, commit `ft-nnn requisitos: sincroniza <ids>`), e volte aqui.

## Saída

Sincronizado → passo `aprovar`. O passo `conferir` não roda: o texto já é o do DOORS.

## Pare se

- A ficha não está em Especificação `manual` → "o 'alterei' é só da especificação manual" e pare.
- Inclui sem o número do DOORS → a pendência vai ao Em aberto da ficha; siga com os outros.
