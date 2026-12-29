// A página de antes de a review ou a retrospectiva começar: quem abriu o painel inicia; os demais entram sozinhos quando começar.
const b = document.getElementById("iniciar"), falha = document.getElementById("falha");
b?.addEventListener("click", async () => {
  b.disabled = true;
  try {
    const r = await (await fetch("iniciar", { method: "POST", headers: { "x-sabia-token": document.querySelector('meta[name="sabia-token"]').content }, body: "{}" })).json();
    if (r.erro) throw new Error(r.erro);
    location.reload();
  } catch (e) { falha.textContent = e.message; falha.hidden = false; b.disabled = false; }
});
// sem sprint não há o que esperar
if (document.querySelector("script[data-espera]")) new EventSource("vivo").onmessage = () => location.reload();
