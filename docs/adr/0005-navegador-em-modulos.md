# 5. O navegador recebe módulos, sem empacotador

**Contexto.** O código das telas era texto dentro de funções do servidor: sem realce, sem importação e sem teste direto.

**Decisão.** Ele virou módulos em `cli/painel/navegador/`, servidos em `/_codigo/` por uma lista fechada de arquivos. Cinco módulos puros de `cli/projeto/` valem nos dois lados.
Não há framework de tela nem etapa de build.

**Custo.** O navegador faz mais pedidos, o que não pesa num servidor local. Módulo que o navegador usa não pode importar nada do Node.
