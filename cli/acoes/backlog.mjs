// As ações sobre o backlog inteiro (a ordem da review e a junção de tags) e as que marcam um item nele (a ordem, as tags,
// a release e a precedência). Nenhuma muda a situação do item.
import { itensDaRede, redeDe } from "../calculo/rede.mjs";
import { TERMINAL, lerDepende } from "../projeto/backlog.mjs";
import { mesmoId } from "../projeto/equipes.mjs";
import { semValor } from "../projeto/tabela.mjs";
import { celulaDeTags, conferirTags, normalizarTag, normalizarTags, textoDasPendentes, trocarTag } from "../projeto/tags.mjs";
import { limpo } from "../projeto/texto.mjs";
import { NADA_MUDOU } from "./preparo.mjs";
import { releaseDoItem, releaseValida, temRoadmap } from "./releases.mjs";
import { ehEpico, ehSustentacao } from "./tipos.mjs";

/** Os itens citados trocam de lugar entre as posições que já ocupam; o que não foi citado fica onde está. */
export const reordenar = {
  semItem: true,
  conferir(p) {
    p.exigirProduto();
    const ids = (Array.isArray(p.dados.ids) ? p.dados.ids : []).map((id) => p.idDoBacklog(id)), fora = ids.find((id) => !p.itens.some((l) => l.id === id));
    if (fora) throw new Error(`${fora} não está no backlog`);
    if (new Set(ids).size !== ids.length) throw new Error("a nova ordem repete item");
    return { ids };
  },
  mudar(p, { ids }) {
    p.editarBacklog((ls) => {
      const nova = [...ls], posicoes = ls.flatMap((l, k) => (ids.includes(l.id) ? [k] : []));
      posicoes.forEach((k, n) => { nova[k] = ls.find((l) => l.id === ids[n]); });
      return nova;
    });
    return "backlog: ordem";
  },
};

/** A tag `de` vira `para` em todos os itens, num commit só. Qualquer pessoa da equipe. */
export const juntarTags = {
  semItem: true,
  conferir(p) {
    p.exigirEquipe();
    const de = normalizarTag(p.dados.de), para = normalizarTag(p.dados.para);
    if (!de || !para) throw new Error("diga a tag que sai e a que fica");
    if (de === para) throw new Error("as duas tags são a mesma");
    if (!p.tagsEmUso.some((x) => x.tag === de)) throw new Error(`nenhum item usa a tag ${de}`);
    return { de, para };
  },
  mudar(p, { de, para }) {
    const n = p.itens.filter((l) => normalizarTags(l.tags).includes(de)).length;
    p.editarBacklog((ls) => { for (const l of ls) if (normalizarTags(l.tags).includes(de)) l.tags = celulaDeTags(trocarTag(l.tags, de, para)); });
    p.avisar(`${n} ${n === 1 ? "item trocou" : "itens trocaram"} ${de} por ${para}`);
    return `backlog: tags ${de} → ${para}`;
  },
};

/** Leva o item para antes ou depois de outro; sem referência, para o fim. */
export const ordenar = {
  conferir(p) { p.exigirProduto(); },
  mudar(p) {
    const { antes, depois } = p.dados, { id } = p.item;
    for (const ref of [antes, depois]) if (ref && (ref === id || !p.itens.some((l) => l.id === ref))) throw new Error(`${ref} não serve de referência para a ordem`);
    p.editarBacklog((ls) => {
      const resto = ls.filter((l) => l.id !== id);
      const k = antes ? resto.findIndex((l) => l.id === antes) : depois ? resto.findIndex((l) => l.id === depois) + 1 : resto.length;
      return [...resto.slice(0, k), ls.find((l) => l.id === id), ...resto.slice(k)];
    });
    return "backlog: ordem";
  },
};

/** As tags do item: a lista inteira, no lugar da que havia. Qualquer pessoa da equipe. */
export const etiquetar = {
  conferir(p) { p.exigirEquipe(); p.exigirAberto(); },
  mudar(p) {
    const { tags, pendentes } = conferirTags(p.dados.tags, p.tagsEmUso, p.dados.confirmadas), celula = celulaDeTags(tags);
    if (pendentes.length) throw new Error(textoDasPendentes(pendentes));
    if (celula === celulaDeTags(p.item.tags)) throw new Error(NADA_MUDOU);
    p.naLinha((l) => { l.tags = celula; });
    return `backlog: tags ${p.item.id}`;
  },
};

/** A entrega em que o item vai sair (vazia = sem release). As fatias e os bugs abertos do épico que estavam na mesma
 *  release vão junto; os já concluídos ficam onde foram entregues. */
export const trocarRelease = {
  conferir(p) {
    p.exigirProduto(); p.exigirAberto();
    if (!temRoadmap(p)) throw new Error("o roadmap.md não existe: a sa-planejamento.inicial cria as releases");
  },
  mudar(p) {
    const { item } = p, pedida = limpo(p.dados.release, 60), antes = releaseDoItem(p, item.id), para = pedida ? releaseValida(p, pedida) : "";
    if ((antes ?? "") === para) throw new Error(NADA_MUDOU);
    if (!para && !semValor(item.pai) && releaseDoItem(p, item.pai)) throw new Error(`a release vem do épico ${item.pai}: escolha outra, ou tire a do épico`);
    const filhasNaMesma = ehEpico(item) ? p.itens.filter((l) => l.pai && mesmoId(l.pai, item.id) && releaseDoItem(p, l.id) === antes) : [];
    const juntos = filhasNaMesma.filter((l) => !TERMINAL.has(l.status)).map((l) => l.id);
    // a concluída que só herdava a release do épico passa a ter a dela, antes de a do épico mudar
    const ficam = antes ? filhasNaMesma.filter((l) => semValor(l.release) && !juntos.includes(l.id)).map((l) => l.id) : [];
    p.editarBacklog((ls) => { for (const l of ls) if (l.id === item.id || juntos.includes(l.id)) l.release = para; else if (ficam.includes(l.id)) l.release = antes; });
    if (juntos.length) p.avisar(`${juntos.join(", ")} ${juntos.length === 1 ? "foi" : "foram"} junto`);
    return `backlog: ${item.id} ${para ? `na release ${para}` : "sem release"}`;
  },
};

/** Quem precisa terminar antes deste item: a lista inteira, no lugar da que havia. O ciclo e o id que não existe são
 *  recusados. */
export const trocarPrecedencia = {
  conferir(p) {
    p.exigirEquipe();
    if (!p.usuario.produto && !p.usuario.especificador) throw new Error("isso é de quem tem produto ou especifica");
    p.exigirAberto();
    if (ehSustentacao(p.item)) throw new Error("a sustentação não tem precedência");
  },
  mudar(p) {
    const { item } = p, ids = [...new Set(lerDepende(limpo(p.dados.depende, 400)).map((x) => p.idDoBacklog(x)))];
    if (ids.join() === lerDepende(item["depende de"]).join()) throw new Error(NADA_MUDOU);
    const jaHaviaCiclo = redeDe(itensDaRede(p.itens)).erros.some((e) => e.texto.startsWith("ciclo"));
    const nova = redeDe(itensDaRede(p.itens.map((l) => (l.id === item.id ? { ...l, "depende de": ids.join(", ") } : l))));
    // o erro que já estava no backlog não impede; o que esta mudança traz, sim
    const erro = nova.erros.find((e) => (e.ciclo ? !jaHaviaCiclo || e.ciclo.includes(item.id) : e.id === item.id));
    if (erro) throw new Error(erro.texto);
    p.naLinha((l) => { l["depende de"] = ids.join(", "); });
    if (p.existe(`${p.pasta}/cronograma.md`)) p.avisar("confira o cronograma: npx sabia cronograma --refazer");
    return `backlog: ${item.id} ${ids.length ? `depende de ${ids.join(", ")}` : "sem precedência"}`;
  },
};
