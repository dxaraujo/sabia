# Produto em vários repositórios

Um repositório é o **principal**: guarda o `.sabia/`, o planejamento e as specs, e é onde o agente abre. Pode ser o do backend, por exemplo, ou um
só de produto, sem código. Os outros entram na chave `repositorios` do `.sabia/config/agentes.json`:

```json
"repositorios": [
  {"nome": "backend", "caminho": ".", "remoto": "git@gitlab.exemplo:time/backend.git", "principal": true},
  {"nome": "frontend", "caminho": "repos/frontend", "remoto": "git@gitlab.exemplo:time/frontend.git"}
]
```

## Configurar

Na setup, o passo do projeto pergunta se há outros repositórios. No projeto já configurado, peça "atualizar a configuração do Sabiá". Ela grava a
chave, põe as pastas no `.gitignore`, escreve a tabela Repositórios do `.sabia/sabia.md` e lê a stack, os comandos e os toolkits de cada um.

Quem chega ao projeto clona o principal e roda `npx sabia repos clonar`. Quem já tem um deles noutra pasta diz onde em
`.sabia/local/repositorios.json` (`{"frontend": "~/codigo/frontend"}`), que fica fora do git. O `npx sabia repos` mostra a situação de cada um, e o
`npx sabia repos atualizar` busca do remoto sem juntar nem descartar trabalho.

A branch base da equipe é a mesma em todos, salvo a que estiver em `branches_base` da equipe. Na seção Comandos do `sabia.md`, cada repositório (ou
módulo dele) é uma coluna, com o caminho no comando: `npm --prefix repos/frontend test`.

## Um item em mais de um repositório

| Momento | O que acontece |
|---|---|
| iniciar | quem assume confirma os repositórios que o item toca; a mesma branch nasce em cada um e no principal, que leva a spec |
| planejar | cada tarefa é de um repositório só; o plano pode acrescentar ou tirar um |
| codificar | os testes e a suíte são os da coluna de cada repositório, contra a branch base dele; o código vai num commit no repositório dele, e a spec e o `status.md`, no principal |
| IA autopilot | uma worktree por repositório, em `.sabia/local/wt/<id>/<repositório>`, inclusive a do principal, que é a pasta de trabalho; um loop só por item, `.sabia/local/loop-<id>.json` na raiz do principal, com a pasta e a branch do principal, e um registro por passo do fluxo, não um por repositório |
| MR | um por repositório, cada um com o link dos outros e da spec |
| encerrar | a pessoa escolhe a ordem e diz o "sim" a cada merge; o recomendado é deixar o principal por último |
| fim | o item só fica `concluida`, e a spec só é arquivada, com todos os MRs mesclados; até lá, o painel mostra quantos entraram e qual falta |

A trilha `trivial` serve só para o item de um repositório. O `mcp-gitlabpr` precisa ser o 2.3.0 ou mais novo, que abre e lê o MR de outro projeto.
