import { spSmoothPath, spCurveLabelY } from './chart-path';
import { spSlidePeriod, type SpPreview } from './model';
import type { SpAnnualSegments, SpProjectComparison } from './project-trends';

const colors: Record<string, string> = { Compactos: '#4f6529', MCMV: '#ffcf00', 'Médio Padrão': '#1d6288', Luxo: '#dce9c8' };
const fmt = (value: number) => value.toLocaleString('pt-BR');
const month = (value: string) => `${new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' }).format(new Date(`${value}-01T12:00:00Z`)).replace('.', '')}/${value.slice(2, 4)}`;
const monthYear = (value: string) => `${new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' }).format(new Date(`${value}-01T12:00:00Z`))}/${value.slice(2, 4)}`;
const percentage = (value: number | null) => value === null ? '—' : `${value > 0 ? '+' : ''}${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;

export function SpTrendSlide({ report, number }: { report: SpPreview; number: number }) {
  const monthly=report.edition==='monthly';
  const sales = number >= 32 && number <= 36;
  const vgv = number >= 40 && number <= 44;
  const monetary = number >= 26 && number <= 30 || vgv;
  const format = monetary ? (value: number) => (value / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) : fmt;
  const projects = number < 18, index = number - (projects ? 13 : sales ? 32 : vgv ? 40 : monetary ? 26 : 18);
  const source = projects ? report.projects : sales ? report.salesSeries : vgv ? report.vgvSeries : monetary ? report.vglSeries : report.launchSeries;
  const mcmv = index === 2 || index === 3, rolling = index === 1 || index === 3, annual = index === 4;
  const trends = mcmv ? source?.breakdown?.mcmv : source?.trends;
  const ready = source?.status === 'ready' && (annual ? source.breakdown?.status === 'ready' && !!source.breakdown.annual : !!trends);
  const metric = projects ? 'EMPREENDIMENTOS VERTICAIS LANÇADOS' : sales ? 'UNIDADES VERTICAIS VENDIDAS' : monetary ? `${vgv ? 'VGV VENDIDO' : 'VGL VERTICAL'} · R$ MILHÕES · INCC-DI` : 'UNIDADES VERTICAIS LANÇADAS';
  const subtitle = annual ? 'PARTICIPAÇÃO ANUAL POR SEGMENTO' : `${mcmv ? 'MCMV · ' : ''}${rolling ? 'ACUMULADO 12 MESES' : monthly?'SÉRIE MENSAL':'SÉRIE TRIMESTRAL'}`;
  const comparisons = trends ? rolling ? trends.rollingComparisons : trends.quarterlyComparisons : [];
  const points = trends ? rolling ? trends.rolling.map(row => ({ label: month(row.month), value: row.value, partial: false })) : trends.quarterly.map(row => ({ label: `${monthly?month(row.label):`${row.label.slice(0, 2)} ${row.label.slice(2)}`}${row.partial ? '*' : ''}`, value: row.value, partial: row.partial })) : [];
  const minimum = Math.min(0, ...points.map(row => row.value)), maximum = Math.max(1, ...points.map(row => row.value));
  const y = (value: number) => 505 - (value - minimum) / (maximum - minimum) * 195;
  const plotted = points.map((row, i) => ({ ...row, x: 90 + i * 1100 / Math.max(1, points.length - 1), y: y(row.value) }));
  const highlighted=(i:number)=>rolling?i%12===0||i===points.length-1:monthly?i%12===0:trends?.quarterly[i]?.label.slice(0,2)===report.quarter.slice(0,2);
  const message = source?.status === 'blocked' ? source.issues[0] : (annual || mcmv) && source?.breakdown?.status === 'blocked' ? source.breakdown.issues[0] : projects ? 'A contagem de empreendimentos preencherá este slide ao terminar.' : `A conferência das séries de ${sales ? 'vendas' : monetary ? 'VGL e INCC-DI' : 'lançamentos'} preencherá este slide ao terminar.`;
  return <svg role="img" aria-label={`${metric} · ${subtitle}`} viewBox="0 0 1280 720" className="absolute inset-0 h-full w-full">
    <rect x="40" y="10" width="1000" height="140" fill="#f8f8f8" />
    <text x="62" y="62" fontSize="32" fontWeight="bold">{metric}</text>
    <text x="62" y="100" fontSize="27" fontWeight="bold" fill={rolling ? '#c79f00' : '#5b7638'}>{subtitle} · {monthly?spSlidePeriod(report):`${report.quarter.slice(0,2)} ${report.quarter.slice(2)}`}</text>
    <rect x="62" y="116" width="85" height="9" rx="4" fill="#ffcf00" />
    {!monthly && report.status !== 'quarter-closed' && <text x="62" y="157" fontSize="17">{spSlidePeriod(report)}</text>}
    {!ready ? <><text x="640" y="335" textAnchor="middle" fontSize="28" fontWeight="bold">Dados em conferência</text>{wrap(message, 88).map((line, i) => <text key={i} x="640" y={380 + i * 28} textAnchor="middle" fontSize="19">{line}</text>)}</> : annual ? <AnnualChart rows={source!.breakdown!.annual!} throughMonth={report.throughMonth!} format={format} showLaunchAccumulated={number===22} /> : <>
      <text x="90" y="202" fontSize="16">{rolling ? 'Acumulado nos últimos 12 meses' : `${sales ? 'Vendas líquidas' : vgv ? 'VGV vendido corrigido' : monetary ? 'VGL corrigido' : 'Lançamentos'} ${monthly?`em ${monthYear(report.throughMonth!)}`:`no ${report.quarter.slice(0,2)} ${report.quarter.slice(2)}`}`}</text>
      <text x="90" y="240" fontSize="32" fontWeight="bold" fill="#5b7638">{format(points.at(-1)!.value)}{!rolling && points.at(-1)!.partial ? '*' : ''}</text>
      <ComparisonTable rows={rolling?comparisons:comparisons.slice(-2)} />
      <line x1="75" x2="1205" y1="530" y2="530" stroke="#d9d9d9" />
      {minimum < 0 && <line x1="75" x2="1205" y1={y(0)} y2={y(0)} stroke="#aaa" strokeDasharray="5 4" />}
      <path d={spSmoothPath(plotted)} fill="none" stroke="#5b7638" strokeWidth="3" />
      {plotted.map((row, i) => <g key={i}>
                {(!rolling && !monthly || highlighted(i)) && <><circle cx={row.x} cy={row.y} r="4" fill="#5b7638" /><text x={row.x} y={spCurveLabelY(plotted,i,format(row.value).length*(highlighted(i)?14:10))} textAnchor="middle" fontSize={highlighted(i)?23:16} fontWeight={highlighted(i)?'bold':'normal'} fill={highlighted(i)?'#5b7638':'#aaa'}>{format(row.value)}</text></>}
        {(!rolling && !monthly || i % (monthly&&!rolling?3:4) === 0 || i === points.length - 1) && <text x={row.x} y="552" textAnchor="middle" fontSize={rolling ? 16 : 14}>{row.label.split(' ').map((part, j) => <tspan key={j} x={row.x} dy={j ? 18 : 0}>{part}</tspan>)}</text>}
      </g>)}
      <text x="62" y="588" fontSize="14">{rolling ? 'Cada ponto reúne 12 meses completos, incluindo o mês indicado.' : points.some(row => row.partial) ? '* Trimestre atual parcial; comparações anuais usam os mesmos meses.' : 'Comparações anuais usam os mesmos meses.'} Base anterior zero: variação —.</text>
    </>}
    {monetary&&<text x="62" y="606" fontSize="12">Valores corrigidos pelo INCC-DI para {report.throughMonth}. Fonte do índice: FGV.</text>}
  </svg>;
}

function ComparisonTable({ rows }: { rows: SpProjectComparison[] }) {
  const columns=Math.max(1,rows.length);
  return <g><rect x="640" y="176" width="560" height="80" fill="#b8b8b8"/><rect x="640" y="214" width="560" height="42" fill="#5b7638"/>{rows.map((row, i) => <g key={row.label}>
    <line x1={640 + i * 560 / columns} x2={640 + i * 560 / columns} y1="176" y2="256" stroke="#fff" />
    <text x={640 + (i + .5) * 560 / columns} y="201" textAnchor="middle" fontSize={columns===2?16:12}>{row.label}</text>
    <text x={640 + (i + .5) * 560 / columns} y="242" textAnchor="middle" fontSize="23" fontWeight="bold" fill={row.variation!==null&&row.variation<0?'#ffcf00':'#fff'}>{percentage(row.variation)}</text>
  </g>)}</g>;
}

function AnnualChart({ rows, throughMonth, format = fmt, showLaunchAccumulated=false }: { rows: SpAnnualSegments[]; throughMonth: string; format?: (value: number) => string; showLaunchAccumulated?: boolean }) {
  if (rows.some(row => row.segments.some(segment => segment.value < 0))) return <AnnualSignedTable rows={rows} throughMonth={throughMonth} format={format} />;
  const order = ['Luxo', 'Médio Padrão', 'MCMV', 'Compactos'];
  const current=rows.find(row=>row.year===Number(throughMonth.slice(0,4))),mcmv=current?.segments.find(segment=>segment.name==='MCMV');
  const points = rows.map((row, i) => {
    let cumulative = 0;
    const bands = order.map(name => {
      const segment = row.segments.find(item => item.name === name)!;
      const height = (segment.share ?? 0) / 100 * 235;
      const bottom = 505 - cumulative, top = bottom - height;
      cumulative += height;
      return { ...segment, top, bottom };
    });
    return { ...row, x: 90 + i * 1100 / Math.max(1, rows.length - 1), bands };
  });
  return <g>
    {showLaunchAccumulated&&current&&mcmv&&Number.isFinite(current.total)&&Number.isFinite(mcmv.value)&&<g aria-label="Acumulado de lançamentos no ano"><text x="62" y="190" fontSize="20" fontWeight="bold" fill="#405528">MCMV: {fmt(mcmv.value)} unidades · Total: {fmt(current.total)} unidades</text></g>}
    {order.map((name, i) => <polygon key={name} points={[...points.map(row => `${row.x},${row.bands[i].top}`), ...[...points].reverse().map(row => `${row.x},${row.bands[i].bottom}`)].join(' ')} fill={colors[name]} />)}
    {points.map((row, index) => <g key={row.year}>
      <text x={row.x} y="240" textAnchor="middle" fontSize="19" fontWeight="bold">{format(row.total)}</text>
      {row.bands.filter(segment => (segment.share ?? 0) >= 6).map(segment => <text key={segment.name} x={row.x + (index === 0 ? 4 : index === points.length - 1 ? -4 : 0)} y={(segment.top + segment.bottom) / 2 + 6} textAnchor={index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'} fontSize="18" fontWeight="bold" fill={['MCMV', 'Luxo'].includes(segment.name) ? '#262626' : '#fff'}>{segment.share!.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%</text>)}
      {row.total === 0 && <text x={row.x} y="400" textAnchor="middle" fontSize="14">Sem lançamentos</text>}
      <text x={row.x} y="535" textAnchor="middle" fontSize="20" fontWeight="bold">{row.year}{row.partial ? '*' : ''}</text>
    </g>)}
    {order.map((name, i) => <g key={name}><rect x={90 + i * 275} y="567" width="15" height="15" fill={colors[name]} /><text x={113 + i * 275} y="581" fontSize="18">{name}</text></g>)}
    <text x="62" y="618" fontSize="13">* Ano atual até {month(throughMonth)}. Totais anuais no topo; participação calculada sobre o total da cidade.</text>
  </g>;
}
function AnnualSignedTable({ rows, throughMonth, format }: { rows: SpAnnualSegments[]; throughMonth: string; format: (value: number) => string }) {
  const labels = ['Ano', 'Compactos', 'MCMV', 'Médio Padrão', 'Luxo', 'Total líquido'];
  return <g aria-label="Quadro anual de vendas líquidas com valores negativos">
    {labels.map((label, i) => <text key={label} x={110 + i * 205} y="255" fontSize="19" fontWeight="bold">{label}</text>)}
    {rows.map((row, i) => <g key={row.year}><line x1="80" x2="1200" y1={275 + i * 42} y2={275 + i * 42} stroke="#d9d9d9" />{[`${row.year}${row.partial ? '*' : ''}`, ...labels.slice(1, 5).map(label => format(row.segments.find(item => item.name === label)!.value)), format(row.total)].map((value, col) => <text key={col} x={110 + col * 205} y={303 + i * 42} fontSize="19">{value}</text>)}</g>)}
    <text x="62" y="574" fontSize="14">Vendas líquidas negativas preservadas. Participações omitidas quando há grupo negativo ou total não positivo.</text>
    <text x="62" y="590" fontSize="13">* Ano atual até {month(throughMonth)}. O quadro substitui a área percentual nestes casos.</text>
  </g>;
}

function wrap(value: string, limit: number) {
  const lines = [''];
  for (const word of value.split(' ')) { if (`${lines.at(-1)} ${word}`.length > limit) lines.push(''); lines[lines.length - 1] += `${lines.at(-1) ? ' ' : ''}${word}`; }
  return lines;
}
