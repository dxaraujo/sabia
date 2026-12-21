---
{"resumo": "Regras comuns aos fluxos da sa-refinar: tudo direto na branch base, aprovação no documento, decisões de pessoas e o id estável."}
---
# Regras comuns da `sa-refinar`

Valem em todos os fluxos da skill.

Leia antes o `.sabia/sabia.md`. Sem ele, ofereça a `sa-setup` ("configurar o Sabiá") e pare. Formato do
`backlog.md`, status por tipo e convenções da `obs`: [backlog.md](~/.sabia/framework/skills/sa-triar/references/backlog.md).
Ficha da fatia e do bug: o template `sa-refinar/ficha.md`. Pitch do épico: o template `sa-refinar/pitch.md`.

- Projeto com a extração do Reversa (linha Documentação do legado do `.sabia/sabia.md`): o vigente sai também dela,
  pelas regras do [reversa.md](~/.sabia/framework/skills/sabia/references/reversa.md); regra ou fluxo sem requisito no ELM entra nos artefatos afetados como `inclui`.
- Qualquer pessoa conduz. Quem tem `produto` no `equipe.json` decide a decisão de investimento, ordena e aprova pitch,
  PRD e fatias; quem tem `especificador` ou `produto` aprova os arquivos de `elm/`. Sem essa pessoa na sessão, mostre os nomes com a
  booleana e não grave a decisão. A ficha é aprovada por qualquer pessoa do `equipe.json`, a da sessão
  (`sa-refinar.detalhar.ficha`).
- Linhas do `backlog.md`, pitch, ficha e arquivos de `elm/` vão por commit direto na branch base, com a
  aprovação no topo do próprio documento: `**Aprovado:** <usuario> · AAAA-MM-DD`. Qualquer mudança depois do
  Aprovado volta a linha para `**Aprovado:** —` até a nova aprovação; na ficha, valem as exceções do passo `ficha`.
- Decisões vão na seção Decisões do documento (pitch antes da decisão de investir, PRD depois, ficha na fatia), sempre em tabela
  `D-nn | Decisão | Por quê | Quem | Quando | Fonte`.
- O id nunca muda: vira épico, dividir e juntar criam linha nova pelo cadastro comum, com `veio de <id>`, e a antiga
  fica `cancelada` com `virou <id>` quando sai.
- Item refinado segue editável até alguém puxar (status `em-andamento`). Dúvida grande vira investigação técnica, protótipo ou
  reunião, nunca épico; só o que passa de G vira épico.
