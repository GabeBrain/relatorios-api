import {it,expect} from 'vitest';
import {auditCoverage,warningKind} from './coverage-audit';
const table=(format:'money'|'percent'|'count')=>[{columns:['Valor'],rows:[{label:'A',values:[null]}],formats:[format],unit:''}];
it('não transforma divergência ou regra de elegibilidade em perda de cobertura',()=>{
 expect(auditCoverage([],['estoque detalhado 80 versus municipal 79; divergência preservada.']).coverage).toBe('complete');
 expect(warningKind('Centro: mínimo de 5 empreendimentos ativos nas fotografias utilizadas não atendido.')).toBe('methodology');
 expect(warningKind('zero confirmado no histórico detalhado completo; agregado municipal sem linha.')).toBe('methodology');
});
it('identifica preços ausentes, exclusões e acesso parcial',()=>{
 expect(auditCoverage(table('money'),[]).coverage).toBe('partial');
 expect(auditCoverage([],['1 empreendimento(s) excluído(s) da base detalhada: fotografia incompleta.']).coverage).toBe('partial');
 expect(auditCoverage([],['Recorte com acesso parcial: município sem autorização.']).coverage).toBe('partial');
});
it('percentual indefinido por base zero não prova lacuna; aviso de competência ausente prova',()=>{
 expect(auditCoverage(table('percent'),[])).toMatchObject({coverage:'complete',undefinedComparisons:1});
 expect(auditCoverage(table('percent'),['competências ausentes em releases (2024-09)']).coverage).toBe('partial');
});

it('preço não aplicável por estoque zero só é dispensado com contexto explícito; outras perdas permanecem',()=>{
 const cells=[{tableIndex:0,rowIndex:0,columnIndex:0,reasonCode:'zero-stock-no-price'}];
 expect(auditCoverage(table('money'),[],false,cells)).toMatchObject({coverage:'complete',missingValues:0,notApplicableValues:1});
 expect(auditCoverage(table('money'),[]).coverage).toBe('partial');
 expect(auditCoverage(table('money'),['fotografia incompleta; base parcial'],false,cells).coverage).toBe('partial');
});
