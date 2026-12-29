// Ler JSON e conferir o que veio nele.
import fs from "node:fs";
import { lerTexto } from "./texto.mjs";

/** O JSON do arquivo; lança se ele não existe ou não é JSON. */
export const lerJson = (f) => JSON.parse(fs.readFileSync(f, "utf8").replace(/^\uFEFF/, ""));

export const ehObjeto = (x) => x !== null && typeof x === "object" && !Array.isArray(x);

/** É texto, e tem algo escrito. */
export const temTexto = (x) => typeof x === "string" && x.trim() !== "";

/** O JSON do arquivo; sem o arquivo, o `padrao`. */
export const lerJsonOu = (f, padrao) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : padrao);

export const unicos = (xs) => [...new Set(xs)];

/** O que não conta como valor: nulo, false, "", lista ou mapa vazio. */
export const vazio = (x) => !x || (Array.isArray(x) && !x.length) || (ehObjeto(x) && !Object.keys(x).length);

/** O JSON do arquivo; sem o arquivo, ou se ele não é JSON, nulo. */
export const lerJsonOuNulo = (f) => { try { return JSON.parse(lerTexto(f)); } catch { return null; } };
