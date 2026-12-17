# F02 — Agentes em Markdown + capacidade

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M1 — Base · publicação na **3.0.0** |
| **Branch** | `sabia3/f02-agentes-markdown` (a partir de `sabia3/integracao`) |
| **Depende de** | — |
| **Tamanho** | G → 2a, 2b, 2c |
| **Decisões da demanda** | A1–A4, Q15, Q17 |

**Na demanda (seção 10):** **Agentes em Markdown + capacidade:** sai o motor de regras do gerador; a `sa-setup` confere a proteção no GitLab; autopilot só com sandbox

## Escopo e critérios de aceite

**Objetivo.** Os agentes viram prompt + skills + uma capacidade (`leitura` · `escrita`); a proteção forte passa a ser
conferida no GitLab (demanda 6.8, Apêndice C).

**2a — Gerador (M).**
- `skills/sa-setup/assets/agents/perfis.json`: sai `modelos`, `harness`, `segredos`, `autopilot`, `liberacoes`; fica
  por agente `mode`, `capacidade`, `skills`, `subagentes`.
- `cli/agentes.mjs`: sai o motor de regras (`permissoes`, `valoresDo`, os marcadores de regra, `EFEITOS`,
  `CATEGORIAS`, `LACUNAS`); fica o tradutor: Kiro (`tools` só de leitura ou com escrita) e opencode (`mode`,
  `permission.edit: deny` para `leitura`).
- `cli/agentes.test.mjs`: reescrito para o tradutor.
- CT-01 `leitura` no Kiro → `tools` sem escrita nem shell de escrita; no opencode → `permission.edit: deny`.
- CT-02 O agente gerado não contém nenhuma branch, caminho de projeto ou URL (nenhum `{{` sobra).
- CT-03 `agentes.json` com `elm.regras` ou `agentes.<n>.permissao` → aviso "chave descontinuada, ignorada" (não erro),
  para a migração passar.

**2b — Travas em texto (P).**
- `fluxo/travas.json` e os prompts em `skills/sa-setup/assets/agents/*.md`: o que era regra vira frase (não editar o
  harness, não ler segredo, `curl` só nas URLs de teste, push só da própria branch no autopilot).
- CT-04 Cada trava que saiu do `perfis.json` tem a frase correspondente no prompt do agente dono (teste lista as duas).

**2c — Setup confere o GitLab e o sandbox (M).**
- `fluxo/sa-setup/configurar/passos/gitlab.md` e `git.md`: conferir pela API do GitLab que a branch base (e a de
  integração, quando houver) está protegida, sem force push e com merge só por MR com aprovação; sem isso, aviso e
  `autopilot: desligado` gravado no `agentes.json`.
- `fluxo/sa-desenvolver/iniciar/passos/autopilot.md`: só oferece o autopilot com o sandbox do harness ligado e o
  autopilot liberado pela setup.
- Guia curto por harness (Kiro e opencode) em `skills/sa-setup/references/`: como ligar o sandbox e o que liberar
  para perguntar menos.
- CT-05 Branch base sem proteção → a setup avisa e grava o autopilot desligado; o `iniciar` não oferece o autopilot.
- CT-06 Com proteção e sandbox → o autopilot é oferecido como hoje.

**Riscos.** Mais pedidos de permissão no dia a dia → o guia diz o que liberar. GitLab sem permissão de administrador
para conferir a proteção → a setup pergunta à pessoa e registra a resposta.

## Como fechar

- [ ] Todos os CTs desta ficha como testes, com a marca `F02 CT-nn`, vermelhos antes e verdes depois.
- [ ] `node --test` em `cli/` verde; `compilar.test.mjs` e `sabia rota` verdes se a fatia tocou fluxo.
- [ ] Ajuda do CLI e referência da skill tocada atualizadas (regra 6 do plano).
- [ ] Este arquivo com status, registro e desvios atualizados, no mesmo MR.
- [ ] MR de `sabia3/f02-agentes-markdown` para `sabia3/integracao` aprovado e mesclado.

## Desvios do plano

Nenhum até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
