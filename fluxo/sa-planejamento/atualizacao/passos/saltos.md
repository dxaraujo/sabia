---
{"resumo": "Divide a atualização em saltos que terminam com o sistema funcionando, cada um com o retrato do antes, o ensaio, a mudança e a conferência; o próximo só começa com o anterior conferido."}
---
## Entrada

O diagnóstico e as decisões.

## Faça

1. Proponha os **saltos**, na ordem que a skill do toolkit recomenda. Cada um termina com o sistema no ar e testado, e pode parar ali.
   Uma troca grande por salto: a linguagem, o framework e o servidor não mudam juntos sem motivo.
2. Cada salto é um **épico**, com estas fatias (na mudança pequena, as do meio se juntam):
   - **Retratar o antes**, só no primeiro: os cenários que dizem que o sistema continua fazendo o mesmo, com a resposta de hoje
     guardada em `<planejamento>/provas/antes/` por um teste ou script da própria fatia (chamadas, arquivos de saída, tempo). É esta fatia que preenche o `mapa-migracao.md`, um cenário por linha, cada um
     com a fatia de conferência que o prova. Trecho crítico sem teste ganha o teste antes de qualquer mudança.
   - **Converter a biblioteca** que a decisão mandou converter, antes da fatia que muda a versão: sem ela, o código novo não compila.
   - **Aplicar e ajustar**, na mesma fatia, porque só com a receita o sistema costuma não compilar nem subir: o comando `ensaiar`, o ok da
     pessoa ao que ele mostra, e só então o `aplicar`, num commit só dele, sem mudança feita à mão junto; depois, em commits próprios, o
     que a receita não faz e as decisões. As checagens valem no fim da fatia. Passou de G → divida pelos ajustes, com as partes na mesma
     branch de integração, nunca separando a receita do que a faz compilar.
   - **Conferir**: os mesmos cenários na versão nova. Diferença que ninguém aceitou é bug e segura o salto.
3. O primeiro item de um salto depende da conferência do anterior. O último item da atualização é a virada: vai na linha
   `**Virada:**` do rascunho do projeto, e ele não fecha com cenário sem prova.
4. Nada de melhoria no caminho: o que a versão nova permite fazer melhor vira item, para depois.
5. Escreva a seção Saltos do `atualizacao.md` e peça o ok de quem tem `produto`.

Mensagem do commit: `planejamento: atualização para <versão>`.

## Saída

Com o ok → passo `commit-na-branch-base`, com o `atualizacao.md`. Sem ele → o fluxo termina, e o arquivo fica sem commit.
