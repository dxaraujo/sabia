// O que um toolkit precisa ter para ser aceito.
import fs from "node:fs";
import path from "node:path";
import { dentro } from "../fontes.mjs";
import { carregar } from "../../instalacao/fonte.mjs";
import { errosDaDescricao } from "../../instalacao/descricao.mjs";
import { validarToolkitFonte } from "../../instalacao/toolkit.mjs";
import { ganchoDe } from "../../instalacao/passos-de-toolkit.mjs";

/** Erros do toolkit.json: campos, nome, caminhos presos à pasta e arquivos que existem (o schema completo é o da setup). */
export function validarToolkit(pasta, nomeEsperado = null, fw = null) {
  const f = path.join(pasta, "toolkit.json");
  if (!fs.existsSync(f)) return ["falta o toolkit.json"];
  let m;
  try { m = JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { return [`toolkit.json inválido: ${e.message}`]; }
  const erros = [];
  for (const c of ["nome", "versao", "descricao", "autor", "tipos-de-projeto", "skills"]) if (!(c in m)) erros.push(`falta o campo ${c}`);
  // quem fez responde pelo toolkit: nome e área aparecem no listar e na setup
  if (m.autor && (typeof m.autor.nome !== "string" || typeof m.autor.area !== "string" || !m.autor.nome.trim() || !m.autor.area.trim()))
    erros.push("autor: precisa de nome e area");
  if ("versao" in m && !/^\d[\w.-]*$/.test(String(m.versao)) || String(m.versao).includes("..")) erros.push(`versao inválida (vira nome de pasta): ${m.versao}`);
  const nomeOk = (n) => typeof n === "string" && /^[a-z0-9][a-z0-9-]*$/.test(n) && !n.startsWith("sa-");
  if (!nomeOk(m.nome)) erros.push(`nome inválido (kebab-case, sem sa-): ${m.nome}`);
  if (nomeEsperado && m.nome !== nomeEsperado) erros.push(`nome ${m.nome} ≠ ${nomeEsperado} do índice`);
  if (m.customiza && (!nomeOk(m.customiza.toolkit) || m.customiza.toolkit === m.nome || typeof m.customiza.versao !== "string"))
    erros.push("customiza: precisa de toolkit (outro nome, kebab-case) e versao da base");
  const existe = (c, de) => {
    try { if (!fs.existsSync(path.join(pasta, dentro(c, de)))) erros.push(`${de}: não existe ${c}`); } catch (e) { erros.push(e.message); }
  };
  // sem o framework (toolkit baixado antes do Sabiá), o gancho é conferido na setup
  const ganchos = fw && fs.existsSync(path.join(fw, "fluxo")) ? carregar(fw) : null;
  for (const s of m.skills || []) {
    existe(s.caminho, "skills");
    try {
      const f = path.join(pasta, dentro(s.caminho, "skills"));
      if (path.basename(f) === "SKILL.md" && fs.existsSync(f)) for (const x of errosDaDescricao(fs.readFileSync(f, "utf8"))) erros.push(`skill ${s.caminho}:${x.linha}: ${x.mensagem}`);
    } catch { /* o caminho fora da pasta já é erro do existe */ }
    // a skill do toolkit não ocupa um nome do Sabiá: a cópia dela trocaria a do Sabiá sem aviso
    const sk = path.basename(path.dirname(String(s.caminho)));
    if (sk.startsWith("sa-") || sk === "sabia") erros.push(`skill ${s.caminho}: nome do Sabiá (sa-* ou sabia); use outro nome de pasta`);
    if (s.passo && !s.passo.passo) erros.push(`passo de ${s.caminho}: use o id do passo (passo.passo)`);
    else if (s.passo && ganchos) {
      const g = ganchoDe(ganchos, s.passo);
      if (!g) erros.push(`passo de ${s.caminho}: ${s.passo.passo} não existe no Sabiá instalado`);
      else if (!g.x.desvio) erros.push(`passo de ${s.caminho}: ${s.passo.passo} não aceita desvio de toolkit${g.x.tipos ? ` (o tipo ${g.x.tipos.join(", ")} vai por \`tipos\`)` : ""}`);
    }
  }
  if (ganchos && (m.tipos || m.criterios_revisao || m.requer)) {
    try { erros.push(...validarToolkitFonte(fw, pasta)); } catch (e) { erros.push(e.message); }
  }
  for (const s of m.steering || []) existe(s.caminho, "steering");
  return erros;
}
