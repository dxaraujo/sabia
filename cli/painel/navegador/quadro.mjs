// A página do quadro: liga os controles e desenha.
import { $, seguirServidor } from "./comum.mjs";
import { ligarArrasto } from "./quadro/arrastar.mjs";
import { ligarEquipe, ligarSprint, ligarVista, mostrarQuemEsta } from "./quadro/barra.mjs";
import { desenhar } from "./quadro/desenhar.mjs";
import { grava } from "./quadro/estado.mjs";
import { filtrarPeloEndereco, ligarBusca, ligarReleases, ligarTags, ligarTipos } from "./quadro/filtros.mjs";
import { ligarMenus } from "./quadro/menus.mjs";
import { ligarColunas } from "./quadro/mudar-colunas.mjs";
import { novoItem } from "./quadro/novo-item.mjs";

$("#novo").hidden = !grava;
$("#novo").addEventListener("click", novoItem);
ligarMenus();
ligarColunas();
ligarArrasto();
ligarEquipe();
ligarSprint();
ligarTipos();
ligarTags();
ligarReleases();
filtrarPeloEndereco();
ligarVista();
ligarBusca();
mostrarQuemEsta();
desenhar();
seguirServidor();
