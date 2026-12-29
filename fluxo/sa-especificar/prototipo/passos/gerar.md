---
{"resumo": "Pedido para gerar: o sa-especificador escreve o protótipo em HTML com dado fictício a partir do documento do item e, com o Playwright, confere a navegação e captura as telas; os arquivos ficam soltos na pasta do protótipo, para o passo registrar."}
---
## Entrada

O pedido "gerar o protótipo de <id>" (ou "gera a v<N+1> com o ajuste"), o documento do item (no épico, o `pitch.md`, o `prd.md` e a ficha dele; na fatia e no bug, a ficha: o que a tela resolve, as regras, as EL e o Em aberto) e, no ajuste, o pedido do cliente registrado no Em
aberto.

## Faça

0. **Sem pedido de gerar** e sem arquivo novo na pasta → pergunte "gero o protótipo de <id>?" (com o Playwright
   ligado, ele confere e captura as telas). Não → passo `registrar`, que diz onde pôr os arquivos feitos fora.
   Com o pedido ou o "sim", **abra a tarefa**, pela regra do template `sa-planejamento/sprint.md`: na linha `<id> · prototipação` do
   ciclo, Responsável = quem faz o protótipo (o da linha; vazio, o usuário da sessão) e `iniciada_em` = hoje, só se vazios. A linha nasce se falta; sem
   sprint aberta, siga. Grave já, pelo passo `gravar` (commit `backlog: protótipo <id>`), e volte: o quadro mostra quem está com ele.
   **A base** não é de um item: sem linha no ciclo. Tire a casca e os exemplos do que o sistema já mostra (o código do front-end, o design
   system) e, no projeto novo, dos épicos e do que a pessoa disser.
1. **O que entra.** Liste as telas e o caminho entre elas, tirados do documento, e mostre antes de gerar: tela ·
   o que mostra · de onde veio (regra, EL, cenário). Tela sem fonte no documento fica fora, ou vira pergunta.
2. **Gerar.** Escreva na pasta do protótipo (a regra do fluxo: na fatia e no bug, `prototipos/` da pasta da fatia; no
   épico, `<planejamento>/prototipos/<id>-<slug>/`; a base, `<planejamento>/prototipos/base/`). O ponto de partida é a tela da versão aprovada do
   épico, se há; senão, a `casca.html` e o exemplo do mesmo tipo de tela da base, pelo `guia.md`: copie-os e mude só o que é do item. Os arquivos ficam soltos, fora de `v<N>/`: um `index.html` por protótipo, uma
   seção ou arquivo por tela, links entre as telas e CSS no próprio arquivo, com `<link rel="icon" href="data:,">` no
   `<head>` (sem ele, o navegador pede o `favicon.ico` e o console acusa um 404 que não é do protótipo); nada de
   framework, build nem recurso de rede. Só dado fictício, visivelmente de exemplo (nomes como "Cliente Exemplo", documentos com o
   formato certo e dígitos inválidos). No ajuste, parta da última `v<N>/` e mude só o que o cliente pediu.
3. **Conferir no navegador (com o Playwright ligado).** Sirva a pasta num endereço local (o MCP não abre `file://`):
   `npx -y http-server@14 <pasta do protótipo> -p 4791 -a 127.0.0.1 -c-1`, em segundo plano. Abra
   `http://127.0.0.1:4791/` (`browser_navigate`) e percorra cada tela pelo caminho do item 1: o `browser_snapshot` dá a
   `ref` de cada link e botão, e o `browser_click` age por ela (`target`). Anote link quebrado, erro no console
   (`browser_console_messages`), texto cortado e a tela em 1280 px e em 390 px de largura (`browser_resize`). Corrija e
   confira de novo. Tire uma captura por tela (`browser_take_screenshot`, na largura de 1280 px) com o `filename` pelo
   caminho a partir da raiz do projeto, `<pasta do protótipo>/<nn>-<tela>.png` — o nome sozinho cai na raiz do projeto.
   Pare o servidor no fim.
4. **Sem o Playwright:** só o HTML; diga como abrir (o `index.html` no navegador) e que a conferência é da pessoa.
5. Mostre a lista dos arquivos gerados e o resumo da conferência (✅ ou o que ficou, com a tela). O que vai ao cliente é
   o que a pessoa escolher entre o HTML e as capturas; o passo `registrar` faz deles a versão nova.

## Saída

A base → passo `gravar` (commit `base de protótipos`), e termine com o resumo. Item → passo `registrar`.

## Pare se

- O documento do item não diz o que a tela resolve → pergunte e pare até a resposta; nunca invente a tela.
- Dado que parece real (nome, documento, conta ou valor de cliente) no documento de origem: não o copie para o
  protótipo.
