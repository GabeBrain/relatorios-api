import {it,expect} from 'vitest';
import {aggregationAudit} from './aggregation-audit';
const context={metric:'releases',start:'2026-04',end:'2026-06',group:'Padrão',money:false,filterApplied:false,unit:'unidades'};
it('simula retirar um bloqueador sem alterar zero observado nem estimar volume perdido',()=>{
 const values=[{city:'A',uf:'SP',value:0,reasons:[]},{city:'B',uf:'SP',value:10,reasons:[]},{city:'C',uf:'SP',value:null,reasons:['Competência 2026-06 ausente.']}];
 const before=JSON.stringify(values),audit=aggregationAudit(context,values)!;
 expect(audit.simulation).toMatchObject({applied:false,knownSubtotal:10,remainingCities:2,unknownExcludedValue:null,excludedSharePercent:null,removeOne:[{candidateTotal:10}]});expect(JSON.stringify(values)).toBe(before);
});
it('retirar só uma cidade não libera resultado quando outra continua bloqueada; excluir todas não produz zero',()=>{
 const values=[{city:'A',uf:'SP',value:null,reasons:['ausente']},{city:'B',uf:'SP',value:null,reasons:['inválido']}];
 const audit=aggregationAudit(context,values)!;expect(audit.simulation.knownSubtotal).toBeNull();expect(audit.simulation.removeOne.every(x=>x.candidateTotal===null&&x.stillBlockedCities===1)).toBe(true);
});
