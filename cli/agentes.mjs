// Gera os 2 agentes do Sabiá (sa-desenvolvedor e sa-especificador) a partir de skills/sa-setup/assets/agents (catalogo.json
// e prompts) do framework da versão instalada (o do pacote) e do .sabia/config/agentes.json do projeto, para cada alvo:
// kiro (.kiro/agents/<nome>.json, só nomes de capability em tools) e opencode (.opencode/agents/<nome>.md, com mode e a
// task só para a própria cópia). Pesquisa, revisão, verificação e a tarefa rodam numa cópia do agente, de contexto novo,
// com a skill do papel. Os limites finos são travas em texto no prompt; a proteção forte é a da branch base no GitLab.
// O agente dono de cada fluxo recebe no prompt só o que o projeto mudou (.sabia/fluxo/, .sabia/template/), e todo
// agente a regra de chamada entre fluxos. Agentes de toolkit saíram na 3.0.2: a skill do passo vai ao subagente da tarefa.
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { AGENTES_DO_PAPEL, ALIAS_PASSO, CATALOGO, carregar, COMANDOS_DA_ATUALIZACAO, errosDaAtualizacao, papeisDoFluxo, passoDe, realocarLinks, SUBAGENTE } from "./compilar.mjs";
import { frameworkDoProjeto } from "./framework.mjs";
import { elmDe, errosDeEquipes, lerEquipes } from "./equipes.mjs";
import { conferirComandos, errosDeRepositorios, tabelaDeRepositorios } from "./repositorios.mjs";

export const ALVOS = ["kiro", "opencode"];
export { AGENTES_DO_PAPEL };
/** Os agentes que saíram na 3.0.2: a chave deles no agentes.json vira aviso (o que tinham passa ao sa-desenvolvedor; a
 *  do sa-autopilot é ignorada), e o gerador apaga os arquivos gerados com esses nomes. */
export const REMOVIDOS = ["sa-autopilot", "sa-pesquisador", "sa-revisor", "sa-verificador"];
const HERDA = "sa-desenvolvedor";
const CHAVES = new Set(["alvos", "sabia", "formato_spec", "validar_spec", "produto", "branch_base", "equipes", "integracao", "repositorios", "ids_com_sigla", "prefixo_branch", "glossario", "adr", "elm", "toolkits", "passos", "agentes", "pasta_skills"]);
const CHAVES_AGENTE = new Set(["modelo", "mcp", "skills", "subagentes"]);
const DESCONTINUADAS_AGENTE = new Set(["permissao"]);
const PH = /\{\{([A-Z_]+)\}\}/g;
const FM = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/;
const ID = /^[a-z][a-z0-9-]*$/;
const CHAMADA = "Entre fluxos (colunas Chama e Saídas da tabela de cada fluxo no SKILL.md): chama **em linha** → rode você mesmo o"
  + " fluxo chamado e volte ao passo; chama **subagente** (e o passo ↳ subagente) → lance uma cópia de você com a skill do papel,"
  + " de contexto novo, com o pedido do passo, e continue com a resposta; o subagente nunca lança outro; sem a ferramenta de"
  + " subagente, siga o Pare se do passo: revisão e verificação do que você fez nunca são suas; **passa a** → este fluxo"
  + " termina: diga a próxima (o agente dono do outro fluxo) e pare.";
// sempre com LF: no Windows o git (core.autocrlf) entrega os arquivos com CRLF, e o front-matter e as linhas contam com \n
const ler = (f) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const existe = (f) => fs.existsSync(f) && fs.statSync(f).isFile();
const ehDir = (f) => fs.existsSync(f) && fs.statSync(f).isDirectory();
const unicos = (xs) => [...new Set(xs)];
const tem = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const ehObjeto = (x) => typeof x === "object" && x !== null && !Array.isArray(x);
/** O que não conta como valor: nulo, false, "", lista ou mapa vazio. */
const vazio = (x) => !x || (Array.isArray(x) && !x.length) || (ehObjeto(x) && !Object.keys(x).length);
const fluxoDe = (c) => c.split(".").slice(0, 2).join(".");
const nomeSkill = (s) => path.basename(path.dirname(s.replace(/^skill:\/\//, "")));
const pyLista = (xs) => `[${xs.map((x) => `'${x}'`).join(", ")}]`;
export const lista = (ps) => ps.map((x) => `\`${x}\``).join(", ");
const padraoFw = (projeto = process.cwd()) => frameworkDoProjeto(path.resolve(projeto));
const assets = (fw) => path.join(fw, "skills/sa-setup/assets");

/** Caminho do manifesto preso à pasta do toolkit: relativo, com `/`, sem `..`. */
export function dentro(caminho, toolkit) {
  if (caminho.startsWith("/") || caminho.startsWith("~") || caminho.includes("\\") || /^[A-Za-z]:/.test(caminho) || caminho.split("/").includes(".."))
    throw new Error(`toolkit ${toolkit}: caminho fora da pasta do toolkit: ${caminho}`);
  return caminho;
}

function frente(texto, arquivo = "") {
  const m = texto.match(FM);
  try {
    return m ? JSON.parse(m[1]) : {};
  } catch (e) {
    throw new Error(`${arquivo}: front-matter inválido (${e.message})`);
  }
}

/** A `base` de uma cópia: o sha256 (12) do arquivo-fonte no framework, com o front-matter. */
export const sha12 = (arquivo) => createHash("sha256").update(fs.readFileSync(arquivo)).digest("hex").slice(0, 12);

/** O arquivo-fonte do passo no framework: passos/<id>.md, ou fluxo/<de>.md no passo compartilhado. */
export const arqPasso = (fl, pid) => passoDe(fl.passos, pid)?.arq ?? path.join(path.dirname(fl.arq), "passos", `${pid}.md`);

/** O passo do framework que o `passo` de um toolkit assume, pelo id (ou pelo id antigo do ALIAS_PASSO). */
export const ganchoDe = (m, ext) => {
  const passos = Object.entries(m.fluxos).flatMap(([q, fl]) => fl.passos.map((x) => ({ id: `${q}.${x.id}`, x })));
  return passos.find(({ id }) => id === ext.passo) || passos.find(({ id }) => id === ALIAS_PASSO[ext.passo]);
};

function gancho(ext, fluxos, toolkit) {
  if (!tem(ext, "passo")) throw new Error(`toolkit ${toolkit}: passo sem o id (use o id do passo em passo.passo)`);
  const g = ganchoDe({ fluxos }, ext);
  if (!g) throw new Error(`toolkit ${toolkit}: o passo ${ext.passo} não existe no framework`);
  if (!g.x.desvio) throw new Error(`toolkit ${toolkit}: o passo ${ext.passo} não aceita desvio de toolkit`);
  return [fluxos[fluxoDe(g.id)], g.id];
}

/** O catalogo.json do framework (sem ele, nenhum agente). */
const lerCatalogo = (fw) => (existe(path.join(fw, CATALOGO)) ? JSON.parse(ler(path.join(fw, CATALOGO))) : { agentes: {} });
/** Os agentes que rodam o fluxo: o dono ou, no fluxo de papel, os que têm a skill dele (o subagente é a cópia deles). */
const agentesDoFluxo = (catalogo, fl) => (!fl ? [] : fl.d.dono === SUBAGENTE
  ? Object.entries(catalogo.agentes).filter(([, a]) => (a.skills ?? []).includes(fl.skill)).map(([n]) => n) : [fl.d.dono]);
/** O que um toolkit ainda traz de agente (descontinuado na 3.0.2): o aviso, uma vez por toolkit. */
const avisoAgentes = (nome, man) => ((man.agentes ?? []).length || (man.skills ?? []).some((s) => s.passo?.agente)
  ? [`toolkit ${nome}: \`agentes\` e \`passo.agente\` descontinuados na 3.0.2, ignorados: a skill do passo vai ao subagente da tarefa`] : []);

const porPartes = (a, b) => {
  const x = a.split(path.sep), y = b.split(path.sep);
  for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  return x.length - y.length;
};
const arquivosEm = (d) => fs.readdirSync(d, { recursive: true }).map((r) => path.join(d, r)).filter(existe);

/** O que o projeto mudou: {delta, padroes, avisos}. Recusa o override que o compilador e o agente não entenderiam: arquivo
 * órfão, operação desconhecida, trava liberada. `originais`: {nome do template em requisitos/: o template do toolkit}. */
export function override(projeto, fw, fluxos, originais = {}) {
  const delta = {}, padroes = [], avisos = [], erros = [];
  const rel = (f) => path.relative(projeto, f).split(path.sep).join("/");
  const lerFm = (f) => frente(ler(f), rel(f));
  const comBase = (f, original, rotulo) => {
    const b = lerFm(f).base;
    if (!b) erros.push(`${rel(f)}: sem \`base\` (crie a cópia pela setup: "customizar ${rotulo}")`);
    else if (b !== sha12(original)) avisos.push(`${rel(f)}: a base mudou desde a cópia (${b} → ${sha12(original)}): compare e funda à mão`);
  };
  const achados = [".sabia/fluxo", ".sabia/template"].filter((d) => ehDir(path.join(projeto, d))).flatMap((d) => arquivosEm(path.join(projeto, d)));
  const porFluxo = new Map();
  for (const f of achados.sort(porPartes)) {
    const r = path.relative(projeto, f).split(path.sep).slice(1);  // ["fluxo"|"template", ...]
    if (path.extname(f) !== ".md") erros.push(`${rel(f)}: só arquivos .md`);
    else if (r[0] === "template") {
      // requisitos/template-<tipo>.md vale sobre o template em vigor do tipo: o do toolkit que o desvia, ou o do Sabiá
      const doTk = r[1] === "requisitos" && r.length === 3 && tem(originais, r[2]);
      const original = doTk ? originais[r[2]] : path.join(fw, "template", ...r.slice(1));
      if (r.length !== 3 || !fs.existsSync(original)) erros.push(`${rel(f)}: não é template do Sabiá`);
      else {
        comBase(f, original, `template ${r[1]}/${r[2]}`);
        if (!doTk) padroes.push(`- template \`${r[1]}/${r[2]}\`: \`.sabia/template/${r[1]}/${r[2]}\` (no lugar do da skill)`);
      }
    } else {
      const q = r.length >= 4 ? r.slice(1, 3).join(".") : null;
      if (q === null || !tem(fluxos, q)) erros.push(`${rel(f)}: não é de um fluxo do Sabiá`);
      else porFluxo.set(q, [...(porFluxo.get(q) || []), [r.slice(3), f]]);
    }
  }
  for (const [q, arqs] of porFluxo) {
    const fl = fluxos[q], linhas = [], ids = fl.passos.map((x) => x.id), nomeMestre = `${fl.fluxo}.md`;
    const mestre = arqs.find(([r]) => r.length === 1 && r[0] === nomeMestre)?.[1];
    const ops = mestre ? lerFm(mestre) : {};
    const fora = Object.keys(ops).filter((k) => !["inserir", "remover", "liberar"].includes(k)).sort();
    if (fora.length) erros.push(`${q}: no ${nomeMestre} do projeto só valem inserir, remover e liberar (não ${fora.join(", ")})`);
    if (!vazio(ops.liberar)) erros.push(`${q}: nenhuma trava pode ser liberada (${ops.liberar})`);
    let ins = ops.inserir === undefined ? [] : ops.inserir, rem = ops.remover === undefined ? [] : ops.remover;
    if (!Array.isArray(ins) || !ins.every(ehObjeto) || !Array.isArray(rem)) {
      erros.push(`${q}: inserir é uma lista de {id, depois} e remover uma lista de ids`);
      ins = []; rem = [];
    }
    const removidos = new Set(rem);
    for (const r of rem) {
      const x = fl.passos.find((y) => y.id === r);
      if (!x || !x.removivel || !vazio(x.travas)) erros.push(`${q}: o passo ${r} não pode ser removido (só passo removivel e sem trava)`);
      else linhas.push(`- passo \`${r}\`: removido neste projeto`);
    }
    const novos = ins.map((o) => o.id), inseridos = new Map();
    for (const o of ins) {
      const i = o.id, depois = o.depois;
      if (typeof i !== "string" || !ID.test(i) || ids.includes(i) || novos.filter((n) => n === i).length > 1) erros.push(`${q}: inserir ${i}: id inválido, repetido ou que já existe no fluxo`);
      else if (i === "grafo") erros.push(`${q}: inserir ${i}: id reservado (o grafo gerado do fluxo)`);  // o compilador gera references/<fluxo>/grafo.md
      else if (!passoDe(fl.passos, depois) && !novos.includes(depois) || removidos.has(depois) || depois === i) erros.push(`${q}: inserir ${i} depois de ${depois}: o 'depois' não existe (ou foi removido)`);
      else inseridos.set(i, depois);
    }
    const visto = new Set();
    for (const i of inseridos.keys()) {  // sem ciclo: seguindo os 'depois', chega-se a um passo do fluxo
      const cadeia = new Set();
      let k = i;
      while (inseridos.has(k) && !cadeia.has(k)) { cadeia.add(k); k = inseridos.get(k); }
      if (inseridos.has(k) && !visto.has(i)) {
        erros.push(`${q}: inserir em ciclo (${[...cadeia].sort().join(", ")})`);
        for (const c of cadeia) visto.add(c);
      }
    }
    for (const [r, f] of arqs) {
      if (r.length === 1 && r[0] === nomeMestre) continue;
      const pid = r.length === 2 && r[0] === "passos" ? r[1].replace(/\.md$/, "") : null;
      const caminho = `.sabia/fluxo/${fl.skill}/${fl.fluxo}/passos/${pid}.md`;
      if (pid === null) erros.push(`${rel(f)}: fora de passos/`);
      else if (removidos.has(pid)) erros.push(`${caminho}: o passo foi removido no ${nomeMestre} (apague a cópia ou não o remova)`);
      else if (/^## (Travas|Desvios)\b/m.test(ler(f))) erros.push(`${caminho}: \`## Travas\` e \`## Desvios\` são gerados (catálogo e prompt); tire do arquivo`);
      else if (ids.includes(pid)) {
        comBase(f, arqPasso(fl, pid), `${q}.${pid}`);
        linhas.push(`- passo \`${pid}\`: leia \`${caminho}\` (no lugar do da skill)`);
      } else if (passoDe(fl.passos, pid)) avisos.push(`${caminho}: este passo agora faz parte de ${q}.${passoDe(fl.passos, pid).id}, e a cópia não é mais lida: leve o que ela muda para uma cópia dele (npx sabia skills copiar ${q}.${passoDe(fl.passos, pid).id}) e apague esta`);
      else if (inseridos.has(pid)) linhas.push(`- passo \`${pid}\` (inserido depois de \`${inseridos.get(pid)}\`): \`${caminho}\``);
      else erros.push(`${caminho}: não é passo de ${q} (passo novo → declare em \`inserir\` no ${nomeMestre})`);
    }
    const falta = [...inseridos.keys()].filter((i) => !existe(path.join(projeto, `.sabia/fluxo/${fl.skill}/${fl.fluxo}/passos/${i}.md`)));
    if (falta.length) erros.push(`${q}: inserido sem arquivo: ${falta.join(", ")}`);
    if (linhas.length) delta[q] = linhas;
  }
  if (erros.length) throw new Error(`override do projeto recusado (nada foi gravado):\n${erros.join("\n")}`);
  return { delta, padroes, avisos };
}

/** [pasta como o agentes.json a cita, pasta real] de um toolkit. */
function pastaDe(projeto, nome, t) {
  const pasta = (t.pasta ?? `~/.sabia/toolkits/${nome}/${t.versao}`).replace(/\/+$/, "");
  return [pasta, pasta.startsWith("~/") ? path.join(os.homedir(), pasta.slice(2)) : path.join(projeto, pasta)];
}

export const SKILLS_DO_PROJETO = ".agents/skills";
export const PASTAS_DE_SKILLS = [SKILLS_DO_PROJETO, ".kiro/skills", ".opencode/skills"];

/** Para onde as skills dos toolkits são copiadas no projeto (`pasta_skills` do agentes.json, decidido na setup):
 * `.agents/skills` (padrão: o Kiro IDE e o opencode leem sozinhos, o Kiro CLI pelo skill:// relativo) ou `por-alvo`,
 * uma cópia na pasta de cada ferramenta (`.kiro/skills`, `.opencode/skills`). A primeira é a que os agentes citam. */
export function pastasDasSkills(cfg) {
  if (cfg.pasta_skills !== "por-alvo") return [SKILLS_DO_PROJETO];
  const alvos = [...(cfg.alvos ?? ["kiro"])].sort((a, b) => (a === "kiro" ? -1 : b === "kiro" ? 1 : 0));
  return alvos.map((a) => (a === "kiro" ? ".kiro/skills" : ".opencode/skills"));
}

/** [como o agente cita, caminho real] de um arquivo do toolkit. No projeto, o manifesto fica na pasta do toolkit
 * (.sabia/toolkits/<nome>/) e as skills, copiadas para a pasta de skills do projeto: `skills/<x>/…` vai para lá.
 * A skill que mora na própria pasta (toolkit escrito no projeto) e a pasta do usuário (Sabiá anterior) ficam como estão. */
function arquivoDe(projeto, pasta, real, rel, base = SKILLS_DO_PROJETO) {
  if (!pasta.startsWith("~/") && rel.startsWith("skills/") && !existe(path.join(real, rel))) {
    const c = `${base}/${rel.slice("skills/".length)}`;
    return [c, path.join(projeto, c)];
  }
  return [`${pasta}/${rel}`, path.join(real, rel)];
}
const naoAchado = (nome, pasta) => `toolkit ${nome}: ${pasta}/toolkit.json não encontrado (rode \`sabia toolkits instalar\` no projeto, que traz para ele os toolkits de um Sabiá anterior, ou tire-o do agentes.json)`;

/** Tipos, critérios de revisão, verificacao e steering dos toolkits do projeto. O mesmo tipo ou item de critério de
 * revisão em dois toolkits é recusado. O Sabiá não compila conteúdo de toolkit. */
export function fonteToolkits(projeto, cfg, fw, fluxos) {
  const lerJson = (f) => (existe(f) ? JSON.parse(ler(f)) : {});
  const catalogo = lerJson(path.join(fw, "fluxo/tipos.json")).tipos ?? {};
  const rub = path.join(fw, "template/sa-revisar/criterios-revisao.md");
  const de = Object.fromEntries((existe(rub) ? [...ler(rub).matchAll(/^\| ([A-Z]\d+) \|/gm)].map((m) => m[1]) : []).map((r) => [`critério de revisão ${r}`, "Sabiá"]));
  const erros = [], avisos = [], agentesDeToolkit = [], porAgente = {}, porPasso = new Map(), extras = {}, rubricas = [], tabTipos = [], tabRubricas = [], originais = {};
  const doCatalogo = lerCatalogo(fw), donos = (c) => agentesDoFluxo(doCatalogo, fluxos[fluxoDe(c)]);
  const novoAg = () => ({ linhas: [], skills: [] });
  const meu = (chave, nome) => {  // a primeira dona fica; a segunda é colisão
    if (tem(de, chave)) { erros.push(`toolkit ${nome}: ${chave} já é de ${de[chave]}`); return false; }
    de[chave] = `toolkit ${nome}`;
    return true;
  };
  for (const [nome, t] of Object.entries(cfg.toolkits ?? {})) {
    const [pasta, real] = pastaDe(projeto, nome, t);
    const arq = (rel) => arquivoDe(projeto, pasta, real, rel, pastasDasSkills(cfg)[0]);
    if (!existe(path.join(real, "toolkit.json"))) {
      erros.push(naoAchado(nome, pasta));
      continue;
    }
    const man = lerJson(path.join(real, "toolkit.json"));
    avisos.push(...avisoAgentes(nome, man));
    for (const a of man.agentes ?? []) if (typeof a?.nome === "string" && ID.test(a.nome) && !a.nome.startsWith("sa-")) agentesDeToolkit.push(a.nome);
    const versao = `\`${nome}\` ${man.versao ?? ""}`.trimEnd();
    for (const [sg, q] of Object.entries(man.tipos ?? {})) {
      const tipo = catalogo[sg] ?? {};
      const ks = ["fluxo", "template"].filter((k) => ehObjeto(q) && tem(q, k));
      if (!ehObjeto(q) || vazio(tipo.desviavel) || tipo.pendente || !(man.skills ?? []).some((x) => x.caminho === q.skill)
        || ks.some((k) => typeof q[k] !== "string" || !existe(arq(dentro(q[k], nome))[1]))) {
        erros.push(`toolkit ${nome}: tipo ${sg} → ${ehObjeto(q) ? q.skill ?? "None" : q}: use {skill, fluxo, template} (fluxo e template opcionais);`
          + " o tipo tem de ser desviável e não pendente no catálogo, a skill uma das skills do toolkit"
          + (ks.length ? `, e o ${ks.join(" e o ")} arquivos da pasta do toolkit` : ""));
        continue;
      }
      // só os passos de "desviavel" do catálogo: nos outros passos de cria, o tipo é sempre do Sabiá
      const criam = tipo.desviavel.filter((c) => tem(fluxos, fluxoDe(c)));
      const papeis = man.skills.find((x) => x.caminho === q.skill).papeis ?? [];
      const aceitos = (c) => papeisDoFluxo(fluxos[fluxoDe(c)]) ?? [];
      const falta = criam.filter((c) => !papeis.some((p) => aceitos(c).includes(p)));
      if (falta.length) {
        for (const c of falta) erros.push(`toolkit ${nome}: tipo ${sg}: a skill ${q.skill} não traz o papel ${(papeisDoFluxo(fluxos[fluxoDe(c)]) ?? ["?"]).join(" ou ")} em papeis (dono do passo de desvio ${c})`);
        continue;
      }
      if (!meu(`tipo ${sg}`, nome)) continue;
      const sk = nomeSkill(q.skill);
      const fl = q.fluxo ? `\`${arq(q.fluxo)[0]}\`` : "";
      const copia = `.sabia/template/requisitos/template-${sg.toLowerCase()}.md`;
      let pd;
      if (q.template && existe(path.join(projeto, copia))) {  // a cópia do projeto vale sobre o template do toolkit
        originais[`template-${sg.toLowerCase()}.md`] = arq(dentro(q.template, nome))[1];
        pd = `o template \`${copia}\` (cópia do projeto sobre \`${arq(q.template)[0]}\`)`;
      } else pd = q.template ? `o template \`${arq(q.template)[0]}\`` : "";
      const segue = (fl ? ` e siga ${fl}` : "") + (pd ? ` com ${pd}` : "") || " e siga as references dela";
      for (const c of criam) for (const ag of donos(c)) {  // a skill vai a quem roda o passo de desvio (no fluxo de papel, quem tem a skill dele)
        if (!porPasso.has(ag)) porPasso.set(ag, new Map());
        const ps = porPasso.get(ag);
        ps.set(c, [...(ps.get(c) || []), `${sg} → carregue a skill \`${sk}\`${segue}`]);
        const sks = (porAgente[ag] ??= novoAg()).skills, id = `skill://${arq(q.skill)[0]}`;
        if (!sks.includes(id)) sks.push(id);
      }
      tabTipos.push(`| \`${sg}\` | \`${arq(q.skill)[0]}\` | ${(fl && pd ? `${fl} com ${pd}` : fl || pd) || "—"} | ${versao} | ${criam.map((c) => `\`${c}\``).join(", ")} |`);
    }
    for (const r of man.criterios_revisao ?? []) {
      if (!(r.id && r.verificacao && ["BLOQUEANTE", "IMPORTANTE", "SUGESTÃO"].includes(r.severidade)))
        erros.push(`toolkit ${nome}: critério de revisão ${r.id ?? "?"}: precisa de id, verificacao e severidade (BLOQUEANTE, IMPORTANTE ou SUGESTÃO)`);
      else if (meu(`critério de revisão ${r.id}`, nome)) {
        rubricas.push(`\`${r.id}\`${r.tipo ? ` (${r.tipo})` : ""} ${r.severidade} — ${r.verificacao} (toolkit \`${nome}\`)`);
        tabRubricas.push(`| \`${r.id}\` | ${r.tipo || "—"} | ${r.severidade} | ${r.verificacao} | ${versao} |`);
      }
    }
    if (man.skills_de) {  // receita: a skill vem intacta do repositório de origem e pode citar o framework de lá
      const linha = "Skills de receita (vêm intactas de outro repositório): se uma delas cita agente, comando ou skill que este projeto não tem, ignore a citação e siga o fluxo do Sabiá; o plano, o teste primeiro, a validação, a revisão e o commit continuam do Sabiá.";
      for (const ag of unicos((man.skills ?? []).flatMap((s) => s.papeis ?? []).flatMap((p) => AGENTES_DO_PAPEL[p] ?? [])))
        if (!(extras[ag] ??= []).includes(linha)) extras[ag].push(linha);
    }
    if (man.verificacao) (extras[HERDA] ??= []).push(`Na verificação (\`sa-verificar.verificar\`), a verificação de aceite do toolkit \`${nome}\`: ${man.verificacao}`);
    const at = errosDaAtualizacao(man);
    erros.push(...at.map((e) => `toolkit ${nome}: ${e}`));
    if (man.atualizacao && !at.length) {
      const linha = `Na atualização de versão (\`sa-planejamento.atualizacao\` e os itens dela), a receita do toolkit \`${nome}\`: a skill \`${nomeSkill(man.atualizacao.skill)}\`${COMANDOS_DA_ATUALIZACAO.filter((k) => man.atualizacao[k]).map((k) => `; ${k}: \`${man.atualizacao[k]}\``).join("")}`;
      for (const ag of ["sa-especificador", HERDA]) (extras[ag] ??= []).push(linha);
    }
    for (const s of man.steering ?? []) {
      if (!existe(arq(dentro(s.caminho, nome))[1])) {
        erros.push(`toolkit ${nome}: steering ${s.caminho} não existe na pasta do toolkit`);
        continue;
      }
      for (const ag of unicos((s.papeis ?? []).flatMap((p) => AGENTES_DO_PAPEL[p] ?? [])))
        (extras[ag] ??= []).push(`Steering do toolkit \`${nome}\`: leia \`${arq(s.caminho)[0]}\` antes de começar.`);
    }
  }
  if (erros.length) throw new Error(`toolkits do projeto recusados (nada foi gravado):\n${erros.join("\n")}`);
  for (const [ag, ps] of porPasso)
    porAgente[ag].linhas.push(`Tipos com skill de toolkit (⇢ no passo de desvio do tipo): ${[...ps].map(([c, ls]) => `no passo \`${c}\`, ${ls.join("; ")}`).join("; ")}`
      + ". O artefato desse tipo sai pela skill do toolkit (ligada a você), que lê o fluxo e o template da linha pelo caminho"
      + " (sem eles, as references dela), no arquivo da coluna Arquivo do catálogo (`references/tipos.md` da skill `sabia`);"
      + " depois volte ao passo. Os demais tipos seguem o passo. O catálogo, a revisão e a aprovação continuam do Sabiá.");
  if (rubricas.length)
    (porAgente[HERDA] ??= novoAg()).linhas.push(`Na revisão (\`sa-revisar.revisar\`), os itens de critério de revisão dos toolkits (acrescentam aos dos critérios de revisão do artefato; nenhum troca um item do Sabiá): ${rubricas.join("; ")}.`);
  for (const [ag, ls] of Object.entries(extras)) (porAgente[ag] ??= novoAg()).linhas.push(...ls);
  // a seção Tipos com skill de toolkit do sabia.md: o que vale na sessão sem agente
  const tabela = [];
  for (const [cab, linhas] of [[["| Tipo | Skill | Fluxo e template | Toolkit | Passo de desvio |", "|---|---|---|---|---|"], tabTipos],
    [["| Item de critério de revisão | Tipo | Severidade | Verificação | Toolkit |", "|---|---|---|---|---|"], tabRubricas]])
    if (linhas.length) tabela.push(...(tabela.length ? [""] : []), ...cab, ...linhas);
  return { porAgente, tabela, originais, avisos, agentesDeToolkit };
}

/** O delta no prompt: os fluxos que o agente roda (os de que é dono e os de papel da skill dele) e que o projeto mudou, e
 *  os padrões trocados, para todos. */
function textoFluxos(nome, fluxos, delta, padroes, catalogo) {
  const blocos = Object.entries(fluxos).filter(([q, fl]) => agentesDoFluxo(catalogo, fl).includes(nome) && tem(delta, q)).map(([q]) => `Fluxo \`${q}\`:\n${delta[q].join("\n")}`);
  if (padroes.length) blocos.push(padroes.join("\n"));
  return blocos.length ? `O que este projeto mudou (vale sobre o SKILL.md):\n${blocos.join("\n")}` : "";
}

/** Resolve os `passos` do agentes.json pelas skills com `passo` dos toolkit.json: a skill vai a quem roda o passo (e,
 *  dele, ao subagente da tarefa). O `agente` do passo é ignorado (agentes de toolkit saíram na 3.0.2). */
function resolverPassos(projeto, cfg, fluxos, catalogo) {
  const porAgente = {};
  for (const e of cfg.passos ?? []) {
    if (!tem(cfg.toolkits ?? {}, e.toolkit)) throw new Error(`agentes.json: passo de toolkit sem entrada em \`toolkits\`: ${e.toolkit ?? "None"}`);
    const [pasta, real] = pastaDe(projeto, e.toolkit, cfg.toolkits[e.toolkit]);
    const arq = (rel) => arquivoDe(projeto, pasta, real, dentro(rel, e.toolkit), pastasDasSkills(cfg)[0]);
    if (!existe(path.join(real, "toolkit.json"))) throw new Error(naoAchado(e.toolkit, pasta));
    const man = JSON.parse(ler(path.join(real, "toolkit.json")));
    const sk = (man.skills ?? []).find((x) => x.caminho === e.skill && x.passo);
    if (!sk) throw new Error(`toolkit ${e.toolkit}: não há skill com \`passo\` em ${e.skill}`);
    const ext = sk.passo;
    const [fl, pid] = gancho(ext, fluxos, e.toolkit);
    const aceitos = papeisDoFluxo(fl) ?? [];
    if (!(sk.papeis ?? []).some((p) => aceitos.includes(p)))
      throw new Error(`toolkit ${e.toolkit}: a skill ${e.skill} não traz o papel ${(aceitos.length ? aceitos : ["?"]).join(" ou ")} em papeis (dono do passo ${pid})`);
    for (const dono of agentesDoFluxo(catalogo, fl)) {
      const d = (porAgente[dono] ??= { skills: [], subagentes: [], passos: [] });
      d.skills.push(`skill://${arq(e.skill)[0]}`);
      d.passos.push({ skill: nomeSkill(e.skill), para: ext.para, passo: pid, arquivos: ext.arquivos ?? [] });
    }
  }
  return { porAgente };
}

/** Os desvios de toolkit no prompt do dono: a configuração decide, nada é marcado no status.md nem no tasks.md. No passo
 *  que roda num subagente (a tarefa), quem carrega a skill é o subagente. */
function textoPassos(passos) {
  return unicos(passos.map((x) => x.passo)).map((pid) => {
    const regras = passos.filter((y) => y.passo === pid).map((x) => {
      const quando = `\`${x.para}\`${x.arquivos.length ? ` (arquivos ${x.arquivos.map((a) => `\`${a}\``).join(", ")})` : ""}`;
      return `${quando} → carregue a skill \`${x.skill}\` e faça o passo por ela`;
    });
    return `Desvios de toolkit no passo \`${pid}\` (⇢ na tabela do fluxo): o que casa vai ao toolkit, sem perguntar à pessoa e sem marcar no \`status.md\` nem no \`tasks.md\` (no passo ↳ subagente, a skill vai junto ao pedido do subagente): ${regras.join("; ")}.`;
  }).join("\n");
}

/** O esquema fechado do agentes.json: chave fora dele nunca é ignorada em silêncio. Devolve os avisos das chaves
 * descontinuadas (elm.regras, agentes.<n>.permissao e os agentes que saíram na 3.0.2), que são ignoradas para a
 * migração passar. */
export function validarCfg(cfg, catalogo) {
  const erros = [], avisos = [];
  const fora = Object.keys(cfg).filter((k) => !CHAVES.has(k)).sort();
  if (fora.length) erros.push(`chave fora do esquema ${pyLista(fora)}`);
  erros.push(...errosDeEquipes(cfg), ...errosDeRepositorios(cfg));
  if (!["kiro", "openspec"].includes(cfg.formato_spec ?? "kiro")) erros.push(`formato_spec '${cfg.formato_spec}': use kiro ou openspec`);
  if (cfg.pasta_skills !== undefined && cfg.pasta_skills !== "por-alvo") erros.push(`pasta_skills '${cfg.pasta_skills}': use "por-alvo" ou tire a chave (.agents/skills)`);
  const pb = cfg.prefixo_branch;
  if (pb !== undefined && pb !== null && !(typeof pb === "object" && !Array.isArray(pb) && Object.keys(pb).sort().join() === "bug,fatia,urgente" && Object.values(pb).every((v) => typeof v === "string")))
    erros.push('prefixo_branch: use {"fatia": "<prefixo>", "bug": "<prefixo>", "urgente": "<prefixo>"}, um prefixo por tipo (ex.: feature/, bugfix/ e hotfix/)');
  const validar = cfg.validar_spec ?? false;
  if (typeof validar !== "boolean") erros.push(`validar_spec '${validar}': use true ou false`);
  else if (validar && cfg.formato_spec !== "openspec") erros.push("validar_spec: só com formato_spec openspec (o Kiro não tem validador de spec em linha de comando)");
  const elm = cfg.elm ?? false;
  if (elm !== false && !(ehObjeto(elm) && Object.keys(elm).every((k) => ["pa", "bundle", "regras", "itens", "requisitos"].includes(k)) && ["itens", "requisitos"].every((k) => elm[k] === undefined || typeof elm[k] === "boolean")))
    erros.push('elm: false ou {"pa", "itens": true | false, "requisitos": true | false, "bundle"}');
  else if (ehObjeto(elm) && elm.itens === false && elm.requisitos === false) erros.push("elm: sem os itens de trabalho e sem os requisitos, use false");
  else if (ehObjeto(elm) && tem(elm, "regras")) avisos.push("elm.regras: chave descontinuada, ignorada (as tools do ELM ficam no padrão do harness); tire-a do agentes.json");
  // o glossário é escolha do projeto: o GL do DOORS (só com ELM), um arquivo do repositório, ou nenhum
  const gl = cfg.glossario;
  if (gl === "doors") { if (!elmDe(cfg)?.requisitos) erros.push('glossario "doors": só com os requisitos no ELM (a chave elm); sem eles, use ".sabia/glossario.md" ou null'); }
  else if (gl !== undefined && gl !== null && !(typeof gl === "string" && gl.endsWith(".md") && !path.isAbsolute(gl) && !gl.split(/[\\/]/).includes("..")))
    erros.push(`glossario '${gl}': use "doors" (o GL do DOORS, com ELM), o arquivo do repositório (ex.: ".sabia/glossario.md") ou null`);
  for (const [n, a] of Object.entries(cfg.agentes ?? {})) {
    if (n === "sa-autopilot") avisos.push(`agentes.${n}: descontinuada, ignorada (o agente saiu na 3.0.2); tire-a do agentes.json`);
    else if (REMOVIDOS.includes(n)) avisos.push(`agentes.${n}: descontinuada: o que ela tinha passou ao ${HERDA}; mova para agentes.${HERDA} no agentes.json`);
    else if (!tem(catalogo.agentes, n)) { erros.push(`agente desconhecido ${n}; use ${pyLista(Object.keys(catalogo.agentes))}`); continue; }
    if (n === "sa-autopilot") continue;
    const f = Object.keys(a ?? {}).filter((k) => !CHAVES_AGENTE.has(k) && !DESCONTINUADAS_AGENTE.has(k)).sort();
    if (f.length) erros.push(`agentes.${n}: chave fora do esquema ${pyLista(f)}; use ${pyLista([...CHAVES_AGENTE].sort())}`);
    for (const k of Object.keys(a ?? {}).filter((x) => DESCONTINUADAS_AGENTE.has(x))) avisos.push(`agentes.${n}.${k}: chave descontinuada, ignorada (a capacidade vem do catalogo.json); tire-a do agentes.json`);
  }
  if (erros.length) throw new Error(`agentes.json: ${erros.join("; ")}`);
  return avisos;
}

/** O agentes.json no formato desta versão, sem perguntar: as chaves dos agentes que saíram passam ao sa-desenvolvedor
 *  (a do sa-autopilot sai), as chaves descontinuadas saem, o passos[].agente sai, a sigla da equipe vai a minúsculas e `sabia` vai à versão. → {cfg, linhas},
 *  com uma linha por mudança (vazia: nada muda). */
export function migrarCfg(cfg, versao) {
  const novo = structuredClone(cfg), linhas = [];
  if (novo.agentes && REMOVIDOS.some((n) => tem(novo.agentes, n))) {
    const saem = REMOVIDOS.filter((n) => tem(novo.agentes, n));
    novo.agentes = semRemovidos(novo.agentes);
    linhas.push(`agentes.${saem.join(", agentes.")}: ${saem.some((n) => n !== "sa-autopilot") ? `as skills e os MCPs passam ao agentes.${HERDA}` : "sai"} (o agente saiu na 3.0.2)`);
  }
  for (const [n, a] of Object.entries(novo.agentes ?? {}))
    for (const k of Object.keys(a ?? {}).filter((x) => DESCONTINUADAS_AGENTE.has(x))) { delete a[k]; linhas.push(`agentes.${n}.${k}: sai (descontinuada)`); }
  if (novo.elm && typeof novo.elm === "object" && tem(novo.elm, "regras")) { delete novo.elm.regras; linhas.push("elm.regras: sai (descontinuada)"); }
  const comAgente = (novo.passos ?? []).filter((p) => tem(p, "agente"));
  for (const p of comAgente) delete p.agente;
  if (comAgente.length) linhas.push(`passos: sai o agente de ${comAgente.map((p) => p.toolkit).join(", ")} (agente de toolkit saiu na 3.0.2)`);
  for (const e of Array.isArray(novo.equipes) ? novo.equipes : [])
    if (typeof e?.sigla === "string" && e.sigla !== e.sigla.toLowerCase()) { linhas.push(`equipes: sigla ${e.sigla} → ${e.sigla.toLowerCase()} (só em minúsculas)`); e.sigla = e.sigla.toLowerCase(); }
  if (versao && novo.sabia !== undefined && novo.sabia !== versao) { linhas.push(`sabia: ${novo.sabia} → ${versao}`); novo.sabia = versao; }
  return { cfg: novo, linhas };
}

/** As skills e os MCPs das chaves dos agentes que saíram (sa-pesquisador, sa-revisor, sa-verificador) somam-se aos do
 *  sa-desenvolvedor; a do sa-autopilot é ignorada. */
function semRemovidos(agentes = {}) {
  const out = Object.fromEntries(Object.entries(agentes).filter(([n]) => !REMOVIDOS.includes(n)));
  for (const n of REMOVIDOS.filter((x) => x !== "sa-autopilot" && tem(agentes, x))) {
    const h = (out[HERDA] = { ...(out[HERDA] ?? {}) });
    for (const k of ["skills", "mcp"]) if ((agentes[n]?.[k] ?? []).length) h[k] = unicos([...(h[k] ?? []), ...agentes[n][k]]);
  }
  return out;
}

/** O agente `nome` (sa-*), com as skills dos toolkits ligadas a ele e o que o projeto mudou nos fluxos dele. */
function agente(nome, catalogo, cfg, fw, { ext, fluxo = "" } = {}) {
  const mcpSabia = ["gitlabpr", ...(vazio(cfg.elm) ? [] : ["elm"])];
  const p = catalogo.agentes[nome], extra = cfg.agentes?.[nome] ?? {};
  ext ??= { skills: [], subagentes: [], passos: [] };
  const subsProjeto = [...(extra.subagentes ?? []), ...ext.subagentes];
  const subagentes = unicos([...p.subagentes, ...subsProjeto.map((s) => s.nome)]);
  const skillsProjeto = unicos([...(extra.skills ?? []), ...ext.skills]);
  const nomes = skillsProjeto.map(nomeSkill);
  let prompt = ler(path.join(assets(fw), "agents", `${nome}.md`));
  const trocar = (de, por) => { prompt = prompt.split(de).join(por); };
  trocar("{{SKILLS_EXTRAS}}", nomes.length ? `Skills do projeto ligadas a você: ${lista(nomes)} — carregue a do artefato antes de escrevê-lo.` : "");
  trocar("{{PASSOS}}", textoPassos(ext.passos));
  trocar("{{SUBAGENTES}}", subsProjeto.length ? `Subagentes do projeto: ${subsProjeto.map((s) => `\`${s.nome}\` (${s.para})`).join(", ")}` : "");
  prompt = [prompt.trimEnd(), ...[fluxo, CHAMADA].filter(Boolean)].join("\n\n");
  // glossário ou ADR "não há" (null): a linha do prompt que cita o caminho sai
  // o ADR sem a chave vai a .sabia/adr (o padrão do Sabiá 3); null = o projeto não usa
  const caminhos = { GLOSSARIO: cfg.glossario === "doors" ? "o GL do DOORS" : cfg.glossario, ADR: cfg.adr === undefined ? ".sabia/adr" : cfg.adr };
  prompt = prompt.split("\n").filter((l) => ![...l.matchAll(PH)].some((m) => tem(caminhos, m[1]) && vazio(caminhos[m[1]]))).join("\n");
  prompt = prompt.replace(PH, (t, n) => (tem(caminhos, n) ? caminhos[n] : t));
  prompt = `${prompt.replace(/\n{3,}/g, "\n\n").trimEnd()}\n`;
  return { name: nome, description: p.descricao, mode: p.mode, capacidade: p.capacidade, prompt,
    mcp: unicos([...mcpSabia, ...(extra.mcp ?? [])]), skills: p.skills, skills_projeto: skillsProjeto, subagentes, modelo: extra.modelo };
}

/** .kiro/agents/<nome>.json: só nomes de capability em tools (os limites finos vão no prompt); subagent quando o agente
 *  lança a própria cópia. */
export function kiro(a) {
  const k = { name: a.name, description: a.description, prompt: a.prompt,
    tools: ["read", "write", "shell", ...(a.subagentes.length ? ["subagent"] : []), ...a.mcp.map((m) => `@${m.replace(/\/\*$/, "")}`)],
    resources: ["file://.kiro/steering/sabia.md", ...a.skills.map((s) => `skill://${SKILLS_DO_PROJETO}/${s}/SKILL.md`), ...a.skills_projeto],
    // os MCPs do Sabiá (gitlabpr, elm) ficam no .kiro/settings/mcp.json do projeto, gravado pelo npx sabia instalar
    includeMcpJson: true, includePowers: true };
  if (a.modelo) k.model = a.modelo;
  return k;
}

/** YAML do frontmatter: strings em JSON (escalar entre aspas válido em YAML), mapas aninhados. */
function yaml(d, ind = 0) {
  return Object.entries(d).flatMap(([k, v]) => {
    const chave = " ".repeat(ind) + JSON.stringify(k);
    if (ehObjeto(v)) return [`${chave}:`, ...yaml(v, ind + 2)];
    if (Array.isArray(v) && v.some(ehObjeto)) return [`${chave}:`, ...v.map((x) => `${" ".repeat(ind + 2)}- { ${Object.entries(x).map(([c, y]) => `${JSON.stringify(c)}: ${JSON.stringify(y)}`).join(", ")} }`)];
    if (Array.isArray(v)) return [`${chave}: [${v.map((x) => JSON.stringify(x)).join(", ")}]`];
    return [`${chave}: ${JSON.stringify(v)}`];
  });
}

/** .opencode/agents/<nome>.md: mode e o mínimo de permissions (subagent só para a própria cópia e os subagentes do
 *  projeto, e skill), com o prompt no corpo. No formato da V2, a última regra que casa vence: o `*` vem antes da exceção. */
export function opencode(a) {
  const regras = (action, geral, liberados) => [["*", geral], ...unicos(liberados).map((r) => [r, "allow"])].map(([resource, effect]) => ({ action, resource, effect }));
  const permissions = [...regras("subagent", "deny", a.subagentes),
    ...regras("skill", "deny", [...a.skills, ...a.skills_projeto.map(nomeSkill)]),
    ...regras("external_directory", "ask", ["~/.sabia/*"])];
  const fr = { description: a.description, mode: a.mode, ...(a.modelo ? { model: a.modelo } : {}), permissions };
  return `---\n${yaml(fr).join("\n")}\n---\n\n${a.prompt}`;
}

/** Marcador que sobrou no prompt e, no Kiro, caminho dos resources que não existe ou é absoluto. */
export function problemas(a, projeto, caminhos = true) {
  const out = unicos(a.prompt.match(/\{\{[A-Z_]+\}\}/g) ?? []).sort().map((m) => `${a.name}: sobrou ${m}`);
  for (const r of caminhos ? kiro(a).resources : []) {
    const caminho = r.split("://").slice(1).join("://");
    if (caminho.startsWith("/") || caminho.startsWith("\\") || /^[A-Za-z]:/.test(caminho) || caminho.includes("\\") || caminho.includes("$")) {
      out.push(`${a.name}: caminho absoluto ou com variável: ${r}`);
      continue;
    }
    const alvo = caminho.startsWith("~/") ? path.join(os.homedir(), caminho.slice(2)) : path.join(projeto, caminho);
    // o steering é gravado pela setup no mesmo passo, depois do "ok" ao resumo
    if (!caminho.includes("*") && r !== "file://.kiro/steering/sabia.md" && !existe(alvo)) out.push(`${a.name}: não existe: ${r}`);
  }
  return out;
}

/** Tabela markdown do que cada agente recebeu. */
export function resumo(agentes) {
  const cel = (xs) => lista(xs) || "➖";
  const linhas = ["| Agente | Mode | Capacidade | Skills do Sabiá | Skills do projeto | MCP | Subagentes |", "|---|---|---|---|---|---|---|"];
  for (const a of Object.values(agentes)) {
    linhas.push(`| **${a.name}** | ${a.mode} | ${a.capacidade} | ${cel(a.skills)} | ${cel(a.skills_projeto.map(nomeSkill))} | ${cel(a.mcp)} | ${cel(a.subagentes)} |`);
  }
  return `${linhas.join("\n")}\n`;
}

/** A tabela da seção Equipes do sabia.md, do `equipes` do agentes.json. */
export function tabelaDeEquipes(cfg) {
  const linha = (cs) => `| ${cs.map((c) => String(c).replace(/\|/g, "\\|")).join(" | ")} |`;
  return [linha(["Sigla", "Equipe", "Pasta (`<planejamento>`)", "Branch base", "Id"]), "|---|---|---|---|---|",
    ...lerEquipes(cfg).equipes.map((e) => linha([`\`${e.sigla}\``, e.nome, `\`${e.planejamento}\``, `\`${e.branch_base}\``, `\`${e.sigla}-ft-nnn\``]))];
}

/** Seções e linhas de tabela do modelo que faltam (ou sobram) no .sabia/sabia.md do projeto. */
export function conferirSabiaMd(projeto, fw) {
  const f = path.join(projeto, ".sabia", "sabia.md");
  if (!existe(f) || !ler(f).startsWith("---\ninclusion: always")) return [];  // sem o front-matter do modelo: não foi montado pela setup
  const livres = new Set(["Equipes", "Repositórios", "ELM", "Desvios de toolkit", "Tipos com skill de toolkit", "Regras aprendidas"]);
  const rotulos = (texto) => {
    let sec = null;
    const out = new Set();
    for (const linha of texto.split(/\r\n|\n|\r/)) {
      if (linha.startsWith("## ")) { sec = linha.slice(3).trim(); out.add(`## ${sec}`); continue; }
      const m = linha.match(/^\|\s*([^|]+?)\s*\|/);
      if (!livres.has(sec) && m && ![...m[1]].every((c) => "-: ".includes(c)) && !m[1].includes("<")) out.add(`${sec} › ${m[1]}`);
    }
    return out;
  };
  // a Situação só existe no projeto do zero, até o esqueleto chegar, a Toolkits só com um tipo sem toolkit e a Repositórios
  // só com mais de um: a falta delas não é desvio do modelo
  const opcionais = new Set(["Projeto › Situação", "Projeto › Toolkits", "## Repositórios"]);
  const modelo = new Set([...rotulos(ler(path.join(assets(fw), "steering", "sabia.md")))].filter((x) => !opcionais.has(x))), atual = rotulos(ler(f));
  for (const x of opcionais) atual.delete(x);
  const dif = (a, b) => [...a].filter((x) => !b.has(x)).sort();
  return [["sem estas linhas do", dif(modelo, atual)], ["com linhas que não estão no", dif(atual, modelo)]].filter(([, x]) => x.length)
    .map(([o, x]) => `.sabia/sabia.md ${o} modelo (assets/steering/sabia.md): ${x.join(", ")}; monte o arquivo pelo modelo`);
}

/** {agentes, avisos, tabelaTipos}: os 2 agentes, no formato interno que kiro() e opencode() traduzem. */
export function gerar(projeto, cfg, framework) {
  const fw = framework ?? padraoFw(projeto);
  if (!existe(path.join(fw, CATALOGO))) throw new Error(`${fw} não tem o Sabiá: na raiz do projeto, rode \`npx sabia instalar\`, ou passe --framework`);
  const catalogo = lerCatalogo(fw);
  const descontinuadas = validarCfg(cfg, catalogo);
  cfg = { ...cfg, agentes: semRemovidos(cfg.agentes) };
  const { fluxos } = carregar(fw);
  if (!Object.keys(fluxos).length) throw new Error(`${fw} não tem os fluxos (fluxo/ ausente ou sem definições de fluxo): na raiz do projeto, rode \`npx sabia instalar\`, ou passe --framework`);
  const tk = fonteToolkits(projeto, cfg, fw, fluxos);
  const { delta, padroes, avisos } = override(projeto, fw, fluxos, tk.originais);
  avisos.push(...descontinuadas, ...tk.avisos);
  const plugin = path.join(fw, "plugin.json");
  if (cfg.sabia && fs.existsSync(plugin)) {
    const instalado = JSON.parse(ler(plugin)).version;
    if (instalado !== cfg.sabia) avisos.push(`o projeto foi configurado com o Sabiá ${cfg.sabia} e o seu é o ${instalado}: atualize um dos dois`);
  }
  const { porAgente } = resolverPassos(projeto, cfg, fluxos, catalogo);
  for (const [n, t] of Object.entries(tk.porAgente)) (porAgente[n] ??= { skills: [], subagentes: [], passos: [] }).skills.push(...t.skills);  // a skill do tipo vai ao dono do passo de desvio do tipo
  const agentes = {};
  for (const n of Object.keys(catalogo.agentes))
    agentes[n] = agente(n, catalogo, cfg, fw, { ext: porAgente[n], fluxo: [textoFluxos(n, fluxos, delta, padroes, catalogo), ...(tk.porAgente[n]?.linhas ?? [])].filter(Boolean).join("\n\n") });
  return { agentes, avisos, tabelaTipos: tk.tabela, agentesDeToolkit: tk.agentesDeToolkit };
}

/** {caminho: conteúdo} de cada alvo. */
export function arquivos(agentes, projeto, alvos) {
  const out = {};
  for (const [nome, a] of Object.entries(agentes)) {
    if (alvos.includes("kiro")) out[path.join(projeto, ".kiro/agents", `${nome}.json`)] = `${JSON.stringify(kiro(a), null, 2)}\n`;
    if (alvos.includes("opencode")) out[path.join(projeto, ".opencode/agents", `${nome}.md`)] = opencode(a);
  }
  return out;
}

/** O template do Sabiá é citado como `<skill>/<nome>.md` ou `requisitos/template-<tipo>.md`; o resto é o caminho de um arquivo de toolkit. */
const ehTemplateDoSabia = (id) => /^[^/~.][^/]*\/[^/]+\.md$/.test(id) && !path.isAbsolute(id);
/** O arquivo de toolkit como o `sabia.md` o cita: `~/…`, absoluto ou relativo à raiz do projeto. */
const caminhoDoToolkit = (id, projeto = ".") => (id.startsWith("~/") ? path.join(os.homedir(), id.slice(2)) : path.resolve(projeto, id));

/** `sabia skills base <id>`: o id do passo (sa-x.f.p), o template (sa-x/nome.md, requisitos/template-<tipo>.md) ou o caminho do template de um toolkit. */
export function baseDe(id, framework, projeto) {
  const fw = framework ?? padraoFw(projeto), p = id.split(".");
  const fl = p.length === 3 && !id.includes("/") ? carregar(fw).fluxos[p.slice(0, 2).join(".")] : undefined;
  const f = fl ? arqPasso(fl, p[2]) : ehTemplateDoSabia(id) ? path.join(fw, "template", id) : caminhoDoToolkit(id, projeto);
  if (!existe(f)) throw new Error(`não existe no framework: ${id} (${f})`);
  return sha12(f);
}

/**
 * `sabia skills copiar <id>`: a cópia de um passo ou template para customizar, em .sabia/fluxo/<skill>/<fluxo>/passos/ ou
 * .sabia/template/: a `base` (o sha do original no framework) e o corpo compilado de .agents/skills/, com os links
 * realocados para a pasta da cópia (continuam relativos ao arquivo, como diz o aviso no topo). A cópia que já existe fica.
 * Devolve o caminho da cópia, relativo ao projeto.
 */
export function copiaDe(id, { projeto = ".", framework } = {}) {
  const raiz = path.resolve(projeto), base = baseDe(id, framework ?? padraoFw(raiz), raiz), p = id.split(".");
  const skills = path.join(raiz, SKILLS_DO_PROJETO);
  let origem, destino;
  if (p.length === 3 && !id.includes("/")) {
    origem = path.join(skills, p[0], "references", p[1], `${p[2]}.md`);
    destino = path.join(raiz, ".sabia/fluxo", p[0], p[1], "passos", `${p[2]}.md`);
  } else if (ehTemplateDoSabia(id)) {
    const [s, nome] = id.split("/");
    origem = s === "requisitos" ? path.join(skills, "sabia/references/template", id) : path.join(skills, s, "references/template", nome);
    destino = path.join(raiz, ".sabia/template", s, nome);
  } else {  // o template de um tipo, de um toolkit: vale sobre ele a cópia de requisitos/ com o mesmo nome
    origem = caminhoDoToolkit(id, raiz);
    destino = path.join(raiz, ".sabia/template/requisitos", path.basename(origem));
  }
  const rel = path.relative(raiz, destino).split(path.sep).join("/");
  if (existe(destino)) throw new Error(`${rel} já existe: edite essa cópia (ou apague-a para copiar de novo)`);
  if (!existe(origem)) throw new Error(`falta ${path.relative(raiz, origem)} (rode na raiz: npx sabia atualizar)`);
  const corpo = realocarLinks(ler(origem), path.dirname(origem), path.dirname(destino)).replace(/^---\n[\s\S]*?\n---\n/, "");
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, `---\n${JSON.stringify({ base })}\n---\n${corpo}`);
  return rel;
}

const PREFIXO_TK = "~/.sabia/toolkits/";

/** As pastas que o opencode varre atrás das skills de cada toolkit (a chave `skills` do opencode.json): só as que não
 * estão em .agents/skills/, que ele lê sozinho (o toolkit escrito no projeto, com a skill na própria pasta, e o de
 * um Sabiá anterior, na pasta do usuário). */
export function pastasDeSkills(projeto, cfg) {
  const out = [];
  for (const [nome, t] of Object.entries(cfg.toolkits ?? {})) {
    const [pasta, real] = pastaDe(projeto, nome, t), f = path.join(real, "toolkit.json");
    if (!existe(f)) continue;
    for (const s of JSON.parse(ler(f)).skills ?? []) {
      if (arquivoDe(projeto, pasta, real, dentro(s.caminho, nome))[0].startsWith(".agents/")) continue;  // na pasta do projeto: o opencode já a lê
      const pai = path.posix.dirname(path.posix.dirname(dentro(s.caminho, nome)));
      const p = pai === "." ? pasta : `${pasta}/${pai}`;
      if (!out.includes(p)) out.push(p);
    }
  }
  return out;
}

/** O opencode.json com as pastas dos toolkits na chave `skills` (as de fora do Sabiá ficam) e as cópias antigas em
 * .opencode/skills/ das skills desses toolkits, que agora sairiam em dobro. {arquivos: {caminho: conteúdo|null}, avisos}. */
export function skillsDoOpencode(projeto, cfg) {
  const f = path.join(projeto, "opencode.json"), avisos = [], arquivos = {};
  const pastas = pastasDeSkills(projeto, cfg);
  if (!existe(f) && existe(path.join(projeto, "opencode.jsonc"))) {
    if (pastas.length) avisos.push(`opencode.jsonc: acrescente à chave "skills" ${pastas.map((p) => `"${p}"`).join(", ")} (o Sabiá não reescreve JSONC)`);
  } else {
    let j = {};
    if (existe(f)) try { j = JSON.parse(ler(f)); } catch (e) { throw new Error(`opencode.json: ${e.message}`); }
    // a V1 separava paths e urls; na V2 é uma lista só
    const atuais = Array.isArray(j.skills) ? j.skills : [...(j.skills?.paths ?? []), ...(j.skills?.urls ?? [])];
    const fora = atuais.filter((p) => typeof p !== "string" || !p.startsWith(PREFIXO_TK));
    const lista = [...fora.filter((p) => !pastas.includes(p)), ...pastas];
    const novo = { ...(existe(f) ? {} : { $schema: "https://opencode.ai/config.json" }), ...j };
    if (lista.length) novo.skills = lista; else delete novo.skills;
    if (JSON.stringify(novo) !== JSON.stringify(j) && (existe(f) || lista.length)) arquivos[f] = `${JSON.stringify(novo, null, 2)}\n`;
  }
  for (const [nome, t] of Object.entries(cfg.toolkits ?? {})) {
    const real = pastaDe(projeto, nome, t)[1], m = path.join(real, "toolkit.json");
    if (!existe(m) || pastasDasSkills(cfg).includes(".opencode/skills")) continue;  // por-alvo: a cópia é essa
    for (const s of JSON.parse(ler(m)).skills ?? []) {
      const pasta = path.posix.dirname(s.caminho);
      if (pasta === ".") continue;
      const copia = path.join(projeto, ".opencode/skills", path.posix.basename(pasta));
      if (existe(path.join(copia, "SKILL.md"))) arquivos[copia] = null;
    }
  }
  return { arquivos, avisos };
}

/** Gera (e, com `gravar`, escreve) os agentes do projeto; devolve o texto do relatório, o resultado e os arquivos tocados. */
export function gerarProjeto({ projeto = ".", config, alvo, framework, gravar = false } = {}) {
  const raiz = path.resolve(projeto);
  let cfg;
  try {
    cfg = JSON.parse(ler(config ?? path.join(raiz, ".sabia/config/agentes.json")));
  } catch (e) {
    throw new Error(`agentes.json: ${e.message}`);
  }
  const alvos = alvo ? alvo.split(",") : cfg.alvos ?? ["kiro"];
  const fora = alvos.filter((a) => !ALVOS.includes(a)).sort();
  if (fora.length) throw new Error(`alvo desconhecido ${pyLista(fora)}; use ${ALVOS.join(", ")}`);
  const r = gerar(raiz, cfg, framework);
  const erros = Object.values(r.agentes).flatMap((a) => problemas(a, raiz, alvos.includes("kiro")));
  if (erros.length) throw new Error(erros.join("\n"));
  const linhas = [];
  // os agentes que saíram (os 4 da 3.0.2 e os de toolkit): o arquivo gerado antes, nos dois alvos, sai
  for (const [nome, porque] of [...REMOVIDOS.map((n) => [n, "o agente saiu na 3.0.2"]), ...unicos(r.agentesDeToolkit).map((n) => [n, "agente de toolkit: saiu na 3.0.2"])])
    for (const f of [path.join(raiz, ".kiro/agents", `${nome}.json`), path.join(raiz, ".opencode/agents", `${nome}.md`)]) {
      if (!existe(f) || tem(r.agentes, nome)) continue;
      if (gravar) fs.rmSync(f);
      linhas.push(`${gravar ? "removido" : "sai"} ${f} (${porque})`);
    }
  for (const [f, novo] of Object.entries(arquivos(r.agentes, raiz, alvos))) {
    const antigo = existe(f) ? ler(f) : null;
    if (novo === antigo) continue;
    if (!gravar) { linhas.push(`${antigo === null ? "novo" : "alterado"} ${f}`); continue; }
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, novo);
    linhas.push(`gravado ${f}`);
  }
  if (alvos.includes("opencode")) {
    const oc = skillsDoOpencode(raiz, cfg);
    r.avisos.push(...oc.avisos);
    for (const [f, novo] of Object.entries(oc.arquivos)) {
      if (novo === null) {
        if (gravar) fs.rmSync(f, { recursive: true, force: true });
        linhas.push(`${gravar ? "removido" : "sai"} ${f} (a skill vem da pasta do toolkit, pela chave skills do opencode.json)`);
        continue;
      }
      if (!gravar) { linhas.push(`${existe(f) ? "alterado" : "novo"} ${f}`); continue; }
      fs.writeFileSync(f, novo);
      linhas.push(`gravado ${f}`);
    }
  }
  if (gravar) r.avisos.push(...conferirSabiaMd(raiz, framework ?? padraoFw(raiz)));  // o sabia.md já foi gravado: a conferência é contra o do disco
  const repos = tabelaDeRepositorios(cfg), md = path.join(raiz, ".sabia", "sabia.md");
  if (gravar && existe(md) && (repos.length > 0) !== /^## Repositórios\s*$/m.test(ler(md))) r.avisos.push(repos.length ? ".sabia/sabia.md sem a seção Repositórios: monte-a pelo modelo, com a tabela abaixo" : ".sabia/sabia.md com a seção Repositórios, e o projeto tem um repositório só: tire-a");
  if (gravar && existe(md)) r.avisos.push(...conferirComandos(ler(md), cfg));
  const texto = [...linhas, "", resumo(r.agentes).trimEnd(),
    "", "Equipes (seção do sabia.md):", ...tabelaDeEquipes(cfg),
    ...(repos.length ? ["", "Repositórios (seção do sabia.md):", ...repos] : []),
    ...(r.tabelaTipos.length ? ["", "Tipos com skill de toolkit (seção do sabia.md):", ...r.tabelaTipos] : []),
    ...r.avisos.map((a) => `aviso: ${a}`)].join("\n");
  return { ...r, texto, tocados: linhas };
}
