// Os comandos que abrem uma página local: o painel, o acompanhamento do roadmap e o relatório para a direção.
import { roadmapDoProjeto } from "../calculo/roadmap.mjs";
import { abrirAcompanhamento, dadosDoAcompanhamento } from "../painel/acompanhamento.mjs";
import { abrirPainel } from "../painel/painel.mjs";
import { gravarRelatorio, relatorioDoProjeto } from "../painel/relatorio.mjs";
import { agora, ctx, raizDe } from "./contexto.mjs";
import { garantirPerfil } from "./equipes.mjs";
import { cfgDe } from "../projeto/equipes.mjs";

// o navegador do sistema abre o arquivo; fora do terminal (script, CI, teste), só o caminho
const ABRIR = { darwin: ["open", []], win32: ["cmd", ["/c", "start", ""]] };
const abrirArquivo = (arquivo) => { if (!process.stdout.isTTY) return; const [cmd, args] = ABRIR[process.platform] ?? ["xdg-open", []]; ctx.exec(cmd, [...args, arquivo], { stdio: "ignore" }); };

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
  relatorio: async (_, o) => {
    if (o.desde != null && (!/^\d{4}-\d{2}-\d{2}$/.test(o.desde) || Number.isNaN(Date.parse(o.desde)))) throw new Error("--desde é uma data: AAAA-MM-DD");
    const comum = { projeto: o.projeto, equipe: o.equipe, agora: agora(), desde: o.desde ?? null, exec: ctx.exec };
    if (o.json) return void ctx.log(JSON.stringify(relatorioDoProjeto(comum).relatorio, null, 2));
    const { arquivo } = await gravarRelatorio(comum);
    ctx.log(`✓ ${arquivo}\n  abra no navegador e imprima, ou salve em PDF`);
    abrirArquivo(arquivo);
  },
};
