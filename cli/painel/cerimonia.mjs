// A review e a retrospectiva do `sabia painel` (`/review/` e `/retrospectiva/`): a página da cerimônia, no tema do quadro Kanban. O time entra só com o nome; a
// cerimônia fica na memória do servidor, e o `sprint-<nn>.md` só muda no botão Publicar, que pede a mensagem, grava a
// seção `## Retro` (ou `## Review`) e faz o commit e o push na branch base. Quem levantou e quem votou vai na linha.
// A retrospectiva anda em etapas que só o apresentador (quem abriu, na máquina dele) libera: pontos (cada um vê só os
// seus), agrupamento, votação (cada um vê só o seu voto), ações e lições aprendidas. O que é oculto não sai do
// servidor: cada pessoa recebe a visão dela (`visaoDe`). A review também anda em etapas do apresentador, com tudo à
// vista: o feedback de cada entrega e, depois, as novas ideias e necessidades; nela, só o apresentador registra (inclui,
// altera e remove), e os demais acompanham. A última etapa dela é a repriorização do backlog: quem apresenta, com
// `produto`, reordena e marca itens a cancelar; o `backlog.md` só muda no Publicar, no mesmo commit, pelas regras do
// quadro Kanban (`acoes/`).
// O seletor Sprint do topo abre as sprints passadas só para leitura (`?sprint=<chave>`): o que a seção delas guarda.
// Quem sobe o servidor é o `servidor.mjs`; com --rede, o time abre o link da cerimônia pela rede local.
import fs from "node:fs";
import path from "node:path";
import { daPropriaPagina, lerCorpo, respostas } from "./http.mjs";
import { comFimDeLinha, lerSecao, lerTexto } from "../projeto/texto.mjs";
import { chaveDe, ETAPAS_DE, MODOS, nomeLimpo } from "./cerimonia/etapas.mjs";
import { acoesDoBacklog, comASecao, importarSecao } from "./cerimonia/secao.mjs";
import { cerimoniaDoProjeto, cerimoniaPassada, juntarLicoes } from "./cerimonia/dados.mjs";
import { aplicar, visaoDe } from "./cerimonia/regras.mjs";
import { publicar } from "./cerimonia/publicar.mjs";
import { paginaCerimonia, paginaInicio } from "./cerimonia/pagina.mjs";

/** A cerimônia dentro do painel (`/review/` e `/retrospectiva/`): nasce parada e só começa no POST iniciar, de quem
 *  abriu o painel, na máquina dele; aí lê a sprint e carrega o que a seção do .md já tem. `tratar(req, res, url,
 *  { local, token })` atende o pedido, com `url.pathname` já sem o prefixo: GET / (a página; com `?sprint=<chave>`, a
 *  de uma sprint passada, só para leitura, mesmo sem ter começado), /dados.json, /vivo?nome=<quem> (a visão da pessoa
 *  a cada mudança) e POST /iniciar e /acao (com o token que só a página conhece). */
export function ligarCerimonia({ projeto = ".", modo, exec, agora, usuario = null, equipe = null, base = "", telas: telasDoPainel = () => [] } = {}) {
  if (!MODOS[modo]) throw new Error(`cerimônia desconhecida: ${modo}`);
  const gerar = () => cerimoniaDoProjeto({ projeto, modo, exec, agora, usuario, equipe });
  let dados = null, estado = null;
  const md = () => path.join(projeto, dados.sprint.arquivo);
  // o backlog da repriorização (review): a lista de quando a página abriu, a nova ordem e os itens a cancelar
  const backlogNovo = () => ({ itens: dados.backlog, ordem: null, cancelar: {} });
  // a cerimônia fica na memória: o sprint-<nn>.md só muda no Publicar; `nao_publicado` diz à página se há o que publicar
  const marcar = () => { const t = lerTexto(md()); estado.nao_publicado = comASecao(dados, estado, t) !== t; return estado; };
  // quem está na página: cada um recebe a visão dele do estado (o que é oculto não sai daqui); `espera` é quem
  // aguarda o início
  const vivos = new Set(), espera = new Set(), quemE = (nome, local) => ({ chave: chaveDe(nomeLimpo(nome)) || null, apresentador: local });
  const avisar = () => { for (const v of vivos) v.res.write(`data: ${JSON.stringify(visaoDe(estado, v))}\n\n`); };
  function iniciar() {
    if (estado) return;
    dados = gerar();
    // de onde a cerimônia parte: o que já está na seção do sprint-<nn>.md; ponto novo, só quem está na página inclui
    const inicial = lerTexto(md()), novo = { versao: 1, modo, sprint: dados.sprint.chave, itens: importarSecao(dados, inicial) };
    // a cerimônia começa pela primeira etapa; a que já está no sprint-<nn>.md foi feita: abre na última, com tudo à vista
    // (a review publicada sem feedback nenhum tem só as linhas "sem feedback": vale a seção ter linha)
    const feita = modo === "retrospective" ? novo.itens.length > 0 : lerSecao(inicial, dados.secao).length > 0;
    novo.etapa = ETAPAS_DE[modo].at(feita ? -1 : 0).id;
    estado = novo;
    if (modo === "review") estado.backlog = backlogNovo();
    juntarLicoes(estado, dados.licoes);
    marcar();
    for (const r of espera) { r.write(`data: {"iniciada":true}\n\n`); r.end(); }
    espera.clear();
  }
  function iniciarDaqui(local) {
    if (!local) throw new Error("iniciar é de quem abriu o painel, na máquina dele");
    iniciar();
  }
  /** Uma ação da página: muda o estado e o manda a todos. → o que a página recebe, com a visão de quem pediu. */
  function mudar(acao, local) {
    if (!estado) throw new Error(`a ${MODOS[modo].titulo.toLowerCase()} ainda não começou`);
    const r = acao.tipo === "publicar" ? publicarDaqui(acao.mensagem, local) : void aplicar(estado, acao, dados, Date.now(), { apresentador: local });
    marcar();
    avisar();
    return { ...r, estado: visaoDe(estado, quemE(acao.nome, local)) };
  }
  function publicarDaqui(mensagem, local) {
    if (!local) throw new Error("publicar é de quem abriu a cerimônia, na máquina dela");
    const ultima = ETAPAS_DE[modo].at(-1);
    if (estado.etapa !== ultima.id) throw new Error(`a ${dados.titulo.toLowerCase()} é publicada na última etapa (${ultima.nome})`);
    // quem não pode fazer o commit (fora da equipe ou da branch base) ainda grava o arquivo
    const acoes = modo === "review" ? acoesDoBacklog(estado) : [];
    const r = dados.publicar.ok ? publicar(projeto, dados, estado, { exec, usuario, mensagem, acoes }) : gravarSemCommit();
    // o backlog.md mudou: a página passa a partir da ordem gravada
    if (acoes.length) { dados = gerar(); estado.backlog = backlogNovo(); }
    return r;
  }
  function gravarSemCommit() {
    const texto = fs.readFileSync(md(), "utf8");
    fs.writeFileSync(md(), comFimDeLinha(comASecao(dados, estado, lerTexto(md())), texto));
    return { commit: null, gravado: path.basename(dados.sprint.arquivo) };
  }
  function tratar(req, res, url, { local, token }) {
    const { fim, html, json } = respostas(res);
    if (req.method === "POST" && (url.pathname === "/acao" || url.pathname === "/iniciar")) {
      if (!daPropriaPagina(req, token)) return json(403, { erro: "pedido recusado" });
      const fazer = url.pathname === "/iniciar" ? () => iniciarDaqui(local) : (corpo) => mudar(JSON.parse(corpo), local);
      return lerCorpo(req, (corpo) => { try { json(200, { ok: true, ...fazer(corpo) }); } catch (e) { json(400, { erro: e.message }); } });
    }
    if (req.method !== "GET" && req.method !== "HEAD") return fim(405, "use GET");
    const semNome = () => visaoDe(estado, quemE(null, local));
    if (url.pathname === "/vivo") {
      res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store" });
      if (!estado) { res.write(": vivo\n\n"); espera.add(res); req.on("close", () => espera.delete(res)); return; }
      const v = { res, ...quemE(url.searchParams.get("nome"), local) };
      res.write(`data: ${JSON.stringify(visaoDe(estado, v))}\n\n`);
      vivos.add(v); req.on("close", () => vivos.delete(v));
      return;
    }
    const ehPagina = url.pathname === "/" || url.pathname === "/index.html", pedida = url.searchParams.get("sprint");
    if (!ehPagina && url.pathname !== "/dados.json") return fim(404, "não encontrado");
    let atuais;
    try { atuais = gerar(); } catch (e) {
      // sem sprint (ou sem backlog), a página diz o que falta
      return ehPagina ? html(paginaInicio({ modo, erro: e.message, token, projeto: path.basename(path.resolve(projeto)), telas: telasDoPainel(), base })) : json(200, { modo, iniciada: false, erro: e.message });
    }
    try {
      if (estado && ehPagina) dados = atuais;
      // ?sprint=<chave>: a sprint passada, só para leitura; a cerimônia em curso (a da sprint atual) não sai da memória
      if (pedida && pedida !== atuais.atual) {
        if (!atuais.sprints.some((s) => s.chave === pedida)) return fim(404, `não há a sprint ${pedida}`);
        const p = cerimoniaPassada({ projeto, modo, exec, agora, usuario, equipe, chave: pedida });
        return ehPagina ? html(paginaCerimonia(p.dados, p.estado, token, { telas: telasDoPainel(), base })) : json(200, { ...p.dados, estado: p.estado }, 2);
      }
      if (!estado) return ehPagina ? html(paginaInicio({ modo, dados: atuais, local, token, telas: telasDoPainel(), base })) : json(200, { ...atuais, iniciada: false, estado: null }, 2);
      if (!ehPagina) return json(200, { ...dados, iniciada: true, estado: semNome() }, 2);
      return html(paginaCerimonia(dados, semNome(), token, { local, telas: telasDoPainel(), base }));
    } catch (e) { return fim(500, `sabia painel: ${e.message}`); }
  }
  return { modo, caminho: MODOS[modo].caminho, titulo: MODOS[modo].titulo, tratar, iniciar, iniciada: () => !!estado };
}
