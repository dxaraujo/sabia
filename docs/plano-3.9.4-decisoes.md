# 3.9.4: as decisões do Daniel (29/12/2026)

- A 3.9.4 leva as cinco entregas de `docs/planejamento-da-migracao.md`, uma por commit na branch `v3.9.4` (worktree `~/Pessoal/sabia-394`).
- O cenário de `migration/parity_tests/` é copiado para o `.feature` da fatia, com os passos completos, o `@CT-nnn` e a tag de origem
  `@paridade:<arquivo>:<título>` (os espaços do título viram `_`).
- A fatia de especificação conta no cronograma com o mesmo peso das outras.
- O relatório para a direção sai sob pedido (comando e painel), e qualquer pessoa pode gerá-lo; sem rotina.
- No projeto já gravado antes da mudança, o agente pergunta e decide com quem está na sessão (refazer ou acrescentar).
- O limite de 2 a 5 releases continua valendo fora da migração; na migração, sem limite.
- O cenário da regra com decisão humana pendente entra no total do burn-up já; a pendência aparece à parte.
- O título e a funcionalidade do requisito vêm da extração (`requirements.md` da unit).
- O assunto de cada REG é o contexto, como no `sa-especificar.documentar`: o grupo de regras de uma mesma fatia; a unit é a funcionalidade
  do id (`REG-emprestimo-01`).
- Todos os requisitos nascem na montagem (R1). Na migração, toda fatia que toca o requisito o tem como `altera` nos Artefatos afetados
  (MODIFIED no delta); o `inclui` não é usado na migração. Muda o R5. A conferir na entrega 3: o `openspec archive` com MODIFIED de um
  requisito que ainda não está em `openspec/specs/` (se recusar, a montagem leva os requisitos também à spec base).
- Entrega 1, itens 1 e 4 (respostas de 29/12):
  - a extração dos testes (`EXTRACAO` de `cli/migracao/reversa.test.mjs`) é reescrita no formato do Reversa (Origem
    `_reversa_sdd/<unit>/requirements.md § seção`, regras com id nas units), e os testes mudam junto;
  - com `migration/`: a regra descartada sai da lista de regras e fica só em `descartadas` (texto e motivo, para o "Não vai"); a com
    decisão humana pendente fica e segura a fatia; a sem decisão sai, e o aviso "não decidiu N regras" continua, com os ids;
  - a Origem que só existe no catálogo da raiz: o catálogo serve de reserva para o texto, a confiança e a evidência (não é mais fonte de
    regras);
  - o id continua o da unit (`EMP-03`, `<unit>/Rn`), e o `BR-MIGRAR-nnn` fica como apelido.
- Entrega 1, perguntas com a `migration/` (resposta de 30/12): as perguntas do `<unit>/questions.md` saem; as perguntas vêm do
  `ambiguity_log.md` da `migration/` e da seção "Riscos e Lacunas" do `requirements.md` (o que só está lá vira pergunta).
- Entrega 2 (respostas de 30/12):
  - sem `migration/`, a montagem fica como hoje (molde, épicos por casa, tabela Itens);
  - o contexto do épico (BC-nn e nome) vai na Fonte da linha do rascunho; o schema não muda; unit em dois contextos: aviso, e o agente pergunta;
  - o pitch: o Problema sai do texto do contexto; cada risco vai só aos épicos cujas units ele cita;
  - o tipo da fatia (fundação, especificação, implementação, paridade): coluna nova no rascunho e campo novo na ficha, só na migração;
  - integração externa e sincronização com o legado: uma marca que o agente escreve na linha da fatia (das Bordas com o legado e do
    Backfill e delta); deixa a verificação reforçada e o tamanho G;
  - tamanho declarado diferente do calculado: aviso, e vale o declarado;
  - título com o prefixo das regras ou épico numerado: erro na montagem da migração; no projeto gravado, aviso na conferência;
  - tag `@paridade:<caminho em parity_tests/>:<título>`, com espaço, `:` e `@` do título trocados por `_`; nas extrações antigas, o id no
    título continua valendo;
  - o cenário de paridade não se divide: vai inteiro a uma fatia;
  - o cenário-meta dos negativos tem a tag `@meta` e não conta no tamanho;
  - fatia de especificação: o agente escolhe, na transição, uma por épico (quando várias fatias dependem dela) ou uma por fatia de
    implementação (quando só uma depende); a regra fica clara na skill;
  - "o fluxo" da regra sem cenário é a unit; tela sem layout é a que não tem os Componentes do design-system;
  - todo descarte ganha um cenário negativo numa fatia de paridade por épico; cada fatia de implementação lista no "Não implementar" as
    descartadas da unit dela; o "Não implementar" é um campo da ficha só na migração, e o `sabia atualizar` não mexe nas fichas antigas;
  - a troca: as seis fatias do plano (comparador e homologação são paridade; as outras, fundação; a Virada é a decisão de seguir), mais uma
    por passo do `cutover_plan.md`;
  - processo do escopo sem extração: a pergunta "nova extração ou fora" segura a release (muda a trava de que toda pergunta segura uma fatia);
  - no mapa, "Grupo e categoria" vira "Contexto" na migração; o projeto gravado com o molde, o agente pergunta e decide com quem está na sessão.
- Revisão das respostas (30/12), depois da conferência (`docs/plano-3.9.4-entrega-2-conferencia.md`):
  - o cenário não se divide: o que se divide é o `.feature` com muitos cenários, em mais de uma fatia quando passa de 12 (o G do item 15);
    cada cenário vai inteiro a uma fatia (substitui "o cenário de paridade não se divide" e o "dividido" do item 16/R10);
  - a fatia de especificação é uma por épico, como no D266 nº 5 (substitui "o agente escolhe");
  - só o código morto ganha cenário negativo, e as regras de código morto vão ao épico de paridade próprio, como no plano (:76, :122)
    (substitui "todo descarte, numa fatia de paridade por épico"); como reconhecer o código morto: a perguntar;
  - o "Não implementar" volta à ficha da migração de propósito (o `nao_implementar` do plano, :189), apesar da saída na 3.9.3;
  - `altera` em toda fatia: confirmado (depende do teste do `openspec archive`).
- Entrega 3 e o código morto (30/12):
  - o requisito nasce no oficial, `requisitos/<unit>/`, `em-analise`; com o `altera` em toda fatia, a montagem também o grava na spec base
    (`openspec/specs/<capability>/spec.md`), porque o `openspec archive` recusa o MODIFIED de requisito que não está nela (teste em
    `docs/plano-3.9.4-entregas-3-a-5-perguntas.md`);
  - o candidato a RNF fica numa tabela do `cobertura.md` (o descartado fica, com o motivo);
  - a 🟡 confirmada e a 🔴 respondida viram REG na hora da resposta, com a origem em `sources`;
  - a fatia P migrada segue a trilha `rapida` (proposal, delta e tasks), sem design: o R14 vale só para o design;
  - o código morto: o agente lê a Justificativa de cada `BR-DESCARTAR` e propõe; quem tem `produto` confirma.
- Entregas 4 e 5 (30/12):
  - o portão de cada release que não é a da troca: os cenários da release passando; os pré-requisitos, as releases de que ela depende;
    só a última usa o `cutover_plan.md`;
  - os riscos abertos e em mitigação do `risk_register.md` vão ao portão da última release;
  - no escopo `fechado`, o prazo de cada release é uma previsão calculada pelo que está dentro dela (fatias, épicos, sustentação, bugs):
    o fim estimado e o percentual; "atrasado" e "em risco" ficam no cabeçalho, pelo prazo do projeto;
  - a etapa "mais lenta que o normal" é a que passa do P85 do próprio histórico; sem histórico suficiente, a linha não aparece.
- Entrega 3, o levantamento (30/12; perguntas E3-A a E3-E em `docs/plano-3.9.4-entrega-3.md`):
  - E3-A: cada requisito da spec base leva os cenários de `parity_tests/` das suas regras (`regra.cenarios`); sem nenhum, o marcador do
    `passosDoOpenSpec` (`requisitos.mjs:679`); o `archive` recusa requisito sem cenário (OpenSpec 2.2.0);
  - E3-B: o título da REG é o título da fatia; as regras num bloco só, R1…Rn, com o texto inteiro; o especificador ajusta antes de aprovar;
  - E3-C: o "Já existe" vira uma REG por linha da tabela, com o título pelo texto da primeira regra;
  - E3-D: vale o R7 do plano: o "Já existe" sem "Aprovado por" nasce `em-analise`, com aviso; na migração, o template muda (sem "valem o dia
    e quem gravou" para o aprovador);
  - E3-E: no Kiro, a fatia P migrada faz a Quick Spec sem `design.md` (exceção nova à matriz de `sa-plano/plano/passos/escrever.md`).
- E3-F (30/12): a spec base nasce com os nomes de cenário que o delta vai usar (o `CT-nnn` que o `featureDaFatia` dá na fatia que leva a
  regra); o cenário da base que faltar no delta (o marcador do requisito sem cenário) o delta copia da base com o mesmo nome; o
  `requisitos delta` fora da migração não muda.
- E3-G (30/12, fato, não pergunta): pela decisão "o id continua o da unit, e o `BR-MIGRAR-nnn` fica como apelido" (acima, linha 24), o
  `featureDaFatia` acrescenta ao cenário copiado a tag com o id da unit de cada regra que ele cobre (`@EMP-01`), além da que veio; o delta
  casa pelo id da unit, que é o do `sources`.
- E4-A (30/12): a "dupla revisão" da `verificacao: reforçada` é a revisão do `sa-revisar` mais a `sa-verificar.revisao-humana`, que na
  reforçada é pedida (não só oferecida); na fatia de paridade, o lote de paridade próprio vale no lugar dela. O que falta (a segunda revisão,
  a homologação) sai 🔴 no fechamento e na pergunta do merge, sem travar, como hoje.
- Até onde seguir (30/12): sem parar até o fim da 3.9.5 (as skills), passando pelo fechamento da 3.9.4 (CHANGELOG, CI, merge, tag, push);
  a publicação no npm continua com o Daniel (avisar quando a 3.9.4 estiver pronta, sem esperar). Só parar para decisão que nenhum
  documento responde.
- Item 23 (fato, pelo próprio item): no burn-up por cenários, a dica do ponto diz "cenário/cenários", como a legenda (passo 7); fora da
  migração, "item" como hoje.
