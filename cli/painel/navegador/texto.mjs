// O texto das páginas: o HTML seguro, as datas e os ícones. Puro, sem ler a página: os testes também usam.

export const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** "2026-12-21" → "21/12/2026"; o que não é data volta como veio, já seguro para o HTML: a data dos arquivos é
 *  texto que alguém escreveu à mão. */
export const dataBr = (d) => (/^\d{4}-\d{2}-\d{2}/.test(d ?? "") ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : esc(d));
export const svg = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const SETA = svg('<path d="m6 9 6 6 6-6"/>');
