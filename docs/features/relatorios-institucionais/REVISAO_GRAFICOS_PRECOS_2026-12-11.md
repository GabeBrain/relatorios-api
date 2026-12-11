# Revisão de gráficos, preços e bases parciais — 11/12/2026

Pedido de Lucas, com três capturas da analista de Curitiba + RM, 3T2026. Base Git
`6d7eaa87`, main limpa, único remoto origin, 0/0 após fetch. Autoria: Codex/Lucas.
Lucas informou nesta sessão que não possui o diagnóstico JSON daquela geração.

## Evidência e limites

A captura de preços termina em R$ 14.309/m² no relatório e R$ 16.115/m² no
Geobrain: diferença visível de R$ 1.806/m². Isso comprova a divergência exibida,
mas não identifica sozinho os registros, a versão dos dados ou o universo usado.
Não fixamos esses valores no cálculo nem declaramos que o novo método os reproduz.

O Modelo 03 já consultava Vertical: o código não confirma a hipótese de ter
misturado todos os mercados. Faltava essa identificação no título da evolução.
Foi encontrada diferença de fórmula contra o contrato vigente do SP institucional
de [08/12](sp/DECISOES.md): o 03 ainda usava preços individuais ponderados pelo
estoque remanescente.

Páginas físicas 66–69 não podem ser identificadas com segurança sem o arquivo da
analista: tabelas e continuações mudam a numeração. As referências internas 66–68
são vendas por tipologia, padrão e bairro; 69 é VGV vendido vertical. A nova
auditoria conserva `presentation.pages` para ligar numeração física e referência.
Testar essas referências não equivale a homologar as páginas físicas recebidas.

## Alterações

- **Linhas dos Modelos 01/03:** geometria compartilhada em `shared/line-layout.ts`,
  reserva superior baseada na posição efetiva dos rótulos, separação entre caixas
  inclusive de períodos vizinhos e proteção contra interseção com outras curvas.
  Mantidos valores, zero, negativos, lacunas e interpolação monotônica. No 03,
  gráfico usa mais altura, séries identificadas por cor, fundos e fios-guia.
  Médias dos gráficos horizontais ficam atrás dos números; categorias alinhadas
  ao centro do grupo de barras. Prévia e PPTX utilizam os mesmos elementos.
- **Preços verticais do 03:** reutiliza `geobrainPriceContributions`, como SP,
  Dashboard/FIERGS: plantas Padrão com oferta positiva, excluindo Futuro;
  ticket = `Σ(qty × price) / Σqty`; R$/m² =
  `Σ(qty × price) / Σ(qty × private_area)`. Tipo/quantidade/preço/área ausentes
  não são preenchidos. Ticket independe de área; não há INCC nos preços.
  A série passa a identificar Residencial vertical. Horizontal/comercial mantêm
  suas regras; ticket vendido do Modelo 01 mantém a decisão da analista de 10/12.
- **Diagnóstico:** `priceAudit` por campo, cidades, meses e grupos conserva
  contribuições, elegibilidade, faltas e a comparação com a antiga média pelo
  estoque. `flowAudit` registra cidade/mês, fluxo detalhado, municipal, delta e
  derivação, sem forçar igualdade. VGV 69 mantém fluxo municipal corrigido por
  competência via INCC-DI; não se substitui por ticket × vendas detalhadas.
- **Base parcial:** `snapshotCoverage` mostra município, segmento, competência,
  empreendimentos incluídos/excluídos, motivos e estoque observado excluído.
  O estoque observado não é estimativa de todas as unidades ausentes. Aviso curto
  no slide; razões completas nos Insights e JSON, inclusive ao reutilizar cache.
  Fonte indisponível é distinguida de exclusão de empreendimentos. Sem IDs,
  nomes de empreendimentos, endereços ou credenciais na auditoria adicionada.

## Alcance da revisão

Modelos 01/03 compartilham a geometria corrigida. Modelo 02 usa colunas,
áreas empilhadas e linhas auxiliares próprias: conferidos código, regressões e
exportações sintéticas, sem alterar sua metodologia. SP foi a referência de
cálculo; seus renderizadores de tendência, Maceió e Fortaleza foram lidos.
Maceió já empilha rótulos acima dos pontos; Fortaleza tem rótulos em caixas e
séries auxiliares. Essa leitura não é uma varredura visual homologada de todos os
slides de todos os relatórios. Secovi/FIERGS e políticas locais não foram alterados.

## Validação e reprodução

Fechamento: **387/387 testes em 30 arquivos aprovados** na execução completa
dos Modelos 01/02/03 e visuais compartilhados; tipos, lint dirigido e build final
de produção aprovados. Sem mudanças nos carregamentos ou nas rotas. Padrões
reutilizados: geometria monotônica existente e contrato Geobrain já usado pelo SP.

- Regressão dos três modelos: 369 casos aprovados na primeira execução ampla;
  uma falha no teste de tempo/429 do 02 e duas nos testes de tempo do 03.
  Causa identificada: MessageChannel não acompanha o relógio falso do Vitest.
  Os testes agora usam o fallback de timers nesse cenário, com limpeza dos
  globals; 21/21 casos de coleta aprovados. API, ritmo, Retry-After e cancelamento
  não foram modificados. 17/17 casos finais dirigidos de preço/geometria aprovados.
- `scripts/diagnostics/modelo01-band-layout.mjs`: Edge headless, seis páginas,
  195 rótulos, sem cortes ou colisões entre textos; PPTX de seis slides validado.
- `scripts/diagnostics/report-lines-price-review.mjs`: Edge headless offline,
  referências 61, 66–69, 80, 86/87; oito slides sem textos fora da página,
  colisões entre rótulos ou com curvas. Capturas desktop claro e celular escuro;
  PPTX com aviso de base parcial e recorte vertical editáveis. Capturas inspecionadas.
- Modelo 02: ensaio `modelo02-visual.mjs --region sul --out review-2026-12-11`
  produziu JSON, CSV e PPTX e passou pelas asserções dos arquivos, incluindo
  gráficos nativos e tabelas. O roteiro parou esperando o aviso final após o PPTX;
  não declarar os cenários posteriores de cancelamento/vazio/erro/429 aprovados.
- Tipos, lint dirigido e build de produção aprovados; ver fechamento da sessão
  no documento vivo. Nenhuma coleta imobiliária autenticada ou deploy observado.

Artefatos ignorados: `.local-inputs/report-review-2026-12-11/`,
`.local-inputs/modelo01-band-layout-2026-12-10/` e
`.local-inputs/relatorios-lucas/modelo-02/review-2026-12-11/`.
Valores transcritos do primeiro print existem somente no roteiro de teste visual,
explicitamente sintético, nunca nas fontes de cálculo do produto.

## Pendências de homologação

Gerar Curitiba + RM 3T2026 com a versão publicada, preservar PPTX/JSON/CSV da
mesma geração e conferir o método, a cobertura e os deltas. Usar o mapa de páginas
para as posições físicas 66–69. Não atribuir a parcialidade da geração antiga a
uma cidade ou empreendimento a partir da fixture. Completar a revisão visual dos
demais relatórios com seus recortes reais e resolver o limite do roteiro do 02.

**Monday:** [DESAFIO — Estudos Entidades e Institucionais](https://brain381753.monday.com/boards/18398428946/pulses/12880538203) — `12880538203`. Apenas referência; sem escrita.
