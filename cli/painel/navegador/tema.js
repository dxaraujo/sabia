// O tema antes de a página aparecer, com o mesmo contrato do tema.js do site (localStorage: sabia-paleta, sabia-modo).
// Carrega no <head>, sem ser módulo: assim roda antes da primeira pintura.
(() => {
  const root = document.documentElement, SO = matchMedia("(prefers-color-scheme: dark)");
  const ler = (k) => { try { return localStorage.getItem(`sabia-${k}`); } catch { return null; } };
  const doSistema = () => (SO.matches ? "escuro" : "claro");
  let paleta = ler("paleta") === "sabia" ? "sabia" : "sobria-sabia", modo = ["claro", "escuro"].includes(ler("modo")) ? ler("modo") : doSistema();
  function aplicarPaleta(x) {
    paleta = x;
    if (x === "sabia") { root.removeAttribute("data-sobria"); root.setAttribute("data-paleta", "sabia"); }
    else { root.removeAttribute("data-paleta"); root.setAttribute("data-sobria", x); }
    document.querySelectorAll("#temas [data-v]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.v === x)));
  }
  function aplicarModo(x) {
    modo = x;
    if (x === "escuro") root.setAttribute("data-modo", "escuro"); else root.removeAttribute("data-modo");
    document.querySelector(".modo-sw")?.setAttribute("aria-checked", String(x === "escuro"));
  }
  aplicarPaleta(paleta); aplicarModo(modo);
  SO.addEventListener("change", () => { if (!ler("modo")) aplicarModo(doSistema()); });
  document.addEventListener("DOMContentLoaded", () => {
    const m = document.getElementById("temas"), btn = document.querySelector(".tema-btn");
    if (!m) return;  // a página de antes de iniciar a cerimônia não tem os botões de tema
    m.addEventListener("beforetoggle", (e) => {
      if (e.newState !== "open") return;
      const r = btn.getBoundingClientRect();
      m.style.top = r.bottom + 6 + "px"; m.style.left = "auto"; m.style.right = `${document.documentElement.clientWidth - r.right}px`;
    });
    m.addEventListener("click", (e) => {
      const b = e.target.closest("[data-v]");
      if (b) { aplicarPaleta(b.dataset.v); try { localStorage.setItem("sabia-paleta", paleta); } catch {} m.hidePopover(); }
    });
    document.querySelector(".modo-sw").addEventListener("click", () => {
      aplicarModo(modo === "escuro" ? "claro" : "escuro");
      // voltar ao modo do sistema apaga a escolha: a página torna a segui-lo
      try { if (modo === doSistema()) localStorage.removeItem("sabia-modo"); else localStorage.setItem("sabia-modo", modo); } catch {}
    });
    aplicarPaleta(paleta); aplicarModo(modo);
  });
})();
