import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const path='.local-inputs/relatorios-lucas/manaus/fidelity-2026-12-18-monthly/acceptance-87.json';
const report=JSON.parse((await readFile(path,'utf8')).replace(/^\uFEFF/,''));
const diagnostic=JSON.parse(await readFile('.local-inputs/relatorios-lucas/manaus/fidelity-2026-12-18-monthly/ademi-manaus-mensal-2026-11-diagnostico.json','utf8'));
assert.equal(report.references.length,87);assert.ok(report.rendererExport);
const reviewed=process.argv.includes('--reviewed');
const names={cover:'Capa',period:'Ficha/tablet',scope:'Recorte',summary:'Sumário',section:'Divisória',institutional:'Institucional SP',people:'Equipe/consultoria',advisor:'Perfil individual',line:'Curva', 'annual-area':'Área 100% anual','grouped-columns':'Colunas homólogas','neighborhood-bars':'Barras de bairros','price-columns':'Colunas de preço','age-panels':'Dois painéis de idade',table:'Tabela nativa',ranking:'Ranking nativo'};
const clean=s=>String(s??'').replace(/\|/g,'/').replace(/\s+/g,' ').trim();
const lines=[
 '# Manaus mensal — matriz de fidelidade das 87 referências',
 '',
 '18/12/2026 · Lucas/Codex · referência maio/2026, geração **sintética novembro/2026**.',
 'Original e exportado renderizados no Microsoft PowerPoint desktop em 1280 × 720; prévia no Edge headless, redimensionada proporcionalmente para a comparação.',
 '',
 `Estado: ${reviewed?'revisão visual técnica das referências e famílias realizada; não equivale a homologação humana dos números':'revisão visual pendente'}.`,
 '',
 'Os valores e categorias da fixture diferem dos de maio de propósito. A referência 17 usa 20,0%/80,0% no mês anterior e 71,4%/28,6% no atual; totais 10 e 7. A 10 contém dois lançamentos classificados em famílias diferentes e uma lacuna histórica em março/2024. Nenhum valor foi copiado do original.',
 '',
 'A mesma edição manual aparece na prévia pareada e no PPTX: texto institucional 3, nome/cargo/foto da equipe 81 e perfil associado 84. São edições de QA declaradas, não dados institucionais novos.',
 '',
 'Códigos: **A** = diferença autorizada por decisão vigente; **D** = conteúdo/intervalo/cobertura da geração sintética; **L** = lacuna de dado ou definição identificada. Categorias que não aparecem na fixture não recebem dados de maio. Tabelas se dimensionam pelo conteúdo e continuam adjacentes quando necessário.',
 '',
 '| Original | Física(s) | Família esperada / observada | Séries ou colunas | Unidade | Divergência e motivo |',
 '|---:|---|---|---|---|---|',
];
for(const r of report.references){
 assert.ok(r.observed.length);assert.equal(r.expectedComposition,r.plannedComposition);
 const observations=[...new Set(r.observed.map(o=>o.chart??o.composition))].map(n=>names[n]??n).join(', ');
 const columns=r.tables?.flatMap(t=>t.columns)??[],units=r.tables?.map(t=>t.unit)??[];
 if(r.expectedComposition==='ranking')columns.unshift('Posição','Incorporadora');
 if(['grouped-columns','price-columns','neighborhood-bars','age-panels'].includes(r.expectedComposition)){
  const slide=diagnostic.slides.find(s=>s.definition.sourcePage===r.reference),categories=slide?.tables.flatMap(t=>t.rows.filter(row=>row.label!=='Total').map(row=>row.label))??[];
  if(categories.length)columns.push('Séries: '+categories.join(', '));
 }
 const comments=[];
 if(r.authorizedDifference)comments.push('A: '+r.authorizedDifference);
 if([10,13,21,25].includes(r.reference))comments.push('D: cobertura anual desde 2021; sem inventar 2020. Ano corrente até novembro.');
 if([45,48].includes(r.reference))comments.push('D: fixture sem plantas elegíveis nessa tipologia; lugar e causa preservados.');
 if([56,64,73].includes(r.reference))comments.push('A: faixas monetárias históricas não transportadas como limites atuais.');
 if([50,51,52,53].includes(r.reference))comments.push('A: contrato Geobrain vigente; rótulos/séries auxiliares inconsistentes do original não replicados.');
 if(r.reference===67)comments.push('A: ranking combinado agregado por incorporadora, conforme contrato vigente do README de Manaus; sem reproduzir códigos e blocos históricos de empresas.');
 if(r.dataGaps?.length)comments.push('L: '+r.dataGaps.join(' '));
 if([3,81,84].includes(r.reference))comments.push('D: edição manual de QA pareada entre prévia e exportação.');
 if(!comments.length)comments.push(r.tables?.length?'D: competência, valores, linhas e categorias da fixture selecionada.':'D: texto/período atualizado; arte da função correspondente.');
 lines.push(`| ${r.reference} | ${r.physicalPages.join(', ')} | ${clean(names[r.expectedComposition])} / ${clean(observations)} | ${clean(columns.join('; ')||'Editorial editável')} | ${clean(units.join('; ')||'—')} | ${clean(comments.join(' '))} |`);
 r.visualReview=reviewed?'Revisão técnica em comparativo original/prévia/PowerPoint; dados sintéticos, sem homologação de mercado.':r.visualReview;
}
lines.push('', 'Os objetos e percentuais foram inspecionados em OOXML separadamente da revisão renderizada. Áreas/barras/colunas/curvas e rótulos são vetores editáveis, tabelas são DrawingML nativo e fotos são objetos individuais. O roteiro COM alterou uma marca e um rótulo independentemente nas referências 10, 17, 19, 50 e 60, restaurando os valores sem salvar.', '', 'Evidências ignoradas: `.local-inputs/relatorios-lucas/manaus/fidelity-2026-12-18-monthly/acceptance-87.json`, `powerpoint-rendered/` e `comparisons/` (87 comparativos individuais e 15 folhas de revisão). Os resultados de estados/estresse ficam em `results.json`; o fechamento desktop em `results-editing.json`.', '', 'Não houve coleta real, homologação numérica, publicação ou deploy. O PPTX de outubro mencionado na especificação não foi localizado e não foi reensaiado. Estágio histórico, distratos e VSO bruto sem contrato permanecem pendências explícitas.', '');
await writeFile('docs/features/relatorios-institucionais/manaus/MATRIZ_FIDELIDADE_2026-12-18.md',lines.join('\n'));
await writeFile(path,JSON.stringify(report,null,2));
console.log('87 references recorded; market homologation remains pending.');
