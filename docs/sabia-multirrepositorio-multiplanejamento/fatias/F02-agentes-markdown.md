# F02 — Agentes em Markdown + capacidade

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | concluída |
| **Marco** | M1 — Base · publicação na **3.0.0** |
| **Branch** | `sabia3/f02-agentes-markdown` (a partir de `sabia3/integracao`) |
| **Depende de** | — |
| **Tamanho** | G → 2a, 2b, 2c |
| **Decisões da demanda** | A1–A4, Q15, Q17 |

**Na demanda (seção 10):** **Agentes em Markdown + capacidade:** sai o motor de regras do gerador; a `sa-setup` confere a proteção no GitLab; autopilot só com sandbox (o sandbox saiu: ver D1)

## Escopo

**Objetivo.** Os agentes viram prompt + skills + uma capacidade (`leitura` · `escrita`); a proteção forte passa a ser
conferida no GitLab (demanda 6.8, Apêndice C).

**2a — Gerador (M).**
- `skills/sa-setup/assets/agents/perfis.json`: sai `modelos`, `harness`, `segredos`, `autopilot`, `liberacoes`; fica
  por agente `mode`, `capacidade`, `skills`, `subagentes`.
- `cli/agentes.mjs`: sai o motor de regras (`permissoes`, `valoresDo`, os marcadores de regra, `EFEITOS`,
  `CATEGORIAS`, `LACUNAS`); fica o tradutor: Kiro (`tools` só de leitura ou com escrita) e opencode (`mode`,
  `permission.edit: deny` para `leitura`).
- `cli/agentes.test.mjs`: reescrito para o tradutor.
- O agente gerado não leva branch, caminho de projeto nem URL; nenhum `{{` sobra.
- `elm.regras` ou `agentes.<n>.permissao` no `agentes.json` → aviso de chave descontinuada (não erro), para a
  migração passar.

**2b — Travas em texto (P).**
- `fluxo/travas.json` e os prompts em `skills/sa-setup/assets/agents/*.md`: o que era regra vira frase (não editar o
  harness, não ler segredo, `curl` só nas URLs de teste, push só da própria branch no autopilot).

**2c — Setup confere o GitLab (M).**
- `fluxo/sa-setup/configurar/passos/gitlab.md` e `git.md`: conferir pela API do GitLab que a branch base (e a de
  integração, quando houver) está protegida, sem force push e com merge só por MR com aprovação; sem isso, aviso e
  `autopilot: desligado` gravado no `agentes.json`.
- `fluxo/sa-desenvolver/iniciar/passos/autopilot.md`: só oferece o autopilot com a proteção da base conferida pela
  setup (`"autopilot": true`); sem exigência de sandbox (D1).
- Guia curto por harness (Kiro e opencode) em `skills/sa-setup/references/`: o que liberar para perguntar menos.

**Riscos.** Mais pedidos de permissão no dia a dia → o guia diz o que liberar. GitLab sem permissão de administrador
para conferir a proteção → a setup pergunta à pessoa e registra a resposta.

## Mudanças em relação ao plano

- **D1 — Autopilot sem exigência de sandbox (muda a decisão A3).** Decidido com a pessoa em 17/12: o autopilot
  depende só da proteção da branch base conferida pela setup. Saem do 2c a condição "sandbox do harness ligado" no
  `iniciar` e no teste do autopilot oferecido; o guia por harness fica só com o que liberar para perguntar menos.
- **D2 — Chave do autopilot.** No `agentes.json` a chave é `"autopilot": true | false`; ausente vale desligado. No
  lugar do `autopilot: desligado` do 2c, a setup grava `"autopilot": false`.
- **D3 — Conferência da proteção pelo `mcp-gitlabpr`.** A proteção da branch base (sem force push, merge só por MR
  com aprovação) é lida por uma tool nova no `mcp-gitlabpr`, chamada pelo passo `gitlab.md`.
- **D4 — O `sa-verificador` grava só o `CT.csv`.** Continua `leitura`. No opencode, `edit` fica `deny` com `allow`
  só para `**/CT.csv`; no Kiro ganha a tool de escrita (lá não há limite por caminho) e o limite fica em texto no
  prompt.
- **D5 — Shell nos agentes de leitura.** Pesquisador, revisor e verificador continuam com shell (Kiro: `shell`;
  opencode: `bash` no padrão do harness). O "só git em leitura" e o "só o Executar e `curl` nas URLs de teste" ficam
  como trava em texto no prompt (2b). O teste da capacidade `leitura` confere que não há tool de escrita, não a
  ausência de shell.
- **D6 — Glossário e ADR continuam no prompt do `sa-especificador`.** Os caminhos vêm do `agentes.json` e são iguais
  em todas as bases e repositórios (P6). O teste do agente gerado confere que não há branch base, prefixo de branch, comando Executar
  nem URL de teste, e que nenhum `{{` sobra.
- **D7 — Marcadores no prompt de agente de toolkit.** `{{BASE}}`, `{{PREFIXO_BRANCH}}`, `{{PRODUTO}}`,
  `{{EXECUTAR}}` e `{{URL_TESTE}}` viram texto neutro que aponta para o `sabia.md` (ex.: "a branch base da equipe
  ativa"), para o toolkit antigo continuar gerando.
- **D8 — MCP no opencode.** As tools de MCP (inclusive ELM) ficam no padrão do opencode, sem regra gerada; o
  `external_directory` `"~/.sabia/*": allow` continua no agente opencode.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
| 17/12 | `f263b08` (commit intermediário) | 2a feita: `perfis.json` enxuto (descricao, mode, capacidade, skills, subagentes); motor de regras fora do `cli/agentes.mjs`; tradutor Kiro/opencode; chaves `elm.regras` e `agentes.<n>.permissao` viram aviso; `autopilot` aceito no esquema; testes reescritos. 2b feita: travas em texto nos 5 prompts. 2c parcial: guias `harness-kiro.md` e `harness-opencode.md`; tool `gitlab_protecao_branch` no `mcp-gitlabpr` 2.3.0 (commit local `c2874a6` na branch `sabia3/f02-agentes-markdown` daquele repositório, sem push). |
| 17/12 | (este MR) | Plano ganha a F21 (autopilot coordenado, E9); a F02 fecha sem mexer no autopilot e a 2c da proteção fica para depois da F21. Textos de fluxo sem o modelo antigo de permissão: `sa-setup` (`regras`, `inicio`, `perfis` com a capacidade, `regras-perfis`, `elm`, `agentes`, `verificacao`, `conferir`, `SKILL.md`, `wizard.md` W6/W7/conferência), `sa-elm` (`setup`, `setup/inicio`, `setup/dados` sem `regras`, `regras/escrita`), `sa-desenvolver.encerrar.merge`, `sabia/SKILL.md` (Sim da pessoa), `sabia/references/passos.md`. A chave `autopilot` do `agentes.json` (D2) sai do esquema até a decisão da 2c. 208 testes passam. |

## Pendente (para retomar)

- **Depois da F21:** decidir com a pessoa a conferência da proteção da branch base no GitLab (resto da 2c): manter,
  reduzir a aviso ou tirar. Até lá, a tool `gitlab_protecao_branch` (commit local `c2874a6` no `mcp-gitlabpr`) fica
  sem push e o `mcp.json` continua em `mcp-gitlabpr@2.2.0`.
- **Formato V2 do opencode** (lista `permissions` com `action`, `resource`, `effect`): o gerador continua no formato
  antigo, que o opencode ainda lê. Trocar quando a pessoa decidir.
