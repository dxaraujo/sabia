// A simulação de um projeto de exemplo: os itens com as datas, o status, os ids e as pessoas. Nada é gravado aqui.
import { semanaDe, sorteio } from "../calculo/metricas.mjs";
import { PLANEJAMENTO } from "../projeto/equipes.mjs";
import { somarDias } from "../projeto/datas.mjs";
import { n2, slug, uteis } from "./texto.mjs";

/** A simulação do projeto: os itens com as datas, o status, os ids e as pessoas. Nada é gravado aqui. */
export function simular(E, hoje) {
  const rnd = sorteio(E.semente), ate = (n) => Math.floor(rnd() * n), KB = E.modo === "kanban", S = E.sigla;
  const semanas = E.vazao.length, inicio = somarDias(semanaDe(hoje), -7 * semanas);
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
    const seg = somarDias(inicio, 7 * w), diasDaSemana = Array.from({ length: q }, () => ate(5)).sort((a, b) => a - b);
    for (const d of diasDaSemana) {
      const u = feitos[k++], sorte = rnd();
      u.tamanho = u.tipo === "bug" ? (sorte < 0.7 ? "P" : "M") : sorte < 0.35 ? "P" : sorte < 0.8 ? "M" : "G";
      const dura = { P: 1, M: 2 + ate(2), G: 4 + ate(3) }[u.tamanho] + (rnd() < 0.1 ? 4 : 0);
      u.fim = somarDias(seg, d); u.ini = nasce(uteis(u.fim, -dura)); u.status = "concluida";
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
  travada.status = "impedida"; comEsp(travada, uteis(hoje, -9), "M"); travada.motivo = `ambiente de homologação sem acesso · por externo: infraestrutura · desde ${somarDias(hoje, -9)} · de elegivel`;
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
  const quandoCancela = uteis(somarDias(inicio, 7 * 8), -2);
  Object.assign(epicos[6], { status: "cancelado", entrou: uteis(quandoCancela, -12), fim: null, cancelado: quandoCancela, motivo: `não investir: o custo passa do ganho neste ano · desde ${quandoCancela}` });
  for (const b of bugs) b.entrou = b.ini ? nasce(uteis(b.ini, -1 - ate(2))) : ontem;
  soltas[0].entrou = uteis(somarDias(inicio, 7 * 14), -1); soltas[1].entrou = uteis(somarDias(inicio, 7 * 16), -1);
  const unidades = [...daVez, ...futuras, ...bugs, ...soltas].sort((a, b) => a.entrou.localeCompare(b.entrou));
  unidades.forEach((u, i) => { u.id = `${S}-ft-${String(i + 1).padStart(3, "0")}`; u.slug = slug(u.titulo); });
  // as precedências do plano; a do item que já começou só vale se quem ele espera tinha terminado
  const doPlano = [...daVez, ...futuras];
  for (const p of (E.precedencias ?? "").split(" ").filter(Boolean)) { const [n, ds] = p.split(":"), u = doPlano[n - 1]; u.deps = ds.split(",").map((d) => doPlano[d - 1]).filter((d) => !u.ini || (d.fim && d.fim <= u.ini)); }
  [...unidades].filter((u) => u.fim).sort((a, b) => a.fim.localeCompare(b.fim)).concat(comMr).forEach((u, i) => { u.mr = 12 + 2 * i; });
  // as fatias com status.json: a execução e a revisão
  for (const u of unidades) if (u.fim) { const v = [0, 0, 0, 1, 0, 1, 2][ate(7)]; Object.assign(u, { voltas: v, revHoras: 2 + ate(9) + 12 * v, revMin: ate(60), tentativas: 1 + (v ? 1 : 0), horas: { P: 1, M: 2, G: 4 }[u.tamanho] + ate(2), horasMin: ate(60) }); }
  // a sustentação: seis concluídas ao longo do período, uma em andamento e uma nova
  const serie = {};
  const sust = E.sustentacao.map(([cat, titulo, pedido, feito], i) => {
    const c = cat.toLowerCase(); serie[c] = (serie[c] ?? 0) + 1;
    const x = { tipo: "sustentação", cat, titulo, pedido, feito, id: `${S}-${c}-${String(serie[c]).padStart(3, "0")}`, slug: slug(titulo), dev: devs[i % 3].usuario };
    if (i < 6) { x.fim = somarDias(inicio, 7 * (1 + Math.round(i * 2.8)) + 2 + (i % 3)); x.ini = uteis(x.fim, -(1 + (i % 2))); x.status = "concluida"; x.entrou = uteis(x.ini, -2); }
    else if (i === 6) { x.ini = ontem; x.status = "em-andamento"; x.entrou = uteis(hoje, -3); }
    else { x.status = "nova"; x.dev = null; x.entrou = ontem; }
    return x;
  });
  // as sprints (scrum): oito fechadas e a aberta, de duas semanas, numeradas por ano
  const sprints = [];
  if (!KB) for (let i = 0; 2 * i < semanas; i++) {
    const ini = somarDias(inicio, 14 * i), ano = ini.slice(0, 4), nn = sprints.filter((s) => s.ano === ano).length + 1;
    sprints.push({ ano, nn, chave: `${ano}/Sprint ${n2(nn)}`, inicio: ini, fim: somarDias(ini, 13), aberta: somarDias(ini, 13) >= hoje, arquivo: `${PLANEJAMENTO}/sprints/${ano}/sprint-${n2(nn)}.md` });
  }
  // as releases: R1 com os dois primeiros épicos; R2 em curso; R3 com duas sub-releases
  const fimR1 = [epicos[0].fim, epicos[1].fim].sort().at(-1), fechouR1 = uteis(fimR1, 1), inicioR2 = somarDias(semanaDe(fechouR1), 7), fimR2 = somarDias(semanaDe(hoje), 7 * E.fimR2 + 4);
  const releases = [
    { nome: "R1", objetivos: E.releases[0], inicio, fim: somarDias(semanaDe(fechouR1), 4), concluida: fechouR1, itens: [epicos[0], epicos[1]] },
    { nome: "R2", depende: "R1", objetivos: E.releases[1], inicio: inicioR2, fim: fimR2, itens: [epicos[2], epicos[3]] },
    { nome: "R3", depende: "R2", objetivos: `${E.releases[2]} · ${E.releases[3]}`, inicio: somarDias(fimR2, 3), fim: somarDias(fimR2, 84) },
    { nome: "R3.1", dentro: "R3", objetivos: E.releases[2], inicio: somarDias(fimR2, 3), fim: somarDias(fimR2, 42), itens: [epicos[4]] },
    { nome: "R3.2", dentro: "R3", depende: "R3.1", objetivos: E.releases[3], inicio: somarDias(fimR2, 45), fim: somarDias(fimR2, 84), itens: [epicos[5]] }];
  // no escopo fechado, tudo o que se faz está numa release; no aberto, os bugs e os pedidos soltos ficam fora
  if (E.escopo === "fechado") { for (const b of bugs) (b.fim && b.fim <= fechouR1 ? releases[0] : releases[1]).itens.push(b); releases[3].itens.push(...soltas); }
  // a coluna `release` do backlog: a do épico e a de cada fatia dele
  for (const r of releases) for (const x of r.itens ?? []) { x.rel = r.nome; if (epicos.includes(x)) for (const u of unidades) if (u.ep === x) u.rel = r.nome; }
  // no escopo fechado as datas das releases são calculadas pelos itens: no arquivo só a conclusão
  if (E.escopo === "fechado") for (const r of releases) { delete r.inicio; delete r.fim; }
  return { E, KB, hoje, inicio, doPlano, semanas, po, esp, devs, saiu, pessoas, epicos, unidades, bugs, soltas, sust, sprints, releases };
}

/** As tarefas de cada item, uma por trabalho: [{ id, trabalho, quem, ini, fim }], na ordem do início. */
export function tarefasDe(P) {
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
