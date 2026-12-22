---
{"resumo": "Grava a ficha pelo template, confere a DoR e muda a linha para elegível quando ela fecha; senão o item fica aceita."}
---
## Entrada

O que os passos anteriores levantaram: regras, cenários, Não muda, artefatos afetados, Especificação, Em aberto e Decisões.

## Faça

1. **Ficha** `<planejamento>/fatias/ft-nnn-<slug>.md`, pelo template `sa-refinar/ficha.md`: título, a linha
   Aprovado, o cabeçalho (Tipo · Pai · Especificação) e as seções Entrada · Objetivo · Regras · Cenários · Não
   muda · Artefatos afetados · Em aberto · Decisões · DoR. Seção vazia fica só com o título.
   No item migrado, a seção No sistema novo continua onde está, logo depois da Entrada.
2. **DoR** (avisa, não trava): marque cada item do checklist do template. Requisito que Regras, Decisões ou Não muda
   dizem mudar não convive com `nenhum requisito`: deixe o item sem marcar e mostre a divergência. A conferência dos artefatos afetados só se marca com a Decisão do passo
   `artefatos`.
3. **Aprovação**: mostre a ficha e peça o "sim" da pessoa da sessão → `**Aprovado:** <usuario> · AAAA-MM-DD`. Qualquer
   pessoa do `equipe.json` aprova a ficha, com ou sem booleana; fora do `equipe.json`, peça a inclusão na equipe
   (`sa-planejamento.inicial`) e não grave. O Aprovado é sempre de quem está na sessão e disse o sim. Mudança em Objetivo, Regras, Cenários, Não muda ou Decisões, ou artefato afetado novo, volta a linha
   para `**Aprovado:** —` até a nova aprovação. DoR, linha Especificação, versão de referência e Em aberto resolvido sem
   mudar regra não tiram o Aprovado.
4. **Linha**: DoR completa → status `elegivel`. Senão, fica `aceita`; a `elegivel` que perde um item da DoR volta a
   `aceita`. O tamanho se atualiza se mudou. Na `obs`, `refinamento por <usuario> em <hoje>`, com o `usuario` do
   `equipe.json` de quem conduziu (troca a anotação anterior: fica o último refinamento).
5. **Tarefa de especificação**, pela regra do template `sa-planejamento/sprint.md`: na linha `<id> · especificação` da
   sprint aberta, `iniciada_em` = hoje, só se está vazia (a linha nasce se falta); ao gravar `elegivel`,
   `concluida_em` = hoje. Sem sprint aberta, siga.
6. Ficha, linha do backlog e linha da sprint vão num commit: `backlog: refinamento ft-nnn`.

## Saída

A ficha e a linha prontas para gravar → passo `commit-na-branch-base`.

DoR incompleta só deixa o item `aceita`.
