# Panorama Manaus — mensal e trimestral

Para a próxima intervenção no mensal, usar a [especificação de fidelidade ao PowerPoint de Manaus para o Codex](FIDELIDADE_MENSAL_CODEX.md) junto à matriz de indicadores.

## Recomposição mensal — 18/12/2026

Implementação local da especificação: [composições, contratos e limites](IMPLEMENTACAO_FIDELIDADE_2026-12-18.md).
As 87 referências têm composição explícita compartilhada entre prévia e PPTX. Áreas anuais,
comparações de meses homólogos, bairros, preços e painéis de idade usam seus gráficos próprios;
séries móveis mantêm os 49 fechamentos. Ficha, divisórias e mestres foram recuperados do original
verificado, sem usar dados de maio nos cálculos. O trimestral conserva sua seleção independente.
Estágio histórico, distratos e VSO bruto sem contrato permanecem identificados como lacunas.
Publicação e homologação com dados reais continuam pendentes. [Matriz das 87 referências](MATRIZ_FIDELIDADE_2026-12-18.md):
91 testes dirigidos, lint/build, nove cenários Edge e comparação renderizada no PowerPoint;
objetos de marca e rótulo editados independentemente sem salvar mutações de teste.

Implantação iniciada por Lucas/Codex em17/12/2026. Rota lazy:
`/rebrain/relatorios-institucionais/manaus`. **Somente por rota**, sem menu, busca ou card na Home.
Mensal publicado em `1a9947e5`/`cfaa51f6`, com correção de VGV/equipe em `a96a39e9`.
Trimestral implementado localmente em 17/12/2026 por solicitação de Lucas; geração autenticada e
homologação numérica continuam pendentes. Publicação não comprova comportamento no Lovable.

## Correção do padrão consolidado — 17/12/2026

Lucas apontou a divisão indevida da série mensal em duas páginas e o destaque de competência
fora da convenção já usada nos outros relatórios. A orientação vale para o padrão da ferramenta,
não apenas para Manaus mensal/trimestral. [Contrato transversal](../PADRAO_COMPARTILHADO.md).

- Séries temporais completas em um slide: 25 meses, 17 trimestres e até 49 observações móveis.
  Nenhum dado é retirado para caber. Somente tabelas extensas continuam paginadas.
- Destaque no **valor**, branco sobre caixa verde, nas competências equivalentes de cada ano.
  Sem faixas de fundo; curva monotônica, eixo com abreviações em português, rótulos acima dos
  pontos e conectores quando deslocados. Um único `ManausLineChart` serve ambos os modelos.
- Variações no quadro cinza/verde extraído do SP institucional (`ReportComparisonTable`),
  com geometrias e formatação padrão SP preservadas. Comparações/percentuais estruturados
  também no JSON; nulo/zero de base não produzem crescimento artificial.
- `line-layout` recebeu métricas opcionais para reservar espaço dos destaques de 16 px;
  consumidores existentes preservam seus defaults. Sem mudança de preços, moeda ou universos.
- Verificação direta de **52 gráficos completos**, incluindo todos os gráficos temporais
  agregados do diagnóstico real de outubro e os trimestrais sintéticos: nenhum corte,
  sobreposição de valores/eixo/quadro de variações; caixas verdes e texto branco conferidos.
  Evidências ignoradas em `.local-inputs/manaus-standard-review/`.
  A referência 9 de outubro está inteira, com os 25 meses no mesmo slide.
- Fechamento desta correção: 61 regressões dirigidas, lint e build aprovados. Prévia editável
  e PPTX/JSON novamente conferidos nos dois modelos, todas as páginas sem cortes/colisões;
  fixtures finais com 87 páginas mensais e 95 trimestrais. Evidências ignoradas em
  `.local-inputs/relatorios-lucas/manaus/standard-2026-12-17-monthly/` e `...-quarterly/`.

## Trimestral — implementação de 17/12/2026

- Mesma rota e componentes do mensal; seletor Mensal/Trimestral, somente períodos encerrados.
  Trocar periodicidade/período invalida a geração, edições e exportação anteriores; coleta validada
  pelo catálogo autorizado e worker cancelável permanecem. Sem menu/busca/Home.
- [Referência 2T2026](https://docs.google.com/presentation/d/1CN8eIJx5EKmFKwisbkJumUfEzU5GfmYE/edit),
  104 páginas, SHA256 `31c366be6ddae4cf3c0df8099eac2064d64c079a3c446951e52938aa50abeb5c`.
  [Matriz executável documentada](MATRIZ_TRIMESTRAL.md): 95 posições preservadas; promoções antigas
  93–101 substituídas pelo bloco SP atualizado/editável já presente em 3–5. Referência 58 repete
  oferta por tipologia no original e é mantida como conferência; referências 102–104 preservadas.
- Fluxos = soma dos três meses; estoque/preços/capacidade = fotografia do último mês, sem média
  ou soma de estoques. Séries trimestrais de até 17 fechamentos; preços/IVV com 13 trimestres;
  acumulados móveis de 12 meses mantêm frequência mensal. Linhas monotônicas, lacunas interrompidas,
  destaque do mesmo trimestre ou mês em cada ano; paginação compartilhada e rótulos sem colisão.
- Distribuições de lançamentos/vendas e oferta 17–19/29–31/36–37 comparam o mesmo trimestre dos
  dois anos, preservando os dois universos. Quadros anuais 10/13/21/25 usam famílias globais,
  anos anteriores completos e ano corrente parcial até o fechamento; desconhecidos preservados.
- Histórico de VGV lançado/vendido e combinados corrigidos **mensalmente pelo INCC-DI nacional**
  antes da soma, com base no fechamento selecionado. A referência indica INCC; aplica-se o
  carregador/série compartilhados. Série/proveniência congeladas na geração e repassadas ao worker;
  diagnóstico registra base/fonte/hash. Índice ausente provoca uma tentativa de atualização e
  bloqueio explícito dos valores dependentes; nunca índice anterior. Política do mensal nominal intacta.
- Preços da oferta, VGV da fotografia e rankings do mês de fechamento permanecem nominais.
  O bloco de vendas brutas/rankings do original está identificado como junho/26, portanto os
  quadros 72–75 continuam **mensais no fechamento**, com essa indicação visível no slide.
- Combinados = Manaus nos três segmentos + Iranduba Horizontal. IVV vertical e comercial
  independentes, vendas acumuladas ÷ (estoque de abertura + lançamentos do intervalo).
  IVV por área tem janela trimestral e de 12 meses. Ajustes de base preservados/identificados.
- Escoamento: estoque final ÷ média mensal das vendas líquidas dos últimos 12 meses por padrão;
  denominador nulo/negativo resulta em prazo indisponível. Esta janela está explícita no quadro,
  notas e diagnóstico e depende de homologação metodológica do analista; o gráfico original não
  informa a fórmula/janela. Comparativo de lançamentos/vendas usa 12 meses móveis, duas curvas.
- Institucionais/equipe/consultoria reutilizam o SP e a grade Manaus 2×2 editável, sem Daniel.
  Schema `ademi-manaus-quarterly-v1`, arquivos `ademi-manaus-trimestral-AAAA-NT`, mesmas garantias
  de identificação restrita a problemas e ausência de credenciais, endereços e fotos no JSON.

### Validação trimestral

39 testes dirigidos aprovados (21 mensal, 14 trimestral, quatro equipe SP), lint, tipos e build
de produção aprovados. Após ajustes finais das famílias anuais/seleção de trimestre, os 14 testes
trimestrais, tipos/lint e o ensaio desktop completo foram repetidos com sucesso.

Testes cobrem soma/fechamento, INCC por mês, índice ausente, política nominal do mensal, preços
Geobrain, fotografias e meses ausentes, comparativos, IVV, escopos, famílias, diagnóstico e curvas.
Ensaio local `node scripts/diagnostics/manaus-monthly-visual.mjs --desktop-only --quarterly`:
fontes sintéticas interceptadas, todas as páginas sem cortes/colisões, edições e exportação de
JSON/PPTX inspecionados em OOXML (95 páginas físicas sintéticas após a correção do padrão;
primeira rodada com séries divididas tinha 131, superada). Celular 390 px/escuro também
verificado; mensal novamente conferido em desktop com exportação editável. Evidências ignoradas
em `.local-inputs/relatorios-lucas/manaus/quarterly-2026-12-17/`.
Os cinco estados trimestrais de catálogo vazio, erro de catálogo, sem token, cancelamento após
429 e falha 405 das fontes passaram em Edge com rede externa interceptada. Nenhuma chamada pesada
antes do escopo autorizado; fonte incompleta bloqueia PPTX e mantém o diagnóstico disponível.
Sem consulta autenticada, abertura do PowerPoint desktop, homologação dos números ou deploy.
Após autorização de publicação, gerar trimestre real e comparar prévia/JSON/PPTX com o analista.

## Referência e escopo

- [Mensal maio/2026 — original de87slides](https://docs.google.com/presentation/d/1Ljs4satXAsEIYFIoXSmdkCG51UZ-DMsk/edit).
- SHA-256 do PPTX conferido: `d9e3f2a766ec15d24ed1c88802f74dac1138b0b08f2abb214b3a3f512f90c8c2`.
- Original preservado no Desktop, pasta `Panorama Manaus - Materiais de referencia`; fontes brutas não versionadas.
- Manaus nos indicadores locais. Iranduba somente no bloco horizontal e no ranking combinado identificado.
- Os dois municípios precisam constar no catálogo paginado do token. Sem catálogo/acesso, nenhuma consulta pesada.
  Usa `useGeoApiScope` e o coletor compartilhado do Modelo03 com recortes individuais validados; sem lista IBGE.

## Decisões de Lucas nesta sessão

1. Começar pelo mensal e mantê-lo somente por rota.
2. Contrato de preços Geobrain em todos os segmentos; curvas suavizadas; destacar o mês do panorama nos anos disponíveis;
   números sem sobreposição ou truncamento; institucionais/equipe/consultoria do SP atualizado, com objetos editáveis.
3. **VGV nominal**, como retornado pela API, confirmado explicitamente. Sem INCC neste mensal.
4. **Daniel Diniz não aparece na equipe inicial**, sem substituição automática. Ana Kingeski permanece.
5. Horizontal sem tipo explícito com padrão de preço reconhecido = Condomínio de Casas/Sobrados.
   Produtos explícitos, como loteamento, prevalecem; desconhecidos permanecem identificados.
6. Insights e JSON precisam explicar os problemas como no RJ: registros afetados, campos, evidências e páginas.

## Motor e contratos

`blueprint.ts` mapeia as87posições de referência; `calculate.ts` calcula uma geração em worker.
O validador de fotografia histórica `readFrame`, já usado no Rio, é reutilizado sem alterar seu comportamento.
Nenhum motor de relatório existente é parametrizado para retornar números de Manaus.

- **Preços:** `shared/geobrain-price-contributions.ts`, `geobrain-market-v1`.
  Plantas Padrão, estoque histórico positivo, excluindo Futuro. Ticket = `Σ(qty × price) / Σqty`;
  R$/m² = `Σ(qty × price) / Σ(qty × private_area)`. Sem média de razões ou peso pelo estoque restante.
  Tipo/quantidade/preço/área ausentes não recebem cadastro atual nem zero; contagens de oferta têm universo próprio.
  Auditoria registra fórmula, população, exclusões, faltas e operandos. Sem plantas elegíveis é preço não aplicável.
  Excluir Futuro/nãoPadrão no preço não remove, por si só, unidades do universo próprio das contagens históricas.
- **Histórico:** fotografias exatas por mês, identidade de empreendimento/tipologia, deduplicação equivalente,
  exclusão integral do projeto conflitante/incompleto; outra competência não preenche a observação ausente.
- **Fluxos:** fontes municipais por mês/segmento/padrão. Vendas líquidas assinadas preservadas. VGV nominal explícito.
  Ausente/nulo/inválido não vira zero. Lançamentos granulares sem fluxo explícito só usam `qty` na coorte do lançamento
  se reconciliados com o municipal. Vendas nunca são deduzidas de estoque.
- **MCMV:** equivalência global Econômico = MCMV; não introduz filtros locais por preço para replicar os limites
  conflitantes de R$400mil/R$350mil anotados no original. O diagnóstico explica esta aplicação do contrato comum.
- **IVV:** vendas líquidas / (oferta inicial + lançamentos); janelas de janeiro ao mês do panorama e12meses por área.
  Balanços/reclassificações divergentes ficam registrados, sem ajustes artificiais de estoques ou fluxos.
- **Vendas brutas:** exige `gross_sales` histórico explícito; sem dedução por saldo de estoque.
- **Ranking / correção de 17/12:** usa VGV histórico explícito quando informado. Se o campo
  `vgv_liquid_sales` não existe na tipologia (ele pertence à fonte municipal), calcula
  `Σ(sold_in_period × price)` com operandos da mesma competência. Exige vendas inteiras com sinal,
  preço histórico válido e reconciliação por cidade/segmento ao municipal, tolerância de R$0,01.
  Campo explícito nulo/inválido continua bloqueante; sem preço cadastral atual, ticket médio ou
  ponderação por estoque. Não altera o contrato compartilhado de ticket/preço por m².
  O diagnóstico de outubro fornecido por Lucas tem 637/63/46 tipologias Vertical/Horizontal/Comercial
  de Manaus; os produtos históricos somam R$272.301.845,41 / R$11.343.938,55 / R$6.378.382,69,
  todos exatamente iguais ao municipal. SHA256 do JSON: `9bb674a98cc41ce88d1120e2c0a5a2bf1a98c388f5cac30b6e68f1406f375acb`.
  Esta conferência valida operandos; não reconstitui incorporadoras nem o horizontal de Iranduba,
  cujos operandos não aparecem nos problemas exportados. Nova geração real ainda necessária.
  Ranking combinado inclui os três segmentos de Manaus e somente Horizontal de Iranduba.
  Auditoria separa valores ausentes (`detailed`/`delta` nulos), quantidade de operandos inválidos
  e atribuição de incorporadora; a causa bloqueante é exibida primeiro na prévia e nos Insights.
  A imagem incorporada do original66/67 confirma ranking **por incorporadora**, com número de empreendimentos.
  Usa `incorporators[].name`; múltiplas incorporadoras sem rateio explícito bloqueiam o ranking com causa
  identificada, sem duplicar VGV. Não atribui códigos N2/N10 do original a empresas novas sem correspondência.
- **VGV da fotografia:** capacidade/estoque valorizados ao preço histórico do fechamento, distinto do VGV vendido no mês.
- **Tempo da oferta:** idade desde o lançamento ponderada pela capacidade/estoque, sem confundir com escoamento.

## Interface, slides e exportação

- **17/12 — equipe:** quatro retratos com tamanhos iguais em grade 2×2, mesmas coordenadas por
  linha/coluna, utilizando `SpPeopleSlide` com posições próprias de Manaus. Fotos/nomes/cargos editáveis
  preservados; a geometria original do SP não é alterada.

- Carregamento efetivo SP por `ReportLoading`/`ReportGenerationPanel`, logo Brain, progresso real, tempo e cancelamento.
- `ReportSlideControls`, `SlidePreviewEditor` e `NativeTable` compartilhados. Numeração física para prévia/exportação;
  referência original preservada em `sourcePage`, notas do PPTX e diagnóstico. Continuações não perdem categorias/linhas.
- Curvas monotônicas de `shared/report-visuals.ts` com `line-layout.ts`; lacunas interrompem a curva. Valor branco
  em caixa verde no mês escolhido de cada ano (ex.: nov/24, nov/25, nov/26). Série completa em um slide;
  eixos/rótulos ajustados à densidade, sem divisão automática. Continuações aplicam-se às tabelas extensas.
- Institucionais 3/4/5, imprensa e encerramento reutilizam `SpInstitutionalText` e as artes atuais do SP.
  A promoção de conteúdo da referência86 usa a apresentação Geobrain atual, em lugar do aplicativo antigo.
  Dados institucionais são editoriais do SP, não calculados pela API de Manaus.
- Equipe técnica: Fábio Tadeu Araújo, Marcos Kahtalian, Teresa Cristina e Ana Kingeski. Fotos originais incorporadas
  de432×432px, sem ampliar capturas antigas de slides. Consultoria conserva13integrantes da referência Manaus,
  no layout SP atualizado. Os dois integrantes exclusivos do SP ficam ocultos no roster inicial de Manaus.
- `SpPeopleEditor` recebeu somente parâmetros opcionais de referência/páginas; seus padrões SP permanecem os mesmos.
  `SpPeopleSlide` aceita posições opcionais para organizar os13consultores em3+5+5, preservando a fotografia
  correta de cada pessoa e a disposição original do SP quando o parâmetro não é fornecido.
  Nomes, cargos, visibilidade e upload de fotos podem ser editados/restaurados. Fotos só em memória; nunca no JSON.
- PPTX por `addNativePptxSlide`/`patchNativePptx`: textos, tabelas e curvas editáveis; fotos separadas e substituíveis.
  A exportação congela a composição ao iniciar. JSON de auditoria embutido no PPTX.

## Insights e diagnóstico

Schema `ademi-manaus-monthly-v1`: fontes/paginação/meses observados, cobertura, estados, reconciliações,
preços e vínculo páginas físicas↔referência. A soma dos estados fecha com as páginas da prévia/PPTX.
Fontes temporais registram também meses ausentes na janela solicitada e categorias recebidas.
Edições manuais e metadados de equipe constam da auditoria; imagens/base64 das fotos não constam.

**Extensão autorizada por Lucas em17/12/2026:** identificar somente os registros problemáticos em `dataIssues`,
com nome/ID, município/segmento/mês/tipologia/campo/motivo/impacto e campos disponíveis da fotografia.
Ausente/nulo/zero observado/inválido são distintos. Campos de produto/padrão, lançamento, dormitórios,
capacidade/estoque/preço/área e fluxos canônicos auxiliam a conferência. Cada ocorrência aponta os slides afetados.
Sem endereços, contatos, credenciais ou históricos brutos. Cadastros válidos de rankings ficam fora do JSON;
o ranking permanece na prévia/PPTX. A exceção não se estende a outros relatórios.

## Validação e continuidade

Testes de domínio cobrem preço porqtynos três segmentos, contagens independentes, lacunas históricas,
VGV nominal/zero versus ausência, derivações reconciliadas, Iranduba separada, regra horizontal, privacidade,
identificação de problemas, linhas/destaques e equipe sem Daniel. Regressões de equipe SP/editor compartilhado.
Roteiro `scripts/diagnostics/manaus-monthly-visual.mjs` usa somente respostas sintéticas e bloqueia rede externa:
desktop/mobile, claro/escuro, catálogo paginado, carregamento lento, estados vazios/falha/cancelamento,
conferência de cortes/colisões dos slides, edição de equipe e leitura de JSON/PPTX exportados.

Evidências locais: `.local-inputs/relatorios-lucas/manaus/visual-2026-12-17/`.
Esses testes não homologam dados de mercado, permissões reais ou deploy. Após autorização de publicação,
gerar uma competência delimitada com a conta do usuário e conferir PPTX/JSON pareados com o analista.
Campos ausentes, divergências e interpretação de vendas brutas/rankings devem ser resolvidos na origem,
sem retirar guardas para liberar páginas.

### Resultados locais de17/12/2026

- 17 testes Manaus aprovados: contratos, geografia, ausência/zero, fotografia inválida, classificação,
  identificação de todos os problemas e ranking por incorporadora/rateio.
- Regressões dirigidas SP/editor/PPTX/navegação/Rio: rodada de94testes/10arquivos aprovada;
  fechamento posterior com45testes/5arquivos inclui os gabaritos e contrato FIERGS2T2026/4T2025.
  A versão final de Manaus foi revalidada nos17testes acima; não somar contagens de rodadas sobrepostas.
- Oito cenários iniciais Edge aprovados em1440claro/390escuro: sucesso, casos identificados,
  catálogo vazio/erro, ausência de token,429com cancelamento e falha405da fonte. Mais um cenário
  de valores extremos em todos os slides, sem cortes/colisões; capturas da consultoria3+5+5 inspecionadas.
- Exportação sintética de97páginas conferida em XML/ZIP: tabelas DrawingML, curvas vetoriais,
  nome/cargo/texto institucional alterados, foto substituída e auditoria embutida. JSON registra os
  ajustes e metadados da foto, sem base64. Upload inválido exibe erro; upload PNG válido refletiu no PPTX.
- TypeScript, lint dirigido e build de produção aprovados; documentos vivos conferidos no fechamento Git.
  Avisos existentes de tamanho de chunks/Browserslist não são evidência de falha de runtime.

As verificações foram locais e sintéticas. Não houve coleta real de Manaus/Iranduba nem abertura do
PowerPoint desktop ou homologação do analista; a leitura OOXML e a prévia no Edge são os equivalentes headless.
