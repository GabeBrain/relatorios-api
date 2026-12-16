# Rio — identificação das pendências e redação — 16/12/2026

Autor/origem: Lucas com Codex. Base `0643e964`, main limpa, origin único, fetch concluído e 0/0
na abertura. Pedido de Lucas: explicar e identificar os empreendimentos responsáveis pela base
parcial, preservar os dados disponíveis tanto no JSON quanto nos Insights e restaurar a redação
das análises do original, substituída indevidamente por uma lista de indicadores.

## Evidência recebida

Arquivo local de Auditorias: `sinduscon-rio-mensal-2026-10-diagnostico.json`, schema v2,
Rio/RJ, outubro/2026. Original somente lido, sem alteração ou inclusão no Git.

- Vertical: 1.296 cadastros, 1.295 fotografias aceitas, um excluído por tipologia estabelecida
  anteriormente sem observação no fechamento.
- Horizontal: 71 cadastros, 70 fotografias aceitas, um excluído pela mesma causa.
- Comercial: 76 cadastros, 76 aceitos, nenhum excluído.
- Quadros exclusivos de casas (referências21/24, físicas20/23 nesta geração): `waiting-source`,
  com 26 empreendimentos horizontais sem `building_subtype` reconhecido e nenhum condomínio de
  casas confirmado. Essa causa de classificação é diferente dos dois excluídos por fotografia.
  O horizontal geral conserva os registros válidos como base parcial; não é autorizado converter
  os 26 em casas por inferência.
- O JSON recebido não guarda nomes/IDs desses registros. Não permite identificá-los retroativamente,
  nem saber se outros campos existentes na API foram ignorados pelo leitor. Identificação real
  exige regerar com a implementação atual; fixtures não suprem os IDs reais.
- Resumo antigo: 37 páginas físicas, mas estados somavam36 posições lógicas. Corrigida a contagem
  para fechar nas páginas efetivamente apresentadas/exportadas, inclusive continuações.

## Entrega

1. Causas individuais seguem do worker aos slides e à cobertura: nome/ID, cidade/UF, segmento,
   competência, tipologia, campo, motivo, impacto e estoque observado quando disponível. Cada
   tipologia estabelecida ausente no fechamento é identificada; estoque/preço/capacidade inválidos
   não recebem zero artificial. O mesmo problema repetido em vários slides vira um registro com
   todos os vínculos físicos, sem multiplicar o número de empreendimentos.
2. Horizontais sem tipo conservam os campos recebidos de subtipo/tipo/produto/obra/padrão,
   lançamento e os campos históricos de dormitórios, área, qty, estoque, preço, tipo de planta e
   situação. A lista usa whitelist, sem endereço, contato, credencial ou histórico bruto. O usuário
   autorizou expressamente essa preservação em Insights **e** JSON nesta sessão.
3. Insights diferencia exclusão de fotografia e falta de classificação. Lista agrupada por
   empreendimento, busca por nome/ID/segmento, detalhes por tipologia/mês, dados disponíveis e
   ações para abrir os slides afetados. Exibe25 grupos e permite mostrar todos; JSON sem corte.
4. Campo explícito de produto/tipo alternativo não é ocultado por um `building_subtype` vazio:
   busca o primeiro rótulo não vazio entre os campos explícitos já aceitos. Não infere casas de
   padrão de preço, dormitórios, área ou tipo de obra; rótulos brutos ficam disponíveis à conferência.
5. Redação dos três segmentos usa competência e indicadores da geração. Vertical inclui estoque,
   capacidade/disponibilidade, conjunto dos três segmentos, ticket/área/R$/m² e lançamentos;
   horizontal distingue o total do segmento do preço exclusivo das casas; comercial mantém seu
   universo. Lançamentos municipais e contagem cadastral ficam identificados como fontes distintas.
   Campos indisponíveis são explicados em palavras. Não reproduz os números de junho nem o juízo
   fixo de “baixo estoque” da referência. Base parcial permanece explicitamente qualificada.
6. Mesmos parágrafos na prévia e no PPTX, como textos DrawingML editáveis. A tabela de indicadores
   permanece no resultado/aba de Destaques para auditoria, sem ser o conteúdo visual do slide de análise.
7. `rioDiagnostic` centraliza JSON e auditoria embutida no PPTX: causas com evidências/vínculos,
   redação, paginação física e estados reconciliados. Schema v2 aditivo, com `processingVersion` nova.

## Validação e limites

- 68 testes Rio/coletor aprovados (51 Rio +17 coletor), incluindo reprodução sintética dos dois excluídos e26 horizontais,
  dados disponíveis em UI/JSON, campos ausente/nulo/zero, produto explícito alternativo, privacidade,
  arquivos antigos, narrativa dinâmica e paginação com continuações.
- TypeScript, lint dirigido e build de produção aprovados.
- Roteiro `node scripts/diagnostics/rio-visual.mjs --causes-only`: desktop claro/celular escuro,
  consulta simulada, busca do 26º empreendimento, abertura das evidências, slides narrativos,
  leitura de JSON e PPTX exportados. XML contém a redação nativa e a lista identificada na auditoria.
  Evidências ignoradas em `.local-inputs/relatorios-lucas/rio/visual-2026-12-15/`, resultados em
  `results-causes.json`. Dados sintéticos; não é identificação dos empreendimentos reais de outubro.
- Rodada completa final:11cenários Edge aprovados, incluindo sucesso, identificação dos26casos,
  valores extremos, vazio, sem token, erro de catálogo,429/cancelamento, falha de fontes e
  competência incompatível. Sem overflow/exceções. JSON/PPTX de sucesso e de base parcial lidos;
  parágrafos nativos, causas e evidências conservados na auditoria, contagem física reconciliada.
  `results.json` registra a rodada; não houve nova edição no PowerPoint desktop.
- Primitives Brain (`Button`, `Input`, `Label`, cards/details), contrato `ProjectDataIssue` do Modelo03,
  carregamento, controles e exportador existentes reutilizados. Sem novo fluxo de carregamento,
  rota, menu, consulta de API ou fórmula de preço. Contrato Geobrain e exclusão de plantas Futuro
  preservados; alteração de fallback limitada a campos explícitos vazios de classificação.
- Publicação depende de autorização. Após deploy, regerar outubro e conferir nomes/IDs/causas e
  evidências reais dos26 horizontais; só então decidir se é problema do cadastro, contrato da API
  ou campo não reconhecido. Institucionais/editor de prévia continuam pendência separada.

**Monday:** [DESAFIO — Estudos Entidades e Institucionais](https://brain381753.monday.com/boards/18398428946/pulses/12880538203)
— `12880538203`. Referência documental, sem escrita.
