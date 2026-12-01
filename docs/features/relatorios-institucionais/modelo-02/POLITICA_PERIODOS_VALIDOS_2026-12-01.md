# Modelo 02 — períodos calculáveis e exclusões pontuais

Decisão de Lucas/gestor em 01/12/2026, refinada nesta sessão para priorizar **um a três empreendimentos identificados, mantendo a cidade**. Aplicação exclusiva ao Modelo 02, nas cinco regiões. Modelo 01 e Modelo 03 não recebem esta política.

## Ordem do tratamento

1. Usar o cálculo original e as recuperações conciliadas da API quando válidos.
2. Se o detalhamento completo identifica de um a três empreendimentos inválidos, recalcular a cidade com os demais empreendimentos observados. A cidade permanece. O empreendimento inteiro é excluído somente do indicador e janela afetados, sem editar/excluir o cadastro ou o payload original.
3. Sem recuperação individual verificável, permitir o subtotal com até **duas cidades bloqueadoras por cálculo**, limite conservador inicial comunicado a Lucas a partir dos seus exemplos. A cidade é retirada apenas daquele indicador/janela. Não há tolerância percentual de volume presumida.
4. Acima dos limites ou sem contribuintes válidos, o período permanece indisponível na auditoria e não aparece na apresentação. Não publicar uma pequena sobra como se representasse a região inteira. A linha regional dos quadros por UF é recalculada diretamente, impedindo que a soma de subtotais estaduais contorne o limite municipal.

## Identificação e recálculo de empreendimentos

Exige uma fonte detalhada única e concluída, ID do empreendimento, lançamento histórico, calendário compatível, fotografia e tipologias identificadas. Duplicatas equivalentes são deduplicadas; variantes conflitantes tornam o empreendimento inválido. Uma tipologia inválida exclui todo o empreendimento daquela janela, inclusive suas contribuições válidas nos demais meses da mesma janela. Outro trimestre/indicador permanece com sua própria avaliação.

- Unidades: somente lançamentos/vendas explicitamente observados e estoque histórico; vendas negativas são preservadas. Não derivar o fluxo desconhecido de capacidade atual.
- Preço por m²: ponderado pela oferta positiva dos empreendimentos restantes. Preço inválido não exclui o empreendimento de unidades/vendas que estejam válidas. Oferta zero não exige preço positivo.
- VGL/VGV: exige campo monetário histórico explícito para cada contribuição e INCC-DI da competência/fechamento. **Preço × vendas líquidas não recompõe VGV.** O schema local `TypologyHistoryResource` não garante VGV vendido/lançado por empreendimento; um null apenas no agregado municipal não identifica qual empreendimento causou a falha. Nessa situação a exclusão individual não é aplicada por suposição: registrar o impedimento e avaliar a regra municipal.

O limite de três empreendimentos vale para os candidatos de uma mesma chamada de cálculo; excedê-lo não autoriza descarte arbitrário dos primeiros três. Ausência de ID/data, fonte incompleta ou falta de índice não é contornada escolhendo registros arbitrários.

## Séries e comparações

A apresentação começa no primeiro período calculável (por exemplo 1T2025). Um trimestre intermediário totalmente indisponível é omitido, preservando os rótulos reais. Zero observado continua zero; ausência não vira zero nem repete outro trimestre.

As participações usam o mesmo conjunto de cidades/empreendimentos do total. Comparações trimestrais/anuais/acumuladas são omitidas se os conjuntos de exclusões diferirem. Uma seta de trimestre anterior só usa o trimestre anterior verdadeiro, nunca o último ponto remanescente. Comparativos de preço também exigem as mesmas exclusões entre fechamentos. Quadros de destaques/UF com exclusões suprimem conservadoramente comparativos, preservando os níveis disponíveis; não simulam uma nova base comum.

## Rodapé e PPTX

Cada exclusão aplicada gera nota com período, indicador e motivo. Exclusão de empreendimento identifica **nome e ID**, município/UF e informa que os demais empreendimentos da cidade permanecem. Exclusão municipal informa cidade/UF. Os valores excluídos desconhecidos não têm participação percentual inventada.

As notas são `<text>` na prévia e texto nativo editável no PowerPoint, também presentes nas notas do apresentador e no CSV. Reservam espaço inferior nos gráficos; texto excedente recebe páginas de continuação, sem truncar nomes. O analista pode editar/remover a nota na revisão editorial do PPTX. A fonte original permanece íntegra.

## Diagnóstico

- `periodTreatment`: política habilitada/aplicada, limites, escopo e versão.
- `slides[].projectExclusions`: cidade retida, indicador/janela, ID/nome/motivo/competências dos empreendimentos excluídos, quantidade de empreendimentos incluídos e valor recalculado. Somente aplicações efetivas; sem endereços, CNPJ ou históricos individuais.
- `slides[].priceCityExclusions`: cidades excluídas do preço ponderado, motivos, oferta incluída e média obtida, separadamente das somas aditivas.
- `slides[].aggregationAudit.treatment`: subtotal municipal efetivamente utilizado e cidades excluídas.
- `treatmentDecision`: elegibilidade, limite municipal e recusa por excesso de bloqueadores ou ausência de contribuintes válidos. Motivos incluem impedimentos de recuperação individual.
- `simulation.applied:false`: permanece uma simulação, distinta do tratamento aplicado.
- `periodPolicy`: períodos/colunas omitidos, comparações suprimidas e posições inteiramente sem período publicável.
- `summary.omittedPositions/omittedIds` e ação editorial `omitted-unavailable-periods`: separam omissões deliberadas de conteúdo ainda pendente.
- `review` inclui tratamentos, ocorrências e páginas físicas. Cobertura pode continuar **parcial** com subtotal publicado; esconder uma coluna não transforma a fonte em completa.

## Validação e limites

Roteiro: `node scripts/diagnostics/modelo02-period-policy-visual.mjs`, com fontes sintéticas e rede externa bloqueada. Cobre Santa Cruz do Sul/RS excluída do VGV do 2T2026, empreendimento identificado excluído das vendas mantendo Curitiba, série iniciada em 1T2025 sem trimestre intermediário e notas extensas. Baixa JSON/CSV/PPTX reais pelos componentes da aplicação e confere gráficos e textos nativos no ZIP. PowerPoint local renderiza o arquivo e permite editar/salvar o rodapé em cópia.

Testes da feature incluem três versus quatro empreendimentos inválidos, preservação da cidade, limites municipais e total por UF, segregação de preço/unidades e proibição de VGV estimado. Modelo 01 é coberto por regressão e não recebe exclusões automáticas. Evidências ignoradas: `.local-inputs/relatorios-lucas/modelo-02/period-policy-2026-12-01/`.

Não houve nova geração imobiliária autenticada. Os testes não homologam números de mercado nem comprovam liberação de todos os slides reais. Exemplo real anterior do Sul registra Santa Cruz do Sul/RS com VGV inválido em **maio/2026**, portanto no **2T2026**, não no 3T2026. Conferir a próxima geração real/JSON após publicação.

**Monday:** [DESAFIO — Estudos Entidades e Institucionais](https://brain381753.monday.com/boards/18398428946/pulses/12880538203) — `12880538203`.
