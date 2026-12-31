// O relatório para a direção no navegador: só o burn-up, o mesmo da tela Andamento, na largura da página impressa.
import { $, D } from "./comum.mjs";
import { burnup } from "./telas/burnup.mjs";

const lugar = $("#grafico");
if (lugar && D.burnup) lugar.innerHTML = burnup(D.burnup, { larg: 900 });
