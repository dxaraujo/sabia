---
{"fluxo": "prototipo", "dono": "sa-especificador",
 "quando": ["opcional, para dúvida grande de tela no shaping, no refinamento ou no PRD: gerar o protótipo em HTML (conferido e capturado pelo Playwright, se ligado), registrar a versão vN que o cliente vê (só dado fictício) e a resposta dele no documento do item; chamado pela sa-refinar.moldar, pela sa-refinar.detalhar, pela sa-prd.prd e pela sa-prd.mudanca, ou direto", "gerar o protótipo do ep-03", "gerar o protótipo da ft-031", "criar a base de protótipos", "gera a v2 com o ajuste do cliente", "tenho o protótipo do ep-03", "o cliente respondeu a v2", "o cliente aprovou o protótipo"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "nenhuma", "branch": "nao", "saidas": {"resposta do cliente a uma versão já registrada": "aprovacao", "arquivos já na pasta (feitos fora)": "registrar"}},
   {"id": "gerar", "saidas": {"a base de protótipos": "gravar", "o documento do item não diz o que a tela resolve": "fim"}},
   {"id": "registrar", "saidas": {"nenhum arquivo novo e nenhuma versão aguardando o cliente": "devolver", "dado real no protótipo": "fim"}},
   {"id": "aprovacao", "travas": ["aprovacao-do-cliente"], "saidas": {"ajuste com a versão nova já na pasta": "registrar", "aguardando: nada a gravar": "devolver"}},
   {"id": "gravar", "de": "commit-na-branch-base"},
   {"id": "devolver", "saidas": {"ajuste pedido e a pessoa quer gerar a versão nova agora": "gerar", "aprovado com regra nova da versão": "→ sa-refinar.detalhar", "aprovado e a EL muda num prd.md já aprovado": "→ sa-prd.mudanca"}}
 ]}
---
# Protótipo — a versão que o cliente vê

Opcional. Gera o protótipo em HTML a partir do documento do item (com o Playwright ligado, conferido no navegador e
capturado tela a tela) ou recebe o feito fora, e registra a versão `v<N>` que o cliente vê, um conjunto de arquivos só com dado fictício, em
`<pasta do protótipo>/v<N>/`, e grava a resposta do cliente no documento do item: o `pitch.md`
(épico em `a-moldar`), o `prd.md` (épico depois da decisão de investir) ou a ficha (fatia ou bug). Não condiciona o PRD: só a EL
depende dele.

## Entrada: desvios do fluxo

- sustentação → "o protótipo é de épico, fatia ou bug" ■

## Regras

- **A base e o da fatia.** `<planejamento>/prototipos/base/` é o ponto de partida de todos: a `casca.html` (cabeçalho, menu, cores, fontes e os
  componentes comuns, com o CSS no próprio arquivo), a pasta `exemplos/` (uma tela de cada tipo que o sistema tem: lista com filtro, formulário,
  detalhe, mensagem) e o `guia.md`, de uma página: quando usar cada exemplo, os textos padrão e o que não muda. Sem `v<N>/`, sem linha no
  ciclo e sem resposta do cliente. É opcional: sem ela, o fluxo gera do zero. O refinamento e a versão final da tela são da fatia, na pasta dela.
- **A pasta do protótipo.** Fatia ou bug: `prototipos/` dentro da pasta da spec —
  `.kiro/specs/<id em minúsculas>-<slug>/prototipos/` (Kiro) ou `openspec/changes/<id em minúsculas>-<slug>/prototipos/`
  (OpenSpec), pelo `formato_spec` do `agentes.json`; a pasta da spec que ainda não existe nasce aqui, só com
  `prototipos/`, e a `sa-desenvolver.iniciar` a reaproveita. As versões e as capturas do Playwright ficam
  ali como evidência da tela aprovada, e a branch da fatia as recebe no rebase. O `<slug>` é o da ficha (o mesmo da
  `sa-desenvolver.iniciar`), nunca um tirado do título: dois slugs fariam duas pastas da spec. Épico (pitch ou PRD), que ainda não tem
  spec: `<planejamento>/prototipos/<id>-<slug>/`. A fatia que nasce do épico cita a versão aprovada dele; só copia a tela que vai refinar.

- **A tarefa é própria.** A linha `<id> · prototipação` do ciclo tem responsável e datas dela, e pode ser de quem só faz o protótipo. O
  status do item não muda: quem o leva de `aceita` a `elegivel` é a especificação, que pode andar junto. No ELM, as horas vão na tarefa `ESP`.
- Só dado fictício. Nome, documento, conta ou valor de cliente real → não registra.
- Só arquivo (PDF, imagens, HTML, as capturas do Playwright), nunca link: o link muda depois da aprovação.
- **Uma aprovação só.** Na fatia e no bug, o "sim" da ficha (`sa-refinar.detalhar`) aprova junto os requisitos e o protótipo, e o item fica
  `elegivel`. A resposta do cliente, quando há, é registrada com a evidência; nunca deduzida de silêncio. A aprovação da equipe se grava como da
  equipe, nunca como do cliente.
