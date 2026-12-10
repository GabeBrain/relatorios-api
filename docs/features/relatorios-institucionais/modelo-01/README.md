# Modelo 01 — Mercados Luxo e MCMV

30/11/2026 · Codex/Lucas · base `2ed839ab`, main limpa na abertura, origin único atualizado. Um commit local anterior de investigação do02 foi preservado; ele não faz parte desta entrega.

Rota lazy: **`/rebrain/relatorios-institucionais/modelo-01`**. Desde 04/12, item **Modelo 01 — Luxo e MCMV** em Relatórios Automatizados, por pedido de Lucas. Lucas autorizou seguir no01 enquanto o02 aguarda respostas da API. Depois autorizou reutilizar os institucionais, **“mas deixar editável”**, para a edição3T2026.

## Acabamento comum — 04/12/2026

Tahoma, marca Brain branca/amarela, divisórias de 48 pt e curvas monotônicas compartilhadas com o Modelo 03. Faixas exportadas como caminhos, marcadores e textos editáveis idênticos à prévia; colunas/rankings mantêm gráficos com planilha embutida. [Implementação, evidências e limites](../REVISAO_VISUAL_MODELOS_2026-12-04.md).

## Apresentação institucional comum — 03/12/2026

Conforme as cinco imagens fornecidas por Lucas, a abertura passa a “Estudo de Mercado”, seguida da identificação do estudo com o tablet. Nome/segmento, local e trimestre são dinâmicos e editáveis. As artes de abertura/tablet/foto foram extraídas sem edição do original Luxo Nacional 2T2026 da pasta `Modelo 01 - Materiais de referencia` no Desktop (media image7.png/image8.png/image9.jpeg). A estrutura analítica continua na referência Luxo SP.

Grupo Brain, Sobre a Brain e plataforma Geobrain reutilizam `SP_INSTITUTIONAL_ASSETS` e `SpInstitutionalText`, já usados pelo SP institucional. Números e textos sobrepostos são objetos editáveis; logos, títulos decorativos e ilustrações permanecem nas artes substituíveis. Conteúdo institucional conforme as imagens aprovadas: 23 anos, 1.000 cidades, 9.200 estudos, R$ 380bi; indicadores Geobrain +12.500/+18.000/+650.000/6,6M/+45.000/R$ 434 Bi. São números editoriais da referência, sem alegar atualização por consulta externa.

## Remoção de Cases de Sucesso — 03/12/2026

Por solicitação de Lucas, a posição original 9 (Cases de Sucesso/Anuário) é omitida dos nove produtos, na prévia e nas exportações. Luxo passa a 29 posições e MCMV a 25, antes das continuações. O diagnóstico lista a omissão; a numeração de referência e os originais permanecem preservados.

## Correção de referência única — 01/12/2026

Lucas confirmou a instrução da planilha: **Modelo 1 — Usar referência Luxo São Paulo**. Os nove produtos usam exclusivamente `Mercado de Luxo_Sao Paulo_1T2026_VAP_12maio_17h.pptx` para estrutura e apresentação. São 30 posições-base (26 físicas para MCMV, omitindo os quatro quadros de faixas inadequadas ao segmento) e oito trimestres de fluxo/preço; os demais oito arquivos permanecem como fontes de conteúdo, sem selecionar sequência, janela semestral, equipe ou arte institucional diferentes.

A referência única é resolvida em `reference.ts`, e vale para cálculo, prévia, PPTX, navegação e diagnóstico. O JSON distingue `reference` (modelo Luxo SP) de `contentReference` (original específico do produto). A tela Referências explica essa distinção. Recortes autorizados e equivalência Luxo/MCMV continuam específicos de cada produto.

Todos usam dois destaques (lançamentos e vendas), quatro históricos total/segmento, duas participações, duas séries de preços, ranking de bairros e o mesmo bloco institucional. Somente Luxo usa os quatro quadros de faixas de ticket. MCMV omite as referências 14, 15, 19 e 20, sem inventar novos cortes; a numeração original é preservada no diagnóstico.

No ranking de bairros de recortes com várias capitais, o rótulo inclui cidade e bairros homônimos não são somados. O mínimo de cinco empreendimentos ativos da referência é aplicado a todos os produtos nesse quadro. Os institucionais mantêm textos, nomes, cargos e fotos substituíveis da referência Luxo SP, autorizados para 3T2026. Não representa confirmação do quadro funcional atual.

A renderização é a reconstrução editável existente do Modelo 01; unificar o template não comprova réplica pixel a pixel do original. Validação real de números e aceite visual do analista continuam pendentes.

## Originais de conteúdo — inventário


Originais lidos pelo conector Drive, baixados integralmente e renderizados pelo PowerPoint em `.local-inputs/relatorios-lucas/modelo-01/`. Os256slides foram inventariados em XML e conferidos nas folhas de contato. Fonte bruta não foi versionada.

| Produto | Recorte | Edição original | Posições | Referência |
|---|---|---|---:|---|
| Luxo São Paulo | Município |1T2026|30|[Original](https://docs.google.com/presentation/d/1sfIeXLjvVyUmLBcKV5O9qICpQbpt5Yex/edit)|
| MCMV São Paulo | Município |1T2026|28|[Original](https://docs.google.com/presentation/d/1lTBdK0t6_rK_TZ7s7gx_d-xVZO0N2pl_/edit)|
| Luxo Rio de Janeiro | Município |2T2026|23|[Original](https://docs.google.com/presentation/d/1aPd_CIpGetadiblDO_R5zanTRoIgZtEf/edit)|
| MCMV Rio de Janeiro | Município |2T2026|22|[Original](https://docs.google.com/presentation/d/1ITk8jX8j3xnxVqFCrYi7ypttLfDg1AT5/edit)|
| Luxo Nacional |27capitais|2T2026|32|[Original](https://docs.google.com/presentation/d/11suBi9lDufG-wvdiRSFSV4rKdSWQ906n/edit)|
| Luxo Capitais Sul |Curitiba, Florianópolis e Porto Alegre|2T2026|27|[Original](https://docs.google.com/presentation/d/1inklG-8T0fQ0vDxKUkcKgiPbemKH4iC4/edit)|
| Luxo Capitais Nordeste |9capitais|2T2026|31|[Original](https://docs.google.com/presentation/d/1_mKAxk0jzvmRUmox70f-TzAR0NMcvC_G/edit)|
| MCMV Capitais Sul |3capitais|2T2026|29|[Original](https://docs.google.com/presentation/d/1S510Iyo_oZlh5nDwQhacXpFPyrYDfmCg/edit)|
| MCMV Capitais Nordeste |9capitais|2T2026|34|[Original](https://docs.google.com/presentation/d/11Aubkkq5Mfgljw6aQ_3LjaplqKuxfkRB/edit)|

O manifesto arquiva os nove originais com hashSHA256, dimensão16:9, número original, tipo de quadro e janela; somente a entrada luxo-sp seleciona a estrutura executável. [Matriz completa](MATRIZ_REFERENCIAS.md). A posição original permanece no diagnóstico; tabelas extensas têm continuações físicas, sem descartar linhas.

## Configuração e interface

- Seletor dos nove produtos, trimestre e ano; fechamento calculado internamente, sem campo redundante. Períodos em andamento são recusados.
- `useGeoApiScope` carrega o catálogo paginado autorizado; presets intersectam capitais nomeadas com esse catálogo. Não incluem outras cidades da UF nem RM. Falha no catálogo bloqueia a coleta pesada, sem fallbackIBGE. Capitais sem acesso são explicitadas; o total é do recorte autorizado.
- `ReportSlideControls` para navegação numérica, Anterior/Próximo e ampliação, com posição mantida. `ReportLoading`/`ReportGenerationPanel` para etapas, cronômetro real, progresso de tarefas e cancelamento contidos na página, sem cobrir menu. Campos e operações locais usam `BrainLoadingState`.
- Insights do analista reúnem critérios e ressalvas. Diagnóstico separa transporte completo de bloqueio por cobertura/campo/classificação; arquivos são preparados a partir da mesma geração.

## Indicadores

- Mercado residencial vertical total versus segmento. Equivalência global existente: **Luxo = Alto e Luxo; MCMV = Econômico**. Não se presume enquadramento jurídico individual no programa. Limiares de ticket descritos nos textos antigos não substituem essa regra confirmada de família.
- Lançamentos e vendas líquidas, VGL/VGV e participação. Oito trimestres em todos os nove produtos, conforme a referência única Luxo SP. Vendas assinadas preservadas; participação de vendas líquidas por faixa preserva numerador negativo quando o total é positivo; denominador não positivo permanece indisponível. Os demais quadros de participação mantêm a regra anterior.
- Valores monetários de fluxo em milhões, corrigidos pelo INCC-DI do fechamento. Campo nulo não vira zero porque vendas líquidas são zero. Reconsulta mensal por padrão e alternativa por tipologia seguem o contrato de recuperação monetária anterior: alternativa reconciliada recompõe somente o total, sem rateio por padrão.
- Onde o original contém análise semestral, usa-se o **último semestre completo encerrado até o trimestre escolhido**, e a mesma metade do ano em três anos comparáveis. Em3T2026,1S2026; em1T2026,2S2025. Não chamar janeiro–setembro de semestre. Tabelas também preservam comparação de dois anos completos anteriores.
- Preço por m² e ticket MCMV: fotografia histórica de fechamento, ponderada por estoque positivo. R$/m² explícito ou derivado de preço/área da mesma competência; Alto/Luxo separados no preço por m². Padrão cadastral atual não preenche padrão histórico ausente.
- Ticket dos relatórios Luxo: VGV vendido municipal (INCC-DI do fechamento) ÷ unidades líquidas vendidas detalhadas, família **Alto + Luxo** em uma série. Fórmula alterada a pedido da analista, conforme confirmação de Lucas em 10/12/2026; difere da interpretação anterior baseada no preço da oferta. Numerador/denominador e fontes por trimestre em `ticketAudit`; sem fallback para oferta ou divisão por unidades não positivas.
- Histórico de unidades vendidas do segmento: desde a decisão de Lucas em 10/12/2026, prioriza o mesmo fluxo detalhado das faixas de preço. Mercado total e VGV continuam municipais; divergência entre fontes registrada, sem redistribuição de unidades. Detalhado ausente não recebe fallback municipal silencioso. [Revisão e pendência do ticket](REVISAO_2026-12-10.md).
- Faixas de preço do LuxoSP preservam referências de2/4/6/8milhões, com faixa adicional explícita abaixo de2milhões para não descartar padrãoAlto válido. Preço nominal da tipologia no mês do fluxo, não definição do segmento. Unidades detalhadas precisam reconciliar com o agregado municipal; não inferir lançamentos de capacidade nem vendas da diferença de estoques.
- RankingsTop10 por bairro/capital; mínimo5projetos ativos para preçoLuxoSP,2em ambas as fotografias para valorizaçãoMCMV e mais de5no ranking nacional por padrão. Preço sem estoque positivo não ganha média. Empates ordenados por nome.
- Municípios/períodos faltantes propagamnull à soma; nenhuma coorte/exclusão municipal aplicada. Categorias desconhecidas permanecem auditadas e impedem atribuição arbitrária ao segmento, preservando o total quando válido. Fotografias parcialmente inválidas seguem isolamento/ressalvas do calculador03 reutilizado; divergências municipal/detalhado ficam explícitas.

## Coleta e memória

Cinco fontes por cidade: releases/Padrão, sales/Padrão, stock/Padrão, stock/Tipologia e histórico detalhadoVertical. Série começa emjaneiro do ano−3, limitada a2021, para cobrir preços, anos completos e semestres; histórico detalhado pelo contrato v2 existente. Sem locação, horizontal ou comercial.

Fila própria do01 com o transporte auditado: dois consumidores, portão global500ms, páginas sequenciais validadas, timeout/retry, pausa global429 e cancelamento. Não incorpora as novas consultas investigativas ainda locais do02. O calculador03, de-para compartilhado e recuperação monetária anterior são consumidos sem alterar seus comportamentos.

Configuração/token entram na sessão de worker; coleta, cálculo e históricos ficam nela. A página recebe só metadados e slides. JSON/CSV saem comoBlob do relatório completo. Troca de configuração/token, nova geração e desmontagem liberam sessão; cancelamento termina o worker. Não persistir histórico ou token no backend.

## PowerPoint editável

PréviaSVG e PPTX derivam das mesmas tabelas/quadros. Gráficos nativos com planilha embutida para **Editar Dados**, tabelasDrawingML, textos e geometria editáveis. Lacunas permanecem em branco também na planilha dos gráficos; zeros observados permanecem numéricos. Rankings com variação zero usam rótulos escuros externos. Tickets nos gráficos são apresentados em R$ mil, com unidade explícita; tabelas e CSV mantêm reais integrais. O JSON integral da geração é embutido no PPTX como auditoria agregada.

Institucionais da referência Luxo São Paulo reconstruídos em objetos: textos, estatísticas, nomes, cargos e contatos sãoeditáveis. Fotos, logos e ilustrações sãoimagens substituíveis, recortadas das referências autorizadas. Equipe/consultoria mantêm os nomes da referência; não representam conferência de quadro funcional atual. A reconstrução preserva identidade e conteúdo, sem alegar réplica pixel a pixel do raster original. Aprovação de reutilização limitada a3T2026; outras edições mostram pendência editorial.

O exportador mantém **uma página por vez** no portal de conversão, com progresso por página. Evita montar todos os slides simultaneamente. Cancelamento/troca de geração descartam download tardio. BibliotecasPPTX carregam sob demanda; não há nova consulta de mercado na exportação.

## Evidências e limites

Regressão final: **301 testes em 28 arquivos** dos modelos 01/02/03, shared, AppLayout e contratos FIERGS aprovados; build/TypeScript e lint dirigidos aprovados. Ensaios noEdge usam **API interceptada e fixtures sintéticas**, nunca token pessoal. Scripts e resultados finais ficam documentados em [EVIDENCIAS](EVIDENCIAS.md).

Não houve geração imobiliária autenticada, homologação numérica, observação de deploy, push ou escrita noMonday. Desenvolvimento independente do02 não resolve lacunas da origem: se uma capital também tiver ausência histórica, o01 exibirá a pendência correspondente. Próximo passo após publicação autorizada: gerarLuxoSP3T2026 com login, revisarJSON/CSV/PPTX pareados e conferir os demais recortes com suas fontes reais.

**Monday:** [DESAFIO — Estudos Entidades e Institucionais](https://brain381753.monday.com/boards/18398428946/pulses/12880538203) — `12880538203`.

## Faixas com fluxo incompleto — 01/12/2026

Os slides 14/15 e 19/20 usam o fluxo detalhado observado, sem exigir igualdade com o agregado municipal. Tipologia sem fluxo numérico inteiro é excluída com base parcial explícita; participações se referem somente ao fluxo incluído. Se nenhum fluxo válido resta, o quadro permanece indisponível. Não há percentual de tolerância aprovado nem estimativa do volume excluído.

Quando lançamento não traz fluxo explícito, a capacidade histórica da coorte pode ser utilizada, conforme calendário da pesquisa, se o total do intervalo conciliar com o municipal e não houver exclusões de fluxo. Não usa estoque cadastral atual. Sem conciliação, mantém o intervalo indisponível. Preço não é exigido em movimento observado zero. A correção foi verificada com fixtures; recuperação dos quatro slides reais depende de nova geração autenticada, pois o diagnóstico recebido não contém os registros individuais necessários.

## Varredura de fontes — 02/12/2026

Corrigidos três bloqueios reproduzidos por regressão: os quadros de faixas 14/15/19/20 não exigem estoque preenchido para usar lançamentos/vendas explicitamente observados; falha de transporte municipal não apaga esses fluxos detalhados, mantendo ressalva de base parcial; preços separados Alto/Luxo normalizam maiúsculas/minúsculas e espaços da mesma maneira que a equivalência compartilhada.

`flow-history.ts` valida ID, data, competência, integridade da fotografia e duplicatas independentemente dos campos de estoque. Não preenche estoque, preço ou fluxo. Capacidade histórica derivada continua exigindo conciliação municipal; duplicatas conflitantes, ausência de fotografia e preço ausente em fluxo contribuinte continuam impeditivos ou explicitamente parciais conforme o contrato anterior. Falta de estoque continua bloqueando preços ponderados. A leitura de fluxos fica restrita ao Modelo 01; calculadores 02/03 e políticas Secovi/FIERGS não foram alterados.

Versão de processamento: `2026-12-02-flow-history-v1`. [Evidência da varredura](VARREDURA_FONTES_2026-12-02.md). Sem nova geração imobiliária autenticada: as correções não comprovam recuperação dos quatro slides do diagnóstico real anterior. Para conferir, gerar novamente o recorte/edição e comparar diagnóstico, CSV e PPTX da mesma sessão.
