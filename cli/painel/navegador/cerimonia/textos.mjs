// As contas pequenas do desenho: as iniciais, os votos e o plural.

export const CERTO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>';
export const chave = (n) => String(n ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const iniciais = (n) => { const p = String(n || "?").replace(/\(.*?\)/g, " ").trim().split(/[\s.]+/).filter(Boolean); return (p.length > 1 ? p[0][0] + p[p.length - 1][0] : (p[0] || "?").slice(0, 2)).toUpperCase(); };
export const votos = (i) => i.votos.length + (i.base || 0);
export const um = (palavra, n) => palavra + (n === 1 ? "" : "s");
