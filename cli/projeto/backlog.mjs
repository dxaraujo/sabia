// O que uma linha do backlog.md quer dizer: a situação, o motivo e o rastro que a obs guarda.
import { semValor } from "./tabela.mjs";

/** Quem fez cada etapa do item e quando, lido da `obs` (`cadastro | triagem | refinamento | cancelamento por
 *  <usuario> em AAAA-MM-DD`). → { cadastro, triagem, refinamento, cancelamento }, cada um { quem, data } ou nulo. */
export function rastroDe(obs) {
  const r = { cadastro: null, triagem: null, refinamento: null, cancelamento: null };
  for (const o of String(obs ?? "").split(" · ")) { const m = o.trim().match(/^(cadastro|triagem|refinamento|cancelamento) por (.+) em (\d{4}-\d{2}-\d{2})$/); if (m) r[m[1]] = { quem: m[2].trim(), data: m[3] }; }
  return r;
}

// O nome da situação do item que ainda não começou, como o card do Product Backlog e a página do item a mostram (a
// raia de `nova` chama-se Sprint Backlog).
export const SITUACOES = { nova: "Nova", aceita: "Aceita", elegivel: "Elegível" };

/** O status no feminino dos três que o épico grava no masculino; o resto fica como está no backlog. */
export const statusColuna = (s) => ({ impedido: "impedida", concluido: "concluida", cancelado: "cancelada" }[s] ?? s);

/** A coluna `motivo` do backlog: `<texto> · por <quem> · desde <data> · até <data> · de <status anterior>`. */
export function lerMotivo(celula) {
  if (semValor(celula)) return null;
  const m = { texto: null, por: null, desde: null, ate: null, de: null }, texto = [];
  for (const parte of celula.split(" · ")) {
    const c = parte.match(/^(por|desde|até|de) (.+)$/);
    if (c) m[c[1] === "até" ? "ate" : c[1]] = c[2].trim(); else texto.push(parte.trim());
  }
  return { ...m, texto: texto.join(" · ") || null };
}

// O item terminado, com o status da fatia e do bug (feminino) e o do épico (masculino).
export const CONCLUIDO = new Set(["concluida", "concluido"]);

export const CANCELADO = new Set(["cancelada", "cancelado"]);

export const TERMINAL = new Set([...CONCLUIDO, ...CANCELADO]);

/** Os tipos que contam como entrega: o épico é a soma das fatias, e a sustentação não é escopo. */
export const CONTA = new Set(["fatia", "bug"]);

/** Os ids da célula `depende de`, separados por vírgula. */
export const lerDepende = (celula) => (semValor(celula) ? [] : String(celula).split(",").map((x) => x.replace(/[`*]/g, "").trim()).filter((x) => x && !semValor(x)));

/** O trabalho com que o item entra na sprint (passos `especificacao` e `previsao` da sa-planejamento.sprint); nulo se ele não
 *  entra. Vale no servidor, que grava, e no quadro, que mostra onde o card pode ser solto. */
export function trabalhoNaSprint({ tipo, status }) {
  const fatiaOuBug = tipo === "fatia" || tipo === "bug";
  if (fatiaOuBug && status === "elegivel") return "desenvolvimento";
  if (fatiaOuBug && status === "aceita") return "especificação";
  if (tipo === "épico") return ["a-moldar", "em-especificacao"].includes(status) ? "especificação" : null;
  if (tipo === "sustentação") return ["nova", "em-andamento"].includes(status) ? "atendimento" : null;
  return null;
}
