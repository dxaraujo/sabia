---
{"resumo": "Migração pela extração do Reversa: mostra o inventário por unit, separa o que o sistema novo já faz e o que não vai, dá dono a cada lacuna 🔴 e só segue com toda regra 🟢 à vista."}
---
## Entrada

A pasta da extração do Reversa: a da linha Documentação do legado do `sabia.md`, ou a que a pessoa disser (pode estar em
outro repositório). Só leitura: nada se grava nela. O que cada marca vale está no
[reversa.md](~/.sabia/framework/skills/sabia/references/reversa.md).

## Faça

1. Rode `npx sabia reversa inventario <pasta>` e mostre a tabela das units e os avisos. Regra do catálogo que nenhuma unit
   cita é parte do sistema sem especificação: pergunte se entra no projeto.
2. **Decisões por tema**, antes de ir regra a regra: mostre os assuntos inteiros da extração (uma exigência que deixou
   de valer, um processo que acabou, um canal ou relatório que ninguém usa, rotinas de infraestrutura do legado) e pergunte
   quais o sistema novo não terá ou fará por outra regra. Uma decisão dessas resolve dezenas de regras de uma vez.
3. Leia cada unit inteira com `--unit <nome>` (e `--unit "sem unit"`), uma por vez, sem pular.
4. **O que o sistema novo já faz**: pergunte se ele já existe e atende outros casos. Se sim, as regras já prontas não são
   trabalho:
   - Com o confronto (`confronto*.md` ou `cruzamento*.md` na raiz da extração, ou `--confronto <arquivo>`), o inventário diz
     a situação de cada regra. Marca própria vale pelo que a legenda do arquivo diz; sem legenda, o inventário avisa:
     pergunte o que ela vale. Procure também nas outras branches do repositório da extração, e diga a data dele.
   - Sem o confronto, monte um em `.sabia/local/confronto.md` com a pessoa, unit por unit: a tabela
     `Regra | Estado | Onde`, com Estado ∈ `já existe` · `tem parte` · `faz diferente` · `não achada` · `a conferir` ·
     `sem par`. Procure no código, nas tabelas do banco e na configuração: regra em tabela é carga, não código.
   - `já existe` só sai do projeto com o "sim" da pessoa e o lugar no código. `tem parte` e `faz diferente` são item, com o
     tamanho só do que falta. `não achada` não prova que não existe. `sem par`: pergunte se vai ao "não vai".
5. **O que não vai**: pergunte por unit o que o sistema novo não terá, com o motivo. A regra trocada por outra também vai
   aqui, com a decisão que a trocou (`o prazo passa a ser único, decisão de 12/10`). A que só repete outra (o inventário avisa)
   fica na mesma fatia dela. O descarte que a migração do Reversa
   propôs é só proposta: quem confirma é a pessoa.
6. **Lacunas 🔴 e perguntas abertas**: junte as que são a mesma dúvida e pergunte o dono de cada uma, numa rodada só. A
   que a pessoa responde agora entra como resposta; nenhuma vira regra sozinha.
7. **Regras 🟡**: são pista. Confira no código do legado antes de pôr num item; sem o código à mão, viram pergunta.
8. **Divergências**: o sistema novo repete o comportamento de hoje ou corrige? O padrão é repetir. O que muda é decisão de
   quem tem `produto`.

## Saída

O que entra, o que já existe, o que não vai e as perguntas com dono → passo `itens`.
