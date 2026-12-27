// Os passos dos fluxos que foram juntados a outro.
import fs from "node:fs";
import path from "node:path";
import { comFimDeLinha, lerTexto } from "../status.mjs";

/** O fluxo e, nele, o id antigo de cada passo → o passo de hoje. */
const JUNTADOS = {
  "sa-desenvolver.codificar": { "licoes-aprendidas": "mr", "as-built": "mr" },
  "sa-desenvolver.encerrar": { conferir: "concluir", seguir: "worktree" },
  "sa-desenvolver.iniciar": { branch: "atribuicao", pasta: "atribuicao", push: "atribuicao" },
  "sa-elm.publicar": { "trocar-ids": "publicar" },
  "sa-elm.setup": { dados: "aplicar" },
  "sa-especificar.elm": { trava: "baixar" },
  "sa-plano.plano": { validar: "aprovar" },
  "sa-status.painel": { "trava-de-artefato": "mesmo-requisito" },
  "sa-status.pendencias": { "trava-de-artefato": "mesmo-requisito" },
};

const json = (f) => { try { return JSON.parse(lerTexto(f)); } catch { return null; } };
const nomes = (dir) => { try { return fs.readdirSync(dir); } catch { return []; } };
const gravar = (f, texto) => fs.writeFileSync(f, comFimDeLinha(texto, fs.readFileSync(f, "utf8")));
const doProjeto = (q) => `.sabia/fluxo/${q.replace(".", "/")}`;

/** O passo inserido pelo projeto depois de um passo que foi juntado a outro. → [linha] */
function acertarInseridos(raiz) {
  return Object.entries(JUNTADOS).flatMap(([q, ids]) => {
    const rel = `${doProjeto(q)}/${q.split(".")[1]}.md`, f = path.join(raiz, rel); if (!fs.existsSync(f)) return [];
    const texto = lerTexto(f), novo = texto.replace(/^---\n[\s\S]*?\n---/, (fm) => fm.replace(/("depois"\s*:\s*")([^"]+)(")/g, (m, a, id, z) => (Object.hasOwn(ids, id) ? a + ids[id] + z : m)));
    if (novo === texto) return [];
    gravar(f, novo);
    return [`${rel}: o passo inserido fica depois do passo de hoje`];
  });
}

/** O loop aberto nesta máquina, com o passo pelo id antigo. → [linha] */
function acertarLoops(raiz) {
  const dir = path.join(raiz, ".sabia", "local");
  return nomes(dir).filter((n) => /^loop-.*\.json$/.test(n)).flatMap((n) => {
    const f = path.join(dir, n), loop = json(f); let mudou = false;
    for (const fluxo of loop?.fluxos ?? []) for (const t of fluxo.tentativas ?? []) for (const p of t.passos ?? []) {
      const novo = Object.hasOwn(JUNTADOS[fluxo.fluxo] ?? {}, p.passo) ? JUNTADOS[fluxo.fluxo][p.passo] : null;
      if (novo) { p.passo = novo; mudou = true; }
    }
    if (!mudou) return [];
    gravar(f, `${JSON.stringify(loop, null, 2)}\n`);
    return [`.sabia/local/${n}: os passos com o id de hoje`];
  });
}

export const acertarPassos = (raiz) => [...acertarInseridos(raiz), ...acertarLoops(raiz)];

/** A cópia de um passo que foi juntado a outro: o texto dela a pessoa leva, com o agente. → [texto] */
export function copiasDePassoJuntado(raiz) {
  return Object.entries(JUNTADOS).flatMap(([q, ids]) => Object.entries(ids).map(([de, para]) => [`${doProjeto(q)}/passos/${de}.md`, `${q}.${para}`]))
    .filter(([rel]) => fs.existsSync(path.join(raiz, rel)))
    .map(([rel, passo]) => `${rel}: este passo agora faz parte de ${passo}; leve o que a cópia muda para uma cópia dele (npx sabia skills copiar ${passo}) e apague esta`);
}
