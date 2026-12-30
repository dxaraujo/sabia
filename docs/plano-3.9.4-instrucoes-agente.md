# Instruções para cada subagente da 3.9.4

- Worktree `~/Pessoal/sabia-394`, branch `v3.9.4`. CLI Node em `cli/`, fluxos em `fluxo/`, templates em `template/`, schemas em `schemas/`.
- O serviço cai (erro 502) com contexto grande: leia só trechos (grep, faixas de até 40 linhas, `cut -c1-220`), nunca arquivos inteiros
  grandes; grave e faça commit a cada passo verde.
- Leia antes: `docs/RETOMAR-3.9.4.md`, `docs/plano-3.9.4-decisoes.md` (vale sobre o plano e sobre o levantamento; leia inteiro, inclusive a
  "Revisão das respostas") e, do levantamento da entrega, só a parte do seu passo.
- Não assuma: o que nem o plano, nem as decisões, nem o código respondem, PARE e devolva a pergunta, com as opções e a citação de cada uma.
- Regras do projeto: sem `migration/`, nada muda; não mudar comandos, opções, códigos de saída e textos existentes além do que o plano pede;
  cada mudança com teste; toda exportação tem quem a importe; padrão novo só com dois usos; comentários só no estilo do arquivo; o
  sabia-app fica fora.
- Testes: durante o passo, só os da parte mudada (`cd cli && node --test <arquivos> 2>&1 | grep -E "^ℹ (pass|fail)|^✖"`); no fim do passo,
  `npm test > /private/var/folders/cz/7nxmdbyj7_v5xzj0zwmm9x3c0000gn/T/opencode/e.log 2>&1; grep -E "^ℹ (pass|fail)|^✖" ...`.
- Commit: `git commit -m "3.9.4, entrega N: ..."`, sem Co-Authored-By e sem menção a IA; depois `git push -q`. Marque o passo em
  `docs/RETOMAR-3.9.4.md` no mesmo commit.
- Em `docs/RETOMAR-3.9.4.md`, antes de começar, escreva "em andamento: <passo>" sob o passo; ao fim de cada subpasso commitado, uma
  linha com o que mudou (arquivos, funções, campos) e o commit; o que ficou para depois e por quê. Outro agente, noutra sessão, tem de
  conseguir continuar só com isso.
- Resposta final: até 12 linhas (o que mudou, os commits, a suíte, e as perguntas, se houver).
