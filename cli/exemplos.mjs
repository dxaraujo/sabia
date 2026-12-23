#!/usr/bin/env node
// Os seis projetos de exemplo: um por modo × escopo, o de várias equipes (`exemplos-varias.mjs`) e o de migração (`exemplos-migracao.mjs`), com cerca de quatro meses de uso do Sabiá: `node exemplos.mjs <pasta>
// [--hoje AAAA-MM-DD] [--sem-skills] [--forcar]`. Fica fora do pacote: serve para abrir o `sabia painel` e conferir os
// arquivos de cada tipo de projeto. O conteúdo está no `exemplos-dados.mjs`; aqui se simulam as datas (sempre a partir
// de `hoje`, com semente fixa) e se gravam os arquivos nos formatos dos templates. As métricas das sprints saem do
// `metricas.mjs`, o mesmo cálculo da `sabia metricas --md`. Cada projeto é um git com o `origin` num repositório local
// em `<pasta>/.remotos/`, para o painel poder gravar, e com a branch publicada de cada item em andamento.
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { EXEMPLOS } from "./exemplos-dados.mjs";
import { baseDe, cronogramaDoProjeto, escreverCronograma, planejar } from "./cronograma.mjs";
import { historicoDoBacklog } from "./exemplos-historico.mjs";
import { gerarMigracao } from "./exemplos-migracao.mjs";
import { gerarVarias } from "./exemplos-varias.mjs";
import { MINIMO, fluxoDe, metricasDoProjeto, secaoMetricas, semanaDe, sorteio } from "./metricas.mjs";
import { documentosDoProjeto } from "./documentos.mjs";
import { PLANEJAMENTO } from "./equipes.mjs";
import { statusDoProjeto, tabela, trabalhoDe } from "./status.mjs";

const AQUI = path.dirname(fileURLToPath(import.meta.url)), PLAN = PLANEJAMENTO;
const VERSAO = JSON.parse(fs.readFileSync(path.join(AQUI, "package.json"), "utf8")).version;
const SCHEMAS = "https://raw.githubusercontent.com/dxaraujo/sabia/main/schemas";
const mais = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const fimDeSemana = (d) => [0, 6].includes(new Date(d + "T00:00:00Z").getUTCDay());
/** `n` dias úteis depois de `d` (antes, com `n` negativo); com 0, o próprio dia. */
const uteis = (d, n) => { let x = d; for (let k = Math.abs(n); k > 0;) { x = mais(x, Math.sign(n)); if (!fimDeSemana(x)) k--; } return x; };
const slug = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").slice(0, 5).join("-");
const maiuscula = (t) => t[0].toUpperCase() + t.slice(1);
const linha = (...c) => `| ${c.map((x) => x ?? "").join(" | ")} |`.replace(/ {2,}\|/g, " |");
const grade = (cab, ls) => [linha(...cab), `|${cab.map(() => "---").join("|")}|`, ...ls.map((l) => linha(...l))].join("\n");
const n2 = (x) => String(x).padStart(2, "0");

/** Os comandos do `sabia.md`, pela stack de cada exemplo: [módulos, linhas de Comandos, linhas da Verificação]. */
const NPM = { deps: "npm --prefix frontend ci", comp: "npm --prefix frontend run build", teste: "npm --prefix frontend test", alvo: "npm --prefix frontend test -- {alvo}", lint: "npm --prefix frontend run lint", cob: "npm --prefix frontend run coverage · 80%", exec: "npm --prefix frontend start", url: "http://localhost:4200" };
const COMANDOS = {
  "scrum-aberto": { backend: { deps: "—", comp: "mvn -f backend/pom.xml compile", teste: "mvn -f backend/pom.xml test", alvo: "mvn -f backend/pom.xml test -Dtest={alvo}", lint: "mvn -f backend/pom.xml checkstyle:check", cob: "mvn -f backend/pom.xml verify · 80%", exec: "mvn -f backend/pom.xml spring-boot:run", url: "http://localhost:8080" }, frontend: NPM },
  "scrum-fechado": { backend: { deps: "—", comp: "backend/gradlew -p backend classes", teste: "backend/gradlew -p backend test", alvo: "backend/gradlew -p backend test --tests {alvo}", lint: "backend/gradlew -p backend ktlintCheck", cob: "backend/gradlew -p backend koverVerify · 80%", exec: "backend/gradlew -p backend bootRun", url: "http://localhost:8080" }, frontend: NPM },
  "kanban-aberto": { api: { deps: "dotnet restore api", comp: "dotnet build api", teste: "dotnet test api", alvo: "dotnet test api --filter {alvo}", lint: "dotnet format api --verify-no-changes", cob: "dotnet test api --collect \"XPlat Code Coverage\" · 80%", exec: "dotnet run --project api/src", url: "http://localhost:5000" }, frontend: NPM },
  "kanban-fechado": { ponto: { deps: "pip install -r requirements.txt", comp: "python -m compileall -q ponto", teste: "pytest", alvo: "pytest {alvo}", lint: "ruff check ponto", cob: "pytest --cov=ponto · 85%", exec: "python manage.py runserver", url: "http://localhost:8000" } },
};
const CATEGORIAS = { AT: "atendimento", IM: "implantação", BD: "banco de dados", IN: "infra", OP: "operação", EX: "apoio a outros times" };
const FEEDBACK = ["aprovou como está", "aprovou e pediu para divulgar aos usuários", "gostou do resultado e vai testar com a equipe", "aprovou; pediu o texto do aviso mais curto", "conferiu com um caso real e aprovou"];

/** A simulação do projeto: os itens com as datas, o status, os ids e as pessoas. Nada é gravado aqui. */
export function simular(E, hoje) {
  const rnd = sorteio(E.semente), ate = (n) => Math.floor(rnd() * n), KB = E.modo === "kanban", S = E.sigla;
  const semanas = E.vazao.length, inicio = mais(semanaDe(hoje), -7 * semanas);
  const pessoas = E.equipe.map((nome) => ({ nome, usuario: slug(nome).replace(/-/g, ".") }));
  // os papéis: P.O., especificador, três desenvolvedores e quem saiu do time
  const [po, esp, ...resto] = pessoas, devs = resto.slice(0, 3), saiu = resto[3];
  const nasce = (d) => (d < inicio ? inicio : d);
  const epicos = E.epicos.map((e, k) => ({ ...e, id: `${S}-ep-${n2(k + 1)}`, tipo: "épico", slug: slug(e.titulo), k }));
  const fatia = (f, ep, k) => ({ tipo: "fatia", titulo: f[0], efeito: f[1], dado: f[2], quando: f[3], entao: f[4], licao: f[5] ?? null, ep, reg: ep ? `REG-${S}-ep${n2(ep.k + 1)}-${n2(k + 1)}` : null });
  const bug = (b) => ({ tipo: "bug", titulo: b[0], efeito: b[1], passos: b[2], atual: b[3], esperado: b[4], ep: null });
  const daVez = epicos.slice(0, 4).flatMap((ep) => ep.fatias.map((f, k) => fatia(f, ep, k))), bugs = E.bugs.map(bug), soltas = E.soltas.map((f) => fatia(f, null, 0));
  // no escopo fechado, as fatias dos dois últimos épicos já existem, com o tamanho no lugar da lição
  const futuras = epicos.slice(4, 6).flatMap((ep) => (ep.fatias ?? []).map((f, k) => Object.assign(fatia(f, ep, k), { status: "aceita", tamanho: f[5], licao: null })));
  // a fila: as fatias na ordem dos épicos, com os cinco primeiros bugs no meio
  const fila = [...daVez];
  [6, 12, 22, 27, 30].forEach((pos, k) => fila.splice(pos, 0, bugs[k]));
  const total = E.vazao.reduce((a, b) => a + b, 0), feitos = fila.slice(0, total), abertos = fila.slice(total);
  // concluídos: o dia do fim dentro da semana, e para trás o desenvolvimento, a espera e a especificação
  const livre = new Map(devs.map((d) => [d.usuario, ""]));
  let k = 0;
  E.vazao.forEach((q, w) => {
    const seg = mais(inicio, 7 * w), diasDaSemana = Array.from({ length: q }, () => ate(5)).sort((a, b) => a - b);
    for (const d of diasDaSemana) {
      const u = feitos[k++], sorte = rnd();
      u.tamanho = u.tipo === "bug" ? (sorte < 0.7 ? "P" : "M") : sorte < 0.35 ? "P" : sorte < 0.8 ? "M" : "G";
      const dura = { P: 1, M: 2 + ate(2), G: 4 + ate(3) }[u.tamanho] + (rnd() < 0.1 ? 4 : 0);
      u.fim = mais(seg, d); u.ini = nasce(uteis(u.fim, -dura)); u.status = "concluida";
      if (u.tipo === "fatia") { u.espFim = nasce(uteis(u.ini, -ate(3))); u.espIni = nasce(uteis(u.espFim, -(1 + ate(2)))); }
      const dev = [...livre].sort((a, b) => a[1].localeCompare(b[1]))[0][0];
      livre.set(dev, u.fim); u.dev = dev; u.revisor = devs.find((x) => x.usuario !== dev).usuario;
    }
  });
  // em aberto: um acima do SLE, um com o MR aberto, um impedido, um elegível, um em especificação e um em prototipação
  const [velha, comMr, travada, pronta, emEsp, aceita] = abertos, ontem = uteis(hoje, -1);
  const comEsp = (u, fim, tam) => { u.tamanho = tam; u.espFim = fim; u.espIni = uteis(fim, -2); };
  velha.status = "em-andamento"; velha.ini = uteis(hoje, -11); velha.dev = devs[0].usuario; velha.fase = "implementando"; comEsp(velha, uteis(hoje, -12), "G");
  comMr.status = "em-andamento"; comMr.ini = uteis(hoje, -4); comMr.dev = devs[1].usuario; comMr.fase = "pr-aberto"; comEsp(comMr, uteis(hoje, -5), "M");
  travada.status = "impedida"; comEsp(travada, uteis(hoje, -9), "M"); travada.motivo = `ambiente de homologação sem acesso · por externo: infraestrutura · desde ${mais(hoje, -9)} · de elegivel`;
  pronta.status = "elegivel"; comEsp(pronta, uteis(hoje, -3), "P");
  emEsp.status = "aceita"; emEsp.tamanho = "M"; emEsp.espIni = ontem;
  aceita.status = "aceita"; aceita.tamanho = "M"; aceita.protoIni = ontem; aceita.protoQuem = devs[1].usuario;
  bugs[5].status = "em-andamento"; bugs[5].ini = ontem; bugs[5].dev = devs[2].usuario; bugs[5].tamanho = "P"; bugs[5].urgente = true;
  bugs[6].status = "nova"; soltas.forEach((s) => { s.status = "nova"; });
  // os épicos: a especificação antes da primeira fatia; a conclusão com a última
  for (const ep of epicos.slice(0, 4)) {
    const fs_ = daVez.filter((u) => u.ep === ep), primeira = fs_.map((u) => u.espIni).filter(Boolean).sort()[0];
    ep.fatiado = uteis(primeira, -2); ep.espIni = uteis(ep.fatiado, -6); ep.espFim = ep.fatiado; ep.investir = ep.espIni; ep.entrou = uteis(ep.espIni, -8);
    const fim = fs_.every((u) => u.fim) ? fs_.map((u) => u.fim).sort().at(-1) : null;
    ep.status = fim ? "concluido" : "fatiado"; ep.fim = fim;
    for (const u of fs_) u.entrou = ep.fatiado;
  }
  Object.assign(epicos[4], { status: "em-especificacao", entrou: uteis(hoje, -30), investir: uteis(hoje, -6), espIni: uteis(hoje, -6), espFim: null, fim: null });
  Object.assign(epicos[5], { status: "a-moldar", entrou: uteis(hoje, -25), fim: null });
  // o projeto de escopo fechado nasce planejado: os épicos e as fatias entram no primeiro dia
  if (E.escopo === "fechado") {
    for (const ep of epicos.slice(0, 6)) Object.assign(ep, { entrou: inicio, investir: inicio, espIni: inicio, espFim: inicio, fatiado: inicio, ...(ep.k > 3 ? { status: "fatiado" } : {}) });
    for (const u of [...daVez, ...futuras]) u.entrou = inicio;
  }
  const quandoCancela = uteis(mais(inicio, 7 * 8), -2);
  Object.assign(epicos[6], { status: "cancelado", entrou: uteis(quandoCancela, -12), fim: null, cancelado: quandoCancela, motivo: `não investir: o custo passa do ganho neste ano · desde ${quandoCancela}` });
  for (const b of bugs) b.entrou = b.ini ? nasce(uteis(b.ini, -1 - ate(2))) : ontem;
  soltas[0].entrou = uteis(mais(inicio, 7 * 14), -1); soltas[1].entrou = uteis(mais(inicio, 7 * 16), -1);
  const unidades = [...daVez, ...futuras, ...bugs, ...soltas].sort((a, b) => a.entrou.localeCompare(b.entrou));
  unidades.forEach((u, i) => { u.id = `${S}-ft-${String(i + 1).padStart(3, "0")}`; u.slug = slug(u.titulo); });
  // as precedências do plano; a do item que já começou só vale se quem ele espera tinha terminado
  const doPlano = [...daVez, ...futuras];
  for (const p of (E.precedencias ?? "").split(" ").filter(Boolean)) { const [n, ds] = p.split(":"), u = doPlano[n - 1]; u.deps = ds.split(",").map((d) => doPlano[d - 1]).filter((d) => !u.ini || (d.fim && d.fim <= u.ini)); }
  [...unidades].filter((u) => u.fim).sort((a, b) => a.fim.localeCompare(b.fim)).concat(comMr).forEach((u, i) => { u.mr = 12 + 2 * i; });
  // as fatias com status.md: a execução e a revisão
  for (const u of unidades) if (u.fim) { const v = [0, 0, 0, 1, 0, 1, 2][ate(7)]; Object.assign(u, { voltas: v, revHoras: 2 + ate(9) + 12 * v, revMin: ate(60), tentativas: 1 + (v ? 1 : 0), horas: { P: 1, M: 2, G: 4 }[u.tamanho] + ate(2), horasMin: ate(60) }); }
  // a sustentação: seis concluídas ao longo do período, uma em andamento e uma nova
  const serie = {};
  const sust = E.sustentacao.map(([cat, titulo, pedido, feito], i) => {
    const c = cat.toLowerCase(); serie[c] = (serie[c] ?? 0) + 1;
    const x = { tipo: "sustentação", cat, titulo, pedido, feito, id: `${S}-${c}-${String(serie[c]).padStart(3, "0")}`, slug: slug(titulo), dev: devs[i % 3].usuario };
    if (i < 6) { x.fim = mais(inicio, 7 * (1 + Math.round(i * 2.8)) + 2 + (i % 3)); x.ini = uteis(x.fim, -(1 + (i % 2))); x.status = "concluida"; x.entrou = uteis(x.ini, -2); }
    else if (i === 6) { x.ini = ontem; x.status = "em-andamento"; x.entrou = uteis(hoje, -3); }
    else { x.status = "nova"; x.dev = null; x.entrou = ontem; }
    return x;
  });
  // as sprints (scrum): oito fechadas e a aberta, de duas semanas, numeradas por ano
  const sprints = [];
  if (!KB) for (let i = 0; 2 * i < semanas; i++) {
    const ini = mais(inicio, 14 * i), ano = ini.slice(0, 4), nn = sprints.filter((s) => s.ano === ano).length + 1;
    sprints.push({ ano, nn, chave: `${ano}/Sprint ${n2(nn)}`, inicio: ini, fim: mais(ini, 13), aberta: mais(ini, 13) >= hoje, arquivo: `${PLAN}/sprints/${ano}/sprint-${n2(nn)}.md` });
  }
  // as releases: R1 com os dois primeiros épicos; R2 em curso; R3 com duas sub-releases
  const fimR1 = [epicos[0].fim, epicos[1].fim].sort().at(-1), fechouR1 = uteis(fimR1, 1), inicioR2 = mais(semanaDe(fechouR1), 7), fimR2 = mais(semanaDe(hoje), 7 * E.fimR2 + 4);
  const releases = [
    { nome: "R1", objetivos: E.releases[0], inicio, fim: mais(semanaDe(fechouR1), 4), concluida: fechouR1, itens: [epicos[0], epicos[1]] },
    { nome: "R2", depende: "R1", objetivos: E.releases[1], inicio: inicioR2, fim: fimR2, itens: [epicos[2], epicos[3]] },
    { nome: "R3", depende: "R2", objetivos: `${E.releases[2]} · ${E.releases[3]}`, inicio: mais(fimR2, 3), fim: mais(fimR2, 84) },
    { nome: "R3.1", dentro: "R3", objetivos: E.releases[2], inicio: mais(fimR2, 3), fim: mais(fimR2, 42), itens: [epicos[4]] },
    { nome: "R3.2", dentro: "R3", depende: "R3.1", objetivos: E.releases[3], inicio: mais(fimR2, 45), fim: mais(fimR2, 84), itens: [epicos[5]] }];
  // no escopo fechado, tudo o que se faz está numa release; no aberto, os bugs e os pedidos soltos ficam fora
  if (E.escopo === "fechado") { for (const b of bugs) (b.fim && b.fim <= fechouR1 ? releases[0] : releases[1]).itens.push(b); releases[3].itens.push(...soltas); }
  // a coluna `release` do backlog: a do épico e a de cada fatia dele
  for (const r of releases) for (const x of r.itens ?? []) { x.rel = r.nome; if (epicos.includes(x)) for (const u of unidades) if (u.ep === x) u.rel = r.nome; }
  // no escopo fechado as datas das releases são calculadas pelos itens: no arquivo só a conclusão
  if (E.escopo === "fechado") for (const r of releases) { delete r.inicio; delete r.fim; }
  return { E, KB, hoje, inicio, doPlano, semanas, po, esp, devs, saiu, pessoas, epicos, unidades, bugs, soltas, sust, sprints, releases };
}

/** As tarefas de cada item, uma por trabalho: [{ id, trabalho, quem, ini, fim }], na ordem do início. */
function tarefasDe(P) {
  const out = [];
  for (const e of P.epicos) if (e.espIni) out.push({ id: e.id, trabalho: "especificação", quem: P.esp.usuario, ini: e.espIni, fim: e.espFim });
  for (const u of P.unidades) {
    if (u.espIni) out.push({ id: u.id, trabalho: "especificação", quem: P.esp.usuario, ini: u.espIni, fim: u.espFim ?? null });
    if (u.protoIni) out.push({ id: u.id, trabalho: "prototipação", quem: u.protoQuem, ini: u.protoIni, fim: null });
    if (u.ini || u.status === "elegivel") out.push({ id: u.id, trabalho: "desenvolvimento", quem: u.dev ?? null, ini: u.ini ?? null, fim: u.fim ?? null });
  }
  for (const s of P.sust) if (s.ini) out.push({ id: s.id, trabalho: "atendimento", quem: s.dev, ini: s.ini, fim: s.fim ?? null });
  return out.sort((a, b) => (a.ini ?? "9").localeCompare(b.ini ?? "9") || a.id.localeCompare(b.id));
}
const CAB_ITENS = ["Item", "Trabalho", "Responsável", "Tarefas", "iniciada_em", "concluida_em"];
const linhaDeTarefa = (t, fim = t.fim) => [t.id, t.trabalho, t.quem ?? "—", "", t.ini, fim];

function backlogMd(P) {
  const { po, esp } = P, obs = (...x) => x.filter(Boolean).join(" · ");
  const ideia = (u) => { const s = P.sprints.filter((x) => !x.aberta && x.inicio <= u.entrou).at(-1); return s ? `origem review ${s.chave}` : null; };
  const doItem = (u) => {
    const triado = u.status !== "nova", quem = u.urgente ? "urgente: o erro atinge quem usa hoje" : null;
    return [u.id, u.titulo, u.tipo, u.status, u.urgente ? "crítica" : "", u.tamanho, u.dev, u.ep?.id, u.rel, (u.deps ?? []).map((d) => d.id).join(", "), u.tipo === "bug" ? "externo: suporte" : po.usuario, "", u.ep?.tag ?? (u.tipo === "bug" ? "correcao" : ""), u.motivo,
      obs(quem, P.soltas[0] === u ? `falta: quem aprova o texto · para ${po.usuario}` : null, P.soltas.includes(u) ? ideia(u) : null, `cadastro por ${u.ep ? esp.usuario : po.usuario} em ${u.entrou}`, triado && `triagem por ${esp.usuario} em ${u.entrou}`,
        u.espFim && `refinamento por ${esp.usuario} em ${u.espFim}`, u.liberada), u.entrou, u.fim];
  };
  const doEpico = (e) => [e.id, e.titulo, "épico", e.status, "", "", e.espIni ? esp.usuario : "", "", e.rel, "", po.usuario, "", e.tag, e.motivo, obs(`cadastro por ${po.usuario} em ${e.entrou}`, e.investir && `refinamento por ${esp.usuario} em ${e.investir}`), e.entrou, e.fim];
  const doSust = (s) => [s.id, s.titulo, "sustentação", s.status, "", "", s.dev, "", "", "", "externo: atendimento", "", CATEGORIAS[s.cat].split(" ")[0].normalize("NFD").replace(/[\u0300-\u036f]/g, ""), "", obs(`cadastro por ${po.usuario} em ${s.entrou}`), s.entrou, s.fim];
  // a ordem é a prioridade: o urgente, o que anda, o que vem depois; os terminados ficam no fim, do mais novo ao mais antigo
  const PESO = { "em-andamento": 1, impedida: 2, elegivel: 3, aceita: 4, nova: 6 }, abertas = P.unidades.filter((u) => !u.fim).sort((a, b) => (b.urgente ? 1 : 0) - (a.urgente ? 1 : 0) || PESO[a.status] - PESO[b.status] || a.id.localeCompare(b.id));
  const cabeca = abertas.filter((u) => PESO[u.status] < 5), cauda = abertas.filter((u) => PESO[u.status] >= 5);
  const fechados = [...P.unidades.filter((u) => u.fim).map((u) => [u.fim, doItem(u)]), ...P.epicos.filter((e) => e.fim).map((e) => [e.fim, doEpico(e)]), ...P.sust.filter((s) => s.fim).map((s) => [s.fim, doSust(s)])].sort((a, b) => b[0].localeCompare(a[0])).map((x) => x[1]);
  return `# Backlog\n\n${grade(["id", "título", "tipo", "status", "prioridade", "tamanho", "responsável", "pai", "release", "depende de", "relator", "ib", "tags", "motivo", "obs", "entrou_em", "concluida_em"], [
    ...cabeca.map(doItem), ...P.epicos.slice(3, 5).map(doEpico), ...P.sust.filter((s) => !s.fim).map(doSust), ...cauda.map(doItem), doEpico(P.epicos[5]), ...fechados, doEpico(P.epicos[6])])}\n`;
}

const acordosDe = (E, P) => ({
  $schema: `${SCHEMAS}/acordos.schema.json`, modo: E.modo, escopo: E.escopo, ...(E.meta ? { meta: E.meta, prazo: mais(P.hoje, E.prazoEm), vazao_inicial: E.vazaoInicial, dias_por_tamanho: { P: 1, M: 3, G: 5 } } : {}), ...(P.KB ? {} : { timebox_semanas: 2 }),
  wip: { aceita: 8, elegivel: 5, "em-andamento": 3, "em-revisao": 2 }, sle: { percentual: 85, dias: 10 },
  ...(E.aPartirDe ? { previsao: { a_partir_de: mais(P.inicio, 7 * E.aPartirDe) } } : {}),
  alertas: { mr_parado_dias: 1, impedimento_dias: 7 }, ...(P.KB ? {} : { reserva_capacidade_pct: 20 }),
  tamanhos: { P: "até 1 dia", M: "2–3 dias", G: "4–6 dias" },
  dod: ["CI verde", "aprovação de desenvolvedor ≠ autor (recomendada, não obrigatória)", "Evidência no MR", "Artefatos afetados no MR", "Lições aprendidas no status.md"],
  classes_de_servico: { urgente: "erro que impede o uso ou causa prejuízo a quem usa", urgente_passa_wip: true },
  disjuntor: { tentativas: 3, horas: 4, reprovacoes: 2, paralelo: 1 }, id_no_commit: false, ct_no_teste: true });

/** A linha de base: o plano como a equipe o fez no primeiro dia, com a vazão estimada e nada concluído. */
function planoInicial(P) {
  const itens = P.doPlano.map((u) => ({ id: u.id, titulo: u.titulo, tipo: "fatia", status: "aceita", tamanho: u.tamanho, pai: null, release: u.rel, depende: (u.deps ?? []).map((d) => d.id) }));
  const plano = planejar({ itens, ciclos: P.KB ? [{ kanban: true, itens: [] }] : [{ ...P.sprints[0], itens: [] }], hoje: P.inicio, releases: P.releases.filter((r) => r.itens).map((r) => r.nome), acordos: { vazao_inicial: P.E.vazaoInicial, dias_por_tamanho: { P: 1, M: 3, G: 5 } } });
  return escreverCronograma(plano.periodos, baseDe(plano, { hoje: P.inicio }));
}

function equipeDe(P) {
  const m = (p, desenvolvedor, especificador, produto, horas_semana, ausencias = [], ativo = true) => ({ nome: p.nome, usuario: p.usuario, desenvolvedor, especificador, produto, horas_semana, ausencias, ativo });
  const [a, b, c] = P.devs, fora = uteis(P.hoje, 4), antes = mais(P.inicio, 7 * 5);
  return { $schema: `${SCHEMAS}/equipe.schema.json`, membros: [m(P.po, false, false, true, 20), m(P.esp, false, true, false, 30, [{ inicio: antes, fim: mais(antes, 4) }]), m(a, true, false, false, 40), m(b, true, false, false, 40, [{ inicio: fora, fim: uteis(fora, 4) }]), m(c, true, true, false, 40), m(P.saiu, true, false, false, 40, [], false)] };
}

const roadmapMd = (P) => `# Roadmap\n\n${P.releases.map((r) => `## ${r.nome}\n\n${grade(["Campo", "Valor"], [...(r.dentro ? [["Dentro de", r.dentro]] : []), ["Objetivos", r.objetivos], ...(r.depende ? [["Depende de", r.depende]] : []), ...(r.inicio ? [["Início", r.inicio], ["Fim", r.fim]] : []), ["Concluída em", r.concluida]])}`).join("\n\n")}\n`;

const DECISOES = "| D-nn | Decisão | Por quê | Quem | Quando | Fonte |\n|---|---|---|---|---|---|", EM_ABERTO = "| Pergunta | Para quem | Bloqueia |\n|---|---|---|";

function fichaMd(P, u) {
  const refinada = Boolean(u.espFim) || (u.tipo === "bug" && u.status !== "nova"), aprovada = refinada ? `${P.po.usuario} · ${u.espFim ?? u.entrou}` : "—";
  const pedido = u.tipo === "bug" ? `**Passos:** ${u.passos} · **Atual:** ${u.atual} · **Esperado:** ${u.esperado} · **Reproduzido:** ${u.status === "nova" ? "não" : "sim"}` : `${maiuscula(u.efeito)}.${u.ep ? ` Parte do épico ${u.ep.id} · ${u.ep.titulo}.` : ""}\n**Quem pediu:** ${P.po.nome}`;
  const cenario = u.tipo === "bug" ? `**CT-01 · ${maiuscula(u.efeito)}**\nDado o ambiente do erro relatado\nQuando se faz: ${u.passos}\nEntão ${u.esperado}` : `**CT-01 · ${u.titulo}**\nDado ${u.dado}\nQuando ${u.quando}\nEntão ${u.entao}`;
  const comReg = u.tipo === "fatia" && refinada && u.ep, grande = u.tamanho === "M" || u.tamanho === "G";
  // só as seções do tamanho do item, e nenhuma vazia
  const secoes = [["Pedido", pedido], ["Regras", comReg && grande && `- R1 · ${maiuscula(u.efeito)} · fonte: D-01`], ["Cenários", refinada && cenario], ["Não muda", refinada && "- O que as outras telas já fazem com estes dados."],
    ["Artefatos afetados", (comReg || temRequisito(P, u)) && `- ${u.reg} · inclui · versão de referência —`], ["Em aberto", P.soltas[0] === u && `${EM_ABERTO}\n| Quem aprova o texto? | ${P.po.usuario} | esta fatia |`],
    ["Decisões", comReg && grande && `${DECISOES}\n| D-01 | ${maiuscula(u.efeito)} | é o que o épico promete | ${P.po.nome} (P.O.) | ${u.espFim} | conversa |`]];
  return `# ${u.id} · ${u.titulo}\n\n**Aprovado:** ${aprovada}\n**Tipo:** ${u.tipo} · **Pai:** ${u.ep?.id ?? "—"}\n\n${secoes.filter(([, x]) => x).map(([t, x]) => `## ${t}\n${x}\n`).join("\n")}`;
}

function pitchMd(P, e) {
  const aprovado = e.investir ?? e.cancelado;
  return `# ${e.id} · ${e.titulo}

**Aprovado:** ${aprovado ? `${P.po.usuario} · ${aprovado}` : "—"}

## Problema
${e.problema}

## Limite de investimento
${e.semanas} semanas

## Esboço da solução
${(e.fatias ?? []).slice(0, 4).map((f) => `- ${maiuscula(f[1])}.`).join("\n") || `- A detalhar; o que se quer é: ${e.metrica}.`}

## Riscos
- ${e.risco}.

## Fora do escopo
- ${e.fora}.

## Decisões
${DECISOES}${aprovado ? `\n| D-01 | ${e.cancelado ? "Não investir neste ano" : `Investir até ${e.semanas} semanas`} | ${e.cancelado ? "o custo passa do ganho" : e.metrica} | ${P.po.nome} (P.O.) | ${aprovado} | conversa |` : ""}

## Em aberto
${EM_ABERTO}${e.status === "a-moldar" ? `\n| Como tratar o risco: ${e.risco.toLowerCase()}? | ${P.po.usuario} | investir |` : ""}

## Decisão
${e.cancelado ? "Decisão: cancelar · o custo passa do ganho neste ano" : e.investir ? "Decisão: investir" : ""}
`;
}

function prdMd(P, e, ata) {
  const us = P.unidades.filter((u) => u.ep === e), pronto = e.status !== "em-especificacao", comAta = ata.ep === e;
  return `# PRD — ${e.id} ${e.titulo}
**Aprovado:** ${pronto ? `${P.po.usuario} · ${e.fatiado}` : "—"}

## Problema

${e.problema}

## Objetivos e métricas

- ${e.titulo} em uso · ${e.metrica}

## Atores

${grade(["Ator", "Quem é", "Como interage"], [["Quem usa", "a pessoa atendida pelo sistema", "tela"], ["Equipe interna", "quem trata o que chega", "tela"], ["Rotina diária", "o próprio sistema", "agendamento"]])}

## Requisitos

${us.map((u) => `### ${u.reg} · ${u.titulo}\n**Tipo:** REG · **Ação:** inclui · **Fonte:** D-0${comAta ? 2 : 1}\n\n${maiuscula(u.efeito)}. Com ${u.dado}, quando ${u.quando}, ${u.entao}.`).join("\n\n") || "_Em escrita: os requisitos entram depois da entrevista com o cliente._"}

## Fora do escopo

- ${e.fora}.

## Decisões

${DECISOES}
| D-01 | Investir até ${e.semanas} semanas | ${e.metrica} | ${P.po.nome} (P.O.) | ${e.investir} | conversa |${comAta ? `\n| D-02 | ${ata.decisao} | — | ${P.po.nome} (P.O.) | ${ata.data} | ata-01 [18:05] |` : ""}

## Em aberto

${EM_ABERTO}${pronto ? "" : `\n| Como tratar o risco: ${e.risco.toLowerCase()}? | ${P.po.usuario} | nada |`}

## Mudanças

${grade(["Versão", "Data", "O que mudou", "Origem"], [["v1", pronto ? e.fatiado : e.investir, "primeira versão", "pedido"]])}
`;
}

function registroMd(P, s) {
  return `# ${s.id} · ${s.titulo}

**Categoria:** ${s.cat} (${maiuscula(CATEGORIAS[s.cat])}) · **Origem:** pedido · **Pedido por:** atendimento · **Prazo:** ${uteis(s.entrou, 8)} · **Responsável:** ${s.dev ?? "—"}

## Pedido
${maiuscula(s.pedido)}.

## Critério de pronto
${s.fim || s.ini ? "Quem pediu confirma que recebeu o que precisava." : ""}

## Atividade
${s.ini ? `- ${s.ini} · ${s.feito} · próximo: ${s.fim ? "—" : "terminar a conferência"}` : ""}

## Resposta
${s.fim ? `${maiuscula(s.feito)}.` : ""}

## Horas
| Data | Horas |
|---|---|${s.fim ? `\n| ${s.fim} | 3 |` : ""}

## Lições aprendidas
| Lição | Regra proposta |
|---|---|
`;
}

const urlMr = (P, u) => `https://gitlab.example.com/${P.E.sigla}/${P.E.pasta}/-/merge_requests/${u.mr}`;
/** A linha Execução, no formato do `linhaExecucao` do loop.mjs. */
const execucao = (u) => `${u.tentativas} ${u.tentativas === 1 ? "tentativa" : "tentativas"} · ${u.horas}h${n2(u.horasMin)} · ${u.voltas} ${u.voltas === 1 ? "reprovação" : "reprovações"} · teto: — · ${u.voltas} ${u.voltas === 1 ? "volta" : "voltas"} de revisão · em revisão ${u.revHoras}h${n2(u.revMin)}`;

/** Os arquivos da spec de uma fatia (OpenSpec), relativos à pasta dela. */
function specDe(P, u) {
  const completo = u.tamanho === "G", feito = Boolean(u.fim), x = feito || u.fase === "pr-aberto" ? "x" : " ", alvo = COMANDOS[P.E.pasta], teste = Object.values(alvo)[0].teste, cap = u.ep.slug;
  const licoes = u.licao && (feito || u.fase === "pr-aberto") ? `\n| O caso só apareceu na revisão do CT-01 | MR !${u.mr} | ${u.licao} |` : "";
  return {
    ".openspec.yaml": `schema: spec-driven\ncreated: ${u.ini}\n`,
    "proposal.md": `**Fatia:** [${u.id}](${feito ? "../../../../" : "../../../"}${PLAN}/fatias/${u.id}-${u.slug}.md) · **Trilha:** ${completo ? "completo" : "rapida"}

## Why
${u.ep.problema}

## What Changes
- ${maiuscula(u.efeito)}.

## Capabilities
### New Capabilities
- \`${cap}\`: ${u.titulo}

## Impact
- As telas e os dados do épico ${u.ep.titulo}.
${completo ? "" : `\n## Decisões técnicas\n- Seguir o padrão do módulo — a fatia não traz tecnologia nova (local)\n`}`,
    [`specs/${cap}/spec.md`]: `## ADDED Requirements\n\n${requisito(u)}\n`,
    ...(completo ? { "design.md": `## Context\nO épico ${u.ep.id} ainda não tem este comportamento.

## Goals / Non-Goals
**Goals:** ${u.efeito} · **Non-Goals:** ${u.ep.fora.toLowerCase()}

## Decisions
- Regra no domínio, e a tela só mostra — o mesmo cálculo serve à rotina e à tela; o teste não precisa de tela (local)

## Risks / Trade-offs
- ${u.ep.risco} → cenário próprio no CT-01
` } : {}),
    "tasks.md": `## 1. ${u.titulo}
- [${x}] 1.1 Teste: ${u.titulo.toLowerCase()} (CT-01), vermelho, e a regra ${u.reg}, verde — pronto: \`${teste}\`
- [${feito || u.fase === "pr-aberto" ? "x" : " "}] 1.2 Teste da tela com o CT-01, vermelho, e a tela, verde — pronto: \`${teste}\`

## 2. Validação
- [${x}] 2.1 Suíte completa (compilar, testes, lint, cobertura)
`,
    "status.md": `# ${u.id} — ${u.titulo}

${grade(["Campo", "Valor"], [["Trilha", completo ? "completo" : "rapida"], ["Autonomia", "IA supervisionada"], ["Fase", feito ? "pr-aberto" : u.fase], ["MR", u.mr ? `!${u.mr} ${urlMr(P, u)}` : "—"], ...(feito ? [["Execução", execucao(u)]] : [])])}

## Desvios

| Data | Tipo | O quê | Decisão |
|---|---|---|---|

## Em aberto

${EM_ABERTO}

## Lições aprendidas

| Lição | Origem | Regra proposta |
|---|---|---|${licoes}

## Retomar

Feito: ${feito ? "tudo · Próximo: —" : u.fase === "pr-aberto" ? "MR aberto · Próximo: esperar a revisão" : "tarefa 1.1 em curso · Próximo: terminar a regra e seguir para a 1.2"}
`,
  };
}
/** A fatia que já tem o requisito escrito: no último épico, só as primeiras. */
const ultimoDividido = (P) => P.E.escopo === "fechado" && P.epicos.filter((e) => e.fatiado).at(-1);
const temRequisito = (P, u) => Boolean(u.reg && u.ep.fatiado && (u.fim || u.ep !== ultimoDividido(P) || /-0[1-3]$/.test(u.reg)));
const requisitoMd = (P, u, emAnalise) => `---\ntype: Regra\ntitle: ${u.titulo}\nfuncionalidade: ${u.ep.slug}\nversao: 1.0\n${u.fim ? "situacao: implementado\n" : emAnalise ? "situacao: em-analise\n" : "situacao: aprovado\n"}status: ${emAnalise && !u.fim ? "draft" : `stable\nverified: {by: ${P.po.usuario}, at: ${u.ep.fatiado}}`}${u.fim ? `\nalterado_por: [${u.id} 1.0 ${u.fim}]` : ""}\n---\n# ${u.titulo}\n\n- ${maiuscula(u.efeito)}.\n- Com ${u.dado}, quando ${u.quando}, ${u.entao}.\n`;
const requisito = (u) => `### Requirement: ${u.reg} ${u.titulo}\n${maiuscula(u.efeito)}. O sistema SHALL garantir: ${u.entao}.\n\n#### Scenario: CT-01 ${u.titulo}\n- **WHEN** ${u.quando}, com ${u.dado}\n- **THEN** ${u.entao}`;

/** Um `sprint-<nn>.md` sem a seção Métricas, que entra depois, calculada. */
function sprintMd(P, i, tarefas, fechadas) {
  const { E, po, sprints } = P, s = sprints[i], E_ = (id) => P.unidades.find((u) => u.id === id) ?? P.sust.find((x) => x.id === id) ?? P.epicos.find((e) => e.id === id);
  // a linha está em toda sprint por onde a tarefa passou; a conclusão só na última
  const nela = tarefas.filter((t) => (t.ini ? t.ini <= s.fim && (t.fim ?? P.hoje) >= s.inicio : s.aberta)), fim = (t) => (t.fim && t.fim <= s.fim ? t.fim : null);
  const plan = (t) => t.trabalho !== "atendimento", vazao = (k) => fechadas[k] ?? 0, ult = [i - 1, i - 2, i - 3].filter((k) => k >= 0);
  const prevista = ult.length ? Math.round(ult.reduce((q, k) => q + vazao(k), 0) / ult.length) : 8, veio = nela.filter((t) => t.ini && t.ini < s.inicio), migrados = veio.filter(plan).length, reserva = Math.max(1, Math.round(prevista * 20 / 80));
  fechadas[i] = nela.filter((t) => plan(t) && fim(t)).length;
  const epico = P.epicos.filter((e) => e.fatias).findLast((e) => P.unidades.some((u) => u.ep === e && u.ini && u.ini <= mais(s.inicio, 7))) ?? P.epicos[0];
  s.meta = `${epico.titulo.toLowerCase()}: ${epico.metrica}`; s.atingida = fechadas[i] >= prevista * 0.75;
  const topo = `# ${s.chave} · ${s.inicio} → ${s.fim}\n\n**Meta:** ${s.meta}.\n\n**Reserva de capacidade:** ${reserva} ${reserva === 1 ? "item" : "itens"} (20%)${veio.some((t) => !plan(t)) ? ` · migrados ${veio.filter((t) => !plan(t)).length}` : ""}\n\n**Capacidade:** vazão prevista ${prevista} · migrados ${migrados} · sobra ${Math.max(0, prevista - migrados)}\n\n## Itens\n\n${grade(CAB_ITENS, nela.map((t) => linhaDeTarefa(t, fim(t))))}\n`;
  const entregues = [...new Set(nela.filter((t) => fim(t) && (t.trabalho !== "especificação")).map((t) => t.id))].map(E_), epicosFeitos = P.epicos.filter((e) => e.fim && e.fim >= s.inicio && e.fim <= s.fim);
  Object.assign(s, { entregues, epicosFeitos });
  if (s.aberta) return `${topo}\n## Review\n\n## Retro\n\n## Métricas\n`;
  const ideias = P.soltas.filter((u) => u.entrou >= s.inicio && u.entrou <= s.fim), corte = P.epicos[6], cancelou = corte.cancelado >= s.inicio && corte.cancelado <= s.fim;
  const review = [...entregues, ...epicosFeitos].map((x, k) => `- ${x.id} · ${x.tipo === "sustentação" || k % 4 === 3 ? "sem feedback" : `${FEEDBACK[(k + i) % FEEDBACK.length]} — por ${E.cliente}`}`);
  review.push(...ideias.map((u) => `- ideia ou necessidade · ${u.titulo.toLowerCase()} — por ${E.cliente} (${u.id})`));
  if (cancelou) review.push(`- Backlog: ordem ${P.epicos[2].id}, ${P.epicos[3].id} · cancelada ${corte.id} (o custo passa do ganho neste ano) — por ${po.usuario}`);
  const [bom, ruim, melhoria, acao] = E.retro[i], [d1, d2, d3] = P.devs, votos = (...q) => `${q.length} ${q.length === 1 ? "voto" : "votos"} (${q.map((p) => p.nome).join(", ")})`;
  s.licoes = entregues.filter((u) => u.licao);
  const retro = [`- Positivo: ${bom} · por ${d1.nome} · ${votos(P.esp, d2)}`, `- Negativo: ${ruim} · por ${d2.nome} · ${votos(d1, P.esp, d3)}`, `- Melhoria: ${melhoria} · por ${P.esp.nome} · ${votos(d1)}`,
    ...s.licoes.map((u) => `- Lição: ${u.licao} · origem ${u.id}`), `- Ação: ${acao} · sobre Negativo: ${ruim} · por ${d3.nome} · dono ${[d1, P.esp, d2][i % 3].usuario}`];
  return `${topo}\n## Review\n\n${review.join("\n")}\n\n## Retro\n\n${retro.join("\n")}\n\n## Métricas\n`;
}

function historicoMd(P) {
  const secao = (s) => {
    const nov = (tipo) => s.entregues.filter((u) => u.tipo === tipo).map((u) => `- **${u.titulo}** — ${u.efeito} · ${u.id}${u.ep ? ` · ${u.ep.id}` : ""} · MR !${u.mr}`);
    const grupos = [["Novidades", nov("fatia")], ["Correções", nov("bug")], ["Atendimentos", s.entregues.filter((u) => u.tipo === "sustentação").map((u) => `- ${u.id} · ${u.titulo}`)],
      ["Épicos concluídos", s.epicosFeitos.map((e) => `- ${e.id} · ${e.titulo} (${P.unidades.filter((u) => u.ep === e).map((u) => u.id).join(", ")})`)]];
    return `## ${s.chave} · ${s.inicio} → ${s.fim}\n\n**Meta:** ${s.meta} — ${s.atingida ? "atingida" : "não atingida"}\n\n${grupos.filter(([, l]) => l.length).map(([t, l]) => `### ${t}\n\n${l.join("\n")}`).join("\n\n")}`;
  };
  return `# Histórico de entregas\n\n${P.sprints.filter((s) => !s.aberta).reverse().map(secao).join("\n\n")}\n`;
}

function ataMd(P, ata) {
  const { po, esp, E } = P;
  return `---
type: Ata de Reunião
title: ATA - ${ata.data} ${ata.assunto}
status: stable
verified: {by: human:${esp.usuario}, at: ${uteis(ata.data, 1)}}
sources: [{id: reunioes/${ata.data}-${slug(ata.assunto)}.txt, local: sim}]
---
**Reunião:** ${ata.data} · duração 0h48 · ${ata.assunto} · **Item:** ${ata.ep.id}
**Tipo:** Refinamento · **Funcionalidades:** ${ata.ep.titulo}

## Participantes

${grade(["Nome", "Papel"], [[po.nome, "P.O."], [esp.nome, "especificador"], [E.cliente, "representante do cliente"]])}

## Pauta

1. ${ata.assunto}

## Discussão

### Regras

${grade(["R-nn", "Regra", "Confiança", "Funcionalidade", "Responsável", "Fala"], [["R-01", `**${ata.assunto}:** ${ata.regra}`, "Alta", ata.ep.titulo, esp.usuario, "[14:20]"]])}

### Requisitos novos

### Complementos

### Contexto

- **Situação de hoje** — ${ata.ep.problema} ([04:10])

## Decisões

${grade(["D-nn", "Item", "Decisão", "Por quê", "Quem", "Quando", "Fonte"], [["D-02", ata.ep.id, ata.decisao, "—", `${po.nome} (P.O.)`, ata.data, "ata-01 [18:05]"]])}

## Em aberto

## Encaminhamentos

${grade(["O quê", "Quem", "Até"], [[`Levar a decisão ao PRD do ${ata.ep.id}`, `${esp.nome} (especificador)`, uteis(ata.data, 3)]])}
`;
}

/** O `.sabia/sabia.md`: o modelo da sa-setup, com as seções do projeto preenchidas. */
function sabiaMd(P) {
  const { E, KB } = P, modelo = fs.readFileSync(path.join(AQUI, "../skills/sa-setup/assets/steering/sabia.md"), "utf8"), modulos = Object.entries(COMANDOS[E.pasta]), cab = modulos.map(([m]) => `\`${m}\``), c = (v) => (v === "—" ? v : `\`${v}\``);
  const secoes = Object.fromEntries(modelo.split(/^## /m).slice(1).map((s) => [s.split("\n")[0].trim(), s.slice(s.indexOf("\n") + 1).trim()]));
  const ate = (nome) => secoes[nome].split("\n\n").filter((p) => !p.startsWith("|") && !p.startsWith("**CI:**")).join("\n\n"), com = (rot, k) => [rot, ...modulos.map(([, m]) => c(m[k]))];
  // no kanban não há retrospectiva: a lição do item vira regra aqui, com o sim da pessoa no fim dele
  const regras = KB ? P.unidades.filter((u) => u.licao && u.fim).sort((a, b) => a.fim.localeCompare(b.fim)).map((u) => `- ${u.licao} · origem ${u.id} · ${u.fim}`).join("\n") : "- Dado pessoal nunca entra em log, nem em ambiente de teste · origem " + P.sust[0].id + " · " + P.sust[0].fim;
  const corpo = {
    "Resumo do fluxo": secoes["Resumo do fluxo"].replace("(`backlog.md`, `sprint-<nn>.md`)", KB ? "(`backlog.md`, `kanban.md`)" : "(`backlog.md`, `sprint-<nn>.md`)"),
    Equipes: `${ate("Equipes")}\n\n${grade(["Sigla", "Equipe", "Pasta (`<planejamento>`)", "Branch base", "Id"], [[`\`${E.sigla}\``, E.nome, `\`${PLAN}\``, "`main`", `\`${E.sigla}-ft-nnn\``]])}`,
    Projeto: grade(["Item", "Valor", "Fonte"], [["Tipos", modulos.length > 1 ? "`backend · frontend · dados`" : "`backend · dados`", "`README.md`"], ["Stack", `\`${E.stack}\``, "`README.md`"], ["Módulos", modulos.map(([m]) => `\`${m}\``).join(" · "), "`README.md`"], ["Regras críticas", `\`${maiuscula(E.ata.regra)}\``, "`ata-01`"]]),
    "Especificação": grade(["Item", "Valor"], [["Formato da spec", "`openspec — openspec/changes/<id>-<slug>/`"], ["Validação da spec", "`só a revisão (sa-revisar.revisar)`"], ["REG com dados técnicos", "`não`"], ["Telas", "`sim`"], ["Casos de uso", "`não`"], ["Documentação do legado", "`não há`"], ["Glossário · ADRs", "`.sabia/glossario.md` · `.sabia/adr/`"]]),
    Comandos: `Base do backpressure em camadas: o trecho tocado a cada alteração e a suíte completa antes do MR.\n\n**CI:** \`não há\`\n\n${grade(["Ação", ...cab], [com("Dependências", "deps"), com("Compilar", "comp"), com("Testes", "teste"), com("Teste do trecho (`{alvo}`)", "alvo"), com("Lint", "lint"), com("Cobertura (gate)", "cob")])}`,
    "Verificação de aceite": grade(["Item", ...cab], [com("Executar", "exec"), com("URL de teste", "url")]),
    "Sustentação": secoes["Sustentação"].replace(/^(\| `(\w\w)` \|.*\| )— \|$/gm, (l, ini, k) => `${ini}${E.sustentacao.find((x) => x[0] === k)?.[1] ?? "—"} |`),
    "Desvios de toolkit": "Nenhum: o projeto não usa toolkit.",
    "Regras aprendidas": `As do repositório: valem para todas as equipes, e só mudam com o "sim" de uma pessoa.${KB ? " No modo kanban, a lição de cada item vira regra aqui, no fim dele." : ` As da equipe ficam no \`${PLAN}/regras-aprendidas.md\`.`}\n\n${regras}`,
  };
  return `---\ninclusion: always\n---\n\n# Sabiá — ${E.nome}\n\n> Gerado pela \`sa-setup\` (Sabiá ${VERSAO}) em ${P.inicio}. Para mudar: "atualizar a configuração do Sabiá".\n> As escolhas dos agentes ficam no \`.sabia/config/agentes.json\`.\n\n${Object.entries(corpo).map(([t, x]) => `## ${t}\n\n${x}`).join("\n\n")}\n`;
}

/** Como as métricas foram surgindo: o `fluxoDe` com os dados cortados no fim de cada período fechado. */
function evolucao(raiz, P) {
  const sem = (d) => (d && /^\d/.test(d) ? d : null), backlog = tabela(fs.readFileSync(path.join(raiz, PLAN, "backlog.md"), "utf8"), "id"), ciclos = trabalhoDe(raiz, P.hoje, PLAN);
  const ate = (d) => fluxoDe(ciclos.filter((c) => c.kanban || c.inicio <= d).map((c) => ({ ...c, aberta: c.kanban || c.fim > d, itens: c.itens.filter((x) => sem(x.iniciada_em) && x.iniciada_em <= d).map((x) => (sem(x.concluida_em) && x.concluida_em > d ? { ...x, concluida_em: "" } : x)) })),
    backlog.map((l) => (sem(l.concluida_em) && l.concluida_em > d ? { ...l, concluida_em: "", status: "em-andamento" } : l)), mais(d, 1));
  const hoje = fluxoDe(ciclos, backlog, P.hoje);
  return hoje.periodos.map((p, k) => {
    const f = ate(p.fim), q = f.quantos;
    return [k + 1, P.KB ? `semana de ${p.inicio}` : p.periodo, p.vazao, hoje.periodos.slice(0, k + 1).reduce((s, x) => s + x.vazao, 0), f.cycle_time.itens ? `${f.cycle_time.p50} e ${f.cycle_time.p85} dias` : "—", q ? `${q.p85} (85%) · ${q.p50} (50%)` : `ainda não: ${k + 1} de ${MINIMO[P.E.modo].minimo}`];
  });
}

function readmeMd(raiz, P, agora) {
  const { E, KB } = P, st = statusDoProjeto({ projeto: raiz, exec: () => ({ status: 1, stdout: "" }), agora }), doc = documentosDoProjeto(raiz, st.quadro.itens, { agora }), RS = doc.roadmap.releases.flatMap((r) => [r, ...(r.subs ?? [])]), pv = (r, k) => r.previsao?.[k] ?? "—";
  const arq = [["`backlog.md`", "todos os itens, a situação e as datas"], KB ? ["`kanban.md`", "o trabalho de cada item: quem, início e fim"] : ["`sprints/<ano>/sprint-<nn>.md`", "cada sprint, com os itens, a review, a retrospectiva e as métricas"],
    ...(KB ? [] : [["`historico-de-entregas.md`", "o que cada sprint entregou (gravado na review)"], ["`regras-aprendidas.md`", "as lições que viraram regra (gravadas na retrospectiva)"]]),
    ["`roadmap.md`", "as releases, com os objetivos" + (P.E.escopo === "fechado" ? " (as datas são calculadas pelos itens)" : " e as datas combinadas") + "; os itens estão na coluna `release` do backlog"], ...(P.E.escopo === "fechado" ? [["`cronograma.md`", "em que " + (P.KB ? "semana" : "sprint") + " cada item que falta entra, e a linha de base; as precedências estão na coluna `depende de` do backlog"]] : []), ["`acordos.json` · `equipe.json`", "o modo, o escopo, os limites e as pessoas"], ["`epicos/` · `fatias/` · `sustentacao/` · `atas/`", "os documentos de cada item"]];
  return `# ${E.nome}

> Projeto de exemplo do Sabiá: **${KB ? "kanban" : "scrum"}** com **escopo ${E.escopo}**. Tudo é fictício, e não há código da aplicação: só o que o Sabiá grava. Gerado pelo \`cli/exemplos.mjs\` com a data ${P.hoje}.

${E.descricao}

${E.produto}

**Stack:** ${E.stack}

## Abrir

\`\`\`
node ${path.join(AQUI, "sabia.mjs")} painel --projeto ${raiz}
\`\`\`

O perfil desta máquina é o de ${P.po.nome}, de produto. O painel grava de verdade (commit e push), num remoto local em \`../.remotos/\`.

## Onde está cada coisa

Em \`${PLAN}/\`:

${grade(["Arquivo", "O que é"], arq)}

${KB ? "No kanban não há sprint, review nem retrospectiva: as entregas por semana e as métricas saem do `backlog.md` e do `kanban.md`, sem arquivo próprio, e as lições ficam nas Regras aprendidas do `.sabia/sabia.md`." : "As regras que valem para todas as equipes ficam no `.sabia/sabia.md`."} As specs entregues estão em \`openspec/changes/archive/\`, e a especificação vigente, em \`openspec/specs/\`. As dos itens em andamento estão na branch de cada um.

## Como as métricas surgiram

O cycle time aparece com o primeiro item concluído. A previsão pede ${KB ? "4 semanas" : "3 sprints"} de histórico.

${grade([KB ? "Semana" : "Nº", "Período", "Fatias e bugs", "Acumulado", "Cycle time (P50 e P85)", KB ? "Previsão para 4 semanas" : "Previsão para a próxima sprint"], evolucao(raiz, P))}
${E.aPartirDe ? `\nHoje a previsão ignora o que veio antes de ${mais(P.inicio, 7 * E.aPartirDe)} (\`previsao.a_partir_de\` no \`acordos.json\`): as primeiras semanas foram de montagem da equipe. A tabela conta tudo.\n` : ""}
## As releases em ${P.hoje}

${grade(["Release", E.escopo === "fechado" ? "Fim calculado" : "Fim combinado", "Itens prontos", "50% de chance", "85% de chance", ...(E.escopo === "fechado" ? [] : ["Farol"])], RS.map((r) => [r.release, r.fim, `${r.feitos} de ${r.total}`, r.concluida_em ? `concluída em ${r.concluida_em}` : pv(r, "p50"), pv(r, "p85"), ...(E.escopo === "fechado" ? [] : [r.previsao?.farol ?? "—"])]))}
`;
}

/** Gera um projeto em `raiz` (que não existe) e o remoto em `remoto`. `skills` = rodar também o `sabia instalar`. */
export function gerarExemplo(E, raiz, remoto, { hoje, skills = true } = {}) {
  const P = simular(E, hoje), agora = new Date(`${hoje}T12:00:00Z`), git = (...a) => execFileSync("git", ["-C", raiz, ...a], { stdio: ["ignore", "pipe", "pipe"] });
  const gravar = (f, t) => { const a = path.join(raiz, f); fs.mkdirSync(path.dirname(a), { recursive: true }); fs.writeFileSync(a, typeof t === "string" ? t : JSON.stringify(t, null, 2) + "\n"); };
  const pl = (f, t) => gravar(`${PLAN}/${f}`, t), sabia = (...a) => { const r = spawnSync(process.execPath, [path.join(AQUI, "sabia.mjs"), ...a, "--projeto", raiz], { cwd: raiz, encoding: "utf8" }); if (r.status !== 0) throw new Error(`sabia ${a.join(" ")}: ${r.stderr || r.stdout}`); };
  fs.mkdirSync(raiz, { recursive: true });
  git("init", "-q", "-b", "main");
  if (skills) sabia("instalar", "-a", "opencode", "-y", "--fonte", path.join(AQUI, ".."));
  gravar(".gitignore", ".sabia/local/\n");
  gravar(".sabia/config/agentes.json", { alvos: ["opencode"], sabia: VERSAO, formato_spec: "openspec", validar_spec: false, equipes: [{ sigla: E.sigla, nome: E.nome, planejamento: PLAN, branch_base: "main" }], ids_com_sigla: true });
  gravar(".sabia/local/perfil.json", { usuario: P.po.usuario, equipes: [E.sigla], ativa: E.sigla, autonomia: "IA supervisionada" });
  gravar(".sabia/sabia.md", sabiaMd(P));
  gravar(".sabia/glossario.md", `# Glossário\n\n${grade(["Termo", "Definição", "Evitar", "Fonte"], E.glossario.map((l) => [...l, "ata-01"]))}\n`);
  const [t, ctx, dec, cons] = E.adr;
  gravar(`.sabia/adr/${E.sigla}-0001-${slug(t)}.md`, `# ${E.sigla}-0001 · ${t}\n\n**Situação:** aceita · ${P.epicos[0].fatiado}\n\n## Contexto\n${ctx}\n\n## Decisão\n${dec}\n\n## Consequências\n${cons}\n`);
  // um item que já foi impedido e liberado guarda o período na obs
  const solta = P.unidades.filter((u) => u.fim && u.tipo === "fatia")[9]; solta.liberada = `impedida ${uteis(solta.espIni, -6)} a ${uteis(solta.espIni, -2)}: esperava a resposta do cliente`;
  pl("backlog.md", backlogMd(P)); pl("acordos.json", acordosDe(E, P)); pl("equipe.json", equipeDe(P)); pl("roadmap.md", roadmapMd(P));
  const epAta = P.epicos[E.ata.epico], ata = { ...E.ata, ep: epAta, data: uteis(epAta.investir, 2) };
  pl(`atas/${E.sigla}-ata-01-${ata.data}-${slug(ata.assunto)}.md`, ataMd(P, ata));
  for (const e of P.epicos) { pl(`epicos/${e.id}-${e.slug}/pitch.md`, pitchMd(P, e)); if (e.fatiado || e.status === "em-especificacao") pl(`epicos/${e.id}-${e.slug}/prd.md`, prdMd(P, e, ata)); }
  for (const u of P.unidades) pl(`fatias/${u.id}-${u.slug}.md`, fichaMd(P, u));
  // os requisitos oficiais: os das fatias prontas, implementados; os dos épicos já aprovados, à espera; os do último, sem aprovação
  for (const u of P.unidades.filter((x) => temRequisito(P, x))) pl(`requisitos/${u.ep.slug}/${u.reg}-${u.slug}.md`, requisitoMd(P, u, u.ep === ultimoDividido(P)));
  for (const s of P.sust) pl(`sustentacao/${s.id}-${s.slug}.md`, registroMd(P, s));
  // as specs entregues, no arquivo do OpenSpec, e a especificação vigente, que elas somam
  const vigente = new Map();
  for (const u of [...P.unidades].filter((x) => x.fim && x.ep).sort((a, b) => a.fim.localeCompare(b.fim))) {
    for (const [f, x] of Object.entries(specDe(P, u))) gravar(`openspec/changes/archive/${u.fim}-${u.id}-${u.slug}/${f}`, x);
    vigente.set(u.ep, [...(vigente.get(u.ep) ?? []), requisito(u)]);
  }
  for (const [e, rs] of vigente) gravar(`openspec/specs/${e.slug}/spec.md`, `# ${e.slug} Specification\n\n## Purpose\n${e.titulo}: ${e.metrica}.\n\n## Requirements\n\n${rs.join("\n\n")}\n`);
  const tarefas = tarefasDe(P);
  if (P.KB) pl("kanban.md", `# Kanban\n\n## Itens\n\n${grade(CAB_ITENS, tarefas.map((x) => linhaDeTarefa(x)))}\n`);
  else {
    const fechadas = [];
    P.sprints.forEach((s, i) => gravar(s.arquivo, sprintMd(P, i, tarefas, fechadas)));
    // as métricas, pelo mesmo cálculo da `sabia metricas --md`, medidas na sexta-feira do fim de cada sprint
    for (const s of P.sprints.filter((x) => !x.aberta)) {
      const ls = secaoMetricas(metricasDoProjeto({ projeto: raiz, chave: s.chave, agora: new Date(`${mais(s.fim, -2)}T18:00:00Z`) }));
      ls[0] += s.atingida ? " · meta atingida" : " · meta não atingida — a vazão ficou abaixo da prevista";
      fs.appendFileSync(path.join(raiz, s.arquivo), `\n${ls.join("\n")}\n`);
    }
    pl("historico-de-entregas.md", historicoMd(P));
    pl("regras-aprendidas.md", `# Regras aprendidas\n\n${P.sprints.flatMap((s) => (s.licoes ?? []).map((u) => `- ${u.licao} · origem ${u.id} · ${mais(s.fim, -2)}`)).join("\n")}\n`);
  }
  // o cronograma: a linha de base do primeiro dia e, por cima, o que falta redistribuído hoje
  if (E.escopo === "fechado") { pl("cronograma.md", planoInicial(P)); const r = cronogramaDoProjeto({ projeto: raiz, agora, gravar: true }); if (!r.gravou) throw new Error(r.erros.join("; ")); }
  if (skills) sabia("agentes", "gerar", "--gravar");
  gravar("README.md", readmeMd(raiz, P, agora));
  fs.mkdirSync(path.dirname(remoto), { recursive: true });
  execFileSync("git", ["init", "-q", "--bare", "-b", "main", remoto]);
  historicoDoBacklog(raiz, `${PLAN}/backlog.md`, P.unidades.filter((u) => u.status !== "nova").map((u) => ({ id: u.id, titulo: u.titulo, tipo: u.tipo, entrou: u.entrou, pronto: u.tipo === "bug" ? u.entrou : u.espFim, ini: u.ini, fim: u.fim,
    parou: u.status === "impedida" ? [[mais(hoje, -9), null]] : u === solta ? [[uteis(u.espIni, -6), uteis(u.espIni, -2)]] : [] })), { inicio: P.inicio, hoje });
  git("remote", "add", "origin", remoto); git("add", "-A"); git("commit", "-q", "-m", `${E.nome}: projeto de exemplo do Sabiá (${E.modo}, escopo ${E.escopo})`); git("push", "-q", "-u", "origin", "main");
  // a branch de cada fatia em andamento, publicada, com a spec e o status.md
  for (const u of P.unidades.filter((x) => x.fase)) {
    git("switch", "-q", "-c", u.id);
    for (const [f, x] of Object.entries(specDe(P, u))) gravar(`openspec/changes/${u.id}-${u.slug}/${f}`, x);
    git("add", "-A"); git("commit", "-q", "-m", `${u.id} plano e tarefas`); git("push", "-q", "-u", "origin", u.id); git("switch", "-q", "main");
  }
  git("remote", "set-head", "origin", "main");
  fs.writeFileSync(path.join(raiz, ".git", MARCA), `${hoje}\n`);
  return P;
}

const MARCA = "sabia-exemplo";
/** Gera os quatro em `pasta` e, com as skills (que o `equipes adicionar` pede), o de várias equipes e o de migração. A pasta de um projeto que já existe só é trocada com `forcar`, e só se foi este script que a criou. */
export function gerarExemplos(pasta, { hoje = new Date().toISOString().slice(0, 10), skills = true, forcar = false, so = null } = {}) {
  const base = path.resolve(pasta), lista = EXEMPLOS.filter((E) => !so || E.pasta === so), destinos = lista.map((E) => [E, path.join(base, E.pasta), path.join(base, ".remotos", `${E.pasta}.git`)]);
  const migra = skills && (!so || so === "migracao") ? [["migracao", path.join(base, "migracao"), path.join(base, ".remotos", "migracao.git")]] : [];
  const varias = !so && skills ? [[null, path.join(base, "varias-equipes"), path.join(base, ".remotos", "varias-equipes.git")]] : [];
  for (const [, raiz] of [...destinos, ...varias, ...migra]) if (fs.existsSync(raiz)) {
    if (!fs.existsSync(path.join(raiz, ".git", MARCA))) throw new Error(`${raiz} já existe e não é um exemplo gerado: escolha outra pasta`);
    if (!forcar) throw new Error(`${raiz} já existe: use --forcar para gerar de novo (o que você mudou nele se perde)`);
  }
  return [...destinos, ...varias, ...migra].map(([E, raiz, remoto]) => {
    fs.rmSync(raiz, { recursive: true, force: true }); fs.rmSync(remoto, { recursive: true, force: true });
    if (E === "migracao") { gerarMigracao(raiz, remoto, { hoje }); fs.writeFileSync(path.join(raiz, ".git", MARCA), `${hoje}\n`); }
    else if (E) gerarExemplo(E, raiz, remoto, { hoje, skills });
    else { gerarVarias(base, raiz, remoto); fs.writeFileSync(path.join(raiz, ".git", MARCA), `${hoje}\n`); }
    return raiz;
  });
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), s = a.indexOf("--so"), so = s >= 0 ? a.splice(s, 2)[1] : null, k = a.indexOf("--hoje"), hoje = k >= 0 ? a.splice(k, 2)[1] : undefined, pasta = a.find((x) => !x.startsWith("--"));
  if (!pasta || (k >= 0 && !/^\d{4}-\d{2}-\d{2}$/.test(hoje ?? ""))) { console.error("uso: node exemplos.mjs <pasta> [--hoje AAAA-MM-DD] [--so <projeto>] [--sem-skills] [--forcar]"); process.exit(1); }
  try {
    for (const r of gerarExemplos(pasta, { hoje, skills: !a.includes("--sem-skills"), forcar: a.includes("--forcar"), so })) console.log(`✓ ${r}`);
  } catch (e) { console.error(e.message); process.exit(1); }
}
