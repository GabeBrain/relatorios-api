# SP — recuperação de fluxos e comparação de capacidades

Lucas com Codex, 09/12/2026. Base `bea7a92f`, main limpa/em dia após fetch de todos os remotes (origin único). Pedido: comprovar que 24/36 no slide 15 são calculados e tratar 39/51/78. Regras comuns do motor mensal/trimestral, sem valores fixos por competência ou empreendimento.

**Implementação:** `775e2402`. Publicação Git segue a autorização de push da revisão; implantação e recuperação do dado real precisam ser observadas separadamente.

## Slide 15: origem dos valores

`projects.ts` percorre IDs distintos e soma uma unidade por empreendimento no mês original de lançamento. `spLaunchHistory` consulta `pattern` das tipologias **no mês do lançamento**, antes do padrão cadastral atual. Várias plantas da mesma família contam um projeto; famílias conflitantes bloqueiam o recorte. Ausência de padrão histórico declarado mantém o fallback legado auditado. Não existe ramo para outubro nem constantes 24/36 no cálculo.

O diagnóstico real enviado por Lucas, gerado em 09/12 às 18:31:35 UTC, registra 2.982 classificações históricas, uma legada, 464 reclassificações e zero ambiguidades. A série passou de 19/32 a **24/36** em out/2024/out/2025 após aplicar a classificação histórica à nova coleta. Esses números são resultados, não parâmetros.

## Slides 39 e 51: recuperação pontual, sem inventar vendas

O mesmo campo bloqueava os dois: `sold_in_period` do empreendimento 89463, tipologia 155863, em outubro/2026. O arquivo recebido não contém o histórico bruto nem prova se o campo está disponível em outra rota.

Nova etapa dentro da coleta detalhada existente:

1. Localiza somente campos mensais **ausentes** na janela do relatório, desde o lançamento do projeto. Valor presente inválido é auditado e não é mascarado por outra resposta.
2. Consulta `GET /public-api/building-with-history/{id}`, rota individual já documentada em `docs/INTEGRACAO_API_GEOBRAIN.md`, usando a autenticação existente da ferramenta. Até 20 projetos por tentativa, sequenciais, com timeout de 15 segundos, progresso real e cancelamento. Para novos pedidos em 401/403/429. Não é fallback para contornar recusa de acesso da coleta v2: só ocorre depois da coleta principal concluída.
3. Recupera exclusivamente o campo canônico `sold_in_period` explícito, inteiro, da mesma identidade projeto/tipologia/competência. Compara território, tipo, data de lançamento, qty, estoque, área, dormitórios, preço, tipo da tipologia, status e padrão histórico. Rejeita identidades, fotografias ou valores conflitantes. Não copia capacidades ou preços da resposta individual.
4. Mantém todas as guardas existentes: ranking precisa fechar total e meses municipais; IVV por área precisa fechar estoques e fluxos, inclusive recorte MCMV. Zero e negativos explícitos são preservados. Não calcula fluxo por diferença de estoque, vendido acumulado, bruto/distratos ou margem municipal.

`numericAudit.monthlySalesRecovery` registra origem, pedidos, recuperados, pendências, inválidos, incompatibilidades, conflitos, status das falhas e até 20 exemplos com IDs/mês/valor canônico. Sem nomes, endereços, coordenadas, tokens ou históricos completos. Campos recuperados e sua proveniência são preservados na retomada; nova geração começa uma coleta nova.

Se o campo também faltar na rota individual, a API negar acesso ou as fotografias divergirem, os slides continuam bloqueados. Não declaramos recuperação real do registro 89463 sem a próxima geração.

## Slide 78: diferença cadastral não é lacuna histórica

A coleta nova já incorporou **22 ativos históricos sem estoque / 3.819 unidades**, eliminando a exclusão anterior. A capacidade histórica e a última observação histórica coincidem em todos os padrões, sem tipologia faltante no fechamento. Quantidades continuam históricas; estoque e preços não foram forçados.

A nova base municipal também mudou: projetos 29→30, lançamentos +468, vendas +205, estoque +263. A capacidade passou a 495.742 (referência anterior 495.274 +468). Não atribuir essas mudanças a um registro específico sem prova individual.

O cadastro soma mais 429 unidades em Compacto e menos 60 em Luxo, saldo +369. Esse cadastro é **fonte de comparação**, não dependência necessária ao cálculo histórico do 78. Seu desacordo passa a ser uma **divergência explícita** no motivo do slide e na auditoria, sem classificar como falta de dados uma fotografia completa. Divergência entre fechamento e histórico, falta de tipologia, preço incompleto ou capacidade inválida continuam parciais/bloqueados conforme as guardas existentes.

`capacitySourceAudit.projectComparisons` traz até 25 projetos com capacidade cadastral versus histórica, mês e padrões; `registryMismatchProjects` informa o total. Isso permite localizar a origem do saldo sem substituir a fotografia, distribuir diferenças ou usar números de prints. `VGV = ticket arredondado da linha × unidades` permanece intacto.

## Verificação e limites

### Complemento de 09/12 — exclusões autorizadas após o diagnóstico (2)

Implementação `06f6005b`, base `1ec1365b` limpa/em dia após fetch de origin (único remoto). O diagnóstico enviado por Lucas, gerado às 19:51:48 UTC, registra três consultas individuais compatíveis, zero campos recuperados e 23 campos mensais pendentes nos projetos **89463, 88795 e 66516**. A lista de exemplos contém no máximo 20 registros; não confundir esse limite com o total de pendências. A origem respondeu, mas não forneceu `sold_in_period`; não foi erro de transporte.

Lucas autorizou excluir os três apenas dos slides **39 (ranking por bairro)** e **51 (IVV por área)**, com ressalva. A política explícita contém esses IDs e só atua quando há campo mensal ausente na janela selecionada, depois da tentativa de recuperação. Não há exceção fixa para outubro/2026. Quando a fonte vier completa, o projeto retorna automaticamente. Projetos não autorizados continuam sujeitos ao bloqueio original.

- **39:** retira o projeto inteiro da soma observada do ranking; participações continuam sobre as vendas municipais integrais. Aviso identifica a base parcial e os IDs. O ranking não afirma conciliação integral. Meses cujo fluxo excluído é conhecido continuam conciliados contra municipal menos esse fluxo; valor desconhecido permanece `null`, sem atribuir a diferença municipal ao excluído.
- **51:** retira o mesmo projeto da oferta inicial, final, lançamentos e vendas, mantendo numerador e denominador do IVV na mesma base. Total passa a chamar-se “Total da base coberta”; participações e IVV são dessa base. Estoques completos continuam conciliados com o municipal antes da exclusão; fluxos conhecidos continuam conferidos. Ressalva identifica IDs e preservação dos totais municipais nos demais quadros.
- **Auditoria:** `flowExclusions`, `neighborhoodSalesCoverage` e `details.area.coverage` registram IDs, campos faltantes e valores observados versus municipais por mês. Checklist/insights marcam 39/51 como parciais, com conteúdo disponível. Nenhum campo ausente vira zero. Preços, capacidade, demais slides e séries municipais não são alterados.
- **Validação:** 429 testes SP em 50 arquivos aprovados, seguidos do arquivo de geração com dez testes (um novo caso integrado: 430 casos distintos no conjunto). Tipos/build e ESLint dos arquivos alterados aprovados. Lint global falha com 132 erros e 40 avisos em outros arquivos, sem ampliar o escopo para corrigi-los. Edge headless conferiu os dois slides: avisos com IDs, textos dentro dos limites, rodapés sem sobreposição e nenhum erro JS. Exportação nativa renderizada no PowerPoint 16.0, dois slides, avisos editáveis presentes e imagens inspecionadas.
- **Limite:** provas de cálculo/renderização usam fixtures; a próxima geração real deve confirmar a cobertura efetiva após exclusão. O JSON recebido comprova a ausência nos três projetos, não contém o histórico bruto completo para recalcular o novo ranking real. A lacuna na origem continua pendente; essa entrega torna a base parcial utilizável e explícita. Não modifica a regra do slide 78.

- Suíte SP: 422 testes / 49 arquivos aprovados; 28 testes dirigidos repetidos após ajustes finais de auditoria/progresso. Tipos, ESLint e build verificados.
- Três cenários Edge headless com rede sintética: recuperação canônica e liberação de 39/51 após reconciliação; fonte individual ainda sem o campo e bloqueio preservado; cancelamento da consulta lenta. Fonte individual chamada uma vez, com autenticação sintética, sem exceções. Painel `ReportGenerationPanel`/carregamento existente reutilizados, desktop/celular; nenhum fluxo visual próprio.
- Nova consulta imobiliária autenticada **não observada**. O controle Windows localizou Rebrain no Opera, mas captura de estado falhou duas vezes com `unknown or expired node_repl continuation`, mesmo após reinicialização; nenhum dado da sessão foi extraído. O equivalente headless verificou os objetos calculados e o fluxo HTTP/estados com fixtures.
- Após publicação, nova geração confirmará a disponibilidade efetiva da fonte individual. Sem ela, a implementação permite recuperação segura, mas não comprova preenchimento dos dados que faltam na origem. Nenhuma mensagem ou escrita no Monday.
