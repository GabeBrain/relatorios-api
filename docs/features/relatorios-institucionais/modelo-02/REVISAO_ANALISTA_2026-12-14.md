# Institucionais Imprensa — revisão da analista em 14/12/2026

Lucas com Codex. Base `26f02b4c`, main limpa, único remote origin, fetch confirmado e comparação 0/0 na abertura. Escopo autorizado: comparar apontamentos Sul com geração Norte, replicar correções nas cinco regiões e usar Luxo Sul atualizado como referência institucional. Lucas confirmou **mapa de calor de preço** nesta sessão. Anotações nos arquivos foram tratadas como material da revisão dentro desse escopo.

**Revisão visual inicial:** `28ada6a7`, com 183 testes aprovados. **Fechamento após o alinhamento de preços:** 190 testes aprovados (152 do Modelo 02, quatro do contrato compartilhado e 34 FIERGS), tipos, lint dirigido e build de produção aprovados. Sem publicação nesta sessão.

**Contrato de preços:** `8b78f396`. `npm run check:live-docs -- 26f02b4c HEAD` aprovado para o conjunto. Os dois commits de produto e o fechamento documental permanecem locais até autorização de push.

## Contrato de preços Geobrain

Desvio confirmado no código anterior: o Imprensa calculava `Σ(R$/m² × estoque) ÷ Σestoque`, incluindo outras tipologias. SP e Modelo 03 já adotavam plantas **Padrão**, com oferta positiva, excluindo Futuro, e `Σ(qty × price) ÷ Σ(qty × private_area)`. Essa diferença pode alterar preços, rankings e valorização; não explica por si só os deltas de estoque −946/+310.

O Imprensa foi alinhado ao mesmo `shared/geobrain-price-contributions.ts`, incluindo recuperação por exclusão de empreendimentos, médias regionais, rankings e mapas. A região e cada célula somam numeradores e denominadores elegíveis, sem média de médias. Não se usa `price_private_area` isolado como substituto de preço/área/qty ausentes. Estoques e fluxos não foram alterados. `priceAudit` conserva por cidade/mês as contribuições, faltas, exclusões por elegibilidade e comparação com a média antiga; CSV também expõe os operandos agregados e os valores/áreas dos projetos do mapa.

Não é possível quantificar o delta dos preços reais com o JSON recebido: ele não contém as plantas/operandos brutos necessários para esse recálculo. Uma nova geração com as mesmas fontes e o contrato corrigido é necessária; testes sintéticos não comprovam igualdade com o número da tela Geobrain.

## Materiais e limites

Originais em `Desktop/Trabalho/Auditorias`, mantidos fora do Git:

| Arquivo | Evidência |
|---|---|
| `institucionais-imprensa-sul-2026-3T-editavel_v2 (1).pptx` |78 slides. Apontamentos em caixas de texto; extração XML e renderização somente leitura pelo PowerPoint. |
| `institucionais-imprensa-norte-2026-3T-editavel.pptx` |61 slides físicos. XML, gráficos, tabelas e páginas selecionadas inspecionados/renderizados. |
| `institucionais-imprensa-norte-2026-3T-diagnostico (3).json` |Geração `2026-12-14T12:28:06.783Z`, apresentação `2026-11-26-visual-correction-v3`: 54 posições, 16 parciais, nenhuma aguardando fonte. Disponível não significa completo/homologado. |
| `BRAIN_Mercado_Luxo_Sul_3T2026_VAP_11NOV_09h27.pptx` |Referência visual. Páginas 4/5/6/31/32/33: Grupo Brain, Sobre a Brain, plataforma Geobrain, consultoria, aplicativo e contracapa. Equipe técnica específica da 30 não foi transferida. |

JSON e auditoria embutida no PPTX Norte têm a mesma data e registram **65 páginas**, mas o arquivo recebido tem **61**. Causa não presumida: pode existir edição posterior ou outra diferença de artefato. Comparação por ID/conteúdo; conferir paginação na próxima exportação pareada.

## Matriz dos apontamentos

Numeração física do Sul anotado, anterior a esta entrega.

| Slides | Comparação e tratamento |
|---|---|
|8|Painel invadia o mapa também no Norte. Abertura regional ganhou painel e tipografia menores, mantendo a hierarquia das outras divisórias. |
|9|Precisão inconsistente persistia (`37%` no Norte). Participações municipais e cobertura agora sempre têm uma casa decimal, inclusive `52,0%`; ordenação usa valores exatos. |
|10|Uma linha excedente do RS criava outra página. Fonte 11,5 px, linha 14 px e até 30 cidades/coluna acomodam as **77 cidades recebidas** (PR 23/SC 25/RS 29) numa página. Catálogos maiores continuam paginados, sem descartar linhas. |
|13/19/36|Médio Padrão agregado confundido com Médio bruto; Luxo agregado com Luxo bruto. Nota visível nas sínteses/destaques e quadros por padrão explicita: Médio Padrão = Standard + Médio + Médio-Alto; Luxo = Alto + Luxo; MCMV= Econômico. Padrões detalhados e números preservados. |
|15–20/26/32|Lacuna no acumulado apagava comparações trimestrais/UFs válidas também no Norte. Comparabilidade agora por indicador, par de períodos e UF. Suprime apenas células sem universo equivalente; CSV/JSON seguem as mesmas células percentuais. Operandos de contagem preservados. |
|16/18/20/41|Páginas avulsas de “notas de exclusão” persistiam. Retiradas da paginação; notas completas em Insights/JSON/CSV/notas PPTX, com resumo editável e referência aos detalhes no slide. Nenhuma exclusão deixa de ser auditada. |
|17|**Pendente Sul:** `16.382+6.807−5.508=17.681`, frente a estoque MCMV`16.735`; delta **−946**. Fotografias/fluxos/reclassificações podem diferir, mas nenhuma causa foi comprovada. Não ajustar números para fechar a conta. |
|19|**Pendente Sul:** `7.038+791−769=7.060`, frente a Alto + Luxo`7.370`; delta **+310**. Queda ante`12.216` também sem causa comprovada. A definição do rótulo foi esclarecida; isso não explica os deltas temporais. |
|22/24/28/30|Acumulados Jan–Set do ano anterior/atual já estavam implementados. Base não calculável/universo diferente impede percentual. Mantida a proteção e nota específica da janela; não se repete outro trimestre para preencher ausência. |
|23/25/29/31|Percentuais da área cortados nas bordas/série superior persistiam. Mesma geometria na prévia/PPTX, reserva interna e rótulos editáveis sobre o gráfico nativo; eixo`midCat`elimina deslocamento de meia categoria no PowerPoint. Pequenos percentuais positivos também aparecem. |
|26/32|Uma UF sem base removia percentuais das outras e de todas as comparações. Validação por célula preserva UFs/comparações válidas; colunas parcialmente disponíveis permanecem. Notas identificam a restrição específica. |
|31|Composição trimestral e janela acumulada são cálculos distintos; notas diferentes não provam erro. Recuperação VGV já existente preservada. Valor real de Santa Cruz do Sul/impacto acumulado dependem do diagnóstico/CSV do próprio Sul. |
|38|Quadro de tipologia deslocado pelo destaque lateral: tabela centralizada, destaque abaixo. |
|42/45|Rodapé truncado e “atual/anterior” ambíguos persistiam. Rodapé integral com quebra; comparativo explicita Jan–Set/2025× Jan–Set/2026 nos fluxos e 3T2025×3T2026 no estoque. Cabeçalhos de dados também identificam períodos; legenda separada das ressalvas. |
|47–74|Limite 60/subdivisões criavam 9/11/8 mapas Sul; Norte também tinha continuações e logo sobre legenda. **Um mapa de calor de preço por capital**, sem descartar pontos; logo em área própria. |
|Institucionais/consultoria|Seis artes da referência atual compartilhadas nas cinco regiões em 3T2026. Logo verde oficial sobre fundo claro; marca branca mantida nas artes que a requerem. Equipe técnica regional preservada; outras edições seguem aprovação existente. |

## Contrato do mapa de calor

Células de 32 × 32 pixels no plano Web Mercator, no zoom/enquadramento da capital. Preço = `Σ(qty × price) ÷ Σ(qty × private_area)` das plantas elegíveis pelo contrato Geobrain. Se uma contribuição não tem preço válido, a célula fica cinza, sem zero presumido ou média parcial silenciosa. Células vazias não recebem preço; não há interpolação. Cores seguem as faixas existentes. Representa preço médio, **não densidade de empreendimentos**. CSV conserva os projetos individuais; quantidades localizadas/sem coordenadas/excluídas permanecem. Coordenadas cadastrais não comprovam georreferenciamento histórico ou validação por polígono.

## Validações e alcance

- 152 testes do Modelo 02, quatro do contrato Geobrain compartilhado e 34 de auditoria, manifesto, reconciliação e integração temporal FIERGS aprovados. Nenhum gabarito 2T2026/4T2025 alterado.
- Tipos, lint dirigido e build de produção aprovados; fechamento no documento vivo. Avisos usuais de chunks/Browserslist permanecem.
- Seis cenários Edge headless: cinco regiões e Norte 390 px/escuro, sem texto SVG fora do slide nem exceções. Reapresentação sobre operandos agregados Norte preservou `+2,9%/−10,1%`ante 3T2025 e`−11,8%/−12,0%`ante 2T2026. Acumulado sem base equivalente permanece omitido. Não é nova coleta/validação da origem imobiliária.
- 77 cidades Sul extraídas das tabelas reais, em uma página. Mapa com 531 projetos **sintéticos**, numa página, com tiles Mapbox reais e nenhuma chamada imobiliária. Não é geração real de Curitiba.
- PPTX locais reabertos/renderizados pelo PowerPoint: destaques, áreas nativas/rótulos, cidades, comparativos, mapas e consultoria. São artefatos de ensaio, não relatórios prontos para imprensa.
- Padrões reutilizados: ReportSlide/NativeTable, gráficos nativos/native-pptx, shell ReportSlideControls, ReportLoading/ReportGenerationPanel e BrainLoadingState. Operações/coleta preservadas. Estados vazio/sem preço/parcial e fonte/cartografia indisponível preservados; sem nova autenticação Geobrain/homologação produtiva.
- Evidências ignoradas:`.local-inputs/imprensa-review-2026-12-14/`. Roteiro atualizado:`scripts/diagnostics/modelo02-visual.mjs`; teste novo:`__tests__/analyst-review.test.tsx`.

Próximo aceite: publicação autorizada, Sul/Norte com PPTX/JSON/CSV pareados, conferência da paginação/lacunas, conciliação dos deltas Sul e aceite da analista. Sem push/deploy ou escrita Monday nesta revisão.

**Monday:** [DESAFIO — Estudos Entidades e Institucionais](https://brain381753.monday.com/boards/18398428946/pulses/12880538203) — `12880538203`.
