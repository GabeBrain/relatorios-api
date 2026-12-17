# Panorama Manaus — mensal

Implantação iniciada por Lucas/Codex em17/12/2026. Rota lazy:
`/rebrain/relatorios-institucionais/manaus`. **Somente por rota**, sem menu, busca ou card na Home.
Trimestral fora desta entrega. Não houve publicação de Manaus nem geração imobiliária autenticada.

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
- **Vendas brutas/ranking:** somente campos históricos explícitos `gross_sales` e `vgv_liquid_sales`, respectivamente.
  Se faltarem, ficam pendentes com causa; não são estimados por vendas líquidas, ticket ou saldo de estoque.
  A imagem incorporada do original66/67 confirma ranking **por incorporadora**, com número de empreendimentos.
  Usa `incorporators[].name`; múltiplas incorporadoras sem rateio explícito bloqueiam o ranking com causa
  identificada, sem duplicar VGV. Não atribui códigos N2/N10 do original a empresas novas sem correspondência.
- **VGV da fotografia:** capacidade/estoque valorizados ao preço histórico do fechamento, distinto do VGV vendido no mês.
- **Tempo da oferta:** idade desde o lançamento ponderada pela capacidade/estoque, sem confundir com escoamento.

## Interface, slides e exportação

- Carregamento efetivo SP por `ReportLoading`/`ReportGenerationPanel`, logo Brain, progresso real, tempo e cancelamento.
- `ReportSlideControls`, `SlidePreviewEditor` e `NativeTable` compartilhados. Numeração física para prévia/exportação;
  referência original preservada em `sourcePage`, notas do PPTX e diagnóstico. Continuações não perdem categorias/linhas.
- Curvas monotônicas de `shared/report-visuals.ts` com `line-layout.ts`; lacunas interrompem a curva. Faixa amarela no
  mês escolhido em cada ano disponível (ex.: nov/24, nov/25, nov/26). Séries longas são divididas em continuações.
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
