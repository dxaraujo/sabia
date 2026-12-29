// O pitch.md e o prd.md do épico são texto para quem lê e aprova, sem formato cobrado. O que é estruturado (a decisão, a aprovação, os
// requisitos, as decisões, o Em aberto, as mudanças e os comentários) fica na ficha do épico, em JSON.
const NA_FICHA = ["Limite de investimento", "Requisitos", "Decisões", "Em aberto", "Decisão", "Mudanças", "Comentários"];

/** O que vem antes da primeira seção e as seções, na ordem do arquivo. O `## ` dentro de um bloco de código não abre seção. */
export function partir(texto) {
  const topo = [], secoes = []; let codigo = false;
  for (const l of String(texto ?? "").split("\n")) {
    if (/^\s*```/.test(l)) codigo = !codigo;
    if (!codigo && /^##\s+\S/.test(l)) secoes.push({ titulo: l.replace(/^##\s+/, "").trim(), linhas: [] });
    else (secoes.at(-1)?.linhas ?? topo).push(l);
  }
  return { topo, secoes };
}
/** O que o texto do épico ainda traz e é da ficha: a linha Aprovado e as seções estruturadas. → [nome] */
export function doTextoParaFicha(texto) {
  const { topo, secoes } = partir(texto);
  return [...(topo.some((l) => /^\*\*Aprovado:\*\*/.test(l)) ? ["Aprovado"] : []), ...secoes.map((s) => s.titulo).filter((t) => NA_FICHA.includes(t))];
}
