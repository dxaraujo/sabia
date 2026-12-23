---
{"resumo": "Prévia de tudo e um sim: altera, inclui e o roteiro manual do exclui; cada um que sobe é anotado e sai do projeto."}
---
## Entrada

O lote conferido.

## Faça

Mostre a prévia de tudo (`altera | inclui | exclui · <requisito> · <título>`, e a ATA aprovada do item, se há) e peça um "sim"; a pessoa
pode tirar linhas. Na ordem de publicação do
catálogo de tipos (cada um nasce com os números que cita), um por vez:

- **Texto:** o que `npx sabia requisitos corpo <requisito>` imprime, sem mudar nada: já vem sem o cabeçalho e com os links.
- `altera` → `elm_publicar_req` com o número, o texto e o `modificado_em` lido. `conflito` → avise e pule.
- `inclui` → `elm_publicar_req` sem número: cria o requisito no DOORS, com o `title` do arquivo.
- **Anotar**, logo depois de cada um: `npx sabia requisitos publicado <requisito> --elm <número> --visto <modificado_em novo>`. Ele
  tira o arquivo do projeto e guarda o resto no `codigo.json`; o que outra fatia já pegou fica até ela terminar. O id daqui não muda,
  e o próximo que o cita já sai com o link.
- `exclui` → o MCP não apaga: mostre o roteiro `🗑️ mover para a lixeira no DOORS Next: <número> · <título>` e
  pergunte se foi feito.
- ET as-built → `elm_publicar_req` com o texto das seções do `design.md`; os links da linha **Atende:** viram `(<número>)`.

## Saída

Os números novos e o que foi feito, pulado ou deixado → passo `ligar`.

## Pare se

- Sem o "sim" → nada publicado; a linha Publicação fica como está (vindo do archive, ele grava `pendente` na volta); devolva.
