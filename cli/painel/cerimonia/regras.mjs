// O que cada pessoa pode fazer em cada etapa e o que ela vê: o que é oculto não sai do servidor.
import { chaveDe, ETAPAS, nomeLimpo } from "./etapas.mjs";
import { aplicarRetro, etapaDoGrupo } from "./regras-da-retro.mjs";
import { aplicarReview } from "./regras-da-review.mjs";

/** O que cada pessoa recebe do estado da retrospectiva. O apresentador recebe tudo. Os demais: na etapa dos pontos, só
 *  os pontos que a própria pessoa levantou; na votação, só o próprio voto em cada item; e a ação e a lição só a partir
 *  da etapa delas. É o que mantém oculto o que ainda não foi liberado: o resto não sai do servidor. */
export function visaoDe(estado, { chave = null, apresentador = false } = {}) {
  const n = ETAPAS.findIndex((e) => e.id === estado.etapa);
  if (n < 0 || apresentador) return estado;
  let itens = estado.itens.filter((i) => n >= etapaDoGrupo(i.grupo));
  if (estado.etapa === "pontos") itens = itens.filter((i) => !!chave && !!i.autor && chaveDe(i.autor) === chave);
  if (estado.etapa === "votar") itens = itens.map(({ base, ...i }) => ({ ...i, votos: i.votos.filter((v) => v.chave === chave) }));
  return { ...estado, itens };
}

/** Aplica uma mudança da página no estado. Toda mudança exige o nome de quem está na página, e vale a etapa e o papel:
 *  `aplicarRetro` na retrospectiva e `aplicarReview` na review. */
export function aplicar(estado, acao, dados, agora = Date.now(), { apresentador = false } = {}) {
  const nome = nomeLimpo(acao.nome), chave = chaveDe(nome);
  if (!chave) throw new Error("diga o seu nome para participar");
  return (dados.modo === "retrospective" ? aplicarRetro : aplicarReview)({ estado, acao, dados, agora, nome, chave, apresentador });
}
