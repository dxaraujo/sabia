---
{"resumo": "Quem tem especificador vê a diferença de cada arquivo contra o commit de referência e aprova todos numa pergunta só; o comando grava quem aprovou, a versão e a marca do texto."}
---
## Entrada

Os requisitos editados ou sincronizados e o `equipe.json`.

## Faça

1. **Papel.** Só quem tem `especificador` no `equipe.json` aprova, ou quem tem `produto`, dono da especificação.
2. **Conferir.** Antes de mostrar, confira cada arquivo pelo Checklist do template do tipo (o do Sabiá, ou o do toolkit
   que desvia o tipo); achado de forma, corrija; de negócio, Em aberto. HF, UC e REG passam também pela Validação
   formal do template: rode de novo, item por item, e mostre o resultado junto do diff; falha aberta aparece na
   pergunta de aprovação, nunca escondida. No `altera`, o Checklist vale
   para o arquivo inteiro: o que ainda está fora do modelo volta ao passo `editar`, para a adequação. Só o artefato com
   a decisão de manter o formato do ELM nas Decisões da ficha é conferido pelo trecho novo. O texto que fica
   não pode contradizer o trecho novo: contradição é achado de negócio.
3. **Mostrar** todos de uma vez, numerados. Para cada arquivo, `git diff <commit de referência> -- <arquivo>` (o novo, inteiro). No fim, uma pergunta só:
   "aprova? (ok para todos | <n>: ajuste <o quê> | <n>: não)". Arquivo com commit de adequação (`ft-nnn requisitos: formata <ids>`, na IA autopilot
   o do primeiro subagente) → dois diffs: o
   da adequação (`git diff <commit de referência> <commit da adequação> -- <arquivo>`), dito como só forma e com o que
   foi ao Em aberto, e o da mudança (`git diff <commit da adequação> -- <arquivo>`).
4. **Sim.** `npx sabia requisitos aprovar <requisito>… --item <id>`, só com os que tiveram o sim; `--so-texto` quando o comportamento não
   muda (a versão vai de 1.0 a 1.1, e não a 2.0). Quando todos os da sessão responderam, o commit é o do passo `gravar`
   (`ft-nnn requisitos: aprova <ids>`). Fatia já `concluida` (a volta da mescla) → no mesmo commit, `npx sabia requisitos levar <id>`.
5. **Ajuste.** O pedido volta ao passo `editar`.

## Pare se

- Sem a booleana `especificador` nem `produto` → liste os especificadores do `equipe.json` e pare; os arquivos ficam editados, sem
  aprovação.
