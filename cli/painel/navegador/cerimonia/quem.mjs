// Quem está na página: a pessoa entra só com o nome, guardado neste navegador.
import { desenhar } from "./desenhar.mjs";
import { AP, CHAVE, LEITURA, RETRO, aviso, conectar, sala } from "./sala.mjs";
import { chave, iniciais } from "./textos.mjs";
import { $, D } from "../comum.mjs";
import { esc } from "../texto.mjs";

// quem está na página: só o nome, guardado neste navegador; na review, quem não apresenta só acompanha, sem nome
export function desenharQuem() {
  if (LEITURA || (!RETRO && !AP)) return void ($("#quem").hidden = true);
  $("#quem").innerHTML = sala.nome
    ? `<i class="av">${esc(iniciais(sala.nome))}</i><span>${esc(sala.nome)}${AP ? " · apresenta" : ""}</span><button type="button" class="btn" id="sair">Trocar</button>`
    : '<input id="nome" maxlength="40" list="equipe" placeholder="Seu nome" aria-label="Seu nome" autocomplete="off"><button type="submit" class="btn pri">Entrar</button>';
}
export function ligarQuem() {
  $("#quem").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = $("#nome").value.trim().replace(/\s+/g, " ").slice(0, 40);
    if (!chave(v)) return aviso("Digite o seu nome", true);
    sala.nome = v; try { localStorage.setItem(CHAVE, sala.nome); } catch {}
    aviso(""); desenharQuem(); desenhar(); conectar();
  });
  $("#quem").addEventListener("click", (e) => {
    if (!e.target.closest("#sair")) return;
    sala.nome = null; try { localStorage.removeItem(CHAVE); } catch {}
    desenharQuem(); desenhar(); conectar();
  });
  $("#equipe").innerHTML = Object.values(D.pessoas).map((n) => `<option value="${esc(n)}">`).join("");
}
