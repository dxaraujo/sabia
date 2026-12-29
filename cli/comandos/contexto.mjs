// O que todo comando usa para falar com a pessoa e com o sistema: a tela, as perguntas, o git. Os testes trocam o `ctx`.
import { cancel, confirm, intro, isCancel, log, multiselect, note, outro, select, spinner, text, updateSettings } from "@clack/prompts";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { gerarProjeto } from "../instalacao/agentes.mjs";
import { conferirVersao } from "./versao.mjs";

// o que o clack escreve sozinho (Ctrl+C no meio do spinner, por exemplo) sai em português
updateSettings({ messages: { cancel: "cancelado — nada foi alterado", error: "falhou" } });

/** Esc, Ctrl+C ou "não" no confirm: as perguntas vêm antes de qualquer gravação, então nada mudou. */
export class Cancelado extends Error {}

/** O quadro do clack na tela: `aberto` é ┌ sem └, que o erro do main precisa fechar. */
export const quadro = { aberto: false };

// trocáveis nos testes
export const ctx = {
  exec: (cmd, args, opcoes = {}) => spawnSync(cmd, args, { encoding: "utf8", ...opcoes }),
  gerarAgentes: gerarProjeto,
  conferirVersao,
  log: (...xs) => console.log(...xs),
  interativo: Boolean(process.stdin.isTTY && process.stdout.isTTY && !process.env.CI),
  /** Multisseleção. opcoes: [{ valor, rotulo, dica, marcado }]; devolve a lista dos valores marcados. */
  escolher: async ({ mensagem, opcoes, minimo = 0 }) => {
    const options = opcoes.map((o) => ({ value: o.valor, label: o.rotulo, hint: o.dica }));
    for (;;) {
      // o required do clack avisa em inglês: a regra do mínimo fica aqui
      const r = await multiselect({ message: `${mensagem} (espaço marca · a marca todas · enter confirma)`, options, required: false,
        initialValues: opcoes.filter((o) => o.marcado).map((o) => o.valor) });
      if (isCancel(r)) throw new Cancelado();
      if (r.length >= minimo) return r;
      log.warn(`marque pelo menos ${minimo}`);
    }
  },
  /** Escolha de uma opção. opcoes: [{ valor, rotulo, dica }]; devolve o valor escolhido. */
  escolherUm: async ({ mensagem, opcoes }) => {
    const r = await select({ message: mensagem, options: opcoes.map((o) => ({ value: o.valor, label: o.rotulo, hint: o.dica })) });
    if (isCancel(r)) throw new Cancelado();
    return r;
  },
  /** Texto livre; vazio devolve "". */
  perguntar: async (mensagem, exemplo) => {
    const r = await text({ message: mensagem, placeholder: exemplo });
    if (isCancel(r)) throw new Cancelado();
    return (r ?? "").trim();
  },
  confirmar: async (mensagem, padrao) => {
    const r = await confirm({ message: mensagem, initialValue: padrao, active: "Sim", inactive: "Não" });
    if (isCancel(r)) throw new Cancelado();
    return r;
  },
  tela: {
    abrir: (t) => { if (quadro.aberto) return log.step(t); quadro.aberto = true; intro(t); },
    fechar: (t) => { quadro.aberto = false; outro(t); },
    passo: (t) => log.step(t),
    ok: (t) => log.message(t, { symbol: "✓" }),
    aviso: (t) => log.warn(t),
    marca: (simbolo, t) => log.message(t, { symbol: simbolo }),
    nota: (t, titulo) => note(t, titulo),
    cancelar: (t) => { quadro.aberto = false; cancel(t); },
    /** `fn` é síncrona (o git roda com spawnSync): o spinner não gira, mas mostra o que está acontecendo. */
    esperar(texto, fn, fim) {
      if (!ctx.interativo) { const r = fn(); log.step(fim(r)); return r; }
      const s = spinner({ cancelMessage: texto });  // Ctrl+C: o passo fica riscado e o main diz "cancelado"
      s.start(texto);
      try { const r = fn(); s.stop(fim(r)); return r; } catch (e) { s.error(texto); throw e; }
    },
  },
};

/** A pasta do projeto: a do --projeto ou a de agora. */
export const raizDe = (o) => path.resolve(o.projeto || process.cwd());

export const qt = (n, nome) => `${n} ${nome}${n === 1 ? "" : "s"}`;

/** Antes de mexer no disco: -y vale como sim; sem terminal, erro com o comando a rodar (o da pessoa, com as flags dela,
 * quando veio do main); "não" cancela. */
export async function confirmar(opcoes, texto, padrao, uso) {
  if (opcoes.sim) return;
  if (!ctx.interativo) throw new Error(`preciso confirmar e não há terminal — use: ${opcoes.linha ?? uso} -y`);
  if (!(await ctx.confirmar(texto, padrao))) throw new Cancelado();
}

/** A cópia mantida por ter sido alterada à mão aparece com ✎; `forcar` diz o que o --forcar faria com ela. */
export const alterada = (k, forcar = "sobrescreve") => `${k} alterada à mão — mantida (--forcar ${forcar})`;

export function mostrar({ texto, mantidos = [] }, forcar) {
  ctx.tela.passo(texto);
  for (const k of mantidos) ctx.tela.marca("✎", alterada(k, forcar));
}

/** Colunas alinhadas; a última sem preenchimento. */
export const colunas = (linhas) => {
  const w = [];
  for (const l of linhas) l.slice(0, -1).forEach((c, i) => { w[i] = Math.max(w[i] || 0, c.length); });
  return linhas.map((l) => l.map((c, i) => (i < l.length - 1 ? c.padEnd(w[i]) : c)).join("  ").trimEnd()).join("\n");
};

/** O instante do comando e o dia dele, em AAAA-MM-DD; os testes os fixam pelo `ctx.agora`. */
export const agora = () => ctx.agora?.() ?? new Date();
export const hoje = () => agora().toISOString().slice(0, 10);
