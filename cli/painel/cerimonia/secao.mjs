// A seção `## Review` ou `## Retro` do arquivo da sprint: o que se lê dela e o que se escreve.
import { randomUUID } from "node:crypto";
import { ID_FONTE } from "../../projeto/ids.mjs";
import { lerSecao } from "../../projeto/texto.mjs";
import { chaveDe, IDEIA, LINHA_IDEIA, linhaDe, PONTOS, RETRO, votavel, votosDe } from "./etapas.mjs";

// o que a etapa do backlog mudou na review: a nova ordem e os itens a cancelar, como ações do quadro (`acoes/`)
const mudouBacklog = (estado) => !!estado.backlog && (!!estado.backlog.ordem || Object.keys(estado.backlog.cancelar).length > 0);

export const acoesDoBacklog = (estado) => (mudouBacklog(estado) ? [...(estado.backlog.ordem ? [{ tipo: "reordenar", ids: estado.backlog.ordem }] : []), ...Object.entries(estado.backlog.cancelar).map(([id, motivo]) => ({ tipo: "cancelar", id, motivo }))] : []);

/** A linha `- Backlog:` da `## Review`: o rastro da repriorização, com o trecho da ordem que mudou, os cancelados com o
 *  motivo e quem fez. O estado em si fica no `backlog.md`. */
function linhaDoBacklog(dados, estado) {
  const b = estado.backlog, antes = b.itens.map((i) => i.id), partes = [];
  if (b.ordem) { const de = b.ordem.findIndex((id, k) => id !== antes[k]), ate = b.ordem.findLastIndex((id, k) => id !== antes[k]); partes.push(`ordem ${b.ordem.slice(de, ate + 1).join(", ")}`); }
  for (const [id, motivo] of Object.entries(b.cancelar)) partes.push(`cancelada ${id} (${motivo})`);
  return `- Backlog: ${partes.join(" · ")} — por ${dados.publicar?.usuario?.usuario ?? "?"}`;
}

const plural = (n) => `${n} voto${n === 1 ? "" : "s"}`;

/** Troca o corpo da seção `## <titulo>` pelas `linhas` (a seção que falta entra no fim) e mantém as linhas dela que
 *  casam com `manter` (a `- Backlog:` da review, o rastro de uma repriorização já publicada). Devolve o texto novo. */
export function trocarSecao(texto, titulo, linhas, manter = null) {
  const ls = texto.replace(/\n+$/, "").split("\n"), arejado = ls.some((l, k) => /^## /.test(l) && ls[k + 1]?.trim() === "" && ls[k + 2] !== undefined);
  let i = ls.findIndex((l) => l.trim() === `## ${titulo}`);
  if (i < 0) { if (arejado) ls.push(""); ls.push(`## ${titulo}`); i = ls.length - 1; }
  let fim = ls.findIndex((l, k) => k > i && /^## /.test(l));
  if (fim < 0) fim = ls.length;
  const mantidas = manter ? ls.slice(i + 1, fim).filter((l) => manter.test(l)) : [];
  const corpo = [...linhas, ...mantidas], resto = ls.slice(fim);
  return [...ls.slice(0, i + 1), ...(arejado && corpo.length ? [""] : []), ...corpo, ...(arejado && resto.length ? [""] : []), ...resto].join("\n") + "\n";
}

const ordenados = (itens) => [...itens].sort((a, b) => votosDe(b) - votosDe(a) || (a.em ?? 0) - (b.em ?? 0));

const votosTxt = (i) => (votosDe(i) ? `${plural(votosDe(i))}${i.votos.length ? ` (${i.votos.map((v) => v.nome).join(", ")})` : ""}` : "");

/** As linhas que a cerimônia grava na seção: os pontos pela ordem dos votos, com quem levantou e quem votou — o
 *  sprint-<nn>.md guarda tudo, sem arquivo à parte. Retro: `- Positivo: … · por <autor> · <n> votos (<nome>, <nome>)`,
 *  com `Negativo` e `Melhoria` do mesmo jeito; o grupo é a linha do título com os votos e, recuados abaixo dela, os
 *  pontos que ele junta (`  - <ponto> · por <autor>`); `- Lição: … · origem <id>` só para a lição marcada Sim; e
 *  `- Ação: … · sobre <Negativo: título do item> · por <autor> · dono <usuario>`. Review: `- <id> · <feedback> — por
 *  <autor>; <feedback> — por <autor>` ou `- <id> · sem feedback`, uma linha por entrega, e `- ideia ou necessidade ·
 *  … — por <autor>`, com o `(<id>)` no fim depois do cadastro, e `- Backlog: ordem <ids> · cancelada <id> (<motivo>) —
 *  por <usuario>` quando a repriorização mudou o backlog. */
export function linhasDaSecao(dados, estado) {
  const doGrupo = (g) => (dados.votos ? ordenados : (x) => x)(estado.itens.filter((i) => i.grupo === g));
  if (dados.modo === "retrospective") return RETRO.flatMap((g) => doGrupo(g.id).filter((i) => !i.em_grupo && (g.id !== "licao" || i.manter === true)).flatMap((i) => {
    const alvo = i.sobre && estado.itens.find((x) => x.id === i.sobre && votavel(x));
    const linha = [`- ${g.linha}: ${i.texto}`, i.origem && `origem ${i.origem}`, alvo && `sobre ${linhaDe(alvo)}`, i.autor && `por ${i.autor}`, i.dono && `dono ${i.dono}`, PONTOS.includes(g.id) && votosTxt(i)].filter(Boolean).join(" · ");
    const membros = i.agrupa ? estado.itens.filter((m) => m.em_grupo === i.id).sort((a, b) => (a.em ?? 0) - (b.em ?? 0)) : [];
    return [linha, ...membros.map((m) => `  - ${m.texto}${m.autor ? ` · por ${m.autor}` : ""}`)];
  }));
  const com = (i) => `${i.texto}${i.autor ? ` — por ${i.autor}` : ""}${i.cadastrado ? ` (${i.cadastrado})` : ""}`;
  return [...dados.grupos.flatMap((g) => (g.id === IDEIA ? doGrupo(IDEIA).map((i) => `- ${LINHA_IDEIA} · ${com(i)}`) : [`- ${g.id} · ${doGrupo(g.id).map(com).join("; ") || "sem feedback"}`])),
    ...(mudouBacklog(estado) ? [linhaDoBacklog(dados, estado)] : [])];
}

/** Os pontos que estão na seção do .md, com o autor e os votos de cada linha: é de onde a cerimônia parte. O voto sem
 *  nome (linha escrita à mão) conta como base do ponto. Na retro, a linha recuada é ponto do
 *  grupo da linha acima, toda `- Lição:` gravada é lição marcada Sim e o `sobre …` da ação volta a apontar o item. Na
 *  review, o `(<id>)` no fim da ideia ou necessidade já cadastrada fica em `cadastrado`. */
export function importarSecao(dados, texto) {
  const itens = [], novo = (grupo, t, mais = {}) => { if (!t) return null; itens.push({ id: randomUUID().slice(0, 8), grupo, texto: t, autor: null, em: itens.length, votos: [], ...mais }); return itens.at(-1); };
  let ultimo = null;
  for (const l of lerSecao(texto, dados.secao)) {
    if (dados.modo === "retrospective") {
      const sub = l.match(/^\s+- (.*)$/);
      if (sub) {
        if (!ultimo || !PONTOS.includes(ultimo.grupo)) continue;
        const [t, ...partes] = sub[1].trim().split(" · "), por = partes.map((x) => x.match(/^por (.+)$/)).find(Boolean);
        if (novo(ultimo.grupo, [t, ...partes.filter((x) => !/^por /.test(x))].join(" - ").trim(), { em_grupo: ultimo.id, ...(por ? { autor: por[1].trim() } : {}) })) ultimo.agrupa = true;
        continue;
      }
      const m = l.match(/^- (Positivo|Negativo|Melhoria|Lição|Ação): (.*)$/);
      if (!m) { ultimo = null; continue; }
      const grupo = RETRO.find((g) => g.linha === m[1]).id;
      const [primeira, ...partes] = m[2].trim().split(" · "), mais = {}, textos = [primeira];
      for (const parte of partes) {
        const por = parte.match(/^por (.+)$/), dono = parte.match(/^dono (\S+)$/), origem = parte.match(/^origem (\S+)$/), v = PONTOS.includes(grupo) && parte.match(/^(\d+) votos?(?: \((.*)\))?$/), sobre = grupo === "acao" && parte.match(/^sobre (.+)$/);
        if (por) mais.autor = por[1].trim();
        else if (dono) mais.dono = dono[1];
        else if (origem) mais.origem = origem[1];
        else if (sobre) mais.sobre = sobre[1].trim();
        else if (v) {
          mais.votos = (v[2] ?? "").split(",").map((n) => n.trim()).filter((n) => chaveDe(n)).map((n) => ({ chave: chaveDe(n), nome: n }));
          if (+v[1] > mais.votos.length) mais.base = +v[1] - mais.votos.length;
        } else textos.push(parte);
      }
      if (grupo === "licao") mais.manter = true;
      ultimo = novo(grupo, textos.join(" - ").trim(), mais);
    } else {
      const m = l.match(/^- (.+?) · (.*)$/);
      if (!m) continue;
      const grupo = m[1] === LINHA_IDEIA ? IDEIA : m[1];
      if (!dados.grupos.some((g) => g.id === grupo) || m[2].trim() === "sem feedback") continue;
      for (let parte of grupo === IDEIA ? [m[2]] : m[2].split("; ")) {
        // o id que o cadastro pôs no fim da linha não é parte do nome de quem levantou
        const id = grupo === IDEIA ? parte.match(new RegExp(` \\((${ID_FONTE})\\)\\s*$`)) : null;
        if (id) parte = parte.slice(0, id.index);
        const por = parte.match(/ — por (.+)$/);
        novo(grupo, (por ? parte.slice(0, por.index) : parte).trim(), { ...(por ? { autor: por[1].trim() } : {}), ...(id ? { cadastrado: id[1] } : {}) });
      }
    }
  }
  // o `sobre <Negativo: título>` da ação aponta o item pela linha dele; sem o item, o trecho volta ao texto da ação
  for (const i of itens) if (typeof i.sobre === "string") {
    const alvo = itens.find((x) => votavel(x) && linhaDe(x) === i.sobre);
    if (alvo) i.sobre = alvo.id; else { i.texto = `${i.texto} - sobre ${i.sobre}`; delete i.sobre; }
  }
  return itens;
}

/** O texto do `sprint-<nn>.md` com a seção da cerimônia como está na página; as outras seções não mudam. */
export function comASecao(dados, estado, texto) {
  // na review sem repriorização nova, fica a linha Backlog já gravada; as métricas têm a seção delas (## Métricas)
  return trocarSecao(texto, dados.secao, linhasDaSecao(dados, estado), dados.modo === "review" && !mudouBacklog(estado) ? /^- Backlog:/ : null);
}
