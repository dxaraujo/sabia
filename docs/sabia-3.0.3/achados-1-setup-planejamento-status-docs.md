# Revisão de qualidade, só leitura: setup, planejamento, status, guia, README e schemas

Nada foi alterado no repositório. Não rodei testes nem comandos do CLI. Caminhos relativos a `/Users/dxaraujo/Pessoal/sabia/`.

**Total: 5 ALTA, 13 MÉDIA, 14 BAIXA.**

## ALTA (o agente toma o caminho errado ou usa um campo que não existe)

**A1. `fluxo/sa-setup/configurar/passos/autonomia.md:20`**: "→ passo `sabia-md`."
- Em `configurar.md`, a ordem é `autonomia`, `steering`, `sabia-md`. Quem aponta para `sabia-md` é o `steering.md:35`.
- Quem obedece ao passo pula o `steering`, e `product.md`, `tech.md`, `structure.md` e `AGENTS.md` não são montados.
- Correção: `→ passo `steering`.`

**A2. `fluxo/sa-setup/toolkits/passos/listar.md:10-11,16`**: "`indice` (a versão mais nova nos índices), `instalado` (as baixadas)" e "os do projeto com `indice` mais nova que `projeto`".
- O JSON não tem esses campos. `cli/sabia.mjs:1653-1656` devolve `nome, autor, mais_recente, projeto, descricao, customiza, tipos_de_projeto, detectado[, detectado_em]`.
- `configurar/passos/toolkits.md:14` já usa `mais_recente`.
- Sem o campo, o agente não tem como achar o que atualizar.
- Correção: na linha 10, `mais_recente` no lugar de `indice`. Na linha 11, tirar "`instalado` (as baixadas), ". Na linha 16, `mais_recente` no lugar de `indice`.

**A3. `fluxo/sa-status/item/passos/desenvolvimento.md:10-25`**: "`em-andamento` sem MR → `sa-desenvolver.codificar`".
- Os casos não se limitam a fatia e bug, e o passo vem antes de `sustentacao` em `item.md:12-14`.
- Um `at-012` `em-andamento`, sem branch nem MR, casa aqui e vai para a codificação. O certo é `sa-atender.atender` (`item/passos/sustentacao.md:10`). "Pegar a at-012" é frase de entrada do próprio fluxo (`item.md:3`).
- Correção: abrir o Faça com "Só fatia ou bug (sustentação e épico: não casou):".

**A4. `base` trocada por `branch_base` por busca e troca.** A chave da cópia é `base` (`cli/agentes.mjs:108-111` e `:630`; `customizar/passos/copiar.md:10`).
- `skills/sa-setup/references/agentes.md:102`: "cópia sem `branch_base`" → `base`.
- `skills/sa-setup/references/agentes.md:105`: "a `branch_base` da cópia" → `base`.
- `skills/sa-setup/references/wizard.md:376` ("sem `branch_base`"), `:561` e `:564` ("com a `branch_base`") → `base`.
- Uma cópia feita com `branch_base` é recusada pelo gerador.

**A5. `"padrao"` no lugar de `"template"` no exemplo de `tipos`.**
- Está em `schemas/toolkit.schema.json:254` (na description) e em `skills/sabia/references/passos.md:55`.
- A propriedade é `template`, e o próprio schema tem `additionalProperties: false`. O gerador só lê `fluxo` e `template` (`cli/agentes.mjs:248`). `references/toolkits.md:103,152` estão certos.
- Quem copia o exemplo tem o template ignorado pelo gerador e o arquivo reprovado pelo schema.
- Correção: `"template"` nos dois.

## MÉDIA

**M1. `fluxo/sa-status/item/item.md:7`**: `"não registrado ou fora do Sabiá": "fora-do-sabia"`.
- `identificar.md:15-16,24` manda oferecer `sa-triar` e parar quando o texto não tem id ou o id não está registrado. O passo `fora-do-sabia` só trata número do EWM (`fora-do-sabia.md:6`).
- Falta a chave dessa parada (contrato §8.5).
- Correção: `{"texto sem id ou id não registrado": "fim", "número do EWM que não está no Sabiá": "fora-do-sabia"}`.

**M2. `fluxo/sa-status/minha-proxima/minha-proxima.md:9`**: o passo `escolher` só tem a chave "escolheu".
- `escolher.md:14` diz "Sem escolha → o fluxo termina". Sem a chave, segue para `nada`, que é o passo de lista vazia.
- Correção: acrescentar `"sem escolha": "fim"`.

**M3. `fluxo/sa-status/painel/passos/mostrar.md:10-15`**: a ordem fixa das seções não tem "ELM a fazer".
- A seção é montada em `painel/passos/elm-a-fazer.md:11`, entra na sugestão (`sugestao.md:20`) e é prometida em `fluxo/travas.json` (`elm-pela-sa-elm`).
- Correção: "· publicação pendente · ELM a fazer · trava de artefato ·".

**M4. `README.md:227`**: `{"sabia": ">=2.1"}`.
- Não passa no pattern `^[0-9]+\.[0-9]+\.[0-9]+` (`schemas/toolkit.schema.json:322`).
- Correção: `{"sabia": "2.1.0"}`, como em `references/toolkits.md:154`.

**M5. `README.md:310`**: "o índice de toolkits não vem no Sabiá".
- O público vem (`cli/sabia.mjs:935`, `references/toolkits.md:197`, `toolkits/passos/indice.md:10`).
- Correção: "o índice público, com as receitas do ECC, vem no Sabiá; o da sua casa, configure com `sabia toolkits indice <url-git>`".

**M6. `README.md:114`**: a tabela de capacidade apresenta allow/ask/deny por comando e MCP, e "ELM pelas regras da `sa-elm.setup`".
- O gerador não escreve regra de comando nem de MCP. O Kiro leva só `tools`, e o opencode leva `task`, `skill` e `external_directory` (`cli/agentes.mjs:466-495`).
- `references/agentes.md:67-70` diz "Não há regras de permissão", e `harness-opencode.md:3-5` diz que shell e MCP ficam no padrão.
- `elm.regras` é descontinuada (`references/agentes.md:50`).
- [decidir] (a) dizer antes da tabela que são travas em texto no prompt e trocar allow/ask/deny por livre/com o "sim"/nunca; ou (b) tirar a tabela e apontar para o `agentes.md`. Nos dois casos, "ELM: escrita só com a prévia e o sim (`sa-elm.regras`)".

**M7. `README.md:266-267`**: "o gerador lista o que não tem tradução".
- Não existe essa lista em `cli/agentes.mjs`; é resto de quando havia permissões.
- Correção: "No opencode, shell e MCP ficam no padrão da ferramenta: ver `harness-opencode.md`".

**M8. `README.md:240`**: a `sa-elm.setup` produz "… a seção ELM do `sabia.md` e as regras dos agentes".
- Ela devolve só a chave `elm` e a seção (`fluxo/sa-elm/setup/passos/dados.md:12-18`, `configurar/passos/elm.md:11-12`).
- Correção: tirar "e as regras dos agentes". O resumo de `fluxo/sa-elm/setup/passos/dados.md:2` ("seção ELM e regras"), fora da minha área, tem o mesmo resto.

**M9. `fluxo/sa-setup/regras.md:31`**: "compiladas na pasta do usuário pelo `sabia instalar`".
- A compilação vai para `.agents/skills/` do projeto (`cli/sabia.mjs:565-571`, `README.md:200`).
- Correção: "compiladas em `.agents/skills/` do projeto pelo `sabia instalar` e pelo `sabia atualizar`".

**M10. Caminho antigo das skills de toolkit, `~/.sabia/toolkits/<toolkit>/<versão>/…`.**
- O CLI grava `skill://.agents/skills/<skill>/SKILL.md`, ou a pasta do alvo com `por-alvo` (`cli/sabia.mjs:1197`). O gerador imprime o mesmo caminho (`cli/agentes.mjs:211-217`), e `references/toolkits.md:217-223` descreve a cópia no projeto.
- `references/agentes.md:56` e `references/toolkits.md:194` → `skill://.agents/skills/<skill>/SKILL.md`.
- `references/toolkits.md:162` → `.sabia/toolkits/<nome>/`.
- `assets/steering/sabia.md:157` → `.agents/skills/<skill>/SKILL.md`.

**M11. `fluxo/sa-status/pendencias/passos/fechamento-pendente.md:10-13`**: o `sabia status` e o quadro mostram "esses itens" em "Aguardando encerramento".
- A lista inclui o `loop-<id>.json` que sobrou, mas `fechamentoDe` (`cli/status.mjs:245-255`) só confere a spec, a publicação e a worktree. Item só com o loop sobrando aparece como Concluída.
- [decidir] (a) texto: "mostram os da spec e os da worktree…; o loop que sobra só aparece aqui"; ou (b) incluir o loop em `fechamentoDe`.

**M12. Fluxo `toolkits` ausente do guia e do README.**
- `README.md:69` lista só `configurar` · `equipe` · `customizar`, e `skills/sabia/SKILL.md:166` também o omite. O fluxo existe em `fluxo/sa-setup/toolkits/toolkits.md`.
- O roteador não tem linha para "instalar o toolkit X".
- Correção: acrescentar `toolkits` nos dois, e no guia também "instalar, atualizar ou remover toolkit".

**M13. `branch_base` no sentido de toolkit base, no cartão W5.**
- `wizard.md:327`, `:332` e `:333`: "↳ customiza `<branch_base>` <versão>", "com a branch base também presente, `<branch_base>` fica fora".
- O alvo é o toolkit base (`customiza.toolkit`). O cartão T2 do mesmo arquivo usa `<base>`.
- Correção: `<base>`, e na linha 333 "com a base também presente, `<base>` fica fora".

## BAIXA

- **B1. `fluxo/commit-na-branch-base.md:60`**: "(chave `id no commit`)" → `id_no_commit` (`schemas/acordos.schema.json:69`).
- **B2. `painel/passos/topo-puxavel.md:2` e `:11`**: "reserva de capacidade no WIP" → "vaga no WIP". A reserva é a do atendimento. Em `skills/sabia/SKILL.md:88`, "dentro da reserva de capacidade reservada" → "dentro da reserva de capacidade".
- **B3. `README.md:69`**: "comandos, branch_base, formato" → "branch base".
- **B4. `skills/sabia/SKILL.md:190`**: `sustentacao/<pasta>/` → `sustentacao/<ID>-<slug>.md` (`fluxo/cadastro.md:38`). Falta também `historico-de-entregas.md`, que está em `README.md:208`.
- **B5. `README.md:223` e `references/toolkits.md:103`**: a lista de tipos desviáveis omite `RF` e `RNF`, desviáveis em `fluxo/tipos.json`. Acrescentar.
- **B6. `README.md:246-248`**: o "Catálogo fechado" omite `UC`, `MSG`, `RF` e `RNF`. Acrescentar.
- **B7. `template/sa-planejamento/sprint.md:45-46`**: "Conclusão: 4 de 6 linhas", mas a vazão soma 3 + 2 + 1 = 6 concluídas. Em `cli/metricas.mjs`, as duas contas usam as mesmas linhas fechadas. Correção: `Vazão: 3 (prevista 4) · desenvolvimento 2 · especificação 1 · atendimento 1 (fora da vazão)`.
- **B8. `references/agentes.md:53`**: `agente` em `passos[]` "gera aviso e é ignorado". `validarCfg` não avisa, e `resolverPassos` o ignora em silêncio. O aviso só existe para o `toolkit.json` (`cli/agentes.mjs:92`); quem tira a chave é o `sabia atualizar` (`:421-423`). Correção: "é ignorado, e o `sabia atualizar` o tira".
- **B9. `pendencias/passos/atribuicao-e-status.md:11`**: branch publicada com item `nova` ou `aceita` → `sa-desenvolver.iniciar`. O `iniciar` desvia `nova` para `sa-triar.triar` e só cita `aceita` sem branch publicada. [decidir] Sugestão: `nova` → `sa-triar.triar`; `aceita` → `sa-refinar.detalhar`.
- **B10. `pendencias/passos/publicacao-pendente.md:2`**: o resumo diz "→ especificador", e a linha 10 diz `desenvolvedor` ou `especificador`. Igualar o resumo.
- **B11. `situacao/passos/gravar.md:2,10-11`**: a lista do commit não cita o `sprint-<nn>.md`, que `devolver.md:16` altera. Acrescentar "as linhas do `sprint-<nn>.md`". Em `fluxo/sa-status/regras.md`, o mesmo na exceção da `situacao`; o resumo (linha 2) também omite o `perfil`.
- **B12. `fluxo/sa-setup/toolkits/toolkits.md:7`**: falta a chave para "'Cadastrar o índice' sozinho → fim" (`indice.md:18`). Correção: `"só cadastrar o índice": "fim"`.
- **B13. `references/toolkits.md:192`**: a resposta `as mesmas do sa-<outro>` não existe no cartão W6 (`wizard.md:415`). Tirar.
- **B14. `README.md:414-415`**: "por isso as permissões usam comandos simples". Não há mais permissões geradas (ver M6). Tirar a frase.

## Conferido, sem defeito
- Um script de leitura cruzou todo `skill.fluxo[.passo]` citado na área e todo destino de `saidas` dos 53 fluxos. Nenhum aponta para algo que não existe.
- Os quatro agentes que saíram só aparecem como aviso ou limpeza.
- `instalar` e `atualizar` estão descritos como na 3.0.3 no README, em `pre-checagem.md` e em `inicio.md`.
- Também batem com o CLI:
  - `perfil` (campos, opções e sugestão), `equipe`, `equipes adicionar` e `repos`;
  - `metricas` e os campos `historico.*`;
  - os padrões de alertas (1/7/3) e do disjuntor (`reprovacoes` 2, `paralelo` 1).

## O que li
- **Por inteiro:**
  - contrato §7 a §9; os três fluxos da área; `cadastro`, `commit-na-branch-base`, `entrada`, `tipos.json` e `travas.json`;
  - `skills/sa-setup` e `skills/sabia`; o `SKILL.md` de `sa-planejamento` e `sa-status`; `template/sa-planejamento`; os schemas, `README.md`, `plugin.json` e `mcp.json`;
  - no CLI, `agentes.mjs`, `status.mjs` e `loop.mjs`.
- **Quase inteiros:** `perfil.mjs`, `metricas.mjs` e `equipes.mjs`, com linhas longas cortadas na exibição.
- **Em partes:** `sabia.mjs` (instalar, atualizar, desinstalar, listar toolkits, cópia de toolkits, rota, equipe, perfil, repos, ajuda e opções).

## O que não conferi
- `repositorios.mjs`: só o uso que o `sabia.mjs` faz dele, não o código.
- Em `sabia.mjs`: o corpo de `toolkits instalar`, `atualizar` e `remover`, e o menu.
- O texto do README sobre as telas do painel (linhas 340 a 395): só contra a ajuda do CLI e o `git pull --rebase` de `acoes.mjs`, não contra `telas.mjs` e `kanban.mjs`.
- O comportamento real do Kiro, do opencode, do GitLab e do ELM.
- As skills compiladas: li só a fonte.

