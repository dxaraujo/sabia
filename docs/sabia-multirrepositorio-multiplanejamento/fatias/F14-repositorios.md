# F14 — Repositórios

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | concluída |
| **Marco** | M3 — Multirrepositório · publicação na **3.0.0** |
| **Branch** | `sabia3/f14-repositorios` (a partir de `sabia3/integracao`) |
| **Depende de** | [F01](F01-equipe-sigla-id.md) |
| **Tamanho** | M |
| **Decisões da demanda** | R1, R2 |

**Na demanda (seção 10):** **Repositórios:** chave `repositorios`, seção Repositórios no `sabia.md`, `sabia repos clonar · atualizar`, caminho por máquina em `.sabia/local/`

## Escopo

- Chave `repositorios`; `principal`; validação; `.sabia/local/repositorios.json` (caminho por máquina);
  `sabia repos clonar · atualizar · listar`; seção Repositórios no `sabia.md` (gerada); `npx sabia equipe` passa a
  mostrar a base da equipe em cada repositório.
- Exatamente um repositório `principal`.

## Mudanças em relação ao plano

- **D1 — Sem a chave, um repositório só:** `repositorios` só entra com mais de um. `branches_base` que cita repositório fora da lista,
  ou o principal, é recusado.
- **D2 — O `remoto` não aceita usuário nem senha na url:** o `agentes.json` vai para o git. A credencial é a do git da máquina.
- **D3 — `sabia repos clonar` deixa cada um na base da equipe ativa.** A branch que não existe no remoto, ou a equipe que não dá para
  saber, vira aviso, e o clone fica na branch padrão. O que falha não para os outros; o comando termina com erro.
- **D4 — `sabia repos atualizar` nunca junta nem descarta trabalho:** só avança (`--ff-only`) o que está parado numa branch base, sem
  alteração e sem commit próprio. No resto, só busca, e diz por quê. O principal fica de fora: os fluxos já cuidam dele.
- **D5 — A pasta de outro repositório é recusada:** o `origin` é comparado com o `remoto`, e ssh e https do mesmo projeto são iguais.
- **D6 — O CLI não mexe no `.gitignore`:** avisa a linha que falta. Quem a põe é a `sa-setup`.
- **D7 — A seção Repositórios nasce pela `sa-setup`,** que pergunta os repositórios no passo `git`. Os comandos que regravam o
  `sabia.md` atualizam a tabela, e o gerador avisa se a seção falta ou sobra. O `sabia equipe` mostra a pasta de cada um nesta máquina.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
| 18/12 | (este MR) | `cli/repositorios.mjs`, `sabia repos listar · clonar · atualizar`, a seção Repositórios e os passos da `sa-setup`. Testes com git de verdade, um principal e dois remotos. 260 testes passam. |
