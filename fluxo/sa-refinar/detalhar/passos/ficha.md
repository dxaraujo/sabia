---
{"resumo": "Grava a ficha pelo template, do tamanho do item, e pede a aprovação; aprovada, o item fica elegível."}
---
## Entrada

O que os passos anteriores levantaram: regras, cenários, Não muda, artefatos afetados, Especificação, Em aberto e Decisões.

## Faça

1. **Ficha** `<planejamento>/fatias/ft-nnn-<slug>/ft-nnn-<slug>.json`, pelo template `sa-refinar/ficha.md`: só os campos do
   tamanho do item (P e bug: Pedido · Cenários · Não muda; M e G: mais Regras e Decisões). Artefatos afetados e Em aberto, só
   quando existem. Campo vazio não aparece. Os `comentarios` que já estão lá ficam como estão.
   No item migrado sem a `migration/`, a ficha só cita os ids (regras, `PER-nn`, `CASA-nn`, `DES-nn`): o texto deles fica nos arquivos da migração.
   Com a `migration/` (a ficha tem `tipo_fatia`), a ficha já vem do `npx sabia projeto` com as regras inteiras (a `fonte` no
   `<unit>/requirements.md § <id>`), o tipo, a verificação e o não implementar: mantenha-os; `reforçada` pede dupla revisão e homologação obrigatória.
   Depois de gravar, `npx sabia planejamento conferir` diz o que está fora do formato.
2. **Aprovação, uma só**: mostre a ficha, os requisitos ainda sem aprovação e o protótipo da maior `v<N>` (o caminho para abrir) e, junto, o que ainda está em aberto, o requisito sem aprovação e a divergência que
   você achou (como requisito que uma regra diz mudar e não está nos artefatos afetados). São avisos: quem aprova decide. O mesmo "sim"
   aprova os três, cada um pelo papel dele: a ficha, qualquer pessoa da equipe; os requisitos (`npx sabia requisitos aprovar`) e o protótipo
   (`sa-especificar.prototipo.aprovacao`, "Aprovado pela equipe"), quem tem `especificador` ou `produto`. Sem o papel, eles ficam como aviso e a
   ficha segue. Peça o "sim" da pessoa da sessão → `aprovado_por` e `aprovado_em` (AAAA-MM-DD). Qualquer
   pessoa do `equipe.json` aprova a ficha, com ou sem booleana; fora do `equipe.json`, peça a inclusão na equipe
   (`sa-planejamento.inicial`) e não grave. O Aprovado é sempre de quem está na sessão e disse o sim. Mudança em Pedido, Regras, Cenários, Não muda ou Decisões, ou artefato afetado novo, tira os
   dois campos até a nova aprovação. A `especificacao`, a versão de referência e Em aberto resolvido sem
   mudar regra não tiram o Aprovado.
3. **Linha**: ficha aprovada → status `elegivel`. Sem a aprovação, fica `aceita`; a `elegivel` que perde o Aprovado volta
   a `aceita`. O tamanho se atualiza se mudou. Na `obs`, `refinamento por <usuario> em <hoje>`, com o `usuario` do
   `equipe.json` de quem conduziu (troca a anotação anterior: fica o último refinamento).
4. **Tarefa de especificação**, pela regra do template `sa-planejamento/sprint.md`: na linha `<id> · especificação` da
   sprint aberta, `iniciada_em` = hoje, só se o passo `regras` não a gravou; ao gravar `elegivel`,
   `concluida_em` = hoje. Sem sprint aberta, siga.
5. Ficha, linha do backlog e linha da sprint vão num commit: `backlog: refinamento ft-nnn`.

## Saída

A ficha e a linha prontas para gravar → passo `commit-na-branch-base`.
