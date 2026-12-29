// O que as partes do quadro dividem: os dados, o que a pessoa escolheu ver e o que ela pode gravar.
// O que muda depois da carga: `ver` (a barra e os menus), `local` (o que fica no navegador; quem muda chama `gravar`) e os três
// conjuntos do filtro, `desligados`, `filtroTags` e `filtroRel` (o `filtros.mjs`). Quem muda redesenha com o `desenhar`.
import { D } from "../comum.mjs";

export const Q = D.quadro;
export const sprints = Q.sprints;
export const BASE = D.painel?.base ?? "";  // com várias equipes, o prefixo dos endereços desta
export const nome = (u) => Q.pessoas[u] ?? u;
export const porId = (id) => Q.itens.find((c) => c.id === id);

// o que fica só neste navegador: o rascunho das colunas, os grupos recolhidos e a vista
const CHAVE = `sabia-kanban:${D.projeto}`;
export let local = {};
try { local = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch {}
export const gravar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(local)); } catch {} };

/** O que está à vista: a sprint escolhida (0 é a aberta), a vista, o texto da busca e o "só com aviso". */
export const ver = { sprint: 0, vista: ["lista", "epicos"].includes(local.vista) ? local.vista : "quadro", texto: "", soAvisos: false };
// as tags: o checkbox só mostra ou esconde os chips (guardado no navegador); o filtro e a busca valem sempre
export const comTags = () => local.tags !== false, filtroTags = new Set(), filtroRel = new Set();
export const desligados = new Set();
// no modo kanban não há sprint: um ciclo só, o kanban.md, e cada card na raia da situação
export const ehKanban = Q.modo === "kanban";

export const gravacao = Q.gravacao;
export const grava = Boolean(gravacao?.ok);
export const produto = Boolean(gravacao?.usuario?.produto);
