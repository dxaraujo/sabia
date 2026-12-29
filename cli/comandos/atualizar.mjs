// `sabia atualizar`: as skills e os MCPs da versão nova, o que muda nos arquivos do projeto e o commit de tudo.
import fs from "node:fs";
import path from "node:path";
import { apagarAgentes, migrarCfg } from "../atualizacao/agentes.mjs";
import { acertarArquivos, faltaNaMao, impactosDesde, previaDosArquivos, semModo } from "../atualizacao/index.mjs";
import { naPastaDoUsuario, tirarDaPastaDoUsuario } from "../atualizacao/instalacao-global.mjs";
import { cfgComEquipe, conferirPas, converterPas, moverAdrs } from "../atualizacao/sabia2.mjs";
import { conferirPlanejamento, linhaDoProblema } from "../conferencia/conferencia.mjs";
import { cfgDe, equipesDe } from "../projeto/equipes.mjs";
import { foraDaVersao, INSTALACAO, lerInstalacao, versaoMenor } from "../projeto/framework.mjs";
import { comFimDeLinha, lerTexto } from "../projeto/texto.mjs";
import { commitDoAtualizar, linhaDoCommit, mudadosNoGit } from "./commit-do-atualizar.mjs";
import { colunas, confirmar, ctx, mostrar, qt } from "./contexto.mjs";
import { escolherAlvos } from "./ferramentas.mjs";
import { aplicar, nadaMuda, obterFramework, planejar, raizDoProjeto, resumoDoPlano } from "./plano.mjs";
import { unicos } from "../projeto/json.mjs";
import { atualizarSabiaMd } from "./toolkits/sabia-md.mjs";
import { VERSAO } from "./versao.mjs";
import { SKILLS_DO_PROJETO } from "../instalacao/pastas.mjs";

/** O Sabiá antigo que ficou na pasta do usuário: com ele, as skills sairiam em dobro. Só sai com o sim da pessoa. */
export async function tirarSabiaAntigo(opcoes) {
  const alvos = naPastaDoUsuario();
  if (!alvos.length) return;
  const onde = `Há um Sabiá antigo na pasta do usuário (${alvos.join(", ")}), e as skills saem em dobro.`;
  if (opcoes.sim || !ctx.interativo) return ctx.tela.aviso(`${onde} Para tirá-lo, rode npx sabia atualizar no terminal, sem o -y`);
  if (!(await ctx.confirmar(`${onde} Tirar? O projeto que ainda está no Sabiá 2 precisa dele até ser atualizado`, false))) return;
  const r = tirarDaPastaDoUsuario(ctx.exec);
  for (const l of r.linhas) ctx.tela.marca("✗", l);
  for (const a of r.avisos) ctx.tela.aviso(a);
}

/** A migração do Sabiá 2: a sigla é obrigatória (com -y, pelo --sigla); sem ela, nada muda no disco. → o agentes.json
 *  novo, ou nulo quando o projeto já tem `equipes` (ou ainda não tem agentes.json). Pergunta antes de gravar qualquer coisa. */
async function siglaDaMigracao(raiz, opcoes) {
  const cfg = cfgDe(raiz);
  if (!cfg || cfg.equipes !== undefined) return null;
  ctx.tela.passo("O projeto é do Sabiá 2: a versão 3 cadastra a equipe e a sigla, que entra em todo id (pab-ft-031) e não muda depois");
  let sigla = opcoes.sigla;
  if (!sigla) {
    if (opcoes.sim || !ctx.interativo) throw new Error("a sigla da equipe é obrigatória na migração para o Sabiá 3 — use: sabia atualizar --sigla <sigla> -y (3 a 10 letras e números, em minúsculas, ex.: pab)");
    sigla = await ctx.perguntar("Sigla da equipe (3 a 10 letras e números, em minúsculas; entra em todo id e não muda depois)", "pab");
    if (!sigla) throw new Error("sem a sigla, a migração não segue — nada foi alterado");
  }
  return cfgComEquipe(cfg, sigla);
}

/** O pa do ELM no formato do Sabiá 3 (ccm.equipes.<sigla>), em todo `sabia atualizar`: converte o de uma equipe e diz o
 *  que ficou por resolver. → as linhas para o resumo final. */
function aplicarPas(raiz) {
  const cfg = cfgDe(raiz);
  if (!cfg?.equipes) return [];
  const out = converterPas(raiz, cfg).map((a) => `${a}: time, backlog e iterações em ccm.equipes.${cfg.equipes[0].sigla.toLowerCase()}, sem mudar valor (pede o mcp-elm 4.2.1 ou mais novo)`);
  for (const p of conferirPas(raiz, cfg)) ctx.tela.aviso(`ELM: ${p} — rode a sa-elm.setup`);
  return out;
}

/** Grava a migração do Sabiá 2: o agentes.json com a equipe, os ADRs em .sabia/adr/ e o pa do ELM. → as linhas para o resumo final. */
function aplicarMigracao(raiz, cfgNovo) {
  const f = path.join(raiz, ".sabia", "config", "agentes.json"), out = [];
  let cfg = cfgNovo ?? cfgDe(raiz);
  if (!cfg) return out;
  if (cfgNovo) {
    const m = moverAdrs(raiz, cfg, ctx.exec);
    cfg = m.cfg;
    const antes = fs.readFileSync(f, "utf8");
    fs.writeFileSync(f, comFimDeLinha(JSON.stringify(cfg, null, 2) + "\n", antes));
    out.push(`.sabia/config/agentes.json: equipe ${cfg.equipes[0].sigla}`);
    if (m.movidos.length) out.push(`${m.movidos.length} ADR${m.movidos.length === 1 ? "" : "s"} em .sabia/adr/ (git mv)`);
  }
  return [...out, ...aplicarPas(raiz)];
}

/** O agentes.json no formato da versão nova (sem perguntar) e os agentes e o sabia.md regenerados com o framework novo.
 *  O gerador que recusa devolve o agentes.json como estava: vira pendência da pessoa, sem desfazer o resto.
 *  → {linhas, pendencias, tocados}. */
function regenerarProjeto(raiz, fw, versao, { previa = false } = {}) {
  const f = path.join(raiz, ".sabia", "config", "agentes.json");
  if (!fs.existsSync(f)) return { linhas: [], pendencias: ['o projeto ainda não foi configurado: no Kiro ou no opencode, peça "configurar o Sabiá"'], tocados: [] };
  const antes = fs.readFileSync(f, "utf8");
  let cfg;
  try { cfg = JSON.parse(lerTexto(f)); } catch (e) { return { linhas: [], pendencias: [`.sabia/config/agentes.json não é JSON válido (${e.message}): corrija-o e rode de novo o sabia atualizar`], tocados: [] }; }
  const m = migrarCfg(cfg, versao);
  if (previa) return { linhas: m.linhas, pendencias: [], tocados: [] };
  if (m.linhas.length) fs.writeFileSync(f, comFimDeLinha(JSON.stringify(m.cfg, null, 2) + "\n", antes));
  const cwd = process.cwd();
  try {
    process.chdir(raiz);  // as pastas dos toolkits no agentes.json são relativas à raiz
    const apagados = apagarAgentes(raiz).map((f) => `removido ${f} (o agente não existe mais)`), r = ctx.gerarAgentes({ projeto: raiz, framework: fw, gravar: true });
    const md = path.join(raiz, ".sabia", "sabia.md"), mdAntes = fs.existsSync(md) ? fs.readFileSync(md, "utf8") : null;
    atualizarSabiaMd(m.cfg, r.tabelaTipos ?? [], fw);
    const mdMudou = mdAntes !== null && fs.readFileSync(md, "utf8") !== mdAntes;
    const tocados = [...apagados, ...(r.tocados ?? []).map((l) => l.split(path.sep).join("/").replace(raiz.split(path.sep).join("/") + "/", "")), ...(mdMudou ? [".sabia/sabia.md: as seções geradas (Equipes, Repositórios, Sustentação, Desvios de toolkit, Tipos)"] : [])];
    return { linhas: [...m.linhas.map((l) => `.sabia/config/agentes.json: ${l}`), ...tocados], pendencias: r.avisos ?? [], tocados };
  } catch (e) {
    fs.writeFileSync(f, antes);
    return { linhas: [], pendencias: [`o gerador dos agentes recusou (agentes.json restaurado, as skills e os MCPs ficaram atualizados): ${e.message.split("\n")[0]} — corrija e rode de novo o sabia atualizar`], tocados: [], recusou: true };
  } finally { process.chdir(cwd); }
}

/** O que fica com a pessoa no fim, na ordem em que aparece. */
const ficaComAPessoa = (raiz, versao, geracao) => pendencias([...faltaNaMao(raiz), ...pendenciasDoPlanejamento(raiz), ...geracao.pendencias, ...basesAtrasadas(raiz, versao)]);

const dizer = (linhas) => { for (const l of linhas) ctx.tela.passo(l); };

/** O projeto já na última versão: as skills estão em dia, mas os agentes, o sabia.md e os arquivos do projeto podem ter ficado
 *  para trás (gerados por outra versão, editados à mão). Acerta sem perguntar. */
async function soAcertar({ raiz, novo, plano, opcoes }) {
  const antes = opcoes.semCommit ? null : mudadosNoGit(raiz);
  dizer(aplicarMigracao(raiz, null));
  dizer(acertarArquivos(raiz, await escolhasDaPessoa(raiz, opcoes)).flatMap((a) => a.linhas));
  const geracao = regenerarProjeto(raiz, novo.pasta, novo.versao);
  dizer(geracao.linhas);
  const commit = commitDoAtualizar(raiz, antes, novo.versao, geracao.recusou);
  await tirarSabiaAntigo(opcoes);
  const aMao = [...plano.mantidas, ...plano.saiMantidas].map((k) => `\n   ✎ ${k} alterada à mão (--forcar ${plano.mantidas.includes(k) ? "sobrescreve" : "apaga"})`).join("");
  return ctx.tela.fechar(`já na última versão (${novo.versao})${geracao.tocados.length ? ": agentes regenerados" : ""}${commit ? linhaDoCommit(commit, novo.versao, "\n   → faça o commit do que mudou (git status)") : ""}${aMao}${ficaComAPessoa(raiz, novo.versao, geracao)}`);
}

/** Mostra o que vai mudar e pede o sim: a migração do Sabiá 2, o resumo e os impactos da versão nova. → as escolhas da pessoa. */
async function mostrarEConfirmar({ raiz, inst, novo, plano, alvos, novosAlvos, cfgNovo, cfgMuda, temCfg, opcoes }) {
  if (cfgNovo) {
    const { sigla } = cfgNovo.equipes[0], doPa = converterPas(raiz, cfgNovo, { gravar: false }).map((a) => ["ELM", `${a}: time, backlog e iterações em ccm.equipes.${sigla}`]);
    ctx.tela.nota(colunas([["equipe", `${sigla}, em todos os ids`], ["ADRs", "para .sabia/adr/"], ...doPa]), "Migração para o Sabiá 3");
  }
  ctx.tela.nota(colunas([...resumoDoPlano(plano, inst, novo, alvos, opcoes),
    ...(novosAlvos.length ? [["ferramentas", `${inst.alvos.join(", ")} + ${novosAlvos.join(", ")}`]] : []),
    ...cfgMuda.map((l, i) => [i ? "" : "agentes.json", l]),
    ...(temCfg ? [["agentes", `regenerados para ${alvos.join(" e ")}, com o .sabia/sabia.md`]] : [])]), "Resumo");
  const escolhas = await escolhasDaPessoa(raiz, opcoes, cfgNovo);
  const impactos = [...previaDosArquivos(raiz, escolhas).map((a) => `${a.impacto} (${qt(a.linhas.length, "mudança")})`), ...impactosDesde(inst.versao)];
  if (impactos.length) ctx.tela.nota(impactos.map((x) => `• ${x}`).join("\n"), `O que muda da ${inst.versao} para a ${novo.versao}`);
  await confirmar(opcoes, "Atualizar?", true, `sabia atualizar${novosAlvos.length ? ` -a ${novosAlvos.join(",")}` : ""}`);
  return escolhas;
}

/** Leva o projeto à versão nova: pede o sim, grava tudo e faz o commit. */
async function levarAVersao(pedido) {
  const { raiz, inst, novo, plano, alvos, cfgNovo, temCfg, opcoes } = pedido, escolhas = await mostrarEConfirmar(pedido);
  const antes = opcoes.semCommit ? null : mudadosNoGit(raiz);  // depois do sim e antes de gravar
  const mantidos = aplicar(raiz, inst, novo, plano, alvos, opcoes);
  for (const m of plano.mcps) for (const x of [m.aviso, m.dica]) if (x) ctx.tela.aviso(x);
  mostrar({ texto: `Sabiá ${novo.versao} no projeto: ${qt(plano.nomes.length - plano.mantidas.length, "skill")} em ${SKILLS_DO_PROJETO}/, para ${alvos.join(" e ")}`, mantidos });
  const migrou = aplicarMigracao(raiz, cfgNovo);
  dizer(migrou);
  const acertos = acertarArquivos(raiz, escolhas);
  dizer(acertos.flatMap((a) => a.linhas));
  const geracao = regenerarProjeto(raiz, novo.pasta, novo.versao);
  dizer(geracao.linhas);
  await tirarSabiaAntigo(opcoes);
  const soOPa = !temCfg && migrou.some((l) => l.startsWith(".sabia/config/elm/"));
  const orientacao = `\n   → faça o commit do que mudou (git status): ${["skills", "MCPs", INSTALACAO, temCfg && ".sabia/config/, os agentes e o .sabia/sabia.md", cfgNovo && ".sabia/adr/", soOPa && ".sabia/config/elm/", acertos.length && "o planejamento das equipes"].filter(Boolean).join(", ")}`;
  ctx.tela.fechar(`Pronto.${linhaDoCommit(commitDoAtualizar(raiz, antes, novo.versao, geracao.recusou), novo.versao, orientacao)}${ficaComAPessoa(raiz, novo.versao, geracao)}`);
}

export async function atualizar(opcoes = {}) {
  ctx.tela.abrir("sabia atualizar");
  const raiz = raizDoProjeto(opcoes), inst = lerInstalacao(raiz);
  if (!inst) throw new Error("o Sabiá não está neste projeto — na raiz, use: npx sabia instalar");
  const cfgNovo = await siglaDaMigracao(raiz, opcoes);
  // -a acrescenta ferramentas: as de antes ficam (quem tira é o sabia desinstalar -a)
  const alvos = opcoes.alvo ? [...new Set([...inst.alvos, ...await escolherAlvos(opcoes, "sabia atualizar")])] : inst.alvos;
  const novosAlvos = alvos.filter((a) => !inst.alvos.includes(a)), novo = obterFramework(opcoes);
  if (versaoMenor(novo.versao, inst.versao)) throw new Error(foraDaVersao(raiz) ?? `o projeto já está no Sabiá ${inst.versao}`);
  const plano = planejar(raiz, inst, novo, alvos, opcoes), cfgMuda = regenerarProjeto(raiz, novo.pasta, novo.versao, { previa: true }).linhas;
  const emDia = !cfgNovo && !novosAlvos.length && inst.versao === novo.versao && inst.compilador === VERSAO && nadaMuda(plano) && !cfgMuda.length;
  if (emDia) return soAcertar({ raiz, novo, plano, opcoes });
  return levarAVersao({ raiz, inst, novo, plano, alvos, novosAlvos, cfgNovo, cfgMuda, temCfg: fs.existsSync(path.join(raiz, ".sabia", "config", "agentes.json")), opcoes });
}

/** Com várias equipes, cada uma trabalha na branch base dela: a que ainda tem o Sabiá de antes, para a pessoa levar a atualização
 *  até lá. Lê a branch local ou, sem ela, a do remoto como está nesta máquina; fora do git, nada. */
function basesAtrasadas(raiz, versao) {
  const git = (...a) => { const r = ctx.exec("git", ["-C", raiz, ...a]); return r?.status === 0 ? String(r.stdout ?? "").trim() : null; };
  let equipes; try { equipes = equipesDe(raiz); } catch { return []; }
  const atual = git("branch", "--show-current"), bases = unicos((equipes ?? []).map((e) => e.branch_base).filter(Boolean));
  if (!atual || bases.length < 2) return [];
  const de = (b) => { for (const ref of [`refs/heads/${b}`, `refs/remotes/origin/${b}`]) { const t = git("show", `${ref}:.sabia/config/agentes.json`); if (t) try { return JSON.parse(t.replace(/^\uFEFF/, "")).sabia ?? null; } catch { return null; } } return null; };
  const velhas = bases.filter((b) => b !== atual).map((b) => [b, de(b)]).filter(([, v]) => v && v !== versao);
  return velhas.length ? [`a atualização está só na ${atual}: leve-a a ${velhas.map(([b, v]) => `${b} (${v})`).join(" e ")}, onde ${velhas.length > 1 ? "as equipes trabalham" : "a equipe trabalha"}`] : [];
}

/** O que ainda falta no planejamento de cada equipe, pelas regras do `sabia planejamento conferir`. */
function pendenciasDoPlanejamento(raiz) {
  let eqs; try { eqs = equipesDe(raiz) ?? []; } catch { eqs = []; }
  return eqs.filter((e) => fs.existsSync(path.join(raiz, e.planejamento, "backlog.md"))).flatMap((e) => conferirPlanejamento(raiz, e).pendencias.map((p) => `${e.sigla} · ${linhaDoProblema(p)}`));
}

/** O modo das equipes que ainda não o têm, perguntado antes da prévia; com -y ou fora do terminal, vale o kanban. */
async function escolhasDaPessoa(raiz, opcoes, cfg = null) {
  const modos = {};
  if (!opcoes.sim && ctx.interativo) for (const sigla of semModo(raiz, cfg)) modos[sigla] = await ctx.escolherUm({ mensagem: `Modo da equipe ${sigla}`, opcoes: [
    { valor: "kanban", rotulo: "Kanban", dica: "sem sprint, review nem retrospectiva; o trabalho no kanban.md" },
    { valor: "scrum", rotulo: "Scrum", dica: "com sprint, review e retrospectiva, como hoje" }] });
  return { modos, cfg };
}

/** O que o atualizar não resolve sozinho: só isso fica para a pessoa. */
const pendencias = (xs) => (xs.length ? `\n   Fica com você:${xs.map((x) => `\n   · ${x}`).join("")}\n   → no Kiro ou no opencode, peça "resolver as pendências da atualização"` : "");
