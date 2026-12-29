// planilha.mjs — o projeto numa planilha (.xlsx), para enviar a quem não abre o painel, e a volta dela com as respostas. Os
// números são os do painel, sem fórmula. Volta só o que é de quem decide: resposta, dono e prazo da pergunta, prioridade e
// release do item e a confirmação do "não vai". As peças estão em `planilha/`: o estado do projeto, as abas, a volta e o arquivo.
import fs from "node:fs";
import path from "node:path";
import { dataBr } from "../projeto/datas.mjs";
import { tabela, valorDaCelula } from "../projeto/tabela.mjs";
import { comFimDeLinha } from "../projeto/texto.mjs";
import { abasDoProjeto } from "./planilha/abas.mjs";
import { chave, estadoDo } from "./planilha/estado.mjs";
import { aplicarMudancas, compararPlanilha } from "./planilha/volta.mjs";
import { escreverXlsx, lerXlsx } from "./planilha/xlsx.mjs";

/** Escreve a planilha. → { arquivo, abas: [{ nome, linhas }] } */
export function gerarPlanilha({ projeto = ".", equipe = null, arquivo = null, agora = new Date(), exec }) {
  const estado = estadoDo({ projeto, equipe, agora, exec }), abas = abasDoProjeto(estado, { agora });
  const destino = path.resolve(estado.raiz, arquivo ?? `.sabia/local/planilha-${agora.toISOString().slice(0, 10)}.xlsx`);
  if (!destino.endsWith(".xlsx")) throw new Error("o arquivo termina em .xlsx");
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, escreverXlsx(abas));
  return { arquivo: destino, abas: abas.filter((a) => !a.oculta).map((a) => ({ nome: a.nome, linhas: a.linhas.length })) };
}

/** As fichas que as perguntas respondidas seguravam: a resposta vai a elas à mão. */
function fichasDasRespostas(mudancas, cobertura) {
  const respondidas = mudancas.filter((m) => m.campo === "Resposta" && m.planilha), linhas = respondidas.length ? tabela(cobertura, "Pergunta") : [];
  return [...new Set(respondidas.flatMap((m) => valorDaCelula(linhas.find((l) => chave(l.Pergunta) === chave(m.id))?.Segura).split(/,\s*/)).filter(Boolean))];
}

/** A planilha que voltou contra o projeto de agora. Mudança: a pessoa mexeu e o projeto não. Conflito: os dois mudaram, para
 *  valores diferentes; só entra com `conflito: "planilha"`. Com `gravar`, escreve, sem commit.
 *  → { mudancas, conflitos: [{ onde, campo, antes, projeto, planilha }], erros, avisos, arquivos, gravou } */
export function lerPlanilha({ projeto = ".", equipe = null, arquivo, agora = new Date(), exec, usuario = null, gravar = false, conflito = null }) {
  if (conflito && !["planilha", "projeto"].includes(conflito)) throw new Error("--conflito é planilha ou projeto");
  const estado = estadoDo({ projeto, equipe, agora, exec }), lida = compararPlanilha(lerXlsx(fs.readFileSync(path.resolve(arquivo))), estado, { conflito });
  const { textos, valem, erros, avisos } = aplicarMudancas(lida.mudancas, estado, { usuario, agora, equipe, exec }), fichas = fichasDasRespostas(valem, estado.cobertura);
  if (fichas.length) avisos.push(`leve a resposta à ficha de ${fichas.join(", ")} (sa-refinar.detalhar)`);
  const saida = { mudancas: valem, conflitos: lida.conflitos, erros: [...lida.erros, ...erros], avisos: [...lida.avisos, ...avisos], arquivos: [], gravou: false };
  if (!gravar || !valem.length) return saida;
  for (const [f, t] of Object.entries(textos)) { const c = path.join(estado.raiz, f); fs.writeFileSync(c, comFimDeLinha(t, fs.readFileSync(c, "utf8"))); }
  return { ...saida, arquivos: Object.keys(textos), gravou: true };
}

/** O que o `sabia planilha` diz da volta no terminal. */
export function textoDaVolta(r, { conflito = null } = {}) {
  const v = (x) => (x === "" ? "(vazio)" : dataBr(x)), linha = (m) => `  ${m.onde} · ${m.campo}: ${v(m.projeto)} → ${v(m.planilha)}`, pend = conflito ? [] : r.conflitos;
  return [r.mudancas.length ? `O que muda (${r.mudancas.length})` : "nada para mudar no projeto", ...r.mudancas.map(linha), ...(pend.length ? ["", `Conflito: mudou nos dois lados (${pend.length})`, ...pend.map((m) => `  ${m.onde} · ${m.campo}: era ${v(m.antes)}; no projeto, ${v(m.projeto)}; na planilha, ${v(m.planilha)}`), "  com --conflito planilha, vale a planilha; com --conflito projeto, fica como está"] : []),
    ...(r.erros.length ? ["", ...r.erros.map((e) => `✗ ${e}`)] : []), ...(r.avisos.length ? ["", ...r.avisos.map((e) => `! ${e}`)] : []), "", r.gravou ? `✓ gravado, sem commit: ${r.arquivos.join(", ")}` : r.mudancas.length ? "nada foi gravado: confira e rode de novo com --gravar" : ""].join("\n").trimEnd();
}
