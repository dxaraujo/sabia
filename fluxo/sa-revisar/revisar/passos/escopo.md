---
{"resumo": "Escolhe os critérios de revisão (L ou C) no template, lê os critérios inteiros e depois a entrada deles: a pasta da spec pelo formato, a ficha, o diff e o MR, o sabia.md (Projeto e Comandos) e as Regras aprendidas da equipe e do repositório."}
---
## Entrada

O pedido de quem chamou: os critérios de revisão, o item `ft-nnn` e a parte do plano (L) ou o diff (C).

## Faça

1. Leia inteiros os critérios de revisão do pedido, no template `sa-revisar/criterios-revisao.md`, com os itens de critério de revisão do toolkit que o
   seu prompt traz. As Regras aprendidas entram como itens dos critérios de revisão: as da equipe do item, da
   branch base (`git show origin/<branch_base>:<planejamento>/regras-aprendidas.md`; sem o arquivo, não há), e as do
   repositório, no `.sabia/sabia.md`. No achado, diga de qual das duas é a regra. As de outra equipe não valem.
2. Leia a entrada dos critérios de revisão. A pasta da spec sai do `formato_spec` do `agentes.json`: `.kiro/specs/<id>-<slug>/`
   (Kiro) ou `openspec/changes/<id>-<slug>/` (OpenSpec).

| Critérios de revisão | Entrada |
|---|---|
| L | Kiro: `requirements.md` (no bug, `bugfix.md`), `design.md` e `tasks.md`. OpenSpec: `proposal.md`, o delta `specs/<cap>/spec.md`, `tasks.md` e, no completo, `design.md`. Nos dois: a ficha `<planejamento>/fatias/ft-nnn-<slug>/ft-nnn-<slug>.json` (Regras, Cenários CT-nnn, Não muda, artefatos afetados, Decisões), o `prd.md` e a ficha do épico na fatia com pai e os requisitos da fatia (`npx sabia requisitos situacao <id>`); no completo, o `research.md`, na mesma pasta da ficha |
| C | `git diff origin/<branch_base>...HEAD` (com a pasta de trabalho recebida, `cd <pasta> && git diff origin/<branch_base>...HEAD`; no apoio ao `sa-revisar.mr`, `git diff origin/<branch_base>...origin/<branch>`), a mesma pasta da spec e a ficha. No apoio ao `sa-revisar.mr`, a branch não está na pasta: leia a spec, a ficha e os arquivos por `git show origin/<branch>:<caminho>`. Com o MR aberto, os campos O quê · Porquê · Evidência · Risco · Foco · Artefatos afetados. Na trivial, só o diff, a ficha e o MR |

   Com mais de um repositório no pedido, um diff por repositório (`cd <pasta dele> && git diff origin/<base dele>...<branch>`). Cite o arquivo com o
   nome do repositório na frente e confira se o contrato entre eles bate dos dois lados.
3. Sempre: o `.sabia/sabia.md` (Projeto e Comandos). O texto dos requisitos tocados está nos arquivos deles:
   não leia o ELM.

## Saída

Os critérios de revisão e a entrada deles, lidos → passo `ci`.

## Pare se

- Sem a pasta da spec na trilha rápida ou completo (critérios de revisão L) → devolva "nada a revisar: o plano é da
  `sa-plano.plano`" e pare.
