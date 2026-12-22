---
{"resumo": "Levanta a versão de hoje, a de destino e tudo o que ela obriga a mudar, e separa em automático, automático com ajuste, decisão e impasse, com o lugar de cada um."}
---
## Entrada

O que a pessoa quer atualizar e para qual versão. Com mais de um repositório, em quais.

## Faça

1. A linha "Na atualização de versão" do seu prompt diz a skill e os comandos do toolkit da stack: carregue a skill. Sem ela, diga
   que não há receita e siga: o levantamento é pela documentação oficial da versão nova, e a mudança será à mão.
2. Levante no código, nos arquivos de build e na esteira: a versão de hoje da linguagem, do framework, do servidor, das ferramentas
   de build e das bibliotecas, e quem as fixa (o pai do projeto, a imagem do container, o CI).
3. Com o comando `ensaiar`, rode-o para ver o que mudaria: ele não altera o código. Precisa baixar algo ou de acesso que a máquina
   não tem → mostre e pergunte.
4. Escreva `<planejamento>/atualizacao.md` pelo template `sa-planejamento/atualizacao.md`, seção Diagnóstico, uma linha por
   achado, com o lugar e a situação: `automático` · `automático com ajuste` · `decisão` (há mais de um caminho) · `impasse` (hoje
   não há versão que sirva). Nada do que você não viu entra como fato.

## Saída

O diagnóstico mostrado à pessoa → passo `decisoes`. Já está tudo na versão pedida → o fluxo termina.
