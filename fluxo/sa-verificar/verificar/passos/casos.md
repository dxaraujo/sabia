---
{"resumo": "Na rápida e no completo, reescreve o CT.csv da pasta da spec com uma linha por cenário ✅, pelo template requisitos/template-ct.md; na trivial e quando quem chama é a revisão humana, não há CT.csv."}
---
## Entrada

Os resultados por cenário (passo `executar`) e a trilha da fatia.

## Faça

1. Na trivial não há `CT.csv`: a evidência fica no MR. Quando quem chama é a `sa-verificar.revisao-humana`, o `CT.csv` não é
   reescrito, porque o arquivo é do autor. Nos dois casos, pule este passo.
2. Na rápida e no completo, reescreva o `CT.csv` da pasta da spec (`<pasta da spec>/CT.csv`; com a pasta de
   trabalho recebida, dentro dela) com uma linha por cenário ✅, no template `requisitos/template-ct.md`. Tipo `CT` com skill de toolkit no seu
   prompt (sem agente: a seção Tipos com skill de toolkit do `.sabia/sabia.md`) → as linhas saem pela skill, com o
   fluxo e o template do tipo; o arquivo, a codificação e as colunas continuam as do template do Sabiá. Os cenários ❌, ⚠️ e 🔁 não entram.
3. Responsável = o `usuario` de quem disparou a verificação (quando quem chamou é um subagente, quem desenvolve o item). O `<FT-nnn> CT-nn` do
   Resumo é a mesma marca do teste automatizado.

## Saída

O `CT.csv` reescrito (ou nada, na trivial e na revisão humana) → passo `resultado`. O commit é de quem chamou.

## Pare se

—
