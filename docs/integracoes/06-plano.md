# 06 — Plano em fatias pequenas

> Estado: feita (com o 02). O 02b pode refinar o impacto na carga.
> Ordem pensada para que cada fatia seja **útil sozinha** e reversível, e para que a troca de formato venha **depois** de o
> risco dela cair (fluxos que editam a tabela à mão, 05 §0.1).

| # | Fatia | Prova | `sabia atualizar` | Painel | Fluxos | sabia-app |
|---|---|---|---|---|---|---|
| I0 | **ADR nova** "estado do planejamento em JSON; Markdown gerado para leitura; vínculos externos genéricos" (emenda a ADR 0001) e as decisões do dono (lista abaixo) | a ADR aprovada | — | — | — | ADR espelho no app (formato da carga, `VINCULO_EXTERNO` sim/não, D12) |
| I1 | **Leitor único**: `lerBacklog(raiz, plan)` e `lerCiclo()` devolvendo objetos normalizados (motivo, rastro, depende, tags já parseados); os 13 `tabela(…,"id")` passam por ele. Sem mudar formato | todos os testes atuais verdes; a comparação pelas portas públicas (decisão 2 de `docs/revisao/decisoes.md`) sem diferença | nenhum | nenhum | nenhum | nenhum |
| I2 | **Ações como comando**: `npx sabia acao <tipo> --id … [--campo valor]` expõe o catálogo do painel (`cli/acoes/catalogo.mjs`); os fluxos passam a chamar a ação em vez de editar a tabela, um fluxo por vez, começando pelos de maior volume (cadastro, `sa-desenvolver.iniciar/encerrar`, `sa-planejamento.sprint`) | para cada fluxo migrado, o mesmo commit (diff idêntico) feito pelo fluxo antigo e pelo novo, num projeto de exemplo | nenhum | nenhum (já usa as ações) | **alto**: 57 arquivos que gravam; mede-se a queda de tokens | nenhum |
| I3 | **Registro de sistemas** `.sabia/config/integracoes.json` + `schemas/integracoes.schema.json`; o ELM descrito nele (tipos, papéis DEV/ESP/ATD/REV, `\d{1,12}`, título, importa_como). O CLI lê dele o que hoje é constante (`conferencia.mjs:228`, `novo-item.mjs:34`) | projeto com ELM: mesma conferência; projeto sem: nada muda | gera o registro a partir da chave `elm` + `pa_*.json` (só quando há `elm`) | rótulo "IB" e o padrão do campo vêm do registro | `sa-elm/setup` grava o registro | nada obrigatório (o app só guarda o que o agente informa, D7 de lá); opcional `SISTEMA_EXTERNO` se D12 = sim |
| I4 | **Vínculo genérico ainda em Markdown** (alternativa 0 do 05): `ib` e `Tarefas` passam a um formato `sistema:tipo:id[/papel][(pessoa)]` lido por um parser **no CLI** (`lerVinculos`) e gravado por `npx sabia vinculo gravar` | conversão ida e volta de todas as formas que os fluxos documentam (`DEV 123 · ESP 456 · ATD 789 · REV 321 (u)`); o `sabia entrada <n>` acha pelo id | conversor `ib`/`Tarefas` → vínculos; **pacote de exemplo novo com ELM** em `cli/atualizacao/exemplos/` | cartão, barra, timeline, novo item mostram vínculos com link (`padrao_url`) | `sa-elm/*` deixam de montar o texto; chamam `vinculo gravar` | **migration nova** `VINCULO_EXTERNO (ID_ITEM, ID_TAREFA?, CS_SISTEMA, CS_TIPO, TE_ID, TE_CHAVE, CS_PAPEL, ID_MEMBRO?, CS_SITUACAO, DT_VISTO)` com UK `(sistema,tipo,id)` parcial nos ativos; `TE_IB`/`TE_TAREFAS_ELM` viram derivados ou caem (precedente: `ITEM_REPOSITORIO`, V43). Se D12 = não, a carga re-serializa para as colunas atuais |
| I5 | **Serialização JSON contratada** e `juntarAcrescimos` provado para JSON (teste do caso A e B do 05 §0, com objetos de formas diferentes) | testes de rebase em repositório temporário | — | — | — | — |
| I6 | **Backlog em JSON** (`backlog.json` fonte + `backlog.md` gerado, marcado "gerado: não edite", ou só JSON — decisão D3) | `sabia planejamento conferir` igual; painel idêntico; leitura do backlog de outra equipe no remoto (`impedimentos.mjs:16`) | conversor `backlog.md` → `backlog.json`; a `obs` vira `eventos[]` + `nota` (o que não casa com convenção fica em `nota`, sem perda) | via `lerBacklog` (I1): nada | só os que ainda leem o arquivo diretamente | carga nova lê `backlog.json` (hoje `ProjetoLido.VERSAO = 3.9.2`); `eventos[]` → `EVENTO`; `relator`/`impedimento.por` já batem com o esquema |
| I7 | **Sprint e kanban em JSON** (cabeçalho, linhas com `id` de linha, review, retro; métricas continuam calculadas, não gravadas) | métricas idênticas (`sabia metricas`) antes e depois, nos 5 exemplos | conversor de `sprint-<nn>.md` e `kanban.md` | cerimônias (`painel/cerimonia/*`) passam a ler/gravar objetos | `sa-planejamento.*` | `SPRINT` (reserva/capacidade idênticas), `TAREFA`, `CERIMONIA`/`PONTO_CERIMONIA`/`VOTO_CERIMONIA`; `numeros` → `TE_NUMEROS` |
| I8 | **Histórico de entregas em JSON** + MR como vínculo (`gitlab`) | tela Entregas idêntica | conversor (o parser já existe: `entregasDoHistorico`) | tela Entregas | `sa-planejamento.review` passo `historico` | `ENTREGA` (grupo, título, frase, nota); MR do vínculo em vez de `TE_REFERENCIAS` |
| I9 | **Segundo adaptador real** (Jira ou GitLab Issues) só quando houver um projeto que precise; até lá, o registro tem um teste com sistema fictício | projeto de teste com dois sistemas | — | — | os textos de `sa-elm` que são genéricos sobem para um `sa-externo` (**hipótese** de nome) | — |
| I10 | `elm_login` → `contas{}` por pessoa; requisitos (DOORS) no mesmo modelo de vínculo com versão vista | — | conversor do `equipe.json` | — | `sa-elm.setup` | o app não guarda `elm_login` (D55 de lá): descartar ou `MEMBRO_CONTA_EXTERNA`; `CREDENCIAL.CS_SERVICO` é check fechado (nova migration por sistema) |

## Decisões que só o dono pode tomar

Ordenadas pelo que destrava mais. Recomendação entre parênteses.

- **D1.** A pessoa ainda edita o backlog e a sprint à mão no editor? (Se sim, a tabela continua fonte, ou o JSON é editável e conferido.)
- **D2.** Emendar a ADR 0001 ("tabelas em Markdown onde a pessoa edita").
- **D3.** Markdown gerado ao lado do JSON (alternativa 1) ou só JSON (alternativa 2)?
- **D4.** Vínculos dentro do item/linha ou num arquivo `vinculos.json` à parte?
- **D5.** Um objeto externo pode estar ligado a mais de um item (`compartilhavel`)?
- **D6.** Na troca de série (`virou <id>`), o vínculo vai para o item novo ou fica no cancelado?
- **D7.** O MR do GitLab entra como vínculo agora (I8) ou fica cravado?
- **D8.** Os requisitos (DOORS Next) entram no mesmo modelo de vínculo agora ou depois?
- **D9.** Fazer I2 (fluxos chamam ações do CLI) **antes** da troca de formato — é a recomendação; aceita o custo?
- **D10.** O `x-banco` (coluna do sabia-app no schema público) se estende aos schemas novos, ou o mapa vai para o sabia-app?
- **D11.** O JSON do Sabiá aceita os campos que só o app tem (`corrige`/`relacionado`, urgência negada, cor da sprint, data da resposta da meta) para ida e volta sem perda? (sim, opcionais)
- **D12.** O sabia-app ganha `VINCULO_EXTERNO` na mesma entrega do I4, ou a generalização fica só no Sabiá por ora? (na mesma entrega; senão a carga achata)
- **D13.** Fonte da verdade por campo com sistema externo: status e título do Sabiá para lá; descrição de lá para cá só na importação — confirmar como regra geral? (sim)
- **D14.** Escopo do registro de sistemas: por projeto (como o app, `IN_ITENS_NO_ELM`) ou por equipe (`por_equipe`, como o `pa`)? (por equipe, com padrão do projeto)
- **D15.** Começar já pelo I4 em Markdown (genérico sem trocar formato) e adiar I6-I8 até haver data para a migração ao sabia-app? (sim: menor risco, entrega o desacoplamento)

### Ajustes depois do 02b

- I4, I6, I7 e I8 incluem, na coluna sabia-app, **a versão nova da carga** (`ProjetoLido.VERSAO`, hoje `3.9.2`), porque a carga é
  única e só aceita uma versão exata.
- I4 no app: `sabia_informar_elm` → `sabia_informar_externo (sistema, tipo, id, papel)`; `PENDENCIA_ELM` → `PENDENCIA_EXTERNA`.
- **D16.** Os projetos que vão para o sabia-app em breve são carregados **antes** de qualquer mudança de formato no Sabiá? (sim: evita
  manter duas cargas)
- D15 sai reforçada: a carga já lê Markdown; o JSON (I6-I8) se paga só pelo ganho no próprio Sabiá.
