// O Sabiá que ficou instalado na pasta do usuário: o power do Kiro, as skills em ~/.config/opencode/skills e os MCPs do opencode. O
// inventário (~/.sabia/inventario.json) diz o que foi posto lá, em `alvos` e `framework`.
import fs from "node:fs";
import path from "node:path";
import { apagar, curto, gravarInventario, home, lerInventario, sabia } from "../instalacao/copias.mjs";

/** As ferramentas com o Sabiá na pasta do usuário. → ["kiro" | "opencode"] */
export const naPastaDoUsuario = () => Object.keys(lerInventario().alvos ?? {});

/** O power sem o kiro-cli: a pasta dele e o nome no installed.json. */
function tirarPowerDaPasta(nome) {
  const powers = path.join(home(), ".kiro", "powers"), lista = path.join(powers, "installed.json");
  fs.rmSync(path.join(powers, "installed", nome), { recursive: true, force: true });
  if (!fs.existsSync(lista)) return;
  const j = JSON.parse(fs.readFileSync(lista, "utf8"));
  fs.writeFileSync(lista, `${JSON.stringify({ ...j, installedPowers: (j.installedPowers ?? []).filter((x) => x?.name !== nome) }, null, 2)}\n`);
}

/** Tira o power. → aviso, se não deu */
function tirarDoKiro({ power }, exec) {
  const r = exec("kiro-cli", ["powers", "uninstall", power]);
  if (r.error) { tirarPowerDaPasta(power); return null; }
  return r.status === 0 ? null : `kiro: kiro-cli powers uninstall falhou: ${(r.stderr ?? "").trim()}`;
}

/** Tira os MCPs do opencode; o arquivo com comentários não é reescrito. → aviso, se não deu */
function tirarMcps(nomes) {
  const f = ["opencode.jsonc", "opencode.json"].map((x) => path.join(home(), ".config", "opencode", x)).find((x) => fs.existsSync(x));
  if (!nomes.length || !f) return null;
  let j;
  try { j = JSON.parse(fs.readFileSync(f, "utf8")); } catch { return `opencode: tire de ${curto(f)} o que o Sabiá pôs em mcp: ${nomes.join(", ")} (o arquivo tem comentários, e o Sabiá não o reescreve)`; }
  for (const lugar of [j.mcp?.servers, j.mcp]) if (lugar) for (const n of nomes) delete lugar[n];
  fs.writeFileSync(f, `${JSON.stringify(j, null, 2)}\n`);
  return null;
}

/** Tira as skills do opencode; a que a pessoa mudou fica. → aviso, se ficou alguma */
function tirarSkills(reg) {
  const copias = Object.fromEntries(Object.entries(reg.copias ?? {}).map(([k, v]) => [k.replace(/^~\//, ""), v])), mantidas = apagar(copias, { raiz: home() });
  reg.copias = Object.fromEntries(Object.entries(copias).map(([k, v]) => [`~/${k}`, v]));
  return mantidas.length ? `skill mudada à mão, fica: ${mantidas.map((k) => `~/${k}`).join(", ")}. Apague-a se não precisar` : null;
}

/** Tira o que o inventário registra na pasta do usuário. O que não deu para tirar continua registrado. → { linhas, avisos } */
export function tirarDaPastaDoUsuario(exec) {
  const inv = lerInventario(), linhas = [], avisos = [];
  for (const [alvo, reg] of Object.entries(inv.alvos ?? {})) {
    const ruins = (alvo === "kiro" ? [tirarDoKiro(reg, exec)] : [tirarSkills(reg), tirarMcps(reg.mcp ?? [])]).filter(Boolean);
    avisos.push(...ruins);
    if (ruins.length) continue;
    delete inv.alvos[alvo];
    linhas.push(`${alvo}: o Sabiá da pasta do usuário`);
  }
  if (!Object.keys(inv.alvos ?? {}).length) {
    for (const d of ["framework", "compilado"]) fs.rmSync(sabia(d), { recursive: true, force: true });
    delete inv.alvos; delete inv.framework;
  }
  gravarInventario(inv);
  return { linhas, avisos };
}
