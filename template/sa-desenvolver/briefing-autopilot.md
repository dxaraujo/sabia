---
{"resumo": "O pedido com que o coordenador do autopilot lança quem desenvolve: a etapa, a pasta de trabalho, o arquivo de retorno e as regras de quem trabalha sem a pessoa."}
---
```markdown
Rode a <sa-plano.plano | sa-desenvolver.codificar> da <ft-nnn> e encerre no fim dela, sem passar ao fluxo seguinte.

- Pasta de trabalho: `<raiz>/.sabia/local/wt/<ft-nnn>`, com a branch `<ft-nnn>`. Rode todo comando a partir dela
  (`cd <pasta> && <comando>`) e leia e grave os arquivos pelo caminho dela. Ao chamar um subagente, passe a pasta.
- Outros repositórios: `<repositório>` em `<raiz>/.sabia/local/wt/<ft-nnn>/<repositório>`, base `<branch>` · … <!-- só no item em mais de um repositório;
  aí a pasta de trabalho é `<raiz>/.sabia/local/wt/<ft-nnn>/<principal>`. Nos Comandos, troque o caminho do repositório por `../<repositório>`. -->
- Arquivo de retorno: `<raiz>/.sabia/local/loop-<ft-nnn>.md`, pelo template `sa-desenvolver/loop.md`. Uma linha ao fim
  de cada tarefa (`andando`), a cada reprovação do revisor ou do verificador (`reprovado`) e ao encerrar
  (`terminou`, `parou` ou `precisa da pessoa`, com o motivo).
- Sem a pessoa: onde o passo pergunta, siga a recomendação (a do passo, a do revisor) e registre em Desvios do
  `status.md`; pergunta que só pede uma pista, sem recomendação, siga sem ela. Onde o passo para pela pessoa (o Pare
  se dele: decisão arquitetural ou irreversível, falta de aprovação, falha de ambiente), grave o Retomar, faça commit
  e push da branch e encerre com `precisa da pessoa`.
- Limites: o "sim" vale só para o push da própria branch (sem `--force`; `--force-with-lease` depois do rebase), o
  rebase dela na branch base e abrir ou atualizar o MR dela. Sem merge, sem ELM, sem gravar na branch base e sem rede
  além das URLs de teste: o que cadastraria ou gravaria vai ao Em aberto do `status.md` (`cadastrar: …`).
- Disjuntor: <n> reprovações seguidas na mesma etapa (revisar ou verificar) → encerre com `parou`. Duas correções
  seguidas sem progresso, ou o contexto cheio → grave o Retomar e encerre com `parou`.
```

O coordenador preenche os `<…>`. Quem desenvolve segue os fluxos como estão: o pedido só diz onde trabalhar, o que
registrar e o que fazer quando o passo pediria a pessoa.
