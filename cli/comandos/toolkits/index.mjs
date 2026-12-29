// `sabia toolkits`: instalar, atualizar, remover, listar e o menu.
import fs from "node:fs";
import path from "node:path";
import { curto, lerInventario } from "../../instalacao/copias.mjs";
import { colunas, confirmar, ctx, qt } from "../contexto.mjs";
import { separarRef } from "../fontes.mjs";
import { diferencas, linhasDif } from "../plano.mjs";
import { cfgDoProjeto, conferirCopia, copiarParaProjeto, foraDoLugar, guardarCopia, manifestoDoCfgSeHouver, moverNoCfg, noProjeto, pastaReal, porNoCfg, tirarDoCfg, tirarDoProjeto } from "./copias.mjs";
import { detectadoEm } from "./deteccao.mjs";
import { apagarVersao, buscarToolkit, gravarToolkit, lerOrigem, manifestoTk, pastaTk, preparar, quemUsa, registrarUso, soltarVersao, versoesLocais } from "./guardados.mjs";
import { configurarIndice, ehUrl, entradasDosIndices, indices, lerIndice, maisNovas, pedirIndice, SEM_CONFIG, semIndice } from "./indices.mjs";
import { atualizarSabiaMd } from "./sabia-md.mjs";
import { pastasDasSkills } from "../../instalacao/pastas.mjs";

/** Grava o agentes.json e regenera; se o gerador recusa, o arquivo volta como estava. */
function aplicarNoProjeto(cfg, antes) {
  const f = cfgDoProjeto();
  fs.writeFileSync(f, JSON.stringify(cfg, null, 2) + "\n");
  let r;
  try {
    r = ctx.gerarAgentes({ projeto: process.cwd(), gravar: true });
  } catch (e) {
    fs.writeFileSync(f, antes);
    throw new Error(`o gerador recusou; agentes.json restaurado:\n${e.message}`);
  }
  atualizarSabiaMd(cfg, r.tabelaTipos);
  for (const a of r.avisos) ctx.tela.aviso(a);
}

const PRONTO = "Pronto: agentes e sabia.md atualizados. Confira o diff e faça o commit.";

/** Fora de um projeto, instalar só baixa: sem nome, a multisseleção do índice. */
async function instalarNaMaquina(nomes, opcoes) {
  const inv = lerInventario();
  let pedidos = nomes;
  if (!pedidos.length) {
    if (opcoes.sim || !ctx.interativo) throw new Error("diga o toolkit — use: sabia toolkits instalar <nome> -y (os nomes: sabia toolkits)");
    const todos = ctx.tela.esperar("lendo os índices de toolkits …", () => entradasDosIndices(opcoes), (l) => `${qt(l.length, "toolkit")} nos índices`);
    if (!todos.length) throw new Error(semIndice(opcoes));
    const livres = maisNovas(todos).filter((e) => !inv.toolkits[e.nome]);
    if (!livres.length) return ctx.tela.fechar("todos os toolkits dos índices já estão baixados");
    pedidos = await ctx.escolher({ mensagem: "Quais toolkits?", multi: true, minimo: 1,
      opcoes: livres.map((e) => ({ valor: e.nome, rotulo: e.nome, dica: [e.versao, e.descricao].filter(Boolean).join("  ") })) });
  }
  const itens = pedidos.map((p) => preparar(p, opcoes)).filter((x) => {
    if (x.b ? x.b.mudou : !fs.existsSync(path.join(pastaTk(x.nome, x.versao), "toolkit.json"))) return true;
    ctx.tela.ok(`${x.nome} ${x.versao} já está na máquina`);
    return false;
  });
  if (!itens.length) return ctx.tela.fechar("Nada a baixar.");
  ctx.tela.nota(colunas(itens.map((x) => [x.nome, x.versao])), "Baixar");
  await confirmar(opcoes, `Baixar ${qt(itens.length, "toolkit")}?`, true, `sabia toolkits instalar ${pedidos.join(" ")}`);
  for (const x of itens) { if (x.b) gravarToolkit(x.b); ctx.tela.passo(`${x.nome} ${x.versao} em ~/.sabia/toolkits`); }
  ctx.tela.fechar(`Pronto.\n   → na raiz do projeto: sabia toolkits instalar ${itens.map((x) => x.nome).join(" ")}`);
}

/** A origem gravada, no formato que a pessoa digita: `url@ref#subpasta`. */
const enderecoDaOrigem = ({ url, ref, subpasta }) => `${url}${ref ? `@${ref}` : ""}${subpasta ? `#${subpasta}` : ""}`;

/** Sem nome, no projeto: os toolkits já vêm com ele (o git traz .sabia/toolkits/ e .agents/skills/). O que perdeu
 * a cópia é trazido de novo, na mesma versão. */
async function restaurarDoProjeto(cfg, opcoes) {
  const nomes = Object.keys(cfg.toolkits || {}), fora = nomes.filter((n) => foraDoLugar(n, cfg.toolkits[n], cfg));
  if (!fora.length) return ctx.tela.fechar(nomes.length ? `Os toolkits deste projeto já estão nele (${nomes.join(", ")}): vêm com o git.` : "Este projeto não tem toolkit.");
  ctx.tela.passo(`Trazer para o projeto: ${fora.map((n) => `${n} ${cfg.toolkits[n].versao ?? ""}`.trim()).join(", ")}`);
  return instalarToolkits(fora.map((n) => {
    const t = cfg.toolkits[n], o = t.fonte ?? lerOrigem(n, t.versao) ?? {};
    return o.indice || !o.url ? `${n}@${t.versao}` : enderecoDaOrigem(o);
  }), opcoes);
}

/** `sabia toolkits instalar [nome[@versão]…]`: no projeto, baixa, liga e regenera; fora dele, só baixa. */
export async function instalarToolkits(nomes = [], opcoes = {}) {
  ctx.tela.abrir("sabia toolkits instalar");
  if (!nomes.length ? !noProjeto() : !nomes.every(ehUrl)) await pedirIndice(opcoes);
  if (!noProjeto()) return instalarNaMaquina(nomes, opcoes);
  const antes = fs.readFileSync(cfgDoProjeto(), "utf8"), cfg = JSON.parse(antes);
  if (!nomes.length) return restaurarDoProjeto(cfg, opcoes);
  const itens = ctx.tela.esperar("buscando as versões …", () => nomes.map((p) => ({ ...preparar(p, opcoes), fixada: !ehUrl(p) && Boolean(separarRef(p)[1]) })), (l) => `${qt(l.length, "toolkit")} conferido${l.length === 1 ? "" : "s"}`);
  const trocas = [], linhas = [];
  for (const x of itens) {
    const t = cfg.toolkits?.[x.nome];
    const familia = x.m.customiza?.toolkit ?? x.nome;
    // a customização é uma cópia modificada da base: as duas juntas no projeto dão skills e agentes repetidos
    const rival = Object.keys(cfg.toolkits || {}).find((n) => n !== x.nome && (manifestoDoCfgSeHouver(cfg, n)?.customiza?.toolkit ?? n) === familia);
    if (rival) throw new Error(`${x.nome} e ${rival} são versões do mesmo toolkit (base ${familia}); use um só: sabia toolkits remover ${rival}`);
    conferirCopia(cfg, x.nome, x.m);
    const noLugar = t && !foraDoLugar(x.nome, t, cfg);
    if (noLugar && t.versao === x.versao) { ctx.tela.ok(`${x.nome} ${x.versao} já está neste projeto`); continue; }
    if (noLugar && !x.fixada) { ctx.tela.aviso(`${x.nome} já está neste projeto na ${t.versao}: use sabia toolkits atualizar ${x.nome}`); continue; }
    if (!detectadoEm(x.m.deteccao).length) ctx.tela.aviso(`${x.nome}: a detecção do toolkit não casou com este projeto`);
    trocas.push({ ...x, de: t?.versao });
    linhas.push(t ? `${x.nome} ${t.versao} → ${x.versao}` : `${x.nome} ${x.versao}`);
  }
  if (!trocas.length) return ctx.tela.fechar("Nada a instalar.");
  ctx.tela.nota(linhas.join("\n"), "Instalar no projeto");
  await confirmar(opcoes, `Instalar ${qt(trocas.length, "toolkit")} e regenerar os agentes?`, true, `sabia toolkits instalar ${nomes.join(" ")}`);
  const velhas = [];
  const guarda = guardarCopia(trocas.map((x) => x.nome), trocas.map((x) => [x.m, manifestoDoCfgSeHouver(cfg, x.nome)]));
  try {
    for (const x of trocas) {
      const m0 = x.de ? manifestoDoCfgSeHouver(cfg, x.nome) ?? { skills: [] } : null;
      if (x.b) gravarToolkit(x.b);
      copiarParaProjeto(cfg, x.nome, x.versao);
      if (m0) { moverNoCfg(cfg, x.nome, m0, x.m); if (x.de !== x.versao) velhas.push([x.nome, x.de]); }
      else for (const l of porNoCfg(cfg, x.nome, x.m)) ctx.tela.passo(`${x.nome}: ${l}`);
    }
    aplicarNoProjeto(cfg, antes);
  } catch (e) { guarda.desfazer(); throw e; }
  guarda.descartar();
  for (const x of trocas) registrarUso(x.nome, x.versao);
  for (const [n, v] of velhas) soltarVersao(n, v);
  ctx.tela.fechar(PRONTO);
}

/** `sabia toolkits atualizar [nome…]`: leva os toolkits deste projeto à última versão, mantendo as ligações. */
export async function atualizarToolkits(nomes = [], opcoes = {}) {
  ctx.tela.abrir("sabia toolkits atualizar");
  if (!noProjeto()) throw new Error("rode na raiz do projeto: cada projeto tem as suas versões de toolkit");
  const antes = fs.readFileSync(cfgDoProjeto(), "utf8"), cfg = JSON.parse(antes);
  if (!nomes.length) nomes = Object.keys(cfg.toolkits || {}).filter((n) => cfg.toolkits[n].fonte);
  if (!nomes.length) return ctx.tela.fechar("este projeto não tem toolkit instalado — use: sabia toolkits instalar <nome>");
  for (const n of nomes) if (!cfg.toolkits?.[n]) throw new Error(`${n} não está neste projeto — use: sabia toolkits instalar ${n}`);
  if (nomes.some((n) => (cfg.toolkits[n].fonte ?? lerOrigem(n, cfg.toolkits[n].versao))?.indice)) await pedirIndice(opcoes);
  const buscados = ctx.tela.esperar("buscando as versões novas …", () => nomes.map((n) => {
    const t = cfg.toolkits[n], o = t.fonte ?? lerOrigem(n, t.versao) ?? {};
    const alvo = o.indice || !o.url ? n : enderecoDaOrigem(o);
    // o índice gravado na instalação vale enquanto estiver configurado; o que saiu (ou mudou de endereço) dá lugar aos de agora
    const indice = opcoes.indice || (typeof o.indice === "string" && (indices().includes(o.indice) || fs.existsSync(o.indice)) ? o.indice : undefined);
    return { n, de: t.versao, b: buscarToolkit(alvo, { ...opcoes, indice }) };
  }), (l) => `${qt(l.length, "toolkit")} conferido${l.length === 1 ? "" : "s"}`);
  // a mesma versão sem a cópia no projeto também entra: é trazida para ele
  const precisa = ({ n, b, de }) => b.m.versao !== de || b.mudou || foraDoLugar(n, cfg.toolkits[n], cfg);
  for (const x of buscados) if (!precisa(x)) ctx.tela.ok(`${x.n} já na última versão (${x.de})`);
  const novos = buscados.filter(precisa);
  for (const { n, b } of novos) conferirCopia(cfg, n, b.m);
  if (!novos.length) return ctx.tela.fechar("Nada a atualizar.");
  ctx.tela.nota(colunas(novos.map(({ n, b, de }) => {
    const dif = diferencas(pastaReal(n, cfg.toolkits[n]), b.pasta);  // sem a pasta antiga, tudo aparece como novo
    dif.removidos = dif.removidos.filter((f) => f !== ".origem.json");
    return [n, `${de} → ${b.m.versao}`, linhasDif(dif).join("; ")];
  })), "Atualizar");
  await confirmar(opcoes, `Atualizar ${qt(novos.length, "toolkit")} e regenerar os agentes?`, true, `sabia toolkits atualizar ${novos.map((x) => x.n).join(" ")}`);
  const guarda = guardarCopia(novos.map((x) => x.n), novos.map((x) => [x.b.m, manifestoDoCfgSeHouver(cfg, x.n)]));
  try {
    for (const { n, b } of novos) {
      const m0 = manifestoDoCfgSeHouver(cfg, n) ?? { skills: [] };
      gravarToolkit(b);
      copiarParaProjeto(cfg, n, b.m.versao);
      moverNoCfg(cfg, n, m0, b.m);
    }
    aplicarNoProjeto(cfg, antes);
  } catch (e) { guarda.desfazer(); throw e; }
  guarda.descartar();
  for (const { n, b, de } of novos) {
    registrarUso(n, b.m.versao);
    if (de !== b.m.versao) soltarVersao(n, de);
  }
  ctx.tela.fechar(PRONTO);
}

/** `sabia toolkits remover`: no projeto, desliga e regenera; a versão sai da máquina se nenhum outro projeto a usar. */
export async function removerToolkits(nomes = [], opcoes = {}) {
  ctx.tela.abrir("sabia toolkits remover");
  if (!noProjeto()) return removerDaMaquina(nomes, opcoes);
  const antes = fs.readFileSync(cfgDoProjeto(), "utf8"), cfg = JSON.parse(antes);
  const doProjeto = Object.keys(cfg.toolkits || {});
  if (!nomes.length) {
    if (!doProjeto.length) return ctx.tela.fechar("este projeto não tem toolkit instalado");
    if (opcoes.sim || !ctx.interativo) throw new Error("diga o toolkit — use: sabia toolkits remover <nome> -y");
    nomes = await ctx.escolher({ mensagem: "Quais remover deste projeto?", multi: true, minimo: 1, opcoes: doProjeto.map((n) => ({ valor: n, rotulo: n, dica: cfg.toolkits[n].versao ?? "" })) });
  }
  const saem = nomes.filter((n) => { if (doProjeto.includes(n)) return true; ctx.tela.ok(`${n} não está neste projeto`); return false; });
  if (!saem.length) return ctx.tela.fechar("Nada a remover.");
  const versoes = [];
  for (const n of saem) {
    const t = cfg.toolkits[n];
    ctx.tela.marca("✗", `${n} ${t.versao ?? ""} deste projeto`);
    const outros = t.versao ? quemUsa(n, t.versao).filter((p) => p !== process.cwd()) : [];
    if (t.fonte) {
      if (outros.length) ctx.tela.passo(`${n} ${t.versao} continua no cache: ${outros.map(curto).join(", ")}`); else if (fs.existsSync(pastaTk(n, t.versao))) ctx.tela.marca("✗", `~/.sabia/toolkits/${n}/${t.versao}`);
      ctx.tela.marca("✗", `${t.pasta} e as skills dele em ${pastasDasSkills(cfg).join(" e ")}/`);
      versoes.push([n, t.versao]);
    }
  }
  await confirmar(opcoes, `Remover ${qt(saem.length, "toolkit")} deste projeto?`, false, `sabia toolkits remover ${saem.join(" ")}`);
  const cfgAntes = JSON.parse(antes);
  for (const n of saem) tirarDoCfg(cfg, n);
  aplicarNoProjeto(cfg, antes);
  // a cópia sai depois de regenerar: os manifestos dela dizem que agentes e skills eram do toolkit
  for (const n of saem) tirarDoProjeto({ ...cfgAntes, toolkits: Object.fromEntries(Object.entries(cfgAntes.toolkits).filter(([k]) => k === n || !saem.includes(k))) }, n);
  for (const [n, v] of versoes) soltarVersao(n, v);
  ctx.tela.fechar(PRONTO);
}

/** Fora de um projeto: apaga as versões pedidas (`nome` são todas; `nome@versão`, uma), avisando quem ainda as usa. */
async function removerDaMaquina(nomes, opcoes) {
  const inv = lerInventario();
  if (!nomes.length) {
    if (!Object.keys(inv.toolkits).length) return ctx.tela.fechar("nenhum toolkit na máquina");
    if (opcoes.sim || !ctx.interativo) throw new Error("diga o toolkit — use: sabia toolkits remover <nome> -y");
    nomes = await ctx.escolher({ mensagem: "Quais remover?", multi: true, minimo: 1,
      opcoes: Object.keys(inv.toolkits).map((n) => ({ valor: n, rotulo: n, dica: versoesLocais(n).join(", ") })) });
  }
  const saem = nomes.flatMap((p) => { const [n, v] = separarRef(p); const vs = v ? versoesLocais(n).filter((x) => x === v) : versoesLocais(n); if (!vs.length) ctx.tela.ok(`${p} não está na máquina`); return vs.map((x) => [n, x]); });
  if (!saem.length) return ctx.tela.fechar("Nada a remover.");
  for (const [n, v] of saem) {
    ctx.tela.marca("✗", `~/.sabia/toolkits/${n}/${v}`);
    const usam = quemUsa(n, v);
    if (usam.length) ctx.tela.aviso(`${n} ${v} ainda é usado por: ${usam.map(curto).join(", ")}`);
  }
  await confirmar(opcoes, `Remover ${qt(saem.length, "versão").replace(/versãos/, "versões")} da máquina?`, false, `sabia toolkits remover ${nomes.join(" ")}`);
  for (const [n, v] of saem) apagarVersao(n, v);
  ctx.tela.fechar("Pronto.");
}

export function listarToolkits(opcoes = {}) {
  const inv = lerInventario();
  const projeto = path.join(process.cwd(), ".sabia", "config", "agentes.json");
  const doProjeto = fs.existsSync(projeto) ? JSON.parse(fs.readFileSync(projeto, "utf8")).toolkits || {} : {};
  // autor e customiza: do toolkit baixado (o toolkit.json) ou, sem ele, da entrada do índice
  const manifesto = (n) => { const v = versoesLocais(n).at(-1); return v ? manifestoTk(n, v) : {}; };
  const baixadas = (n) => versoesLocais(n).join(", ") || "—";
  const linhas = [], doIndice = {};
  if (!opcoes.indice && !indices().length && !opcoes.silencioso) console.error(`sabia: ${SEM_CONFIG}`);  // a lista segue com os instalados
  for (const i of opcoes.indice ? [opcoes.indice] : indices()) {
    try {
      for (const e of maisNovas(lerIndice(i))) {
        doIndice[e.nome] = e;
        linhas.push([e.nome, "", e.versao || "—", baixadas(e.nome), doProjeto[e.nome]?.versao || "—", e.descricao || ""]);
      }
    } catch (err) {
      // no menu, um aviso no quadro, só com a causa (o fatal do git); na lista, no stderr: o stdout do --json fica um JSON só
      if (opcoes.silencioso) ctx.tela.aviso(`índice ${i} fora do ar: ${(err.message.match(/fatal: (.*)$/m)?.[1] ?? err.message).trim()} — a lista segue sem ele`);
      else console.error(`sabia: índice ${i}: ${err.message}`);
    }
  }
  for (const n of Object.keys(inv.toolkits)) if (!linhas.some((l) => l[0] === n)) linhas.push([n, "", "—", baixadas(n), doProjeto[n]?.versao || "—", "(fora dos índices)"]);
  for (const l of linhas) {
    const a = manifesto(l[0]).autor ?? doIndice[l[0]]?.autor;
    l[1] = a ? `${a.nome} (${a.area})` : "—";
  }
  // a customização logo abaixo da base, com ↳ e de onde veio
  for (const l of [...linhas]) {
    const c = manifesto(l[0]).customiza ?? doIndice[l[0]]?.customiza;
    if (!c) continue;
    linhas.splice(linhas.indexOf(l), 1);
    const i = linhas.findIndex((b) => b[0] === c.toolkit);
    // só a primeira mudança (quem customizou), como resumo; a lista inteira está no toolkit.json
    l[5] = `customiza ${c.toolkit} ${c.versao}${c.mudancas?.length ? `: ${c.mudancas[0]}${c.mudancas.length > 1 ? "; …" : ""}` : ""}${l[5] ? " — " + l[5] : ""}`;
    l[0] = `↳ ${l[0]}`;
    linhas.splice(i < 0 ? linhas.length : i + 1, 0, l);
  }
  if (opcoes.json) {  // para o sa-status e para bots: um array só, sem cor; "—" vira null
    const v = (x) => (x === "—" || x === "" ? null : x);
    ctx.log(JSON.stringify(linhas.map(([rotulo, autor, indice, , projeto, descricao]) => {
      const nome = rotulo.replace(/^↳ /, "");
      // para o agente propor sem baixar nada: os tipos de projeto e se a detecção casa com o projeto aberto (do índice
      // ou, sem ela no índice, do toolkit baixado); null quando não há como saber ou fora de um projeto
      const m = manifesto(nome), e = doIndice[nome] ?? {}, det = e.deteccao ?? m.deteccao;
      const onde = noProjeto() && det?.arquivos?.length ? detectadoEm(det) : null;
      // as duas versões que importam: a mais recente nos índices e a do projeto; as baixadas são cache do CLI
      return { nome, autor: v(autor), mais_recente: v(indice), projeto: v(projeto), descricao: v(descricao),
        customiza: (m.customiza ?? e.customiza)?.toolkit ?? null,
        tipos_de_projeto: e["tipos-de-projeto"] ?? m["tipos-de-projeto"] ?? null,
        detectado: onde && onde.length > 0, ...(onde?.length && onde[0] !== "." ? { detectado_em: onde } : {}) };
    }), null, 2));
    return linhas;
  }
  if (opcoes.silencioso) return linhas;
  // no terminal, a descrição é cortada na largura da tela; em pipe ou arquivo, sai inteira
  const largura = process.stdout.columns;
  const corta = (s) => { const c = [...s]; return !largura || c.length <= largura ? s : c.slice(0, largura - 1).join("") + "…"; };
  ctx.log(colunas([["TOOLKIT", "AUTOR", "MAIS RECENTE", "NO PROJETO", "DESCRIÇÃO"], ...linhas.map((l) => [l[0], l[1], l[2], l[4], l[5]])]).split("\n").map(corta).join("\n"));
  return linhas;
}

/** `sabia toolkits` no terminal: a lista num quadro e o que fazer, no mesmo visual do instalar; cada ação chama o comando dela. */
export async function menuToolkits(opcoes = {}) {
  ctx.tela.abrir("sabia toolkits");
  const linhas = ctx.tela.esperar("lendo os índices de toolkits …", () => listarToolkits({ ...opcoes, silencioso: true }), (l) => `${qt(l.length, "toolkit")}`);
  const projeto = noProjeto();
  ctx.tela.nota(linhas.length ? colunas([["TOOLKIT", "MAIS RECENTE", "NO PROJETO"], ...linhas.map((l) => [l[0], l[2], l[4]])])
    : (indices().length || opcoes.indice ? "nenhum toolkit nos índices" : SEM_CONFIG), projeto ? "Toolkits · neste projeto" : "Toolkits · nesta máquina");
  const doProjeto = linhas.filter((l) => l[4] !== "—").map((l) => l[0].replace(/^↳ /, ""));
  const livres = linhas.filter((l) => l[2] !== "—" && l[4] === "—").map((l) => l[0].replace(/^↳ /, ""));
  const acoes = [
    ...(livres.length ? [{ valor: "instalar", rotulo: projeto ? "Instalar no projeto" : "Baixar para a máquina", dica: `${qt(livres.length, "toolkit")} disponível${livres.length === 1 ? "" : "is"}` }] : []),
    ...(projeto && doProjeto.length ? [{ valor: "atualizar", rotulo: "Atualizar os do projeto", dica: doProjeto.join(", ") }] : []),
    ...(projeto && doProjeto.length ? [{ valor: "remover", rotulo: "Remover do projeto", dica: "a versão sai da máquina se ninguém mais usar" }] : []),
    ...(projeto && Object.keys(cfgToolkitsSeHouver()).length ? [{ valor: "restaurar", rotulo: "Baixar os que o projeto usa", dica: "quem clonou o projeto" }] : []),
    { valor: "indice", rotulo: "Configurar o índice", dica: indices().length ? `${qt(indices().length, "índice")} configurado${indices().length === 1 ? "" : "s"}` : "nenhum configurado" },
    { valor: "sair", rotulo: "Sair" }];
  const acao = await ctx.escolherUm({ mensagem: "O que fazer?", opcoes: acoes });
  if (acao === "sair") return ctx.tela.fechar("Nada alterado.");
  if (acao === "indice") {
    const url = await ctx.perguntar("URL git ou pasta do índice de toolkits", "https://gitlab.suaempresa.com.br/time/toolkits.git");
    if (!url) return ctx.tela.fechar("Nada alterado.");
    configurarIndice([url], { silencioso: true });
    ctx.tela.ok(`Índice configurado: ${url}`);
    return menuToolkits(opcoes);  // a lista de novo, já com o índice novo, e o que fazer
  }
  if (acao === "restaurar") return instalarToolkits([], opcoes);
  if (acao === "atualizar") return atualizarToolkits([], opcoes);
  const lista = acao === "instalar" ? livres : doProjeto;
  const nomes = await ctx.escolher({ mensagem: acao === "instalar" ? "Quais toolkits?" : "Quais remover?", multi: true, minimo: 1,
    opcoes: lista.map((n) => { const l = linhas.find((x) => x[0].replace(/^↳ /, "") === n); return { valor: n, rotulo: n, dica: [l[2] !== "—" ? l[2] : "", l[5]].filter(Boolean).join("  ") }; }) });
  return acao === "instalar" ? instalarToolkits(nomes, opcoes) : removerToolkits(nomes, opcoes);
}

const cfgToolkitsSeHouver = () => (noProjeto() ? JSON.parse(fs.readFileSync(cfgDoProjeto(), "utf8")).toolkits || {} : {});

export const COMANDOS_TOOLKITS = {
  "toolkits listar": (_, o) => { listarToolkits(o); },
  "toolkits menu": (_, o) => menuToolkits(o),
  "toolkits instalar": instalarToolkits,
  "toolkits atualizar": atualizarToolkits,
  "toolkits remover": removerToolkits,
  "toolkits indice": (args) => configurarIndice(args),
};
