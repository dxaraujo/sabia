#!/usr/bin/env node
// Os seis projetos de exemplo: um por modo × escopo, o de várias equipes (`exemplos/varias.mjs`) e o de migração (`exemplos/migracao.mjs`), com cerca de quatro meses de uso do Sabiá: `node exemplos.mjs <pasta>
// [--hoje AAAA-MM-DD] [--sem-skills] [--forcar]`. Fica fora do pacote: serve para abrir o `sabia painel` e conferir os
// arquivos de cada tipo de projeto. O conteúdo está no `exemplos/dados.mjs`; o `exemplos/simular.mjs` dá as datas
// (sempre a partir de `hoje`, com semente fixa), e aqui se gravam os arquivos nos formatos dos templates. As métricas das sprints saem do
// `metricas.mjs`, o mesmo cálculo da `sabia metricas --md`. Cada projeto é um git com o `origin` num repositório local
// em `<pasta>/.remotos/`, para o painel poder gravar, e com a branch publicada de cada item em andamento.
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { EXEMPLOS } from "./exemplos/dados.mjs";
import { cronogramaDoProjeto } from "./calculo/cronograma.mjs";
import { historicoDoBacklog } from "./exemplos/historico.mjs";
import { gerarMigracao } from "./exemplos/migracao.mjs";
import { gerarVarias } from "./exemplos/varias.mjs";
import { fluxoDe, metricasDoProjeto, MINIMO, secaoMetricas } from "./calculo/metricas.mjs";
import { documentosDoProjeto } from "./conferencia/documentos.mjs";
import { PLANEJAMENTO } from "./projeto/equipes.mjs";
import { fichaDaPasta } from "./projeto/ficha.mjs";
import { statusDoProjeto } from "./situacao/status.mjs";
import { tabela } from "./projeto/tabela.mjs";
import { trabalhoDe } from "./projeto/ciclo.mjs";
import { somarDias } from "./projeto/datas.mjs";
import { grade, maiuscula, semSegundoPlano, slug, uteis } from "./exemplos/texto.mjs";
import { COMANDOS, requisito, requisitoMd, specDe, statusDe, temRequisito, ultimoDividido } from "./exemplos/spec.mjs";
import { simular, tarefasDe } from "./exemplos/simular.mjs";
import { acordosDe, ataMd, backlogMd, CAB_ITENS, equipeDe, featureDe, fichaDe, fichaDoEpicoDe, historicoMd, linhaDeTarefa, pitchMd, planoInicial, prdMd, registroDe, roadmapMd, sprintMd } from "./exemplos/planejamento.mjs";

const AQUI = path.dirname(fileURLToPath(import.meta.url)), PLAN = PLANEJAMENTO;
const VERSAO = JSON.parse(fs.readFileSync(path.join(AQUI, "package.json"), "utf8")).version;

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
    backlog.map((l) => (sem(l.concluida_em) && l.concluida_em > d ? { ...l, concluida_em: "", status: "em-andamento" } : l)), somarDias(d, 1));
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
${E.aPartirDe ? `\nHoje a previsão ignora o que veio antes de ${somarDias(P.inicio, 7 * E.aPartirDe)} (\`previsao.a_partir_de\` no \`acordos.json\`): as primeiras semanas foram de montagem da equipe. A tabela conta tudo.\n` : ""}
## As releases em ${P.hoje}

${grade(["Release", E.escopo === "fechado" ? "Fim calculado" : "Fim combinado", "Itens prontos", "50% de chance", "85% de chance", ...(E.escopo === "fechado" ? [] : ["Farol"])], RS.map((r) => [r.release, r.fim, `${r.feitos} de ${r.total}`, r.concluida_em ? `concluída em ${r.concluida_em}` : pv(r, "p50"), pv(r, "p85"), ...(E.escopo === "fechado" ? [] : [r.previsao?.farol ?? "—"])]))}
`;
}

/** Gera um projeto em `raiz` (que não existe) e o remoto em `remoto`. `skills` = rodar também o `sabia instalar`. */
function gerarExemplo(E, raiz, remoto, { hoje, skills = true } = {}) {
  const P = simular(E, hoje), agora = new Date(`${hoje}T12:00:00Z`), git = (...a) => execFileSync("git", ["-C", raiz, ...a], { stdio: ["ignore", "pipe", "pipe"] });
  const gravar = (f, t) => { const a = path.join(raiz, f); fs.mkdirSync(path.dirname(a), { recursive: true }); fs.writeFileSync(a, typeof t === "string" ? t : JSON.stringify(t, null, 2) + "\n"); };
  const pastaDe = (u) => `fatias/${u.id}-${u.slug}`;
  const pl = (f, t) => gravar(`${PLAN}/${f}`, t), sabia = (...a) => { const r = spawnSync(process.execPath, [path.join(AQUI, "sabia.mjs"), ...a, "--projeto", raiz], { cwd: raiz, encoding: "utf8" }); if (r.status !== 0) throw new Error(`sabia ${a.join(" ")}: ${r.stderr || r.stdout}`); };
  fs.mkdirSync(raiz, { recursive: true });
  git("init", "-q", "-b", "main"); semSegundoPlano(git);
  if (skills) sabia("instalar", "-a", "opencode", "-y", "--fonte", path.join(AQUI, ".."));
  gravar(".gitignore", ".sabia/local/\n");
  gravar(".sabia/config/agentes.json", { alvos: ["opencode"], sabia: VERSAO, formato_spec: "openspec", validar_spec: false, equipes: [{ sigla: E.sigla, nome: E.nome, planejamento: PLAN, branch_base: "main" }] });
  gravar(".sabia/local/perfil.json", { usuario: P.po.usuario, equipes: [E.sigla], ativa: E.sigla, autonomia: "IA supervisionada" });
  gravar(".sabia/sabia.md", sabiaMd(P));
  gravar(".sabia/glossario.md", `# Glossário\n\n${grade(["Termo", "Definição", "Evitar", "Fonte"], E.glossario.map((l) => [...l, `${E.sigla}-ata-01`]))}\n`);
  const [t, ctx, dec, cons] = E.adr;
  gravar(`.sabia/adr/${E.sigla}-0001-${slug(t)}.md`, `# ${E.sigla}-0001 · ${t}\n\n**Situação:** aceita · ${P.epicos[0].fatiado}\n\n## Contexto\n${ctx}\n\n## Decisão\n${dec}\n\n## Consequências\n${cons}\n`);
  // um item que já foi impedido e liberado guarda o período na obs
  const solta = P.unidades.filter((u) => u.fim && u.tipo === "fatia")[9]; solta.liberada = `impedida ${uteis(solta.espIni, -6)} a ${uteis(solta.espIni, -2)}: esperava a resposta do cliente`;
  pl("backlog.md", backlogMd(P)); pl("acordos.json", acordosDe(E, P)); pl("equipe.json", equipeDe(P)); pl("roadmap.md", roadmapMd(P));
  const epAta = P.epicos[E.ata.epico], ata = { ...E.ata, ep: epAta, data: uteis(epAta.investir, 2) };
  pl(`atas/${E.sigla}-ata-01-${ata.data}-${slug(ata.assunto)}.md`, ataMd(P, ata));
  for (const e of P.epicos) { const pasta = `epicos/${e.id}-${e.slug}`; pl(fichaDaPasta(pasta), fichaDoEpicoDe(P, e, ata)); pl(`${pasta}/pitch.md`, pitchMd(e)); if (e.fatiado || e.status === "em-especificacao") pl(`${pasta}/prd.md`, prdMd(e)); }
  for (const u of P.unidades) { const pasta = pastaDe(u), feature = featureDe(u), nome = `${pasta.split("/").at(-1)}.feature`; pl(fichaDaPasta(pasta), fichaDe(P, u, nome)); if (feature) pl(`${pasta}/${nome}`, feature); }
  // os requisitos oficiais: os das fatias prontas, implementados; os dos épicos já aprovados, à espera; os do último, sem aprovação
  for (const u of P.unidades.filter((x) => temRequisito(P, x))) pl(`requisitos/${u.ep.slug}/${u.reg}-${u.slug}.md`, requisitoMd(P, u, u.ep === ultimoDividido(P)));
  for (const s of P.sust) pl(`sustentacao/${s.id}-${s.slug}.json`, registroDe(P, s));
  // as specs entregues, no arquivo do OpenSpec, e a especificação vigente, que elas somam
  const vigente = new Map();
  for (const u of [...P.unidades].filter((x) => x.fim && x.ep).sort((a, b) => a.fim.localeCompare(b.fim))) {
    for (const [f, x] of Object.entries(specDe(P, u))) gravar(`openspec/changes/archive/${u.fim}-${u.id}-${u.slug}/${f}`, x);
    pl(`${pastaDe(u)}/status.json`, statusDe(P, u));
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
      const ls = secaoMetricas(metricasDoProjeto({ projeto: raiz, chave: s.chave, agora: new Date(`${somarDias(s.fim, -2)}T18:00:00Z`) }));
      ls[0] += s.atingida ? " · meta atingida" : " · meta não atingida — a vazão ficou abaixo da prevista";
      fs.appendFileSync(path.join(raiz, s.arquivo), `\n${ls.join("\n")}\n`);
    }
    pl("historico-de-entregas.md", historicoMd(P));
    pl("regras-aprendidas.md", `# Regras aprendidas\n\n${P.sprints.flatMap((s) => (s.licoes ?? []).map((u) => `- ${u.licao} · origem ${u.id} · ${somarDias(s.fim, -2)}`)).join("\n")}\n`);
  }
  // o cronograma: a linha de base do primeiro dia e, por cima, o que falta redistribuído hoje
  if (E.escopo === "fechado") { pl("cronograma.md", planoInicial(P)); const r = cronogramaDoProjeto({ projeto: raiz, agora, gravar: true }); if (!r.gravou) throw new Error(r.erros.join("; ")); }
  if (skills) sabia("agentes", "gerar", "--gravar");
  gravar("README.md", readmeMd(raiz, P, agora));
  fs.mkdirSync(path.dirname(remoto), { recursive: true });
  execFileSync("git", ["init", "-q", "--bare", "-b", "main", remoto]); semSegundoPlano((...a) => execFileSync("git", ["-C", remoto, ...a]));
  historicoDoBacklog(raiz, `${PLAN}/backlog.md`, P.unidades.filter((u) => u.status !== "nova").map((u) => ({ id: u.id, titulo: u.titulo, tipo: u.tipo, entrou: u.entrou, pronto: u.tipo === "bug" ? u.entrou : u.espFim, ini: u.ini, fim: u.fim,
    parou: u.status === "impedida" ? [[somarDias(hoje, -9), null]] : u === solta ? [[uteis(u.espIni, -6), uteis(u.espIni, -2)]] : [] })), { inicio: P.inicio, hoje });
  git("remote", "add", "origin", remoto); git("add", "-A"); git("commit", "-q", "-m", `${E.nome}: projeto de exemplo do Sabiá (${E.modo}, escopo ${E.escopo})`); git("push", "-q", "-u", "origin", "main");
  // a branch de cada fatia em andamento, publicada, com a spec e o status.json
  for (const u of P.unidades.filter((x) => x.fase)) {
    git("switch", "-q", "-c", u.id);
    for (const [f, x] of Object.entries(specDe(P, u))) gravar(`openspec/changes/${u.id}-${u.slug}/${f}`, x);
    pl(`${pastaDe(u)}/status.json`, statusDe(P, u));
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
