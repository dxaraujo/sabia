---
{"resumo": "No item migrado, grava as provas por regra. Na rápida e no completo, reescreve o CT.csv da pasta da fatia com uma linha por cenário ✅, pelo template requisitos/template-ct.md; na trivial e quando quem chama é a revisão humana, não há CT.csv."}
---
## Entrada

Os resultados por cenário (passo `executar`) e a trilha da fatia.

## Faça

1. Na trivial não há `CT.csv`: a evidência fica no MR. Quando quem chama é a `sa-verificar.revisao-humana`, o `CT.csv` não é
   reescrito, porque o arquivo é do autor. Nos dois casos, pule os itens 2 e 3.
2. Na rápida e no completo, reescreva o `CT.csv` da pasta da fatia (`<planejamento>/fatias/<id>-<slug>/CT.csv`; com a pasta de
   trabalho recebida, dentro dela) com uma linha por cenário ✅, no template `requisitos/template-ct.md`. Tipo `CT` com skill de toolkit no seu
   prompt (sem agente: a seção Tipos com skill de toolkit do `.sabia/sabia.md`) → as linhas saem pela skill, com o
   fluxo e o template do tipo; o arquivo, a codificação e as colunas continuam as do template do Sabiá. Os cenários ❌, ⚠️ e 🔁 não entram.
3. A coluna `responsavel` = o `usuario` do `.sabia/local/perfil.json`, a pessoa da sessão principal que lançou a verificação. A coluna
   `ct` é a tag `@CT-nnn` do cenário no `.feature`, a mesma marca do teste automatizado.

4. **Item migrado** (o id está no `cobertura.md`, ou a ficha cita cenários `CEN-nn` da atualização de versão), em qualquer trilha: escreva `<planejamento>/provas/<id>.md` pelo template
   `sa-verificar/provas.md`, uma linha para as regras que cada cenário provou, com o lugar no sistema novo. A prova cita o `CT-nnn`, que precisa estar no `.feature`,
   no `CT.csv` ou na pasta da spec: o cenário tirado do pedido (na trivial, por exemplo) vai ao 🔎 com o próximo `CT-nnn` e os passos, e quem chamou o grava no `.feature` da fatia, na branch base (`commit-na-branch-base`), antes do MR; sem ele, a prova não conta. ✅ é `igual`, ou
   `diferença aceita` se a pessoa já aceitou; ❌ vai com o que deu. Regra da ficha sem nenhum cenário: diga no bloco 🔎, em Fora
   dos cenários. As regras do Já existe, conferidas no item da virada, vão em `<planejamento>/provas/ja-existe.md`, no mesmo formato, com os cenários desse item. Os arquivos vão
   no commit do `CT.csv`, na branch do item. Na revisão humana, não.

## Saída

O `CT.csv` reescrito e, no item migrado, as provas (ou nada, na trivial sem migração e na revisão humana) → passo `resultado`. O commit é de quem chamou.
