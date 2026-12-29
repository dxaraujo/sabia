// O que os toolkits do projeto acrescentam aos fluxos: os tipos, os critérios de revisão e os passos de desvio.
import path from "node:path";
import { ehObjeto, unicos, vazio } from "../projeto/json.mjs";
import { AGENTES_DO_PAPEL, CATALOGO, ler, papeisDoFluxo, SUBAGENTE } from "./fonte.mjs";
import { arquivoDe, dentro, existe, nomeSkill, pastaDe, pastasDasSkills } from "./pastas.mjs";
import { COMANDOS_DA_ATUALIZACAO, errosDaAtualizacao } from "./toolkit.mjs";

/** O passo do framework que o `passo` de um toolkit assume, pelo id. */
export const ganchoDe = (m, ext) => {
  const passos = Object.entries(m.fluxos).flatMap(([q, fl]) => fl.passos.map((x) => ({ id: `${q}.${x.id}`, x })));
  return passos.find(({ id }) => id === ext.passo);
};

function gancho(ext, fluxos, toolkit) {
  if (!Object.hasOwn(ext, "passo")) throw new Error(`toolkit ${toolkit}: passo sem o id (use o id do passo em passo.passo)`);
  const g = ganchoDe({ fluxos }, ext);
  if (!g) throw new Error(`toolkit ${toolkit}: o passo ${ext.passo} não existe no framework`);
  if (!g.x.desvio) throw new Error(`toolkit ${toolkit}: o passo ${ext.passo} não aceita desvio de toolkit`);
  return [fluxos[fluxoDe(g.id)], g.id];
}

/** O catalogo.json do framework (sem ele, nenhum agente). */
export const lerCatalogo = (fw) => (existe(path.join(fw, CATALOGO)) ? JSON.parse(ler(path.join(fw, CATALOGO))) : { agentes: {} });

/** Os agentes que rodam o fluxo: o dono ou, no fluxo de papel, os que têm a skill dele (o subagente é a cópia deles). */
const agentesDoFluxo = (catalogo, fl) => (!fl ? [] : fl.d.dono === SUBAGENTE
  ? Object.entries(catalogo.agentes).filter(([, a]) => (a.skills ?? []).includes(fl.skill)).map(([n]) => n) : [fl.d.dono]);

const naoAchado = (nome, pasta) => `toolkit ${nome}: ${pasta}/toolkit.json não encontrado (rode \`sabia toolkits instalar\` no projeto, ou tire-o do agentes.json)`;

/** Tipos, critérios de revisão, verificacao e steering dos toolkits do projeto. O mesmo tipo ou item de critério de
 * revisão em dois toolkits é recusado. O Sabiá não compila conteúdo de toolkit. */
export function fonteToolkits(projeto, cfg, fw, fluxos) {
  const lerJson = (f) => (existe(f) ? JSON.parse(ler(f)) : {});
  const catalogo = lerJson(path.join(fw, "fluxo/tipos.json")).tipos ?? {};
  const rub = path.join(fw, "template/sa-revisar/criterios-revisao.md");
  const de = Object.fromEntries((existe(rub) ? [...ler(rub).matchAll(/^\| ([A-Z]\d+) \|/gm)].map((m) => m[1]) : []).map((r) => [`critério de revisão ${r}`, "Sabiá"]));
  const erros = [], avisos = [], porAgente = {}, porPasso = new Map(), extras = {}, rubricas = [], tabTipos = [], tabRubricas = [], originais = {};
  const doCatalogo = lerCatalogo(fw), donos = (c) => agentesDoFluxo(doCatalogo, fluxos[fluxoDe(c)]);
  const novoAg = () => ({ linhas: [], skills: [] });
  const meu = (chave, nome) => {  // a primeira dona fica; a segunda é colisão
    if (Object.hasOwn(de, chave)) { erros.push(`toolkit ${nome}: ${chave} já é de ${de[chave]}`); return false; }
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
    const versao = `\`${nome}\` ${man.versao ?? ""}`.trimEnd();
    for (const [sg, q] of Object.entries(man.tipos ?? {})) {
      const tipo = catalogo[sg] ?? {};
      const ks = ["fluxo", "template"].filter((k) => ehObjeto(q) && Object.hasOwn(q, k));
      if (!ehObjeto(q) || vazio(tipo.desviavel) || tipo.pendente || !(man.skills ?? []).some((x) => x.caminho === q.skill)
        || ks.some((k) => typeof q[k] !== "string" || !existe(arq(dentro(q[k], nome))[1]))) {
        erros.push(`toolkit ${nome}: tipo ${sg} → ${ehObjeto(q) ? q.skill ?? "None" : q}: use {skill, fluxo, template} (fluxo e template opcionais);`
          + " o tipo tem de ser desviável e não pendente no catálogo, a skill uma das skills do toolkit"
          + (ks.length ? `, e o ${ks.join(" e o ")} arquivos da pasta do toolkit` : ""));
        continue;
      }
      // só os passos de "desviavel" do catálogo: nos outros passos de cria, o tipo é sempre do Sabiá
      const criam = tipo.desviavel.filter((c) => Object.hasOwn(fluxos, fluxoDe(c)));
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
  return { porAgente, tabela, originais, avisos };
}

/** O delta no prompt: os fluxos que o agente roda (os de que é dono e os de papel da skill dele) e que o projeto mudou, e
 *  os padrões trocados, para todos. */
export function textoFluxos(nome, fluxos, delta, padroes, catalogo) {
  const blocos = Object.entries(fluxos).filter(([q, fl]) => agentesDoFluxo(catalogo, fl).includes(nome) && Object.hasOwn(delta, q)).map(([q]) => `Fluxo \`${q}\`:\n${delta[q].join("\n")}`);
  if (padroes.length) blocos.push(padroes.join("\n"));
  return blocos.length ? `O que este projeto mudou (vale sobre o SKILL.md):\n${blocos.join("\n")}` : "";
}

/** Resolve os `passos` do agentes.json pelas skills com `passo` dos toolkit.json: a skill vai a quem roda o passo (e,
 *  dele, ao subagente da tarefa). */
export function resolverPassos(projeto, cfg, fluxos, catalogo) {
  const porAgente = {};
  for (const e of cfg.passos ?? []) {
    if (!Object.hasOwn(cfg.toolkits ?? {}, e.toolkit)) throw new Error(`agentes.json: passo de toolkit sem entrada em \`toolkits\`: ${e.toolkit ?? "None"}`);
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

/** Os desvios de toolkit no prompt do dono: a configuração decide, nada é marcado no status.json nem no tasks.md. No passo
 *  que roda num subagente (a tarefa), quem carrega a skill é o subagente. */
export function textoPassos(passos) {
  return unicos(passos.map((x) => x.passo)).map((pid) => {
    const regras = passos.filter((y) => y.passo === pid).map((x) => {
      const quando = `\`${x.para}\`${x.arquivos.length ? ` (arquivos ${x.arquivos.map((a) => `\`${a}\``).join(", ")})` : ""}`;
      return `${quando} → carregue a skill \`${x.skill}\` e faça o passo por ela`;
    });
    return `Desvios de toolkit no passo \`${pid}\` (⇢ na tabela do fluxo): o que casa vai ao toolkit, sem perguntar à pessoa e sem marcar no \`status.json\` nem no \`tasks.md\` (no passo ↳ subagente, a skill vai junto ao pedido do subagente): ${regras.join("; ")}.`;
  }).join("\n");
}

export const HERDA = "sa-desenvolvedor";

export const fluxoDe = (c) => c.split(".").slice(0, 2).join(".");
