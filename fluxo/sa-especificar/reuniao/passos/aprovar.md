---
{"resumo": "Quem conduziu a reunião aprova a ATA; com o sim, ela ganha o número e vai para .sabia/planejamento/atas/."}
---
## Entrada

O rascunho da ATA em `.sabia/local/reunioes/`.

## Faça

Confira que cada D-nn do rascunho ainda é o próximo livre no documento do item; tomado por outra decisão, renumere.
Mostre a ATA inteira e pergunte a quem conduziu a reunião. Quem aprova é uma pessoa do `equipe.json` (a da sessão,
ou quem conduziu, se está na equipe); o cliente e os outros participantes não aprovam a ATA: as decisões deles entram
pelo sim de quem conduziu. Quem conduziu não está na equipe → aprova quem tem `produto` na sessão.

```
ATA — <AAAA-MM-DD> <assunto> · <id>
Participantes: <n> · Decisões: D-<nn>…D-<nn> · Em aberto: <n>
Aprovar? (sim | ajuste: <o quê>)
```

- **Sim.** `status: stable` e `verified: {by: human:<usuario>, at: <AAAA-MM-DD>}` no frontmatter, `<nn>` = a maior ATA da sigla em `.sabia/planejamento/atas/`
  + 1 (com `ids_com_sigla: false`, contando também as antigas sem sigla; provisório: o passo `gravar` o confere depois do pull e renumera se outro commit o usou), o `<sigla>-ata-nn` nas Fontes, e o arquivo vai para `.sabia/planejamento/atas/<sigla>-ata-<nn>-<AAAA-MM-DD>-<assunto>.md`
  (sem a chave `equipes`, sem a sigla: `ata-<nn>-…`)
  (`<assunto>` em kebab-case, sem acento, até 5 palavras).
- **Ajuste** → passo `escrever`, com o pedido.

## Saída

ATA aprovada em `.sabia/planejamento/atas/` → passo `decisoes`. Ajuste → passo `escrever`. Sem o "sim" → passo
`devolver`, com o rascunho em `.sabia/local/reunioes/`.

## Pare se

Nenhum caso próprio deste passo: sem o "sim", o rascunho fica e a próxima entrada volta aqui.
