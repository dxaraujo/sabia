# Arquitetura

Para quem vai mexer no Sabiá. O uso está no [README](README.md); como contribuir, no [CONTRIBUTING](CONTRIBUTING.md); por que é assim, em [docs/adr](docs/adr/).

## O que é o Sabiá

Duas coisas no mesmo repositório:

- **O framework**, em Markdown e JSON: o que o agente de código lê e segue. Fica em `fluxo/`, `template/`, `skills/` e `schemas/`.
- **O CLI**, em `cli/`, sem compilação (Node, `.mjs`): instala o framework no projeto, faz as contas, grava no git e serve os painéis.

O estado do projeto de quem usa não fica no Sabiá: são arquivos no git desse projeto, em `.sabia/`. Não há banco nem servidor central.

```mermaid
flowchart LR
  F["fluxo/ · template/ · skills/ · schemas/"] -->|"sabia instalar<br>(cli/instalacao)"| P["projeto: .agents/skills/"]
  P --> A["agente (Kiro ou opencode)"]
  A -->|"sabia entrada, gravar, loop…"| C["cli/"]
  B["navegador: sabia painel"] --> C
  C -->|"lê e grava, com commit"| S["projeto: .sabia/"]
```

## O framework

| Pasta | O que tem |
|---|---|
| `fluxo/<skill>/<fluxo>/` | um fluxo: `<fluxo>.md`, com o cabeçalho JSON (os passos e as saídas), e um arquivo por passo em `passos/` |
| `fluxo/*.md` | os passos comuns, que os fluxos incluem com `"de"`: `entrada`, `cadastro`, `commit-na-branch-base` |
| `skills/<skill>/` | a base de cada skill: as regras que valem em todos os fluxos dela, e as referências |
| `template/` | o modelo de cada documento que os fluxos escrevem |
| `schemas/` | o formato dos JSON em `.sabia/`. É contrato: o sabia-app lê os mesmos arquivos |

O projeto não recebe esses arquivos como estão. `cli/instalacao/compilar.mjs` junta a base, os fluxos, os templates, o que o projeto trocou
(override) e os toolkits, e escreve skills prontas em `.agents/skills/`.

## O CLI

`cli/sabia.mjs` só tem a tabela dos comandos e o `main`. O resto fica em pastas por assunto, da que não conhece ninguém à que conhece todas.
**Uma pasta só importa dela mesma e das que vêm antes nesta lista:**

| Pasta | O assunto |
|---|---|
| `projeto` | ler e escrever os arquivos do planejamento: backlog, ciclo, equipes, ids, datas, tags, fichas |
| `calculo` | as contas: métricas, cronograma, precedências, roadmap, burn-up, fluxo acumulado |
| `migracao` | o projeto que nasce de um sistema antigo, pela extração do Reversa |
| `instalacao` | compilar as skills e os agentes, os toolkits e o override |
| `requisitos` | os requisitos do projeto e o que cada item muda neles |
| `situacao` | como está agora: `sabia status`, `sabia entrada` e o loop de um item |
| `conferencia` | as regras do planejamento conferidas, com o que trava e o que só avisa |
| `acoes` | o que se grava sem agente: cada decisão do painel, o `sabia gravar`, o `sabia projeto` e a planilha |
| `painel` | os servidores das páginas e as páginas |
| `atualizacao` | os conversores de formato antigo. Só os comandos os usam |
| `comandos` | o que cada comando diz e pergunta no terminal |

`exemplos` gera os projetos de exemplo e fica fora da ordem. `cli/atualizacao/trava.test.mjs` prova a ordem, a falta de ciclos e que todo `export` tem quem o
importe.

## Uma ação do painel, do clique ao commit

1. O navegador (`painel/navegador/`) manda `POST /acao` com o tipo e os campos.
2. `painel/servidor.mjs` confere se o pedido veio da própria página, nesta máquina.
3. `acoes/executar.mjs` traz a branch base em dia e acha a ação em `acoes/catalogo.mjs`.
4. A ação confere a regra (`conferir`) e muda um `Preparo` em memória (`mudar`). Nada foi ao disco ainda; a recusa para aqui.
5. Os arquivos são gravados, e `acoes/publicar.mjs` faz o commit e o push. Se o commit falha, a alteração fica nos arquivos e a página avisa.

As mesmas regras valem para o agente: o que ele grava por `sabia gravar` segue os textos de `fluxo/`, e o `sabia planejamento conferir` acusa o que saiu delas.

## Os painéis

São páginas de `node:http`, sem framework de tela. O servidor monta o HTML com os dados; o código do navegador são módulos em `painel/navegador/`, servidos em
`/_codigo/`, sem empacotador. O navegador só usa os próprios módulos e cinco puros de `projeto/` (`backlog`, `datas`, `ids`, `tabela` e `tags`), para a regra
ser a mesma dos dois lados. Texto de arquivo entra na página sempre por `esc()`.

## Onde mexer

| Quero | Comece em |
|---|---|
| um comando novo | o comentário no alto de `cli/sabia.mjs` |
| uma ação nova no painel | o comentário no alto de `cli/acoes/catalogo.mjs` |
| mudar o que o agente faz | `fluxo/<skill>/<fluxo>/passos/` |
| mudar um arquivo de `.sabia/` | `schemas/`, `cli/projeto/ficha.mjs`, o template e um conversor em `cli/atualizacao/` |
| uma regra do planejamento | `cli/conferencia/conferencia.mjs` e `skills/sa-triar/references/backlog.md` |
| atender outra ferramenta de IA | `cli/instalacao/alvos.mjs`, `cli/comandos/ferramentas.mjs` e `cli/comandos/mcps.mjs` |
