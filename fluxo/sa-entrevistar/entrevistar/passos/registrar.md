---
{"resumo": "Só por acréscimo na ficha do item: uma decisão numerada por decisão ou suposição e o Em aberto com para quem e o que bloqueia."}
---
## Entrada

As respostas das rodadas, os fatos com fonte e as suposições.

## Faça

1. **Decisões.** Uma por decisão em `decisoes`, com o próximo `numero` da ficha, `decisao`, `por_que`,
   `quem` (`<nome> (<papel>)` ou `suposição`), `quando` (`AAAA-MM-DD`) e `fonte` ∈ conversa · `ata-nn` · e-mail ·
   `protótipo v<N>` (fato encontrado: o `arquivo:linha` ou o id do requisito).
2. **Em aberto.** Uma por pergunta em `em_aberto`, com `pergunta`, `para_quem` e `bloqueia` ∈ `<sigla>-<id>` · `CT-nnn` e `esta fatia`
   (na fatia e no bug) · `investir` (no épico a moldar); a que não bloqueia nada não leva o campo.
3. **Respondido.** O em aberto respondido sai do Em aberto e entra em Decisões.
4. **Gravar.** Chamada por outra skill → ela grava junto com o documento dela. Chamada direta → o commit é o do passo
   `gravar` (`<id> decisões`).

## Saída

A ficha com as decisões e o Em aberto → passo `linguagem`.
