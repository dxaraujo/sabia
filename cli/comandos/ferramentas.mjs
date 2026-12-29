// As ferramentas de IA que o Sabiá atende (o Kiro e o opencode): quais há nesta máquina e quais a pessoa quer.
import fs from "node:fs";
import path from "node:path";
import { home } from "../instalacao/copias.mjs";
import { ctx } from "./contexto.mjs";

export const ALVOS = ["kiro", "opencode"];

/** No Windows o comando instalado pelo npm é um `.cmd`, que só roda pelo shell; o nome vem sempre do código. */
function temComando(cmd) {
  const r = ctx.exec(cmd, ["--version"], process.platform === "win32" && !path.isAbsolute(cmd) ? { shell: true } : {});
  return !r.error && r.status === 0;
}

// o opencode desktop (macOS) traz o CLI dentro do app, fora do PATH
export const OPENCODE_APP = "/Applications/OpenCode.app/Contents/Resources/opencode-cli";

/** O comando do opencode: o do PATH ou o que vem no app desktop; null sem nenhum. */
export function comandoOpencode() {
  if (temComando("opencode")) return "opencode";
  return fs.existsSync(OPENCODE_APP) && temComando(OPENCODE_APP) ? OPENCODE_APP : null;
}

/** As ferramentas do projeto (.kiro/, .opencode/, opencode.json) ou da máquina (o kiro-cli ou a ~/.kiro da IDE; o opencode). */
export function detectarAlvos(raiz = process.cwd()) {
  const tem = (...ps) => ps.some((p) => fs.existsSync(path.join(raiz, p)));
  return ALVOS.filter((a) => (a === "kiro" ? tem(".kiro") || temComando("kiro-cli") || fs.existsSync(path.join(home(), ".kiro"))
    : tem(".opencode", "opencode.json", "opencode.jsonc") || comandoOpencode()));
}

const DICA_ALVO = { kiro: ".kiro/agents e os MCPs em .kiro/settings/mcp.json", opencode: ".opencode/agents e os MCPs no opencode.json" };

/** --alvo; com -y, as detectadas; senão, no terminal, a multisseleção de todas, com as do projeto marcadas. */
export async function escolherAlvos(opcoes, uso = "sabia instalar", atuais = [], raiz = process.cwd()) {
  if (opcoes.alvo) {
    const alvos = opcoes.alvo.split(",").filter(Boolean);
    const fora = alvos.filter((a) => !ALVOS.includes(a));
    if (fora.length || !alvos.length) throw new Error(`ferramenta desconhecida: ${fora.join(", ")} (use ${ALVOS.join(", ")})`);
    return [...new Set(alvos)];
  }
  const achadas = detectarAlvos(raiz);
  if (opcoes.sim) {
    const alvos = atuais.length ? atuais : achadas;
    if (!alvos.length) throw new Error(`nenhuma ferramenta achada (Kiro, opencode) — use: ${opcoes.linha ?? uso} -a opencode -y`);
    ctx.tela.passo(`Instalando para: ${alvos.join(", ")}`);
    return alvos;
  }
  if (!ctx.interativo) throw new Error(`preciso escolher as ferramentas e não há terminal — use: ${opcoes.linha ?? uso} -a opencode -y`);
  return ctx.escolher({ mensagem: "Para quais ferramentas?", multi: true, minimo: 1,
    opcoes: ALVOS.map((a) => ({ valor: a, rotulo: a, dica: `${DICA_ALVO[a]}${achadas.includes(a) ? "" : " · não achado"}${atuais.includes(a) ? " · já instalado (fica; para tirar: sabia desinstalar -a " + a + ")" : ""}`, marcado: atuais.includes(a) })) });
}
