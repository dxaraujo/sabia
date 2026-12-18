---
{"resumo": "Só com ELM: o que os arquivos mostram que ficou sem fazer no ELM, com a frase pronta para pedir."}
---
## Entrada

A chave `elm` do `agentes.json`, o `backlog.md`, o `sprint-<nn>.md` aberto, as pastas de spec e os MRs abertos. Sem ELM,
pule.

## Faça

Monte a seção `ELM a fazer`, só pela leitura dos arquivos (nenhuma chamada ao ELM), cada linha com a frase pronta:

- item `em-andamento` sem tarefa na coluna Tarefas da linha dele → "deseja incluir <id> no ELM na Sprint <nn>?";
- item aceito ou fatia aprovada sem `ib` → "deseja criar o IB do <id> no ELM?";
- item `concluida` ou `cancelada` com tarefa na linha e sem `concluida_em` na linha da sprint → "deseja finalizar a
  <tarefa> <n> do <id>?";
- arquivo de `elm/` em `draft` de fatia com MR aberto → "`elm/` da <id> em rascunho: o merge espera a aprovação";
- arquivo de `elm/` que existe na branch da fatia e não na branch base → "`elm/` da <id> fora da branch base";
- bundle com mais de 7 dias → "deseja atualizar o bundle do ELM?";
- linha `ELM a fazer: <a oferta>` no Em aberto do `status.md` (a IA autopilot não oferece: anota) → a oferta, para o
  responsável.

Ofereça uma vez: "deseja conferir as tarefas da Sprint <nn> com o EWM?" (`sa-elm.conferir`), que é quem lê o ELM (tarefa
fora da iteração, horas não lançadas). Nada aqui trava: as duas linhas de `elm/` são o aviso da trava
`elm-aprovado-no-merge`, que só age no merge.

## Saída

A seção `ELM a fazer` → passo `trava-de-artefato`.

## Pare se

Sem condição própria.
