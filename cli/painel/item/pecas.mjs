// As peças pequenas que as partes da página do item dividem.
import { esc } from "../html.mjs";

export const svg = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

/** O ponto colorido de um aviso, com o nome dele para o leitor de tela. */
export const pontoDoAviso = (nivel) => (nivel === "critico" ? '<span class="ponto critico" role="img" aria-label="Crítico"></span>' : '<span class="ponto atencao" role="img" aria-label="Atenção"></span>');
/** O ponto só de enfeite, ao lado de um texto que já diz a situação. */
export const ponto = (tipo) => `<span class="ponto ${tipo}" aria-hidden="true"></span>`;

const iniciais = (nome) => String(nome).split(/[.\s_-]+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "–";
/** O círculo com as iniciais de quem fez; sem `nome`, o do sistema. */
export const avatar = (nome) => (nome ? `<i class="av" aria-hidden="true">${esc(iniciais(nome))}</i>` : '<i class="av sis" aria-hidden="true"></i>');

/** Só o que tem valor sai: { rotulo: valor } vazio não vira linha. */
export const comValor = (pares) => pares.filter(([, v]) => v != null && v !== "" && v !== "—");
