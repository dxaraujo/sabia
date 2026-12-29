// As peças que os textos dos exemplos dividem: datas úteis, slug, tabela e os endereços.
import { somarDias } from "../projeto/datas.mjs";

export const SCHEMAS = "https://raw.githubusercontent.com/dxaraujo/sabia/main/schemas";

const fimDeSemana = (d) => [0, 6].includes(new Date(d + "T00:00:00Z").getUTCDay());

/** `n` dias úteis depois de `d` (antes, com `n` negativo); com 0, o próprio dia. */
export const uteis = (d, n) => { let x = d; for (let k = Math.abs(n); k > 0;) { x = somarDias(x, Math.sign(n)); if (!fimDeSemana(x)) k--; } return x; };

export const slug = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").slice(0, 5).join("-");

export const maiuscula = (t) => t[0].toUpperCase() + t.slice(1);

const linha = (...c) => `| ${c.map((x) => x ?? "").join(" | ")} |`.replace(/ {2,}\|/g, " |");

export const grade = (cab, ls) => [linha(...cab), `|${cab.map(() => "---").join("|")}|`, ...ls.map((l) => linha(...l))].join("\n");

export const n2 = (x) => String(x).padStart(2, "0");

export const urlMr = (P, u) => `https://gitlab.example.com/${P.E.sigla}/${P.E.pasta}/-/merge_requests/${u.mr}`;

/** A manutenção automática do git em primeiro plano. Destacada, como é o padrão, ela apaga pastas de objetos enquanto o commit
 *  seguinte escreve nelas, e o `git add` falha ("unable to create temporary file"). */
export const semSegundoPlano = (git) => { git("config", "maintenance.autoDetach", "false"); git("config", "gc.autoDetach", "false"); };
