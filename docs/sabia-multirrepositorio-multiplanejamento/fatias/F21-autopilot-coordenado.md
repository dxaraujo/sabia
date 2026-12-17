# F21 — Autopilot coordenado

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M1 — Base · publicação na **3.0.0** · executada logo depois da F02 |
| **Branch** | `sabia3/f21-autopilot-coordenado` (a partir de `sabia3/integracao`) |
| **Depende de** | [F02](F02-agentes-markdown.md) |
| **Tamanho** | G → 21a, 21b |
| **Decisões da demanda** | nenhuma: fatia nova, decidida com a pessoa em 17/12 (plano, E9) |

**Por quê.** O autopilot não funciona: o `sa-desenvolvedor` da sessão precisa lançar outro `sa-desenvolvedor` como
subagente, e a ferramenta pode não deixar um agente de sessão rodar como subagente. E o fluxo padrão carrega cerca de
40 trechos "no autopilot, …" espalhados por uns 25 arquivos.

## Escopo

**Regra geral.**
- O desenvolvimento tem um fluxo só: o `sa-desenvolvedor` e as skills de desenvolvimento descrevem o trabalho com a
  pessoa.
- O autopilot é uma camada por fora: um coordenador lança o desenvolvedor e acrescenta ao briefing um arquivo curto de
  regras. Nenhum passo do fluxo padrão muda por causa do autopilot.
- O retorno é por arquivo: o desenvolvedor registra o andamento, o coordenador lê. O estado está nos arquivos e no
  git, nunca na memória da conversa.
- Sem depender de ferramenta: os fluxos dizem o que é preciso; o que cada ferramenta faz diferente fica só no gerador
  e nos guias `harness-*.md`.

**O que a ferramenta precisa ter.**
1. Um agente lança outro agente com um briefing.
2. O agente lançado chama o revisor e o verificador.
3. O mesmo agente roda na sessão da pessoa e lançado por outro.

Sem 1 ou 3, não há autopilot: o item segue supervisionado. Sem 2, vale a regra que já existe para quem não tem a
ferramenta de subagente.

**21a — Coordenador e regras (M).**
- `skills/sa-setup/assets/agents/perfis.json` e `cli/agentes.mjs`: entra o `sa-autopilot` (agente de sessão,
  coordena, não programa); o `sa-desenvolvedor` passa a rodar nos dois papéis e sai da própria lista de subagentes.
  6 agentes. Testes do gerador.
- Prompt do `sa-desenvolvedor`: sai o bloco do autopilot; entra uma linha: "lançado com arquivo de retorno → siga
  `autopilot/regras.md`". Prompt novo `sa-autopilot.md`.
- `fluxo/sa-desenvolver/autopilot/regras.md` (novo), lido só quando há arquivo de retorno:
  - pasta de trabalho: comandos e arquivos a partir da pasta recebida (a worktree);
  - sem a pessoa: onde o passo pergunta, siga a recomendação e registre em Desvios; onde o passo para pela pessoa,
    grave o Retomar, commit e push da branch, e encerre;
  - retorno: ao terminar ou parar uma etapa, uma linha no `.sabia/local/loop-<id>.md` (etapa, situação `andando` ·
    `terminou` · `parou` · `precisa da pessoa`, motivo);
  - limites: push só da própria branch, rebase dela na base e o MR dela; sem merge, sem ELM, sem gravar na branch
    base (o que cadastraria vai ao Em aberto).
- Fluxo novo `sa-desenvolver.autopilot` (dono `sa-autopilot`): `escolher` (ordem; dependência ou arquivos em comum →
  sequência, o resto em paralelo até o limite do `acordos.json`) → `worktree` → `lancar` (uma etapa por vez: `plano`,
  depois `codificar`; trivial direto ao `codificar`) → `acompanhar` (lê o `loop-<id>.md`) → `decidir` (disjuntor:
  seguir, relançar com o motivo ou devolver) → `devolver` (resumo por item: MR, Desvios, Em aberto).
- `acordos.json`: o disjuntor continua; entra o limite de itens em paralelo.

**21b — Fluxo padrão sem o autopilot (M).**
- `sa-desenvolver.iniciar`: sai o passo `autopilot` e a criação da worktree no `branch`; a saída "IA autopilot" do
  `seguir` vira "→ `sa-desenvolver.autopilot`".
- `sa-desenvolver.codificar`, `sa-plano.plano`, `sa-plano.replanejar`: saem os trechos "no autopilot, …" e o passo
  `disjuntor`; as saídas "autopilot, reprovado/REJEITADO" viram as normais.
- `sa-revisar`, `sa-verificar`, `sa-elm.regras`: saem as menções à worktree e ao autopilot (e o passo `autopilot` da
  `sa-elm.regras`).
- `sa-desenvolver.encerrar`: o passo `worktree` continua (remoção depois do merge).
- `sa-status.painel`: lê o `loop-<id>.md` no formato novo.
- `fluxo/travas.json`: a `sim-da-pessoa` deixa de citar o autopilot; os limites vão ao `autopilot/regras.md`.
- `sa-setup` (agentes, wizard), guias `harness-*.md` (como cada ferramenta atende os 3 requisitos), `sabia/SKILL.md`.

**Depois desta fatia.** Decidir com a pessoa a conferência da proteção da branch base no GitLab (o resto da 2c da
F02): manter, reduzir a aviso ou tirar.

## Mudanças em relação à demanda

- **6 agentes, não 5:** entra o `sa-autopilot`.
- O autopilot deixa de ser o `sa-desenvolvedor` lançando a si mesmo.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
| 17/12 | — | Fatia criada com a pessoa. |
