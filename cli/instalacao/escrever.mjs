// O texto de cada skill compilada: o SKILL.md, os fluxos, os tipos e as travas, com os caminhos da fonte trocados pelos da saída.
import fs from "node:fs";
import path from "node:path";
import { PLANEJAMENTO } from "../projeto/equipes.mjs";
import { fluxosDa, FM, FW_FONTE, ler, LINK, mds, modoChamada, ordemTipos, padraoDir, PASTA_REQUISITOS, resolverId, slug, SUBAGENTE } from "./fonte.mjs";
import { grafoMd, temDesvio } from "./grafo.mjs";

/** Caminho na fonte (absoluto) → caminho relativo à pasta skills/ da saída, ou null se não for do framework. */
export function mapear(fw, src) {
  const r = path.relative(fw, src).split(path.sep);
  if (r[0] === "skills" && r.length >= 2) return r.slice(1).join("/");
  if (r[0] === "template" && r.length === 3) return `${padraoDir(r[1])}/${r[2]}`;
  if (r[0] === "fluxo" && r.length === 3 && r[2] === "regras.md") return `${r[1]}/SKILL.md`;
  if (r[0] === "fluxo" && r.length === 4 && r[3] === `${r[2]}.md`) return `${r[1]}/SKILL.md`;
  if (r[0] === "fluxo" && r.length === 5 && r[3] === "passos") return `${r[1]}/references/${r[2]}/${r[4]}`;
  return null;
}

/** Reescreve links e caminhos do framework para o caminho das skills no alvo (`base`) e liga ids e templates. O arquivo do
 * framework que não vira skill (os schemas) é copiado para os assets/ da skill que o cita: a skill não depende da fonte. */
/** Os arquivos que a compilação gera e que a fonte já cita (não existem em disco). */
const gerado = (fw) => (f) => f === path.join(fw, "skills/sabia/references/tipos.md");

export function reescrever(texto, origem, ctx) {
  const { fw, base, m } = ctx;
  const destino = (alvo) => {
    const [cam, anc = ""] = alvo.split("#");
    let src;
    if (cam.startsWith(FW_FONTE)) {
      src = path.join(fw, cam.slice(FW_FONTE.length));
      const dono = mapear(fw, origem)?.split("/")[0];
      if (!mapear(fw, src) && ctx.anexos && dono && cam.startsWith(`${FW_FONTE}schemas/`) && fs.existsSync(src)) {
        ctx.anexos.add(`${dono}\0${src}`);
        return `${base}/${dono}/assets/${path.basename(src)}${anc ? "#" + anc : ""}`;
      }
    }
    else if (!cam) src = origem;
    // relativo ao arquivo da fonte (`pontos.md`, `../assets/x`): vira o caminho na skill, relativo à raiz dela no fim
    else if (cam.startsWith("../") || cam.startsWith("references/") || cam.endsWith("SKILL.md")) src = path.resolve(path.dirname(origem), cam);
    else if (!/^[a-z][a-z0-9+.-]*:|^[/~<{]/i.test(cam) && [fs.existsSync, gerado(fw)].some((ok) => ok(path.resolve(path.dirname(origem), cam)))) src = path.resolve(path.dirname(origem), cam);
    else return null;
    const r = mapear(fw, src);
    return r ? `${base}/${r}${anc ? "#" + anc : ""}` : null;
  };
  let cerca = false;
  return texto.split("\n").map((linha) => {
    if (linha.trimStart().startsWith("```")) { cerca = !cerca; return linha; }
    linha = linha.replace(LINK, (todo, alvo) => {
      if (/^(https?:|mailto:)/.test(alvo) || alvo.includes("<") || alvo.includes("…")) return todo;
      const d = destino(alvo);
      return d ? `](${d})` : todo;
    });
    linha = linha.replace(/~\/\.sabia\/framework\/[^\s)`'"]+/g, (cam) => destino(cam) || cam);
    if (cerca || !m) return linha;
    linha = linha.replace(/(\[)?`(sa-[a-z]+(?:\.[a-z][a-z-]*){1,2})`(\]\()?/g, (todo, abre, q, fecha) => {
      if (abre || fecha || /\.(md|json|sh|py)$/.test(q)) return todo;
      const r = resolverId(m, q);
      if (!r) return todo;
      const alvo = destinoId(base, r);
      return `[\`${q}\`](${alvo})`;
    });
    // todo code-span que é um template conhecido vira link, com ou sem "o template" antes
    return linha.replace(/(\[)?`([a-z-]+)\/([a-z0-9.-]+\.md)`(\]\()?/g, (todo, abre, s, n, fecha) =>
      !abre && !fecha && m.padroes[s]?.some((p) => p.nome === n) ? `[\`${s}/${n}\`](${base}/${padraoDir(s)}/${n})` : todo);
  }).join("\n");
}

/** Desce os títulos `n` níveis (fora das cercas de código). */
function rebaixar(texto, n) {
  let cerca = false;
  return texto.split("\n").map((l) => {
    if (l.trimStart().startsWith("```")) cerca = !cerca;
    return !cerca && /^#{1,5} /.test(l) ? "#".repeat(n) + l : l;
  }).join("\n");
}

/** Tira o H1 do corpo; devolve o título e o resto. */
function semH1(corpo) {
  const m = corpo.match(/^\s*# (.+)\n/);
  return m ? { titulo: m[1].trim(), resto: corpo.slice(m[0].length).replace(/^\n+/, "") } : { titulo: "", resto: corpo.replace(/^\n+/, "") };
}

/** Link de um id: o arquivo do passo, ou a seção do fluxo no SKILL.md. */
const destinoId = (base, r) => (r.passo ? `${base}/${r.fl.skill}/references/${r.fl.fluxo}/${r.passo.id}.md` : `${base}/${r.fl.skill}/SKILL.md#${slug(`Fluxo ${r.fl.fluxo}`)}`);

const cel = (t) => String(t).replace(/\|/g, "\\|").replace(/\n/g, " ");

const italico = (resumo) => (resumo ? `_${resumo}_\n\n` : "");

/** O passo sem `## Saída` ganha a seção gerada do "saidas" da definição e do próximo da lista (o mesmo da tabela). */
export function comSaida(corpo, x, prox, m, base) {
  if (/^## Saída$/m.test(corpo)) return corpo;
  const linha = ([cond, dest]) => {
    if (dest === "fim") return `- ${cond} → fim.`;
    if (!dest.startsWith("→ ")) return `- ${cond} → passo \`${dest}\`.`;
    const q = dest.slice(2).trim();
    return `- ${cond} → passa a [\`${q}\`](${destinoId(base, resolverId(m, q))}).`;
  };
  const conds = Object.entries(x.saidas || {}).map(linha);
  const resto = prox ? `passo \`${prox.id}\`` : "fim";
  const out = conds.length ? [...conds, `- Senão → ${resto}.`] : [`→ ${resto}.`];
  const sec = `## Saída\n\n${out.join("\n")}\n`;
  const pare = corpo.search(/^## Pare se$/m);
  return pare >= 0 ? `${corpo.slice(0, pare)}${sec}\n${corpo.slice(pare)}` : `${corpo.trimEnd()}\n\n${sec}`;
}

const NO_PROJETO = `## No projeto

Antes de ler um passo (\`…/skills/<skill>/references/<fluxo>/<passo>.md\`, de qualquer skill), tente abrir direto
\`.sabia/fluxo/<skill>/<fluxo>/passos/<passo>.md\` na raiz do projeto: se existir, vale ele. O mesmo para um template:
\`.sabia/template/<skill>/<nome>.md\` e, no de um tipo de artefato, \`.sabia/template/requisitos/template-<tipo>.md\` (no lugar do
Sabiá ou do toolkit). Abra pelo caminho: a busca não vê pastas ocultas. Com agente do Sabiá, o prompt lista também os
passos inseridos e removidos e os desvios de toolkit (⇢), com a skill de cada um; sem agente, os desvios estão no
\`.sabia/sabia.md\`, em **Desvios de toolkit** (por passo) e **Tipos com skill de toolkit** (por tipo: a skill, o fluxo, o
template e os critérios de revisão que ele acrescenta), lidos pelo caminho.
`;

/** O SKILL.md compilado de uma skill de fluxo. */
function skillMd(m, s, fmYaml, h1, ctx) {
  const { base } = ctx;
  const fls = fluxosDa(m, s);
  const out = [fmYaml.trimEnd(), "", h1, ""];
  if (m.regras[s]) out.push("## Regras", "", rebaixar(reescrever(semH1(m.regras[s].corpo).resto, m.regras[s].arq, ctx), 1).trimEnd(), "");
  out.push("## Como seguir um fluxo", "", "Ao começar um passo, leia o arquivo dele (não os dos outros passos) e o que ele mandar ler. Nenhuma Saída casou (ou o",
    "passo não tem Saídas) → o próximo da lista; depois do último, o fluxo termina.");
  if (fls.some((fl) => fl.d.dono !== SUBAGENTE)) out.push("Sem o agente do fluxo, sugira à pessoa usá-lo; seguindo aqui, os passos inseridos e removidos pelo projeto não entram.");
  out.push("");
  if (fls.length > 1) {
    out.push("## Fluxos", "", "| Fluxo | Quando |", "|---|---|");
    for (const fl of fls) out.push(`| [${fl.fluxo}](#${slug(`Fluxo ${fl.fluxo}`)}) | ${cel([].concat(fl.d.quando || []).join("; "))} |`);
    out.push("");
  }
  const usadas = new Set();
  for (const fl of fls) {
    const { titulo, resto } = semH1(fl.corpo);
    out.push(`## Fluxo ${fl.fluxo}`, "");
    if (titulo) out.push(`**${titulo}**`, "");
    if (fl.d.dono === SUBAGENTE) out.push("Agente: (subagente). Roda num subagente de contexto novo, a cópia do agente de quem chama, com esta skill:",
      "só a sessão principal o lança, e ele roda só este fluxo, não lança outro e devolve o resultado a quem o lançou. Sem a",
      "ferramenta de subagente, vale o Pare se do passo que chama.", "");
    else out.push(`Agente: \`${fl.d.dono}\`.`, "");
    if (resto.trim()) out.push(rebaixar(reescrever(resto, fl.arq, ctx), 1).trimEnd(), "");
    out.push("| # | Passo | Arquivo | Chama | Travas | Saídas |", "|---|---|---|---|---|---|");
    (fl.d.travas_gerais || []).forEach((t) => usadas.add(t));
    fl.passos.forEach((x, i) => {
      (x.travas || []).forEach((t) => usadas.add(t));
      const arq = `${base}/${s}/references/${fl.fluxo}/${x.id}.md`;
      const chama = [].concat(x.chama || []).map((c) => {
        const r = resolverId(m, c);
        const modo = modoChamada(m, fl.d.dono, r.fl);
        const alvo = destinoId(base, r);
        return `[\`${c}\`](${alvo}) (${modo === "subagente" ? (r.fl.d.dono === SUBAGENTE ? "subagente" : `${r.fl.d.dono}, subagente`) : "em linha"})`;
      }).join("<br>") || "—";
      const saidas = Object.entries(x.saidas || {}).map(([cond, dest]) => {
        if (dest === "fim") return `${cond} → fim`;
        if (!dest.startsWith("→ ")) return `${cond} → \`${dest}\``;
        const q = dest.slice(2).trim();
        const r = resolverId(m, q);
        const alvo = destinoId(base, r);
        return `${cond} → passa a [\`${q}\`](${alvo})`;
      }).join("<br>") || "—";
      out.push(`| ${i + 1} | \`${x.id}\`${temDesvio(x) ? ` ⇢${x.tipos?.length ? ` (${x.tipos.join(", ")})` : ""}` : ""}${x.subagente ? " ↳ subagente" : ""} | [${x.id}.md](${arq}) | ${cel(chama)} | ${cel((x.travas || []).join(", ") || "—")} | ${cel(saidas)} |`);
    });
    out.push("", `Grafo: [grafo.md](${base}/${s}/references/${fl.fluxo}/grafo.md)`);
    out.push("", `Travas do fluxo: ${(fl.d.travas_gerais || []).map((t) => `\`${t}\``).join(", ") || "—"}.`, "");
  }
  const ordem = Object.keys(m.travas).filter((t) => usadas.has(t));
  const comArquivo = fs.existsSync(path.join(m.fw, "skills", "sabia"));
  const linhaTrava = (t) => (comArquivo ? `- [**${t}**](${base}/sabia/references/travas.md#${slug(t)}) — ${m.travas[t].curto ?? m.travas[t].texto}` : `- **${t}** — ${m.travas[t].texto}`);
  if (ordem.length) out.push("## Travas", "", `Valem sobre o corpo de qualquer passo.${comArquivo ? ` Antes de push, rebase, merge, escrita no ELM ou num requisito, e na dúvida, leia a regra inteira da trava em [travas.md](${base}/sabia/references/travas.md).` : ""}`, "",
    ...ordem.map(linhaTrava), "");
  const padroes = [...(m.padroes[s] || []).map((p) => [s, p]), ...(s === "sabia" ? (m.padroes[PASTA_REQUISITOS] || []).map((p) => [PASTA_REQUISITOS, p]) : [])];
  const refs = mds(path.join(m.fw, "skills", s, "references"));
  if (padroes.length || refs.length) {
    out.push("## Arquivos", "");
    for (const [ps, p] of padroes) out.push(`- template [\`${ps}/${p.nome}\`](${base}/${padraoDir(ps)}/${p.nome})${p.dados?.resumo ? ` — ${p.dados.resumo}` : ""}`);
    for (const r of refs) out.push(`- [\`references/${r}\`](${base}/${s}/references/${r})`);
    out.push("");
  }
  out.push(NO_PROJETO);
  return out.join("\n");
}

/** references/tipos.md da skill sabia: o catálogo de fluxo/tipos.json em tabela, com a ordem de publicação. */
export function tiposMd(m, ctx) {
  const { base } = ctx;
  const ord = ordemTipos(m.tipos), sim = (b) => (b ? "sim" : "não"), lista = (xs) => (xs?.length ? xs.join(", ") : "—");
  const padrao = (t) => !t.template ? "— (corpo no passo que cria)" : t.pendente ? `\`${t.template}\`` : `[\`${t.template}\`](${base}/${padraoDir(t.template.split("/")[0])}/${t.template.split("/")[1]})`;
  const out = ["# Tipos de artefato", "",
    "Catálogo fechado: todo artefato da especificação e do ELM é de um destes tipos, e um toolkit não cria tipo. A coluna",
    "Desviável diz os passos de Cria que são o ponto de desvio (⇢): neles, o toolkit que traz uma skill com o fluxo e o",
    "template do tipo (`tipos` no `toolkit.json`) escreve esse artefato; nos outros passos de Cria, o tipo é sempre do Sabiá. O corpo é o do",
    "template do tipo. Tipo **pendente** está declarado, mas ainda não tem template nem fluxo: não é criado nem publicado.",
    "O requisito é um arquivo: o oficial em `" + PLANEJAMENTO + "/requisitos/<funcionalidade>/`, e a cópia de quem o muda em `requisitos/`, na pasta do épico ou da fatia. `<id>`: o número",
    "do ELM no que veio de lá (`REG-2101`); no que nasceu aqui, a funcionalidade e a sequência (`HF-emprestimo-04`), que não muda mais. `<slug>`: o",
    "título em kebab-case, sem acento, até 5 palavras.", "",
    "| Sigla | Nome | Arquivo | Cria | Template | ELM | Requisito | Desviável | Publica depois de | Embute |",
    "|---|---|---|---|---|---|---|---|---|---|"];
  for (const sg of Object.keys(m.tipos)) {
    const t = m.tipos[sg];
    out.push(`| \`${sg}\`${t.pendente ? " (pendente)" : ""} | ${cel(t.nome)} | \`${cel(t.arquivo || "—")}\` | ${t.cria.map((c) => `\`${c}\``).join("<br>")} | ${padrao(t)} | ${t.elm || "—"} | ${sim(t.requisito)} | ${t.desviavel?.length ? t.desviavel.map((c) => `\`${c}\``).join("<br>") : "não"} | ${lista(t.depois)} | ${lista(t.embute)} |`);
  }
  const pub = ord.filter((sg) => m.tipos[sg].requisito && !m.tipos[sg].pendente);
  out.push("", `**Ordem de publicação dos requisitos** (coluna Requisito, de baixo para cima, para cada um nascer com os ids que cita): ${pub.map((sg) => `\`${sg}\``).join(" → ")}.`,
    "Os tipos de Embute entram em embed (`embutir`) no texto de quem os cita; os demais links ficam hyperlink.", "");
  return reescrever(out.join("\n"), path.join(m.fw, "skills/sabia/references/tipos.md"), ctx);
}

/** references/travas.md da skill sabia: o texto completo de cada trava do catálogo, uma seção por trava (a âncora é o id). */
export function travasMd(m) {
  const out = ["# Travas", "", "_O catálogo fechado das travas: valem sobre o corpo de qualquer passo do fluxo que as cita. O SKILL.md mostra a linha curta; aqui, a regra inteira._", ""];
  for (const [t, v] of Object.entries(m.travas)) out.push(`## ${t}`, "", `${v.texto[0].toUpperCase()}${v.texto.slice(1)}${/[.!?]$/.test(v.texto) ? "" : "."}`, "");
  return out.join("\n");
}

const comVersao = (fmYaml, versao) => (versao ? fmYaml.replace(/^(metadata:\r?\n(\s+)author:.*)$/m, `$1\n$2version: "${versao}"`) : fmYaml);

function copiarArvore(origem, destino, transformar) {
  fs.mkdirSync(destino, { recursive: true });
  for (const n of fs.readdirSync(origem)) {
    if (n === "__pycache__" || n === ".DS_Store" || /^test_.*\.py$/.test(n)) continue;  // o teste do script fica na fonte
    const o = path.join(origem, n), d = path.join(destino, n);
    if (fs.statSync(o).isDirectory()) copiarArvore(o, d, transformar);
    else if (n.endsWith(".md")) fs.writeFileSync(d, transformar(ler(o), o));
    else fs.copyFileSync(o, d);
  }
}

/** Uma skill compilada em `out`: a árvore com os links reescritos e, se tem fluxo, o SKILL.md, os passos e o grafo. */
export function escreverSkill(m, s, out, ctx, versao = null) {
  const { fw, base } = ctx, dir = path.join(fw, "skills", s);
  copiarArvore(dir, out, (t, o) => reescrever(t, o, ctx));
  const fonte = ler(path.join(dir, "SKILL.md"));
  const fmYaml = (fonte.match(FM) || [""])[0];
  if (fluxosDa(m, s).length) {
    const h1 = (fonte.slice(fmYaml.length).match(/^# .+$/m) || [`# ${s}`])[0];
    fs.writeFileSync(path.join(out, "SKILL.md"), skillMd(m, s, comVersao(fmYaml, versao), h1, ctx));
    for (const fl of fluxosDa(m, s)) {
      fs.mkdirSync(path.join(out, "references", fl.fluxo), { recursive: true });
      fs.writeFileSync(path.join(out, "references", fl.fluxo, "grafo.md"), grafoMd(fl));
      const linhaEntrada = (x) => (x.de === "entrada" ? `Papel deste fluxo: \`${x.papel}\`. Branch deste fluxo: \`${x.branch}\`. Desvios do fluxo: a seção Entrada: desvios do fluxo do [Fluxo ${fl.fluxo}](${base}/${s}/SKILL.md#${slug(`Fluxo ${fl.fluxo}`)}).\n\n` : "");
      for (const [i, x] of fl.passos.entries())
        fs.writeFileSync(path.join(out, "references", fl.fluxo, `${x.id}.md`), italico(x.dados.resumo) + linhaEntrada(x) + comSaida(reescrever(x.corpo, x.arq, ctx).replace(/^\n+/, ""), x, fl.passos[i + 1], m, base));
    }
  } else if (fmYaml) {
    fs.writeFileSync(path.join(out, "SKILL.md"), comVersao(fmYaml, versao) + reescrever(fonte.slice(fmYaml.length), path.join(dir, "SKILL.md"), ctx));
  }
  for (const [sub, ps] of [["", m.padroes[s] || []], ...(s === "sabia" ? [[PASTA_REQUISITOS, m.padroes[PASTA_REQUISITOS] || []]] : [])])
    for (const p of ps) {
      fs.mkdirSync(path.join(out, "references", "template", sub), { recursive: true });
      fs.writeFileSync(path.join(out, "references", "template", sub, p.nome), italico(p.dados?.resumo) + reescrever(p.corpo, p.arq, ctx).replace(/^\n+/, ""));
    }
}
