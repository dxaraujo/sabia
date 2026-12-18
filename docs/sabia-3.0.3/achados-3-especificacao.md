# Revisão da área de especificação do Sabiá (só leitura)

São 4 achados ALTA, 14 MÉDIA e 23 BAIXA. Nada foi editado e nenhum teste foi rodado. Caminhos relativos a `/Users/dxaraujo/Pessoal/sabia`.

Duas conferências foram executadas:
- **M9:** chamei `lerArquivoElm` de `cli/item.mjs`.
- **A2:** reproduzi a troca de branch num git de teste, no scratchpad.

O resto vem de leitura dos dois lados de cada referência.

## ALTA

**A1. [decidir] IA autopilot: o commit de adequação não tem como ser feito**
- **Onde:** `fluxo/sa-especificar/elm/passos/editar.md:32-36` e `elm/elm.md:68-70`.
- **Trecho:** "Faça a adequação primeiro, num commit só dela […] o subagente devolve a adequação e a mudança […] a sessão principal faz os dois commits".
- **Por quê:** o subagente não faz commit (`elm.md:65-67`) e edita o mesmo arquivo duas vezes. Na volta só existe o estado final, e o estado "só adequado" se perdeu. `aprovar.md:19-21` exige o diff contra `<commit da adequação>`. Acontece em todo `altera` cujo original está fora do modelo.
- **Correção:**
  - (a) Lançar `editar` duas vezes: adequação, conferência e commit `formata`; depois a mudança e o commit `edita`.
  - (b) Na IA autopilot, um commit só (`edita`), com a lista do que foi só forma, e a exceção escrita em `aprovar.md:19`.

**A2. [decidir] Sessão fora da branch base: `elm/` some antes do `editar`**
- **Onde:** `elm/elm.md:52-53` ("Sessão em outra branch → o passo `gravar` troca para a base") e `elm/passos/referencia.md:10-11` ("e volte aqui").
- **Por quê:** `fluxo/commit-na-branch-base.md:65` manda voltar à branch anterior depois de cada gravação. Os originais ficam commitados só na base e saem da árvore da branch `<id>`. `editar`, `conferir` e `aprovar` passam a trabalhar em arquivos ausentes, ou velhos se a branch já tinha feito rebase.
- **Correção:**
  - (a) Em `elm.md:52`: "Sessão em outra branch → no passo `pasta`, troque para a base com o sim (árvore limpa) e só volte no `devolver`; nas gravações deste fluxo, não vale o Voltar."
  - (b) Desvio na entrada: "sessão fora da branch base → troque antes".

**A3. Protótipo registrado fica sem commit enquanto o cliente não responde**
- **Onde:** `fluxo/sa-especificar/prototipo/passos/registrar.md:14-17,27`.
- **Trecho:** "O commit dos arquivos e do documento é o do passo `gravar`", mas a Saída vai ao passo `aprovacao`.
- **Por quê:** logo depois de registrar a v1, a resposta normal é "aguardando". Aí `aprovacao.md:28,35` e `prototipo.md:9` ("aguardando: nada a gravar" → `devolver`) terminam sem gravar. Ficam fora do commit a pasta `v<N>/`, o Em aberto e a linha da sprint.
- **Correção em `registrar.md:16-17`:** "Grave pelo commit direto na branch base (passo `gravar`, commit `<id> protótipo v<N>`), e volte aqui."

**A4. Publicação negada ou parcial não deixa `Publicação: pendente`**
- **Onde:** `fluxo/sa-elm/publicar/passos/publicar.md:30` ("`Publicação` continua `pendente`"), `marcar.md:11` ("mantenha `Publicação: pendente`") e `inicio.md:16` ("o archive já gravou `pendente`").
- **Por quê:**
  - `fluxo/sa-especificar/archive/passos/publicar.md:20-25` só grava `pendente` quando falta o sim dado ali, ou a booleana. Com o sim, chama a `sa-elm.publicar` sem gravar nada.
  - Se o segundo "sim" é negado, ou o ELM não está configurado, a linha nunca nasce. No `marcar`, "mantenha" supõe uma linha que não existe.
  - `template/sa-desenvolver/status.md:22` lê linha ausente como "nada a publicar", e o `fechamentoDe` de `cli/status.mjs` só acusa `pendente`. O item some da cobrança.
  - A volta pela `sa-especificar.elm` (`elm.md:6`) também depende da linha.
- **Correção:**
  - Em `archive/passos/publicar.md`, no fim do item 4: "Voltou sem `Publicação: publicada` gravada → item 5."
  - Em `marcar.md:11`, trocar "mantenha" por "grave".
  - Em `inicio.md:16`, trocar o parêntese por "(o archive grava `pendente` na volta)".

## MÉDIA

**M1. [decidir] Retomada sem saída correspondente**
- **Onde:** `elm/passos/pasta.md:15-17` manda para `baixar`, `conferir` ou "nada a fazer". A Saída (`:21`) e `elm.md:8` só têm `trava` como destino comum.
- **Por quê:** com o arquivo já editado ou já aprovado, o caminho passa por `editar`. Na IA autopilot, isso lança o subagente de novo.
- **Correção:**
  - (a) Incluir em `saidas` de `pasta`: `"todos editados, sem aprovação": "conferir"` e `"todos aprovados": "devolver"`.
  - (b) Em `editar`, pular o arquivo já editado ou aprovado.

**M2. Originais sem commit nunca ganham o commit de referência**
- **Onde:** `elm/passos/referencia.md:21` ("a próxima sessão retoma do passo `baixar`") e `pasta.md:15-16`.
- **Por quê:** `baixar.md:6` só recebe linhas "que ainda não têm arquivo em `elm/`", e `referencia.md:6` só os "que o passo `baixar` gravou agora". O arquivo que ficou no disco não entra em nenhum dos dois.
- **Correção:** em `baixar.md:6`, "…que ainda não têm arquivo em `elm/` ou commit de referência". Em `referencia.md:6`, "…gravou agora ou que estão sem commit".

**M3. [decidir] Pedido direto sem a linha Especificação na ficha**
- **Onde:** `elm.md:3` aceita "editar o elm/ da ft-031". `editar.md:6-7` e `elm.md:61` leem a linha Especificação.
- **Por quê:** só `sa-refinar.detalhar.elm:13-20` pergunta e grava essa linha. A fatia que nasce da `sa-refinar.fatiar` já tem artefatos afetados e não a tem. Nenhum desvio (`elm.md:33-39`) cobre o caso.
- **Correção:**
  - (a) Desvio "ficha sem a linha Especificação → `sa-refinar.detalhar`".
  - (b) Perguntar e gravar no passo `tarefa`.

**M4. "alterei" pela `sa-refinar.detalhar` não chega ao `sincronizar`**
- **Onde:** `detalhar.md:6` leva ao passo `elm`, que chama a `sa-especificar.elm`.
- **Por quê:** `fluxo/entrada.md:18` manda o fluxo chamado pular a `entrada` inteira, e a saída "alterei" → `sincronizar` só existe nela (`elm.md:6`). Seguindo a lista, chega a `editar` no manual, que repete "altere no DOORS" e termina. `detalhar/passos/elm.md:13-20` ainda perguntaria a autonomia de novo.
- **Correção em `detalhar/passos/elm.md`, antes do item 1:** "Na volta do 'alterei', pule as escolhas e chame a `sa-especificar.elm` a partir do passo `sincronizar`."

**M5. O prompt do agente ensina um comando que falha na primeira vez**
- **Onde:** `skills/sa-setup/assets/agents/sa-especificador.md:41-42`: `loop iniciar <id> --fluxo sa-especificar.elm --passo <passo>`.
- **Por quê:** sem `--autonomia`, `cli/loop.mjs:329-331` dá erro ("diga a autonomia de … na primeira vez"). O contrato 8.4 diz que a especificação sempre a passa, e `elm.md:73` está certo.
- **Correção:** acrescentar `--autonomia "IA autopilot"` e, no `editar`, `--subagente sa-especificar.elm.editar`.

**M6. [decidir] Subagente mudou outro arquivo: beco sem saída**
- **Onde:** `elm.md:69`: "Outro arquivo mudado → diga qual e não grave."
- **Por quê:** não há chave em `saidas` de `editar` (`elm.md:12`) nem item no Pare se (`editar.md:60-62`). O contrato 8.5 pede uma chave para cada parada.
- **Correção:** chave `"o subagente mudou arquivo fora do elm/ do item"` em `editar`, com destino `fim` ou `editar` (relançar), e a mesma condição no Pare se.

**M7. Aprovação do P.O. não é aceita na publicação**
- **Onde:** `fluxo/sa-elm/publicar/passos/fonte.md:12`: "o `verified` de quem tem `especificador`. Sem a aprovação → fora da prévia".
- **Por quê:** `elm/passos/aprovar.md:10` e a trava `aprovacao-no-documento` (`travas.json:14`) aceitam `especificador` ou `produto`.
- **Correção:** "de quem tem `especificador` ou `produto`". A mesma omissão está em `template/sa-elm/elm-arquivo.md:26`, `fluxo/sa-refinar/regras.md:15`, `sa-especificador.md:5` e, fora da área, `fluxo/sa-plano/plano/passos/texto-aprovado.md:11`.

**M8. Quem pode publicar diverge**
- **Onde:** `sa-elm/publicar/publicar.md:6` ("sem a booleana desenvolvedor nem especificador" → fim), `publicar/passos/inicio.md:20` e `archive/passos/publicar.md:18,22`.
- **Por quê:** `publicar/passos/inicio.md:13` e `cli/passo.mjs` (regra `publicar`) incluem `produto`.
- **Correção:** incluir `produto` nos três.

**M9. Aprovado sem conferir o DOORS aparece como não aprovado no painel**
- **Onde:** `elm/passos/conferir.md:29` e `template/sa-elm/elm-arquivo.md:28` gravam `{by, at, doors: nao-conferido}`.
- **Por quê:** a expressão de `lerArquivoElm` em `cli/item.mjs` exige `}` logo depois da data. Executado: sem `doors` devolve `aprovado`; com `doors`, `vigente`.
- **Correção:** aceitar `(?:\s*,[^}]*)?` antes do `\}`.

**M10. Manual: valor gravado e valor lido diferentes**
- **Onde:** `elm/passos/conferir.md:6` filtra por `**Publicado:** manual`.
- **Por quê:** `sincronizar.md:17` grava `publicado: manual <AAAA-MM-DD>` no frontmatter, o mesmo de `elm-arquivo.md:11`.
- **Correção:** usar `publicado: manual` no frontmatter, também no resumo de `sincronizar.md:2`.

**M11. [decidir] `sincronizar` grava o delta na branch base**
- **Onde:** `elm/passos/sincronizar.md:15-16,19`.
- **Por quê:** `commit-na-branch-base.md:9-10` e `fluxo/sa-desenvolver/regras.md:24-25` dizem que o delta vai só na branch `<id>`. Mas `fluxo/sa-plano/plano/passos/delta.md:20` conta com o delta já existente.
- **Correção:**
  - (a) Escrever a exceção em `commit-na-branch-base.md:9`.
  - (b) Tirar o item 3 de `sincronizar` e a linha 20 de `delta.md`: o plano já copia de `elm/`.

**M12. [decidir] Mudança do PRD não tem retomada**
- **Onde:** `fluxo/sa-prd/mudanca/mudanca.md:6,27` e `mudanca/passos/aprovar.md:23`.
- **Por quê:** sem o P.O. na sessão, o fluxo para depois de `versao`. A volta tem dois caminhos ruins:
  - Entrar de novo na `mudanca` roda `versao` outra vez e cria mais uma `v<N>`.
  - "aprovar o PRD do ep-nn" cai na `sa-prd.prd` (`prd.md:6`), que aprova e segue para `concluir`. O passo `fatias` nunca roda, e as fatias atingidas de um épico `fatiado` não são ajustadas.
- **Correção:**
  - (a) Saída na entrada da `mudanca`: "prd.md em mudança (Aprovado `—` e `v<N>` em Mudanças)" → `aprovar`, e o desvio da linha 27 só para o PRD que nunca foi aprovado.
  - (b) Em `sa-prd.prd.aprovar`, com `v2` ou maior, passar a `→ sa-prd.mudanca.fatias`.

**M13. [decidir] "Só o IB" cria também linha na sprint e tarefa**
- **Onde:** `fluxo/sa-triar/triar/passos/encaminhar.md:24`, `cadastrar/passos/seguir.md:15`, `sa-refinar/moldar/passos/seguir.md:18` e `ajustar/passos/seguir.md:12`.
- **Por quê:** a `sa-elm.item` não tem esse modo. Depois do `ib` vem `linha-no-sprint`, que acrescenta a linha e segue para `tarefa` (`item.md:7-9`). Isso contraria `sa-triar/regras.md:13`, que proíbe gravar na sprint. Além disso, `inicio.md:12` pergunta o trabalho.
- **Correção:**
  - (a) Em `ib`, a saída `"só o IB"` → `gravar-ids`.
  - (b) Tirar o "só o IB" das ofertas.

**M14. [decidir] Fatiar oferece um lote que não existe**
- **Onde:** `fluxo/sa-refinar/fatiar/passos/proximos.md:13-14`: IB em lote "das <n> fatias do <ep-nn>".
- **Por quê:** `sa-elm/item/passos/ib-em-lote.md:6,10` é só por pedido direto e lista todas as linhas sem `ib` da equipe.
- **Correção:** em `ib-em-lote.md`, aceitar a lista de ids de quem chamou; ou tirar a oferta do `proximos`.

## BAIXA

1. **[decidir] Onde ficam as regras do autopilot da especificação.** O contrato 8.3, `agentes-regras.md:31` e `skills/sabia/SKILL.md:126` falam em "regras da `sa-especificar`", mas não existe `fluxo/sa-especificar/regras.md`. Elas estão em `elm/elm.md:58-77`. Funciona, porque o compilador põe tudo no mesmo SKILL.md. Opções: criar o `regras.md`, ou dizer "regras do fluxo `sa-especificar.elm`".
2. **`elm.md:72`, "registra cada passo deste fluxo".** O contrato 9 exclui `entrada` e `gravar` do loop. Acrescentar "menos `entrada` e `gravar`; começa no `tarefa`".
3. **[decidir] Loop fora da IA autopilot.** `skills/sabia/SKILL.md:128` diz "em toda autonomia, a sessão registra cada passo". `elm.md:72` só manda registrar na IA autopilot.
4. **Loop órfão.** A mescla de um item `concluida` na IA autopilot recria o `loop-<id>.json` que o `encerrar` apagou, e ninguém o apaga. Em `elm/passos/devolver.md`: "item `concluida` → `npx sabia loop apagar <id>`".
5. **`elm.md:56` e `pasta.md:16`, "linha Aprovado" em arquivo de `elm/`.** `elm-arquivo.md:39` proíbe linha de aprovação. O certo é `verified`.
6. **`editar.md:27`, "a linha Ação diz exclui".** A ação mora nos artefatos afetados da ficha (`elm-arquivo.md:36`).
7. **`sa-elm/conferir`: chamada que não existe.** `conferir.md:3`, `inicio.md:8` e `artefatos.md:15` dizem que a `sa-especificar.elm` chama o fluxo, mas `elm.md:14` chama a `sa-elm.baixar`. [decidir] Tirar as menções ou trocar a chamada.
8. **`elm: false`.** `sa-setup/configurar/passos/elm.md:13` grava essa chave, mas `elm.md:38`, `detalhar/passos/elm.md:10` e `archive/passos/publicar.md:11` testam "sem a chave `elm`". Acrescentar "ou `elm: false`".
9. **`Publicação: …` escrito como texto corrido** em `archive/passos/publicar.md:14,23` e `sa-elm/publicar/passos/marcar.md:10`. O `status.md` guarda `| Publicação | … |` (`template:21`), e o CLI só lê a tabela.
10. **`sa-elm/publicar/passos/fonte.md:26-27`.** Manda gravar `publicada`, mas a saída vai a `devolver`, sem passar por `gravar`. [decidir] Tirar a gravação ou dar destino `marcar`.
11. **"elegíveis" no lugar de "prontas"** em `fatiar/passos/gravar.md:22` e `detalhar/passos/ficha.md:31`. As fatias nascem `aceita`, e o épico fica `fatiado`.
12. **`mudanca/passos/editar.md:10`.** Segue o `sa-prd.prd.validar`, que manda achado de negócio ao `esclarecer`, passo que a `mudanca` não tem. `entrevistar.md:3`, `reuniao.md:3` e `prototipo.md:3` dizem ser chamados por ela, sem nenhum `chama`. Acrescentar em `editar` o `chama` das três.
13. **`ajustar/passos/editar.md:13-14,18`.** A chave em `ajustar.md:11` cobre só "fatia já entregue", que a entrada nem aceita (`ajustar.md:25`). Falta o caso "fatia nova do épico". Trocar a chave por "cenário novo que vira item".
14. **[decidir] `git mv` de `elm/`** em `dividir.md:14` e `juntar.md:10-11`. A trava `elm-pelo-especificador` (`travas.json:16`) só admite a `sa-elm.publicar` fora da `sa-especificar.elm`. Incluir a exceção na trava é o menor ajuste.
15. **`git restore`.** `sa-especificador.md:49` proíbe, e `commit-na-branch-base.md:56` manda usar `git restore --staged`. Ressalvar o `--staged` no prompt; o `sa-desenvolvedor.md:53` tem o mesmo caso.
16. **`sa-triar/regras.md:13-14`, "só oferece ler o WI".** `encaminhar.md:23-25` oferece criar o IB e comentar.
17. **`sa-elm/regras/passos/escrita.md:12-14`.** A lista de subagentes omite a edição de `elm/`. "A IA autopilot anota `ELM a fazer`" deveria dizer "do desenvolvimento": na especificação a pessoa está presente e as ofertas são feitas.
18. **`REV` falta** em `sa-elm/regras/passos/ids.md:11` e `template/sa-planejamento/sprint.md:63`. `titulos.md:15-18` grava `REV <n> (<usuario>)` nessa coluna.
19. **`skills/sa-elm/references/mcp.md:53`.** A ordem de publicação omite RF e RNF. A do catálogo é MSG → GL → REG → UC → EL → HF → RF → RNF → ET.
20. **`references/pontos.md:36`.** Aponta a `sa-refinar.ajustar` para virar épico, mas quem faz isso é o passo `duvidas` da `sa-refinar.detalhar` (`duvidas.md:17`).
21. **Em aberto em formatos diferentes.** `entrevistar/passos/registrar.md:13` usa "ids de fatia", a ficha usa `esta fatia` (`ficha.md:89`) e o pitch aceita `investir`. `reuniao/passos/escrever.md:22` diz "como no documento" e mostra lista, mas o documento usa tabela.
22. **Nomes trocados.**
    - `template-msg.md:14` cita "REG (Lógica)", bloco que não existe. É a Ação (`template-reg.md:41`).
    - `tipos.json:2` e `ficha.md:88` dão o id provisório em maiúsculas, mas os arquivos usam `ep03-01`.
    - A descrição em `skills/sa-entrevistar/SKILL.md:3` omite a coluna "Por quê".
23. **`sa-elm/horas/passos/inicio.md:14`, "O resto → passo `perguntar`".** Sem chave em `horas.md:6`, o padrão leva a `direto`, que depois manda a `perguntar`. Acrescentar a chave.

## Vistos de passagem, fora da área
- **`cli/loop.mjs`, `fechar`:** fecha o passo aberto mais recente de qualquer fluxo. Com o desenvolvimento e a especificação do mesmo item abertos ao mesmo tempo, uma sessão pode fechar o passo da outra.
- **`sa-planejamento/inicial/passos/equipe.md:24`:** manda a `sa-elm.conferir` verificar o usuário de membros, modo que ela não tem.

## Autopilot de especificação, de ponta a ponta
- **Caminho simples** (sessão na base, originais já no modelo, pessoa presente): fecha. As opções e a chave de saída do loop em `elm.md:72-75` batem com o CLI.
- **Original fora do modelo:** quebra em A1.
- **Sessão em outra branch:** quebra em A2.
- **Retomada:** quebra em M1 e M2.
- **Pedido direto sem autonomia na ficha:** quebra em M3.
- **Subagente que mexe fora do escopo:** quebra em M6.
- **Sem a ferramenta de subagente:** a regra existe (`elm.md:77`) e não trava.

## O que li
- **Por inteiro:**
  - os seis fluxos, com os passos e as regras que existem; `tipos.json` (exceto o fim do `$comment`, cortado na exibição) e `travas.json`;
  - as referências de `sa-elm` e `sa-triar`, e os SKILL.md das seis skills;
  - os scripts da `sa-especificar`, os templates pedidos e o prompt do `sa-especificador`;
  - as seções 7 a 9 do contrato, `entrada.md`, `cadastro.md`, `commit-na-branch-base.md` e `cli/loop.mjs`.
- **Em parte, só para conferir alvos:** `sa-desenvolver`, `sa-plano`, `sa-setup`, `sa-status`, `sa-planejamento`, `cli/compilar.mjs`, `cli/item.mjs` e `cli/status.mjs`.

## O que não consegui conferir
- O comportamento real do MCP `elm`: schema do `pa`, parâmetros das tools e efeito do prefixo `[REV]`.
- O `openspec archive`.
- Como o Kiro e o opencode lançam o subagente na prática.

