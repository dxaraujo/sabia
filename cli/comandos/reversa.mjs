// `sabia reversa`: a migração a partir de uma extração do Reversa.
import fs from "node:fs";
import path from "node:path";
import { epicosDoAlvo, lerAlvo, textoDoAlvo } from "../migracao/alvo.mjs";
import { atualizarDaExtracao, batimentoDoProjeto, comDesvioDaVirada, farolDaVirada, lerMapa, licoesDaAnterior, mapaDoProjeto, sabiaNaVirada, textoDaAtualizacao, textoDasLicoes, textoDoBatimento, textoParaOReversa } from "../migracao/mapa.mjs";
import { gradeDe, lerMolde, sugestoesDe, textoDaGrade, textoDasSugestoes } from "../migracao/molde.mjs";
import { coberturaDoProjeto, fotoDaPasta, lerExtracao, pastaDaExtracao, textoDoInventario } from "../migracao/reversa.mjs";
import { sincroniaDoProjeto, textoDaSincronia } from "../migracao/sincronia.mjs";
import { equipeDoCli, planDe } from "../projeto/equipes.mjs";
import { usuarioDaMaquina } from "../projeto/quem.mjs";
import { lerTexto } from "../projeto/texto.mjs";
import { ctx, hoje, raizDe } from "./contexto.mjs";

/** Com a `migration/`, não há molde: o épico é o contexto. */
const GRADE_NA_MIGRACAO = "com a migration/, o épico é o contexto: veja `sabia reversa migracao`";

export const COMANDOS_REVERSA = {
  "reversa inventario": ([pasta], o) => {
    const raiz = raizDe(o), sdd = pastaDaExtracao(raiz, pasta), ext = lerExtracao(sdd, { confronto: o.confronto && path.resolve(raiz, o.confronto), raiz, foto: fotoDaPasta(raiz, equipeDoCli(raiz, { equipe: o.equipe })?.planejamento ?? planDe(raiz), sdd) });
    if (!o.json) return void ctx.log(textoDoInventario(ext, { unit: o.unit }));
    const { apelidos, ...r } = ext, so = (x) => !o.unit || x.unit === o.unit;
    ctx.log(JSON.stringify({ ...r, units: r.units.filter((u) => !o.unit || u.nome === o.unit), regras: r.regras.filter(so), perguntas: r.perguntas.filter(so) }, null, 2));
  },
  "reversa cobertura": ([pasta], o) => {
    const r = coberturaDoProjeto({ projeto: o.projeto, equipe: o.equipe, pasta });
    const { extracao, partes, linhas, ...so } = r;
    ctx.log(o.json ? JSON.stringify(so, null, 2) : [r.texto, ...r.avisos.map((a) => `! ${a}`), ...r.erros.map((e) => `✗ ${e}`)].join("\n"));
    return r.erros.length ? 1 : 0;
  },
  "reversa sincronia": (_, o) => {
    const s = sincroniaDoProjeto({ projeto: o.projeto, equipe: o.equipe, hoje: hoje() });
    ctx.log(o.json ? JSON.stringify(s && { tipo: s.tipo, sem_extracao: s.semExtracao, pontos: s.pontos }, null, 2) : textoDaSincronia(s));
  },
  "reversa migracao": ([pasta], o) => {
    const sdd = pastaDaExtracao(raizDe(o), pasta), a = lerAlvo(sdd);
    let epicos = null; try { epicos = a.tem ? epicosDoAlvo(lerExtracao(sdd), a) : null; } catch { /* sem units, sem épicos */ }
    ctx.log(o.json ? JSON.stringify(epicos ? { ...a, epicos } : a, null, 2) : textoDoAlvo(a, epicos));
  },
  "reversa grade": ([pasta], o) => {
    const raiz = raizDe(o), plan = equipeDoCli(raiz, { equipe: o.equipe })?.planejamento ?? planDe(raiz), sdd = pastaDaExtracao(raiz, pasta), ext = lerExtracao(sdd, { confronto: o.confronto && path.resolve(raiz, o.confronto), raiz, foto: fotoDaPasta(raiz, plan, sdd) });
    if (ext.decidida) return void ctx.log(o.json ? JSON.stringify({ aviso: GRADE_NA_MIGRACAO }) : GRADE_NA_MIGRACAO);
    const molde = o.por ? null : o.molde ?? [".sabia/local/molde-migracao.md", `${plan}/molde-migracao.md`].find((f) => fs.existsSync(path.join(raiz, f)));
    if (!molde) { const s = sugestoesDe(ext, lerAlvo(ext.pasta)); return void ctx.log(o.json ? JSON.stringify(s, null, 2) : textoDasSugestoes(s, { modo: o.por })); }
    const g = gradeDe(ext, lerMolde(lerTexto(path.resolve(raiz, molde))));
    ctx.log(o.json ? JSON.stringify({ ...g, sem: g.sem.map((r) => r.id), casas: Object.fromEntries([...g.casas].map(([k, rs]) => [k, rs.map((r) => r.id)])), de: undefined }, null, 2) : textoDaGrade(g));
    return g.erros.length || g.sem.length || g.vazias.length ? 1 : 0;
  },
  "reversa mapa": ([pasta], o) => {
    const { extracao, cobertura, texto, ...m } = mapaDoProjeto({ projeto: o.projeto, equipe: o.equipe, pasta, hoje: hoje(), gravar: o.gravar });
    ctx.log(o.json ? JSON.stringify(m, null, 2) : [texto, ...m.avisos.map((a) => `! ${a}`), ...m.erros.map((e) => `✗ ${e}`), ...(m.gravou ? [`✓ ${m.arquivo} gravado, sem commit`] : [])].join("\n"));
    return m.erros.length ? 1 : 0;
  },
  "reversa batimento": ([pasta], o) => {
    const b = batimentoDoProjeto({ projeto: o.projeto, equipe: o.equipe, pasta, hoje: hoje(), gravar: o.gravar });
    const v = farolDaVirada(b, b.avisosDaVirada);
    ctx.log(o.json ? JSON.stringify({ ...b, farol: v.farol }, null, 2) : textoDoBatimento(b));
    if (!o.aceitar || v.farol === "verde") return;
    // o desvio que a pessoa aceitou, para o agente não o escrever à mão; quem aceita é o usuário da máquina
    const raiz = raizDe(o), usuario = usuarioDaMaquina(raiz, o.equipe ?? null), arq = path.join(raiz, b.plan, path.basename(b.arquivoDoDesvio));
    if (!b.virada) throw new Error("o planejamento não diz qual item é a virada (linha **Virada:**)");
    if (!usuario) throw new Error("não sei quem está aceitando: o seu usuário não está no equipe.json");
    fs.writeFileSync(arq, comDesvioDaVirada(fs.readFileSync(arq, "utf8"), { id: b.virada, em: hoje(), por: usuario.usuario, farol: v.farol, sabia: sabiaNaVirada(v), motivo: o.motivo }));
    ctx.log(`✓ desvio registrado no ${path.basename(arq)}, sem commit: aceito por ${usuario.usuario}`);
  },
  "reversa atualizar": ([pasta], o) => {
    const r = atualizarDaExtracao({ projeto: o.projeto, equipe: o.equipe, pasta, hoje: hoje(), gravar: o.gravar });
    ctx.log(o.json ? JSON.stringify(r, null, 2) : textoDaAtualizacao(r));
  },
  "reversa devolver": ([pasta], o) => {
    ctx.log(textoParaOReversa({ projeto: o.projeto, equipe: o.equipe, pasta, hoje: hoje() }) ?? "o projeto ainda não descobriu nada que a extração não tenha");
  },
  "reversa anterior": ([mapa, pasta], o) => {
    if (!mapa) throw new Error("diga o mapa da migração anterior: sabia reversa anterior <…/mapa-migracao.md> [<pasta da extração>]");
    const raiz = raizDe(o), lido = lerMapa(lerTexto(path.resolve(raiz, mapa)));
    if (!lido?.length) throw new Error(`${mapa} não é um mapa-migracao.md com regras`);
    const sdd = pastaDaExtracao(raiz, pasta), x = licoesDaAnterior(lerExtracao(sdd, { raiz, foto: fotoDaPasta(raiz, equipeDoCli(raiz, {})?.planejamento ?? planDe(raiz), sdd) }), lido);
    ctx.log(o.json ? JSON.stringify(x, null, 2) : textoDasLicoes(x, mapa));
  },
};
