---
{"resumo": "Migração pela extração do Reversa: mostra o inventário por unit, separa o que não vai, dá dono a cada lacuna 🔴 e só segue com toda regra 🟢 à vista."}
---
## Entrada

A pasta da extração do Reversa: a da linha Documentação do legado do `sabia.md`, ou a que a pessoa disser (pode estar em
outro repositório). Só leitura: nada se grava nela. O que cada marca vale está no
[reversa.md](~/.sabia/framework/skills/sabia/references/reversa.md).

## Faça

1. Rode `npx sabia reversa inventario <pasta>` e mostre a tabela das units e os avisos. Regra do catálogo que nenhuma unit
   cita é parte do sistema sem especificação: pergunte se entra no projeto.
2. Leia cada unit inteira com `--unit <nome>` (e `--unit "sem unit"`), uma por vez, sem pular.
3. **O que não vai**: pergunte por unit o que o sistema novo não terá, com o motivo. O descarte que a migração do Reversa
   propôs é só proposta: quem confirma é a pessoa.
4. **Lacunas 🔴 e perguntas abertas**: junte as que são a mesma dúvida e pergunte o dono de cada uma, numa rodada só. A
   que a pessoa responde agora entra como resposta; nenhuma vira regra sozinha.
5. **Regras 🟡**: são pista. Confira no código do legado antes de pôr num item; sem o código à mão, viram pergunta.
6. **Divergências**: o sistema novo repete o comportamento de hoje ou corrige? O padrão é repetir. O que muda é decisão de
   quem tem `produto`.

## Saída

O que entra, o que não vai e as perguntas com dono → passo `itens`.
