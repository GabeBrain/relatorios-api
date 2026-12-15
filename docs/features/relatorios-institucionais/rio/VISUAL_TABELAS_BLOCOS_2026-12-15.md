# Rio — tabelas visuais, divisórias e Destaques

Lucas pediu recuperar os comparativos visuais das tabelas, as divisórias dos blocos e a aba
de Destaques. Base `e764ef41`, main limpa e origin único atualizado por fetch em 0/0.

## Entrega

- Resumo inclui as três participações da referência: empreendimentos, oferta lançada e
  oferta final, cada uma sobre seu próprio total. Os totais continuam calculados; base
  incompleta/denominador indisponível não produz percentual inventado.
- Tabelas percentuais recebem barras de dados nas células: verde para participação, azul
  para vendas/oferta lançada e vermelho para disponibilidade/oferta lançada. Escala fixa
  de 0–100%, legenda explícita e totais/subtotais destacados. Comparativos de variação usam
  centro zero, escala por coluna e cores de aumento/redução. Ausência fica como travessão.
- `RioTable` reutiliza a tabela SVG nativa do Modelo02; barras ficam atrás das células
  transparentes. O exportador compartilhado mantém os valores nas células editáveis e
  converte as barras/gradientes em formas nativas. Não altera o primitive dos demais modelos.
- Seis divisórias 01–06 usam as artes originais extraídas das referências 6/8/16/19/25/30.
  Foram localizadas quatro artes distintas (a de comparativo/comercial/Destaques é comum).
  Número, título e cidade são texto editável. SHA256 das artes e vínculo com as páginas
  registrados em `rio/assets/source.json`; não são capturas com os textos achatados.
- Aba **Destaques** reúne os mesmos seis indicadores já calculados nos slides dos três
  segmentos; cartões responsivos e ação para abrir a posição física correta. Base parcial
  ou indisponível permanece sinalizada, sem interpretações fixas ou novas consultas.
- Reutilizados Tabs/Button/Badge, controles comuns dos slides, mesma paginação e fluxo
  de carregamento Brain. Sem entrada nova no menu, nova rota ou alteração de preços.

## Evidências

- 40 testes Rio aprovados: participações/denominadores, barras e valores ausentes,
  seis divisórias, botão dos Destaques e regressões de cobertura/preços/competência.
- Edge headless em nove cenários do roteiro `scripts/diagnostics/rio-visual.mjs`: desktop,
  celular, claro/escuro, rótulos extremos, catálogo vazio/erro/sem token, pausa429/cancelamento,
  falha das fontes e competência incompatível. Sem overflow horizontal ou erros de página.
  Destaques abre o slide do segmento; navegação/ampliação e avisos existentes preservados.
- PPTX sintético de 36 páginas exportado e lido: tabela nativa, gradientes azul/vermelho,
  geometrias editáveis, divisórias com texto e auditoria. Mesmo número da prévia/JSON.
  Não foi aberta nova edição no PowerPoint desktop nesta rodada; conferência do arquivo
  foi pela exportação real do navegador e inspeção do DrawingML.
- Tipos, lint dos arquivos alterados, build padrão e documentos vivos conferidos. Os valores
  imobiliários do ensaio são sintéticos; sem nova coleta autenticada ou homologação numérica.
  Evidências locais em `.local-inputs/relatorios-lucas/rio/visual-2026-12-15/` e logs
  `.local-inputs/rio-tables-*`, todos ignorados no Git.

Publicação desta rodada depende de autorização de Lucas; o push anterior do INCC já foi concluído.

**Monday:** [DESAFIO — Estudos Entidades e Institucionais](https://brain381753.monday.com/boards/18398428946/pulses/12880538203)
— `12880538203`. Referência documental; sem escrita no Monday.
