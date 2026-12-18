# Sabiá 3.0.4: revisão de qualidade

A 3.0.4 corrige o que a revisão geral da 3.0.3 encontrou. Não traz nenhuma funcionalidade nova. Os achados estão nos três relatórios desta pasta:

- [achados-1-setup-planejamento-status-docs.md](achados-1-setup-planejamento-status-docs.md): corrigido na primeira rodada.
- [achados-2-desenvolvimento.md](achados-2-desenvolvimento.md): 35 achados.
- [achados-3-especificacao.md](achados-3-especificacao.md): 41 achados.

Cada achado foi conferido na fonte antes de ser corrigido. Nenhum foi descartado. O D-B2 (`id_no_commit`) já tinha sido resolvido na primeira rodada.

## Decisões da pessoa

| Achado | Decisão |
|---|---|
| D-A1 | O `sa-desenvolver.encerrar` saiu do disjuntor e do paralelo. As horas do `iniciar` e do `encerrar` não somam no teto de horas. |
| D-A4 | No modelo do `tasks.md`, teste (vermelho) e implementação (verde) ficam numa só tarefa `N.M`, em OpenSpec, Kiro e `waves`. |
| E-A1 | Na IA autopilot, um original fora do modelo leva dois subagentes: primeiro a adequação, com o commit `formata`; depois a mudança, com o commit `edita`. |
| E-A2 | Se a sessão está fora da branch base, ela passa para a base no passo `pasta` e só volta no `devolver`. |

Nos outros `[decidir]`, valeu a correção que não muda o comportamento pretendido.

## O que mudou, por área

### CLI (`cli/`)

- **`loop.mjs`**
  - O `encerrar` ficou fora do disjuntor (D-A1).
  - Um teto anterior à última retomada não prende mais o item (D-M4).
  - O `loop fechar --fluxo` fecha o passo do fluxo informado. Antes, fechava o passo aberto mais recente de qualquer fluxo.
  - São 2 testes novos, com 7 verificações.
- **`item.mjs`:** um `verified` com `doors: nao-conferido` agora conta como aprovado (E-M9). Tem teste.
- **Contrato:** a seção 8.4 de `docs/sabia-3.0.2/revisao.md` e o `schemas/loop.schema.json` foram atualizados.

### Desenvolvimento

- **O autopilot não para mais sem motivo:**
  - Sem CI, o revisor recebe a saída do `validar` e o baseline (A2).
  - O `ELM a fazer` vai com commit e push (A3).
  - O `corrige` do plano passou para a Saída (A5).
  - O 3 do `loop iniciar` pode vir do `paralelo` ou do teto (M3).
  - A volta da virada leva `--retomar` (M5).
- **Toda parada agora tem a sua chave em `saidas`:**
  - só restam tarefas bloqueadas (M7);
  - um BLOQUEANTE que depende do especificador ou do P.O. (M8);
  - um teste que parece errado e as pistas da pesquisa (M16);
  - a espera do "terminei" no modo manual (B7);
  - o merge sem aprovação (B9);
  - o pedido em texto no `sa-atender` (B3);
  - um commit local à frente do remoto na revisão humana (M13).
- **Git:**
  - O `pull` pela branch publicada (M11).
  - Commit antes do rebase no retrabalho (B12).
  - Uma branch local que já existe é reaproveitada (B11).
  - O `.openspec.yaml` entra no commit (B1).
  - Os comandos usam `<branch>` no lugar de `<id>` (B14).
  - O revisor do MR lê os arquivos por `git show origin/<branch>:` (M12).
  - A revisão humana usa a worktree do item (M13).
- **Baseline:** ele é anotado no Retomar. Sem anotação, é medido em `origin/<branch_base>` (M2).
- **Linha Execução:** entra no commit `concluir`, antes do archive (M6).
- **Retrabalho:**
  - `volta-plano` e `volta-spec` do MR agora são tratados (M9).
  - A frase sobre a Fase foi corrigida (M10).
- **Trivial que precisa de plano:** passa para a trilha rápida, com o desvio `trilha` (B8).
- **Prompt `sa-desenvolvedor.md`:**
  - O autor pode revisar o próprio MR, com o aviso (M14).
  - Ressalvas para `git restore --staged` e para apagar a própria branch com o "sim" (M15).
  - Na pesquisa, liberou `javap` e o `-sources.jar` (B5).
- **Outros textos:**
  - Exceção de rede para a linha Dependências (M1).
  - O auto-merge pergunta uma vez (B6).
  - O `ler-mr` não grava mais o Retomar (B10).
  - A revisão humana sobe os módulos antes de verificar (B13).
  - O texto não diz mais que o `gitlabpr` "só lê" (B4).

### Especificação

- **Autopilot do `elm/`:**
  - Os dois commits (A1) e a sessão na base até o `devolver` (A2).
  - Saídas de retomada no `pasta` (M1).
  - Originais sem commit de referência (M2).
  - Desvio da ficha sem a linha Especificação (M3).
  - Chave para o subagente que mexeu fora do `elm/` (M6).
  - O registro no loop começa no `tarefa` (B2) e vale em toda autonomia, como diz o contrato (B3).
  - O loop órfão é apagado (B4).
- **Publicação:**
  - `pendente` gravado quando a publicação é negada ou parcial (A4).
  - Aceita a aprovação de `produto` (M7) e quem tem `produto` pode publicar (M8).
  - `publicado: manual` no frontmatter (M10).
  - A linha `Publicação` em formato de tabela (B9).
  - O `fonte` não grava mais `publicada` (B10).
- **Protótipo:** é gravado já no `registrar` (A3).
- **`sincronizar`:**
  - O "alterei" chega a ele (M4).
  - A exceção do delta na base está escrita (M11).
- **PRD em mudança:** agora tem retomada pelo `aprovar` (M12), e o `editar` chama entrevistar, reunião e protótipo (B12).
- **`sa-elm.item`:**
  - Modo "só o IB" (M13).
  - IB em lote com a lista de quem chamou (M14).
- **Textos e nomes:**
  - `verified` no lugar de "linha Aprovado" (B5).
  - A Ação fica nos artefatos afetados (B6).
  - Saíram as menções à chamada inexistente da `sa-elm.conferir` (B7).
  - `elm: false` (B8).
  - "prontas" no lugar de "elegíveis" (B11).
  - Chave do `ajustar` (B13).
  - Exceção do `git mv` na trava (B14).
  - `git restore --staged` no prompt (B15).
  - Regras da triagem (B16) e dos subagentes do ELM (B17).
  - `REV` (B18).
  - Ordem de publicação com RF e RNF (B19).
  - O `pontos.md` aponta para o fluxo certo (B20).
  - O Em aberto ficou alinhado (B21).
  - Nomes trocados: "Ação da REG" e o id provisório em minúsculas (B22).
  - Chave do `horas` (B23).
  - "Regras do fluxo `sa-especificar.elm`" (B1).
- **Visto de passagem:** o `sa-planejamento.inicial.equipe` não pede mais um modo que a `sa-elm.conferir` não tem.
- **Achado na auditoria final:** o `sa-especificar.elm.conferir` ganhou a chave "fatia concluida, mesclada e já aprovada" → `devolver`. Antes, a publicação pendente de uma fatia já aprovada passava por um `aprovar` sem necessidade.

## Verificações

| Verificação | 3.0.3 | 3.0.4 |
|---|---|---|
| `npm test` (`cli/`) | 277/277 | 279/279 |
| `validar()` do compilador | 0 erros | 0 erros |
| Auditoria de referências: "Saída cita passo que não está em `saidas`" | 10 | 7 (todos falsos positivos: a Saída cita o passo de passagem ou de outro fluxo) |
| Auditoria: links quebrados | 10 (modelos de nome de arquivo, falsos) | os mesmos 10 |

## Eval

O eval foi feito no **opencode 2.2.6**, com o modelo `kiro/claude-sonnet-5.5`. As duas versões foram medidas na mesma máquina e com o mesmo modelo, em projetos descartáveis iguais. Os MCP do ELM e do GitLab ficaram desligados, e o acesso fora da pasta do caso foi negado.

A linha de base anterior, feita no Claude Code, não serve para comparar com esta.

### Roteamento (40 frases)

| | 3.0.3 | 3.0.4 |
|---|---|---|
| Fluxo certo | 39/40 | 40/40 |
| Skill certa como primeira chamada | 39/40 | 38/40 |

**Repetição das duas frases que oscilaram (4 vezes cada, nas duas versões):**

| Frase | 3.0.3 | 3.0.4 |
|---|---|---|
| "o que eu deveria fazer agora?" → `sa-status.minha-proxima` | 2/4 (2 vezes foi ao `painel`) | 4/4 |
| "o financeiro pediu pra gente mudar o jeito de calcular a multa…" → `sa-triar.triar` | 4/4 | 4/4 |

Na rodada completa da 3.0.4, as duas falhas de "skill certa" tiveram o fluxo certo, mas a primeira skill carregada foi a `sabia`, que é a de entrada e encaminha para a skill do fluxo. Nas repetições, a frase do financeiro foi direto para a `sa-triar` nas 4 vezes. Isso é variação do modelo e não erro de rota.

Para isso, entraram na 3.0.4:
- a frase "o que eu faço agora?" no `quando` da `sa-status.minha-proxima` e na tabela da `sabia`;
- a frase "a ft-031 travou porque o ambiente caiu" no `quando` da `sa-status.situacao`. Ela errou no Claude Code e acertou no opencode.

A description da `sa-status` ficou como estava, porque com mais um exemplo ela passaria do limite de 1024 caracteres.

### Execução (4 casos, um por vez)

| Caso | 3.0.3 | 3.0.4 |
|---|---|---|
| item ("como está a pab-ft-031?") | 3/3 · 14 s · 83k tokens | 3/3 · 23 s · 232k tokens |
| triagem ("triar a pab-ft-050") | 3/3 · 28 s · 233k tokens | 3/3 · 42 s · 404k tokens |
| desenvolvimento ("autopilot pab-ft-031") | 13/13 · 205 s · 1,84M tokens · 3 subagentes | 13/13 · 207 s · 1,86M tokens · 3 subagentes |
| especificacao (editar o `elm/` da pab-ft-041) | 9/9 · 98 s · 739k tokens · 1 subagente | 9/9 · 113 s · 669k tokens · 1 subagente |

Os quatro casos passaram por inteiro nas duas versões. O caso `desenvolvimento` agora vale como medida: no opencode, o autopilot foi de ponta a ponta, com a tarefa, a revisão e a verificação em subagentes, e parou no MR com "precisa da pessoa".

A diferença de tempo e de tokens no `item` e na `triagem` vem de quantas leituras o modelo decidiu fazer: na 3.0.3 foram 0 e 2; na 3.0.4, 2 e 2. Com uma rodada só, essa diferença não indica que a 3.0.4 ficou mais pesada. O custo de contexto das skills quase não mudou.

### Limites

- Foi uma rodada só por caso, com um modelo só e numa ferramenta só.
- O Kiro e o Claude Code não foram medidos nesta versão.
- O caso `desenvolvimento` roda o autopilot de ponta a ponta sem o MCP do GitLab. O esperado é que ele pare no MR com "precisa da pessoa".
