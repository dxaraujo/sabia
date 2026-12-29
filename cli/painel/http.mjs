// O que os servidores do painel dividem: a resposta, a conferência de quem pede, o corpo do pedido, a porta e os links.
import fs from "node:fs";
import http from "node:http";
import os from "node:os";

// As portas são fixas para o navegador guardar o tema e o rascunho (o localStorage é por origem). A da rede (--rede) é
// outra, a 4780: é a que a regra de firewall e o encaminhamento do WSL2 liberam, e o painel só local não a ocupa.
const PORTA = 4790, PORTA_REDE = 4780;

const LOCAIS = ["127.0.0.1", "::1", "::ffff:127.0.0.1"];

/** O pedido saiu desta máquina. */
export const daPropriaMaquina = (req) => LOCAIS.includes(req.socket.remoteAddress);

/** O Host do pedido é o deste servidor: outro nome que aponta para esta máquina (DNS rebinding) não passa. */
export const doProprioHost = (req, porta) => [`127.0.0.1:${porta}`, `localhost:${porta}`, `[::1]:${porta}`].includes(req.headers.host);

/** O pedido saiu da página deste servidor: traz o token que só ela conhece e, se diz a origem, é a dele. */
export function daPropriaPagina(req, token) {
  const origem = req.headers.origin;
  return req.headers["x-sabia-token"] === token && (!origem || origem === `http://${req.headers.host}`);
}

/** Lê o corpo do pedido, até 64 KB (além disso, a conexão cai), e chama `pronto` com o texto. */
export function lerCorpo(req, pronto) {
  let corpo = "";
  req.on("data", (d) => { corpo += d; if (corpo.length > 65536) req.destroy(); });
  req.on("end", () => pronto(corpo));
}

/** As respostas de um pedido: `fim(código, corpo, tipo, cabeçalhos)`, `html(corpo)` e `json(código, objeto)`. Nada fica no cache. */
export function respostas(res) {
  const fim = (codigo, corpo, tipo = "text/plain; charset=utf-8", cabecalhos = {}) => {
    res.writeHead(codigo, { "content-type": tipo, "cache-control": "no-store", ...cabecalhos });
    res.end(corpo);
  };
  return { fim, html: (corpo) => fim(200, corpo, "text/html; charset=utf-8"), json: (codigo, o, recuo) => fim(codigo, JSON.stringify(o, null, recuo), "application/json; charset=utf-8") };
}

/** O servidor que atende com `tratar(req, res)`. O pedido que ela não entende (`GET //`) recebe 400, e o painel segue de pé. */
export const servidorHttp = (tratar) => http.createServer((req, res) => {
  try { tratar(req, res); } catch { if (!res.headersSent) respostas(res).fim(400, "pedido inválido"); else res.destroy(); }
});

/** Sobe o `server` em `host`. Sem `porta`, a PORTA (na rede, a PORTA_REDE) e, com ela ocupada, uma livre; `livre` pede
 *  logo uma qualquer (os testes). → { url, porta, host, fechar, fechou }; `fechou` resolve quando o servidor fecha de
 *  fato, conexões incluídas. */
export function escutar(server, { porta, host, livre = false }) {
  return new Promise((resolve, reject) => {
    let fecharFechou;
    const fechou = new Promise((r) => { fecharFechou = r; });
    server.on("error", (e) => (e.code === "EADDRINUSE" && !porta ? server.listen(0, host) : reject(e)));
    server.on("listening", () => {
      const { port } = server.address();
      server.on("close", fecharFechou);
      resolve({
        url: `http://${host === "0.0.0.0" ? "127.0.0.1" : host}:${port}/`, porta: port, host, fechou,
        fechar: () => { if (server.listening) { server.close(); server.closeAllConnections?.(); } else fecharFechou(); },
      });
    });
    server.listen(livre ? 0 : porta || (host === "0.0.0.0" ? PORTA_REDE : PORTA), host);
  });
}

/** O endereço clicável no terminal que entende OSC 8; fora dele, o texto. */
export const linkNoTerminal = (url) => (process.stdout.isTTY ? `\x1b]8;;${url}\x1b\\${url}\x1b]8;;\x1b\\` : url);

/** Os links para o time, no modo --rede: um por endereço IPv4 da máquina. No WSL em modo NAT os endereços do Linux só
 *  valem dentro da máquina: o link é o do Windows (o endereço da rota padrão dele, pelo PowerShell) e `dica` traz os
 *  comandos que encaminham a porta para o WSL. Sem conseguir perguntar ao Windows, ficam os endereços do Linux. */
export function linksDaRede(porta, exec) {
  const daqui = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === "IPv4" && !i.internal).map((i) => i.address);
  const url = (ip) => `http://${ip}:${porta}/`;
  let wsl = false;
  try { wsl = /microsoft/i.test(fs.readFileSync("/proc/sys/kernel/osrelease", "utf8")); } catch { /* fora do Linux */ }
  if (!wsl || !exec) return { urls: daqui.map(url), dica: null };
  const roda = (cmd, args) => { try { const r = exec(cmd, args, { timeout: 10000 }); return r?.status === 0 ? String(r.stdout ?? "") : ""; } catch { return ""; } };
  if (/mirrored/i.test(roda("wslinfo", ["--networking-mode"]))) return { urls: daqui.map(url), dica: null };
  const doWindows = roda("powershell.exe", ["-NoProfile", "-Command", "(Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway }).IPv4Address.IPAddress"])
    .split(/\r?\n/).map((l) => l.trim()).filter((l) => /^\d+\.\d+\.\d+\.\d+$/.test(l));
  if (!doWindows.length || !daqui.length) return { urls: daqui.map(url), dica: null };
  return { urls: doWindows.map(url), dica: `WSL em modo NAT: para o link acima abrir, encaminhe a porta no PowerShell do Windows (como administrador):\n`
    + `    netsh interface portproxy add v4tov4 listenaddress=0.0.0.0 listenport=${porta} connectaddress=${daqui[0]} connectport=${porta}\n`
    + `    New-NetFirewallRule -DisplayName "Sabia ${porta}" -Direction Inbound -Protocol TCP -LocalPort ${porta} -Action Allow` };
}
