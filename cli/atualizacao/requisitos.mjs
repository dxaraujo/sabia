// Os requisitos que ainda estão no `elm/` da pasta da spec, levados à pasta da fatia (`fatias/<id>/requisitos/`), que é de onde os comandos
// de hoje os aprovam e os levam ao oficial.
import fs from "node:fs";
import path from "node:path";
import { nomeDoId } from "../equipes.mjs";
import { idDoArquivo, lerRequisito, montar } from "../requisitos.mjs";
import { itensDoBacklog } from "../roadmap.mjs";
import { lerTexto, pastasDaSpec } from "../status.mjs";

const listar = (d) => { try { return fs.readdirSync(d).sort(); } catch { return []; } };

/** O id no nome de antes: `2101-REG-limite-saque.md` → `REG-2101`; o provisório `ep03-01-REG-limite.md` → `REG-ep03-01`, e com a sigla da
 *  equipe `cor-ft031-01-HF-x.md` → `HF-cor-ft031-01`. Nulo no nome fora do padrão. → { id, slug } */
export function idDoArquivoElm(nome) {
  const m = String(nome).match(/^(\d+|(?:[A-Z0-9]{3,10}-)?(?:EP|FT)\d+-\d+)-([A-Za-z]{2,3})-(.+)\.md$/i);
  return m ? { id: `${m[2].toUpperCase()}-${m[1].toLowerCase()}`, slug: m[3] } : null;
}

/** A versão de referência que a ficha do item guarda de um requisito do ELM. */
function vistoEm(raiz, plan, item, id) {
  const f = listar(path.join(raiz, plan, "fatias")).find((x) => x.endsWith(".json") && nomeDoId(x, item));
  try { return JSON.parse(lerTexto(path.join(raiz, plan, "fatias", f))).artefatos_afetados?.find((a) => a.requisito.toLowerCase() === id.toLowerCase())?.versao ?? null; } catch { return null; }
}

/** Leva os de uma equipe. O do item cancelado e o que já subiu ao ELM ficam, como história da spec. → { levados: [caminho novo], avisos } */
export function levarDoElm(raiz, plan) {
  const backlog = path.join(raiz, plan, "backlog.md"), levados = [], avisos = []; if (!fs.existsSync(backlog)) return { levados, avisos };
  for (const { id: escrito, status } of itensDoBacklog(lerTexto(backlog))) {
    const item = escrito.toLowerCase(), pronto = /^concluid[ao]$/.test(status); if (/^cancelad[ao]$/.test(status)) continue;
    for (const { pasta } of pastasDaSpec(raiz, item).filter((p) => p.origem !== "worktree")) for (const f of listar(path.join(raiz, pasta, "elm"))) {
      const nome = idDoArquivoElm(f), de = `${pasta}/elm/${f}`; if (!nome) continue;
      const para = `${plan}/fatias/${item}/requisitos/${nome.id}-${nome.slug}.md`, r = lerRequisito(raiz, de, "fatia", { nome }), { publicado, ...fm } = r.fm;
      if (pronto && publicado) continue;
      if (listar(path.join(raiz, path.posix.dirname(para))).some((x) => idDoArquivo(x)?.id.toLowerCase() === nome.id.toLowerCase())) { avisos.push(`${de}: a ${item} já tem o ${nome.id}; confira e apague este`); continue; }
      const visto = vistoEm(raiz, plan, item, nome.id);
      if (r.aprovado) fm.verified = `{by: ${r.aprovado.por}, at: ${r.aprovado.em}, hash: ${r.marca}}`;
      if (/^\d+$/.test(r.numero ?? "")) fm.elm = `{id: ${r.numero}${visto ? `, visto_em: ${visto}` : ""}${publicado ? `, hash: ${r.marca}` : ""}}`;
      fs.mkdirSync(path.dirname(path.join(raiz, para)), { recursive: true });
      fs.writeFileSync(path.join(raiz, para), montar({ ...fm, versao: "1.0" }, r.corpo)); fs.rmSync(path.join(raiz, de));
      levados.push(para);
    }
  }
  return { levados, avisos };
}

/** As fatias que terminaram com requisito ainda na pasta delas: falta dizer a funcionalidade. → [texto] */
export function porLevar(raiz, plan) {
  const backlog = path.join(raiz, plan, "backlog.md"); if (!fs.existsSync(backlog)) return [];
  return itensDoBacklog(lerTexto(backlog)).filter((l) => /^concluid[ao]$/.test(l.status) && listar(path.join(raiz, plan, "fatias", l.id.toLowerCase(), "requisitos")).some((f) => f.endsWith(".md")))
    .map((l) => `${l.id} terminou com requisito na pasta dela: rode npx sabia requisitos levar ${l.id} --funcionalidade <nome>`);
}
