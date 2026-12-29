# Comparação com o mercado

Colhida em 28/12/2026, pela API do GitHub, pelos repositórios e pela documentação de cada ferramenta. Nada aqui foi
implementado: é a lista do que falta, em ordem de peso, para o Daniel decidir depois da 3.9.3.

## Os quatro

| | Spec Kit | OpenSpec | BMAD | Kiro |
|---|---|---|---|---|
| Quem faz | GitHub | Fission AI | comunidade | AWS |
| Estrelas · issues abertas | 157.372 · 254 | 77.982 · 281 | 57.464 · 22 | 4.577 · 1.728 (só o repositório de issues) |
| Última versão | v1.5.1, 15/12/2026 | v2.4.2, 21/12/2026 | v7.3.0, 23/12/2026 | sem release no GitHub |
| Licença · código | MIT · aberto | MIT · aberto | MIT (selo do README) · aberto | fechado: o repositório não tem o código |
| Agentes de código | 48 arquivos em `docs/integrations` | "30+ tools" | os que aceitam skills | o próprio, em IDE, CLI, web e celular |
| Pede para instalar | Python 3.11 e uv | binário próprio, ou Node 22.20 | uv e Node 22 | o programa dele |
| O que entrega | fluxo de spec, bug e avaliação de ideia; extensões, presets e catálogos | uma pasta por mudança: proposta, specs, desenho e tarefas | agentes por papel, árvore iniciativa, épico e história | specs, steering, hooks, sessões na nuvem, controle da empresa |

As issues abertas da API contam também os pull requests.

## Onde o Sabiá já é diferente

Nas páginas e nos READMEs lidos, nenhum dos quatro mostra sprint, reserva de capacidade, cronograma ou quadro da equipe. O OpenSpec
diz que o planejamento compartilhado se revisa pelo git; o BMAD guarda os tickets em pastas e só a pessoa marca a história
como feita. O Sabiá tem isso no produto: papéis, aprovações com nome e data, sprint e Kanban, cronograma, e o painel. É o que
vender. Não li todas as páginas de cada um; "não mostra" não é "não tem".

## O que falta, em ordem de peso

1. **Prova de que funciona.** O BMAD tem avaliações no repositório (`evals/`, com casos por agente); Spec Kit e OpenSpec, nenhum arquivo com esse nome. O Sabiá
   não tem nenhuma. Há uma medida pública com 50 tickets: merge de 72% sem spec, 80% no Spec Kit, 82% no Kiro e no BMAD e 84% no OpenSpec, com margem de
   10 pontos, ou seja, as ferramentas empatam entre si. Quem quiser competir precisa do seu número. A fase 5 cria a primeira avaliação.
2. **O tamanho do que o modelo lê.** A trilha do `sa-refinar.detalhar` soma 34.152 palavras (`sabia skills medir`). A mesma medida pública mostra que a fase
   de spec custa de 12 a 28 minutos e 35% dos tokens. A fase 5 ataca isso.
3. **Só dois agentes de código.** O Sabiá instala no Kiro e no opencode (`cli/instalacao/alvos.mjs`). Os três abertos chegam a dezenas, pelo formato
   aberto de skills, que o Sabiá já usa em `.agents/skills/`: falta o adaptador de cada ferramenta (MCPs, agentes e permissões).
4. **O que prende à empresa.** Detalhe na seção seguinte.
5. **Só português.** Nomes de passo, campos dos arquivos e textos. O Spec Kit tem README em quatro línguas; no OpenSpec, o suporte a outras línguas é pedido
   dos usuários (issue 299). Trocar os nomes é mudança de formato, fora desta revisão por decisão do Daniel.
6. **Estender sem mexer no Sabiá.** Spec Kit tem extensões, presets e catálogos, inclusive privados; o BMAD, módulos e `_bmad/custom/`. O Sabiá tem o
   override por projeto e os toolkits, mas não um jeito de publicar e instalar o pacote de uma equipe.
7. **A entrada leve.** O OpenSpec começa com um comando e o BMAD manda a mudança pequena direto para a construção. No Sabiá, a primeira
   entrega passa por instalar, configurar, cadastrar, triar e refinar. Falta medir o tempo até a primeira entrega antes de mexer.
8. **Planejamento num repositório próprio.** O Stores do OpenSpec (beta) e o pedido 725 dos usuários dele (22 reações) mostram a procura por
   uma mudança que atravessa repositórios.
9. **Conferir o código contra a spec.** É pedido no OpenSpec (issue 880) e o Kiro oferece teste por propriedades. O Sabiá tem a `sa-verificar`: a lacuna é
   mostrar, não construir.

## O que prende o Sabiá à empresa

- **ELM.** ELM ou EWM aparece em 253 arquivos de `fluxo`, `skills`, `template`, `schemas` e `cli`. Dos fluxos, 94 estão em `sa-elm`, que é o lugar
  dele; mais de cem estão fora, dentro de passos comuns. O ELM é opcional na configuração, e sem ele nenhuma oferta aparece, mas os textos vão na instalação. O caminho seria um ponto de
  extensão "rastreador externo", com o ELM como o primeiro; o segundo uso real (Jira ou GitHub Issues) é que justifica criá-lo.
- **Regras da casa como regra geral.** Os Pontos de História por faixa (8 arquivos) e as categorias da sustentação (AT, IM, BD, IN, OP, EX).
- **Banco da empresa no schema.** O `x-banco` (`DOCUMENTO.TE_…`) diz a coluna do sabia-app dentro do schema público, em `schemas/`.
- **GitLab e MR** são o vocabulário dos fluxos de entrega.

## Fontes

Lidas em 28/12/2026:
[Spec Kit](https://github.com/github/spec-kit) e os [catálogos](https://github.github.io/spec-kit/overview/catalogs.html) ·
[OpenSpec](https://github.com/Fission-AI/OpenSpec), os [Stores](https://openspec.dev/docs/stores) e as issues [299](https://github.com/Fission-AI/OpenSpec/issues/299), [725](https://github.com/Fission-AI/OpenSpec/issues/725) e [880](https://github.com/Fission-AI/OpenSpec/issues/880) ·
[BMAD](https://github.com/bmad-code-org/BMAD-METHOD) e [como funciona](https://docs.bmad-method.org/start/how-bmad-works/) ·
[Kiro](https://github.com/kirodotdev/Kiro) e a [governança](https://kiro.dev/docs/enterprise/governance/) ·
[Uvik, benchmark de 15/10/2026](https://uvik.net/spec-driven-development-benchmark/): uma empresa de contratação de engenheiros, só tickets em Python, sem repetição independente que eu tenha achado.
