// `sabia desinstalar`.
import fs from "node:fs";
import path from "node:path";
import { apagar, ficariam } from "../instalacao/copias.mjs";
import { gravarInstalacao, INSTALACAO, lerInstalacao } from "../projeto/framework.mjs";
import { alterada, confirmar, ctx, mostrar, qt } from "./contexto.mjs";
import { escolherAlvos } from "./ferramentas.mjs";
import { planoMcp } from "./mcps.mjs";
import { alvosNoAgentesJson, porSkill, raizDoProjeto } from "./plano.mjs";
import { SKILLS_DO_PROJETO } from "../instalacao/pastas.mjs";

export async function desinstalar(opcoes = {}) {
  ctx.tela.abrir("sabia desinstalar");
  const raiz = raizDoProjeto(opcoes), inst = lerInstalacao(raiz);
  if (!inst) {
    return ctx.tela.fechar(`nada a desinstalar: o Sabiá não está neste projeto`);
  }
  const tirar = opcoes.alvo ? await escolherAlvos(opcoes, "sabia desinstalar") : inst.alvos;
  const fora = tirar.filter((a) => !inst.alvos.includes(a));
  if (fora.length) throw new Error(`o Sabiá não está para ${fora.join(", ")} neste projeto (está para ${inst.alvos.join(", ") || "nenhuma ferramenta"})`);
  const ficam = inst.alvos.filter((a) => !tirar.includes(a));
  const mcps = tirar.map((a) => planoMcp(raiz, a, {}, { criados: inst.mcp?.[a] ?? [], tirarTudo: true }));
  const sai = mcps.flatMap((m) => (m.aviso ? [`⚠ ${m.aviso}`] : m.linhas.map((l) => `${m.alvo}: ${l.replace(/^✗ /, "")}`))).map((l) => (l.startsWith("⚠") ? l : `✗ ${l}`));
  const todos = !ficam.length, fica = todos ? ficariam(inst.skills ?? {}, opcoes, raiz) : [];
  if (todos) {
    sai.unshift(`✗ ${qt(Object.keys(inst.skills ?? {}).length - fica.length, "skill")} em ${SKILLS_DO_PROJETO}/`, ...fica.map((k) => `✎ ${alterada(k, "apaga")}`));
    if (!fica.length) sai.push(`✗ ${INSTALACAO}`);
  }
  ctx.tela.nota(sai.join("\n"), "Sai");
  await confirmar(opcoes, `Desinstalar o Sabiá ${todos ? "deste projeto" : `para ${tirar.join(", ")}`}?`, false, `sabia desinstalar${opcoes.alvo ? ` -a ${tirar.join(",")}` : ""}`);
  for (const m of mcps) {
    if (m.texto !== null) fs.writeFileSync(m.arq, m.texto);
    if (m.aviso) ctx.tela.aviso(m.aviso);
  }
  const mcp = Object.fromEntries(Object.entries(inst.mcp ?? {}).filter(([a]) => !tirar.includes(a)));
  if (!todos) {
    gravarInstalacao(raiz, { ...inst, alvos: ficam, mcp });
    alvosNoAgentesJson(raiz, ficam);
    return ctx.tela.fechar(`Pronto: o Sabiá fica para ${ficam.join(", ")}.\n   → npx sabia atualizar regenera os agentes (os de ${tirar.join(", ")} ficam até lá)`);
  }
  const copias = { ...(inst.skills ?? {}) }, mantidos = apagar(copias, { forcar: opcoes.forcar, raiz });
  // com cópia alterada à mão, o registro fica para o --forcar achá-la
  if (mantidos.length) gravarInstalacao(raiz, { ...inst, alvos: [], mcp: {}, skills: porSkill(copias) });
  else fs.rmSync(path.join(raiz, INSTALACAO), { force: true });
  mostrar({ texto: `Sabiá ${mantidos.length ? "desinstalado deste projeto, menos as cópias alteradas à mão" : "desinstalado deste projeto"}`, mantidos }, "apaga");
  ctx.tela.fechar(mantidos.length ? "Pronto.\n   → para tirar as cópias alteradas: sabia desinstalar --forcar"
    : "Pronto.\n   → os agentes (.kiro/agents, .opencode/agents) e a configuração em .sabia/ ficam: apague-os se o projeto não for mais usar o Sabiá\n   → para voltar: npx sabia instalar");
}
