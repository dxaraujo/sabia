---
{"resumo": "Roadmap opcional: cria e revê as releases (objetivos, datas, itens), conclui a release (quem tem produto) e converte o formato antigo."}
---
## Entrada

Equipe e acordos gravados, ou sem mudança (passo `inicio`).

## Faça

Pergunte "usa roadmap?". Não → siga. Sim → leia `<planejamento>/roadmap.md` da branch base e `npx sabia roadmap --json`
(as releases com o avanço, o estado, o prazo, a previsão pela vazão, os itens sem release e os avisos) e mostre um
resumo: uma linha por release (`<release> · <Início> → <Fim> · <x> de <y> itens · previsão <data ou faixa> ·
atrasada | em risco`) e os itens sem release. Pergunte o que muda. É o único caminho que edita o roadmap: o painel
só mostra.

- **Criar ou rever**, pelo template `sa-planejamento/roadmap.md`: o nome da release, os Objetivos (vários num campo,
  separados por ` · `), o Início e o Fim (obrigatórios, `AAAA-MM-DD`) e os itens, de qualquer tipo, na ordem de valor
  e risco (a maior incerteza mais cedo). Proponha os itens sem release. Um item fica numa release só: se a pessoa
  põe numa segunda, diga em qual ele está e pergunte se muda. Mudar uma data é editar o campo: sem histórico no
  arquivo (o commit guarda o que era).
- **Concluir**: quando todos os itens da release terminaram (o aviso do `sabia roadmap`), ou a pedido, pergunte a
  quem tem `produto` "a <release> está concluída?". Só com o "sim" dela, `Concluída em` = hoje (ou a data que ela der).
  Sem quem tem `produto` na sessão, mostre os nomes com a booleana e não grave a conclusão.
- **Formato antigo** (a tabela `Release | Objetivo | Épicos | Previsão`, que o `sabia roadmap` avisa): converta para
  uma seção por release, pedindo o Início e o Fim de cada uma (a Previsão antiga é só a sugestão do Fim); os épicos
  viram os itens; o que não é id (`a moldar (sa-refinar.moldar)`) sai.

Mostre o arquivo e, com o "ok", grave pelo passo `commit-na-branch-base`, commit `planejamento: roadmap` (com a
conclusão, `planejamento: roadmap <release> concluída`).

## Saída

Roadmap com o "ok" → passo `commit-na-branch-base`. Sem roadmap ou sem o "ok" → passo `seguir`.

## Pare se

Sem condição própria.
