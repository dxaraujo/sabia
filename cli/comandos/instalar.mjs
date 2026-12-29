// `sabia instalar`.
import { lerInstalacao, versaoMenor } from "../projeto/framework.mjs";
import { tirarSabiaAntigo } from "./atualizar.mjs";
import { colunas, confirmar, ctx, mostrar, qt } from "./contexto.mjs";
import { escolherAlvos } from "./ferramentas.mjs";
import { BANNER } from "./passaro.mjs";
import { aplicar, obterFramework, planejar, raizDoProjeto, resumoDoPlano } from "./plano.mjs";
import { VERSAO } from "./versao.mjs";
import { SKILLS_DO_PROJETO } from "../instalacao/pastas.mjs";

const COMMIT = "   → faça o commit de .agents/skills/, .sabia/instalacao.json e dos MCPs";

/** A versão mais recente do Sabiá no npm; sem resposta (sem rede, sem npm), nula. */
function ultimaVersao() {
  const r = ctx.exec("npm", ["view", "sabia", "version"], { timeout: 15000 });
  const v = r.status === 0 ? r.stdout?.trim() : "";
  return /^\d+\.\d+\.\d+/.test(v ?? "") ? v : null;
}

export async function instalar(opcoes = {}) {
  if (process.stdout.isTTY) ctx.log(BANNER + "\n");
  ctx.tela.abrir("sabia instalar");
  // os toolkits têm comando próprio: o instalar só cuida do Sabiá no projeto
  if (opcoes.toolkits) throw new Error("o instalar não instala toolkits — use: sabia toolkits instalar <nome> (ou o menu: sabia toolkits)");
  const raiz = raizDoProjeto(opcoes), inst = lerInstalacao(raiz);
  // o instalar é só a instalação do zero: no projeto que já tem o Sabiá, o caminho completo é o do atualizar
  if (inst) {
    const ultima = ultimaVersao();
    const linhas = [["instalada", `${inst.versao} (${(inst.alvos ?? []).join(", ")})`], ["mais recente", ultima ?? `${VERSAO} (este sabia; o npm não respondeu)`]];
    ctx.tela.nota(colunas(linhas), "O Sabiá já está neste projeto");
    const v = ultima ?? VERSAO, nova = versaoMenor(inst.versao, v);
    return ctx.tela.fechar(`Nada instalado.\n   → ${nova ? `para levar à ${v}` : "para refazer as skills, os MCPs, os agentes e o sabia.md"}: npx sabia${nova ? "@latest" : ""} atualizar` +
      "\n   → para acrescentar uma ferramenta: npx sabia atualizar -a <kiro|opencode>");
  }
  // todas as perguntas e o resumo antes de gravar: cancelar não deixa nada pela metade
  const alvos = await escolherAlvos(opcoes, "sabia instalar", [], raiz);
  const novo = obterFramework(opcoes);
  const p = planejar(raiz, inst, novo, alvos, opcoes);
  ctx.tela.nota(colunas(resumoDoPlano(p, inst, novo, alvos, opcoes)), "Resumo");
  await confirmar(opcoes, "Instalar?", true, `sabia instalar -a ${alvos.join(",")}`);
  const mantidos = aplicar(raiz, inst, novo, p, alvos, opcoes);
  for (const m of p.mcps) for (const x of [m.aviso, m.dica]) if (x) ctx.tela.aviso(x);
  mostrar({ texto: `Sabiá ${novo.versao} no projeto: ${qt(p.nomes.length - p.mantidas.length, "skill")} em ${SKILLS_DO_PROJETO}/, para ${alvos.join(" e ")}`, mantidos });
  await tirarSabiaAntigo(opcoes);
  ctx.tela.fechar(`Pronto.${opcoes.semMcp ? " (MCPs não mexidos: --sem-mcp)" : ""}\n${COMMIT}\n` +
    '   → no Kiro ou no opencode, na raiz do projeto, peça "configurar o Sabiá"\n' +
    "   → toolkits da stack do projeto: sabia toolkits");
}
