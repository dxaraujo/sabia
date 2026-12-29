// As mudanças de situação da `sa-status.situacao`: impedir, liberar e cancelar. No item que ainda está nova, são a triagem
// (`sa-triar`): adiar, recusar ou marcar duplicado.
import fs from "node:fs";
import path from "node:path";
import { lerMotivo } from "../projeto/backlog.mjs";
import { branchDoId, equipeDoCli, equipesDe, mesmoId, nomeDoId } from "../projeto/equipes.mjs";
import { fichaDaPasta } from "../projeto/ficha.mjs";
import { pastasDaFatia } from "../projeto/spec.mjs";
import { conferente, porDe } from "../projeto/impedimentos.mjs";
import { limpo } from "../projeto/texto.mjs";
import { remotoDoProjeto } from "../situacao/remoto.mjs";
import { esperaDecisao, fecharEpico, gravarNaoInvestir } from "./epico.mjs";
import { comRastro, junta } from "./texto.mjs";
import { IMPEDIDOS, ehEpico, ehSustentacao } from "./tipos.mjs";
import { dataReal } from "../projeto/datas.mjs";

const SPECS = [".kiro/specs", "openspec/changes"];

export const impedir = {
  rotulo: (item) => (item.status === "nova" ? "Adiar ou impedir" : "Impedir"),
  oferece: () => true,
  soSeVale: true,
  conferir(p) {
    p.exigirQuemCuidaDoItem();
    if (p.terminal || p.impedido) throw new Error(`${p.item.id} está ${p.item.status}`);
  },
  mudar(p) {
    const { item, naTriagem } = p, motivo = limpo(p.dados.motivo), ate = p.dados.ate || null, partes = porDe(limpo(p.dados.por, 1000));
    if (!motivo) throw new Error("diga o motivo do impedimento");
    if (ate && (!dataReal(ate) || ate < p.hoje)) throw new Error("a data \"até\" precisa ser de hoje em diante");
    const por = quemImpede(p, partes);
    if (por.length > 200) throw new Error("quem impede passa de 200 caracteres: deixe só os itens e as áreas");
    // só o "agora não" da triagem (o adiamento, com a data) dispensa quem impede
    if (!por && !(naTriagem && ate)) throw new Error(naTriagem ? "diga quem impede ou, para adiar, até quando" : "diga quem impede (área, pessoa ou item)");
    p.naLinha((l) => {
      l.motivo = junta(motivo, por && `por ${por}`, `desde ${p.hoje}`, ate && `até ${ate}`, `de ${l.status}`);
      l.status = ehEpico(item) ? "impedido" : "impedida";
      if (naTriagem && !por) l.obs = comRastro(l.obs, "triagem", p.usuario.usuario, p.hoje);
    });
    if (item.status === "em-andamento") p.avisar(ehSustentacao(item) ? "anote o impedimento na Atividade do registro" : "branch, MR e tarefa do EWM ficam como estão; anote o impedimento no Retomar do status.json");
    return naTriagem && !por ? `backlog: triagem ${item.id}` : `${item.id} impedir`;
  },
};

/** Quem impede, em texto. O item citado precisa existir na equipe da sigla dele (a outra equipe, no remoto), e o id entra
 *  como está no backlog de lá. */
function quemImpede(p, partes) {
  if (partes.some((x) => x.id)) {
    const equipes = equipesDe(p.raiz), equipe = equipeDoCli(p.raiz, { equipe: p.equipe, ...(p.exec ? { exec: p.exec } : {}) });
    const c = conferente({ backlog: p.itens, equipe, equipes, remoto: equipes.length > 1 ? remotoDoProjeto(p.raiz, p.exec) : null });
    for (const parte of partes.filter((x) => x.id)) {
      const r = c.situacao(parte.id);
      if (mesmoId(r.id, p.item.id)) throw new Error(`${p.item.id} não impede a si mesmo`);
      if (r.situacao === "nao-achado") throw new Error(`${r.id}: ${r.motivo}`);
      if (r.situacao === "resolvido" || r.situacao === "cancelado") throw new Error(`${r.id} está ${r.status}: não impede mais`);
      if (r.situacao === "sem-conferir") p.avisar(`não deu para conferir ${r.id} (${r.motivo.split(":")[0]}): confira com a equipe ${r.equipe}`);
      parte.texto = r.id;
    }
  }
  return [...new Set(partes.map((x) => x.texto))].join(", ");
}

export const liberar = {
  rotulo: () => "Liberar",
  oferece: (item) => IMPEDIDOS.includes(item.status),
  soSeVale: true,
  conferir(p) {
    p.exigirProdutoOuResponsavel();
    if (!p.impedido) throw new Error(`${p.item.id} não está impedido`);
  },
  mudar(p) {
    const m = lerMotivo(p.item.motivo);
    if (!m?.de) throw new Error(`o motivo de ${p.item.id} não diz o status anterior ("de <status>"): libere pela sa-status.situacao`);
    p.naLinha((l) => { l.status = m.de; l.motivo = ""; p.comentarNaObs(l, `impedida ${m.desde ?? "?"} a ${p.hoje}${m.texto ? `: ${m.texto}` : ""}`); });
    return `${p.item.id} liberar`;
  },
};

export const cancelar = {
  rotulo: (item) => (item.status === "nova" ? "Recusar ou marcar duplicado" : "Cancelar"),
  oferece: () => true,
  soSeVale: true,
  conferir(p) {
    p.exigirQuemCuidaDoItem(); p.exigirAberto();
    const mergeado = ehEpico(p.item) || ehSustentacao(p.item) ? [] : sinaisDoMerge(p);
    if (!mergeado.length) return {};
    return { mergeado, alerta: { farol: "amarelo", titulo: `${p.item.id} parece já mergeado`, botao: "Cancelar assim mesmo",
      linhas: [...mergeado, "o código fica na base, e o planejamento passa a dizer que nada foi entregue", "o normal é concluir pela sa-desenvolver.encerrar"] } };
  },
  mudar(p, { mergeado = [] } = {}) {
    const { item, naTriagem } = p, epico = ehEpico(item), motivo = motivoDoCancelamento(p);
    if (epico && p.temFatiaAberta) throw new Error(`${item.id} tem fatias abertas: cancele o épico pela sa-refinar.ajustar`);
    if (esperaDecisao(p)) gravarNaoInvestir(p, motivo);
    else p.naLinha((l, ls) => { l.status = epico ? "cancelado" : "cancelada"; l.motivo = junta(motivo, `desde ${p.hoje}`); fecharEpico(p, ls); });
    p.naLinha((l) => { l.obs = comRastro(l.obs, naTriagem ? "triagem" : "cancelamento", p.usuario.usuario, p.hoje); });
    if (mergeado.length) p.naLinha((l) => p.comentarNaObs(l, `cancelada depois do merge (${mergeado.join("; ")}): confirmado por ${p.usuario.usuario} em ${p.hoje}`));
    // a sustentação cancelada diz o porquê na Resposta do registro
    if (ehSustentacao(item) && p.documento("registro") !== null) p.mudarDocumento("registro", { resposta: `cancelado: ${motivo}` });
    if (!epico) p.mudanca.remover.push(...specsDoItem(p.raiz, item.id), ...sobrasDaFatia(p));
    if (item.status === "em-andamento" || lerMotivo(item.motivo)?.de === "em-andamento") p.avisar(`feche o MR sem merge (na sessão, a sa-status.situacao fecha pelo gitlab_fechar_mr) e rode na sessão: ${comandosDoCancelamento(p).join(" · ")}; com ELM, cancele a tarefa pela sa-elm.finalizar`);
    return naTriagem ? `backlog: triagem ${item.id}` : `${item.id} cancelar`;
  },
};

/** O motivo que a pessoa deu ou, no duplicado, de quem ele é cópia. */
function motivoDoCancelamento(p) {
  const original = p.idDoBacklog(String(p.dados.duplicada ?? "").trim());
  if (original && (original === p.item.id || !p.itens.some((l) => l.id === original))) throw new Error(`${original} não serve de original: não está no backlog`);
  const motivo = original ? `duplicada de ${original}` : limpo(p.dados.motivo);
  if (!motivo) throw new Error("diga o motivo do cancelamento");
  return motivo;
}

/** O que diz que a fatia ou o bug já foi mergeado: a pasta da spec na branch base, que só chega pelo merge, ou a branch do item
 *  já contida na base. O `status.json` e a ficha não provam o merge. → [o sinal, em texto] */
const gitDe = (p) => (...a) => { try { const r = p.exec?.("git", ["-C", p.raiz, ...a]); return r?.status === 0 ? String(r.stdout ?? "") : null; } catch { return null; } };
/** As branches locais e do origin, uma vez por ação; sem o git, null (guardado como false, para não perguntar de novo). */
const branchesDe = (p) => { const v = p.lembra("#branches", () => gitDe(p)("for-each-ref", "--format=%(refname:short)", "refs/heads", "refs/remotes/origin") ?? false); return v === false ? null : v; };

function sinaisDoMerge(p) {
  const specs = specsDoItem(p.raiz, p.item.id).map((d) => d.split(path.sep).join("/")), git = gitDe(p);
  const todas = (branchesDe(p) ?? "").split("\n").filter(Boolean);
  const refs = todas.filter((r) => branchDoId(r.replace(/^origin\//, ""), p.item.id));
  const contidas = refs.filter((r) => git("merge-base", "--is-ancestor", r, "HEAD") !== null);
  return [...specs.map((d) => `a pasta da spec está na base: ${d}`), ...contidas.map((r) => `a branch ${r} já está contida na base`)];
}

/** Os comandos que a pessoa roda na sessão dela para tirar a worktree, a branch e o loop do item cancelado: o painel não apaga
 *  nada. A branch vem do git; sem ele, `<branch>`. O item sem branch nenhuma (a sustentação, o bug que não começou) não leva os comandos dela. */
function comandosDoCancelamento(p) {
  const lista = branchesDe(p), semGit = lista === null;
  const doItem = (lista ?? "").split("\n").filter(Boolean).filter((r) => branchDoId(r.replace(/^origin\//, ""), p.item.id));
  const locais = doItem.filter((r) => !r.startsWith("origin/")), remotas = doItem.filter((r) => r.startsWith("origin/")).map((r) => r.slice(7));
  const wt = `.sabia/local/wt/${p.item.id.toLowerCase()}`;
  return [
    ...(p.existe(wt) ? [`git worktree remove ${wt}`] : []),
    ...(semGit ? ["git branch -D <branch>", "git push origin --delete <branch>"] : [...locais.map((b) => `git branch -D ${b}`), ...remotas.map((b) => `git push origin --delete ${b}`)]),
    `npx sabia loop apagar ${p.item.id}`,
  ];
}

/** O que sobra na pasta da fatia, na branch base: tudo menos a ficha, que é o registro do cancelamento, e os requisitos, que o
 *  `soltar` tira. Na 3.9.2, esses arquivos estavam na pasta da spec e saíam com ela. */
function sobrasDaFatia(p) {
  return pastasDaFatia(p.raiz, p.item.id, p.pasta).filter((x) => x.origem === "projeto").flatMap(({ pasta }) => {
    const ficha = fichaDaPasta(pasta).split("/").at(-1);
    return fs.readdirSync(path.join(p.raiz, pasta)).filter((n) => n !== ficha && n !== "requisitos").sort().map((n) => path.join(pasta, n));
  });
}

/** As pastas da spec do item: saem da branch base, para não valerem como vigentes nem prenderem artefato. */
const specsDoItem = (raiz, id) => SPECS.filter((base) => fs.existsSync(path.join(raiz, base)))
  .flatMap((base) => fs.readdirSync(path.join(raiz, base)).filter((d) => nomeDoId(d, id)).map((d) => path.join(base, d)));
