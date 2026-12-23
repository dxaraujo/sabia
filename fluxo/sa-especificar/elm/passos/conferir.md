---
{"resumo": "Com ELM, antes de aprovar e em toda retomada, compara a versão atual do DOORS com a que a cópia viu; mudou, o especificador escolhe mesclar ou seguir."}
---
## Entrada

As cópias de altera e exclui com número do ELM. Na fatia `concluida` com `Publicação: pendente`, só o requisito que a
publicação pulou.

## Faça

Sem ELM → siga.

1. **Comparar.** Peça à `sa-elm.baixar` a versão atual de cada um, sem gravar, e compare o `modificado_em` com a versão de
   referência da ficha (ou o `visto_em` do arquivo).
2. **Mudou.** Mostre o que mudou no DOORS e pergunte "mesclar ou seguir?".
   - **Mesclar:** junte as duas mudanças na cópia, em `status: draft`, com a nova versão de referência na ficha e no `visto_em`
     do arquivo (passo `gravar`, commit `ft-nnn requisitos: mescla <ids>`). Na fatia `concluida`, a cópia sai antes de `docs/` pelo
     `npx sabia requisitos abrir`.
   - **Seguir:** nada muda; a `sa-elm.publicar` vai avisar e pular esse requisito.
3. **Igual.** Siga. O original provisório conferido sai do Em aberto da ficha.

## Saída

Tudo conferido → passo `aprovar`. Na fatia `concluida`, mesclada e já aprovada → passo `devolver`, que oferece a
`sa-elm.publicar`.

## Pare se

- A `sa-elm.baixar` não respondeu → não pare: o passo `aprovar` pergunta "não consegui ler o DOORS: você vai aprovar
  `<requisito>` sem saber se ele mudou lá desde <versão de referência>. Aprovar assim mesmo ou esperar?", e a aprovação dada assim
  leva `--sem-conferir`. O original provisório não vai à aprovação sem a conferência: diga e pare nesse arquivo.
