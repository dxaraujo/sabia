// Os comandos que leem ou gravam o planejamento: status, metricas, tags, cronograma, projeto, planilha, entrada e conferir.
import { executar } from "../acoes/executar.mjs";
import { gerarPlanilha, lerPlanilha, textoDaVolta } from "../acoes/planilha.mjs";
import { projetoDoRascunho, textoDoProjeto } from "../acoes/projeto-do-rascunho.mjs";
import { cronogramaDoProjeto, textoDoCronograma } from "../calculo/cronograma.mjs";
import { metricasDoProjeto, secaoMetricas } from "../calculo/metricas.mjs";
import { conferirPlanejamento, textoDaConferencia } from "../conferencia/conferencia.mjs";
import { equipeDoCli, equipesDe } from "../projeto/equipes.mjs";
import { identidade, usuarioDaMaquina } from "../projeto/quem.mjs";
import { normalizarTag, paresParecidos, tagsEmUso, tagsParecidas, usoDaTag } from "../projeto/tags.mjs";
import { entrada } from "../situacao/entrada.mjs";
import { statusDoProjeto } from "../situacao/status.mjs";
import { agora, ctx, hoje, raizDe } from "./contexto.mjs";

/** `sabia planejamento conferir`: → 0 pronto, 1 com pendência. */
function conferirOPlanejamento(o) {
  const raiz = raizDe(o), eqs = o.todas ? equipesDe(raiz) : [equipeDoCli(raiz, { equipe: o.equipe })];
  if (!eqs?.[0]) throw new Error("o projeto não está configurado: peça a sa-setup");
  const rs = eqs.map((e) => conferirPlanejamento(raiz, e, { gravar: Boolean(o.gravar) }));
  ctx.log(o.json ? JSON.stringify(o.todas ? { equipes: rs } : rs[0], null, 2) : rs.map(textoDaConferencia).join("\n"));
  return rs.every((r) => r.certo) ? 0 : 1;
}

const dataValida = (d) => { if (d != null && (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(Date.parse(d)))) throw new Error("--inicio é uma data: AAAA-MM-DD"); };

/** `sabia tags`: lista as tags do backlog da equipe; `--parecidas` confere as novas; `--juntar` troca uma pela outra. */
function tagsDoProjeto(args, o) {
  const raiz = raizDe(o), equipe = o.equipe ?? null;
  if (o.parecidas && o.juntar) throw new Error("use --parecidas ou --juntar, não os dois");
  const q = statusDoProjeto({ projeto: raiz, exec: ctx.exec, equipe }).quadro, em = q.tags ?? tagsEmUso([]);
  if (o.juntar) {
    if (args.length !== 2) throw new Error("use: sabia tags --juntar <de> <para>");
    const usuario = usuarioDaMaquina(raiz, equipe);
    const r = executar(raiz, { tipo: "juntar-tags", de: args[0], para: args[1] }, { exec: ctx.exec, usuario, equipe });
    ctx.log(o.json ? JSON.stringify(r, null, 2) : [`commit "${r.commit}"`, ...r.avisos].join("\n"));
    return;
  }
  if (o.parecidas) {
    if (!args.length) throw new Error("diga as tags: sabia tags --parecidas <tag…>");
    const out = args.flatMap((a) => a.split(",")).map(normalizarTag).filter(Boolean).map((tag) => ({ tag, existe: em.some((x) => x.tag === tag), parecidas: tagsParecidas(tag, em) }));
    ctx.log(o.json ? JSON.stringify(out, null, 2) : out.map((x) => `${x.tag}: ${x.existe ? "já existe" : x.parecidas.length ? `nova, parece ${x.parecidas.map((p) => `${p.tag} (${usoDaTag(p)})`).join(", ")}` : "nova, sem parecida"}`).join("\n"));
    return;
  }
  if (args.length && args[0] !== "listar") throw new Error("use: sabia tags [--parecidas <tag…>] [--juntar <de> <para>] — veja: sabia tags -h");
  const pares = paresParecidos(em);
  if (o.json) { ctx.log(JSON.stringify({ tags: em, parecidas: pares }, null, 2)); return; }
  ctx.log(em.length ? [...em.map((x) => `${x.tag.padEnd(30)} ${usoDaTag(x)}`), ...(pares.length ? ["", "parecem a mesma (sabia tags --juntar <de> <para>):", ...pares.map((p) => `  ${p.de} → ${p.para}`)] : [])].join("\n") : "nenhuma tag no backlog");
}

export const COMANDOS_PLANEJAMENTO = {
  "planejamento conferir": (_, o) => conferirOPlanejamento(o),
  status: (_, o) => {
    // --todas: uma entrada por equipe, lado a lado
    const st = o.todas ? { equipes: equipesDe(raizDe(o)).map((e) => statusDoProjeto({ projeto: o.projeto, exec: ctx.exec, equipe: e.sigla })) }
      : statusDoProjeto({ projeto: o.projeto, exec: ctx.exec, equipe: o.equipe });
    ctx.log(JSON.stringify(st, null, 2));
  },
  metricas: (_, o) => {
    if (o.todas && o.md) throw new Error("--todas sai em JSON: tire o --md");
    const m = metricasDoProjeto({ projeto: o.projeto, chave: o.sprint, equipe: o.equipe, todas: o.todas, exec: o.cfd ? ctx.exec : null }); ctx.log(o.md ? ["## Métricas", "", ...secaoMetricas(m)].join("\n") : JSON.stringify(m, null, 2)); },
  tags: (args, o) => tagsDoProjeto(args, o),
  cronograma: (_, o) => {
    if ([o.validar, o.propor, o.refazer, o.abrir, o.efeito].filter(Boolean).length > 1) throw new Error("use uma de cada vez: --validar, --propor, --refazer, --abrir ou --efeito");
    if ((o.abrir || o.efeito) && o.gravar) throw new Error("--abrir e --efeito só mostram: para gravar, use --propor ou --refazer");
    dataValida(o.inicio);
    if (o.validar && o.gravar) throw new Error("--validar só confere: para gravar, use --propor ou --refazer");
    const r = cronogramaDoProjeto({ projeto: o.projeto, equipe: o.equipe, agora: agora(), validar: o.validar, abrir: o.abrir, efeito: o.efeito, release: o.release, inicio: o.inicio, gravar: false });
    if (o.propor && r.lido) throw new Error(`${r.arquivo} já existe: use --refazer, que mostra o que muda e mantém a linha de base`);
    if (o.refazer && !r.lido) throw new Error(`${r.arquivo} não existe ainda: use --propor`);
    if (o.novaBase && o.gravar && r.lido?.base) {
      const { usuario, motivo } = identidade(raizDe(o), o.equipe);
      if (!usuario?.produto) throw new Error(`a linha de base só troca por quem tem produto${motivo ? ` (${motivo})` : ""}`);
    }
    const f = o.gravar && !r.erros.length ? cronogramaDoProjeto({ projeto: o.projeto, equipe: o.equipe, agora: agora(), gravar: true, novaBase: o.novaBase, inicio: o.inicio }) : r;
    ctx.log(o.json ? JSON.stringify(f, (k, v) => (v instanceof Map ? Object.fromEntries(v) : v), 2) : textoDoCronograma(f));
    return f.erros.length ? 1 : 0;
  },
  projeto: ([arquivo], o) => {
    if (!arquivo) throw new Error("diga o rascunho: sabia projeto <rascunho.md> — veja: sabia projeto -h");
    dataValida(o.inicio);
    const raiz = raizDe(o), { usuario, motivo } = identidade(raiz, o.equipe);
    if (o.gravar && !usuario?.produto) throw new Error(`o projeto é gravado por quem tem produto${motivo ? ` (${motivo})` : ""}`);
    const r = projetoDoRascunho({ projeto: raiz, equipe: o.equipe, agora: agora(), arquivo, inicio: o.inicio, usuario, gravar: o.gravar });
    ctx.log(o.json ? JSON.stringify(r, (k, v) => (v instanceof Map ? Object.fromEntries(v) : v), 2) : textoDoProjeto(r));
    return r.erros.length ? 1 : 0;
  },
  planilha: ([sub, arquivo], o) => {
    const comum = { projeto: o.projeto, equipe: o.equipe, agora: agora(), exec: ctx.exec };
    if (sub !== "ler") {
      const r = gerarPlanilha({ ...comum, arquivo: sub });
      return void ctx.log(o.json ? JSON.stringify(r, null, 2) : `✓ ${r.arquivo}\n  ${r.abas.map((a) => (a.nome === "Resumo" ? a.nome : `${a.nome} (${a.linhas})`)).join(" · ")}`);
    }
    if (!arquivo) throw new Error("diga a planilha que voltou: sabia planilha ler <arquivo.xlsx>");
    const { usuario, motivo } = identidade(raizDe(o), o.equipe);
    if (o.gravar && !usuario?.produto) throw new Error(`a planilha é gravada por quem tem produto${motivo ? ` (${motivo})` : ""}`);
    const r = lerPlanilha({ ...comum, arquivo, usuario, gravar: o.gravar, conflito: o.conflito });
    ctx.log(o.json ? JSON.stringify(r, null, 2) : textoDaVolta(r, { conflito: o.conflito }));
    return r.erros.length || (r.conflitos.length && !o.conflito) ? 1 : 0;
  },
  entrada: (p, o) => { const r = entrada(p.join(" "), o, { exec: ctx.exec, hoje: hoje() }); ctx.log(r.texto); return r.codigo; },
};
