---
{"resumo": "Migração pela extração do Reversa: mostra o inventário por unit e o que a migração dele decidiu, fecha as decisões por tema, a política para quando os dois sistemas discordam e o dono de cada lacuna 🔴."}
---
## Entrada

A pasta da extração do Reversa: a da linha Documentação do legado do `sabia.md`, ou a que a pessoa disser (pode estar em
outro repositório). Só leitura: nada se grava nela. O que cada marca vale está no
[reversa.md](~/.sabia/framework/skills/sabia/references/reversa.md).

## Faça

1. Rode `npx sabia reversa inventario <pasta>` e mostre a tabela das units, os avisos e a parte **Não lido**: o arquivo que
   tem regra e ficou de fora se lê à mão. Regra do catálogo que nenhuma unit cita: pergunte se entra no projeto. Com a
   `migration/`, só entra a regra que ela decide migrar; o catálogo da raiz só completa a que ela cita, e a descartada vai ao Não vai.
2. Rode `npx sabia reversa migracao <pasta>`: o escopo, os módulos e os dados do antigo para o novo, as telas, os riscos e a
   virada. O que falta traz o nome do agente do Reversa: diga à pessoa e ofereça esperar por ele. Dado antigo sem par é pergunta.
   Com a `migration/`, ele mostra também os Épicos por contexto, as Fatias da troca e os Processos sem extração: a unit em dois
   contextos (ou em nenhum) é aviso, e você pergunta à pessoa em qual fica.
3. **Outra migração já feita?** Com o mapa dela, rode `npx sabia reversa anterior <…/mapa-migracao.md> <pasta>`. O que ela não
   levou vira pergunta, nunca resposta; o que ela já construiu vai ao passo `confronto` como candidato.
4. **Decisões por tema**, antes de ir regra a regra: mostre os assuntos inteiros da extração (uma exigência que deixou
   de valer, um processo que acabou, um canal ou relatório que ninguém usa, rotinas de infraestrutura do legado) e pergunte
   quais o sistema novo não terá ou fará por outra regra.
5. **As decisões do Reversa** (a coluna de cada regra no inventário): `descarte proposto` só vale com o sim da pessoa;
   `decisão pendente` se pergunta aqui, com as opções e a recomendação que ele traz.
6. Leia cada unit inteira com `--unit <nome>` (e `--unit "sem unit"`), uma por vez, sem pular.
7. **Quando discordam**: o legado diz uma coisa, a norma ou o sistema novo diz outra. Pergunte a política geral a quem tem
   `produto`: vale o legado, vale o novo, ou o legado com exceções (quais)? Sem ela o projeto não é gravado.
8. **O que não vai**: por unit, com o motivo. A regra trocada por outra também vai aqui, com a decisão que a trocou. A que só
   repete outra (o inventário avisa) fica na mesma fatia dela.
9. **Lacunas 🔴 e perguntas abertas**: junte as que são a mesma dúvida e pergunte o dono de cada uma, numa rodada só. A
   que a pessoa responde agora entra como resposta; nenhuma vira regra sozinha.
10. **Regras 🟡**: são pista. Confira no código do legado antes de pôr num item; sem o código à mão, viram pergunta.
11. **A resposta vira requisito** (só com a `migration/`): a 🔴 respondida e a 🟡 confirmada não esperam a fatia; a montagem
    só cria a REG das 🟢. Na hora da resposta (a dada aqui, logo depois do `--gravar` do passo `cronograma`), crie a REG com `npx sabia requisitos novo REG "<título>" --funcionalidade <unit> --fonte
    "<unit>/requirements.md § <id>" --fonte "<a resposta, com quem e quando, ou o arquivo:linha do legado>"` (sem `--item`: nasce
    no oficial, a aprovar) e cite-a na ficha da fatia que leva a regra, com `altera`, no mesmo commit.

## Saída

O que entra, o que não vai, a política e as perguntas com dono → passo `molde`; com a `migration/`, não há molde (o épico é o
contexto, `npx sabia reversa migracao`) → passo `confronto`.
