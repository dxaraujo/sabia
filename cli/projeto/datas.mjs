// Contas com datas no formato AAAA-MM-DD, sempre em UTC, para o fuso da máquina não mudar o dia.

/** Os dias corridos de `a` até `b`. */
export const diasEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

/** Tem o formato de data. A data que a pessoa digita passa pela `dataReal`, que confere também o calendário. */
export const ehData = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x ?? "");

/** Tem o formato e o `Date.parse` a entende: 2027-13-01 não passa, 2027-02-31 passa. É a regra das datas do roadmap.md. */
export const dataLegivel = (x) => ehData(x) && !Number.isNaN(Date.parse(x));

/** Uma data que existe no calendário, em AAAA-MM-DD: 2027-02-31 não é. */
export const dataReal = (x) => dataLegivel(x) && new Date(x).toISOString().startsWith(x);

/** 2026-12-21 → 21/12/2026; o que não é data volta como veio. */
export const dataBr = (x) => (ehData(x) ? x.split("-").reverse().join("/") : x ?? "");

/** A data `q` dias depois (ou antes, com `q` negativo). */
export const somarDias = (d, q) => new Date(Date.parse(d + "T00:00:00Z") + q * 864e5).toISOString().slice(0, 10);
