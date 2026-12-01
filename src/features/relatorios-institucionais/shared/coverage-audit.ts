import type {Table} from '../modelo-03/types';
export type WarningKind='data-gap'|'divergence'|'methodology';
/** Coverage concerns missing contributing data, not the mere presence of a methodological note. */
export function warningKind(message:string):WarningKind {
 if(/base parcial|sem cobertura|acesso parcial|sem autorização|excluíd|ausent|inválid|indisponível|incomplet|não reconciliad|sem padrão histórico|sem equivalência|não localizado/i.test(message)&&!/zero confirmado/i.test(message))return 'data-gap';
 if(/versus|divergência|diferença|ajuste de base/i.test(message))return 'divergence';
 return 'methodology';
}
export interface NonApplicableCell {tableIndex:number;rowIndex:number;columnIndex:number;reasonCode:string}
export function auditCoverage(tables:Table[],warnings:string[],extraMissing=false,nonApplicableCells:NonApplicableCell[]=[]){
 let missingValues=0,undefinedComparisons=0,notApplicableValues=0;
 const confirmedNonApplicable:NonApplicableCell[]=[];
 tables.forEach((t,tableIndex)=>t.rows.forEach((row,rowIndex)=>row.values.forEach((value,i)=>{if(value===null){const context=nonApplicableCells.find(c=>c.tableIndex===tableIndex&&c.rowIndex===rowIndex&&c.columnIndex===i);if(context){notApplicableValues++;confirmedNonApplicable.push(context);}else if(t.formats[i]==='percent')undefinedComparisons++;else if(t.formats[i]!=='text')missingValues++;}})));
 const notices=warnings.map(message=>({kind:warningKind(message),message}));
 const partial=extraMissing||missingValues>0||notices.some(n=>n.kind==='data-gap');
 return {coverage:partial?'partial' as const:'complete' as const,missingValues,undefinedComparisons,notApplicableValues,notApplicableCells:confirmedNonApplicable,notices};
}
