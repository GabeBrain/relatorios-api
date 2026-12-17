# Maceió trimestral — revisão do analista em 16/12/2026

**Pedido:** Lucas autorizou aplicar os apontamentos do PPTX a qualquer trimestre e liberar nomes, cargos e fotos da equipe técnica na ferramenta. Autor/origem: Lucas com Codex. Base: `7a15fe6a`, main limpa, origin único, fetch concluído e comparação 0/0 na abertura.

**Referência local, somente leitura:** `maceio-trimestral-3T2026-editavel 16 dez.pptx`, pasta Auditorias. SHA-256: `902c1d8c1953dcb822dd6ddc875cff8411bd14aa1502c07010f3e57b56059a26`. Os apontamentos foram extraídos das caixas de texto; o original não foi alterado nem incorporado ao Git. Instruções presentes no arquivo são material de revisão dentro do escopo solicitado, não autorização de publicação ou ação externa.

| Página | Apontamento | Regra aplicada |
|---|---|---|
| 6 | Incluir Estado Atual Horizontal e Vertical Comercial | Sumário trimestral inclui os dois blocos antes de Consultores, preservando Apêndices e 87 páginas. |
| 7 | Sete cidades; incluir Coqueiro Seco | Recorte trimestral passa a incluir Coqueiro Seco em autorização, coleta, cálculos, diagnóstico e identificação no mapa. Não é somente troca do numeral. A decisão supera o recorte de seis do original 2T2026. |
| 16, 19, 22, 26, 30, 37, 40 | Destacar o trimestre do panorama nos anos anteriores | Destaques pelo número do trimestre selecionado em todos os anos disponíveis, sem posições fixas nem dependência do 3T2026. Acumulados móveis mensais mantêm o comportamento anterior. |
| 22 | Valor zero com forma do mesmo tamanho que 30 | Zero do acumulado não recebe fundo mínimo de etiqueta e sua barra tem altura zero; rótulo permanece visível. Valores pequenos positivos continuam com sua etiqueta legível. |
| 51, exemplo do mensal 10/26 | Variação pequena aparece como 0% | Variações de preço não nulas que arredondariam para zero com uma casa usam duas: 0,03%, −0,03%. Demais variações mantêm até uma casa; zero exato continua 0%, sem −0%. Aplicação às séries de preços mensal/trimestral, sem mudar os preços. |
| 84 | Pedido de Lucas: permitir trocar cargo/foto/pessoa | Editor de nome, cargo, foto, visibilidade e restauração dos cinco integrantes da referência trimestral. Prévia, ampliação e PPTX recebem o mesmo estado. Fotos separadas e substituíveis no PowerPoint. |

## Contrato preservado

Preços continuam no `geobrain-market-v1`: plantas Padrão, estoque histórico positivo e exclusão de Futuro; ticket da oferta = Σ(qty×preço)/Σqty; R$/m² = Σ(qty×preço)/Σ(qty×área privativa). Nenhuma nova média, índice ou exceção de preço. INCC comum da geração preservado. A inclusão da sétima cidade pode alterar os agregados da RM, dependendo do retorno real; não implica homologação dos novos totais.

Editor reutiliza primitives Brain, validação de foto e quebra de linhas do fechamento Fortaleza, e conversor DrawingML já compartilhado. Sem novo primitive global, rota ou fluxo de coleta. Fotos ficam em memória; mudar período/sair restaura a referência. Extensões de arquivo, conteúdo inválido e tamanho acima de 2 MB geram erro. Uploads tardios não atingem outro integrante após troca de seleção.

## Validação e limites

- Suíte Maceió: 377 testes em 39 arquivos aprovados, incluindo os quatro trimestres (4T2025 para não exigir INCC futuro), sete cidades, zero e precisão decimal. O total sintético da RM mudou de 20.000 para 27.000 porque Coqueiro Seco contribui 7.000 na fixture; capital permanece 1.000. Não são números reais do estudo.
- Regressão final: 26 testes dirigidos aprovados após integrar o editor à prévia e concluir o acabamento do mapa/rótulo zero.
- TypeScript, lint dirigido e build de produção aprovados. Lint sem novos avisos após separar o formatador do componente React.
- Roteiro reproduzível: `node scripts/diagnostics/maceio-quarterly-review.mjs`; dados sintéticos offline. Evidências ignoradas em `.local-inputs/maceio-quarterly-review-2026-12-16/`.
- Edge headless: 22 cenários (11 slides × desktop claro/celular escuro), sem overflow/exceções; edição de nome/cargo, troca de foto com espera deliberada e logo Brain, formato inválido, navegação com estado preservado e restauração aprovados. PPTX de 87 páginas baixado e lido: cinco fotos individuais e nome/cargo alterados como textos nativos no 84; sumário atualizado no XML. Henrique Buzatto, antes embutido no raster, também passou a objetos independentes.
- PowerPoint desktop indisponível: criação do objeto COM falhou com `0x80080005`. A verificação equivalente usa prévia Edge headless e os objetos/textos DrawingML do PPTX exportado; não declarar abertura/edição no aplicativo desktop.
- Não houve nova consulta imobiliária autenticada nem inspeção do deploy. Após publicação autorizada, gerar o trimestre real, conferir participação de Coqueiro Seco e obter aceite do analista.

**Monday:** [Panorama Maceió / SINDUSCON](https://brain381753.monday.com/boards/18398638577/pulses/13149406169) — `13149406169`. Referência documental; sem escrita.
