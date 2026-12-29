// O conteúdo dos quatro projetos de exemplo do `exemplos.mjs` (modo × escopo). Tudo é fictício: pessoas, sistemas e
// números. As datas não ficam aqui: quem as calcula é o gerador, a partir de hoje. Uma linha por item:
//   fatia        título | o que muda para quem usa | Dado | Quando | Então | regra que a lição propôs (opcional)
//   bug          título | o que voltou a funcionar | Passos | Atual | Esperado
//   sustentação  categoria | título | pedido | o que foi feito
const linhas = (t) => t.trim().split("\n").map((l) => l.split("|").map((c) => c.trim()));

export const EXEMPLOS = [
  {
    pasta: "scrum-aberto", modo: "scrum", escopo: "aberto", sigla: "ouv", nome: "Ouvidoria Digital", semente: 11,
    descricao: "Sistema de ouvidoria de uma prefeitura: o cidadão registra a manifestação, acompanha a resposta e avalia o atendimento.",
    produto: "Escopo aberto: a equipe evolui o produto sem data final, e o backlog recebe pedidos novos a cada review.",
    // as fatias e os bugs concluídos em cada semana: 16 das 8 sprints fechadas e a primeira da sprint aberta
    vazao: [1, 2, 0, 2, 4, 3, 1, 1, 3, 3, 2, 3, 1, 2, 2, 2, 1], fimR2: 5, stack: "Java 21, Spring Boot 3, Angular 18, PostgreSQL 16",
    equipe: ["Ana Souza", "Bia Lima", "Caio Reis", "Davi Melo", "Elisa Prado", "Fábio Nunes"], cliente: "Rui Prado",
    releases: ["o cidadão registra e acompanha a manifestação sem telefonar", "responder no prazo legal de 30 dias · medir a satisfação", "o gestor enxerga os problemas por bairro", "o cidadão usa o WhatsApp"],
    glossario: linhas(`
Manifestação | Reclamação, denúncia, sugestão ou elogio registrado pelo cidadão | chamado, ticket
Protocolo | Número único que identifica a manifestação | código, senha
Prazo legal | 30 dias corridos para a resposta conclusiva | SLA
Órgão | Secretaria responsável por responder a manifestação | setor, área`),
    adr: ["Protocolo gerado pelo banco", "O número do protocolo não pode repetir com duas instâncias no ar.", "Usar uma sequência do PostgreSQL por ano, e não um contador na aplicação.", "O número pode ter buracos quando uma transação é desfeita; o negócio aceitou."],
    epicos: [
      { titulo: "Registro da manifestação", tag: "registro", semanas: 5, problema: "O cidadão só registra manifestação por telefone, das 8h às 17h: são 1.900 ligações por mês, e uma em cada quatro cai na fila.", metrica: "60% das manifestações registradas pelo site em 3 meses", risco: "Anexos grandes no celular com conexão ruim", fora: "Registro em nome de empresa", fatias: linhas(`
Registrar manifestação com tipo e descrição | o cidadão registra a manifestação pelo site, a qualquer hora | um cidadão na página de registro | envia uma reclamação com 200 caracteres | a manifestação é gravada com a situação Registrada
Gerar o número de protocolo no registro | cada registro devolve um protocolo para acompanhar | uma manifestação válida | o cidadão confirma o envio | a tela mostra o protocolo no formato 2026-000001 | Todo número que o cidadão vê sai de sequência do banco, nunca de contador na aplicação
Informar o endereço da ocorrência pelo CEP | o endereço se preenche pelo CEP | o CEP 70000-000 cadastrado | o cidadão digita o CEP | logradouro, bairro e cidade aparecem preenchidos
Registrar denúncia anônima | a denúncia não pede nem guarda a identificação | o tipo Denúncia com a opção anônima marcada | o cidadão envia | nenhum dado pessoal é gravado com a manifestação
Anexar até cinco fotos na manifestação | o cidadão envia fotos da ocorrência | quatro fotos já anexadas | o cidadão anexa mais duas | a sexta foto é recusada com o aviso do limite de 5
Escolher o órgão pelo assunto | a manifestação já nasce no órgão certo | o assunto Iluminação pública ligado à Secretaria de Obras | o cidadão escolhe o assunto | o órgão da manifestação é a Secretaria de Obras
Confirmar o registro por e-mail | o cidadão recebe o protocolo por e-mail | um cidadão com e-mail informado | o registro é concluído | o e-mail com o protocolo sai em até 1 minuto | Envio de e-mail vai para a fila e nunca segura a resposta da tela
Salvar o rascunho do registro | quem sai no meio retoma de onde parou | um registro com a descrição preenchida e não enviado | o cidadão volta em até 7 dias | a descrição aparece como foi deixada`) },
      { titulo: "Acompanhamento pelo cidadão", tag: "acompanhamento", semanas: 5, problema: "Depois de registrar, o cidadão liga para saber a situação: 40% das ligações são só para isso.", metrica: "ligações de acompanhamento caem de 760 para 300 por mês", risco: "Expor dado pessoal na consulta por protocolo", fora: "Aplicativo próprio", fatias: linhas(`
Consultar a situação pelo protocolo | o cidadão vê a situação sem ligar | uma manifestação Em análise | o cidadão consulta pelo protocolo | a tela mostra Em análise e a data da última mudança
Mostrar o histórico da manifestação | cada mudança aparece com a data | uma manifestação que passou por 3 situações | o cidadão abre o histórico | as 3 situações aparecem da mais nova para a mais antiga
Avisar por e-mail quando a situação muda | o cidadão é avisado sem precisar consultar | uma manifestação com e-mail | a situação passa a Respondida | o e-mail com a nova situação é enviado
Complementar a manifestação já registrada | o cidadão acrescenta informação pedida pelo órgão | uma manifestação com pedido de complemento | o cidadão envia o texto | o complemento entra no histórico e o prazo volta a correr | Mudança de prazo sempre grava o motivo no histórico
Recorrer da resposta recebida | quem discorda da resposta pede reanálise | uma manifestação Respondida há 5 dias | o cidadão recorre | a manifestação volta a Em análise com a marca Recurso
Esconder dados pessoais na consulta pública | a consulta por protocolo não expõe o cidadão | uma manifestação identificada | alguém consulta só com o protocolo | nome, CPF e telefone não aparecem | Consulta sem login só devolve campos da lista permitida
Cancelar a manifestação a pedido | o cidadão desiste sem telefonar | uma manifestação Registrada | o cidadão cancela com o motivo | a situação passa a Cancelada
Imprimir o comprovante em PDF | o cidadão guarda o comprovante | uma manifestação registrada | o cidadão pede o comprovante | o PDF traz o protocolo, a data e o órgão`) },
      { titulo: "Tratamento pelo órgão", tag: "tratamento", semanas: 6, problema: "O órgão recebe a manifestação por planilha e perde o prazo legal em 22% dos casos.", metrica: "respostas fora do prazo caem de 22% para 5%", risco: "Órgãos com processos diferentes entre si", fora: "Assinatura digital da resposta", fatias: linhas(`
Listar as manifestações do órgão por prazo | o servidor vê primeiro o que vence antes | três manifestações com prazos diferentes | o servidor abre a lista | a de menor prazo aparece no topo
Encaminhar para outro órgão | o que chegou errado segue para o órgão certo | uma manifestação na Secretaria de Obras | o servidor encaminha para a Saúde com justificativa | a manifestação aparece na lista da Saúde
Responder ao cidadão com modelo de texto | a resposta comum sai em menos de um minuto | o modelo Serviço agendado | o servidor o escolhe | o texto vem preenchido com o protocolo e o nome | Modelo de texto só usa variável que existe na manifestação, e o envio recusa a que ficou sem valor
Prorrogar o prazo uma única vez | o órgão prorroga por mais 30 dias, com justificativa | uma manifestação já prorrogada | o servidor tenta prorrogar de novo | o sistema recusa e informa a data da primeira prorrogação
Alertar o servidor cinco dias antes do prazo | ninguém descobre o vencimento no dia | uma manifestação que vence em 5 dias | a rotina diária roda | o responsável recebe o alerta
Exigir aprovação da resposta de denúncia | a resposta de denúncia passa pelo ouvidor | uma denúncia com resposta escrita | o servidor envia | a resposta fica Aguardando aprovação do ouvidor
Pedir complemento ao cidadão | o prazo para enquanto o cidadão não responde | uma manifestação sem endereço | o servidor pede complemento | o prazo fica suspenso até a resposta | Suspensão de prazo tem data de início e de fim gravadas, nunca só uma marca
Registrar anotação interna | a equipe conversa sem o cidadão ver | uma manifestação Em análise | o servidor grava uma anotação interna | ela não aparece na consulta do cidadão`) },
      { titulo: "Pesquisa de satisfação", tag: "satisfacao", semanas: 5, problema: "A ouvidoria não sabe se a resposta resolveu: a única medida é a reclamação de quem volta.", metrica: "30% das manifestações respondidas com avaliação", risco: "Baixa adesão à pesquisa", fora: "Pesquisa por telefone", fatias: linhas(`
Enviar a pesquisa depois da resposta | o cidadão recebe a pesquisa por e-mail | uma manifestação Respondida há 1 dia | a rotina diária roda | o e-mail com o link da pesquisa é enviado
Avaliar a resposta de um a cinco | o cidadão dá a nota em um clique | um link de pesquisa válido | o cidadão escolhe a nota 4 | a nota 4 fica ligada à manifestação
Comentar a avaliação | a nota ganha o porquê | uma nota já dada | o cidadão escreve um comentário de 500 caracteres | o comentário aparece junto da nota
Impedir a avaliação repetida | cada manifestação conta uma vez só | uma manifestação já avaliada | o cidadão abre o link de novo | a tela mostra a nota dada e não aceita outra | Link enviado por e-mail expira e só vale uma vez
Mostrar a nota média por órgão | o gestor compara os órgãos | dez avaliações da Saúde com média 3,8 | o gestor abre o painel | a Saúde aparece com 3,8
Avisar o ouvidor da nota baixa | a insatisfação vira contato no mesmo dia | uma manifestação de um órgão qualquer | o cidadão dá a nota 1 | o ouvidor recebe o aviso com o protocolo
Reabrir a manifestação mal avaliada | o ouvidor devolve ao órgão o que não resolveu | uma manifestação com a nota 1 | o ouvidor reabre | ela volta ao órgão com novo prazo
Exportar as avaliações do mês | o gestor leva os números à reunião | 120 avaliações em novembro | o gestor exporta novembro | a planilha tem 120 linhas
Lembrar quem não respondeu a pesquisa | mais gente avalia | uma pesquisa enviada há 7 dias sem resposta | a rotina diária roda | um único lembrete é enviado
Mostrar a evolução da nota por mês | o gestor vê se melhorou | avaliações de 6 meses | o gestor abre a evolução | o gráfico mostra a média de cada mês`) },
      { titulo: "Mapa das manifestações por bairro", tag: "mapa", semanas: 6, problema: "O gestor descobre um problema de bairro só quando ele vira notícia.", metrica: "problema recorrente identificado em até 7 dias", risco: "Endereços sem coordenada", fora: "Previsão por inteligência artificial" },
      { titulo: "Atendimento pelo WhatsApp", tag: "whatsapp", semanas: 6, problema: "Metade dos cidadãos que ligam diz preferir mandar mensagem.", metrica: "20% dos registros pelo WhatsApp", risco: "Custo por mensagem do fornecedor", fora: "Atendimento humano pelo WhatsApp" },
      { titulo: "Totem de autoatendimento", tag: "totem", semanas: 8, problema: "Os postos presenciais têm fila de 50 minutos.", metrica: "fila de 50 para 20 minutos", risco: "Compra de equipamento", fora: "Impressão de documentos" }],
    bugs: linhas(`
Protocolo duplicado em registros simultâneos | dois registros no mesmo segundo recebem protocolos diferentes | enviar dois registros ao mesmo tempo | os dois recebem o mesmo protocolo | cada um recebe um protocolo
E-mail de confirmação com acentos trocados | os e-mails chegam com os acentos certos | registrar com a descrição "iluminação" | o e-mail mostra "iluminaÃ§Ã£o" | o e-mail mostra "iluminação"
Prazo contado a partir do dia seguinte | o prazo começa no dia do registro | registrar no dia 1º | o prazo vence no dia 1º do mês seguinte | o prazo vence no dia 31
Anexo em HEIC não abre na lista do órgão | as fotos do iPhone abrem para o servidor | anexar uma foto HEIC | a miniatura fica em branco | a miniatura aparece
Lista do órgão lenta com mais de mil itens | a lista abre em menos de 2 segundos | abrir a lista com 1.200 manifestações | demora 14 segundos | abre em até 2 segundos
Pesquisa enviada para manifestação cancelada | quem cancelou não recebe a pesquisa | cancelar uma manifestação respondida | o e-mail da pesquisa sai mesmo assim | nenhum e-mail sai
Filtro de situação perde a página ao voltar | o filtro continua ao voltar do detalhe | filtrar, abrir um item e voltar | a lista volta sem o filtro | a lista volta com o filtro`),
    soltas: linhas(`
Registrar elogio a um servidor | o elogio chega ao servidor citado | um elogio com o nome do servidor | o cidadão envia | a chefia recebe o elogio
Assinar a resposta com certificado digital | a resposta sai assinada | uma resposta pronta | o servidor assina | o PDF traz a assinatura`),
    sustentacao: linhas(`
AT | Extrair as denúncias do primeiro semestre | planilha das denúncias por mês e órgão, sem dado pessoal | consulta por período e tipo; 412 linhas conferidas com o painel
BD | Corrigir o órgão de 38 manifestações antigas | trocar a Secretaria extinta pela que a sucedeu | script conferido em homologação e aplicado com a contagem antes e depois: 38
IN | Renovar o certificado do ambiente de homologação | certificado vence em 10 dias | pedido aberto à infraestrutura e certificado trocado
OP | Reprocessar os e-mails parados na fila | 217 e-mails presos depois da queda do servidor de e-mail | fila reprocessada em lotes de 50; nenhum e-mail repetido
AT | Explicar a diferença entre o painel e o relatório mensal | o total do painel é maior que o do relatório | o relatório não conta as canceladas; explicação enviada
IM | Acompanhar a subida da versão 1.8 | subir a versão fora do horário de atendimento | roteiro seguido; verificação feita com 3 registros de teste
AT | Levantar as manifestações sem resposta há mais de 60 dias | lista por órgão para a reunião do comitê | consulta pronta; falta conferir os prazos suspensos
EX | Apoiar a equipe do portal na troca do login | dúvida sobre a sessão compartilhada | —`),
    ata: { epico: 0, assunto: "Regras do registro anônimo", regra: "a denúncia anônima não guarda nem o endereço de rede de quem registra", decisao: "Denúncia anônima não tem recurso, porque não há como contatar o autor" },
    retro: linhas(`
A dupla de revisão funcionou, e nenhum MR passou de um dia | A sprint começou com três fichas sem cenário | Refinar na semana anterior à virada | Reservar a quinta-feira para o refinamento
O cliente veio à review e testou no próprio celular | O ambiente de homologação caiu duas vezes | Aviso automático quando a homologação cai | Pedir o monitoramento à infraestrutura
Metade das fatias saiu em até quatro dias | O texto dos e-mails foi refeito três vezes | Validar os textos com a ouvidoria antes de codificar | Criar a lista de textos aprovados
A regra do prazo ficou clara com o exemplo na ficha | Um item G ficou aberto a sprint toda | Dividir o que passa de três dias | Rever os itens G no planejamento
O atendimento coube na reserva | A revisão do agente apontou o mesmo erro em três MRs | Levar o erro repetido para o lint | Escrever a regra no lint do projeto
Os testes pegaram a prorrogação dupla antes do MR | Duas pessoas mexeram na mesma tela | Combinar a ordem no painel do dia | Olhar os conflitos no começo do dia
O recurso saiu inteiro, sem pendência | A capacidade ficou acima do que foi feito | Planejar pela capacidade de 85% | Usar o número do sabia metricas no planejamento
A homologação não caiu nenhuma vez | A pesquisa entrou sem o texto final | Fechar o texto no refinamento | Marcar a ouvidoria no refinamento da pesquisa`),
  },
  {
    pasta: "scrum-fechado", modo: "scrum", escopo: "fechado", sigla: "frn", nome: "Portal do Fornecedor", semente: 23,
    meta: "comprar, receber e pagar pelo portal, sem papel", prazoEm: 109, // dias depois da data dos exemplos
    // quem precisa terminar antes, pela ordem das fatias no plano (`fatia:espera,espera`), e a vazão que a equipe estimou no início
    vazaoInicial: 3, precedencias: "2:1 3:1 4:1 5:1 6:1 7:1 8:5 9:5 10:9 11:10 12:11 13:11 14:12 15:12 16:6,10 17:1 18:17 19:18 20:17 21:18 22:21 23:22 24:19 25:21,4 26:25 27:12,25 28:25 29:25 30:28 31:29 32:26 33:25 34:25 35:16 36:35 37:36 38:37 39:38 40:39,18 41:39 42:40 43:42,18 44:42 45:42 46:45 47:43,46,30",
    descricao: "Portal onde o fornecedor se cadastra, envia a nota, acompanha o pagamento e participa de cotações.",
    produto: "Escopo fechado: três releases contratadas, com data. O burn-up e a chance de terminar no prazo aparecem em Entregas.",
    vazao: [1, 1, 2, 3, 2, 1, 3, 2, 3, 2, 2, 1, 3, 2, 2, 2, 1], fimR2: 3, stack: "Kotlin 2, Spring Boot 3, React 19, Oracle 19c",
    equipe: ["Gustavo Alves", "Helena Dias", "Igor Matos", "Joana Pires", "Karina Lopes", "Lucas Teles"], cliente: "Marta Farias",
    releases: ["cadastrar e habilitar o fornecedor sem papel", "receber a nota e pagar sem retrabalho", "comprar com concorrência", "gerir os contratos vigentes"],
    glossario: linhas(`
Fornecedor | Empresa ou pessoa habilitada a vender para a companhia | parceiro, credor
Habilitação | Situação de quem tem todos os documentos válidos | homologação, aprovação
Pedido de compra | Autorização de fornecimento com itens, preços e prazo | ordem, OC
Glosa | Valor da nota não reconhecido no recebimento | desconto`),
    adr: ["Documentos no armazenamento de objetos", "O banco cresceu 40 GB em três meses só com PDF.", "Guardar os documentos no armazenamento de objetos e, no banco, só a chave e o hash.", "A leitura passa por um link temporário de 5 minutos."],
    epicos: [
      { titulo: "Cadastro do fornecedor", tag: "cadastro", semanas: 5, problema: "O cadastro leva 18 dias, com documentos por e-mail e digitação em dois sistemas.", metrica: "cadastro concluído em até 5 dias", risco: "Instabilidade da consulta à Receita", fora: "Fornecedor estrangeiro", fatias: linhas(`
Cadastrar a empresa pelo CNPJ | os dados da empresa vêm da Receita | um CNPJ ativo | o fornecedor informa o CNPJ | razão social e endereço aparecem preenchidos
Recusar o CNPJ já cadastrado | não há mais cadastro em dobro | um CNPJ com cadastro ativo | outra pessoa tenta cadastrar | a tela informa que já há cadastro e oferece pedir acesso | Unicidade se garante com restrição no banco, e a tela só traduz o erro
Convidar outro usuário da empresa | a empresa tem mais de um acesso | um administrador da empresa | convida um e-mail | o convite vale por 48 horas
Informar os dados bancários | o pagamento usa a conta que a empresa informou | uma empresa cadastrada | informa banco, agência e conta | a conta fica Aguardando validação
Enviar os documentos obrigatórios | os documentos chegam pelo portal | a lista com 6 documentos | o fornecedor envia o contrato social em PDF | o documento aparece como Enviado
Escolher as categorias de fornecimento | o comprador acha o fornecedor pela categoria | a categoria Material elétrico | o fornecedor a escolhe | ele aparece na busca dessa categoria
Aceitar o termo de conduta | o aceite fica registrado com data e versão | o termo na versão 3 | o fornecedor aceita | o aceite guarda a versão 3, a data e o usuário | Aceite de termo guarda a versão do texto, nunca só um sim
Acompanhar a situação do cadastro | o fornecedor sabe o que falta | um cadastro com 2 documentos pendentes | ele abre a página inicial | os 2 documentos aparecem como pendentes`) },
      { titulo: "Habilitação e documentos", tag: "habilitacao", semanas: 5, problema: "Contratos foram pagos a fornecedores com certidão vencida: 14 casos no último ano.", metrica: "nenhum pagamento com certidão vencida", risco: "Regras diferentes por tipo de contratação", fora: "Consulta a protestos", fatias: linhas(`
Analisar os documentos enviados | o analista aprova ou recusa cada documento | um documento Enviado | o analista recusa com o motivo | o fornecedor vê o motivo e pode reenviar
Habilitar com todos os documentos aprovados | a habilitação sai sozinha no último aprovado | 5 de 6 documentos aprovados | o analista aprova o sexto | a situação passa a Habilitado
Avisar o vencimento da certidão | o fornecedor renova antes de vencer | uma certidão que vence em 30 dias | a rotina diária roda | o fornecedor recebe o aviso
Suspender quem tem certidão vencida | ninguém contrata com certidão vencida | uma certidão que venceu ontem | a rotina diária roda | o fornecedor passa a Suspenso | Rotina diária precisa rodar duas vezes no mesmo dia sem mudar o resultado
Consultar a certidão federal automaticamente | a certidão se renova sem envio manual | um fornecedor com a certidão a vencer | a consulta devolve uma nova | a validade é atualizada
Mostrar o histórico da habilitação | a auditoria vê quem aprovou o quê | um fornecedor suspenso e reabilitado | o auditor abre o histórico | as duas mudanças aparecem com usuário e data
Reabilitar depois da regularização | quem regulariza volta no mesmo dia | um fornecedor Suspenso | a nova certidão é aprovada | ele volta a Habilitado
Exigir documento extra por categoria | categorias de risco pedem o documento a mais | a categoria Transporte de carga | o fornecedor a escolhe | o seguro de carga entra na lista | Lista de documentos vem de configuração, nunca de condição no código`) },
      { titulo: "Recebimento da nota fiscal", tag: "nota-fiscal", semanas: 6, problema: "A nota chega por e-mail e é digitada: 9% voltam por erro de digitação.", metrica: "devolução por erro cai de 9% para 1%", risco: "Notas com leiaute antigo", fora: "Nota de serviço de outros municípios", fatias: linhas(`
Enviar o XML da nota | a nota é lida do arquivo | um XML válido | o fornecedor envia | número, valor e itens aparecem preenchidos
Ligar a nota ao pedido de compra | a nota só entra com pedido | um pedido com saldo de R$ 10.000,00 | a nota de R$ 4.000,00 é enviada | o saldo do pedido passa a R$ 6.000,00
Recusar a nota acima do saldo | o excesso não chega ao financeiro | um pedido com saldo de R$ 1.000,00 | a nota de R$ 1.200,00 é enviada | ela é recusada com o saldo na mensagem | Valor em dinheiro se compara em decimal com duas casas, nunca em ponto flutuante
Conferir a nota na Receita | nota cancelada não é paga | uma nota cancelada na Receita | o fornecedor a envia | ela é recusada como cancelada
Registrar o recebimento da mercadoria | o almoxarifado confirma o que chegou | uma nota com 10 itens | o almoxarife confirma 10 | a nota passa a Recebida
Glosar o item não recebido | paga-se só o que chegou | uma nota com 10 itens a R$ 50,00 | o almoxarife confirma 8 | a glosa é de R$ 100,00
Contestar a glosa | o fornecedor responde pelo portal | uma glosa de R$ 100,00 | ele contesta com um comprovante | a glosa fica Em análise
Reenviar a nota corrigida | a correção não abre outro processo | uma nota recusada | o fornecedor envia a corrigida | ela substitui a anterior no mesmo processo | Reenvio usa a mesma chave da nota e nunca cria um segundo registro`) },
      { titulo: "Pagamento ao fornecedor", tag: "pagamento", semanas: 5, problema: "O financeiro recebe 600 ligações por mês perguntando quando a nota será paga.", metrica: "ligações sobre pagamento caem 70%", risco: "Janela do arquivo do banco", fora: "Antecipação de recebíveis", fatias: linhas(`
Programar o pagamento da nota recebida | toda nota recebida ganha data de pagamento | uma nota Recebida com prazo de 28 dias | a rotina roda | o pagamento é programado para 28 dias depois
Consultar a previsão de pagamento | o fornecedor vê a data sem ligar | uma nota programada para 15/01 | ele abre a nota | a previsão 15/01 aparece
Bloquear o pagamento de suspenso | certidão vencida segura o pagamento | um fornecedor Suspenso com nota programada | a remessa é gerada | a nota fica de fora, com o motivo
Gerar a remessa para o banco | o arquivo do banco sai conferido | 40 notas programadas para hoje | o financeiro gera a remessa | o arquivo traz 40 pagamentos e o total confere | Arquivo para o banco sai com total e quantidade conferidos antes de gravar
Ler o retorno do banco | a nota paga muda de situação sozinha | um retorno com 40 pagamentos | a leitura roda | as 40 notas passam a Pagas
Tratar o pagamento devolvido | a conta errada vira pendência do fornecedor | um retorno com conta inválida | a leitura roda | a nota fica Devolvida e o fornecedor é avisado
Baixar o comprovante de pagamento | o fornecedor concilia sozinho | uma nota Paga | ele pede o comprovante | o PDF traz valor, data e conta
Exportar o extrato do período | a contabilidade do fornecedor recebe pronto | 25 notas pagas em novembro | ele exporta novembro | a planilha traz 25 linhas e o total
Reter os impostos da nota | o líquido já sai com a retenção | uma nota de R$ 1.000,00 com 5% de retenção | o pagamento é programado | o líquido é R$ 950,00
Priorizar a pequena empresa | a pequena empresa recebe em 14 dias | uma pequena empresa com nota Recebida | a rotina roda | o pagamento é programado para 14 dias`) },
      { titulo: "Cotação eletrônica", tag: "cotacao", semanas: 6, problema: "A cotação por e-mail tem em média 1,8 proposta por compra.", metrica: "média de 4 propostas por compra", risco: "Sigilo das propostas até a abertura", fora: "Leilão reverso", fatias: linhas(`
Abrir a cotação por categoria | o comprador pede preço a toda a categoria | a categoria Material elétrico | ele abre a cotação com 12 itens | a cotação fica Aberta com a data de fechamento | M
Convidar os fornecedores habilitados | só quem pode vender recebe o convite | 8 fornecedores da categoria, 2 deles suspensos | a cotação é aberta | os 6 habilitados recebem o convite | P
Receber a proposta | o fornecedor responde pelo portal | uma cotação Aberta | ele informa os 12 preços e envia | a proposta fica lacrada até o fechamento | M
Comparar as propostas | o comprador vê os preços lado a lado | uma cotação fechada com 4 propostas | ele abre a comparação | o menor preço de cada item aparece marcado | G
Escolher a vencedora | a escolha fica registrada com o motivo | uma cotação com 4 propostas | ele escolhe a segunda menor | a tela pede o motivo antes de gravar | P
Gerar o pedido de compra | a cotação vira pedido sem digitar de novo | uma vencedora escolhida | o comprador confirma | o pedido nasce com os itens e os preços da proposta | M
Publicar o resultado | todos sabem quem venceu | uma cotação decidida | o resultado é publicado | os 4 participantes recebem o aviso | P`) },
      { titulo: "Gestão de contratos", tag: "contratos", semanas: 6, problema: "Sete contratos venceram sem renovação no último ano.", metrica: "nenhum contrato vencido sem decisão", risco: "Contratos antigos só em papel", fora: "Assinatura eletrônica", fatias: linhas(`
Cadastrar o contrato | o contrato fica junto do fornecedor | um fornecedor Habilitado | o gestor informa número, valor e vigência | o contrato aparece como Vigente | M
Consumir o saldo do contrato a cada nota | ninguém paga acima do contratado | um contrato com saldo de R$ 50.000,00 | uma nota de R$ 8.000,00 é recebida | o saldo passa a R$ 42.000,00 | G
Avisar o vencimento do contrato | a renovação começa a tempo | um contrato que vence em 90 dias | a rotina diária roda | o gestor recebe o aviso | P
Registrar o aditivo | a mudança de valor ou prazo tem histórico | um contrato Vigente de 12 meses | o gestor registra mais 6 meses | a vigência muda e o aditivo aparece no histórico | M
Reajustar pelo índice | o reajuste sai igual para todos | um contrato de R$ 10.000,00 com índice de 4% | o gestor aplica o reajuste | o valor passa a R$ 10.400,00 | M
Encerrar o contrato | contrato encerrado não recebe nota | um contrato vencido e sem saldo | o gestor o encerra | uma nova nota para ele é recusada | P`) },
      { titulo: "Avaliação do fornecedor pelo mercado", tag: "avaliacao", semanas: 4, problema: "O comprador não conhece a reputação do fornecedor.", metrica: "consulta em 80% das compras", risco: "Dado de terceiros sem contrato", fora: "Nota pública" }],
    bugs: linhas(`
Convite expira antes de 48 horas | o convite vale as 48 horas | convidar às 22h | expira à meia-noite do dia seguinte | expira 48 horas depois
Certidão aprovada continua pendente na lista | a lista reflete a aprovação na hora | aprovar a certidão | a lista mostra Pendente até o dia seguinte | a lista mostra Aprovada
XML com mais de 100 itens é cortado | notas grandes entram inteiras | enviar um XML com 130 itens | só 100 aparecem | os 130 aparecem
Glosa arredonda o centavo para cima | a glosa bate com a nota | glosar 3 de 7 itens a R$ 33,33 | a glosa é R$ 100,00 | a glosa é R$ 99,99
Aviso de vencimento enviado em dobro | um aviso por certidão | ter dois usuários na empresa | cada um recebe dois avisos | cada um recebe um
Previsão de pagamento cai no feriado | a data é sempre dia útil | programar para um feriado | a previsão mostra o feriado | a previsão mostra o próximo dia útil
Ordenação por valor trata o número como texto | a lista ordena pelo valor | ordenar as notas por valor | 900 aparece acima de 1.000 | 1.000 aparece acima de 900`),
    soltas: linhas(`
Cadastrar a filial no mesmo acesso | a matriz cuida das filiais | uma matriz cadastrada | ela inclui o CNPJ da filial | a filial aparece no mesmo acesso
Mostrar o portal em inglês | o usuário escolhe o idioma | o idioma inglês | o usuário o escolhe | os rótulos aparecem em inglês`),
    sustentacao: linhas(`
BD | Carregar os 1.240 fornecedores do sistema antigo | trazer só os ativos, com a situação | carga em três lotes; 1.240 conferidos e 17 recusados por CNPJ inválido
AT | Listar os fornecedores com certidão a vencer em 60 dias | lista para a área de contratos | consulta entregue com 86 fornecedores
IN | Liberar o acesso à consulta da Receita em homologação | a chamada é bloqueada pelo firewall | regra liberada; consulta testada com 3 CNPJs
AT | Conferir o saldo de um pedido contestado | o fornecedor diz que o saldo está errado | duas notas canceladas não devolviam o saldo; virou bug
IM | Acompanhar a implantação da release 1 | subir e habilitar os 50 fornecedores do piloto | implantação feita; 50 acessos conferidos
OP | Reenviar a rotina de vencimentos que não rodou | a rotina de domingo falhou | rodada na segunda; 12 avisos enviados
BD | Conferir as contas bancárias sem dígito | contas antigas sem o dígito verificador | 31 de 54 contas conferidas com o banco
AT | Extrair as glosas do trimestre por comprador | planilha para a auditoria | —`),
    ata: { epico: 1, assunto: "Critérios da habilitação", regra: "a certidão vale até o fim do dia do vencimento", decisao: "Fornecedor suspenso termina o que já entregou, mas não recebe pedido novo" },
    retro: linhas(`
O cadastro pelo CNPJ impressionou o cliente | Duas fatias esperaram o firewall | Pedir os acessos na moldagem do épico | Incluir os acessos no pitch
A carga dos fornecedores saiu sem retrabalho | A consulta à Receita caiu e parou os testes | Simular a Receita nos testes | Criar o simulador da consulta
A habilitação automática passou de primeira | Três MRs grandes demais para revisar | MR com menos de 400 linhas | Avisar no MR acima de 400 linhas
O histórico ajudou a auditoria já na review | O time esqueceu o cenário da rotina rodada duas vezes | Cenário de repetição em toda rotina | Incluir o caso no modelo de ficha
A nota pelo XML eliminou a digitação | O almoxarifado não estava na review | Convidar quem usa a tela | Chamar o almoxarifado para as próximas
O contador de saldo ficou simples de entender | O arredondamento apareceu só no aceite | Exemplo com centavos nos cenários | Rever os cenários de valor
A reserva do atendimento cobriu a implantação | A release 1 tomou um dia de cada pessoa | Reservar a semana da implantação | Marcar a implantação no planejamento
A remessa conferida deu segurança ao financeiro | O arquivo de teste do banco chegou tarde | Pedir os arquivos do banco com 3 semanas | Combinar o calendário com o banco`),
  },
  {
    pasta: "kanban-aberto", modo: "kanban", escopo: "aberto", sigla: "cob", nome: "Cobrança e Boletos", semente: 37,
    descricao: "Serviço de cobrança de uma rede de escolas: emite boletos, baixa pagamentos e negocia atrasos.",
    produto: "Escopo aberto em fluxo contínuo: sem sprint, sem review e sem retrospectiva. O que importa é a vazão por semana e o tempo de cada item.",
    vazao: [1, 0, 1, 2, 2, 3, 1, 3, 2, 3, 2, 2, 4, 2, 2, 3, 0], fimR2: 5, aPartirDe: 4, stack: "C# 13, .NET 9, Vue 3, SQL Server 2022",
    equipe: ["Marina Rocha", "Nelson Brito", "Olívia Castro", "Paulo Serra", "Quésia Ramos", "Rafael Luz"], cliente: "Sônia Meireles",
    releases: ["emitir e baixar o boleto sem intervenção manual", "reduzir a inadimplência com aviso e negociação", "receber por Pix", "fechar o mês sem planilha"],
    glossario: linhas(`
Título | Valor a receber de um responsável, com vencimento | boleto, fatura
Baixa | Registro do pagamento de um título | quitação
Nosso número | Identificador do boleto no banco | código do boleto
Régua de cobrança | Sequência de avisos antes e depois do vencimento | cadência`),
    adr: ["Baixa idempotente pelo identificador do banco", "O banco reenvia o arquivo de retorno quando há dúvida.", "Gravar o identificador do lançamento do banco com restrição de unicidade e ignorar o que já entrou.", "Reprocessar um arquivo é sempre seguro."],
    epicos: [
      { titulo: "Emissão do boleto", tag: "boleto", semanas: 5, problema: "Os boletos são emitidos no site do banco, um a um: 4 dias por mês de duas pessoas.", metrica: "emissão do mês em menos de 1 hora", risco: "Homologação com o banco", fora: "Carnê impresso", fatias: linhas(`
Gerar o título da mensalidade | a mensalidade do mês nasce sozinha | um aluno com mensalidade de R$ 900,00 | a geração do mês roda | o título de R$ 900,00 vence no dia 10
Registrar o boleto no banco | o boleto já nasce registrado | um título em aberto | o registro é enviado | o banco devolve o nosso número | Chamada ao banco tem tempo limite e nova tentativa com espera crescente
Enviar o boleto por e-mail | o responsável recebe o boleto no e-mail | um boleto registrado | o envio roda | o e-mail traz o PDF e a linha digitável
Emitir a segunda via | o responsável tira a segunda via sozinho | um boleto vencido há 5 dias | ele pede a segunda via | o novo boleto traz multa e juros
Aplicar o desconto de irmãos | o segundo filho sai com 10% de desconto | dois irmãos matriculados | a geração do mês roda | o título do segundo tem 10% de desconto
Cancelar o boleto do aluno transferido | quem sai não recebe cobrança | um aluno transferido no dia 5 | a transferência é registrada | os boletos futuros são cancelados no banco
Agrupar os filhos num boleto só | a família paga uma vez | dois irmãos com a opção marcada | a geração do mês roda | um boleto traz as duas mensalidades
Alterar o vencimento preferido | o responsável escolhe o dia | o vencimento no dia 10 | ele escolhe o dia 20 | os próximos títulos vencem no dia 20 | Mudança de data vale só para título ainda não registrado no banco`) },
      { titulo: "Baixa dos pagamentos", tag: "baixa", semanas: 5, problema: "A baixa é manual e atrasa 3 dias: famílias em dia recebem cobrança.", metrica: "baixa no mesmo dia do crédito", risco: "Arquivo de retorno reenviado", fora: "Pagamento em cartão", fatias: linhas(`
Ler o arquivo de retorno do banco | os pagamentos entram pelo arquivo | um retorno com 150 pagamentos | a leitura roda | 150 títulos passam a Pagos
Ignorar o pagamento já baixado | reprocessar não duplica | um retorno já lido | ele é lido de novo | nenhuma baixa nova é criada | Toda leitura de arquivo pode ser repetida sem criar registro novo
Tratar o pagamento a menor | a diferença vira título | um título de R$ 900,00 pago com R$ 850,00 | a baixa roda | um título de R$ 50,00 é criado
Devolver o pagamento em dobro | o valor a mais vira crédito | um título pago duas vezes | a segunda baixa roda | o responsável fica com crédito de R$ 900,00
Baixar manualmente com justificativa | o caixa registra o que não veio pelo banco | um pagamento no balcão | o caixa baixa com justificativa | o título fica Pago com o nome de quem baixou
Avisar o responsável do pagamento recebido | a família sabe que o pagamento entrou | um título pago hoje | a baixa roda | o e-mail de confirmação é enviado
Conciliar o crédito com o extrato | o financeiro confere sem planilha | 150 baixas no dia | o financeiro abre a conciliação | o total das baixas bate com o do extrato
Listar os pagamentos sem título | nada recebido fica perdido | um pagamento com nosso número desconhecido | a leitura roda | ele aparece na lista de não identificados | O que não casa vai para uma lista com dono, nunca só para o log`) },
      { titulo: "Régua de cobrança", tag: "regua", semanas: 6, problema: "O primeiro contato com o devedor acontece, em média, 40 dias depois do vencimento.", metrica: "primeiro contato em até 3 dias", risco: "Bloqueio por excesso de mensagens", fora: "Ligação automática", fatias: linhas(`
Lembrar três dias antes do vencimento | menos gente esquece | um título que vence em 3 dias | a régua roda | o lembrete é enviado
Avisar no dia seguinte ao vencimento | o atraso é percebido cedo | um título vencido ontem | a régua roda | o aviso com a segunda via é enviado
Parar a régua quando o título é pago | quem pagou não é cobrado | um título pago hoje cedo | a régua roda à tarde | nenhum aviso é enviado | Antes de cobrar, reler a situação do título na hora do envio
Configurar os passos da régua | cada escola define a sua | uma régua com 4 passos | o financeiro inclui o quinto | os títulos novos seguem os 5 passos
Enviar o aviso por SMS | quem não lê e-mail é avisado | um responsável sem e-mail | a régua roda | o SMS é enviado
Respeitar o horário de envio | ninguém recebe aviso de madrugada | um aviso gerado às 23h | a régua roda | o envio fica para as 8h | Horário de envio usa o fuso da escola, nunca o do servidor
Suspender a régua por acordo | quem negociou não é cobrado | um título com acordo ativo | a régua roda | nenhum aviso é enviado
Mostrar o que já foi enviado ao responsável | o atendente responde com o histórico | um responsável com 3 avisos | o atendente abre o cadastro | os 3 avisos aparecem com a data e o canal`) },
      { titulo: "Negociação do atraso", tag: "negociacao", semanas: 5, problema: "A negociação é feita por telefone e anotada em caderno: 35% dos acordos não são cumpridos.", metrica: "acordos cumpridos sobem de 65% para 85%", risco: "Desconto fora da política", fora: "Cobrança judicial", fatias: linhas(`
Simular o parcelamento do atraso | o responsável vê as condições antes de aceitar | uma dívida de R$ 1.800,00 | ele simula 3 parcelas | a tela mostra 3 parcelas de R$ 600,00
Fechar o acordo pelo portal | o acordo sai sem telefonema | uma simulação de 3 parcelas | ele aceita | os títulos antigos são trocados pelos 3 novos
Limitar o desconto pela política | nenhum desconto passa do teto | a política com teto de 10% dos juros | o atendente tenta 15% | o sistema recusa e mostra o teto
Quebrar o acordo não pago | a dívida original volta | uma parcela vencida há 10 dias | a rotina roda | o acordo é quebrado e o saldo original volta | Troca de títulos guarda o vínculo com os originais, para desfazer sem conta manual
Enviar os boletos do acordo | as parcelas chegam no mesmo dia | um acordo fechado hoje | o envio roda | os 3 boletos vão por e-mail
Pedir aprovação do desconto especial | o caso fora da política tem dono | um desconto de 20% dos juros | o atendente pede aprovação | o gestor recebe o pedido
Acompanhar os acordos em aberto | o gestor vê o que está em risco | 12 acordos ativos | ele abre a lista | os que têm parcela vencida aparecem primeiro
Renegociar um acordo quebrado | há uma segunda chance | um acordo quebrado | o responsável simula de novo | só é aceita uma renegociação
Imprimir o termo do acordo | a escola guarda o termo | um acordo fechado | o atendente imprime | o termo traz as parcelas e as datas
Medir os acordos cumpridos | o gestor sabe se a política funciona | 20 acordos encerrados, 17 cumpridos | ele abre o indicador | aparece 85%`) },
      { titulo: "Recebimento por Pix", tag: "pix", semanas: 6, problema: "Metade das famílias pede para pagar por Pix.", metrica: "40% dos pagamentos por Pix", risco: "Tarifa por transação", fora: "Pix parcelado" },
      { titulo: "Fechamento mensal", tag: "fechamento", semanas: 5, problema: "O fechamento leva 6 dias e 11 planilhas.", metrica: "fechamento em 1 dia", risco: "Lançamentos retroativos", fora: "Contabilidade fiscal" },
      { titulo: "Cartão de crédito recorrente", tag: "cartao", semanas: 6, problema: "Algumas famílias pedem débito automático no cartão.", metrica: "10% das famílias no cartão", risco: "Custo da adquirente", fora: "Parcelamento no cartão" }],
    bugs: linhas(`
Juros calculados sobre o valor com desconto | os juros usam o valor cheio | tirar a segunda via de um título com desconto | os juros incidem no valor com desconto | os juros incidem no valor cheio
Boleto com o nome do aluno no lugar do pagador | o pagador sai certo | registrar o boleto de um menor | o pagador é o aluno | o pagador é o responsável
Lembrete enviado para boleto cancelado | quem foi cancelado não recebe aviso | cancelar um boleto e rodar a régua | o lembrete é enviado | nada é enviado
Retorno do banco com linha em branco para a leitura | a linha em branco é ignorada | ler um arquivo com linha em branco no fim | a leitura para com erro | a leitura termina
Conciliação soma o estorno como crédito | o estorno diminui o total | estornar um pagamento de R$ 900,00 | o total sobe R$ 900,00 | o total desce R$ 900,00
Parcela do acordo perde um centavo na divisão | a soma das parcelas bate com a dívida | dividir R$ 100,00 em 3 | três parcelas de R$ 33,33 | a última é de R$ 33,34
Busca por nome não acha com acento | a busca ignora o acento | buscar "Jose" | nada aparece | aparece "José"`),
    soltas: linhas(`
Escolher o canal do aviso | o responsável decide como ser avisado | os canais e-mail e SMS | ele escolhe só SMS | os avisos vão só por SMS
Bloquear a rematrícula do devedor | quem deve não rematricula | um título vencido há 90 dias | a família rematricula | o sistema recusa`),
    sustentacao: linhas(`
OP | Reprocessar o retorno do feriado | o arquivo de segunda não foi lido | arquivo reprocessado; 63 baixas, nenhuma repetida
AT | Extrair os títulos em atraso por escola | lista para a reunião dos diretores | consulta entregue com o total por escola
BD | Corrigir o vencimento de 24 títulos importados | dia e mês trocados na importação | script aplicado; 24 linhas conferidas antes e depois
IN | Renovar a credencial do banco | a credencial vence no fim do mês | renovada e testada em homologação e produção
AT | Explicar o crédito de uma família | a família não reconhece o crédito | pagamento em dobro no mês anterior; resposta enviada
OP | Reenviar os boletos devolvidos pelo servidor de e-mail | 45 e-mails voltaram | domínio corrigido e 45 reenviados
AT | Levantar os acordos quebrados do semestre | números para rever a política | consulta pronta; falta separar por escola
IM | Preparar a entrada de duas escolas novas | cadastrar as escolas e as réguas | —`),
    ata: { epico: 2, assunto: "Passos da régua", regra: "a régua envia no máximo um aviso por dia para a mesma família", decisao: "Aviso por SMS só depois do segundo e-mail sem leitura" },
  },
  {
    pasta: "kanban-fechado", modo: "kanban", escopo: "fechado", sigla: "fol", nome: "Nova Folha de Ponto", semente: 53,
    meta: "desligar o sistema de ponto antigo", prazoEm: 74,
    vazaoInicial: 1.8, precedencias: "2:1 3:1 4:1 5:1 6:1 7:1 8:3 10:9 11:9 12:10,11 13:9 14:11 15:10 16:14 17:8,11 18:17 19:17 20:17 21:20 22:17 23:4,22 24:23 25:5 27:22 28:26 29:26 30:26 31:25,28 32:31 33:6 34:26 35:20 36:35,31 37:35,27 38:36,37 39:32,38 40:38 41:4 42:41,21 43:42 44:34 45:40,43,44 46:45 47:46",
    descricao: "Troca do sistema legado de ponto eletrônico de um hospital por um novo, com o legado desligado no fim.",
    produto: "Escopo fechado em fluxo contínuo: o legado sai do ar na data da última release. A tela Entregas mostra o burn-up até a data.",
    vazao: [1, 2, 1, 3, 2, 2, 0, 3, 2, 3, 1, 3, 2, 2, 3, 2, 1], fimR2: 2, stack: "Python 3.13, Django 5, HTMX, PostgreSQL 16",
    equipe: ["Sara Viana", "Tiago Moura", "Úrsula Campos", "Vítor Leal", "Wanda Freitas", "Xavier Pinto"], cliente: "Yara Bastos",
    releases: ["registrar e tratar o ponto no sistema novo", "calcular as horas igual ao legado, ou melhor", "pagar a folha com os dados do novo", "desligar o legado"],
    glossario: linhas(`
Marcação | Registro de entrada ou saída no relógio | batida, picada
Escala | Sequência de dias de trabalho e folga do empregado | turno
Banco de horas | Saldo de horas a compensar | horas extras
Paridade | Mesmo resultado que o legado para a mesma entrada | equivalência`),
    adr: ["Cálculo como função pura sobre o dia", "O legado calcula no banco, e ninguém consegue repetir um resultado.", "Calcular cada dia com uma função que recebe marcações, escala e regras e devolve as horas.", "O mesmo cálculo roda na comparação com o legado e na folha."],
    epicos: [
      { titulo: "Coleta das marcações", tag: "marcacao", semanas: 5, problema: "O legado perde marcações quando o relógio fica sem rede: 300 ajustes manuais por mês.", metrica: "ajustes por perda caem de 300 para 20 por mês", risco: "Relógios de três fabricantes", fora: "Marcação por celular", fatias: linhas(`
Receber as marcações do relógio | a marcação chega em segundos | um relógio em rede | o empregado marca às 07:02 | a marcação de 07:02 aparece no dia
Guardar a marcação feita sem rede | nada se perde na queda | um relógio sem rede com 12 marcações | a rede volta | as 12 marcações entram com a hora original | Hora da marcação é sempre a do relógio, nunca a da chegada
Ignorar a marcação repetida | duas marcações seguidas contam uma | uma marcação às 07:02 | o empregado marca de novo às 07:03 | só a de 07:02 vale
Importar as marcações do legado | o histórico vem junto | 24 meses de marcações | a importação roda | a contagem por mês é igual à do legado
Consultar as marcações do dia | o empregado confere as suas | quatro marcações no dia | ele abre o dia | as quatro aparecem em ordem
Alertar o relógio parado | a manutenção chega antes da reclamação | um relógio sem enviar há 2 horas | a verificação roda | a equipe de infraestrutura é avisada
Marcar a origem de cada registro | a auditoria sabe de onde veio | uma marcação do relógio 14 | o auditor abre o registro | a origem Relógio 14 aparece
Fechar o dia do turno da noite | o plantão que vira o dia fica junto | um plantão das 19:00 às 07:00 | o dia é fechado | as duas marcações ficam no dia da entrada | Turno que passa da meia-noite pertence ao dia da entrada em todo cálculo`) },
      { titulo: "Escalas de trabalho", tag: "escala", semanas: 5, problema: "O legado só conhece 9 escalas, e o hospital usa 23: o resto é ajuste manual.", metrica: "todas as 23 escalas cadastradas", risco: "Escalas combinadas só de boca", fora: "Montagem automática da escala", fatias: linhas(`
Cadastrar a escala semanal | a escala comum entra em um minuto | segunda a sexta, das 8h às 17h | o RH cadastra | a escala mostra 40 horas por semana
Cadastrar a escala de plantão | o 12 por 36 deixa de ser ajuste | a escala 12 por 36 | o RH cadastra com a data de início | os dias de plantão do mês aparecem certos
Vincular o empregado à escala | cada um tem a sua escala por período | um empregado na escala A | o RH troca para a B a partir do dia 15 | até o dia 14 vale a A | Vínculo com período guarda início e fim, e nunca sobrescreve o anterior
Trocar o plantão entre colegas | a troca fica registrada | dois plantonistas | eles pedem a troca e a chefia aprova | os dias trocam nos dois
Cadastrar os feriados por unidade | o feriado municipal vale só onde é feriado | duas unidades em cidades diferentes | o RH cadastra o feriado de uma | o dia é feriado só nela
Mostrar a escala do mês para a equipe | a equipe confere antes de começar | 18 pessoas na UTI | a chefia abre janeiro | as 18 aparecem com os dias de trabalho
Recusar a escala sem o descanso mínimo | ninguém trabalha sem 11 horas de descanso | um plantão até as 7h | a chefia marca outro às 13h | o sistema recusa e cita as 11 horas
Copiar a escala do mês anterior | a chefia não monta tudo de novo | a escala de dezembro | ela copia para janeiro | janeiro nasce com a sequência continuada | Cópia de escala continua o ciclo, nunca repete as datas`) },
      { titulo: "Cálculo das horas", tag: "calculo", semanas: 6, problema: "O cálculo do legado tem 41 exceções no código, e o RH refaz 6% à mão.", metrica: "paridade de 99,5% com o legado, com as diferenças explicadas", risco: "Regra que só existe no código do legado", fora: "Cálculo de férias", fatias: linhas(`
Calcular as horas do dia normal | o dia comum sai sem ajuste | marcações 08:00, 12:00, 13:00 e 17:00 | o dia é calculado | o resultado é 8 horas
Aplicar a tolerância de dez minutos | o pequeno atraso não gera desconto | entrada às 08:07 na escala das 08:00 | o dia é calculado | não há atraso
Calcular o adicional noturno | a hora noturna vale 52 minutos e 30 segundos | trabalho das 22:00 às 05:00 | o dia é calculado | são 8 horas noturnas | Conta de horas em segundos inteiros, com o arredondamento só no fim
Separar a hora extra por percentual | cada faixa cai na sua verba | 3 horas extras num dia útil | o dia é calculado | 2 horas a 50% e 1 hora a 100%
Lançar no banco de horas | o saldo muda no fechamento do dia | saldo de 10 horas e 2 extras no dia | o dia é fechado | o saldo passa a 12 horas
Descontar a falta sem justificativa | a falta aparece com o motivo | um dia de escala sem marcação | o dia é calculado | a falta é de 8 horas
Comparar o cálculo com o legado | as diferenças aparecem por dia | 30 dias de 1.100 empregados | a comparação roda | cada diferença mostra os dois valores e a regra | Diferença com o legado só se fecha com a explicação escrita, nunca com ajuste na conta
Recalcular o período alterado | a correção vale para trás | uma escala corrigida no dia 3 | o recálculo roda | os dias desde o 3 têm o valor novo`) },
      { titulo: "Ajustes e aprovações", tag: "ajuste", semanas: 5, problema: "O ajuste é um formulário em papel com três assinaturas e leva 9 dias.", metrica: "ajuste aprovado em até 2 dias", risco: "Chefias sem acesso ao sistema", fora: "Aprovação por aplicativo", fatias: linhas(`
Pedir o ajuste da marcação esquecida | o empregado pede pelo sistema | um dia com três marcações | ele pede a quarta com o motivo | o pedido vai para a chefia
Aprovar o ajuste pela chefia | a chefia decide em um clique | um pedido pendente | a chefia aprova | o dia é recalculado com a marcação nova
Anexar o atestado | o atestado abona o dia | um dia com falta | o empregado anexa o atestado | a falta fica Aguardando o RH
Delegar a aprovação nas férias | ninguém espera a chefia voltar | uma chefia em férias | ela delega a um substituto | os pedidos vão para o substituto | Delegação tem data de fim obrigatória
Avisar o pedido parado há dois dias | o pedido não envelhece | um pedido pendente há 2 dias | a rotina roda | a chefia recebe o aviso
Recusar com justificativa | o empregado sabe o motivo | um pedido pendente | a chefia recusa com o texto | o empregado vê a justificativa
Fechar o mês sem pendência | a folha não sai com pedido aberto | 4 pedidos pendentes | o RH fecha o mês | o sistema recusa e lista os 4
Reabrir o mês fechado | a correção tardia deixa rastro | um mês fechado | o RH reabre com o motivo | a reabertura fica no histórico
Ajustar em lote a queda do relógio | um problema do relógio vira um ajuste só | 60 pessoas sem a marcação das 7h | o RH ajusta em lote | as 60 ganham a marcação
Mostrar os ajustes por setor | o RH vê onde o processo falha | 200 ajustes no mês | ele abre o resumo | os setores aparecem do maior para o menor`) },
      { titulo: "Integração com a folha de pagamento", tag: "folha", semanas: 6, problema: "O arquivo da folha é montado à mão, com 2 dias de conferência.", metrica: "arquivo aceito na primeira carga", risco: "Leiaute da folha sem documentação", fora: "Cálculo do salário", fatias: linhas(`
Mapear os eventos da folha | cada hora vai para a rubrica certa | a hora extra de 50% | o RH a liga à rubrica 1050 | o arquivo usa a rubrica 1050 | M
Enviar as horas do mês à folha | o arquivo sai sem montagem à mão | um mês fechado com 2.300 servidores | o RH gera o arquivo | ele traz 2.300 registros e o total confere | G
Enviar as faltas e os atestados | o desconto sai na folha certa | uma falta e um atestado no mês | o arquivo é gerado | só a falta vai como desconto | M
Conferir o total com a folha antiga | a diferença aparece antes da carga | os totais dos dois sistemas | o RH abre a conferência | as diferenças aparecem por servidor | M
Reenviar o mês corrigido | a correção não duplica pagamento | um mês já enviado | o RH reenvia com 3 correções | a folha recebe só as 3 diferenças | M
Rodar dois meses em paralelo | a troca só acontece com os totais iguais | novembro e dezembro nos dois sistemas | os meses fecham | a diferença fica abaixo de 0,5% | G`) },
      { titulo: "Desligamento do legado", tag: "desligamento", semanas: 4, problema: "O contrato do legado custa R$ 28 mil por mês.", metrica: "contrato encerrado na data", risco: "Consulta ao histórico depois do desligamento", fora: "Migração das imagens digitalizadas", fatias: linhas(`
Migrar o histórico de cinco anos | a consulta antiga continua possível | as marcações de 2021 a 2026 no legado | a carga roda | a quantidade por ano confere com a do legado | G
Migrar os saldos do banco de horas | ninguém perde hora na troca | um servidor com saldo de 12 horas | a carga roda | ele começa no novo com 12 horas | M
Comparar os saldos migrados | a diferença é tratada antes da virada | os saldos dos dois sistemas | o RH abre a comparação | os servidores com diferença aparecem primeiro | M
Treinar as chefias | a chefia aprova sem ajuda | uma chefia sem acesso ao novo sistema | ela conclui o treino | o acesso de aprovação é liberado | P
Virar a primeira unidade | o erro aparece numa unidade só | a unidade Ambulatório | a virada é feita | as marcações dela entram só no novo | M
Virar as demais unidades | o hospital inteiro usa o novo | 14 unidades ainda no legado | a virada é feita | nenhuma marcação nova entra no legado | G
Desligar o sistema antigo | o contrato do legado termina | todas as unidades no novo há 30 dias | o acesso ao legado é encerrado | a consulta ao histórico continua no novo | P`) },
      { titulo: "Reconhecimento facial no relógio", tag: "facial", semanas: 8, problema: "Há suspeita de marcação por terceiros.", metrica: "nenhuma marcação por terceiros", risco: "Tratamento de dado biométrico", fora: "Controle de acesso às portas" }],
    bugs: linhas(`
Marcação às 00:00 cai no dia errado | a meia-noite fica no dia certo | marcar exatamente às 00:00 | cai no dia anterior | cai no dia que começa
Escala 12 por 36 perde o dia 31 | o ciclo atravessa o mês | gerar janeiro e fevereiro | o ciclo recomeça no dia 1º | o ciclo continua
Tolerância aplicada duas vezes no dia | a tolerância é do dia inteiro | atrasar 7 minutos de manhã e à tarde | nenhum atraso | 14 minutos de atraso
Importação ignora o empregado sem matrícula nova | todos os empregados vêm | importar quem mudou de matrícula | 12 pessoas ficam de fora | as 12 aparecem com a matrícula nova
Saldo do banco de horas negativo aparece positivo | o sinal aparece | ter saldo de 3 horas a dever | a tela mostra 3:00 | a tela mostra -3:00
Dia trocado conta como falta | a troca aprovada vale no cálculo | trocar o plantão e calcular | falta para quem trocou | nenhuma falta
Nome social não aparece na escala | a escala usa o nome social | cadastrar o nome social | a escala mostra o nome civil | a escala mostra o nome social`),
    soltas: linhas(`
Assinar o espelho de ponto | o empregado assina todo mês | um espelho fechado | ele assina | a assinatura fica com data e hora
Integrar o ponto com a catraca | a catraca vira conferência | uma entrada na catraca | o dia é conferido | a diferença aparece`),
    sustentacao: linhas(`
BD | Conferir a carga das 23 escalas | comparar o cadastro com a lista do RH | 23 escalas conferidas; 2 corrigidas pelo RH
IN | Liberar a rede dos relógios do bloco C | 4 relógios sem comunicação | portas liberadas; os 4 enviando
AT | Extrair as marcações de um setor para a auditoria | período de 90 dias, sem nome | planilha entregue pela matrícula
OP | Reprocessar o domingo do relógio 14 | o relógio enviou tudo com a data errada | 88 marcações corrigidas pelo registro de origem
AT | Explicar a diferença de 12 minutos no cálculo | o RH achou diferença em um plantão | a hora noturna reduzida explica; resposta enviada
IM | Treinar as chefias do bloco A | 14 chefias antes da entrada do bloco | treinamento feito com 14 pessoas
BD | Comparar o saldo do banco de horas com o legado | todos os empregados do bloco A | 310 de 420 saldos conferidos
AT | Levantar quem ainda usa o formulário em papel | lista por setor | —`),
    ata: { epico: 2, assunto: "Tolerância e hora noturna", regra: "a tolerância é de 10 minutos por dia, somando todas as marcações", decisao: "A diferença a favor do empregado não é corrigida para trás" },
  },
];
