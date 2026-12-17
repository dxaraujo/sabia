# F21 — Autopilot coordenado

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | concluída |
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

## Mudanças em relação à demanda e ao plano

- **6 agentes, não 5:** entra o `sa-autopilot`.
- O autopilot deixa de ser o `sa-desenvolvedor` lançando a si mesmo.

- **D1 — A worktree continua nascendo no `sa-desenvolver.iniciar`.** A pasta da spec, o `status.md` e o push da
  branch são feitos nela, para a pessoa não sair da branch base. O passo `worktree` do coordenador só confere a
  worktree ou a recria (volta da virada, worktree removida).
- **D2 — As regras do autopilot ficam no template `sa-desenvolver/briefing-autopilot.md`**, e não num
  `fluxo/sa-desenvolver/autopilot/regras.md`: o compilador só conhece o `regras.md` da skill, e o pedido de
  lançamento é o lugar natural do texto que o coordenador preenche.
- **D3 — O disjuntor fica dividido.** Quem desenvolve encerra a etapa com `parou` depois de 2 reprovações seguidas ou
  sem progresso (regra do pedido); o coordenador conta as tentativas e o tempo, relança abaixo do teto e grava o
  `Devolvido:`. O relançamento pedido pela pessoa troca `Devolvido:` por `Resolvido:` (a linha que o painel lê).
- **D4 — Pergunta sem recomendação.** No pedido, a pergunta que só pede uma pista segue sem ela; o `revisar` da
  `sa-plano.plano` e do replanejar ganhou a recomendação (sim no completo, não na rápida), que era o comportamento do
  autopilot.
- **D5 — Guardas genéricas.** O `commit-na-branch-base` e o `cadastro` mantêm a guarda "sem a pessoa (subagente numa
  worktree) não grava na branch base", sem citar o autopilot; o `entrada` mantém o aviso de branch numa worktree do
  autopilot.

## Pendente

- O `sa-especificador` ainda lança a si mesmo como subagente na autonomia IA autopilot da Especificação
  (`sa-especificar.elm`): o mesmo problema, fora do escopo desta fatia.
- Conferir num Kiro e num opencode reais os 3 requisitos (README, "A conferir").

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
| 17/12 | — | Fatia criada com a pessoa. |
| 17/12 | (este MR) | 21a: `sa-autopilot` no `perfis.json` (6 agentes; `sa-desenvolvedor` `mode: all` e fora da própria lista de subagentes), prompt `sa-autopilot.md`, fluxo `sa-desenvolver.autopilot` (entrada, escolher, worktree, lancar, acompanhar, decidir, devolver), templates `briefing-autopilot.md` e `loop.md` novo, `paralelo` no `disjuntor` do `acordos.json`. 21b: saem os trechos de autopilot de `codificar` (e o passo `disjuntor`), `sa-plano.plano`, `sa-plano.replanejar`, `sa-revisar`, `sa-verificar`, `sa-elm.regras` (o passo `autopilot`) e do prompt do `sa-desenvolvedor`; o `iniciar` passa ao `sa-desenvolver.autopilot`; setup, wizard, guias por harness, `sabia/SKILL.md` e README com os 6 agentes. 208 testes passam. |
