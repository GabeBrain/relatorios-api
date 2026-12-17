# Contrato comum dos relatórios institucionais

Decisão de Lucas,24/11/2026. Obrigatória para SP institucional, Fortaleza, Maceió, Modelo03 e futuras inclusões, especialmente Modelos01/02. Não pedir novamente a equivalência de padrões por cidade.

## Interface da ferramenta

### Padrão consolidado de conteúdo e revisão — Lucas, 17/12/2026

As correções de Lucas constituem o padrão dos relatórios da ferramenta; não ficam restritas
ao mensal/trimestral ou à cidade em que foram apontadas. Antes de criar/alterar uma apresentação,
conferir as soluções já aplicadas em SP institucional, Fortaleza, Maceió e Rio e reutilizar a
implementação existente quando aplicável. Identidade da entidade e metodologia específica
permanecem próprias; isso não autoriza criar outra convenção de gráfico/controle/exportação.

- **Séries temporais completas no slide.** Não dividir automaticamente uma série de 25 meses,
  17 trimestres ou 49 fechamentos móveis em partes de 13 observações. Ajustar o espaço/eixo e
  o posicionamento de rótulos preservando a leitura conjunta do histórico e das comparações.
  Paginação de tabelas extensas é um caso distinto e deve preservar totais e referências.
- **Destaque da competência no valor.** Aplicar a caixa da série com valor legível, como nos
  gráficos existentes de Maceió e na referência Manaus: texto branco em caixa verde para a
  série principal, no mês/trimestre selecionado e em seus equivalentes nos anos anteriores.
  Não substituir esse destaque por valor vermelho ou faixas verticais de fundo. Cor de uma
  série adicional segue a legenda e a convenção consolidada do quadro.
- **Curvas/valores/eixos:** linhas monotônicas, sem extrapolar extremos nem atravessar lacunas;
  valores acima dos próprios pontos, sem sobreposição/corte. Rótulos densos podem inclinar o
  eixo; meses abreviados em português e trimestre identificado. Usar os helpers geométricos
  existentes e verificar também as caixas dos destaques, não apenas texto simples.
- **Variações:** reutilizar o quadro cinza/verde existente do SP, agora exposto em
  `shared/ReportComparisonTable.tsx`, com comparação do mesmo período nos anos relevantes.
  Base ausente/zero não vira variação zero; valores indisponíveis permanecem identificados.
- **Revisão do conjunto:** conferir títulos completos, legenda/unidade/escala, ordem das
  categorias, referência versus página física, tabelas/totais, institucionais/equipe editáveis,
  estados e prévia/exportação pareadas. Loading/navegação/diagnóstico, preços Geobrain e regra
  horizontal continuam nos contratos compartilhados abaixo. Não basta corrigir um slide isolado.
- **Evidência:** testar com os períodos e volumes que motivaram a correção, além de casos
  sintéticos; a revisão de Manaus incluiu todas as séries agregadas do JSON real de outubro.
  As novas regras de revisão não comprovam migração ou homologação de cada motor existente.

### Produto horizontal — regra global de 16/12/2026

Lucas confirmou: **se um empreendimento horizontal tem padrão de preço, é condomínio de casas**.
O helper comum `src/features/shared/horizontal-product.ts` reconhece Compacto, Econômico,
Standard, Médio, Médio-Alto, Alto, Luxo, Super Luxo e equivalências já adotadas. Produto explícito
prevalece sobre padrão em outro campo; Horizontal sozinho, Fechado isolado e categorias
desconhecidas continuam pendentes. Dados brutos, recortes das entidades e validações históricas
permanecem próprios de cada motor. A regra consta nos critérios do diagnóstico e nos Insights
do Rio. [Inventário dos motores e evidências](REGRA_HORIZONTAL_GLOBAL_2026-12-16.md).

### INCC-DI — carregador comum

SP, Fortaleza, Maceió e Modelos 01/02/03 usam `shared/incc-loader.ts`, com a série oficial em
`shared/incc-di.json` e
atualização pela função `incc-di` quando falta a competência-base. Guardar a série e sua
proveniência no resultado da geração; prévia, diagnóstico e exportação reutilizam o mesmo
resultado. Falha ou mês ainda não publicado deve explicar o bloqueio dos quadros dependentes,
sem adotar o índice anterior silenciosamente. O helper compartilha transporte e validação;
cada relatório mantém sua política de correção monetária. Caminho SP antigo é adaptador.
Maceió e Modelos01/02/03 foram migrados após a conclusão de Fortaleza, por orientação de
Lucas. Recuperação de VGV e exclusões do Modelo02 recebem a mesma série da geração, sem
consultar outra cópia. Os antigos snapshots SP/Fortaleza foram centralizados; não criar
JSON de índices por modelo. [Matriz da migração](INCC_COMPARTILHADO_2026-12-15.md).

A série utilizada é o INCC-DI nacional da FGV; o Sinduscon-PR é fonte de consulta, sem
regionalizar a série por UF. Não selecionar índices municipais pelo estado do relatório.

### Preços — padrão de desenvolvimento para qualquer relatório

Determinação de Lucas em 15/12/2026, registrada também no `AGENTS.md`: usar por padrão o contrato
Geobrain `geobrain-market-v1` e o helper `shared/geobrain-price-contributions.ts`. Plantas Padrão
com estoque histórico positivo e não Futuro; ticket da oferta = Σ(qty×preço)/Σqty; R$/m² =
Σ(qty×preço)/Σ(qty×área privativa). Sem média de razões, ponderação pelo estoque restante ou
substituição por cadastro atual. Lacunas permanecem explícitas; quantidades conservam seu próprio
universo. Exceções metodológicas precisam de decisão expressa, documentação e testes; o ticket de
vendas confirmado para o Modelo 01 permanece uma exceção de indicador. A regra vale para todos
os relatórios, sem declarar os motores antigos automaticamente migrados ou homologados.

Referência de carregamento confirmada em 24/11: o painel efetivo de geração do SP foi extraído para `shared/ReportGenerationPanel.tsx`. Usar esse painel (diretamente ou via `ReportLoading`): banner Brain compacto e cartões em duas colunas no desktop, tempo real, progresso e cancelamento. Não copiar lista própria nem o antigo logo grande. O adaptador SP também consome a mesma implementação. [Evidências e insights Modelo 03](modelo-03/INSIGHTS_2026-11-24.md).

O conteúdo de cada relatório mantém sua referência, marca, gráficos e recorte. Os controles da ferramenta são comuns, pois todos pertencem ao mesmo sistema/menu.

- **Referência de navegação: Maceió.** Botões numéricos compactos, Anterior/Próximo, número ativo destacado, linha “Slide N · título” e botão “Ampliar slides”. Modal com mesma largura/altura, navegação e posição preservada. Tooltip mantém título completo sem colocar85títulos longos em botões diferentes. Sequência disponível é respeitada mesmo com lacunas. No Modelo03 os botões representam páginas físicas, incluindo continuações; posição original permanece no diagnóstico/detalhes.
- **Referência de carregamento: SP institucional.** Usar `shared/ReportLoading.tsx`, que compõe o BrainLoadingState existente: logo/movimento, fase, descrição e tempo real. Contenção dentro da página, sem portal sobre menu nem overlay de viewport. Conteúdo cresce conforme as etapas próprias do motor, sem cortar o logo ou cancelar. Progresso existente permanece real; sem percentual inventado. Pausa429 mantém mensagem e cancelamento. Campos/carregamento local seguem variantes Brain existentes.
- **Controles compartilhados:** `ReportSlideNavigation`, `ReportSlideHeading`, `ReportSlideDialog` de `shared/ReportSlideControls.tsx`. Não copiar implementação para o novo modelo. Exportações/editores/metodologia/insights específicos permanecem, sem alterar os cálculos para padronizar o visual.
- **Configuração Modelo03 preservada:** entidade/referência, UF/cidade, seleção RM, competência, periodicidade e ano não foram objeto desta padronização. Lucas confirmou que essa área já está correta. Novos modelos devem adaptar seus próprios filtros, sem uniformizar à força os recortes de negócio.

## Equivalência única de padrões

Fonte executável: `shared/standard-families.ts`.

| Família do relatório | Padrões da API |
|---|---|
| Compactos | Compacto |
| MCMV | Econômico |
| Médio Padrão | Standard, Médio, Médio-Alto |
| Luxo | Alto, Luxo |

Famílias já agregadas são reconhecidas pelo helper. A API bruta permanece intacta. O quadro por padrão detalhado pode continuar apresentando os sete padrões quando a referência pede isso; o de-para é aplicado quando o quadro exige quatro famílias. Não fundir tipologia (Garden/Cobertura), produto horizontal, dormitórios ou estágio com padrão. Não descartar categoria desconhecida nem convertê-la emzero. Fonte não concluída, faltas de cobertura e inconsistências continuam identificadas. Esta equivalência é convenção editorial dos relatórios, não comprovação jurídica individual de enquadramento MCMV.

SP usa o objeto compartilhado nos segmentos; Fortaleza deriva dele os sete padrões reconhecidos; Maceió e Modelo03 delegam sua função de família ao helper comum, preservando tratamento anterior de categoria desconhecida. Mudanças futuras no de-para devem ser explícitas e registradas aqui, sem duplicar listas divergentes por modelo.

## Integração e validação para próximos modelos

1. Consumir componentes/política compartilhados; manter os filtros e a referência do conteúdo.
2. Conferir primeira/última página, navegação direta/Anterior/Próximo, ampliação/fechamento e continuidade de edição/exportação.
3. Conferir carregamento lento, pausa/cancelamento, sucesso/vazio/erro em desktop/celular, claro/escuro; manter menu acessível.
4. Conferir agrupamento das sete categorias, conservação de totais e comportamento explícito para categoria desconhecida.
5. Registrar no documento vivo os componentes usados, estados verificados e limites de dados reais. Fixture visual não é homologação numérica.

**Monday:** [DESAFIO — Estudos Entidades e Institucionais](https://brain381753.monday.com/boards/18398428946/pulses/12880538203) — `12880538203`. Referência documental; nenhuma escrita autorizada nesta rodada.

## Evidência da implantação em24/11/2026

120testes em10arquivos, tipos/lint/build aprovados. `report-shell.test.tsx` cobre sequência com lacunas, extremos, modal e posição, cancelamento/tempo e equivalência única nos consumidores. Seis cenários de `scripts/diagnostics/report-shell-visual.mjs` montam os componentes reais SP/Fortaleza/Maceió em desktop claro/celular escuro, com carregamento deliberadamente lento e cancelável, navegação e ampliação. Sete cenários de `modelo03-visual.mjs` incluem três periodicidades, estados de sucesso/vazio/erro/sem token/429, modal e downloads JSON/CSV/PPTX lidos. Capturas inspecionadas. Artefatos locais em `.local-inputs/relatorios-lucas/shared-shell-2026-11-24/` e `modelo-03/visual-2026-11-24/`.

O formulário Modelo03 permaneceu byte a byte igual no trecho de configuração, SHA256 `b5729bd71401e22133daca2e8e35dbf260b8590f5d233bf7738904faa570af02`. Dados das verificações são fixtures offline/interceptadas; não houve coleta imobiliária autenticada nem observação de deploy. A entrega comprova interface/política compartilhada, não nova homologação numérica dos relatórios.
