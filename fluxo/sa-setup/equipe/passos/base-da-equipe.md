---
{"resumo": "Com o sim, cria no remoto a branch base da equipe nova a partir do commit e oferece montar o planejamento dela."}
---
## Entrada

O commit publicado na branch base, ou local, sem o "sim" do push.

## Faça

1. Sem o push → diga que a branch base da equipe nova sai desse commit e espere a publicação.
2. Confira a branch base da equipe nova no remoto (`git ls-remote --heads origin <branch>`):
   - não existe → pergunte "crio a `<branch>` no remoto a partir deste commit?"; com o "sim", `git push origin
     <hash do commit>:refs/heads/<branch>`;
   - já existe → o commit precisa chegar a ela, e às bases das outras equipes; quem leva é a pessoa, pela integração.
3. Diga que quem é da equipe nova a acrescenta ao próprio perfil dizendo "trabalhar na equipe `<sigla>`"
   (`sa-status.perfil`), que também a deixa como a ativa.
4. Com os itens de trabalho no ELM, avise numa linha: "para incluir a `<sigla>` no ELM, diga *incluir a equipe no ELM*
   (`sa-elm.setup`); até lá, os itens dela ficam sem ELM".
5. Ofereça montar a equipe e os acordos dela (`sa-planejamento.inicial`, no agente `sa-especificador`, com a branch base
   nova), onde ela escolhe o modo (`kanban` ou `scrum`) e o escopo.

## Saída

Sim → passa a `sa-planejamento.inicial`. Não → fim.

## Pare se

- Nunca use `--force` nem grave numa branch base que já existe.
