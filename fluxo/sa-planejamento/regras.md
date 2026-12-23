---
{"resumo": "Regras comuns aos fluxos da sa-planejamento: arquivos, regra de ouro, quem decide, previsão pela vazão e ELM fora do rito."}
---
# Regras comuns da `sa-planejamento`

Valem em todos os fluxos da skill.

- **Arquivos** em `<planejamento>/`, cada um pelo seu template:
  - `equipe.json`, validado pelo [equipe.schema.json](~/.sabia/framework/schemas/equipe.schema.json): o template `sa-planejamento/equipe.md`;
  - `acordos.json`, validado pelo [acordos.schema.json](~/.sabia/framework/schemas/acordos.schema.json): o template `sa-planejamento/acordos.md`;
  - `roadmap.md` (opcional): o template `sa-planejamento/roadmap.md`; os itens de cada release estão na coluna `release`
    do `backlog.md`; a previsão e o atraso de cada release saem de
    `npx sabia roadmap --json`, nunca do arquivo;
  - `cronograma.md`, só no escopo `fechado`: o template `sa-planejamento/cronograma.md`; quem o escreve é o
    `npx sabia cronograma`, nunca à mão;
  - `cobertura.md`, só no projeto que saiu da extração do Reversa: que regras do legado cada item cobre e as que não vão;
    nasce com o `npx sabia projeto`, e o `npx sabia reversa cobertura` o confere. Com ele vêm o `molde-migracao.md` (o template
    `sa-planejamento/molde-migracao.md`), o `confronto.md`, a pasta `provas/` (o template `sa-verificar/provas.md`) e dois que só o CLI
    escreve: o `mapa-migracao.md` e a foto `extracao.json`;
  - `atualizacao.md`, só na troca de versão do mesmo sistema: o template `sa-planejamento/atualizacao.md`, que traz também o
    `mapa-migracao.md` dela, com cenários no lugar das regras;
  - `kanban.md`, só no modo `kanban`: o template `sa-planejamento/kanban.md`; os três abaixo são só do `scrum`;
  - `sprints/<AAAA>/sprint-<nn>.md`: o template `sa-planejamento/sprint.md`;
  - `historico-de-entregas.md` (o que cada sprint entregou, escrito pela review): o template `sa-planejamento/historico-de-entregas.md`;
  - `regras-aprendidas.md` (as Regras aprendidas da equipe, escritas pela retrospectiva): o template `sa-planejamento/regras-aprendidas.md`.
- **Os arquivos da migração andam juntos.** Cada fato se escreve num lugar só, e os outros o leem:

  | Arquivo | Guarda | Quem escreve | Quem lê |
  |---|---|---|---|
  | extração do Reversa | as regras do legado | o Reversa, nunca o Sabiá | todos |
  | `extracao.json` | a foto dela, para achar o que mudou | o `sabia projeto` e o `reversa atualizar` | `projeto.refazer` |
  | `molde-migracao.md` | o grupo e a etapa de cada regra | `projeto.molde` | o mapa |
  | `confronto.md` | o que o sistema novo já faz | `projeto.confronto` | a cobertura e as fichas |
  | `cobertura.md` | o destino de cada regra e as perguntas | o `sabia projeto`; depois `refazer`, `sa-refinar.fatiar`, `sa-triar.triar`, `sa-desenvolver.encerrar` e a planilha | o mapa e as fichas |
  | `cronograma.md` | quando cada item entra | o `sabia cronograma` | o painel e a sprint |
  | `provas/<id>.md` | o que cada item provou | `sa-verificar.verificar` | o mapa e a virada |
  | `mapa-migracao.md` | a soma de todos, regra a regra | calculado em toda gravação | a virada, a planilha e a migração seguinte |

  `npx sabia reversa sincronia` confere uns com os outros e diz o que acertar. A pessoa acompanha na aba Migração do painel.
- **Sprint aberta** = o `sprint-<nn>.md` de maior chave (`<AAAA>/Sprint <nn>`). A sprint não tem campo de situação:
  deixa de ser a aberta quando a próxima é gravada. O andamento de cada linha vem do status do `backlog.md`.
- **Regra de ouro**: cada fluxo mostra a proposta na tela e só grava com o "ok". Ajuste → a proposta de novo.
- **Quem decide**: qualquer pessoa conduz. A ordem do backlog, a seleção, a meta e o "ok" da sprint são de quem tem
  `produto` no `equipe.json`. Sem a booleana: mostre a proposta, diga quem aprova (os nomes do `equipe.json`) e não
  grave; no reabastecimento da sprint, vale a anuência nomeada de quem tem `produto`.
- **Gravação**: todo estado e todo arquivo de planejamento vão direto na branch base, num commit pequeno de cada fluxo. Nada daqui vai por MR.
- **Página da cerimônia**: o `sabia painel` tem as páginas da Review e da Retrospectiva da sprint, no ⋯ ao lado do seletor Sprint do quadro (`--rede` dá o link ao
  time); a cerimônia começa no botão Iniciar, de quem abriu o painel. Cada pessoa entra com o nome; a cerimônia fica na página até o botão Publicar, que pede a mensagem do
  commit (já preenchida), grava a seção `## Retro` ou `## Review` do `sprint-<nn>.md` e faz o commit e o push na branch
  base. A seção guarda o ponto, quem levantou e quem votou (formato no template `sa-planejamento/sprint.md`); não há
  arquivo à parte, e fechar o comando sem publicar perde o que não foi publicado.
  A retrospectiva anda em etapas que só o apresentador libera, sem volta; o apresentador é quem abriu a página na
  máquina em que rodou o comando. Pontos: cada pessoa inclui e altera os seus, e só ela e o apresentador os veem.
  Agrupamento: os pontos ficam à vista e o apresentador junta os repetidos num item, com o título que escolher.
  Votação: cada um vota nos itens e só ele e o apresentador veem o voto. Ações: o resultado aparece e o time propõe
  ações, de um item ou gerais. Lições aprendidas: o apresentador marca Sim ou Não em cada lição do ciclo. Terminada a
  etapa, o que é dela não se altera mais; só o apresentador ainda inclui. Publica-se na última etapa.
  A review também anda em etapas do apresentador, com tudo à vista: o feedback de cada entrega (fatia, bug,
  atendimento e épico), depois as novas ideias e necessidades e, por fim, a repriorização do backlog. Nela só o
  apresentador registra (inclui, dizendo de quem é, altera e remove); os demais acompanham. Na repriorização, o
  apresentador que tem `produto` reordena os itens abertos e marca a cancelar o que ainda não está em andamento; o
  `backlog.md` só muda no Publicar, no mesmo commit do `sprint-<nn>.md`.
  Quem roda o comando é a pessoa, no terminal dela. O agente não levanta ponto nem prepara ponto de partida: quem
  inclui é quem está na página, com o próprio nome. Sem a página, o rito segue na conversa, no mesmo formato.
- **Previsão pela vazão**: linhas de desenvolvimento, especificação e prototipação concluídas por sprint, sem pontos. A meta é o compromisso; a
  seleção é previsão. Item previsto que não terminou não é falha: volta na virada do próximo planejamento.
- **Item maior que G** é épico: não entra como desenvolvimento; vai ao refinamento (`sa-refinar.moldar`).
- **ELM fora do rito**: com os itens de trabalho no ELM, a iteração (`sa-elm.iteracao`) e o cancelamento da
  tarefa do item que sai da sprint (`sa-elm.finalizar`) são só oferecidos. A resposta nunca trava o fluxo. Sem eles lá,
  nenhuma oferta aparece.
