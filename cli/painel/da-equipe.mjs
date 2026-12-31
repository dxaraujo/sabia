// O painel de uma equipe: os dados do quadro, a gravação e as rotas da review e da retrospectiva dela.
import path from "node:path";
import { transicoesDe } from "../acoes/catalogo.mjs";
import { executar } from "../acoes/executar.mjs";
import { documentosDoProjeto } from "../conferencia/documentos.mjs";
import { planDe } from "../projeto/equipes.mjs";
import { modoDe } from "../projeto/modo.mjs";
import { podeGravar, usuarioDaMaquina } from "../projeto/quem.mjs";
import { statusDoProjeto } from "../situacao/status.mjs";
import { ligarCerimonia } from "./cerimonia.mjs";
import { paginaDoRelatorio, relatorioDoProjeto } from "./relatorio.mjs";
import { telasDe } from "./navegador/abas.mjs";

const irPara = (res, location) => { res.writeHead(302, { location }); res.end(); return true; };

/** As ações sem agente de cada item: id → [{ tipo, rotulo, ok, motivo }], sondadas com a regra de quem grava. */
function acoesDosItens(projeto, itens, { usuario, agora, equipe, exec }) {
  const mesclados = Object.fromEntries(itens.filter((c) => c.mesclado).map((c) => [c.id, c.mesclado])), memo = {};
  return Object.fromEntries(itens.map((c) => [c.id, transicoesDe(projeto, c, { usuario, agora, mesclados, memo, equipe, exec })]).filter(([, t]) => t.length));
}

/** As rotas da review e da retrospectiva, em `base`: atendem o pedido e devolvem true, ou false no que não é delas. No modo
 *  kanban, sem as duas, o endereço delas leva ao quadro. */
const rotasDasCerimonias = (cerimonias, base, kanban) => (req, res, quem) => {
  const url = new URL(req.url, "http://sabia"), c = cerimonias.find((x) => url.pathname === `/${x.caminho}` || url.pathname.startsWith(`/${x.caminho}/`));
  if (!c) return kanban && /^\/(review|retrospectiva)(\/|$)/.test(url.pathname) ? irPara(res, `${base}/`) : false;
  // sem a barra no fim, os caminhos relativos da página (acao, vivo) iriam para a raiz
  if (url.pathname === `/${c.caminho}`) return irPara(res, `${base}/${c.caminho}/${url.search}`);
  url.pathname = url.pathname.slice(c.caminho.length + 1);
  c.tratar(req, res, url, quem);
  return true;
};

/** Monta o painel da `equipe` em `base` (o prefixo dela; vazio com uma só). `seletor` são as equipes do topo da página, vazio
 *  com uma só. → { gerar, usuario, kanban, cerimonias, rotas, acao, relatorio (a página do relatório para a direção, `desde`) }. */
export function painelDaEquipe({ projeto, exec, agora, equipe, base, seletor }) {
  // quem está no painel: o usuario do perfil desta máquina, se é da equipe; sem ele, o quadro só mostra
  const usuario = usuarioDaMaquina(projeto, equipe), kanban = modoDe(path.resolve(projeto), planDe(projeto, { equipe })) === "kanban";
  const gerar = () => {
    const st = statusDoProjeto({ projeto, exec, agora, usuario, equipe });
    if (seletor.length) st.painel = { base, equipes: seletor };
    st.quadro.gravacao = { usuario, ...podeGravar(projeto, exec, usuario, equipe) };
    if (st.quadro.gravacao.ok) st.quadro.transicoes = acoesDosItens(projeto, st.quadro.itens, { usuario, agora, equipe, exec });
    // as telas de documentação (equipe, acordos, entregas, regras): lidas a cada carga, como o quadro
    st.documentos = documentosDoProjeto(projeto, st.quadro.itens, { agora, equipe, exec });
    return st;
  };
  const cerimonias = kanban ? [] : ["review", "retrospective"].map((modo) => ligarCerimonia({ projeto, modo, exec, agora, usuario, equipe, base, telas: () => telasDe(gerar().documentos) }));
  return { gerar, usuario, kanban, cerimonias, rotas: rotasDasCerimonias(cerimonias, base, kanban), acao: (a) => executar(projeto, a, { exec, usuario, agora, equipe }),
    relatorio: (desde) => paginaDoRelatorio(relatorioDoProjeto({ projeto, equipe, agora, desde, exec })) };
}
