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

- Suíte SP: 422 testes / 49 arquivos aprovados; 28 testes dirigidos repetidos após ajustes finais de auditoria/progresso. Tipos, ESLint e build verificados.
- Três cenários Edge headless com rede sintética: recuperação canônica e liberação de 39/51 após reconciliação; fonte individual ainda sem o campo e bloqueio preservado; cancelamento da consulta lenta. Fonte individual chamada uma vez, com autenticação sintética, sem exceções. Painel `ReportGenerationPanel`/carregamento existente reutilizados, desktop/celular; nenhum fluxo visual próprio.
- Nova consulta imobiliária autenticada **não observada**. O controle Windows localizou Rebrain no Opera, mas captura de estado falhou duas vezes com `unknown or expired node_repl continuation`, mesmo após reinicialização; nenhum dado da sessão foi extraído. O equivalente headless verificou os objetos calculados e o fluxo HTTP/estados com fixtures.
- Após publicação, nova geração confirmará a disponibilidade efetiva da fonte individual. Sem ela, a implementação permite recuperação segura, mas não comprova preenchimento dos dados que faltam na origem. Nenhuma mensagem ou escrita no Monday.
