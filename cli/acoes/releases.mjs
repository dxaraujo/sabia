// A release de um item: a que ele diz no backlog ou, sem ela, a do épico; e a que ele pode levar.
import { semValor } from "../projeto/tabela.mjs";
import { lerRoadmap, releasesDosItens } from "../projeto/releases.mjs";

const caminho = (p) => `${p.pasta}/roadmap.md`;
export const temRoadmap = (p) => p.existe(caminho(p));
const roadmapDe = (p) => lerRoadmap(p.ler(caminho(p)));

/** O nome da release como está no roadmap.md. Ela existe e não tem sub-releases: nela, o item vai numa sub. */
export function releaseValida(p, nome) {
  const releases = temRoadmap(p) ? roadmapDe(p).releases : [], r = releases.find((x) => x.release.toLowerCase() === nome.toLowerCase());
  if (!r) throw new Error(`a release ${nome} não existe no roadmap.md`);
  const subs = releases.filter((x) => x.dentro_de === r.release);
  if (subs.length) throw new Error(`a ${r.release} tem sub-releases: escolha ${subs.map((x) => x.release).join(" ou ")}`);
  return r.release;
}

export function releaseDoItem(p, id) {
  if (!temRoadmap(p)) return null;
  const itens = p.itens.map((l) => ({ id: l.id, pai: l.pai || null, release: semValor(l.release) ? null : l.release }));
  return releasesDosItens(roadmapDe(p), itens).de.get(id.toLowerCase()) ?? null;
}
