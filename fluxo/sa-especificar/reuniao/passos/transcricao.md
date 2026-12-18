---
{"resumo": "Converte o .vtt, o .md ou o .txt em falas '[mm:ss] papel: fala' pelo transcricao.py, com o papel de cada falante dito pela pessoa."}
---
## Entrada

A transcrição `.sabia/local/reunioes/<id>-<AAAA-MM-DD>.<vtt|md|txt>` sem ATA (nenhuma ATA em
`<planejamento>/atas/` nem rascunho ao lado com o mesmo nome de origem).

## Faça

0. **Pedido sem id** ("tenho a transcrição da reunião de ontem") → pergunte de que item é (o principal, se forem
   vários), a data da reunião e onde está o arquivo, e mova-o (não copie: nenhuma cópia fica fora de
   `.sabia/local/`) para `.sabia/local/reunioes/<id>-<AAAA-MM-DD>.<vtt|md|txt>`. O id passa pela regra da
   `entrada` (existe, não terminal); o cadastro só se a pessoa disser que o item ainda não existe.
1. **Converter.** Da raiz do projeto:
   `uv run --no-project python <caminho desta skill>/scripts/transcricao.py .sabia/local/reunioes/<arquivo>`.
   Grava `<arquivo>.transcricao.md` ao lado (`[mm:ss] Nome (papel): fala`) e lista no stderr os falantes sem papel e
   as falas sem falante (`?`: não as atribua a ninguém).
2. **Papéis.** Pergunte o papel de cada falante (P.O., cliente — `<área>`, analista…); nunca deduza. Rode de novo com
   `--papel "Nome=papel"` por falante.

## Saída

O `.transcricao.md` com o papel de cada falante → passo `escrever`.

## Pare se

- Código 1 do `transcricao.py` (nenhuma fala reconhecida) → mostre o formato aceito (o cabeçalho do script) e pare.
- Código 2 do `transcricao.py` (arquivo, codificação ou `--papel` inválido) → mostre a mensagem e pare; `--papel` errado, corrija e rode
  de novo.
