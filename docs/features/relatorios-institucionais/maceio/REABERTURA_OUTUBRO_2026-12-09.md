# Maceió — reabertura da revisão de outubro

09/12/2026 · Lucas com Codex · base publicada `c97e2ea9`.

Lucas comparou o PPTX novo com os apontamentos e comprovou que parte deles continuava sem
correção. Esta entrega complementa a [primeira revisão](REVISAO_OUTUBRO_2026-12-09.md).
Ticket médio foi confirmado por Lucas como resolvido; não foi alterada sua fórmula.

Fonte efetivamente inspecionada nesta rodada: `maceio-mensal-2026-10-editavel.pptx`, na pasta
de auditorias informada pelo usuário, exportado em `2026-12-09T14:08:51.481Z`, geração
`2026-12-09T14:08:16.399Z`. SHA-256
`5468027c195ae31f5149f6c6ae1c360144ed64599e4eb1ef4303f1d8d74b2553`.
Diagnóstico embutido e imagens inspecionados; original preservado.

## Causas e correções

| Quadro | Causa encontrada | Correção |
|---|---|---|
| 17, empreendimentos por padrão | Contagem classificava somente por `building.standard`, enquanto o histórico possui `pattern`; faltava conciliação com as unidades lançadas | Foto do mês de lançamento prevalece sobre cadastro atual. Uma família por projeto, mesmo com várias plantas. Alto + Luxo contam em Luxo. Ambiguidade não é resolvida arbitrariamente. Fallback legado e reclassificações auditados; unidades positivas sem projeto na mesma cidade/família/ano impedem apresentar um zero silencioso. |
| 28 e demais monetários | Nota de valores estava na mesma região da legenda | Legenda sobe para uma linha própria; notas ficam abaixo, antes da arte do rodapé. |
| 36, ranking de vendas | `signedRanking` verificava qualquer negativo, inclusive bairro fora do top 9, e trocava os dois painéis para unidades | Cada painel decide sua apresentação pelos valores visíveis. Negativo oculto não muda o top 9 nem as cidades. Bairros usam a soma dos nove exibidos; cidades usam o total regional. Negativos visíveis continuam preservados como unidades assinadas no respectivo painel. |
| 45, IVV | Caixas e textos vizinhos colidiam, criando associação visual errada entre out/24 e nov/24; textos podiam cruzar a curva | Destaque pelo mês real dos rótulos, não pela posição numérica. Valores acima dos trechos da curva sob sua largura, com separação de caixas e fios-guia; lacunas continuam sem ligação. |
| 50–54, variações | Entrega anterior renomeou legenda, mas manteve linha amarela e rótulos brancos | Percentuais pretos acima das barras, entre os meses comparados, conforme anotação do analista. Linha de variação removida; legenda Variação (%). Pequeno negativo arredondado não aparece como −0%. |
| 51, sinal de igual | Sinal estava incorporado no PNG da referência; ausência de `=` nos textos não provava remoção | Área dinâmica de preços redesenhada sobre a arte base, removendo o resíduo também na exportação nativa. Sem reescrever imagens institucionais. |
| 67/68, 3% e 4,4% | Pequenos percentuais de Planta tinham sido colocados no extremo direito, parecendo pertencer a Pronto | Callouts próximos do segmento real, com fio-guia e cor do estágio. Pequenas parcelas positivas continuam legíveis, inclusive <0,1%. |
| 69/75/76, capacidade e contagem | `details()` selecionava o universo apenas por estoque positivo, embora exista `building_status=Ativo` no fechamento | Projeto explicitamente Ativo na foto histórica participa de contagem/capacidade mesmo com estoque zero. Todas as tipologias válidas do projeto entram na capacidade; nenhuma unidade é adicionada à oferta final. Esgotado sem estoque continua fora. Status cadastral atual não substitui histórico. Chácaras continuam excluídas. |

## Evidência numérica e limites

O diagnóstico novo confirmou, para os projetos já selecionados no slide 69,
`closingQty = registryQty = latestObservedQty`, sem tipologias de fechamento ausentes na
auditoria dessa seleção. Portanto, trocar pesos de preço ou substituir a capacidade desses
mesmos projetos pelo cadastro não resolve a diferença.

O relatório selecionava 19.818 unidades contra 20.163 no print vertical (delta 345).
RM horizontal selecionava 26 projetos/6.084 unidades contra 28/6.647 (delta 2/563),
mantendo oferta final. A seleção por estoque era comprovadamente mais restrita que a seleção
por status histórico Ativo. A auditoria passa a registrar `zeroStockActiveProjects` e
`zeroStockActiveQty` para medir a contribuição da correção por cidade/padrão.

**Ainda não foi observada nova coleta imobiliária com o código desta reabertura.** Os deltas
345/563 não foram preenchidos por constantes, nem declarados reproduzidos integralmente.
Projeto com fotografia inválida continua sujeito à exclusão auditada. A nova geração deve
confirmar os totais e a origem de cada diferença, inclusive se resta algum problema cadastral.

No ranking, o exemplo apresentado por Lucas tem nove bairros somando 395 e Cruz das Almas
com 115: **29,1%**. Cidades somam 456 e Maceió tem 436: **95,6%**. O caso foi reproduzido
com um distrato fora do top 9, que antes contaminava os dois painéis.

No slide 17, a contagem publicada ainda tinha zero Luxo em 2026. O teste da nova regra usa
cadastro atual Standard, fotografia de lançamento Alto/Luxo e duas plantas: conta um projeto
Luxo, sem duplicar o empreendimento. Isso comprova a regra, não a classificação individual
do empreendimento real ainda não identificado no diagnóstico agregado anterior.

## Validação

- 352 testes de Maceió em 36 arquivos aprovados; lint, tipos e build de produção aprovados.
- Casos novos: cadastro × padrão histórico, ambiguidade, unidades sem projeto na família,
  negativo fora do top 9, aniversários do IVV, separação de rótulos/curva, variações e −0%,
  fio-guia do estágio, ativos históricos sem estoque, Esgotado e conservação do ticket/oferta.
- 32 cenários visuais, 16 slides em desktop claro/celular escuro, com Montserrat carregada;
  caso exato do ranking repetido nas duas larguras. Capturas inspecionadas em
  `.local-inputs/relatorios-lucas/maceio/followup-2026-12-09/visual/`.
- Exportação nativa de PowerPoint coberta pelos testes existentes e XML; geometria usa os
  mesmos renderizadores da prévia. Não foi aberta nova geração desta rodada no PowerPoint.
- Reutilizados renderizadores locais e curva monotônica; sem alteração de carregamento,
  autenticação, configuração geográfica ou novas chamadas de API.

Publicação requer autorização de Lucas. Depois do deploy, regerar outubro e conferir 17,
69, 75 e 76 com o diagnóstico enriquecido. CAGED e fórmula de preços Geobrain preservados.

**Monday:** [Panorama Maceió / SINDUSCON](https://brain381753.monday.com/boards/18398638577/pulses/13149406169) — `13149406169`.
