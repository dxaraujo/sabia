# Fase 5: o que o modelo carrega

Medido em 28/12/2026 num projeto gerado (`node cli/exemplos.mjs <pasta> --so kanban-aberto`): 623 arquivos de skill, 231.414 palavras.
Repetição entre arquivos não custa por si: cada passo leva a cópia do passo comum, e o modelo só lê o passo em que está.

O que pesa em cada uso:

1. **O `SKILL.md` traz todos os fluxos da skill**, e quem segue um carrega todos (sa-status 4.040 palavras, sa-elm 3.992). Candidato: cada
   fluxo num arquivo próprio, com o `SKILL.md` só com as regras e a tabela Fluxos. Não corta regra nenhuma.
2. **Passo comum lido de novo no mesmo fluxo**: gravar, cadastro e entrada, quando a trilha os repete.
3. **Textos longos**: o cadastro tem 578 palavras num bloco só, e cada tipo usa uma parte.

Ordem: avaliação antes, uma mudança por vez, avaliação depois. Corte só fica se o acerto não cair.
