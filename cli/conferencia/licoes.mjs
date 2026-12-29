// As lições que o ciclo deixou, para a retrospectiva e para a conferência do planejamento.
import fs from "node:fs";
import path from "node:path";
import { CONCLUIDO } from "../projeto/backlog.mjs";
import { nomeDoId, planDe } from "../projeto/equipes.mjs";
import { arquivoDoStatus, ehDocumento, lerDoc } from "../projeto/ficha.mjs";
import { semValor } from "../projeto/tabela.mjs";
import { lerSecao, lerTexto, limpo, norma } from "../projeto/texto.mjs";

/** As Lições aprendidas dos itens concluídos da sprint, candidatas a Regra aprendida: da tabela Lição do `status.json`
 *  da fatia (`fatias/<id>-…/`) e do registro de
 *  Sustentação. O texto do ponto é a regra proposta (sem ela, a lição); `ja_esta` marca a que já é Regra aprendida da
 *  equipe (`regras-aprendidas.md`) ou do repositório (`.sabia/sabia.md`). A lição do MR da trilha trivial não é lida aqui. */
export function licoesDoCiclo(raiz, sprint, itens, plan = planDe(raiz)) {
  const ler = (f) => { try { return lerTexto(f); } catch { return ""; } };
  const dirs = (d) => { try { return fs.readdirSync(path.join(raiz, d)); } catch { return []; } };
  const regras = [...ler(path.join(raiz, plan, "regras-aprendidas.md")).split("\n"), ...lerSecao(ler(path.join(raiz, ".sabia/sabia.md")), "Regras aprendidas")]
    .filter((l) => /^- /.test(l)).map((l) => norma(l.slice(2).split(" · ")[0]));
  const out = [];
  for (const id of new Set(sprint.itens.map((x) => x.Item))) {
    const item = itens.find((c) => c.id === id);
    if (!item || !CONCLUIDO.has(item.status)) continue;
    const doId = (d) => nomeDoId(d, id), arquivos = [
      ...dirs(`${plan}/fatias`).filter(doId).map((d) => path.join(plan, "fatias", d)),
      ...dirs(`${plan}/sustentacao`).filter(doId).map((d) => path.join(plan, "sustentacao", d)),
    ].map((x) => (ehDocumento(x) ? path.join(raiz, x) : arquivoDoStatus(path.join(raiz, x)))).filter(Boolean);
    for (const arq of arquivos) for (const l of lerDoc(arq).licoes_aprendidas ?? []) {
      const proposta = l.regra_proposta, temRegra = !semValor(proposta) && !/^—/.test(proposta.trim());
      const texto = limpo(temRegra ? proposta : l.licao, 280);
      if (texto && !out.some((x) => x.origem === id && x.texto === texto)) out.push({ origem: id, texto, detalhe: temRegra ? limpo(l.licao, 400) : null, ja_esta: regras.includes(norma(texto)) });
    }
  }
  return out;
}
