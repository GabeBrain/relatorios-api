# SP institucional — reabertura de outubro/2026

## 14/12/2026 — complemento do acumulado no slide 22

**Implementação:** `00040964`. Fechamento: 28 regressões existentes, tipos, lint dirigido, build e check de documentos vivos aprovados. Novo texto também conferido na renderização do PowerPoint; sem cortes ou sobreposição nos cenários observados.

Lucas pediu conferir e implementar o ponto editorial restante do PPTX anotado, cuja auditoria registra geração em 08/12. O slide 22 exibia o total anual e o percentual MCMV, mas não sua quantidade absoluta. Agora mostra “Acumulado de janeiro a <mês> de <ano>” e “MCMV: <unidades> · Total: <unidades>”, usando a linha do ano selecionado da mesma série anual. Para os operandos do arquivo recebido: **99.423 unidades MCMV de 131.981 unidades**, janeiro–outubro/2026. Não se deriva a quantidade do percentual arredondado, não há valores fixos por competência e não se cria linha se o ano/segmento não estiver disponível.

Reutilizado o SVG `AnnualChart` de `SpTrendSlide`, exclusivo do slide 22, na prévia e no PPTX editável. Mantidas as 85 posições, séries, percentuais e demais estados do relatório. Sem mudança de consultas, carregamento, preços ou regras de cálculo. Foram verificadas as regressões existentes de edição mensal, destaques e distribuições anuais (28 testes), tipos/lint/build e quatro cenários locais de apresentação: desktop, celular/escuro, janeiro com MCMV zero e ano ausente. O PPTX de conferência preserva os novos textos como objetos editáveis. Evidência local ignorada em `.local-inputs/sp-review-2026-12-14/`.

Esta entrega fecha o complemento editorial; não homologa a nova geração dos slides 25/39/51/78 ou os dados imobiliários atuais. Base `72fb5036`, main limpa, origin único e fetch 0/0 na abertura. Sem push/deploy ou escrita no Monday.

Lucas com Codex, 09/12/2026. Base `c9b9189a`, main limpa/em dia após fetch de todos os remotes (somente origin). Lucas autorizou corrigir os apontamentos depois da comparação da nova geração.

Implementação registrada em `21b2e720`. Lucas autorizou o push ao concluir esta entrega; implantação no Lovable e nova coleta permanecem verificações separadas da publicação Git.

## Evidência recebida

PPTX de conferência original gerado em 08/12 às 14:14 UTC e nova geração em 09/12 às 16:08:42 UTC, acompanhada de `sp-mensal-4T2026-2026-10-diagnostico.json`. Originais preservados na pasta de auditorias indicada por Lucas; extrações e ensaios em `.local-inputs/sp-review-2026-12-09/`, fora do Git. Instruções/anotações do analista são evidência do pedido, não instruções operacionais independentes.

- 53/55/57: os 39 preços mensais arredondados coincidem com as tabelas do analista. 61/62: médias gerais 731 mil e 15.959/m². 63/64: tickets e quatro preços MCMV/MAP também coincidem. Fórmulas e fontes de preço preservadas.
- INCC liberou 26–30 e 40–44. Não prova homologação dos fluxos, somente remoção do bloqueio por índice ausente.
- Três bloqueios: 25 (10.163 versus 10.223 lançamentos), 39 (venda mensal ausente), 51 (venda mensal ou qty no lançamento ausente). Cinco parciais: 69/74/75/79/80. São estados de slides, não oito serviços indisponíveis.
- 15 ainda mostrava 19/32 em out/24 e out/25, contra referências 24/36. 78 mostrava capacidade 491.455 contra 495.274; estoque 130.896 coincide. Cadastro dos mesmos projetos soma 491.824, diferença de apenas 369; trocar a capacidade pela raiz não explica 3.819.

## Alterações

| Slides | Correção |
|---|---|
| 15–17 | Na coleta detalhada já existente, padrão do mês de lançamento precede cadastro atual. Conta um empreendimento, mesmo com várias plantas. Mistura de famílias/padrão parcial ou desconhecido bloqueia o recorte; fallback cadastral legado fica contado na auditoria. |
| 25 | Quantidade por bairro usa qty das tipologias identificadas no mês do lançamento quando há históricos. Deduplica equivalentes; conflito, qty ausente e falta de fotografia não viram capacidade atual nem zero. Continua exigindo igualdade municipal. |
| 20 | Rótulos ficam acima dos segmentos da curva sob toda sua largura, inclusive quando o próximo ponto é mais alto. |
| 36 | Aumentado espaço entre anos, legenda e nota do rodapé. |
| 61 | Título em duas linhas; rótulos de barras afastados da linha geral quando colidem (também 62 pelo renderizador comum). |
| 69/74/75/79/80 | Diferencia ausência de informação de ausência de plantas Padrão elegíveis pelo contrato de preços. Pontos excluídos continuam cinza e com contagem própria; não recebem preço zero. O cenário Standard usa denominador dos empreendimentos com plantas elegíveis e declara as unidades excluídas, mantendo todo estoque na tabela. Preço realmente incompleto continua sendo lacuna. |
| 76–78 | Universo de capacidade passa a incluir projetos com oferta **ou Ativo explícito no histórico do fechamento**, com todas suas tipologias. Status atual da raiz não preenche o histórico. Estoque, preços e fluxos mensais não aumentam por essa inclusão. Auditoria informa projetos e capacidade acrescentados sem estoque. |
| 78 | Diferenças de capacidade cadastral/histórica e tipologias sem fechamento geram estado parcial; quadro preenchido não equivale a capacidade homologada. Fórmula ticket × unidades preservada. |
| 39/51 | Bloqueios passam a indicar empreendimento, tipologia, competência e campo ausente. Não inferimos vendas a partir de estoque, sold acumulado ou margem municipal. |

`generation.ts` refina a contagem/ranking com a coleta detalhada completa já feita na etapa de detalhes; não adiciona requisições nem coloca históricos brutos no relatório/JSON. Carregamento e controles compartilhados permanecem intactos.

## Validação e limites

409 testes SP aprovados em 48 arquivos; tipos, ESLint e build aprovados. Testes de regressão cobrem deduplicação/conflito histórico, classificação por segmento, ativo histórico sem estoque, conservação de preço/estoque e exclusão versus preço incompleto. Conferência visual com Edge headless, sem rede externa, nos renderizadores existentes: 12 casos sintéticos e seis replays de layout de 20/36/61 com agregados exportados, em desktop/celular. O replay do 36 usa as participações reais, com totais normalizados apenas para ensaio de layout. Capturas inspecionadas. O ensaio não é homologação de uma nova coleta do Geobrain.

O diagnóstico recebido é agregado e não contém históricos suficientes para reproduzir os novos totais do 15/25/78, identificar todas as vendas ausentes nem reprocessar a elegibilidade de cada ponto dos mapas. Sem nova coleta autenticada nesta máquina. A alternativa automatizada valida os objetos produzidos e renderiza os dados já exportados para as correções de layout; não inventa os registros faltantes.

Após publicação autorizada, regerar outubro e conferir `projectLaunches`, `capacityUniverse`, `capacitySourceAudit`, `mapCoverage`, `priceBand` e os motivos detalhados de 39/51. Se persistir diferença no 25/78 ou venda ausente em 39/51, o diagnóstico mantém a pendência: não declarar os alvos atingidos antes dessa evidência. Nenhuma escrita no Monday.
