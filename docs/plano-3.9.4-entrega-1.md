# 3.9.4, entrega 1: o que o código já faz (levantado em 29/12)

Linhas de `cli/migracao/reversa.mjs` (R) e `cli/migracao/alvo.mjs` (A).

1. PARCIAL — a `migration/` decide (`decisoesDe`, R:272-317), mas não filtra: `lerExtracao` monta todas as regras (R:360-380).
2. PARCIAL — `textos` (R:395) e `naoLidoDe` (R:340) ainda leem design/tasks/questions da unit; `business-rules.md` de fora entram (`deFora`, R:361-363); a Origem com seção só serve ao `parecida` (R:276-281).
3. PARCIAL — o `business-rules.md` da raiz é a primeira fonte (R:360); design e tasks dão a unit à regra (R:395-396).
4. PARCIAL — `BR-MIGRAR-nnn` é só apelido (R:292); a regra entra com o id da unit/catálogo; o catálogo continua fonte com `migration/`.
5. A leitura da `migration/` ainda está em R:401-408, e não em A.

Seções do `requirements.md`: Regras (PARCIAL, todas, R:111-113) · RF (FEITO, R:385-388) · RNF candidatos (FALTA) · Divergências
(PARCIAL, lidas em R:389, sem conferir com o `target_business_rules.md`) · MoSCoW (PARCIAL, só a coluna do RF) · Riscos e Lacunas (FALTA)
· Critérios de Aceitação (PARCIAL, só a coluna do RF) · o resto (FEITO, fora).

Fontes quando faltam: contextos do `target_architecture.md` (FALTA) · Local no alvo/Onde mexer (PARCIAL, A:42 lê o Mapeamento; falta o
"a definir" com aviso) · unit → `.feature` (PARCIAL, pelos ids citados, R:405-408; falta o "Fluxos cobertos" do `parity_specs.md`) ·
transições do `target_screens.md` (PARCIAL, só nome e Origem, A:34-37; falta transições e o `handoff.md`) · `parity_tests/` (PARCIAL,
lidos; faltam as fatias pelos cenários e o burn-up).
