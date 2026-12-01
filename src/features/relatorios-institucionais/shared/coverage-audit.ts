import type {Table} from '../modelo-03/types';
export type WarningKind='data-gap'|'divergence'|'methodology';
/** Coverage concerns missing contributing data, not the mere presence of a methodological note. */
export function warningKind(message:string):WarningKind {
 if(/base parcial|sem cobertura|acesso parcial|sem autorização|excluíd|ausent|inválid|indisponível|incomplet|não reconciliad|sem padrão histórico|sem equivalência|não localizado/i.test(message)&&!/zero confirmado/i.test(message))return 'data-gap';
 if(/versus|divergência|diferença|ajuste de base/i.test(message))return 'divergence';
 return 'methodology';
}
export function auditCoverage(tables:Table[],warnings:string[],extraMissing=false){
 let missingValues=0,undefinedComparisons=0;
 for(const t of tables)for(const row of t.rows)row.values.forEach((value,i)=>{if(value===null){if(t.formats[i]==='percent')undefinedComparisons++;else if(t.formats[i]!=='text')missingValues++;}});
 const notices=warnings.map(message=>({kind:warningKind(message),message}));
 const partial=extraMissing||missingValues>0||notices.some(n=>n.kind==='data-gap');
 return {coverage:partial?'partial' as const:'complete' as const,missingValues,undefinedComparisons,notices};
}
