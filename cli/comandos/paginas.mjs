// Os comandos que abrem uma página local: o painel e o acompanhamento do roadmap.
import { roadmapDoProjeto } from "../calculo/roadmap.mjs";
import { abrirAcompanhamento, dadosDoAcompanhamento } from "../painel/acompanhamento.mjs";
import { abrirPainel } from "../painel/painel.mjs";
import { ctx, raizDe } from "./contexto.mjs";
import { garantirPerfil } from "./equipes.mjs";
import { cfgDe } from "../projeto/equipes.mjs";

/** A página local fica de pé até o Ctrl+C (ou o SIGTERM). */
async function ateFechar(q) {
  const parar = () => q.fechar();
  process.once("SIGINT", parar);
  process.once("SIGTERM", parar);
  await q.fechou;
  process.removeListener("SIGINT", parar);
  process.removeListener("SIGTERM", parar);
}

export const COMANDOS_PAGINAS = {
  roadmap: async (_, o) => {
    if (o.json) return void ctx.log(JSON.stringify(o.todas ? dadosDoAcompanhamento({ projeto: o.projeto, exec: ctx.exec }) : roadmapDoProjeto({ projeto: o.projeto, equipe: o.equipe }), null, 2));
    return ateFechar(await abrirAcompanhamento({ projeto: o.projeto, exec: ctx.exec, log: ctx.log, porta: o.porta, rede: o.rede }));
  },
  painel: async (_, o) => {
    const raiz = raizDe(o);
    if (cfgDe(raiz)) await garantirPerfil(raiz);
    const q = await abrirPainel({ projeto: o.projeto, exec: ctx.exec, log: ctx.log, porta: o.porta, rede: o.rede, equipe: o.equipe });
    q.item.aquecer();  // o node-pty do terminal do item é detectado já na subida, sem segurar o painel
    return ateFechar(q);
  },
};
