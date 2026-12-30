---
{"resumo": "Regras comuns aos fluxos da sa-refinar: tudo direto na branch base, aprovação no documento, decisões de pessoas e o id estável."}
---
# Regras comuns da `sa-refinar`

Valem em todos os fluxos da skill.

Leia antes o `.sabia/sabia.md`. Sem ele, ofereça a `sa-setup` ("configurar o Sabiá") e pare. Formato do
`backlog.md`, status por tipo e convenções da `obs`: [backlog.md](~/.sabia/framework/skills/sa-triar/references/backlog.md).
Ficha da fatia e do bug: o template `sa-refinar/ficha.md`. Épico: os templates `sa-refinar/pitch.md` e
`sa-refinar/epico.md` (a ficha dele).

- Projeto com a extração do Reversa (linha Documentação do legado do `.sabia/sabia.md`): o vigente sai também dela,
  pelas regras do [reversa.md](~/.sabia/framework/skills/sabia/references/reversa.md); regra ou fluxo sem requisito no ELM entra nos artefatos afetados como `inclui`. Com a `migration/`, o requisito
  da regra já nasceu no oficial na montagem e está na ficha como `altera`: o refinamento completa, não cria.
- Qualquer pessoa conduz. Quem tem `produto` no `equipe.json` decide a decisão de investimento, ordena e aprova pitch,
  PRD e fatias; quem tem `especificador` ou `produto` aprova os requisitos. Sem essa pessoa na sessão, mostre os nomes com a
  booleana e não grave a decisão. A ficha é aprovada por qualquer pessoa do `equipe.json`, a da sessão
  (`sa-refinar.detalhar.ficha`).
- Linhas do `backlog.md`, pitch, fichas e requisitos vão por commit direto na branch base, com a
  aprovação na ficha: na da fatia e do bug, `aprovado_por` e `aprovado_em`; na do épico, `investimento` (`por` e `em`), que vale pelo pitch, e `prd`. Mudança depois
  da aprovação a tira até a nova: no pitch, saem o `por` e o `em`, e a `decisao` fica; na fatia e no bug, valem as exceções do passo `ficha`.
- Decisões vão em `decisoes`, na ficha do item (a do épico, a da fatia ou a do bug).
- O id nunca muda: vira épico, dividir e juntar criam linha nova pelo cadastro comum, com `veio de <id>`, e a antiga
  fica `cancelada` com `virou <id>` quando sai.
- Item refinado segue editável até alguém puxar (status `em-andamento`). Dúvida grande vira investigação técnica, protótipo ou
  reunião, nunca épico; só o que passa de G vira épico.
