# Plano de correção dos 76 achados (Sabiá 3.0.3)

Prefixos: **D** = desenvolvimento ([achados-2-desenvolvimento.md](achados-2-desenvolvimento.md), 35 achados) e **E** = especificação ([achados-3-especificacao.md](achados-3-especificacao.md), 41 achados).
Contagem: 9 altos, 30 médios e 37 baixos, 76 no total.
`[decidir]` = há mais de uma correção possível. Vale a que não muda o comportamento; se for preciso mudar regra de fluxo, perguntar antes.

Situação: nenhum dos 76 foi corrigido ainda. Já se confirmaram na fonte: D-A2, D-A3, D-A4, D-A5, D-M2 (em parte), D-M7, D-M9, D-M10, E-A1, E-A2, E-M1, E-M2, E-M5, E-M6, E-M10 e E-M11.

---

## 1. Os 9 altos

### 1a. Param o autopilot de desenvolvimento ou o de especificação

| Ordem | Id | Achado | Arquivo principal |
|---|---|---|---|
| 1 | D-A2 | Sem CI, a revisão do agente sai sempre AMBIENTE (o revisor não recebe a saída do `validar` nem o baseline) | `fluxo/sa-desenvolver/codificar/passos/revisar.md` |
| 2 | D-A3 | Com ELM, `ELM a fazer` vai para o Em aberto sem commit; o `preparar` para por árvore suja | `fluxo/sa-plano/plano/passos/seguir.md` |
| 3 | D-A5 | Achado `corrige` no plano está no Pare se e para a autopilot; passar para a Saída | `fluxo/sa-plano/plano/passos/revisar.md`, `aprovar.md` |
| 4 | D-A4 `[decidir]` | O modelo do `tasks.md` separa 1.1 vermelho de 1.2 verde, contra um ciclo por `N.M` | `template/sa-plano/spec.md` |
| 5 | E-A1 `[decidir]` | Autopilot: o commit de adequação é impossível (o subagente edita duas vezes e não faz commit) | `fluxo/sa-especificar/elm/passos/editar.md`, `elm.md`, `aprovar.md` |
| 6 | E-A2 `[decidir]` | Com a sessão fora da branch base, o `gravar` volta à branch anterior e o `elm/` some | `fluxo/sa-especificar/elm/elm.md`, `passos/referencia.md` |
| 7 | D-A1 `[decidir]` | O disjuntor (paralelo e horas) barra o `encerrar` e soma o `iniciar`, que são da pessoa | `cli/loop.mjs`, `schemas/loop.schema.json`, contrato 8.4 |

### 1b. Os outros altos

| Ordem | Id | Achado | Arquivo principal |
|---|---|---|---|
| 8 | E-A3 | Protótipo registrado fica sem commit enquanto o cliente não responde | `fluxo/sa-especificar/prototipo/passos/registrar.md` |
| 9 | E-A4 | Publicação negada ou parcial não grava `Publicação: pendente` | `fluxo/sa-especificar/archive/passos/publicar.md`, `fluxo/sa-elm/publicar/passos/{marcar,inicio}.md` |

---

## 2. Médios e baixos, agrupados por arquivo

São 30 médios e 37 baixos. Dentro de cada grupo, os médios vêm primeiro.

### Achados que aparecem duas vezes (corrigidos uma vez só)
- **D-M15 = E-B15:** os prompts proíbem `git restore` e push com `--delete`, que os passos exigem. Corrigir nos dois prompts de uma vez.
- **D-B2:** a chave `id_no_commit` em `commit-na-branch-base.md` já foi corrigida junto com o 1º relatório. Não conta como pendente.

### 2.1 CLI
- `cli/loop.mjs`
  - D-M4 `[decidir]`: o teto antigo no `replanejar` prende a retomada.
  - D-M16 `[decidir]`: uma parada que volta a um passo não aparece como "parado".
  - De passagem, fora da contagem: o `fechar` fecha o passo aberto de qualquer fluxo.
- `cli/item.mjs`
  - E-M9: o `verified` com `doors: nao-conferido` é lido como não aprovado. Corrigir a expressão e cobrir com teste.

### 2.2 Prompts dos agentes (`skills/sa-setup/assets/agents/`)
- `sa-desenvolvedor.md`
  - D-M14: "você não revisa o próprio" contradiz a trava.
  - D-M15/E-B15: ressalvar `git restore --staged` e a remoção da própria branch com o sim.
  - D-B5 `[decidir]`: o limite de shell contradiz o `javap`.
- `sa-especificador.md`
  - E-M5: falta `--autonomia "IA autopilot"` e `--subagente sa-especificar.elm.editar`.
  - E-M7: aceitar a aprovação de `produto`.
  - D-M15/E-B15.

### 2.3 Regras e arquivos comuns de `fluxo/`
- `fluxo/sa-desenvolver/regras.md`
  - D-M1: exceção de rede para a linha Dependências.
  - D-M3: o 3 do `loop iniciar` é paralelo ou teto.
  - D-B14: trocar `<id>` por `<branch>`.
- `fluxo/commit-na-branch-base.md`
  - E-M11 `[decidir]`: exceção para o delta do `sincronizar`.
  - D-M15: ver o caso do `restore --staged` acima.

### 2.4 `sa-desenvolver.codificar`
- `codificar.md` (saidas)
  - D-M7: chave "só restam tarefas bloqueadas" → `fim`.
  - D-M8 `[decidir]`: BLOQUEANTE `volta-spec` → `fim`.
  - D-B7: chave de espera no manual.
  - D-B8 `[decidir]`: trivial × replanejar.
  - D-B9: chave do merge sem aprovação.
- `passos/preparar.md`
  - D-M2 `[decidir]`: baseline sem CI.
  - D-M11: `pull --ff-only` falha com a branch não publicada.
- `passos/validar.md`: D-M2.
- `passos/revisar.md`
  - D-M8.
  - D-M10 `[decidir]`: a Fase `retrabalho` não dura até o MR.
- `passos/verificar.md`: D-M10.
- `passos/retrabalho.md`
  - D-M9: tratar `volta-plano` e `volta-spec` do MR.
  - D-M10.
  - D-B12: commit antes do rebase.
- `passos/desvio.md`: D-M7.
- `passos/atualizar.md`: D-B14.
- `passos/avisar.md`: D-B9.
- `passos/tarefa.md`: D-B7.

### 2.5 `sa-desenvolver.iniciar` e `sa-desenvolver.encerrar`
- `iniciar/passos/atribuicao.md`
  - D-M5: a volta da virada leva `--retomar`.
- `iniciar/passos/push.md`
  - D-B1: incluir o `.openspec.yaml`.
- `iniciar/passos/branch.md`
  - D-B11: branch local já existente.
- `encerrar/passos/archive.md`
  - D-M6 `[decidir]`: a linha Execução não tem commit onde entrar.
- `encerrar/passos/merge.md`
  - D-B6 `[decidir]`: auto-merge sem pergunta.
- `encerrar/passos/ler-mr.md`
  - D-B10: tirar a gravação do Retomar.

### 2.6 `sa-plano`, `sa-revisar`, `sa-verificar`, `sa-atender` e `sa-pesquisar`
- `sa-plano/plano/passos/revisar.md`
  - D-M8.
- `sa-plano/plano/passos/texto-aprovado.md`
  - E-M7: aceitar a aprovação de `produto`.
- `sa-revisar/revisar/passos/escopo.md`
  - D-M12: ler por `git show origin/<branch>:<caminho>`.
  - D-B14.
- `sa-revisar/mr/passos/ler.md`
  - D-M12.
  - D-B14.
- `sa-revisar/mr/passos/criterios-revisao.md`
  - D-B14.
- `sa-revisar/mr/passos/entrega.md`
  - D-B4: "o gitlabpr só lê" está errado.
- `sa-verificar/revisao-humana/passos/branch.md`
  - D-M13 `[decidir]`: o `checkout -B` falha com a worktree em uso e descarta commits locais.
  - D-B14.
- `sa-verificar/revisao-humana/passos/entrega.md`
  - D-B4.
- `sa-verificar/revisao-humana/passos/cenarios.md`
  - D-B13: subir os módulos antes de lançar a verificação.
- `sa-atender/atender/atender.md`
  - D-B3: chave "pedido em texto, ou id que não existe" → `registrar`.
- `sa-pesquisar/pesquisar/passos/investigar.md`
  - D-B5 `[decidir]`: `javap`.

### 2.7 `sa-especificar.elm`
- `elm.md`
  - E-M1 `[decidir]`: saídas de retomada.
  - E-M3 `[decidir]`: ficha sem a linha Especificação.
  - E-M6 `[decidir]`: chave para "subagente mudou outro arquivo".
  - E-B1: dizer "regras do fluxo `sa-especificar.elm`".
  - E-B2: tirar `entrada` e `gravar` do loop.
  - E-B5: "linha Aprovado" → `verified`.
- `passos/pasta.md`
  - E-M1.
  - E-B5.
- `passos/baixar.md` e `passos/referencia.md`
  - E-M2: originais sem commit de referência.
- `passos/editar.md`
  - E-M6.
  - E-B6: "linha Ação".
- `passos/conferir.md`
  - E-M10: usar `publicado: manual` no frontmatter.
- `passos/sincronizar.md`
  - E-M10.
  - E-M11 `[decidir]`: o delta vai para a branch base.
- `passos/devolver.md`
  - E-B4: apagar o loop órfão de item `concluida`.
- `skills/sabia/SKILL.md`
  - E-B1.
  - E-B3 `[decidir]`: loop fora da IA autopilot.

### 2.8 Publicação: `sa-elm.publicar` e `sa-especificar.archive`
- `sa-elm/publicar/publicar.md`
  - E-M8: incluir `produto` entre quem publica.
- `sa-elm/publicar/passos/inicio.md`
  - E-M8.
- `sa-elm/publicar/passos/fonte.md`
  - E-M7: aceitar o `verified` de `produto`.
  - E-B10 `[decidir]`: grava `publicada` sem passar pelo `gravar`.
- `sa-elm/publicar/passos/marcar.md`
  - E-B9: `Publicação` é linha de tabela.
- `sa-especificar/archive/passos/publicar.md`
  - E-M8.
  - E-B8: "sem a chave `elm`" também vale para `elm: false`.
  - E-B9.
- `template/sa-elm/elm-arquivo.md`
  - E-M7.

### 2.9 Outros fluxos da `sa-elm`
- `sa-elm/item` (`ib`, `ib-em-lote.md`)
  - E-M13 `[decidir]`: "só o IB" sem modo próprio.
  - E-M14 `[decidir]`: IB em lote das fatias do épico.
- `sa-elm/conferir` (`conferir.md`, `inicio.md`, `artefatos.md`)
  - E-B7 `[decidir]`: cita uma chamada que não existe.
- `sa-elm/regras/passos/escrita.md`
  - E-B17: a lista de subagentes omite a edição de `elm/`.
- `sa-elm/regras/passos/ids.md`
  - E-B18: falta `REV`.
- `template/sa-planejamento/sprint.md`
  - E-B18.
- `skills/sa-elm/references/mcp.md`
  - E-B19: a ordem de publicação omite RF e RNF.
- `sa-elm/horas/horas.md`
  - E-B23: chave "o resto" → `perguntar`.

### 2.10 `sa-refinar`, `sa-prd`, `sa-triar` e `sa-entrevistar`
- `sa-refinar/detalhar/passos/elm.md`
  - E-M4: o "alterei" não chega ao `sincronizar`.
  - E-B8.
- `sa-refinar/regras.md`
  - E-M7.
- `sa-refinar/fatiar/passos/proximos.md`
  - E-M14.
- `sa-refinar/fatiar/passos/gravar.md`
  - E-B11: "elegíveis" → "prontas".
- `sa-refinar/detalhar/passos/ficha.md`
  - E-B11.
  - E-B22: id provisório em maiúsculas.
- `sa-refinar/ajustar` (`ajustar.md`, `editar.md`)
  - E-B13: falta o caso "fatia nova do épico".
- `sa-refinar/dividir.md` e `juntar.md`
  - E-B14 `[decidir]`: o `git mv` de `elm/` contradiz a trava.
- `sa-refinar/references/pontos.md`
  - E-B20: aponta o fluxo errado.
- `sa-prd/mudanca`
  - E-M12 `[decidir]`: sem retomada.
  - E-B12: faltam os `chama` de entrevistar, reuniao e prototipo.
- `sa-triar/triar/passos/encaminhar.md`, `cadastrar/passos/seguir.md`, `sa-refinar/{moldar,ajustar}/passos/seguir.md`
  - E-M13.
- `sa-triar/regras.md`
  - E-B16: diz que só oferece ler o WI.
- `sa-entrevistar` e `sa-reuniao`
  - E-B21: Em aberto em formatos diferentes.
  - E-B22: `template-msg.md`, `tipos.json`, description do SKILL.

---

## 3. Testes, roteamento e repetição dos 4 casos

1. **Testes:** `npm test` em `cli/` (a base era 277/277), `validar()` do compilador e `audit.mjs` com a raiz absoluta.
2. **Instalação:** reinstalar a fonte corrigida num projeto novo e rodar `links.mjs` (a base era 2221 links, 0 quebrados).
3. **Roteamento:**
   - repetir a frase que errou ("a ft-031 travou porque o ambiente caiu"), que deveria ir a `sa-status.situacao`;
   - depois, as 40 frases (a base era fluxo 39/40 e skill 38/40).
4. **Ambiente do caso `desenvolvimento`:** corrigir o sandbox que bloqueia a escrita no `.git` e refazer a linha de base dele em `S/base`. O 7/13 atual não vale.
5. **Os 4 casos de novo**, um por vez e sem nada em paralelo, comparando com a base:

   | Caso | Base | Tempo | Custo |
   |---|---|---|---|
   | item | 3/3 | 20 s | US$ 0,19 |
   | triagem | 3/3 | 22 s | US$ 0,19 |
   | desenvolvimento | 7/13 (não vale) | 56 s | US$ 0,39 |
   | especificacao | 9/9 | 70 s | US$ 0,45 |

6. **Relatório final** em `docs/sabia-3.0.3/`, com:
   - o que mudou e o que foi descartado;
   - o resultado do eval e seus limites (Sonnet, 1 rodada, só no Claude Code);
   - as perguntas dos `[decidir]` que mudam regra.

Ainda falta dizer à pessoa a origem de "branch base": o commit `c933b52`, de 2026-11-08.
