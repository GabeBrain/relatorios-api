# Panorama Rio de Janeiro — Sinduscon-RJ

Primeira implantação por Lucas com Codex, 15/12/2026. Acesso exclusivamente pela rota
`/rebrain/relatorios-institucionais/rio-de-janeiro`, lazy e sem entrada no menu, busca ou início.
O shell móvel reutiliza o menu recolhido dos demais relatórios. Não é homologação metodológica.

**Revisão de novembro:** [apontamentos, causas, correções e validação de 15/12](REVISAO_2026-12-15.md).
Insights distingue cobertura incompleta/possível fechamento pendente, erro de coleta e falta de campo.
Fonte de competência anterior não permite apresentar um pequeno saldo como mercado integral.

**Revisão visual de 15/12:** [tabelas com barras, divisórias originais01–06 e aba Destaques](VISUAL_TABELAS_BLOCOS_2026-12-15.md).
Resumo inclui participações de empreendimentos/oferta lançada/oferta final; barras percentuais e
legenda reutilizam a tabela nativa editável. Destaques abre os slides dos três segmentos.

**Revisão de 16/12:** [causas identificadas em Insights/JSON e redação dos três segmentos](INSIGHTS_REDACAO_2026-12-16.md).
Os slides 31–33 da referência voltam a parágrafos calculados; os cartões numéricos da aba
Destaques permanecem auxiliares. Pendências individuais incluem nome/ID, tipologia, dados
disponíveis, motivo e páginas físicas afetadas. Arquivos antigos sem identidade exigem regeração.

**Conferência do novo JSON de outubro:** [tipo explícito no campo misto work](WORK_HORIZONTAL_2026-12-16.md).
`work` pode informar produto ou padrão de preço. Após essa conferência, Lucas determinou a
[regra global](../REGRA_HORIZONTAL_GLOBAL_2026-12-16.md): horizontal com padrão de preço é
condomínio de casas. Tipos explícitos prevalecem; “Fechado” isolado continua indefinido.
Os26casos identificados passam a15loteamentos e11condomínios de casas, sem alterar os dados brutos.

## Referência e escopo

[PowerPoint de referência](https://docs.google.com/presentation/d/14iKSCbQtaX8b2g1l7Mim6CO6BKLFc7lG/edit),
`Indicadores_Sinduscon_Rio de Janeiro_Maio-26.pptx`, 37 páginas. O nome diz maio, mas a capa e os
quadros dizem **junho/2026**. SHA256 e proveniência das artes em
`src/features/relatorios-institucionais/rio/assets/source.json`; original mantido fora do Git.

Recorte confirmado pelo material: município do Rio de Janeiro/RJ, mensal, segmentos Vertical,
Horizontal e Comercial separados. Outro município, UF, periodicidade ou RM não é aceito pelo motor.
O catálogo autorizado vem exclusivamente do GeoApiScopeEngine, incluindo paginação. Desde 15/12/2026
não há seletor de UF/município: Rio de Janeiro/RJ é definido automaticamente quando a cidade existe no
catálogo do token. Sem ela, ou em falha do catálogo, a geração fica bloqueada com aviso; não há
catálogo IBGE de contingência.

## Matriz da primeira versão

| Referência física | Implementação e fonte |
|---|---|
| 1, 6, 8, 16, 19, 25, 30, 37 | Capa/divisórias/contracapa, fotografia da referência e textos editáveis |
| 2–4 | Grupo Brain, Sobre a Brain e Geobrain, artes originais e textos principais editáveis |
| 7 | Resumo dos três segmentos, a partir das fotografias detalhadas do fechamento |
| 9–13 | Capacidade, oferta final, vendas acumuladas e disponibilidade por padrão bruto, dormitórios e ano; participações em barras nos 10/12 |
| 14–15 | Ticket, área e R$/m² por dormitórios e padrão, pelo contrato Geobrain |
| 17 | Estoque, lançamentos e vendas líquidas verticais: competência anterior e mesmo mês do ano anterior, com variações |
| 18 | Oferta histórica, lançamentos do mês, vendas líquidas e oferta final por padrão vertical; subtotais vertical/horizontal/comercial e total |
| 20–24 | Horizontal por tipo, condomínios de casas por padrão, ano e preços; o 23 agrupa por tipo, conforme a tabela efetiva do original |
| 26–29 | Comercial por padrão/ano, participações e preços |
| 31–33 | Destaques quantitativos dos três segmentos, derivados da geração, sem texto interpretativo fixo |
| Adicionais | 13 fotografias mensais de R$/m² para cada segmento; curvas suavizadas, preços acima das curvas e lacunas explícitas |
| 5 e 34–36 | Sumário/equipe original ainda aguardam composição editorial editável |

Fixture regular após a revisão: 36 páginas. Paginação física pode aumentar para conservar todas as categorias,
com a mesma sequência na prévia, ampliação, diagnóstico e PowerPoint. Não há limite arbitrário
de categorias nem exclusão de linhas para caber.

## Contratos de dados e cálculo

- Coletor paginado/cancelável/429 do Modelo 03 reutilizado com opções explícitas. O padrão existente
  continua apenas Vertical. Rio solicita os três segmentos somente por Padrão, até o último dia
  real do mês: 9 fontes temporais (3 indicadores × 3 segmentos) e 3 fontes de histórico detalhado.
  `requestWindow` registra o intervalo. Tipologia não é consultada para preencher estes quadros.
- Preços **nos três segmentos** usam `shared/geobrain-price-contributions.ts`, método
  `geobrain-market-v1`: plantas Padrão, estoque histórico positivo e não Futuro. Ticket =
  Σ(qty × preço) / Σqty; R$/m² = Σ(qty × preço) / Σ(qty × área privativa).
- Área média usa área total e quantidade do universo elegível de R$/m². Preço/área/qty ausentes
  permanecem indisponíveis; não se usa preço cadastral ou média de razões. Sem INCC nos preços
  nominais de fechamento desta versão. Operandos e exclusões permanecem nos `priceAudits`.
- Oferta lançada histórica é a capacidade das tipologias dos empreendimentos com oferta no
  fechamento, inclusive suas plantas zeradas; não é lançamento do mês. Contagens mantêm universo
  próprio, independente do universo de preços. Vendas acumuladas = capacidade − estoque.
- Capacidade ausente ou menor que o estoque, mesmo em só uma planta, impede a capacidade e as
  razões derivadas; não elimina o estoque válido. Disponibilidade = estoque / capacidade × 100.
- Resumo/quadros preservam padrões brutos e categorias desconhecidas. Faixas monetárias do original
  não foram inferidas ou congeladas como regra para outros meses. Studios/0 dormitórios e
  dormitórios ausentes são categorias distintas.
- Sete padrões na ordem da referência, mesmo sem observação: Compacto, Econômico, Standard,
  Médio, Médio-Alto, Alto e Luxo; categorias adicionais permanecem. Ano de lançamento agrupa
  anteriores a ano−5 em Até ano−6, mostra os seis anos seguintes e subtotal a partir de ano−2.
- Condomínios de casas aceitam produto explícito ou padrão de preço pela regra global. Tipo horizontal desconhecido é mantido no quadro
  geral e sinaliza cobertura incompleta do recorte de casas; não é convertido em ausência de casas.
- Uma fotografia exige todas as tipologias estabelecidas até o mês e estoque inteiro não negativo.
  Projeto incompleto ou duplicado conflitante é excluído inteiro. Cópia idêntica é deduplicada.
  Não se carrega estoque cadastral atual para substituir mês ausente.
- Fluxos municipais por Padrão conservam vendas negativas. Sem observação de mês/grupo, valor é
  `null`; zero só é aceito quando observado. Variação com base zero não é calculada. A reconciliação
  vertical de oferta inicial + lançamentos − vendas versus oferta final registra o delta, sem ajuste.
- Série de preço com exclusão de projeto fica interrompida naquele mês; o valor de um subconjunto
  não aparece conectado como observação integral. Curvas monotônicas e posicionamento de rótulos
  reutilizam `report-visuals.ts` / `line-layout.ts`, com espaço superior e sem preencher lacunas.
- Legenda de disponibilidade explica fórmula e quatro faixas: até 15%, >15–30%, >30–50%, >50%.
  A mesma regra colore as células. Cores acompanhadas de valores e texto.

## Interface, auditoria e exportação

Reutiliza `ReportLoading`/`ReportGenerationPanel`, BrainLoadingState, `useGeoApiScope` (sem seletor),
ReportSlideControls, tabela SVG nativa e exportador DrawingML compartilhados. Cálculo em worker
cancelável; mudança de período, token ou escopo invalida geração anterior. Sem alteração do menu.

Insights explica coleta versus cobertura e lista causas por segmento/mês/campo/motivo/contagem.
JSON contém seleção, referência, estados, coleta/paginação, meses/categorias observadas, cobertura,
resultados, operandos e critérios. Por pedido explícito de Lucas em16/12, identifica somente os
registros problemáticos e seus campos disponíveis em `dataIssues`, também acessíveis nos Insights.
Não serializa fontes brutas, token, endereço, contatos ou históricos individuais completos.
Preço indisponível não apaga as quantidades válidas. O resumo de estados conta páginas físicas,
incluindo continuações, e fecha com a prévia/PPTX; `presentation` mantém o vínculo com o original.

PPTX contém textos, tabelas DrawingML e curvas vetoriais editáveis, com diagnóstico em notas e
`customXml/sinduscon-rio-audit.xml`. As artes/fotos são imagens substituíveis; não há captura de
tabela ou de lâmina como saída analítica. Curvas são vetores editáveis, sem planilha de gráfico
vinculada. A primeira versão não inclui PDF/CSV nem editor manual dentro da prévia.
Na revisão, fonte detalhada de competência anterior bloqueia o PPTX; JSON continua disponível.
Diagnóstico atual: `sinduscon-rio-report-v2`.

## Validação da primeira implantação (histórico)

- 56 testes dirigidos aprovados: 26 Rio, 17 coletor, 13 contratos compartilhados de preço,
  carregamento/navegação, curvas e exportação nativa. Coletor padrão continua com 9 fontes;
  opção dos três segmentos retorna 21. Tipos, lint e build de produção conferidos.
- Ensaio Edge headless: desktop claro/celular escuro, catálogo paginado/lento, geração, modal,
  vazio, falha de catálogo, sem token, cancelamento em 429, fontes recusadas. Nenhuma chamada
  pesada antes do catálogo/recorte válido ou nos cenários sem acesso. JSON/PPTX baixados e lidos;
  33 páginas pareadas, tabelas nativas, curvas e auditoria presentes. Capturas dos slides inspecionadas.
- Ensaio adicional de rótulos com valores altos, patamares, pico e queda abrupta; texto inteiro
  dentro do slide e acima dos pontos, usando o mesmo posicionamento de curvas da ferramenta.
- PPTX sintético aberto no PowerPoint desktop somente leitura: 33 slides, resumo como tabela
  nativa; célula editada e restaurada em memória. Slides 3/11/26 exportados para imagens e
  inspecionados. Arquivo original preservado; sem confundir esta prova com homologação dos dados.
- Evidências locais ignoradas: `.local-inputs/relatorios-lucas/rio/visual-2026-12-15/`;
  roteiro reproduzível `scripts/diagnostics/rio-visual.mjs`.
- A suíte ampliada de shared encontrou falha preexistente em `diagnostic-review.test.ts`, teste
  Modelo 01 que espera 26 páginas e recebe 23. Nenhuma alteração no Modelo 01 ou nesse diagnóstico;
  esta incompatibilidade não foi corrigida para mascarar a verificação do Rio.

Não houve geração autenticada do Geobrain nem conciliação numérica real contra junho/2026.
Fixtures validam regras/interface/exportação, não cobertura ou aceite da origem. Próxima etapa:
ensaio real delimitado e homologação do analista, depois composição institucional/equipe.

**Monday:** [DESAFIO — Estudos Entidades e Institucionais](https://brain381753.monday.com/boards/18398428946/pulses/12880538203) — `12880538203`.
Referência ao card geral; nenhuma escrita no Monday ou associação inferida a um subitem do Rio.
