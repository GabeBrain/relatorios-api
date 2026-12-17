## 17/12/2026 — Relatórios: reutilizar o padrão consolidado de séries e variações

Lucas reforçou que as correções estabelecem um padrão da ferramenta, abrangendo novos relatórios,
não apenas o mensal/trimestral da cidade corrigida. Manaus remove divisão automática de séries e
faixas de fundo; competência destacada no valor como no Maceió/referência. O quadro de variações
existente no SP foi extraído sem mudar geometria/formatação default para
`shared/ReportComparisonTable.tsx`; SP e Manaus usam a mesma implementação. A extração não cria
outra identidade de interface. `line-layout.ts` aceita métricas/formatador opcionais para reservar
as caixas dos destaques; defaults dos demais consumidores preservados.

Revisão exige conjunto de slides e paridade prévia/PPTX, usando também dados do caso real.
[Contrato e referências consolidadas](../features/relatorios-institucionais/PADRAO_COMPARTILHADO.md).

## 10/12/2026 — Relatórios: agendamento sem depender de frames da aba

`b3d2660e`: MessageChannel para yields e worker compartilhado para esperas positivas na janela; timers nativos dentro dos workers de relatório. Preservar pacing/Retry-After/cancelamento e progresso real. Relógio Brain sincroniza ao retornar; watchdog do Modelo 01 observa enquanto visível. ReportLoading/ReportGenerationPanel/BrainLoadingState mantidos, sem fluxo visual novo.

html-to-image 1.11.13 aguarda requestAnimationFrame após decode, suspendendo capturas quando a aba fica oculta. Plugin Vite remove essa espera para todos os consumidores, sem substituir APIs globais. Biblioteca fora de optimizeDeps para paridade dev/build; mudança da dependência exige revisão explícita. Congelamento/descarte e suspensão do computador permanecem limites do processamento cliente. [Provas e abrangência](../features/relatorios-institucionais/modelo-01/SEGUNDO_PLANO_2026-12-10.md).

## 10/12/2026 — Modelo 01: cálculo sem avanço tem interrupção recuperável

Após relato de 120 minutos em 11/27, o cliente encerra o worker quando o cálculo local fica 120 segundos sem mensagem de progresso. O erro existente oferece nova tentativa e preserva filtros. O prazo começa somente em `calculations`, reinicia nos avanços de quadro/cidade/mês e é limpo ao terminar/cancelar. Coleta/429 seguem o contrato atual. Índice histórico por geração elimina a serialização integral repetida na origem do gargalo; progresso continua real e usa ReportLoading/BrainLoadingState existentes. [Evidências e limites](../features/relatorios-institucionais/modelo-01/DESEMPENHO_2026-12-10.md).

## 04/12/2026 — Acabamento dos Modelos 01/02/03 e curvas editáveis

Pedido de Lucas: usar SP/Maceió como base, Tahoma em todos os textos dos relatórios, marca branca/amarela comum, divisórias 48 pt e suavização das séries dos três modelos. `shared/report-visuals.ts` centraliza a identidade e a curva monotônica já usada pelo Modelo 03; ausência interrompe cada série, sem extrapolação entre observações. Os renderizadores e o tema PPTX usam Tahoma, incluindo medição e XML de gráficos.

Nas faixas do Modelo 01, o PowerPoint mostrou extrapolação e corte de curvas com a spline nativa. A exportação usa os mesmos caminhos/valores/marcadores SVG da prévia, convertidos em formas/textos DrawingML editáveis, como o Modelo 03. Colunas/rankings permanecem gráficos com planilha embutida. A consequência é explícita: curvas vetoriais são editadas por objetos; não recebem gráfico nativo duplicado. [Evidências e limites](../features/relatorios-institucionais/REVISAO_VISUAL_MODELOS_2026-12-04.md).

Mantidos rota lazy, ReportLoading/ReportGenerationPanel, ReportSlideControls e exportadores existentes. Menu do Modelo 01 autorizado nesta sessão, preservando o recolhimento móvel. Não altera coleta, cálculos, configuração geográfica ou política editorial.

## 30/11/2026 — Modelo 01: nove relatórios e conteúdo institucional editável

Rota lazy `/rebrain/relatorios-institucionais/modelo-01`, sem entrada no menu, seguindo o pedido de Lucas. Reutilizados `ReportSlideControls`, `ReportLoading`/`ReportGenerationPanel`, `BrainLoadingState`, shell móvel e catálogo autorizado via `useGeoApiScope`. Sucesso, vazio, parcial, erro, sem token e cancelamento exercitados em página real com rede interceptada, desktop/celular e carregamento deliberadamente lento. Nenhum primitive ou token visual global novo.

Nove matrizes derivadas dos originais; cálculos/fontes residentes em worker, exportação por uma página de cada vez, sem clonagem bruta. Institucionais autorizados para 3T2026 reconstruídos como textos/números/contatos editáveis e imagens substituíveis. Gráficos e tabelas nativos mantêm ausência e zero distintos, inclusive no XLSX. [Contrato](../features/relatorios-institucionais/modelo-01/README.md) e [evidências/limites](../features/relatorios-institucionais/modelo-01/EVIDENCIAS.md). API real e homologação após publicação ainda pendentes.

## 30/11/2026 — Imprensa: coleta e dados brutos residentes no worker

A geração regional passa a ter uma sessão de worker por relatório: recebe configuração/token, coleta e calcula dentro do worker, conserva as fontes completas e devolve somente a prévia/metadados. JSON/CSV saem como Blob pela mesma sessão; PPTX obtém dela a auditoria completa. Troca de configuração/token, nova geração e desmontagem liberam a sessão. Cancelamento da geração termina o worker; exportações canceladas descartam resultados tardios. Nenhuma persistência ou novo cache de API. `sourceStorage: worker` distingue a prévia de metadados do relatório completo, impedindo exportar os arrays vazios como se fossem dados reais. Mantidos ReportLoading/ReportGenerationPanel e layout existente, sem novo primitive ou desvio de lazy-loading. Motivo: erro real de clonagem/falta de memória no Sudeste com152municípios. [Evidência, testes e limites](../features/relatorios-institucionais/modelo-02/MEMORIA_SUDESTE_2026-11-30.md).

## 26/11/2026 — Institucionais Imprensa: sequência regional e nome público

Pedido do usuário renomeia Modelo 02 para Institucionais Imprensa. Rota canônica lazy `/rebrain/relatorios-institucionais/institucionais-imprensa`, com redirect da rota anterior e mesmo shell móvel. Mantido acesso só por rota. Manifesto inspecionado dos cinco originais define sequência, referências e apresentação; painéis partilhados entre SVG e gráficos nativos PPTX, com tabelas DrawingML e artes institucionais originais aprovadas para 3T2026. Controles Maceió (`ReportSlideControls`) e loading SP (`ReportLoading`/`ReportGenerationPanel`) preservados. Sem primitive global novo. [Evidência e limites](../features/relatorios-institucionais/modelo-02/EXECUCAO_2026-11-26.md).

## 24/11/2026 — Contrato único da ferramenta de relatórios automáticos

**Decisão de Lucas:** navegação/numeração/ampliação de SP institucional, Fortaleza e Modelo03 seguem Maceió; carregamento de Fortaleza, Maceió e Modelo03 segue a animação/identidade do SP institucional. Conteúdo do relatório pode ter marca/referência própria, mas o shell da mesma ferramenta/menu não muda de sistema visual. A configuração de entidade/cidade/RM/período do Modelo03 deve permanecer intacta.

Reutilizar `ReportSlideControls.tsx` (botões numéricos, Anterior/Próximo, título, modal) e `ReportLoading.tsx` (BrainLoadingState do SP em região da página, sem cobrir menu). Nova variação por relatório exige decisão explícita, não cópia local. APIs/cálculos/exportações/editores específicos preservados. Obrigatório para futuras inclusões dos modelos01/02 e relatórios posteriores. [Contrato permanente](../features/relatorios-institucionais/PADRAO_COMPARTILHADO.md).

**Padrões globais confirmados:** Compactos=Compacto; MCMV=Econômico; MédioPadrão=Standard/Médio/Médio-Alto; Luxo=Alto/Luxo. Implementação única em `shared/standard-families.ts`. Não reconfirmar por cidade/modelo nem duplicar listas divergentes. Quadros que pedem sete padrões brutos conservam essa granularidade; o agrupamento em quatro famílias usa este contrato. Categoria desconhecida não é silenciosamente descartada.

## 23/11/2026 — Maceió: download PowerPoint editável

Reutilizados Button, BrainLoadingState de operação, portal temporário e conversor DrawingML compartilhado. Ação na prévia mensal/trimestral exige geração concluída no mesmo recorte; informa edição por objetos e imagens substituíveis. Worker prepara auditoria sem chave de sessão; progresso por páginas convertidas e cronômetro real, cancelamento disponível. Mudança de geração cancela e impede arquivo obsoleto, erro mantém retry e portal é descartado. Sem nova rota/primitive/token visual ou coleta de mercado; bibliotecas PPTX sob demanda. [Contrato e evidências](../features/relatorios-institucionais/maceio/EXPORTACAO_PPTX_2026-11-23.md).

## 23/11/2026 — Maceió: superfícies analíticas e semântica das tabelas

Reutilizados componentes SVG do relatório e os modelos de referência. Superfície analítica limpa antes das tabelas dinâmicas ou aviso de fonte para impedir números residuais do raster; títulos e rodapés preservados, rótulos de oferta redesenhados. IVV distingue calendário/área e contagem/taxa; null interrompe linhas. Títulos da interface/diagnóstico acompanham seleção, categoria quatro ou mais explícita e ausência conhecida de oferta tem mensagem própria. Nenhum primitive, token, endpoint ou fluxo de carregamento novo; worker e BrainLoadingState existentes preservados. Sucesso, parcial, categoria vazia e fonte inválida cobertos em testes; quatro cenários desktop claro/celular escuro percorreram as 169 posições. [Evidências e limites](../features/relatorios-institucionais/maceio/VARREDURA_COMPLETA_2026-11-23.md).

## 23/11/2026 — Maceió: geração parcial e fechamento explícitos

Lucas autorizou isolar empreendimentos inconsistentes e continuar com a base válida, com logs e CSV para correção. Reutilizados avisos por slide, seção de diagnóstico, Button e worker cancelável/BrainLoadingState existentes. Dados anteriores não preenchem fotos ausentes; `partialSlides` e avisos identificam cobertura. CSV identificado é separado do JSON agregado e descartado ao trocar geração.

Mês/trimestre ainda em andamento impede geração, com motivo visível e proteção no hook, usando SãoPaulo. Estoques/preços/IVV/escoamento usam base válida explícita; negativos legítimos renderizam unidades com sinal/eixo zero. CAGED atrasado usa competência real autorizada e exibida no gráfico/interface/JSON, sem mudar datas dos valores. Anos/janelas sem INCC não contaminam os cobertos. [Regras e evidências](../features/relatorios-institucionais/maceio/VALIDACAO_3T2026_2026-11-23.md). Nenhum primitive, token visual ou rota nova.

## 18/11/2026 — Maceió: contingência CAGED identificada por versão

Pedido de Lucas para corrigir fontes pendentes. Consulta CAGED online permanece prioritária; em transporte/5xx/404, cópia de agregados reais verificada noBigQuery entra sob demanda, com versão/data/cobertura explícitas. Autorização/limites não são contornados;200inválido e competência sem cobertura permanecem indisponíveis. Asset não se atualiza automaticamente nem elimina a necessidade de reparar a ponte online. [Contrato/proveniência/limites](../features/relatorios-institucionais/maceio/CAGED_CONTINGENCIA_2026-11-18.md).

Mantidos BrainLoadingState/etapaCAGED, cancelamento/troca de geração, retry e primitives existentes. Aviso de contingência fica na interface/origem eJSON, fora da arte do estudo. Falhas porallowlist, sem corpos privados/credenciais. Divisão anual/mensal conserva método do original, sem transformar ausência emzero. Validação comCAGEDreal eAPIimobiliária sintética, sucesso/vazio/erro, desktop/mobile e claro/escuro. Sem novo primitive/token/rota. Implementação`e67ac127`.

## 17/11/2026 — Relatórios: diagnóstico JSON com cobertura e validação explícitas

**Autor/origem:** Codex, pedido de Lucas. [Convenção](./REPORT_DIAGNOSTIC_STANDARD.md) definida a partir de um diagnóstico real Maceió:55slides pendentes apesar de todas as fontes imobiliárias coletadas. Padrão inclui seleção/schema/versão, transporte separado de validação, cobertura por competência, categorias/contagens reais, somas e ausências, critérios e limitações. Campos permitidos explicitamente, sem credenciais, IDs/nomes/endereços ou históricos individuais. Aplicado aos dois modelos Maceió, referência ao criar/evoluir os demais diagnósticos, sem migração automática de todos os motores ou compartilhamento de regras de negócio.

Mantidos worker, BrainLoadingState, cancelamento/retry e descarte de resultado antigo. Não há nova consulta nem persistência no backend. Rótulos detalhados ficam no arquivo; a interface mantém resumo e download. Fonte transportada não vira indicador aprovado automaticamente. A classificação real de tipologias/padrões de Maceió segue pendente até obter os rótulos por essa auditoria.

## 12/11/2026 — Relatórios: exportador DrawingML compartilhado

SP e Fortaleza mensal/trimestral reutilizam `shared/native-pptx.ts`: DOM visível → objetos nativos, com tabelas reais para listas, geometrias livres para SVG, gradientes e imagens individuais. Primitives, rota lazy e BrainLoadingState existentes mantidos; sem dependência nova. PDF visual segue separado. Não há rasterização silenciosa de um gráfico sem suporte. Fotos podem ser recortadas em PNG individual para preservar a moldura, continuando objetos de imagem independentes no PPTX. Edição de célula respeita cor/alinhamento e auditoria do ajuste. Consultoria Fortaleza16pessoas usa o mesmo editor de equipe. [Contrato, limites e provas](../features/relatorios-institucionais/PREVIA_EDITAVEL_2026-11-12.md).

## 12/11/2026 — Edição na prévia de Fortaleza e SP

**Autor/origem:** Codex, pedido de Lucas. Editor compartilhado usa os primitives existentes (Details, Select, Input, Textarea, Checkbox e Button): seleção no slide/lista, texto, cor, tamanho em pt, posição, negrito, ocultar, adicionar e restaurar. Estado por posição original durante a sessão; troca de geração/competência restaura a composição automática. Ajustes não são persistidos no servidor e não recalculam indicadores. PDF/PPTX recebem a mesma camada visual; auditoria de exportação inclui texto original e ajuste manual. Seleção não aparece no arquivo. Dados da API preservados. Não há chamada adicional à API.

Fortaleza: textos estáticos das artes agora são SVG nativo Tahoma, extraídos no PowerPoint original aberto somente em leitura; títulos principais de pelo menos30pt. Retratos substituídos pelos arquivos embutidos de maior resolução disponível, sem ampliação artificial, e separados em imagens individuais no PPTX editável. SP mantém retratos individuais editáveis e controles de upload existentes; a camada compartilhada usa Tahoma e promove os títulos principais da prévia a30pt. O quadro institucional composto continua substituível inteiro; a qualidade máxima dos retratos que só existem nesse composto depende do original ou de upload.

**Validação:** testes de estado/isolamento/restauração, integração dos dois relatórios e Edge com edição de texto existente, navegação, restauração e extração nativa para exportação. Não equivale a homologação de cálculo ou execução autenticada GeoBrain. Testes e capturas locais usam dados sintéticos onde não há histórico individual no JSON. Publicação ainda depende de autorização.

## 11/11/2026 — SP: tipografia editorial nativa e densidade dos retratos

Mantidos rota lazy, SpSlideContent e exportador existentes. Textos editoriais antes rasterizados recebem camadasSVG Tahoma nas medidas da arte, com fundos locais medidos da referência; logos/QR/screenshots permanecem ilustrações. Sumário40px equivale a30pt noPPTX. Retratos separados preservam arquivos/crop originais e densidade efetiva até4×; sem novo primitive, fonte instalada, biblioteca ou token global. Tema da plataforma preservado; [contrato e verificação](../features/relatorios-institucionais/sp/CORRECOES_ANALISTA_2026-11-11.md).

## 10/11/2026 — Fortaleza: diagnóstico local e editorial final

Ao concluir a geração, worker de módulo prepara o JSON de situação/valores agregados dos slides; snapshot disponível por Button, sem nova consulta. Chave de sessão excluída do payload do worker; credenciais/fotos/históricos brutos fora do JSON. BrainLoadingState de campo com tempo e botão irmão de cancelamento, worker encerrado em cancelamento/troca/desmontagem; não muda o primitive compartilhado. Editor final usa Input/Textarea/Select/Button e fotos em memória, guardas contra conclusões tardias. Quadro59é substituído inteiro por ser imagem no original. Rota e slides continuam lazy, sem dependência/biblioteca global nova. [Contrato e limites](../features/relatorios-institucionais/fortaleza/MENSAL_SLIDES_56_60_DIAGNOSTICO_2026-11-10.md).

## 10/11/2026 — Fortaleza: geografia definida pelo relatório

Pedido explícito do usuário: retirar UF/município/recorte territorial da tela, pois o original define Fortaleza, RM ou conjunto por slide. Configuração passa a tipo/mês ou trimestre/ano. UseGeoApiScope continua carregando o catálogo paginado, valida a capital com grafia autorizada e exige as cinco cidades antes de consultas pesadas. CE interna precede a identificação da capital. Sem fallback IBGE ou redução silenciosa para subconjunto. Retirada somente do GeoApiScopeSelector visual desta rota, por instrução do usuário; não muda o padrão de telas com geografia livre. Mantém BrainLoadingState no cartão, rota lazy e primitives Select/Button/Tabs existentes. [Entrega e limites](../features/relatorios-institucionais/fortaleza/MENSAL_SLIDES_46_55_2026-11-10.md).

## 09/11/2026 — Fortaleza: composição editorial fiel ao original

Slides1–10 ficam em módulo lazy dentro da rota existente; fallback BrainLoadingState, navegação Button/Tabs e ampliação Dialog. O conteúdo editorial preserva cores, fonte Montserrat local e canvas16:9 dos originais, isolado por classes `fortaleza-intro-*`; esses valores pertencem ao relatório e não alteram tokens/tema da aplicação. Arte nativa extraída em leitura, campos variáveis nas medidas do Office e avisos de fonte/capacidade fora da lâmina. Sem novo primitive global; [contrato e limitações de fidelidade](../features/relatorios-institucionais/fortaleza/SLIDES_01_10_2026-11-09.md).

## 29/10/2026 — Estimativas: prévia de exportação configurável

Modal ampliado com tabela compacta de50linhas, cabeçalhos fixos e colunas ocultáveis/restauráveis, inspirado no BasePreviewPanel das coletas Quanti (somente leitura). Arraste nos cabeçalhos e alternativas por teclado/menu, com semântica de tabela HTML e anúncio de mudanças. Estado de colunas compartilhado pela prévia e exportador; Excel completo e CSV analítico seguem a ordem/omissões, sem mudar valores/linhas. Contrato estrutural candidato permanece intacto. Primitives Button/Dialog/DropdownMenu e tokens SE existentes; sem biblioteca nova. Fonte: seção13 do plano essencial e evidência de29/10. Nenhuma mudança do aceite anterior implica aprovação deste novo formato.

## 28/10/2026 — Estimativas: ações junto ao cabeçalho

Refinamento pedido por Gabriel: comparar/baixar/marcar/configurar agrupados ao lado do título das curvas, sem faixa exclusiva vazia. Fundo transparente inclusive em hover, sem sombra; varredura verde breve somente no texto, desativada com movimento reduzido. `Estimativas aprovadas` substitui Finotti nos rótulos de navegação, mantendo autoria técnica/IDs/modelos/contratos e explicitação de que disponibilidade matemática não homologa importação. Usa os mesmos primitives/tokens. Fonte: refinamento da seção12 do plano essencial e evidência `compactActions`.

## 28/10/2026 — Estimativas: painel lateral e quadro atômico

Conceito aprovado por Gabriel: configurações no Sheet direito existente; página principal centrada na busca/curvas e nas ações de comparar/baixar. Galerias informativas amplas e paginadas substituem listas estreitas; raio12px local autorizado, mantendo os tokens globais. Esgotados somente informativos, sem ação de inclusão no mapa. Dois controles de apresentação empilhados alternam o próprio estado. Comparação anuncia a tarefa e a quantidade selecionada. Detalhe persistente publica identidade e resultados como um quadro único, mantém o anterior esmaecido até concluir, rejeita respostas antigas e prepara até dois vizinhos em cache. Primitives Button/Sheet/Dialog/Input e BrainLoadingState existentes, sem alterações de motores ou biblioteca gráfica. Fonte: seção12 do plano essencial e `settingsAndBuffer` na evidência do mapa.

## 28/10/2026 — Estimativas: clique explora e comparação é um modo

Pedido posterior de Gabriel substitui a semântica de clique anterior: card explora por padrão; modo Comparação habilita seleção e ações acima do mapa. Barra inferior retirada. Detalhe com curva dominante, indicadores e controles abertos; método/dados/backtest em vistas próprias, sem expanders na visão principal. Carrossel discreto respeita a ordenação visual do mosaico. Série histórica completa, projeção atual após último registro; datas passadas só no backtest. Diagnóstico real Maragogi mostrou registros trimestrais ocultos por linhas mensais sem pontos: pontos agora aparecem, com guia pontilhado puramente visual entre registros, sem criar valores ou alterar métricas. Padrões Button/Dialog/BrainLoadingState e tokens preservados; pulso respeita movimento reduzido. Fonte: seção11 do plano essencial e evidências `directExploration`.

## 28/10/2026 — Estimativas: controles abertos e ação dentro do card

Pedido explícito de Gabriel: menos caixas, sem expanders para acessar filtros/ações e cantos mais suaves nos minicards. Resumo e grupos de controles passam a usar espaço e divisores, sem perímetro; filtros/duração/tipo ficam visíveis. Listas extensas de motivos usam Dialog. Card é artigo com botões irmãos para selecionar e explorar; foco retorna ao acionador. Raio8px somente nos cards do mapa, exceção local autorizada ao raio2px canônico, registrada no mapa SE sem editar tokens. `AnalysisFilters` é composição da feature com primitives existentes, sem novo primitive compartilhado. Motores e contratos intactos. Fonte: refinamento editorial da seção10 do plano essencial.

## 28/10/2026 — Estimativas: mapa de curvas como panorama

Mapa SVG leve como vista inicial, com densidades mini/detalhada e lista alternativa. Mesma seleção central, detalhe e exportação; card seleciona e faixa de inspeção oferece Explorar curva separadamente. Resumos em worker, blocos de 16, prioridade inferior às interações; nenhuma chamada adicional à API por vista. Cor indica quantidade prevista, sem interpretação de confiança; hachura representa ausência de referência Finotti. Miniaturas percentuais com escalas temporais iguais e lacunas preservadas; detalhe absoluto existente. Tokens canônicos intactos e BrainLoadingState reutilizado. Plano técnico e aceite na seção 10 do [plano vigente](../features/estimativas-vendas/PLANO_FLUXO_ESSENCIAL_V1_2026-10-28.md).

## 28/10/2026 — Estimativas: experiência única após grill

Decisão posterior: remover as jornadas científicas/operacionais separadas e suas páginas, preservando lógica pura e contratos usados na versão única. Universo hierárquico com seleção múltipla; card é botão `aria-pressed` para seleção, com Explorar curva separado. Pulso breve e sombra oliva usam tokens atuais, com movimento reduzido respeitado. Datas vêm dos registros disponíveis; sliders/calendário e arraste do início foram retirados. Cada empreendimento inicia no seu último período; comparação usa percentual e tempo relativo, enquanto carteira exige data comum. Excel analítico direto é a ação principal, evidências secundárias. Não há novo primitive compartilhado, token ou motor gráfico. A decisão de fluxo anterior abaixo é registro da versão substituída. [Plano vigente, seção 9](../features/estimativas-vendas/PLANO_FLUXO_ESSENCIAL_V1_2026-10-28.md#9-simplificação-após-grill--decisões-e-execução-em-2810).

## 28/10/2026 — Estimativas: exploração temporal e exportação revisada

Contexto: a jornada científica exigia escolher estudo e executar antes de ver curvas. A nova entrada apresenta empreendimentos após a carga e usa o mesmo gráfico para projeção e comparação histórica.

Escolha: `experience/` orquestra universo completo, controles e seleção explícita; motores e políticas continuam em seus módulos. Worker ES persistente recebe snapshot uma vez, prioriza detalhe/lista e usa cache limitado; resultados antigos são identificados durante atualização e nunca recebem rótulo da configuração nova. O cache quente é exibido diretamente. Não há persistência de base privada/token na URL ou armazenamento adicional.

Consequência: filtros e zoom não consultam novamente a API nem alteram a seleção; revisão de exportação congela IDs/período e recalcula o que falta. Arquivos candidatos permanecem NÃO IMPORTAR enquanto contrato externo estiver pendente. GeoApiScopeEngine, BrainLoadingState, Dialog/Select/Input/Button, Recharts e tokens SE v0.1 preservados. Preparação operacional e estudos anteriores acessíveis secundariamente. [Plano e evidências](../features/estimativas-vendas/PLANO_FLUXO_ESSENCIAL_V1_2026-10-28.md).

## 27/10/2026 — Estudos de estimativas e processamento local

Rota lazy de Estimativas passa à jornada de estudos científicos; a preparação operacional é carregada sob demanda em acesso secundário, preservando o estado da bancada ao voltar. Primitives Select/Dialog/Button, GeoApiScopeEngine, BrainLoadingState e tokens Geobrain v0.1 intactos. Novo conteúdo usa Archivo/JetBrains conforme fundação SE; shell legado mantido. Sem novo primitive ou token.

Inventário/retrospectiva em worker dedicado por operação, encerrado no cancelamento/troca de sessão; cache em memória por snapshot+protocolo. Vite `worker.format='es'` permite chunks dinâmicos dos comparáveis Finotti: o formato IIFE padrão rejeita code splitting. Worker é criado como módulo; demais workers também passam a sair como ES, sem alteração de seus contratos. Build e jornada do estimador em preview local8084 conferidos; não declara QA funcional de outros módulos. Regressões/gates e estados cobertos no [plano científico](../features/estimativas-vendas/PLANO_BANCADA_CIENTIFICA_CURITIBA_2026-10-27.md). Sem push/deploy; acabamento visual aguarda ZIP aprovado.

## 22/10/2026 — Correção: proteção por lote sem exigir conferência humana extra

A decisão anterior bloqueava continuação por unknown/reserva, excedendo o pedido de recuperação. Gabriel rejeitou esse requisito. A interface agora permite continuar as outras etapas quando o servidor confirma ausência de leitura em andamento; desconhecida fica indicada, sem repetição automática e sem exigência de avaliação pela equipe. Não muda identidade/tokens ou bancada parcial. Erro de consulta e chamada ainda running continuam impedindo início paralelo. Entrega não passa a significar cobertura completa por inferência. Estado/publicação no diagnóstico Rolândia22/10; publicar controlador+reviewer/frontend, sem migration.

## 22/10/2026 — Bancada parcial e consulta de retomada

Falha de imagem retornava à preparação e escondia achados já persistidos. Revisão sem relatório agora permite trabalhar nos resultados salvos, com cobertura incompleta explícita e entrega bloqueada. StudyRecoveryPanel reutiliza cp-panel, Button, tokens Geobrain e CorretorLoadingState; oferece materiais/resultados e nova consulta, sem execução automática. Review_status é somente leitura, limitado ao owner/estudo/versão/documento, sem valores de consumo no produto. Falha de consulta ou tentativa com retorno desconhecido não libera continuar; preparação preserva materiais/contexto e volta à bancada parcial após interrupção. Cache de completed e decisões humanas permanecem. Nenhum novo token ou desvio de lazy-loading. Prévia isolada desktop/mobile/claro/escuro e checagens locais, sem homologação remota; diagnóstico e sequência no documento Rolândia22/10.

## 19/10/2026 — Exclusão acessível para estudos incompletos

Gabriel pediu mapear a exclusão e dar acesso por lixeira antes de concluir análise. Diagnóstico: preparação incompleta retornava antes do cabeçalho com lixeira; carteira não oferecia a ação. DELETE antigo podia falhar por referências de cadastro/materiais ou apagar consumo em cascade. Implementada exclusão lógica preservando materiais, decisões e registros de uso. Lixeira na carteira/cabeçalho e na preparação autenticada; rascunho apenas local tem descarte local com confirmação. Login e confirmação obrigatórios para registro salvo; estudo só some após true do banco. Execuções prepared/running bloqueiam remoção. Limpeza local compara hash para preservar rascunho de outro estudo. Reenvio idêntico inicia outro registro ativo, sem ressuscitar o removido.

**Dependência nova:** aplicar manualmente `supabase/migrations/20261019182241_corretor_study_trash.sql` antes do Publish. RPC invoker com helper privado para ler execuções protegidas, validando identidade; sem expor tabelas de consumo ou ampliar leitura. Sem migration aplicada, exclusão informa pendência e preserva o estudo. Nenhum SQL remoto ou registro real excluído. Não requer Edge nova. [Mapeamento, segurança e limites](../features/corretor-vocacionais/design/EXCLUSAO_ESTUDOS_INCOMPLETOS_2026-10-19.md).

Validação local:341 testes aprovados/zero falhas/2 ignorados;8 focados;7 casos PostgreSQL em memória com migration real;4 percursos browser simulados sem erros/IA. Tipos/lint/build46,84s aprovados. Push solicitado também inclui e333a25 (decisão sem planilhas na ação principal). Estado validado localmente, pronto para envio; aplicação SQL, Publish e teste de estudo descartável em produção pendentes. Exclusão lógica não libera storage nem representa eliminação física dos originais. Outras frentes preservadas.

## 19/10/2026 — Decisão sem planilhas na ação principal

Gabriel relatou que o botão separado Continuar sem planilhas escondia o requisito para iniciar. Removido do painel Excel. Ação principal mostra Continuar sem planilhas enquanto a escolha estiver pendente; primeiro clique só confirma a escolha, sem onStart/processamento. Depois vira Iniciar avaliação; validações de cidade/UF e controles internos preservados. Aviso A comparação com os cálculos de origem não será feita aparece ao lado, entrada suave pela esquerda e vermelho breve passando à cor de texto, sem animação quando movimento reduzido. Rascunho restaurado mostra aviso estático; fonte anterior na retomada preservada e não gera aviso falso de ausência. Remover todas as planilhas pede nova escolha; planilhas selecionadas continuam no fluxo normal.

TypeScript e ESLint dirigidos aprovados. Expectativas do teste existente ajustadas ao botão único, sem executar nova suíte ou teste browser nesta rodada. Estado preparado localmente, sem push/produção; próximo publicar com autorização e conferir duas etapas, envio/remoção de Excel e retomada. Sem IA paga, migration, Edge ou alteração de motores/custos/decisões. Documentação e outras frentes preservadas.

## 19/10/2026 — Carregamento estável e atenuado

Gabriel relatou listas/componentes surgindo em momentos distintos, com impressão de travamento. Aplicado LoadingSurface reutilizável na carteira/versões, sugestões e materiais: esqueleto estático na primeira leitura, conteúdo anterior atenuado nas atualizações, indicador operacional sobreposto sem deslocar a altura, aria-busy/status e inert para não clicar/teclar em ações com dados em atualização. Estado anterior não é apagado durante refresh; resumo da carteira aguarda metadados de sugestão para liberar os destinos. Contagem não some em toda atualização. Busca/filtros permanecem operacionais durante atualização de metadados; só links de abertura aguardam destino confirmado. Troca de conta limpa dados pessoais, e materiais são remontados por estudo para não reaproveitar contexto de outro estudo.

Transição curta de opacidade180ms, sem shimmer/pulsação ou atraso artificial de rede; respeita redução de movimento. Tokens Geobrain preservados. Sem alteração de motor/custo/prompt/banco/decisões. TypeScript e lint dirigidos aprovados; compilação local registrada em `.local-inputs/loading-build.log`. Sem nova suíte de testes ou ensaio browser nesta mudança; não reutilizar337 testes da rodada anterior como validação deste lote. Estado preparado para teste humano após push/Publish; observar primeira abertura, agrupamento/paginação, atualização de sugestão e materiais em rede lenta. Sem IA paga, migration ou Edge nova. Outras frentes preservadas.

## 19/10/2026 — Sugestão em blocos e cópia limpa

Feedback Diego/Gabriel: saída com tamanhos inconsistentes e espaço vazio. Referência a901df2 tinha texto único; parser posterior promovia parágrafo inteiro a heading quando título e texto vinham sem linha vazia, além de max-width85ch. Substituído por blocos por título, contexto, corpo uniforme16px e largura útil inteira. Copiar bloco, Copiar tudo e TXT em texto simples removem Markdown sem editar o original persistido. Aplica ao histórico carregado, sem nova geração/migração; resultados sem divisões ficam em um bloco, sem inventar estrutura.

337 testes aprovados/zero falhas/2 ignorados;12 focados; quatro verificações browser com serviços simulados, incluindo clipboard real/TXT, registro bruto inalterado e reabertura sem novas chamadas. Quatro larguras1440/1024/390/320, sem overflow e fonte16px; captura1440 inspecionada. Tipos/lint/build34,27s aprovados. Sem IA paga/banco remoto/Edge/prompt/controle de custo alterados. [Diagnóstico e evidências](../features/corretor-vocacionais/design/SAIDA_SUGESTAO_BLOCOS_2026-10-19.md). Estado validado localmente, push autorizado; Publish frontend e conferência em produção pendentes. Limite automático/intervenção técnica mantidos.

## 19/10/2026 — Custos somente no controle interno

Por sugestão de Diego e autorização de Gabriel, removida apresentação de gastos/consumo do percurso dos analistas: preparo/limite editável, confirmações, progresso, avisos, sugestões salvas, cabeçalho/relatório, arquivo antigo, teste de ata e painel financeiro da calibração. Ações continuam explícitas; limite calculado automaticamente pela mesma fórmula anterior. Gasto, tokens, reservas, replays, bloqueios e persistência continuam nos módulos/servidor existentes. Valores do estudo preservados. Mensagens financeiras do processamento recebem orientação operacional no frontend, sem editar registros do servidor.

Evidência: [mapa completo e validação](../features/corretor-vocacionais/design/REVISAO_CUSTOS_INTERFACE_2026-10-19.md).331 testes aprovados/zero falhas/2 ignorados; dez passes materiais; seis verificações browser com PPTX real e serviços simulados, zero erros, zero IA real. Teste afirma limite positivo e gasto/tokens mantidos no resultado simulado sem exibição; reabrir não duplica execução. Tipos/lint aprovados; build local. Sem diff em supabase, prompts, preços, execution/db/recommendations. Nenhuma migration/Edge nova/banco remoto. Estado validado localmente, push solicitado; Publish e conferência do site ainda pendentes. Registros de gestão permanecem preservados; não se trata de restringir leitura da API nem de criar novo acesso administrativo.

## 19/10/2026 — Escolha grande na entrada e preparação focada

Direção posterior de Gabriel substitui a entrada unificada de96f19f0: home com dois cards grandes Revisar estudo/Sugestão de análise e estudos salvos agrupados abaixo. Escolher card abre preparação no objetivo indicado; carteira sai da tela e não há repetição de botões pequenos para selecionar novamente. Título identifica o objetivo; voltar aos estudos conserva organização da carteira. Rascunho/material preservados pelo mecanismo existente, sem alterar motor/custo/prompt/decisões. Removida montagem desnecessária do preparador na home. ESLint dos dois componentes aprovado; sem novo teste browser/IA/produção. Estado preparado localmente para aprovação, sem push nesta rodada. Nenhuma migration/Edge. Anotações anteriores preservam o histórico; esta é a composição vigente.

## 19/10/2026 — Entrada unificada e estudos agrupados

Gabriel pediu eliminar a passagem redundante pelos dois cards. A carteira agora incorpora a preparação existente (PowerPoint, Excel e objetivo), seguida dos estudos salvos. Organização Recentes/Por cidade/Por mês com grupos visíveis, seletores de grupo/contagens e calendário nativo para data de recebimento. Busca, escopo pessoal/compartilhado, paginação e filtros preservados; retorno ao estudo conserva grupo e data na URL. Preparar com conta atualiza a carteira na mesma página. Cidade ausente/data ausente não são inventadas; tags derivam dos registros existentes. Sem nova taxonomia persistida ou cadastro obrigatório. Reutiliza preparação e pipeline, sem alterar motores/prompts/decisões/custos. Tipos TypeScript e ESLint dirigidos aprovados; sem novo ensaio browser ou regressão de materiais nesta mudança. Não transferir os resultados da rodada anterior para este recorte. Push autorizado; frontend no Lovable e verificação visual em produção pendentes. Sem migration, Edge nova ou IA paga.

## 19/10/2026 — Retorno de usabilidade do Assistente: validado localmente

T0–T7 executados no recorte local: duas entradas diretas, somente Sugestão de análise, autenticação compartilhada no menu, Meus estudos incompletos, Excel antes da análise e retomada contínua, revisão direta e três áreas. Base d3463d7 sincronizada preservando documentos FIERGS/ZIP. 327 testes aprovados/2 ignorados, dez passes materiais, navegador15+9+8 verificações com serviços simulados, tipos/lint/build aprovados. Teste adicional de retomada com fonte preservada aprovado. Motores/prompts/servidor intactos. Sem IA paga, banco remoto, deploy ou push. Login real e produção pendentes; nenhuma migration/Edge nova para este lote. Evidência: docs/features/corretor-vocacionais/design/RESULTADO_RETORNO_USABILIDADE_ASSISTENTE_2026-10-19.md. Próximo: revisar resultado, autorizar push e publicar frontend; retestar acesso real sem processamento pago. Reservas não são horas medidas; não aprova a ordem integral da semana provisória.

# Decisões de Frontend — Rebrain

### 2026-10-16 — Preparação compartilhada e recomendação por versão

- **Contexto:** recomendador existente perdeu acionamento na troca da landing; materiais sem confirmação visual, geração sem histórico/contabilidade de custo integrada.
- **Decisão:** dois objetivos na mesma preparação, materiais preservados e preenchimento oliva/check só após entrada válida; Recomendação lazy dentro de StudyLayout, por versão. Previsão/limite antes da geração; resultado público salvo permite copiar/baixar/reabrir sem original ou IA. Button/Input/Select/Progress e tokens SE intactos, sem biblioteca ou primitive novo.
- **Consequência:** custo e resultado persistidos pelo servidor; pausa não perde memos e desconhecido não repete. Consulta de histórico falha explicitamente; recomendação não substitui revisão nem interpreta Excel/raster. Métricas financeiras na calibração, separadas dos falsos positivos. Loading de versões encerrado também em falha; troca de arquivo/objetivo bloqueada durante geração na preparação.
- **Estado:** validado localmente com materiais reais e serviços simulados; ativação coordenada de migration/duas funções/frontend e qualidade consultiva real pendentes. [Evidências](../features/corretor-vocacionais/design/RESULTADO_RECOMENDADOR_E_METRICAS_2026-10-16.md).

### 2026-10-16 — Rascunho separado da carteira pessoal do Corretor

- **Complemento posterior de Gabriel (v0.73.2):** apresentação válida preparada com conta já registra estudo pendente, sem exigir cadastro/cidade/planilhas ou executar IA. Reutiliza a operação atômica existente e o ID no início explícito, com nova conferência de identidade/hash/versão/estado. Isso substitui a decisão anterior de só registrar o envio no início da avaliação para usuários autenticados; visitante continua local. Cancelar formulário não publica seus campos. Originais remotos não são prometidos por esse registro.

- **Contexto:** rascunho sobrevivia ao registro; autoria imutável não incluía cadastro salvo posteriormente na conta.
- **Decisão:** consumir preparação após vínculo durável, conservando planilhas por hash; rascunho antigo analisado abre resultado. Carteira pessoal une autoria e propriedade do cadastro; salvar/retornar atualizam consulta sem editar autoria. Campos com ícones Lucide e primitives/tokens existentes.
- **Consequência:** visitante não recebe autor inventado; vínculo posterior exige cadastro salvo. PDF é complementar; cache local não promete acesso entre dispositivos. Correção só frontend, sem mudar motores ou decisões.
- **Estado:** validado localmente com serviços simulados, produção pendente. Evidência `docs/features/corretor-vocacionais/design/RESULTADO_RASCUNHO_CARTEIRA_2026-10-16.md`.

### 2026-10-15 — Fidelidade ao PowerPoint no canvas SP

- **Contexto:** Lucas pediu a formatação do modelo original na prévia do relatório.
- **Decisão:** somente o canvas SP usa a paleta e Tahoma do PPTX, com artes originais em 16:9 e dados dinâmicos sobrepostos. Shell e controles continuam com tokens/primitives Brain; ampliação usa Dialog existente.
- **Consequência:** canvas mantém fundo claro também no tema escuro e escala sem refluír a composição. Artes estáticas não são objetos editáveis de PPTX. Exportação, comparações históricas e demais páginas não são liberadas por essa prévia.

### 2026-10-15 — Preparação contínua e visualizador único no Corretor

- **Contexto:** upload iniciava ata/transição antes dos Excel; imagens duplicadas e triagem estreita prejudicavam decisão.
- **Decisão:** página de preparação local com comando único/limite confirmado; registro de lotes no servidor antes de IA; `StudySlideViewer` compartilhado, página sob demanda e texto abaixo; diálogo amplo de revisão com decisões assíncronas. Catálogo em rota lazy de referência. Reutiliza Button/Input/Select/Dialog/Progress e tokens SE idênticos.
- **Consequência:** novo protocolo exige migration e publicação coordenada das funções/frontend; arquivo completo antigo continua dependência real para prévias. Conversor local não é serviço hospedado. Decisões e motores conservados; tabela de execução não ganha acesso público. O texto acessível de fechar do primitive Dialog foi traduzido para português.
- **Estado:** validado localmente, limites/ativação em `docs/features/corretor-vocacionais/design/RESULTADO_FLUXO_CONTINUO_E_REVISAO_2026-10-15.md`; não produção.


### 2026-10-15 — Autenticação contextual e PDF complementar na bancada Corretor

- **Contexto:** token de API não basta para a identidade de escrita; evidências recortadas não representam slide inteiro. PowerPoint local omitiu slides ocultos na exportação padrão.
- **Decisão:** provider de intenção cancelável usa login Geobrain existente e retoma uma vez; visualizador PDF.js lazy por página, com comparação de contagem de páginas e distinção entre documento/recorte. PDF é prévia fornecida da versão, sem fingir conversão automática PPTX ou localização de erro.
- **Consequência:** materiais novos independem de cadastro comercial, mas requerem migration/função. Login UI não fecha autorização das tabelas legadas; gate servidor e criação visitante controlada são pendências explícitas. Domínio, tokens e shell existentes reutilizados; snapshot manual não é execução automática.
- **Escopo:** primeira fatia local A2/A3/A4; sem adoção global de novo visualizador nem mudança dos motores/decisões.

### 2026-10-15 — Estudo como contexto de rota persistente no Corretor

- **Contexto:** seleção local e parâmetro study divergiam; Voltar limpava seleção e efeito reabria o estudo. Carteira e revisão tinham navegações desconectadas.
- **Decisão:** rotas canônicas `/corretor/estudos/:studyId/:section`, contexto de carteira sanitizado na URL, áreas por links acessíveis e adaptadores de links legados. Carteira abre resumo; revisão atual lazy dentro de StudyLayout é transição para A4. Estado do resumo reinicia por estudo; consulta estrita trata erro sem falso zero.
- **Consequência:** back/forward/reload/links diretos reproduzem contexto; nenhum motor ou decisão é alterado. Cadastro opcional não bloqueia leitura/revisão. Composição Claude adapta aos tokens SE v0.1 existentes; sem copiar o runtime do editor ou seus tokens alternativos. Paginação servidor e permissões públicas são etapas posteriores.
- **Escopo:** somente Corretor A0/A1, validado localmente; outras features e shell preservados.

Registro leve de exceções e decisões duradouras às [Guidelines de Frontend](./FRONTEND_GUIDELINES.md).
Não use para changelog de feature; mudanças funcionais continuam nos documentos vivos dos projetos.

### 2026-10-15 — Identidade privada do Corretor e navegação recuperável

- **Contexto:** token GeoBrain não representa automaticamente identidade Supabase para originais privados; carteira perde contexto se estado ficar só no componente.
- **Decisão:** mesmo formulário habitual usa ponte no servidor somente em rotas Corretor, com permissão assinada e lista explícita; manter busca/filtro/página/aba/versão na URL. Reusar primitives e tokens SE existentes.
- **Consequência:** ativação depende de função e migration complementar; 404 informa indisponibilidade e mantém acesso GeoBrain legado, sem fabricar identidade. Paginação atual é cliente, com consulta existente; evolução de servidor continua pendente.
- **Escopo:** `/corretor/*`, sem mudança nos motores ou regras humanas. Continuação local, produção não verificada.

## Modelo

```md
### AAAA-MM-DD — <decisão curta>
- **Contexto:** <qual problema recorrente ou trade-off existe>
- **Decisão:** <o padrão adotado>
- **Consequência:** <o que passa a ser esperado e o custo aceito>
- **Escopo:** `<módulos/rotas>`
```

### 2026-08-19 — Trabalho longo de feature roda no shell, não na rota
- **Contexto:** a exportação do Panorama rasteriza 62 lâminas do DOM por ~90 s. Presa ao componente
  da rota, ela morre assim que o usuário navega para outra página — e obriga a esperar parado.
- **Decisão:** trabalho longo que depende do DOM fica num *host* montado pelo `AppLayout`, fora do
  `<Routes>`, comandado por um store leve. Um portão (`PanoramaExportGate`) assina só o store e
  importa o host com `lazy()` quando há job ativo, preservando o lazy-loading da rota. O progresso
  aparece num card fixo com ação de cancelar, visível em qualquer página.
- **Consequência:** o padrão vale para exportações e processamentos longos de outras features. Custo
  aceito: enquanto o job roda, o DOM pesado fica montado no shell; o host deve desmontá-lo ao
  terminar ou cancelar, e o estado não sobrevive a recarregar a página.
- **Escopo:** `src/features/panorama-secovi-fiergs/{export-store.ts,components/PanoramaExport*}`, `src/App.tsx`

### 2026-09-04 — Carregamentos e seleções usam superfícies Brain compartilhadas
- **Contexto:** telas de dados tinham *skeletons* sem contexto e controles nativos com aparência
  inconsistente. Isso aumentava a incerteza nas consultas RAIS e fazia novos fluxos divergirem
  visualmente desde a primeira entrega.
- **Decisão:** o estado compartilhado `BrainLoadingState` comunica etapa, marca e tempo decorrido
  real para operações assíncronas; os primitives `Select`, `Popover` e `Command` adotam a mesma
  superfície Brain (borda verde sutil, raio amplo e sombra leve). Combobox pesquisável continua a
  ser `Popover` + `Command`; escolha finita, `Select`.
- **Consequência:** novas telas não usam `<select>` nativo nem ETA inventado. A alteração dos
  primitives tem alcance global, por isso cada uso existente deve conservar contraste, teclado e
  foco ao ser alterado.
- **Escopo:** `src/components/{feedback/BrainLoadingState.tsx,ui/{select,popover,command}.tsx}` e
  telas consumidoras, inicialmente `src/features/empresas-empregados/`.

### 2026-09-04 — Páginas de relatório usam cabeçalho editorial leve
- **Contexto:** títulos de relatórios coexistiam como cards hero, barras simples e blocos isolados,
  o que fragmentava a leitura ao navegar entre AELO, Secovi e as novas páginas Rebrain.
- **Decisão:** o padrão comum é uma faixa `border-b` com categoria, título, subtítulo de recorte e
  contexto secundário opcional. Badges de marca não pertencem ao cabeçalho de página; a identidade
  já está no shell.
- **Consequência:** relatórios novos adotam o padrão imediatamente; relatórios existentes migram
  apenas quando forem tocados, sem refatoração visual em massa.
- **Escopo:** `docs/architecture/DESIGN_SYSTEM.md` e páginas de relatório, inicialmente
  `src/features/empresas-empregados/pages/EmpresasEmpregadosPage.tsx`.

<!-- novas decisões acima desta linha -->
### 2026-10-22 — Estimativas: gráficos automáticos e modelos preparados na consulta

- **Contexto:** Goiânia tinha 641 cadastros e nenhum gráfico inicial porque a seleção começava vazia e o modelo horizontal filtrava verticais. Formulários técnicos antecediam a análise.
- **Decisão:** consulta completa com até oito páginas simultâneas, cache local de todos os modelos por corte/horizonte, seleção inicial explícita de todos os cadastros e grade12. Histórico não depende de elegibilidade para previsão; método automático identifica Finotti por tipo ou ritmo recente. Filtros recolhem após sucesso, modelos/modos são botões e metodologia usa Dialog editorial. Nenhum novo token ou primitive. Artefato de referência vertical importado sob demanda, sem a base bruta da API no bundle.
- **Carregamento:** BrainLoadingState compartilhado, incluindo logo na variante de campo. A bancada compõe Dialog para conter foco/Escape/cancelamento durante consulta bloqueante e cálculo. Regra para ferramentas novas e fluxos alterados, inclusive POC, registrada em AGENTS/CLAUDE; não se declara migração de todas as telas antigas.
- **Mobile:** inspeção real mostrou conteúdo comprimido pela lateral apesar de não haver overflow da janela. Rota de Estimativas reutiliza menu móvel recolhido/sobreposto existente, sem alterar a preferência desktop ou outras rotas. Testes medem área útil (334px em viewport390) e grade usa uma coluna conforme largura do conteúdo.
- **Verificação:** API real na página local retornou sete páginas/641 cadastros e gráficos em16,18s; oito ensaios responsivos de snapshot, temas, faixas e troca de modelos sem API. Referência: `docs/features/estimativas-vendas/REFERENCIAS_FINOTTI_DRIVE_2026-10-22.md`. Sem publicação nesta revisão.
### 2026-10-14 — Corretor orientado por projetos com revisão compatível
- **Contexto:** geração do produto e versões do estudo disputavam navegação; originais limitados ao navegador e cadastro incompleto.
- **Decisão:** carteira lazy em `/corretor`, cadastro/área em `/corretor/projetos/:studyId`; revisão anterior em `/corretor/analise`, query antiga `study` preservada. Primitives existentes e composição scoped com tokens SE, sem mudar o shell geral. Upload TUS importado só ao usar o material.
- **Consequência:** histórico identifica limites; identidade GeoBrain não se torna permissão Supabase por inferência. Recuperação remota requer migration/acesso confirmado; indisponibilidade é visível. Módulo preserva motores e decisões humanas. Sem novo primitive/token global.
- **Escopo:** `src/features/corretor/pages/CorretorProjectsPage.tsx`, `lib/projects.ts`, `styles/projects.css` e rotas `App.tsx`. Validação local documentada na execução D0/D1; produção pendente.
- **Ajuste de composição:** `AppLayout` recolhe a lateral automaticamente abaixo de768px somente nas rotas Corretor, com expansão em sobreposição/Escape; preferência desktop preservada. O teste de overflow sozinho não detectou o conteúdo comprimido; bancada mede também a largura útil e inspeciona capturas. Shell dos demais módulos segue comportamento anterior.

## 02/11/2026 — Estimativas: entrega e análise separadas na mesma sessão

Página de dados, sem novo primitive/token. Previsões é a vista padrão com filtros explícitos que definem a planilha; Análise detalhada reutiliza snapshot/runtime/cache e preserva estado exploratório separado, desmontando gráficos quando inativa. Reaproveitados Select/Button/Dialog, ExportPreview e identidade Brain. ExportContent/useExportPlan compartilham revisão modal e inline; layout persiste na sessão, snapshot novo reinicia. Comparação/backtest não alteram arquivo principal. Fonte e evidências: plano essencial seção14.9; validado localmente em1440/768/390 claro/escuro, sem publicação desta versão.
# 24/11/2026 — Painel efetivo SP e insights Modelo 03

O carregamento compartilhado deve reutilizar `ReportGenerationPanel`, extraído do painel de geração SP: banner compacto e cartões responsivos em duas colunas. `ReportLoading` adapta os motores sem listas próprias. Substitui a interpretação anterior que mantinha o logo grande. Modelo 03 ganha insights sob demanda com critérios, cobertura, ambiguidades e divergências ligados às páginas físicas; sem coleta adicional. Formulário de configuração preservado. Detalhes: `docs/features/relatorios-institucionais/modelo-03/INSIGHTS_2026-11-24.md`.

## 26/11/2026 — Modelo02: adaptador regional do catálogo geográfico

Lucas pediu seleção de região do Brasil, trimestre/ano e mês automático de encerramento, sem escolher uma cidade principal. A rota lazy `/rebrain/relatorios-institucionais/modelo-02` usa `useGeoApiScope` para catálogo paginado/autorizado e deriva os municípios das UFs de cada região; o seletor regional substitui os controles individuais UF/cidade neste formulário. Cada consulta pesada ainda recebe UF e município validados no catálogo, sem fallback IBGE. O formulário do03permanece intacto. UFs sem acesso são explícitas e os mapas usam apenas capitais com acesso, sem substituir por RM. Reutilizados loading efetivo SP, navegação Maceió, primitives e exportador nativo existentes; nenhuma animação ou primitive novo. [Contrato e evidências](../features/relatorios-institucionais/modelo-02/README.md).
