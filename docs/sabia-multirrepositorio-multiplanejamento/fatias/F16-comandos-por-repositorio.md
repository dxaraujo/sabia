# F16 — Comandos por repositório e base por repositório

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | concluída |
| **Marco** | M3 — Multirrepositório · publicação na **3.0.0** |
| **Branch** | `sabia3/f16-comandos-por-repositorio` (a partir de `sabia3/integracao`) |
| **Depende de** | [F14](F14-repositorios.md) |
| **Tamanho** | M |
| **Decisões da demanda** | R6 |

**Na demanda (seção 10):** **Comandos e backpressure por repositório;** branch base da equipe por repositório (`branches_base`)

## Escopo

- `## Comandos` e `## Verificação de aceite` com uma coluna por repositório (ou módulo dele), com o caminho do
  repositório no comando; `branches_base` por repositório; `sa-setup` detecta stack e toolkit por repositório.

## Mudanças em relação ao plano

- **D1 — A coluna é `<repositório>` ou `<repositório>/<módulo>`, e o comando continua a rodar da raiz do principal.** Noutra pasta (a da
  máquina ou a worktree do autopilot), quem roda troca o caminho.
- **D2 — O gerador confere as colunas:** avisa a que não diz o repositório, o repositório sem coluna (o principal pode ser só de produto) e o
  comando sem o caminho dele.
- **D3 — Baseline e suíte completa rodam só os repositórios que o item toca.** A lista do item é da F17.
- **D4 — A pergunta dos repositórios foi do passo `git` para o `projeto`** da `sa-setup`, e o clone vem junto: a stack, os comandos e o toolkit
  dependem de ler cada um. No `git` ficou a branch base em cada um.
- **D5 — A detecção de toolkit é por repositório** (`detectado_em` no `sabia toolkits listar --json`), e o `sabia rota` casa o arquivo visto da
  raiz do repositório dele, que é como o glob do toolkit é escrito. O `branches_base` já veio na F14.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
| 18/12 | (este MR) | Comandos e Verificação de aceite por repositório, a conferência no gerador, a detecção de toolkit e a `rota` por repositório, e os passos da `sa-setup`, da `sa-desenvolver` e da `sa-pesquisar`. 263 testes passam. |
