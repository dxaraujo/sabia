// A página do item: liga cada parte dela.
import { seguirServidor } from "./comum.mjs";
import { ligarAbas, ligarLeitor } from "./item/documentos.mjs";
import { ligarFormularios } from "./item/formularios.mjs";
import { ligarPasso } from "./item/passo.mjs";
import { ligarTerminal } from "./item/terminal.mjs";

ligarAbas();
ligarLeitor();
ligarFormularios();
ligarPasso();
ligarTerminal();
seguirServidor();
