---
{"resumo": "Junta o que subir: os requisitos da fatia em docs/requisitos/ que ainda não estão iguais ao DOORS e a ET as-built do design.md."}
---
## Entrada

A fatia (`<id>-<slug>`).

## Faça

1. `npx sabia requisitos situacao <id>`: sobem os que estão em `docs/requisitos/` com `falta subir ao ELM`; o `mudou nos dois lados` vai à `sa-elm.sincronizar`. O que ainda está no
   planejamento (outro item no mesmo requisito, sem aprovação, ou o fim do item que não rodou o `requisitos mover`) fica de
   fora, listado como pendente com o motivo que o comando diz.
2. Onde a seção ELM do `sabia.md` diz `ET as-built: sim`, a ET sai das seções Components and Interfaces · Data
   Models · Decisões técnicas do `design.md` da spec (OpenSpec: Decisions).
3. A ação (`inclui` · `altera` · `exclui`) vem dos artefatos afetados da ficha; a versão de referência, da ficha ou do `visto_em` do
   arquivo.

## Pare se

- Nada a subir e sem ET → devolva, sem gravar a linha Publicação (linha ausente = nada a publicar).
