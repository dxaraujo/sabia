// O impedimento entre itens, a única ligação entre os planejamentos das equipes: confere se o que impede (o `por` da
// coluna `motivo`, um ou vários) já foi resolvido, também quando é de outra equipe, e diz à equipe que impede que o item
// dela foi citado. Só lê e só avisa: quem libera é a pessoa, e nada é gravado no planejamento da outra equipe.
import { mesmoId, partesDoId } from "./equipes.mjs";
import { lerMotivo, statusColuna } from "./backlog.mjs";
import { tabela } from "./tabela.mjs";

/** O `por` do motivo em partes, separadas por vírgula: → [{ texto, id }] (`id` nulo em `externo: …` e em usuário). */
export const porDe = (por) => String(por ?? "").split(",").map((x) => x.trim()).filter(Boolean).map((texto) => ({ texto, id: partesDoId(texto) ? texto : null }));

/** O conferente dos itens que impedem. `backlog` são as linhas da equipe; o das outras vem da branch base de cada uma no
 *  remoto (`remoto`, do remotoDe), lido só quando preciso. */
export function conferente({ backlog, equipe = null, equipes = [], remoto = null }) {
  const lidos = new Map(), outras = equipe ? equipes.filter((e) => e.sigla !== equipe.sigla) : [];
  const de = (e) => {
    if (!lidos.has(e.sigla)) { const r = remoto?.da(e) ?? null, t = r?.ler("backlog.md") ?? null; lidos.set(e.sigla, { linhas: t == null ? null : tabela(t, "id"), atualizada: r?.atualizada === true, motivo: r?.motivo ?? "sem acesso ao remoto" }); }
    return lidos.get(e.sigla);
  };
  return {
    /** → { id, equipe, titulo, status, situacao, motivo }; situacao: resolvido · aberto · cancelado · nao-achado · sem-conferir */
    situacao(id) {
      const { sigla } = partesDoId(id), dona = outras.find((e) => e.sigla === sigla) ?? null;
      const out = { id, equipe: dona?.sigla ?? equipe?.sigla ?? null, titulo: null, status: null, situacao: "nao-achado", motivo: null };
      if (!dona && sigla && equipe && sigla !== equipe.sigla) return { ...out, equipe: sigla, motivo: `a sigla ${sigla} não é de uma equipe do projeto` };
      const { linhas, atualizada, motivo } = dona ? de(dona) : { linhas: backlog, atualizada: true, motivo: null };
      const l = (linhas ?? []).find((x) => mesmoId(x.id, id));
      if (l) Object.assign(out, { id: l.id, titulo: l["título"] || null, status: statusColuna(l.status) });
      // a cópia que pode estar velha não resolve nem desfaz um impedimento
      if (!atualizada) return { ...out, situacao: "sem-conferir", motivo };
      if (!l) return { ...out, motivo: `não está no backlog da equipe${dona ? ` ${dona.sigla}` : ""}` };
      return { ...out, situacao: { concluida: "resolvido", cancelada: "cancelado" }[out.status] ?? "aberto" };
    },
    /** Os itens de outras equipes que citam `id` como impedimento: [{ id, equipe }]. */
    citada: (() => {
      let citas = null;
      return (id) => {
        citas ??= outras.flatMap((e) => (de(e).linhas ?? []).filter((l) => statusColuna(l.status) === "impedida").flatMap((l) => porDe(lerMotivo(l.motivo)?.por).filter((x) => x.id).map((x) => ({ por: x.id, id: l.id, equipe: e.nome }))));
        return citas.filter((c) => mesmoId(c.por, id)).map(({ id: de_, equipe: nome }) => ({ id: de_, equipe: nome }));
      };
    })(),
  };
}

/** Os avisos do item impedido, pela situação de cada item que o impede (`refs`) e pelo que não é item (`livres`: área,
 *  pessoa). Sem novidade, nenhum: → [{ tipo, mensagem }]. */
export function avisosDoImpedimento(refs, livres = []) {
  const com = (s) => refs.filter((r) => r.situacao === s), nomes = (l) => l.map((r) => r.id).join(", "), um = (l, a, b) => (l.length === 1 ? a : b);
  const ok = com("resolvido"), cancelado = com("cancelado"), semConferir = com("sem-conferir"), out = [];
  if (ok.length && ok.length === refs.length && !livres.length) out.push({ tipo: "impedimento-resolvido", mensagem: `impedimento resolvido: ${nomes(ok)} ${um(ok, "concluído", "concluídos")}; pode liberar` });
  else if (ok.length) out.push({ tipo: "impedimento-parcial", mensagem: `impedimento resolvido em parte: ${nomes(ok)} ${um(ok, "concluído", "concluídos")}; falta ${[...refs.filter((r) => r.situacao !== "resolvido").map((r) => r.id), ...livres].join(", ")}` });
  if (cancelado.length) out.push({ tipo: "impedimento-cancelado", mensagem: `${nomes(cancelado)} ${um(cancelado, "foi cancelado", "foram cancelados")}: reveja o impedimento` });
  for (const r of com("nao-achado")) out.push({ tipo: "impedimento-nao-achado", mensagem: `${r.id}: ${r.motivo}; confira o impedimento` });
  if (semConferir.length) out.push({ tipo: "impedimento-sem-conferir", mensagem: `não deu para conferir ${nomes(semConferir)}: ${semConferir[0].motivo.split(":")[0]}` });
  return out;
}
