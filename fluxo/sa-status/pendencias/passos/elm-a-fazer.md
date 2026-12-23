---
{"resumo": "Só com ELM: o que os arquivos mostram que ficou sem fazer no ELM, com a frase pronta para pedir."}
---
## Entrada

A chave `elm` do `agentes.json`, o `backlog.md`, o `sprint-<nn>.md` aberto, as pastas de spec e os MRs abertos. Sem ELM,
pule.

## Faça

Monte a seção `ELM a fazer`, só pela leitura dos arquivos (nenhuma chamada ao ELM), cada linha com a frase pronta. As de item e
tarefa, com os itens de trabalho no ELM; as de requisito, com os requisitos nele:

- item `em-andamento` sem tarefa na coluna Tarefas da linha dele → "deseja incluir <id> no ELM na Sprint <nn>?";
- item aceito ou fatia aprovada sem `ib` → "deseja criar o IB do <id> no ELM?";
- item `concluida` ou `cancelada` com tarefa na linha e sem `concluida_em` na linha da sprint → "deseja finalizar a
  <tarefa> <n> do <id>?";
- requisito sem aprovação de fatia com MR aberto (`npx sabia requisitos situacao`) → "<requisito> da <id> sem aprovação: o merge
  espera";
- requisito com `falta subir ao ELM` → "deseja publicar <requisito> no DOORS?";
- pasta local do ELM com mais de 7 dias → "deseja atualizar a pasta local do ELM?";
- linha `ELM a fazer: <a oferta>` no Em aberto do `status.md` (a IA autopilot não oferece: anota) → a oferta, para o
  responsável.

Ofereça uma vez: "deseja conferir as tarefas da Sprint <nn> com o EWM?" (`sa-elm.conferir`), que é quem lê o ELM (tarefa
fora da iteração, horas não lançadas). Nada aqui trava: a linha do requisito sem aprovação é o aviso da trava
`elm-aprovado-no-merge`, que só age no merge.

## Saída

A seção `ELM a fazer` → o próximo passo da lista.
