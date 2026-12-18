# Manaus mensal — recomposição de 18/12/2026

Pedido de Lucas, executado por Lucas/Codex sobre `1e0fc2a4`, na `main` corporativa
`inovacaogrupobrain-stack/relatorios-api`. Implementação local; publicação depende de autorização.

## Referência e composição

Original mensal baixado do Drive, SHA-256 conferido:
`d9e3f2a766ec15d24ed1c88802f74dac1138b0b08f2abb214b3a3f512f90c8c2`.
As 87 páginas foram renderizadas no PowerPoint desktop, incluindo artes, imagens e mestres.
O roteiro `manaus-reference-art.mjs` remove objetos de dados e textos dos slides de trabalho
antes de renderizar as artes decorativas. Os PNGs de runtime contêm somente decoração;
nenhum cache de gráfico de maio alimenta os cálculos. Dez artes distintas atendem as páginas;
arquivos idênticos foram deduplicados após comparar os resultados dos respectivos mestres.

`blueprint.ts` exporta `MONTHLY_DEFINITIONS`; o registro `monthly-composition.ts` associa
explicitamente cada referência a uma composição. O trimestral continua consumindo as definições
originais e seu mapeamento próprio. `ManausMonthlyPage` e `MonthlyCharts` usam SVG editável,
`NativeTable`, o quadro SP `ReportComparisonTable` e os componentes institucionais/equipe já
existentes. Capa centralizada, ficha com tablet e três campos, sumário, divisórias fotográficas
e divisórias geográficas recuperam a arte correspondente. Títulos, campos e capítulos são texto.

A prévia e o portal de `Exports.tsx` renderizam o mesmo componente. Áreas, colunas, barras,
curvas e rótulos tornam-se objetos vetoriais independentes pelo exportador existente; tabelas
são DrawingML nativo e fotografias permanecem individuais. Notas incluem referência, parte,
composição, situação e causas; o diagnóstico continua embutido no PPTX. O exportador
compartilhado não precisou ser alterado.

## Dados e contratos

- 10/13/21/25: áreas anuais por famílias globais. A tabela calculada retém numeradores, total,
  intervalo e competências ausentes por ano. Mês ausente ou fotografia parcial impede os
  percentuais daquele ano; os outros anos permanecem. Família com venda líquida negativa
  fica preservada nos valores e impede a composição 100% inválida. Total zero não vira 100%.
- 17/18/29/30/36/37: dois meses homólogos, com quantidades e denominadores independentes.
  Oferta usa os estoques dos dois fechamentos. Padrões usam as quatro famílias globais;
  desconhecidos permanecem. Falta do homólogo preserva o mês disponível e deixa a lacuna.
- Séries móveis mensais: 49 fechamentos consecutivos em uma página, em lugar dos cinco
  pontos anuais anteriores. As séries mensais simples mantêm os 25 meses. Lacunas interrompem
  curvas e os destaques continuam brancos sobre verde nas competências homólogas.
- Chamadas janeiro–mês: somente com as duas janelas cobertas. Janela parcial não produz frase
  de crescimento; base zero não produz variação. Os valores vêm da geração selecionada.
- 19/31: todos os bairros, ordenados por volume, sem corte arbitrário. Percentuais usam a fonte
  municipal completa, inclusive quando o detalhamento é parcial. Continuações ficam adjacentes
  e conservam o denominador e a escala; o critério de destaque continua em aberto.
- 41/42: oferta inicial/final, participações, lançamentos, vendas, total e IVV do motor em
  unidades/percentuais. Os cortes mensais de metragem do original foram recuperados também
  para a matriz 58; os cortes trimestrais anteriores permanecem independentes.
- 44–48: curvas suavizadas por decisão vigente, com variações mensais somente entre competências
  consecutivas e bases válidas; base zero/ausência resulta em indisponibilidade, nunca zero artificial.
- 50–53: colunas por padrão/dormitórios; 50/51 incluem a média do universo elegível calculada
  com `geobrain-market-v1`, sem média de médias. 59/62 distinguem blocos e unidades dos cabeçalhos.
- 60/61: dois painéis de idade ponderada em meses, na mesma escala. A camada por estágio
  permanece pendente de fotografia e denominadores históricos próprios; essa causa aparece
  no slide, nos Insights e no JSON.
- 64/65: grupos residencial, horizontal e comercial, subtotais e total; `gross_sales` explícito
  permanece separado de vendas líquidas. Distratos não são inferidos de diferenças entre
  campos sem contrato. O lugar de distratos e VSO bruto fica indisponível, com causa: campo
  histórico e definição do denominador ainda precisam ser homologados. Faixas de preço antigas
  não foram transportadas como regra atual.
- 66/67: posição, incorporadora, empreendimentos e VGV nominal; lista completa paginada,
  cabeçalhos repetidos e ênfase proporcional no VGV. Reconciliação e atribuição/rateio existentes
  continuam bloqueantes.
- 69–79: tabelas de capacidade com participações próprias, contagens e disponibilidade;
  quadros de preço distinguem ticket em R$, área em m² e preço em R$/m². A área exibida usa
  `Σ(qty × área) / Σqty` das contribuições elegíveis do R$/m², sem cadastro atual.

Catálogo paginado, bloqueios de escopo, carregamento/cancelamento, controles de slides,
edições e diagnóstico foram reutilizados. Preços Geobrain, moeda nominal mensal, famílias
globais, classificação horizontal, vendas assinadas, IVV e política trimestral INCC não foram
substituídos por números ou fórmulas do arquivo de maio.

## Evidências e limites

O diagnóstico de cada geração contém um manifesto das 87 referências, páginas físicas,
composição prevista, colunas/unidades, cobertura, lacunas e diferenças autorizadas. Ele **não**
se autodeclara revisado visualmente nem homologado. O ensaio separado `--fidelity` registra a
composição efetivamente encontrada no DOM e os objetos/percentuais do PPTX baixado.

**Resultado local:** 91 testes dirigidos em nove arquivos aprovados (Manaus mensal/trimestral,
equipe SP, exportador nativo e contratos multiperíodo Secovi/FIERGS). Os ajustes finais de
tipografia/cores foram rechecados em 11 testes desse mesmo conjunto, sem somar as rodadas.
Lint dirigido, TypeScript e build de produção aprovados. Avisos existentes de Browserslist e
chunks não impediram o build.

O ensaio Edge passou em nove cenários: sucesso desktop/claro e celular/escuro, estresse com
23 bairros/incorporadoras e preços extremos, causas identificadas, catálogo vazio, erro de
catálogo, sem token, cancelamento após 429 e erro das fontes. Conferiu carregamento deliberadamente
lento, catálogo paginado, ausência de chamadas pesadas antes do escopo, todas as páginas,
edições e PPTX/JSON. O trimestral passou novamente em desktop com exportação das 95 posições.
A última rodada desktop mensal pareou as mesmas edições de QA entre prévia e PPTX e conferiu
Arial na divisória 8; o restante usa Tahoma. Cabeçalhos/colunas mantêm cores próprias: IVV por
área, quadro amarelo 57, blocos de unidades/VGV 62 e quadros cinza de vendas brutas/rankings.

As 87 posições foram revistas no comparativo original/prévia/exportação. O PowerPoint desktop
renderizou o arquivo final completo a 1280 × 720 e permitiu editar/restaurar separadamente uma
marca e um rótulo nas referências 10, 17, 19, 50 e 60, sem salvar a mutação de teste. A
[matriz das 87 referências](MATRIZ_FIDELIDADE_2026-12-18.md) registra família, páginas, colunas,
unidades e motivos das diferenças. Trata-se de revisão técnica sintética, sem aceite de mercado.

Reprodução local:

```powershell
node scripts/diagnostics/manaus-monthly-visual.mjs --fidelity
node scripts/diagnostics/manaus-monthly-visual.mjs --quarterly --desktop-only
& ([scriptblock]::Create((Get-Content -LiteralPath 'scripts/diagnostics/manaus-fidelity-render.ps1' -Raw -Encoding utf8)))
```

Depois de inspecionar as imagens, `node scripts/diagnostics/manaus-fidelity-matrix.mjs --reviewed`
registra a revisão técnica; sem a opção, o roteiro registra revisão pendente. O comando não
homologa dados. A invocação PowerShell acima não altera a política de scripts do Windows.

Evidências brutas ficam ignoradas em
`.local-inputs/relatorios-lucas/manaus/fidelity-2026-12-18-monthly/` e
`.local-inputs/manaus-fidelity/`. `manaus-fidelity-render.ps1` renderiza o exportado no PowerPoint
em 1280 × 720, prepara original/prévia/exportação lado a lado e testa edição independente
de marca/rótulo em memória, restaurando ambos sem salvar o arquivo.

O PPTX de outubro citado na especificação não foi encontrado nas pastas locais consultadas.
Esta sessão compara o original verificado com a nova geração sintética, sem declarar reensaio
do arquivo de outubro. Não houve coleta imobiliária autenticada, homologação numérica de
mercado, publicação, deploy ou escrita no Monday.

**Monday:** [DESAFIO — Estudos Entidades e Institucionais](https://brain381753.monday.com/boards/18398428946/pulses/12880538203) — `12880538203`.
