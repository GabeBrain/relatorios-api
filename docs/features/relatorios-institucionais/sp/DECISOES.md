# Decisões e pontos abertos — SP

## 09/12/2026 — Recuperação mensal pontual e divergência cadastral do 78 — Lucas com Codex

Campo mensal ausente pode ser recuperado na rota individual documentada, somente com identidade e fotografia compatíveis e conciliação municipal preservada. Nunca inferir vendas por estoque, `sold` acumulado ou campos de bruto/distratos. Falta também na rota individual, recusa de acesso ou conflito mantêm o bloqueio. Comparação cadastral de capacidade passa a divergência explícita quando o histórico está completo e coerente; divergência histórica ou falta de tipologia continua lacuna. Isso refina o estado parcial adicionado na reabertura anterior, sem alterar a capacidade histórica. [Contrato, evidências e limites](RECUPERACAO_FLUXOS_E_CAPACIDADES_2026-12-09.md).

## 09/12/2026 — Reabertura após nova geração — Lucas com Codex

Histórico no lançamento precede classificação/capacidade cadastral; capacidades incluem status Ativo explícito no fechamento mesmo sem estoque. Não altera preços nem oferta final. Exclusão de plantas pelo contrato de preços não é falta de fonte; cenário Standard declara denominador elegível e unidades excluídas. Divergência entre capacidades fica parcial no 78. Fluxos ausentes no 39/51 seguem bloqueados com identidade do registro. [Escopo, regras e limites](REABERTURA_OUTUBRO_2026-12-09.md).

## 08/12/2026 — VGV do slide 78 pelo ticket da linha — Codex/Lucas

Os dois prints enviados por Lucas comprovam outra fórmula no quadro de
referência: VGV = ticket da linha arredondado a reais inteiros × unidades;
apresentação em R$ mil. Os 24 valores monetários são reproduzidos exatamente.
Total recalculado com ticket geral, não soma dos VGVs dos padrões. Aplicado
`rounded-ticket-times-units-v1`, mantendo a valoração anterior por tipologia na
auditoria. Substitui exclusivamente a valoração de 78; capacidades históricas,
vendido = capacidade − oferta, fluxos e demais slides permanecem preservados.
[Prova numérica, diferença de 3.819 unidades e fontes](SLIDE_78_2026-12-08.md).

Lucas pediu priorizar retornos prontos do Geobrain. Preservado o VGV do estoque
municipal recebido, sem recompor pela média. O contrato consultado não documenta
o quadro completo de capacidades/vendas acumuladas; API online retornou 403.
Não declarar inexistência de outro endpoint nem substituir acumuladas por vendas
mensais. Capacidade cadastral e fotografias/tipologias históricas são comparadas
no novo diagnóstico, sem escolher um candidato só porque coincide com o print.

**INCC:** Lucas encaminhou confirmação do Lovable: GET implantado HTTP 200 em
08/12/2026 19:40:52 UTC, índices outubro/novembro e hash do XLSX conferidos.
Implantação comprovada pelo retorno encaminhado; não foi consulta independente
do agente. A nova média de outubro foi observada no print de Lucas: R$ 15.959/m².

## 08/12/2026 — INCC automático e preços pelo contrato Dashboard/FIERGS — Codex/Lucas

Lucas autorizou aplicar, commitar e publicar estas correções para conferir a média
apontada pela **gestora**, que também reproduziu no dashboard: R$ 15.959/m² em
outubro/2026. Esse valor é referência de conferência, nunca constante de cálculo.

Novas gerações usam `geobrain-market-v1` nos preços detalhados dos slides 53–59,
61–64 e nos preços dos empreendimentos/quadros derivados: plantas Padrão com
estoque positivo, excluindo Futuro. Ticket = `Σ(qty × price) / Σqty`;
m² = `Σ(qty × price) / Σ(qty × private_area)`. O peso é a capacidade histórica
`qty` das plantas elegíveis, não o estoque restante. Área e valor vêm da mesma
planta. Não se usa `price_private_area` para substituir essa razão. Tipo,
quantidade, preço ou área ausentes impedem apresentar o cálculo como completo.
Mantidos escopo, identidades, filtros históricos, recortes MCMV/MAP, conciliação
e políticas de cobertura; a consulta municipal permanece na auditoria. Não há
nova coleta de empreendimentos. Agregados antigos sem marcador de método mantêm
o tratamento legado e não são reclassificados como se tivessem sido recalculados.
Esta decisão substitui a ponderação de preços de 03/12 nas novas gerações.
Fortaleza, Secovi e FIERGS mantêm seus motores e políticas existentes.

INCC: snapshot SP reconferido contra o XLSX oficial, 71 meses de jan/2021 a
nov/2026, com download/data/hash atuais e proveniência anterior preservada.
Quando falta a base selecionada, a geração consulta a função pública `incc-di`,
que descobre o download atual na página fixa SindusconPR/FGV e valida o histórico
completo. Cache de uma hora. Registra índices e proveniência na auditoria;
retificações oficiais são aceitas com a nova origem. Não extrapola mês ainda não
publicado nem usa silenciosamente outra base. Erro preserva unidades e bloqueia
somente os quadros dependentes; repetir recupera índice e dinheiro, preservando
os demais resultados e a coleta compartilhada. Loading existente reutilizado.

**Implantação:** a função está preparada no repositório; publicação no Lovable
Cloud e resposta do endpoint implantado não foram observadas. [Texto e conferência
de publicação](PUBLICACAO_INCC_DI_2026-12-08.md). Nova geração real out/2026 ainda
necessária para confirmar R$ 15.959 e os demais apontamentos da gestora.

## 03/12/2026 — detalhado prioritário nos preços 53/55/57 e meses crescentes — Codex/Lucas

Lucas determinou priorizar o detalhado após analisar o diagnóstico trimestral `sp-3T2026-2026-09-diagnostico.json`, gerado em 03/12 às 19:32:40Z: slides 53 (média geral), 55 (1 dormitório sem MCMV) e 57 (2 dormitórios sem MCMV), com 13 preços calculados e sete períodos de 3T2023 a 1T2025 marcados parciais por diferença de estoque municipal × detalhado. Exemplo: setembro/2023, 84.625 × 84.601, delta 24. Arquivo do usuário somente lido; SHA256 `d259748358d6851a2021ae3dba6295387eef64b08d2dfa849a389f5be60dfbc2`.

**Contrato vigente:** para esses três gráficos, preço ponderado pelo estoque positivo do detalhado; média geral usa a série detalhada inteira mesmo se houver média municipal, sem misturar métodos por ponto. Divergência de totais ou distribuição municipal, por si só, não torna preço parcial nem suprime variações. Comparações, totais brutos/positivos, deltas e cobertura por mês/padrão ficam em `numericAudit.details.priceSourceAudit`; a diferença continua nas ressalvas. Esta decisão substitui a exigência de conciliação municipal para essas três séries, inclusive a política histórica de parcial por sobrecontagem de 12/11. Aplica-se à edição mensal e trimestral; não muda preços municipais por dormitório/padrão nem guardas de áreas, mapas e composição do estoque.

Fotografias realmente ausentes, conflitos, escopo/padrão desconhecido, estoque ausente e preço/área inválidos continuam impeditivos ou parciais conforme a cobertura. Negativos históricos preservados na auditoria não recebem peso na média da oferta positiva; estoque negativo no fechamento continua bloqueando o preço dessa fotografia. O JSON antigo não é reclassificado automaticamente: validar nova geração após publicação.

Lucas também confirmou a ordem visual do seletor mensal: janeiro no topo, dezembro no fim quando disponível; hoje termina em novembro. A seleção inicial continua sendo o último mês disponível. Apenas a ordem dos itens dentro do ano mudou.

**Terminologia:** Geobrain é masculino, confirmado por Lucas: textos de preços e Insights passam a “pelo Geobrain”. Convenção registrada no Design System.

## 03/12/2026 — edição mensal preservando a trimestral — Codex/Lucas

Lucas confirmou processamento mensal e trimestral, solicitando adicionar a mensal. Referência de maio/2026 encontrada e baixada do Drive, com séries mensais de 25 pontos, acumulados móveis de 37 e preços com 13 meses. [Contrato, evidências e limites](MENSAL_2026-12-03.md). Seleção mensal é um mês exato, não parcial do trimestre: vendas/lançamentos/rankings do mês, oferta/preços no fechamento e comparação anual do mesmo mês. Escoamento mantém 12 meses nas duas edições. Trimestral permanece padrão, com janelas e estrutura atuais. Estrutura institucional atual de 85 posições preservada; o arquivo mensal de 80 posições fundamenta os gráficos sem substituir a apresentação institucional atual.

## 03/12/2026 — escoamento do slide 46 confirmado — Codex/Lucas

Lucas transmitiu a confirmação do responsável pela análise: “pegamos o estoque do mês em análise e dividimos pela média de vendas dos últimos 12 meses”. Contrato: estoque do fechamento ÷ (soma das vendas líquidas dos 12 meses encerrados nesse mês ÷ 12), por padrão e para o mercado. A janela é a mesma para edição mensal e trimestral; não se usa a média apenas do trimestre. Lucas também confirmou a leitura do original de arredondar ao inteiro mais próximo. Valor sem arredondamento, janela e denominador ficam na auditoria.

Implementação reutiliza a série municipal de vendas já coletada e validada, conservando suas observações mensais por padrão. Exige os 12 meses completos e sem duplicatas; ausência não é zero, vendas negativas observadas permanecem na soma e média não positiva não produz estimativa. Histórico incompleto mostra “—” no escoamento, preservando os demais indicadores. Confirmação metodológica não homologa automaticamente as quantidades da API ou as diferenças entre versões do PPTX original identificadas na [investigação](INVESTIGACAO_ESCOAMENTO_2026-11-11.md). Não há nova coleta ou regra nos outros motores.

## 12/11/2026 — amostra histórica observada e manchetes

Permitir média da amostra histórica com divergência de estoque, inclusive sobrecontagem, desde que os registros usados tenham campos válidos e não haja conflito de identidade. Identificar parcial em amarelo, preservar o motivo e omitir variações envolvendo parcial. Estoques negativos sem projeção comprovada, dados inválidos e fechamento mantêm bloqueios. Nenhum valor antigo vira dado novo. Isso substitui a exigência de soma observada menor ou igual à municipal para apresentar amostra histórica, sem alterar reconciliação de área/IVV/fechamento. Objetivo de reproduzir13períodos completos e método do analista continua aberto; a parcial não significa homologação. Manchetes destacam fatos do recorte, com liderança somente acima de50% e verbos de avanço/recuo conforme sinal observado, sem alegar recordes.

## 12/11/2026 — preços: fonte disponível por recorte e método identificado

[Diagnóstico real e contrato](DIAGNOSTICO_PRECOS_2026-11-12.md). JSON do usuário comprova sete linhas anônimas na consulta geral e categorias 1/2/3/4 na Tipologia. Sem média municipal única, recuperar a série geral granular inteira e a linha geral conferida, identificando o método e preservando lacunas; barras por padrão continuam municipais e são identificadas separadamente. Não recompor total por médias dos padrões ou interpolar pontos. Grupo 4 significa quatro, somente 4+ explícito significa quatro ou mais. Quadros 63/64 usam o cálculo granular completo, mantendo mesmo universo para total/MCMV/MAP. Esta decisão substitui o apagamento dos cartões e a exclusividade da média municipal descritos em 11/11; não homologa a equivalência com o relatório manual.

## 11/11/2026 — fonte municipal dos preços

[Contrato e limites](CORRECAO_FONTE_PRECOS_2026-11-11.md). Nova geração usa observações `medium-prices`/`medium-prices-meter` por competência/grupo, separadas do cálculo por estoque. Total geral exige observação explícita, sem média dos padrões; resposta sem agrupamento ainda não validada autenticada. Série municipal não depende de conciliação granular. Séries sem MCMV conservam método granular candidato; MCMV/MAP nos cards municipais fica indisponível até comprovar o cruzamento equivalente, preservando o granular na auditoria. Esta decisão substitui a exclusividade do cálculo granular descrita nas entradas antigas; não homologa pesos/metodologia da API nem seus valores reais. Escoamento preservado até retorno do analista.

## 11/11/2026 — correções do analista

Aplicar o MD pelo conteúdo, pois a numeração diverge do PPTX anotado. [Entrega e limites](CORRECOES_ANALISTA_2026-11-11.md). Com saldo municipal positivo e reconciliado, a participação líquida por bairro é válida mesmo com bairros negativos: conservar sinais e eventuais percentuais acima de100%. Base não positiva segue sem percentual; total/mês continuam impeditivos em divergência. Esta decisão substitui a guarda anterior que suprimia todas as participações quando qualquer bairro era negativo.

Tahoma deve alcançar texto antes incorporado às artes, mantendo logos/QR/screenshots ilustrativos. Sumário40px corresponde a30pt no exportador. Retratos usam bytes originais e densidade efetiva, sem alegar HD onde a referência não fornece detalhe. Escoamento permanece em meses e adiado pelo usuário. Preço geral do manual não é reproduzido pela ponderação unitária de seus agregados por padrão; confirmar método/universo antes de alterar a fórmula ou preencher histórico sem cobertura.

## 04/11/2026 — fechamento dos bloqueios do checklist (4)

Usuário pediu corrigir todos os slides pendentes. O checklist real de03/11 registra51 bloqueado por124044×124045 em março/2026,78 por preço ausente54845/73369/junho e53–59 parciais. Aplicar [política atualizada](TRATAMENTO_FONTE_2026-11-03.md): tentar soma assinada e, apenas com conciliação municipal exata, projetar oferta não negativa no modelo derivado; manter valores originais auditáveis. Em78, capacidade/oferta válidas permitem contagens; preço ausente torna somente valores monetários dependentes e seus totais indisponíveis, com checklist parcial. Não preencher preço zero nem usar total monetário subestimado. Jun2023/64094 continua lacuna real; artes institucionais continuam referências editoriais. Implementação local validada, não aceite da fonte ou publicação observada.

## 03/11/2026 — correção no consumidor solicitada pelo usuário

Usuário pediu implementar a correção, após o diagnóstico e material da fonte. Aplicar [tratamento declarado de estoque, amostra histórica e VGV](TRATAMENTO_FONTE_2026-11-03.md): preservar estoque negativo informado na conciliação/contagem, sem peso na média de oferta positiva; admitir médias históricas da amostra observada identificadas como parciais, sem variações comparativas; calcular vendido/VGV vendido da fotografia por capacidade menos oferta válidas, preservando sold original na auditoria. Não alterar fontes/fluxos mensais, preencher faltantes ou remover guardas de integridade/precisão. Esta versão substitui as proibições anteriores dessas três operações exclusivamente neste relatório. Nota dos slides, checklist e JSON declaram origem/qualidade/método; origem e homologação continuam pendentes, sem condicionar essa implementação a contato externo.

## 03/11/2026 — diagnóstico de capacidade/VGV e preservação de valores negativos

Checklist real após v2:68disponíveis/7parciais/2bloqueados/8referências. Revisão do78 confirma que a tabela usa capacidade, vendido acumulado e oferta, portanto conserva a guarda adotada qty=sold+estoque e a exigência de valores válidos. Agora mensagem identifica empreendimento/tipologia/mês, campos ausentes/negativos, diferença da identidade e falta de preço; somas inseguras têm motivo distinto. Ocorrências do fechamento entram em sourceDiagnostics, com limite de exemplos preservado. Estoque e sold negativos são mantidos na observação para diagnóstico, mas continuam explicitamente rejeitados onde inválidos; nenhuma conversão para0 ou reconstrução.

Resposta v2 já fornecida contém87999/jun2026 com sold negativos nas tipologias150368/150369/150370. Diferenças10/11/6 coincidem com distractions10/11/6; sold_in_period=0 e gross_sales=distractions nessas linhas. Coincidência não confirma causa: solicitar contrato de sold/qty e tratamento de distratos antes de mudar a identidade ou declarar erro na origem. [Casos e perguntas para encaminhamento humano](PENDENCIAS_FONTE_2T2026_2026-11-03.md). Nenhuma mensagem enviada ou API alterada.

## 03/11/2026 — históricos detalhados pela API v2, sem migração municipal presumida

Usuário testou no Postman `POST https://app.geobrain.com.br/public-api/v2/building-with-history-internal`, rota já usada pelo Dashboard. Primeira página recebida:100empreendimentos, total5.229/53páginas;1.458históricos com pattern/estagio_empreendimento preenchidos. Nenhum dos três IDs investigados está nessa página. Contrato confirmado para iniciar a adaptação, não prova de correção dos dados antigos ou cobertura integral real.

SP passa a usar essa rota apenas em `fetchSpBuildingRecords(...,'building-with-history')`, por POST sem corpo, filtros city/type/per_page/page na query e Bearer da sessão existente via httpRequest. Sem uf adicional não confirmado no teste; validação da resposta continua exigindo SãoPaulo/SP/Vertical. Contagem cadastral `/building` e séries municipais mantêm suas rotas atuais: o histórico individual não substitui automaticamente endpoints temporais municipais. Pergunta do usuário sobre migrar tudo resulta em pendência de mapear/validar equivalentes, sem presumir contratos v2 desconhecidos.

Preservar paginação completa, total/IDs estáveis, deduplicação/conflitos, três páginas concorrentes, cancelamento, timeout60s, duas tentativas transitórias e cache privado só em memória. Retry-After da v2 não é cortado em3s. Proveniência marca `building-with-history-internal-v2`. Permissão401/403 e falha de conexão têm mensagem controlada visível; não cair silenciosamente para v1. Demais guardas e fórmulas permanecem independentes.

Testes reais fornecidos antes confirmaram estoque−1 em26686/tipologia33487 atémai2026 (junho0), lacuna de64094 emjun2023 e ausência de estágio dedicado em9498. A primeira página v2 não resolve esses casos por evidência. Coleta completa autenticada no navegador e novo checklist continuam necessários.

## 03/11/2026 — padrão e estágio da fotografia histórica, diagnósticos por registro

Checklist real2T2026 do usuário:59 disponíveis,9 parciais,9 bloqueados e8 referências. Slide64 mostra gerais por dormitório, mas MCMV/MAP indisponíveis. Investigação encontrou SP usando sempre `building.standard`; outros consumidores do repo já reconhecem `typologies_history[].pattern`. Agora preferir padrão da observação mensal, aceitando cadastro legado apenas quando o campo mensal não foi informado. Padrão explícito desconhecido não vira padrão cadastral. Vale para detalhamentos e controle de padrão do ranking39; não altera os endpoints ou a regra municipal de MCMV.

Estágio construtivo: preferir `estagio_empreendimento` da mesma fotografia. `building_status` só serve como compatibilidade quando o campo dedicado está ausente e contém estágio reconhecível. Ativo/Esgotado não representam Planta/Construção/Pronto. Não inferir por data de entrega, estoque ou tempo de venda. Esta decisão substitui a indicação anterior de usar exclusivamente `building_status` nos76/77. Se o campo dedicado está presente mas inválido, não encobrir com o legado.

Ausências continuam impeditivas: mensagens identificam empreendimento, tipologia e competência para estoque/preço/estágio; lacuna histórica identifica empreendimento/mês. Checklist parcial inclui a primeira lacuna; `sourceDiagnostics` aditivo no JSON v1 resume competências, contagem de ocorrências e até5 exemplos por mês, sem histórico bruto, nomes, coordenadas ou credenciais. Não transforma nulo em zero nem reconstrói estoque por diferença. Mapas70/71 não presumem um único padrão quando tipologias do mesmo empreendimento têm padrões distintos; isso não impede tabelas agregadas que continuam corretas por tipologia.

Limite: o histórico real33693 anteriormente recebido não possui `pattern` ou `estagio_empreendimento`; a compatibilidade preserva sua leitura. Não há prova de que todas as respostas reais atuais tragam esses campos ou de que isso explique todas as divergências do usuário. Reteste necessário; não migrar de endpoint silenciosamente ou declarar fonte corrigida.

## 03/11/2026 — guardas de detalhamento limitadas à dimensão utilizada

Varredura solicitada pelo usuário após39 identificou igualdade por padrão na validação comum de estoque, propagada indevidamente a médias gerais, dormitórios, coortes e mapas. Separar total/integridade de padrão, segmento e Econômico/MCMV. Preservar guardas da classificação apenas no resultado dependente; médias e categorias comprovadas permanecem disponíveis. Tabela51 exige Econômico nos fluxos e estoque de abertura/final, sem vetos por outros padrões ou por classificação do estoque intermediário não apresentado. Diferenças ficam explícitas na página e no checklist/JSON; não removem conferências entre snapshots da mesma fonte. [Matriz dos85 slides, decisões e evidências](REVISAO_GUARDAS_DIMENSIONAIS_2026-11-03.md). Esta decisão substitui a exigência genérica de todos os padrões nos detalhamentos, preservando integridade, total, cobertura e guardas específicas. Automação geral continua adiada.

## 03/11/2026 — ranking por bairro não depende da distribuição por padrão

Reteste do usuário: históricos e municipal totalizam38.658 vendas; diagnóstico não acusa diferenças mensais, somente as sete margens por padrão (+190,+409,-1626,+1,+14,-148,+1160, soma0). Isso demonstra redistribuição entre padrões nos dois conjuntos, sem comprovar causa ou reclassificação histórica. A exigência de igualdade por padrão no slide39 era excessiva: sua dimensão é bairro, com denominador municipal total.

Manter bloqueios de identidade, conflito, valores, escopo, localização dos movimentos, cobertura e igualdade do total trimestral e de cada mês. Diferenças somente por padrão tornam-se ressalva explícita na página e no motivo do checklist/JSON do39, mantendo os valores completos e assinados. Ranking segue disponível; não há rateio, normalização de vendas ou alteração da fonte. Nota do slide declara apenas total e meses reconciliados. Outros slides e suas guardas por padrão permanecem independentes. Esta decisão substitui a exigência anterior de igualdade por padrão exclusivamente no ranking de bairros; automação geral continua adiada.

## 03/11/2026 — divergência do ranking identificada por comparação

Após a validação dos cadastros, novo print indica bloqueio na reconciliação. O print não contém números suficientes para determinar sua causa. O diagnóstico passa a mostrar todas as divergências: total do trimestre, margem de cada mês e margem de cada padrão, com soma dos empreendimentos, total municipal e diferença assinada em unidades. Compara `sold_in_period` com `liquid_sales`; mês e padrão são margens independentes, não um cruzamento mês/padrão. Nenhuma fórmula, tolerância ou guarda alterada; não atribuir a diferença automaticamente a distratos ou à API. Ranking permanece bloqueado até reconciliação. Automação geral continua adiada.

## 03/11/2026 — bairro condicionado ao movimento comprovado do período

Resposta individual fornecida pelo usuário para33693 confirmou bairro vazio e vendas mensais explicitamente0 emabr/mai/jun2026, com tipologia42611 identificada e cobertura completa. O bloqueio anterior exigia bairro antes de examinar o movimento e era excessivo nesse caso. O status atual Esgotado, estoque0 e vendido acumulado280 não são usados para presumir ausência de venda passada.

Regra geral do39: validar escopo/data/padrão, históricos, identidade, deduplicação/conflitos e valores; exigir cobertura de todos os meses elegíveis. Sem bairro, só dispensar localização se cada observação for0 e cada tipologia identificada no período cobrir todos os meses elegíveis. Valores positivos ou negativos, mesmo com soma trimestral/mensal0, continuam exigindo bairro. Histórico ausente/incompleto nunca vira0. O registro é validado e contabilizado em `verifiedZeroWithoutNeighborhood`; não cria bairro fictício nem participa de um Top10 de contribuições nulas. Totais por mês/padrão/cidade permanecem obrigatoriamente iguais ao municipal.

Aplica-se a qualquer ID/trimestre, sem exceção fixa para33693. Slide informa quantos cadastros sem bairro tiveram zero comprovado; cidade inteiramente zerada pode ter ranking vazio e participação indisponível. Não altera o25 de lançamentos, as demais fórmulas ou a automação adiada. Corrige o cálculo/validação, sem preencher o bairro ausente na API.

## 03/11/2026 — ano/trimestre dinâmicos e histórico por janelas

Usuário relatou falha das três séries históricas no2T2026 e pediu funcionamento geral, com Ano e Trimestre separados e virada automática para2027. O print comprova o sintoma, mas não informa HTTP/timeout/contrato; não atribuir a causa original ao limite de páginas sem evidência real.

- **Período:** campos Ano e Trimestre, de2021 até o trimestre corrente no calendário de SãoPaulo. Ano novo entra automaticamente; padrão inicial é o último trimestre concluído, sem `3T2026` fixo. Ao trocar ano, preservar o número do trimestre se disponível; caso contrário, usar o último disponível desse ano. Troca invalida consultas/cache/resultados anteriores; trimestres futuros não são oferecidos. Ausência de dados não vira zero.
- **Histórico:** dividir a janela completa em anos civis sem lacunas/sobreposição; cada trecho preserva cidade/UF/Vertical/Padrão e pagina integralmente. Até84 registros por ano completo (12meses×7padrões), teto de páginas derivado desse universo, não seis páginas para todos os anos. Recusar excesso, página vazia prematura, metadados instáveis e competência fora do trecho. `links.next` não substitui filtros. Somente o conjunto completo segue para os mesmos validadores/reconciliações, sem exportar resultado parcial silencioso.
- **Cobertura geral:** começo cobre17 trimestres,37 pontos móveis, comparativos de12meses e a série anual desde2021. Estoque acrescenta a fotografia de abertura do primeiro trimestre; fluxos não recebem esse mês desnecessário. Exemplo1T2025: estoque começa dez/2020 e fluxos jan/2021, evitando exigir INCC de um mês que só serve ao estoque. Datas finais respeitam o último mês municipal disponível, inclusive parciais.
- **Transporte/diagnóstico:** consulta histórica por janela com timeout40s, até duas tentativas transitórias e `Retry-After` respeitado sem corte em3s. Autorização, limite429, timeout, conexão, HTTP e contrato têm mensagens controladas, com janela afetada. A tela mantém esses motivos; corpo do provedor, token e erros inesperados não são expostos. Cancelamento preserva os dados municipais e retry continua independente por série.
- **Limites:** partição anual e remoção de constantes corrigem fragilidades reproduzíveis, mas não comprovam a causa do incidente no token do usuário. A tentativa de observar a sessão por Computer Use não iniciou por falha do runtime; nenhuma credencial extraída ou nova consulta real de mercado. Necessário retestar autenticado. Competências futuras dependem da API e de índices INCC disponíveis; o snapshot ainda termina emset/2026.

## 30/10/2026 — disponibilidade por geração e preparação do ensaio

O checklist das85 posições deriva do mesmo modelo usado nos slides. Seus estados são Disponível (conteúdo conferível), Com lacunas (pontos/recortes preservados com ausência explícita), Aguardando fonte (consulta ainda não realizada), Fonte indisponível (falha/validação impeditiva) e Referência editorial (oito artes com edição preservada). Não constitui aprovação do analista nem substitui conferência real. Comparativo anual tem dependência própria; ausência de INCC não bloqueia unidades. Sem chave cartográfica ou coordenadas completas, o mapa não é declarado integralmente disponível.

Detalhamentos podem ser solicitados por botão após consultas leves, além da abertura do slide. Mesmos registros em memória, mesma invalidação/cancelamento e nenhum endpoint novo. Checklist JSON contém somente trimestre/mês/origem/situação dos slides e marcadores explícitos de não exportação/não homologação; nunca token ou históricos individuais. Conteúdo de revisão permanece fora das artes. Notas institucionais também aparecem dentro da ampliação. [Varredura e roteiro de teste](REVISAO_PARA_TESTES_2026-10-30.md). Exportação integral permanece etapa separada.

## 29/10/2026 — lote final de 28 posições

Pedido explícito: fazer os 28 restantes de uma vez, preservando as 85 posições do original. Implementados 63/64, 66–80; destaques 9–11; institucionais 3–5/7/82–85. Referências visuais originais inspecionadas. Os critérios abaixo seguem a delegação do usuário para decidir com base no relatório anterior e revisar com o analista depois.

- **63/64:** ticket e preço privativo por m² nas tipologias de exatamente 1/2/3/4 dormitórios, ponderados por estoque positivo na fotografia conferida. MCMV = Econômico; MAP = todos os demais padrões, coerente com a igualdade entre os valores MAP da referência e os recortes sem MCMV anteriores. Não presumir classificação legal pelo ticket. Sem preço/área válido, a medição dependente fica indisponível; sem dormitórios, não publicar média de amostra incompleta. Valores nominais, sem aplicar INCC novamente.
- **66/69/72/73:** coortes pela data original de lançamento (até ano−3, ano−2, ano−1, ano atual), sete padrões e dormitórios 1/2/3/4+, preservando resíduos Studio/0 e não informado. Matriz com 12 faixas contínuas de área privativa; sem arredondar valores para mudar de faixa. Totais confrontados com estoque municipal por padrão. A menção a R$400–500 mil no69 descreve oferta em empreendimentos cujo ticket médio está nesse intervalo, conforme cenário da referência; não atesta elegibilidade ou regra vigente da faixa4. Não classificar empreendimento apenas pela metragem/preço.
- **76/77:** gráficos da referência são composição por estágio, apesar do título mencionar tempo médio. Usar apenas `building_status` declarado na tipologia da fotografia: Planta, Construção e Pronto; não inferir por idade ou `time_on_sale`. Oferta lançada aqui é capacidade observada (`qty`) no universo da fotografia, separada de lançamentos do trimestre; oferta final é estoque. Ausência de estágio/quantidade bloqueia só a composição afetada.
- **78:** capacidade, vendas acumuladas (`sold`) e estoque da mesma fotografia. Exigir `qty = sold + typology_stock`, quantidades inteiras não negativas e preço válido para capacidade positiva. Não reconstruir vendas acumuladas pela diferença. VGV nominal = soma de unidades × preço corrente de cada tipologia; unidade visual R$mil. VGV lançado/vendido da fotografia não equivale aos fluxos monetários municipais por período corrigidos pelo INCC. Limites numéricos impedem médias/somas não finitas ou imprecisas.
- **Mapas67/68,70/71,74/75,79/80:** empreendimentos com estoque positivo, agregados pelas tipologias atuais, coordenadas declaradas no cadastro e fotografia reconciliada. Pares ampla/aproximação usam mesma classificação: estoque com cortes20/50/100/200/2000, sete padrões, preço/m² com cortes8/10/15/25/100mil, VGV em quantis locais do mês. Sem preço, ponto cinza e cobertura explícita. Sem coordenadas, não inventar posição; mostrar projetos e unidades geocodificados e quantidade visível na aproximação. Validação geográfica é envelope brasileiro, não geofence municipal; o cadastro já exige SãoPaulo/SP e coordenadas mal cadastradas ainda precisam revisão. Coordenadas coincidentes são separadas somente no desenho e indicadas no tooltip. Reutiliza apenas primitivas cartográficas do Panorama, sem modificar seu motor; Mapbox com atribuição, BrainLoadingState `field`, erro de tiles explícito e alternativa sem base quando não há chave.
- **Destaques9–11:** textos recalculados a partir das séries municipais e do cadastro já carregados. MCMV mantém classificação do padrão; negativos são preservados. Só afirmar maior volume quando superar estritamente os demais 36 pontos móveis, qualificando que é a janela consultada, sem afirmar recorde histórico completo.
- **Institucionais3–5/7/82–85:** reproduções das artes da edição original2T2026, incluindo pessoas, contatos e números institucionais. Perfil territorial7 conserva junho2026. Nota externa identifica a edição; não apresentar esses valores como atualização observada. Oito assets com hash/proveniência em `assets/institutional-sources.json`. Confirmar atualidade com responsável editorial antes do aceite/exportação.
- **Desempenho/escopo:** nenhum novo endpoint de negócio ou coleta por mapa. Os17 analíticos reutilizam os históricos privados em memória e as validações do lote anterior, com descarte a cada geração/escopo/token. As85 posições têm renderizador, mas dado ausente continua explícito e não é substituído por zero. Exportação integral, revisão autenticada e homologação não são entregues por este lote. Secovi/FIERGS, Corretor e ÁreaQuanti preservados.

## 29/10/2026 — quarto lote: 51, 53–59, 61 e 62

Dez conteúdos nas posições originais. 52 e 60 são divisórias já existentes e permanecem em seu lugar. Usuário autorizou seguir lotes e delegou julgamento coerente com o original quando a documentação fosse vaga. Referências visuais dos dez slides inspecionadas; métodos abaixo são decisões de implementação sujeitas à revisão do analista.

- **Coleta compartilhada:** os históricos completos usados no39 também alimentam áreas/preços. Primeira abertura de39 ou deste lote inicia uma coleta, após consultas leves; navegação entre esses slides reutiliza os registros em memória. Nenhum histórico bruto/token é persistido no relatório ou localStorage. Nova geração, escopo ou token descartam o cache e invalidam resultados antigos. Retry explícito de atualização refaz a fonte; recuperação da série municipal de estoque apenas revalida registros em memória. Controller, tempo, BrainLoadingState e cancelamento abrangem coleta e processamento local, que cede o event loop a cada20empreendimentos. Fonte/API/limites do coletor anterior preservados.
- **Identidade e tempo:** empreendimento/tipologia/mês; duplicatas equivalentes contadas uma vez e conflitos impedem a fotografia afetada. Exigir São Paulo/SP/Vertical, data e padrão reconhecidos, identidade e histórico de cada empreendimento elegível na competência. Raiz antiga não limita histórico mais novo; registros futuros não entram. Campos desconhecidos/ausentes não viram zero. Cobertura por fotografia é confrontada com estoque municipal por padrão, sem aceitar média de amostra incompleta. Falta de uma fotografia deixa só os pontos dependentes indisponíveis.
- **Preços nominais:** universo de unidades em oferta final (`typology_stock > 0`), ponderado pela quantidade em estoque, sem substituição por unidades lançadas. Ticket = Σ(estoque×preço)/Σestoque. R$/m² = Σ(estoque×preço privativo por m²)/Σestoque; usar a medição `price_private_area` válida ou, se não informada, preço/área privativa válida. Exigir área privativa positiva; não usar área pública nem preço zero/ausente como gratuito. Ticket e R$/m² são independentes: ausência de área não retira ticket válido, e preço unitário ausente não impede a tabela de unidades. Média geral sai diretamente de todas as unidades, nunca da média simples dos sete padrões.
- **53–59:**13fotografias trimestrais, mais anterior para variação do primeiro ponto. Final de cada trimestre, com último mês municipal no atual parcial; sem INCC. Média geral e recortes exatos1/2/3/4dormitórios;55/57 excluem somente Econômico (MCMV confirmado), sem inferir programa por área/preço. Dormitórios não informados impedem recortes que dependem deles; não unir4com4+ silenciosamente. Variação entre pontos válidos consecutivos, sem ligar comparação sobre lacuna. Destaque anual compara o mesmo mês do ano anterior, inclusive na parcial.
- **61/62:**ticket emR$mil e preço privativo emR$/m² no mês disponível. Ordem do original: Compacto, Econômico, Standard, Médio, Médio-Alto, Alto, Luxo. Linha geral usa o universo inteiro e fica indisponível quando faltar medição necessária; outros padrões válidos continuam visíveis. Estoque zero não ganha peso nem preço presumido.
- **51:**oferta inicial na fotografia anterior à janela, oferta final no mês disponível, vendas mensais `sold_in_period` e lançamentos pela quantidade `qty` observada no mês da `release_date`, sem usar quantidade atual/futura ou diferença de estoques. Conferir abertura/fechamento e fluxos municipais, inclusive fluxos por mês/padrão.14faixas do original: menores de35 e35–<40 separadas em MCMV/DPA; depois40–<45,45–<50,50–<60,60–<70,70–<85,85–<100,100–<151,151–<201,201–<251 e≥251. Sem arredondar área ou deixar intervalos decimais sem classe. DPA = todos os padrões exceto Econômico. IVV = vendas/(oferta inicial+lançamentos)×100; base não positiva fica indisponível. Vendas negativas preservadas e participação das vendas omitida quando houver faixa negativa. Estoques e lançamentos não negativos com zero explícito; balanços/reclassificações não são usados para inventar fluxos.

Não usar endpoint de médias sem pesos comprovados para obter média geral ou recorte sem MCMV. Não importar regras de preço/capacidade do FIERGS como política SP. Falta de preço afeta preço, falta de área afeta cruzamento, e demais dados municipais continuam acessíveis. Campos/coverage reais e metodologia ainda precisam de validação autenticada; as fontes de QA são sintéticas.

## 29/10/2026 — terceiro lote: originais 39–44, 46–48 e 50

O usuário autorizou seguir o próximo lote e, na rodada anterior, delegou decisões metodológicas coerentes com o original quando o apoio fosse vago. Dez conteúdos preparados nas posições originais, sem renumerar ou inserir complementos. Divisórias 45/49 permanecem em seu lugar.

- **39, bairros:** coleta `GET /public-api/building-with-history` somente ao abrir o slide, depois das operações leves; não reintroduzir a coleta pesada na geração municipal. Reutiliza paginação/identidade do coletor SP e primitivas do Panorama, sem mudar políticas Secovi/FIERGS. Limite de 100 páginas, 100 registros/página, até três requisições simultâneas, duas tentativas transitórias e cancelamento próprio. Exige cobertura de IDs distintos e metadados estáveis; falha/cancelamento preserva os outros slides. Sem filtros históricos inventados nem exclusão de status. A série raiz do empreendimento não limita os meses da tipologia.
- **Vendas por bairro:** soma somente `sold_in_period` em tipologias identificadas nos meses municipais. Identidade empreendimento/tipologia/mês, duplicata equivalente contada uma vez, conflito bloqueado. Exige bairro, padrão, data, escopo e histórico em todos os meses elegíveis desde o lançamento; registro ausente não vira zero. Reconciliar contra vendas municipais por mês, padrão e total, sem usar acumulado `sold`, estoque atual ou diferença de estoques. Top 10 é numerador e cidade integral é denominador. Negativos preservados; com bairro negativo ou total não positivo, exibir quantidades e retirar percentuais.
- **40–44, VGV vendido:** reutiliza `sales` já coletada, sem nova chamada. Campo nominal `vgv_liquid_sales` em reais, leitura atual por mês/padrão reconciliada a um centavo; valores negativos permitidos. Correção mensal por INCC-DI antes da soma, base única no último mês municipal, igual ao VGL, MCMV e todos os anos. Curvas trimestrais/móveis, MCMV e participação anual. Anual com segmento negativo usa quadro em R$ milhões, sem área percentual. Snapshot DI até set/2026 mantém a regra de índice ausente bloquear apenas dinheiro.
- **46, oferta:** série `stock`, jan/2021 até mês disponível, até seis páginas de 100 com todos os meses/sete padrões e releitura do período atual. Curva usa a fotografia final de cada trimestre, nunca soma estoques. Trimestre atual parcial termina no mês disponível; variações anuais usam o mês equivalente. Escoamento por sete padrões e mercado = estoque final / (vendas líquidas da janela / número de meses disponíveis). Mostrar meses arredondados para cima; vendas não positivas deixam o prazo indisponível. No original 2T2026, 118.362 / (42.275 / 3) ≈ 8,4 meses, exibidos como 9; é evidência de coerência, não homologação geral da fórmula.
- **47/48:** comparação anual da fotografia final por tipologia/quatro segmentos. Tipologias dos dois anos já coletadas reconciliam agora também o estoque anterior com a série independente. Fonte de oferta fica independente do antigo botão de históricos curtos; falha dessa consulta não apaga os comparativos disponíveis.
- **50, IVV:** vendas líquidas trimestrais / (oferta inicial + lançamentos trimestrais) × 100. No original, 42.275 / (120.458 + 40.179) = 26,316…%, compatível com 26,3%. Parcial agrega somente meses disponíveis; nunca soma ou tira média dos IVVs mensais. Base não positiva fica indisponível; resultados negativos/acima de 100 não são truncados. Reutiliza as três séries independentes conferidas, sem nova chamada `/ivv`. Critério adotado sob a autorização de julgamento do usuário, sujeito à revisão do analista.

Oferta automática aguarda o cadastro básico terminar, para manter até seis requisições leves simultâneas. Bairros aguardam todas as operações leves, com até três requisições históricas simultâneas. Contagem básica continua em `/building`, sem história. Rota lazy, GeoApiScopeEngine e BrainLoadingState preservados. Metodologia de preços/áreas e os demais slides continuam fora deste lote.

## 29/10/2026 — segundo lote: 23–25 e 32–38; referência INCC recebida

**Decisão posterior do usuário nesta mesma entrega:** autorizado adotar o critério mais lógico com base no anterior e revisar após retorno dos analistas. Implementados também26–30: **base única no último mês municipal disponível**, igual em total/MCMV/anuais e em todos os anos comparados. Para3Tcompleto, set2026; parcial usa jul/ago. Mantida fórmula mensal da planilha, sem copiar suas bases diferentes ou índices divergentes. Participação anual30 usa VGL corrigido na mesma base. Critério é decisão de implementação autorizada, sujeito à revisão do analista; não é alegação de metodologia histórica homologada.

Índices DI da série histórica pública SindusconPR/FGV baixada29/10:69mesesjan2021–set2026, SHA256`45ed645cb08f2ed341dea646b7849d32cde930e5a9bcce680727cadb878fada2`, [download](https://sindusconpr.com.br/economia/indices-economicos/incc-di-fgv/incc-di-3/). Snapshot numérico/proveniência versionados em`incc-di.json`; bruto somente.local-inputs. Não é um sincronizador externo automático: novos índices exigem atualizar o snapshot. Ausência do mês-base ou de qualquer mês histórico bloqueia só VGL, sem usar índice anterior. Consulta municipal conserva valores nominais`vgv_release`; série longa deve coincidir por mês/padrão na releitura (tolerância1centavo). Valores nominais finitos/não negativos, zero explícito aceito; ausências/NaN/infinito e cobertura incompleta bloqueiam só moeda. Corrigir antes de somar, sem arredondar intermediários; renderizarR$milhões. Nenhuma chamada extra:26–30reutilizam releases já coletado. A confirmação posterior supera as notas de pendência INCC abaixo.

- Preservar as 85 posições. Dez conteúdos deste lote: 23/24 lançamentos por tipologia/segmento nos mesmos meses do ano anterior; 25 Top 10 bairros por unidades; 32–36 vendas trimestrais, móveis12meses, MCMV trimestral/móvel e participação anual; 37/38 vendas por tipologia/segmento em janela anual equivalente. Não inserir complementos nem preencher26–30 com valores nominais.
- Vendas reutilizam o motor de tendências com `liquid_sales`, incluindo negativos. Série municipal desdejan2021 até o mês conferido, até6páginas100, cobertura dos sete padrões por mês e releitura atual reconciliada. Percentuais de participação ficam indisponíveis com grupos negativos/base não positiva; anual usa quadro com sinais preservados em vez de área percentual enganosa.
- Comparativos por tipologia consultam as duas janelas por `Tipologia`; atual reconcilia meses/estoques/fluxos com município e anterior exige cobertura equivalente. Quando séries independentes chegam, os totais dos dois anos também devem coincidir. Não tratar grupo ausente como zero. Segmentos24/38 usam as séries longas já coletadas;48 mantém seu histórico próprio.
- Ranking25 reutiliza somente cadastro `/building` já completo/deduplicado. Filtra `release_date` pelos meses municipais, exige `total_units` inteiro não negativo e bairro em todos os lançamentos, soma igual ao total municipal. Top10 é numerador; denominador é a cidade inteira. Divergência bloqueia só ranking, preservando contagem. Sem equivalência inventada entre bairros.
- Consultas automáticas independentes após municipal, BrainLoadingState/tempo/cancelamento/retry próprios; troca de escopo invalida todas. Rota lazy e GeoApiScopeEngine preservados; motores Secovi/FIERGS não alterados. API importada uma vez dentro da feature lazy, evitando importações concorrentes dos mesmos métodos.
- Usuário confirmou **INCC-DI**, fonte [SindusconPR/FGV](https://sindusconpr.com.br/economia/indices-economicos/incc-di-fgv/), e forneceu planilha local para leitura. Fórmula observada: valor mensal × índice da base / índice do mês; soma posterior dos meses corrigidos. VGL/VGV usam INCC!D59 (abr2026); VGV MCMV usa D58 (mar2026). Divergência de índices observada: planilhaout2025=1219,407 versus página=1222,356; planilhaabr2026=1254,655 versus página=1259,652. INCC!C56 repetejan2025 apósdez2025. Não corrigir nem publicar a planilha; não copiar esses índices como série DI validada. Pergunta pendente: base única set2026 para nova geração. Até definição/integração, slides26–30 continuam pendentes.
- Busca anterior no Drive consultou modelos SP e Manual API Geobrain2, sem encontrar variante/base do INCC. Confirmação posterior do usuário supera essa lacuna documental; não é contrato de valores da API já corrigidos. Nenhuma escrita no Drive/Monday ou mensagem ao analista.

## 29/10/2026 — fidelidade à estrutura original e bloco de dez slides

- **Decisão explícita do usuário:** mesma estrutura do original. Fonte da ordem: inventário85slides já conferido no PPTX; `original-slides.ts` transcreve números/títulos, verificado por teste contra a navegação. Não acrescentar recortes complementares ao fluxo principal. Pendentes ocupam a posição original;85posições não significam85conteúdos prontos. Antiga contagem do “slide2” é13;2volta à apresentação. Não transferir numeração própria ao original.
- **13–17:** cadastro completo já lido para contagem, por ID/data. Reconstitui17trimestres e37pontos móveis de12meses; não é prova de fotografia cadastral passada. Padrão atual classifica recortes MCMV/participação2021–ano atual; desconhecido bloqueia somente recortes, preservando totais gerais. Nota visível de revisão de cobertura/classificação histórica. Nenhuma nova chamada de empreendimentos/históricos.
- **18–22:** fonte municipal `temporal-analysis-city/releases`, Padrão/Vertical/SP/SãoPaulo, janela jan/2021 até `throughMonth`; limite próprio6páginas100, sem alterar limite2das consultas curtas. Paginação estável/inteira, IDs de período×grupo únicos, lançamentos inteiros não negativos e sete padrões em todos os meses. Meses ausentes não são zero. Releitura atual coincide por mês e padrão com a baseline municipal; se divergir, não publicar essas curvas. Não usar `total_units` cadastral em lugar da série municipal.
- **Janelas:**17trimestres móveis terminam no escolhido; último pode parcial.37observações móveis incluem exatamente mês−11…mês; sequência anual usa pares consecutivos dos últimos quatro anos. Parcial trimestral compara primeiros1/2meses também nos anos antigos. Anuais desde2021, ano corrente até o mês disponível, denominador da cidade e soma dos quatro segmentos. Zero anterior não recebe percentual; ano sem lançamentos não recebe participação.
- **UX/visual:** capítulos, títulos e posições originais, artes existentes, curvas trimestrais/móveis e área empilhada anual. Sobreposições SVG não usam números antigos da arte. Série longa é operação independente com identidade Brain, cancelamento/retry e versão próprios; municipal/contagem/tipologia/históricos preservados ao terminar em ordens diferentes. Filtro/token/nova geração/unmount abortam resultados antigos. Sem cronograma/ETA fictício nem exportação/liberação metodológica automática.
- **Limites:** contrato/latência/cobertura real desde2021 ainda não observados pelo agente, e cadastro atual pode diferir de universo histórico. MCMV=Econômico segue regra SP já informada por Lucas, com vigência histórica explicitamente em revisão. Não inferir aceite de fonte ou equivalência integral ao relatório homologado do analista.

## 29/10/2026 — cadastro leve e contagem independente

- Após relato de15/52páginas em4:24, fonte da contagem passa a `GET https://geobrain.com.br/public-api/building`. Contrato local `src/assets/openapi/api-geobrain.json`: `BuildingResource` inclui `building_id`, `release_date`, `building_type`, `city`, `state`; filtros documentados de cidade/UF/tipo e paginação. Não contém `typologies_history`. Não usar filtros de lançamento não documentados, nem presumir igualdade do universo com a fonte interna antes de ensaio real. Fonte explícita `building`, sem fallback silencioso. Não se alterou a amostra municipal ou os motores Panorama.
- Primeira página estabelece total/última página; demais lotes têm até três requisições em paralelo e são drenados antes de retornar erro. Totais/páginas estáveis, cobertura de IDs, escopo/datas e duplicatas continuam protegidos, com retry e abort. Contagem segue IDs/data original nos mesmos meses municipais; zero somente com cobertura comprovada.
- Publica municipal antes da contagem. Controlador/versão próprios protegem a contagem; cancelamento preserva municipal, retry não repete séries. Nova geração/escopo/token/unmount invalidam respostas antigas. Atualizações funcionais preservam contagem, tipologias e históricos quando terminam em ordens diferentes. Reutiliza carregamento Brain `operation` para coleta que não bloqueia análise; overlay permanece nas operações municipais bloqueantes.
- A redução do volume e da dependência de espera é verificável no código/testes. Tempo real da API e cobertura do cadastro no token do usuário precisam de medição autenticada; não prometer ganho numérico nem fechamento oficial.

## 29/10/2026 — empreendimentos: coletor Panorama adaptado ao SP

- Fonte explícita: `POST https://app.geobrain.com.br/public-api/v2/building-with-history-internal`, `city=São Paulo`, `uf=SP`, `type=Vertical`, páginas de 100. Sem filtro de status ou fallback silencioso. Primitivas de contrato/paginação e conflito de IDs do Panorama reutilizadas, sem modificar políticas Secovi/FIERGS ou incluir horizontal.
- A consulta completa ocorre após as séries municipais. `release_date` classifica o mês do lançamento, cada ID conta uma vez; não somar tipologias nem usar `total_units`. Data da raiz não limita lançamentos. Todos os registros precisam ter território/tipo/data válidos. Cobertura exige total estável, todas as páginas e quantidade de IDs distintos igual ao total informado. Fonte vazia ou falha não vira zero.
- Total e mensal usam exatamente o início do trimestre até `throughMonth`. Um/dois meses continuam parcial; três, completo nas séries. Zero de lançamentos só após coleção não vazia inteiramente coberta. Erros preservam os totais municipais e deixam o slide 2 indisponível, com orientação para gerar novamente. Nova geração descarta resultado anterior; retry limitado, sem cache, progresso por página, overlay Brain com tempo real e cancelamento.
- O período determina disponibilidade municipal; não foi introduzida reconciliação artificial entre número de empreendimentos e unidades. Regras FIERGS de vendas/estoque/capacidade não se aplicam à contagem SP. Publicação/autenticação real e homologação integral precisam de evidência própria.

## 29/10/2026 — correção após respostas reais: séries determinam disponibilidade

**Estado vigente:** a geração consulta toda a janela selecionada nas três séries municipais e usa o prefixo consecutivo comum. Não limita setembro pelo `period` de uma amostra. Raiz antiga/ausente não define cobertura municipal; amostra permanece apenas para contexto territorial. Um/dois meses = parcial; três = trimestre completo nas séries, sem implicar fechamento oficial, reconciliação ou homologação. Se apenas algumas fontes avançam, a parcial explicita a diferença de cobertura. Lacunas intermediárias, fonte incompleta, valor inválido, duplicação e grupos incompatíveis continuam impeditivos.

**Balanço:** estoque anterior + lançamentos − vendas líquidas é diagnóstico, não identidade comprovada do contrato municipal. Diferenças totais e por grupo ficam visíveis, preservando os números da API; não atribuir o residual a distratos ou reclassificações sem prova. Históricos/tipologias mantêm as comparações mensais e dimensões do mesmo recorte; mudança no número da releitura continua impeditiva, mudança isolada na raiz não.

**Evidência do usuário:** consulta de 29/10: raiz agosto, séries com setembro; lançamentos7.825, vendas8.912, estoque agosto127.372 e setembro126.307, residual+22. Fixture agregada versionada em `__tests__/fixtures/sp-september-user-2026-10-29.json`. Não contém credenciais/dados individuais. Agente não executou consulta autenticada. Replay com outros meses antigos testa mecanismo, sem alegação de uma fotografia trimestral única.

**Validação:** 120 testes SP, tipos completos, lint dirigido e build aprovados. Diagnóstico `node scripts/diagnostics/sp-dynamic-closure.mjs`: quatro combinações1440/390 claro/escuro, raiz fixa agosto e série setembro, alerta22, dados preservados, carregamento lento/cancelamento/erro/vazio; zero errosJS e zero chamadas reais. Evidência local em `.local-inputs/relatorios-lucas/sp/dynamic-closure/`. Padrões reutilizados: GeoApiScopeEngine, BrainLoadingState overlay, Table/Alert/primitives Brain e rota lazy existente. Sem nova exceção de frontend.

**Ambiente/retomar:** main inicialmente limpa, único remote origin, fetch0/0 sobre97caa21. Git Codex Test; não atribuir essa identidade a Lucas. Mesma sessão Windows/PowerShell, sem credencial pessoal extraída. Revisão de código Secovi/FIERGS, sem alterar suas políticas/motores. Retestar no site após envio/publicação; slide2/granular, contrato líquido e homologação integral continuam pendentes. Esta decisão supera as exigências de raiz idêntica e balanço zero dos registros históricos abaixo.


## Vinte páginas e publicação por rota — 16/10/2026

Lucas solicitou mais 20 páginas possíveis e autorizou push/publicação, mantendo apenas a rota. Escolhidos 14 históricos por padrão original e seis quadros atuais por padrão/tipologia, reaproveitando fontes e artes existentes. Não inventar equivalências adicionais, fontes de preços, INCC, IVV ou coordenadas para atingir contagem. Menu lateral e busca global removem o acesso SP; rota lazy e autenticação existentes preservadas. Navegação do relatório tem rolagem limitada para acomodar 46 botões sem empurrar indefinidamente o canvas. Publicação só pode ser declarada após verificação do domínio; push e sincronização Git não bastam como evidência de runtime.

## Lote de 12 detalhes — autorizado em 16/10/2026

Lucas pediu lotes de 10–12 páginas. Escolhido detalhamento de três indicadores × quatro segmentos com dados já consultados, sem novos endpoints ou ampliação de janela. Páginas 15–26 são complementares no visual do modelo, não doze slides originais homologados. Classificação SP confirmada por Lucas aplicada aos dois anos, vigência histórica a revisar. Detalhes só são publicados após lote histórico reconciliado; agrupamento mensal deve somar totais municipais e seus acumulados devem reproduzir os segmentos. Estoque final não é soma; valores ausentes não viram zero, sinais negativos são preservados e base anterior não positiva não gera porcentagem. Reuso do gráfico histórico e canvas existentes, sem nova regra de UI global ou exportação.

## Lote de três históricos — autorizado em 16/10/2026

- Lucas pediu entregas por blocos e aprovou lançamentos/vendas/oferta juntos. A ação única substitui a ação visível isolada de lançamentos; páginas12/13/14 reutilizam artes18/32/46. Nenhuma série2022–2026, preço/INCC ou coleta granular incluída.
- Duas janelas, cada uma com uma amostra oficial de raiz e três séries por Padrão. Normalmente8requests; máximo2páginas/100linhas por série, até14requests antes dos retries já limitados. Preservar filtros/autorização e cancelamento, sem seguir URLs arbitrárias. Raiz diferente da consulta municipal interrompe antes de buscar as séries daquela janela.
- O fim solicitado da janela (`windowEnd`) é separado de `rootPeriod`. Para julho/agosto2025, a raiz observada continua2026-08; não fabricar uma raiz2025. Estoque começa no mês anterior para provar os balanços das duas janelas. Extras fora da janela, meses/grupos ausentes, duplicação, valores inválidos, universo diferente ou diferenças na releitura bloqueiam o lote todo.
- Reconciliar fluxos e estoque atual por mês e padrão com o baseline municipal e conferir ambos os anos. Publicar os três resultados na tela somente após todas as fontes e verificações; falha/retry retira os resultados anteriores do lote e mantém dados municipais. Troca de escopo/identidade/trimestre cancela e invalida tudo.
- Lançamentos/vendas: soma dos meses equivalentes. Oferta: fotografia do último mês, com curva mensal exibida separadamente. Vendas negativas preservadas; base anterior zero ou negativa mostra diferença absoluta e não calcula variação percentual. Esta política não altera Secovi/FIERGS.
- Validação do provedor histórico ainda depende da sessão pessoal. Toda base2025 de QA é fictícia; não interpretar os percentuais das capturas como mercado real.

## Primeira janela histórica de lançamentos — autorizada em 15/10, retomada16/10

- Comparar os mesmos meses nos dois anos: janela atual do trimestre até o mês conferido e os meses correspondentes do ano anterior. Não buscar2022–2026 para esta fatia nem comparar parcial com trimestre anterior completo.
- Reusar transporte curto SP: uma amostra de fechamento e duas janelas `releases`, `group_by=Padrão`, SP/São Paulo/Vertical; até100linhas ×2páginas por janela, retry limitado e cancelamento. URLs de paginação nunca substituem os filtros fixos. Vendas/estoque/históricos granulares não são consultados nessa ação.
- Antes de comparar, exigir raiz idêntica à consulta municipal, meses/grupos explícitos em ambos os anos, valores inteiros não negativos, cobertura completa e releitura atual igual por mês e agregado de padrão. Falha limpa o comparativo anterior, preservando o baseline municipal; trocar escopo/identidade/trimestre invalida tudo.
- Calcular variação pela soma da janela, não média das variações mensais. Se a base anterior for zero, manter diferença absoluta mas não calcular porcentagem. A comparação da API atual não comprova a mesma fotografia usada no PPT histórico.
- Arte do slide18 reaproveitada na página12, com anos/meses explícitos, legenda de duas séries e rótulos separados. Dados2025 de QA são inventados; somente o botão autenticado poderá fornecer observações históricas reais. Nenhuma regra de segmento é retroaplicada a este comparativo total.

## Classificação confirmada por Lucas — 15/10/2026

Lucas forneceu explicitamente a correspondência abaixo, substituindo a pendência anterior. Regra `sp-institucional-segmentos-v1`, específica do piloto SP/3T2026; não é uma regra geral de enquadramento legal em MCMV nem altera outros modelos.

| Segmento do PPT | Padrões da API |
|---|---|
| Compactos | Compacto |
| MCMV | Econômico |
| Médio Padrão | Standard, Médio, Médio-Alto |
| Luxo | Alto, Luxo |

Implementada em `segments.ts`, sobre a distribuição por Padrão já validada, sem nova consulta. Exige os sete padrões explícitos, sem desconhecidos/duplicados, valores inteiros válidos e igualdade dos três totais com o município. Venda negativa conserva sinal; estoque usa somente o fechamento. Divergências bloqueiam todos os valores por segmento. Nenhuma classificação foi aplicada às regras Secovi/FIERGS ou a recortes históricos ainda não validados.

## Segmentos — preparação autorizada em 15/10/2026

- Lucas informou que ainda não tem a regra de conversão dos sete padrões da API para quatro segmentos do PPT. Não foi localizada regra SP confirmada no repo; preços/nomes de padrões não comprovam enquadramento MCMV.
- Preparar artes 24/38/48 com aviso explícito, sem totais ou gráficos por segmento. Exibir separadamente os sete padrões originais com lançamentos/vendas acumulados e estoque final, aproveitando dados já validados da consulta municipal. Sem nova coleta, classificação padrão automática ou configuração de equivalências hipotéticas.
- Agregação preserva rótulos e período; compartilhada apenas dentro de SP com tipologias. Não alterar taxonomia ou políticas Secovi/FIERGS. Próximo depende de regra/fonte/vigência e validação de totais por segmento; se o recorte MCMV for granular, não prometer que um mapa simples de padrões resolva.

## Tipologias — implementação autorizada em 15/10/2026

- Reusar o transporte curto existente, optando por `group_by=Tipologia` somente na ação nova. Uma amostra para revalidar raiz, até duas páginas/100 linhas por fonte R/V/O, retry/cancelamento e escopo preservados. Nenhuma coleta automática na navegação dos slides.
- Liberar distribuições somente se meses, grupos explícitos, balanços e totais mensais/acumulados coincidirem com a conferência municipal por Padrão. Comparar estoque anterior e final; oferta por tipologia é apenas o último mês. Não preencher grupos ausentes com zero, não descartar studios/4+ nem reclassificar rótulos do provedor.
- Mudança de fechamento entre consultas exige nova conferência municipal. Falha de atualização retira a distribuição anterior e mantém apenas o baseline municipal; alteração de escopo/identidade/trimestre cancela e invalida resultados. Diferenças ficam disponíveis para inspeção.
- Gráficos usam artes dos slides 23/37/47 e uma distribuição parcial atual, sem coluna/percentuais do trimestre anterior inventados. Vendas negativas mantêm sinal; participação percentual só quando o total é positivo. Mais de 12 grupos ou rótulos acima de 40 caracteres bloqueiam o layout explicitamente.
- Testes e navegador usam distribuição inventada com totais municipais registrados, identificada como sintética nos arquivos de QA. Isso não comprova observações reais por tipologia; validar com a sessão pessoal, sem pedir token no chat. Sem exportação/homologação/coleta granular.

## Modelo visual original — correção autorizada em 15/10/2026

- Lucas confirmou que a montagem deve manter a formatação do PowerPoint. Layout genérico anterior substituído pelas artes originais da capa e slides 13/18/32/46, com títulos/rodapé/marca preservados; proporção 12192000×6858000 EMU (16:9), tipografia Tahoma nos novos dados.
- Cinco páginas locais: capa e quatro indicadores; séries dinâmicas limitadas a julho/agosto, explicitamente mensais/parciais. Sem aproveitar percentuais antigos, tempo de escoamento ou séries históricas sem reconciliação. Empreendimentos permanecem indisponíveis.
- Prévia com escala e Dialog de ampliação existentes; nenhuma consulta adicional ao navegar. Artes são imagens, dados são DOM/SVG. Isso não constitui motor de edição/exportação PPTX nem reprodução integral dos 85 slides. Proveniência em `src/features/relatorios-institucionais/sp/assets/README.md`.
- Capturas pessoais enviadas por Lucas comprovaram o retorno do botão no ambiente dele; validação automatizada usa replay interceptado, sem token pessoal.

## Conferência municipal parcial — autorizada em 15/10/2026

- Lucas autorizou integrar e testar julho/agosto com os dados reais já disponíveis. Sem push, exportação ou coleta longa. A conferência é parcial do trimestre; não converte dois meses em trimestre fechado.
- Novo transporte usa a mesma API pública consultada manualmente: `building-with-history` (uma amostra para a raiz) e `temporal-analysis-city/{sales,releases,stock}`. Não troca silenciosamente para v2/interna ou presume equivalência de contratos. Até duas páginas por série, duas tentativas em falhas transitórias, filtros preservados e cancelamento por ação/escopo/identidade.
- Replay real recebido: julho e agosto reconciliam, total de 24.351 unidades lançadas, 26.824 vendas e estoque de 124.706. Nenhum número real fixado no código de produto: fixture fica somente nos testes e no diagnóstico local. Datas da consulta real derivam do trimestre e da raiz amostrada, não de agosto fixo.
- `period` de um registro limita a leitura curta, mas não comprova fechamento uniforme da cidade. Resultado permanece parcial, sem contagem de empreendimentos ou exportação; coleta granular completa exige escopo/custo explícitos. Séries sem mês/padrão, duplicadas, com paginação incompleta ou balanço divergente não liberam os indicadores consolidados.
- Acesso autenticado ao novo fluxo não observado pelo agente; browser local usa respostas registradas interceptadas. Testes do contrato/transporte não equivalem a homologação do provedor ou do relatório.

## Primeira fatia G2 — autorizada em 15/10/2026

- Identidade `sp-institucional`, rota lazy e código próprio pequeno; reuso de datas/parse numérico do motor e seleção geográfica compartilhada, sem modificar consumidores/políticas Secovi/FIERGS. Página de dados com primitives/tokens existentes, sem nova exceção de frontend.
- Regra do dev da API, transmitida por Lucas: aceitar somente `typologies_history[].period <= period` da raiz. Amostra manual You Now Campo Belo: raiz agosto/2026 e duas linhas de setembro; isso comprova a ocorrência nesse registro, não a igualdade de fechamento dos 5.183 registros. Não usar `last_period` como substituto sem contrato.
- Fase atual exclusivamente com fixtures sintéticas. Sem autenticação pessoal comprovada/escopo válido, nenhuma prévia; erros de catálogo sem fallback IBGE. Nenhuma coleta de mercado ou exportação adicionada. Campos/cobertura/fechamento conflitantes impedem números definitivos.
- Operação informada por Lucas: dia 20 do mês seguinte, mais 2–3 dias para analista; setembro esperado em 22–25/10. Previsão não observada na API e não usada para liberar trimestre por calendário. Férias desde 19/10 sem trabalho ou retorno presumidos.
- Destaques do estudo são uma etapa editorial futura, sujeita a edição/aprovação humana; “recorde” exige série histórica comprovada. Não implementada geração narrativa nesta fatia.

## Exclusões parciais autorizadas — 09/12/2026

Lucas autorizou excluir 89463, 88795 e 66516 dos cálculos de 39/51 enquanto `sold_in_period` faltar, após diagnóstico confirmar 23 campos pendentes nas duas rotas. Política independente do período, reinclusão automática quando completos e sem exclusão de outras fontes/slides. Ranking mantém denominador municipal; IVV usa numerador e denominador da base coberta. Avisos no slide/exportação/checklist e comparação de coberturas no JSON. Sem vendas estimadas ou alteração municipal. Implementação `06f6005b`; [evidência e limites](./RECUPERACAO_FLUXOS_E_CAPACIDADES_2026-12-09.md).

## Avisos fora dos slides e venda zero comprovada — 17/12/2026

As anotações do PPTX de outubro pedem que avisos de cobertura apareçam no sistema, não no relatório, e que o IVV dos slides 50 e 51 seja igual. Avisos de 39/50/51 ficam em Insights, checklist e JSON. No 51, empreendimento da lista de 09/12 volta à base quando, em toda tipologia e mês sem `sold_in_period`, oferta inicial + lançamentos = oferta final, e os totais reconciliam com o municipal (`area.balanceRecovered`). Caso contrário, vale a exclusão de 09/12. Não há estimativa de venda. O ranking do 39 não mudou.

## Histórico do mapeamento G1

- **Decisão de Lucas, 15/10:** destino é SP capital/3T2026; 2T2026 serve como referência. Aprovado mapear quatro indicadores antes de implementar. G2, coleta longa, geração real e push não autorizados.
- **Fato observado:** conector Drive acessa a pasta e o PPTX com conta Suporte Geobrain (`clientebrain@gmail.com`); não comprova acesso da conta pessoal de Lucas. Original local ignorado pelo Git, identificado por hash no catálogo.
- **Informado por Lucas:** token autenticado em `https://geobrain-relatorios.lovable.app/`. Login/catálogo/cobertura SP não observados pelo agente; token não lido nem copiado.
- **Fato no código:** lançamentos vêm do histórico por empreendimento; vendas/oferta usam séries municipais e reconciliação específica por entidade. Hoje os IDs são apenas Secovi/FIERGS; novo contrato SP permanece pendente.
- **Proposta a comprovar:** vendas do SP devem representar fluxo trimestral e oferta, fechamento. Meses acumulados não podem ser somados como fluxos; estoque antigo não pode ser excluído pela janela dos lançamentos. Zero exige cobertura comprovada.
- **Pendências críticas:** semântica de `liquid_sales` em SP; fechamento observado em setembro versus dado carregado de mês anterior; campo de estoque atual versus histórico; dados ausentes convertidos em zero em caminhos existentes; contrato de contagem por empreendimento/possíveis fases. Não corrigidos nesta rodada.
- **Limite:** comparação com dashboard exige verificar o mesmo filtro/fotografia/método. A origem operacional da pesquisa anterior à API ainda não foi comprovada. PPTX/cache não é fonte contínua nem aprovação metodológica.
