import type {Definition,MonthlyComposition} from './model';

/** Physical source order, not an inference from the resulting table's chart flag. */
const groups:Partial<Record<MonthlyComposition,number[]>>={
 cover:[1],period:[2],scope:[6],summary:[7],
 section:[8,23,34,38,43,49,54,63,68,72,76,80],
 institutional:[3,4,5,85,86,87],people:[81,82],advisor:[83,84],
 line:[9,11,12,14,15,16,20,22,24,26,27,28,32,33,35,39,40,44,45,46,47,48],
 'annual-area':[10,13,21,25],'grouped-columns':[17,18,29,30,36,37],
 'neighborhood-bars':[19,31],'price-columns':[50,51,52,53],'age-panels':[60,61],
 table:[41,42,55,56,57,58,59,62,64,65,69,70,71,73,74,75,77,78,79],ranking:[66,67],
};
export const MONTHLY_COMPOSITIONS=Object.fromEntries(Object.entries(groups).flatMap(([family,pages])=>pages!.map(page=>[page,family]))) as Record<number,MonthlyComposition>;
export const MONTHLY_SECTION_TITLES:Record<number,string[]>={
 8:['LANÇAMENTOS','VERTICAIS'],23:['VENDAS','VERTICAIS'],34:['OFERTA'],38:['VSO / IVV'],43:['EVOLUÇÃO DOS PREÇOS'],
 49:['PREÇOS POR TIPOLOGIA E','PADRÃO'],54:['ESTADO ATUAL DO MERCADO','RESIDENCIAL VERTICAL'],63:['VENDAS BRUTAS'],
 68:['MERCADO RESIDENCIAL HORIZONTAL','MANAUS'],72:['MERCADO VERTICAL COMERCIAL','MANAUS'],
 76:['MERCADO RESIDENCIAL HORIZONTAL','IRANDUBA'],80:['CONSULTORES DO','ESTUDO'],
};
const dataTitles:Record<number,string[]>={
 9:['EMPREENDIMENTOS VERTICAIS','LANÇADOS'],10:['EMPREENDIMENTOS VERTICAIS LANÇADOS'],11:['EMPREENDIMENTOS VERTICAIS LANÇADOS','ACUMULADO 12 MESES'],
 12:['UNIDADES VERTICAIS','LANÇADAS'],13:['UNIDADES VERTICAIS','LANÇADAS'],14:['UNIDADES VERTICAIS LANÇADAS','ACUMULADO 12 MESES'],
 15:['UNIDADES VERTICAIS LANÇADAS','MCMV'],16:['UNIDADES VERTICAIS LANÇADAS','MCMV · ACUMULADO 12 MESES'],
 20:['VGV LANÇADO VERTICAL','R$ MILHÕES'],21:['VGV VERTICAL','LANÇADO'],22:['VGV LANÇADO VERTICAL','ACUMULADO 12 MESES · R$ MILHÕES'],
 24:['UNIDADES VERTICAIS','VENDIDAS'],25:['UNIDADES VERTICAIS','VENDIDAS'],26:['UNIDADES VERTICAIS VENDIDAS','ACUMULADO 12 MESES'],
 27:['UNIDADES VERTICAIS VENDIDAS','MCMV'],28:['UNIDADES VERTICAIS VENDIDAS','MCMV · ACUMULADO 12 MESES'],
 32:['VGV VERTICAL VENDIDO','R$ MILHÕES'],33:['VGV VERTICAL VENDIDO','ACUMULADO 12 MESES · R$ MILHÕES'],35:['OFERTA FINAL VERTICAL'],
 39:['IVV (%)','RESIDENCIAL VERTICAL'],40:['IVV (%)','COMERCIAL'],
 41:['IVV POR ÁREA ÚTIL EM m² VERTICAL','JANEIRO AO MÊS DO PANORAMA'],42:['IVV POR ÁREA ÚTIL EM m² VERTICAL','ACUMULADO 12 MESES'],
 44:['EVOLUÇÃO DOS PREÇOS · R$/M²','MÉDIA RESIDENCIAL'],45:['EVOLUÇÃO DOS PREÇOS · R$/M²','1 DORMITÓRIO'],
 46:['EVOLUÇÃO DOS PREÇOS · R$/M²','2 DORMITÓRIOS'],47:['EVOLUÇÃO DOS PREÇOS · R$/M²','3 DORMITÓRIOS'],48:['EVOLUÇÃO DOS PREÇOS · R$/M²','4 OU MAIS DORMITÓRIOS'],
 71:['PREÇO MÉDIO DO M² PRIVATIVO','POR TIPO HORIZONTAL'],75:['PREÇO MÉDIO','POR PADRÃO COMERCIAL'],79:['PREÇO MÉDIO DO M² PRIVATIVO','POR TIPO HORIZONTAL'],
};
export function monthlyDataTitle(d:Definition){
 if(dataTitles[d.sourcePage])return dataTitles[d.sourcePage];
 const [subject,...dimension]=d.title.toLocaleUpperCase('pt-BR').split(' POR ');
 return dimension.length?[subject,`POR ${dimension.join(' POR ')}`]:[subject];
}
export const monthlyDefinition=(d:Definition):Definition=>({...d,composition:MONTHLY_COMPOSITIONS[d.sourcePage],...groups['annual-area']!.includes(d.sourcePage)?{annualFamilies:true}:{}});
export const MONTHLY_EXCEPTIONS={
 institutional:'Institucionais, equipe e consultoria seguem a decisão editorial SP vigente; equipe 2×2 e consultoria 3+5+5.',
 prices:'Referências 44–48 usam curvas suavizadas, conforme decisão posterior de Manaus.',
 age:'Referências 60–61 mostram idade ponderada em meses; composição histórica por estágio depende de fotografia e denominador próprios.',
 neighborhoods:'Sem corte de destaque aprovado: todos os bairros em ordem de volume, com continuações adjacentes e denominador municipal completo.',
};
