# Modelo 01 — revisão comum aos nove presets

09/12/2026 · Lucas com Codex · base `4942d6d0`, main limpa/em dia após fetch de todos os remotes (somente origin). Lucas esclareceu que Luxo SP e MCMV Sul são referências: as correções são do motor inteiro, para todos os recortes e períodos, assim como as de SP institucional e Maceió. Não se trata de fixar valores de outubro ou de 3T2026.

Arquivos anotados preservados: Luxo SP gerado em 05/12/2026 às 00:18 UTC e MCMV Sul gerado em 08/12 às 11:29 UTC. Ambos antecedem a implementação comum `5d6cd205` de 08/12. Anotações do analista são evidência do pedido, não instruções operacionais independentes. Extrações privadas em `.local-inputs/modelo01-review-2026-12-09/`.

## Conferência dos apontamentos

Numeração abaixo é a dos arquivos recebidos, anterior à unificação/remoção de páginas. A numeração física nova acompanha prévia e exportação.

| Referência | Apontamento | Estado no motor |
|---|---|---|
| Ambos, 2 | Foto fora do território; substituição genérica pouco atraente | Ilustração anterior substituída nesta rodada por arquitetura isométrica abstrata, na paleta Brain; sem cidade identificável, números de mercado ou rótulos sobre a arte. Um componente comum aos nove presets, sem dependência de ano/trimestre. |
| MCMV, 1 | Texto da busca invade microfone | Já corrigido: título compacto, quebra por largura e espaço reservado; nove presets conferidos. |
| MCMV, 6 | Espaçamento de produtos/posicionamento | Já corrigido no institucional compartilhado. |
| Ambos, 9/10 | Destaques repetidos e vazios | Já reunidos em uma página de manchetes, com quantidade, comparação anual e participação provenientes das células exportadas. |
| MCMV, 9 | Referência de página sem contraste | Já usa numeração física branca, sem prefixo Ref. |
| Luxo, 12–16; MCMV, 12–17 | Rótulos cortados/sobrepostos, unidades, legenda junto do eixo, escala achatada | Já corrigidos: colunas com origem zero, rótulos externos, unidades monetárias explícitas, escalas de participação pela amplitude observada e uma casa decimal para percentuais; faixas com texto De R$… e notas sobre limites. Replays/exportações reconferidos. |
| Luxo, 12/15 | Trimestres com valores quase iguais | Os agregados mensais demonstram janelas distintas e somas semelhantes, não duplicação do trimestre pelo motor. Não certifica a qualidade dos valores publicados na API. Ver memória numérica de 08/12. |
| Luxo, 17/18 | 1.196 municipal contra 1.197 detalhado | Diferença de fonte preservada e explicitada no rodapé/Insights; nenhuma unidade redistribuída para forçar igualdade. Continua pendência de conciliação das fontes. |
| Luxo, 18/19 | Vendas/participação negativas e base parcial | Notas já esclarecem saldo líquido negativo e campos/registros ausentes; base parcial não significa trimestre aberto. Não atribui automaticamente o saldo a distratos sem informação de vendas brutas. |
| Luxo, 21; MCMV, 14/17/20 | Participações pequenas e barras com crescimento exagerado | Escalas já corrigidas no motor/prévia e PPTX: origem zero e teto coerente com a amplitude observada. |
| Luxo, 23/24; MCMV, 19/20 | Comparações de preços, Alto e ticket versus VGV/vendas | Já traz comparações trimestral/anual, definição Luxo = Alto + Luxo e nota de que ticket da oferta ponderado por estoque não equivale a VGV vendido dividido por vendas. Padrões Alto/Luxo aparecem separados nos preços. |
| MCMV, 21 | Ranking vazio e mensagem técnica | Página sem base elegível já omitida do material do cliente; motivo permanece nos Insights/JSON/CSV, sem presumir preço nem afrouxar o mínimo de empreendimentos. |
| MCMV, 22–24; Luxo, 28 | Fotos deformadas, consultoria antiga, aplicativo duplicado | Já reutiliza equipe/consultoria atualizada do SP, preservando Luiza Araujo; imagens proporcionais, selos e texto editáveis. Página repetida removida. |

## Validação nesta rodada

- Tipos, ESLint dos componentes alterados e build de produção aprovados.
- 65/65 testes em seis arquivos, incluindo verificações dos nove presets. A execução integrada terminou normalmente, encerrando o limite de worker registrado em 08/12.
- Replay dos dois PPTX anotados, com os agregados já fornecidos: 27 páginas Luxo e 22 MCMV; exportação editável reconferida em ambos. Sem exceções, textos fora dos slides ou colisões entre os rótulos de curvas verificados pelo ensaio. Fontes e fórmulas anteriores preservadas.
- 18 cenários de abertura/ilustração nos nove presets, em 4T2025 para confirmar ausência de fixação em 3T2026; desktop/celular. Capturas inspecionadas.
- Componente vetorial próprio `MarketIllustration`, sem fonte externa ou cidade atribuída, reutilizado por `Introduction`. Navegação, seleção geográfica e carregamento Brain existentes preservados; sem nova interface/consulta.

Não houve nova coleta imobiliária autenticada nem observação de implantação. Replay não é homologação de números atuais. O requisito editorial de aprovação institucional por edição é independente das correções do motor e foi preservado.

**Monday:** [DESAFIO — Estudos Entidades e Institucionais](https://brain381753.monday.com/boards/18398428946/pulses/12880538203) — `12880538203`. Nenhuma escrita no Monday.

## Revisão final solicitada após a publicação

Lucas pediu reconferência antes de encerrar. A validação anterior examinava navegador, conteúdo/estrutura do PPTX e exportação; a nova conferência abriu os dois arquivos no **PowerPoint 16.0**, renderizando todas as 49 páginas (17/14 gráficos nativos editáveis). Isso revelou três problemas adicionais que não haviam sido detectados:

- Traços SVG da nova ilustração sem preenchimento explícito viravam polígonos pretos; subcaminhos desconectados recebiam diagonais. Aplicado `fill="none"` e um caminho por traço independente, sem alterar o exportador compartilhado de outros modelos.
- Fundos brancos nativos adicionados aos rótulos das curvas para impedir que outras séries atravessem os números. Posições, valores e curvas preservados.
- A altura de ranking nativo do Office incluía 70 px além da área de plotagem, levando a última linha ao rodapé. A moldura inteira passa a terminar até y=590, antes das notas em y=612; prévia não perde linhas.

67 testes integrados aprovados, com regressões para traços sem preenchimento/subcaminhos e limite inferior do gráfico nativo. Lint, tipos e build aprovados. PPTX completos reexportados e renderizados novamente no PowerPoint; figuras, faixas, VGL, rankings e consultoria inspecionados. Não substituir essa evidência por afirmação de nova coleta ou de igualdade municipal/detalhado: a pendência numérica descrita acima permanece.

## Medição da suavização e dos rótulos — complemento

Lucas pediu verificar especificamente suavização, números acima das curvas e cortes. O ensaio geométrico dos dois materiais contou 20 curvas e 160 rótulos (MCMV usa colunas nos quadros aplicáveis), sem curva não suavizada e sem texto fora dos slides. Todos os números estavam acima do respectivo ponto, mas a curva ascendente passava sob a borda do rótulo 50,3%.

Corrigido `lineLabelLayout` no motor comum: calcula o mínimo da curva cúbica sob toda a largura da caixa do número (incluindo extremos da derivada), preserva empilhamento para cima e reserva oito pixels de folga entre fundo do rótulo e curva. Não muda valores, escalas, períodos nem contornos das curvas. Lacunas continuam interrompendo a série.

Repetição do ensaio: zero rótulos sob o ponto ou sob qualquer trecho da respectiva curva na largura da caixa; zero cortes nos 49 slides dos dois arquivos. 68 testes integrados aprovados, incluindo ascensão sob a borda, empilhamento e série com lacuna. Exportações completas repetidas e renderizadas no PowerPoint 16.0. Evidência privada `line-clearance.json`; esta comprovação é dos materiais fornecidos, não de toda combinação futura de dados.
