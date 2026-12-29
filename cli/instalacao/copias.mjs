// A pasta do Sabiá na máquina (~/.sabia, com o inventário dos toolkits baixados) e as cópias que ele põe no projeto: cada uma registrada com
// o hash, para nunca sobrescrever nem apagar o que a pessoa mudou.
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const home = () => os.homedir();
export const sabia = (...p) => path.join(home(), ".sabia", ...p);
/** Caminho no inventário: relativo ao home, com `~/`, para ser o mesmo em qualquer máquina. */
export const curto = (p) => (p.startsWith(home() + path.sep) ? "~/" + path.relative(home(), p).split(path.sep).join("/") : p.split(path.sep).join("/"));

export function lerInventario() {
  const f = sabia("inventario.json");
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : { versao: 1, toolkits: {} };
}

export function gravarInventario(inv) {
  fs.mkdirSync(sabia(), { recursive: true });
  fs.writeFileSync(sabia("inventario.json"), JSON.stringify(inv, null, 2) + "\n");
}

function arquivos(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? arquivos(p, base) : [path.relative(base, p).split(path.sep).join("/")];
  });
}

export function hashes(dir) {
  return Object.fromEntries(arquivos(dir).sort().map((f) => [f, createHash("sha256").update(fs.readFileSync(path.join(dir, f))).digest("hex")]));
}

/** Um hash só para a pasta inteira (o registro do projeto, que vai para o git, guarda um por skill). */
export const resumoDe = (mapa) => createHash("sha256").update(JSON.stringify(Object.entries(mapa).sort())).digest("hex");

/** O que mudou na cópia desde que foi registrada: arquivos alterados, novos e apagados à mão. Registrada com um hash só
 * (o do projeto), diz só se mudou: ["*"]. */
export function alteradosAMao(dir, registrado) {
  if (!fs.existsSync(dir)) return [];
  const atual = hashes(dir);
  if (typeof registrado === "string") return resumoDe(atual) === registrado ? [] : ["*"];
  return [...new Set([...Object.keys(atual), ...Object.keys(registrado)])].filter((f) => atual[f] !== registrado[f]);
}

/** A chave de uma cópia: o caminho relativo à `raiz`, com `/`. */
export const chaveDe = (destino, raiz) => path.relative(raiz, destino).split(path.sep).join("/");
export const destinoDe = (chave, raiz) => path.join(raiz, ...chave.split("/"));

/**
 * Copia `origem` para `destino` e registra em `copias` (a chave do destino → hashes). Destino que existe e não está no
 * inventário é de outra pessoa ou ferramenta: recusa, salvo `forcar`. Cópia alterada à mão: mantida, salvo `forcar`.
 * Devolve "copiado" ou "mantido".
 */
export function copiar(origem, destino, copias, { raiz, forcar = false }) {
  const chave = chaveDe(destino, raiz);
  if (fs.existsSync(destino)) {
    if (!copias[chave] && !forcar) throw new Error(`${chave} já existe e não foi instalado pelo Sabiá (use --forcar para sobrescrever)`);
    if (!forcar && alteradosAMao(destino, copias[chave]).length) return "mantido";
    fs.rmSync(destino, { recursive: true, force: true });
  }
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.cpSync(origem, destino, { recursive: true });
  copias[chave] = hashes(destino);
  return "copiado";
}

/** Apaga as cópias registradas; a alterada à mão fica, salvo `forcar`. Devolve as mantidas. */
export function apagar(copias, { raiz, forcar = false }) {
  const mantidos = [];
  for (const [chave, registrado] of Object.entries(copias)) {
    const destino = destinoDe(chave, raiz);
    if (!forcar && alteradosAMao(destino, registrado).length) { mantidos.push(chave); continue; }
    fs.rmSync(destino, { recursive: true, force: true });
    delete copias[chave];
  }
  return mantidos;
}

/** As cópias que o apagar() manteria (alteradas à mão), sem apagar nada: para a prévia do remover e do desinstalar. */
export const ficariam = (copias, opcoes, raiz) => (opcoes.forcar ? [] : Object.keys(copias).filter((k) => alteradosAMao(destinoDe(k, raiz), copias[k]).length));
