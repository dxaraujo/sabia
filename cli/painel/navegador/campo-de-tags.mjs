// O campo de tags, no item novo e na página do item, com a mesma regra que o servidor confere antes de gravar.
import { normalizarTags, tagsParecidas, usoDaTag } from "../../projeto/tags.mjs";
import { esc } from "./texto.mjs";

// Enquanto a pessoa digita, mostra em `caixa`, para cada tag nova com parecidas, as
// parecidas (o clique troca pela que já existe) e o "criar a nova" (que a confirma). Nunca troca sozinho.
// → { tags(), confirmadas(), pendentes() }
export function ligarCampoDeTags(input, caixa, existentes) {
  const conf = new Set();
  const tags = () => normalizarTags(input.value);
  const novas = () => tags().filter((t) => !existentes.some((e) => e.tag === t));
  const pendentes = () => novas().filter((t) => !conf.has(t)).map((tag) => ({ tag, parecidas: tagsParecidas(tag, existentes) })).filter((x) => x.parecidas.length);
  const desenhar = () => {
    const ps = pendentes();
    caixa.hidden = !ps.length;
    caixa.innerHTML = ps.map((p) => `<li><b>${esc(p.tag)}</b> parece ${p.parecidas.map((x) => `<button type="button" class="tag-usar" data-de="${esc(p.tag)}" data-para="${esc(x.tag)}">${esc(x.tag)} <small>${usoDaTag(x)}</small></button>`).join(" ")}`
      + ` · <button type="button" class="tag-nova" data-tag="${esc(p.tag)}">criar a nova</button></li>`).join("");
  };
  caixa.addEventListener("click", (e) => {
    const u = e.target.closest(".tag-usar"), n = e.target.closest(".tag-nova");
    if (u) input.value = normalizarTags(tags().map((t) => (t === u.dataset.de ? u.dataset.para : t))).join(", ");
    else if (n) conf.add(n.dataset.tag);
    else return;
    desenhar(); input.focus();
  });
  input.addEventListener("input", desenhar);
  input.addEventListener("change", desenhar);
  desenhar();
  return { tags, confirmadas: () => novas().filter((t) => conf.has(t)), pendentes };
}
