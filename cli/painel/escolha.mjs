// A página inicial do painel com várias equipes, sem o --equipe: de qual delas é o quadro.
import { esc } from "./html.mjs";

/** Sem o --equipe, o painel não escolhe: a página inicial pergunta de qual equipe é o quadro, com a ativa do perfil já
 *  marcada. O formulário vai a `/?equipe=<sigla>`, que leva ao endereço dela (sem JavaScript). */
export const paginaEscolha = (equipes, projeto, sugerida) => `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Equipes · ${esc(projeto)}</title>
<style>:root{color-scheme:light dark}body{max-width:560px;margin:15vh auto 0;padding:0 20px;font:400 16px/24px system-ui,sans-serif}h1{font-size:24px}
form{display:flex;flex-wrap:wrap;align-items:end;gap:8px 12px}label{display:grid;gap:4px;font-weight:500}select,button{height:36px;padding:0 10px;font:inherit;border-radius:6px}select{min-width:260px}button{cursor:pointer}</style></head>
<body><h1>De qual equipe?</h1><p>O projeto ${esc(projeto)} tem várias equipes: o quadro, as abas e os documentos são de uma por vez. Para abrir direto numa, use <code>sabia painel --equipe &lt;sigla&gt;</code>.</p>
<form method="get" action="/"><label>Equipe <select name="equipe" autofocus>${equipes.map((e) => `<option value="${esc(e.sigla)}"${e.sigla === sugerida ? " selected" : ""}>${esc(e.nome)} (${esc(e.sigla)})</option>`).join("")}</select></label><button type="submit">Abrir</button></form></body></html>`;
