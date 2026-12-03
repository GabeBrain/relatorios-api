/** Authenticated supplier-coverage diagnosis. Never writes raw listings, IDs or credentials. */
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const token=process.env.GEOBRAIN_TOKEN;
if(!token){console.error('Pendente: defina GEOBRAIN_TOKEN somente no ambiente desta execução. Nenhuma consulta foi realizada.');process.exitCode=2;}
else{
 const endpoint='https://app.geobrain.com.br/public-api/rent-resale-property',cities=process.argv.includes('--curitiba-only')?['Curitiba']:['Almirante Tamandaré','Araucária','Campina Grande do Sul','Campo Magro','Piraquara','Campo Largo'],out=[];
 const get=async(query,method='POST')=>{const url=new URL(endpoint);Object.entries(query).forEach(([k,v])=>url.searchParams.set(k,String(v)));const r=await fetch(url,{method,headers:{Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(60000)});return {r,body:r.ok?await r.json():null};};
 // Only the named cities; vary one dimension relative to the exact 3T2026 apartment cohort.
 for(const cidade of cities){
  const base={cidade,uf:'PR',tipo:'Apartamento',tipo_negocio:'ALUGUEL',coletado_em_gt:'2026-06-30',coletado_em_lt:'2026-10-01',per_page:100};
  const {coletado_em_gt,coletado_em_lt,...withoutCollection}=base;
  for(const [variant,filters] of [['original',base],['expanded-collection',{...base,coletado_em_gt:'2025-09-30'}],['update-window',{...withoutCollection,atualizado_em_gt:coletado_em_gt,atualizado_em_lt:coletado_em_lt}],['other-type',{...base,tipo:'Casa'}],['city-without-uf',Object.fromEntries(Object.entries(base).filter(([k])=>k!=='uf'))]]){
   const audit={city:cidade,variant,at:new Date().toISOString(),method:'POST',filters,status:null,expectedPages:null,obtainedPages:0,total:null,received:0,unique:0,duplicates:0,exclusions:{},invalidMetrics:{price:0,area:0,meter:0},dates:{collectedFirst:null,collectedLast:null,updatedFirst:null,updatedLast:null},complete:false,failure:null},ids=new Set(),collected=[],updated=[];
   const exclude=reason=>audit.exclusions[reason]=(audit.exclusions[reason]??0)+1;
   if(process.argv.includes('--original-only')&&variant!=='original')continue;
   try{
    for(let page=1;page<=500;page++){
     if(page>1)await new Promise(r=>setTimeout(r,500));
     const {r,body}=await get({...filters,page});audit.status=r.status;
     if(!r.ok)throw Error(`HTTP ${r.status}`);
     if(!Array.isArray(body?.data))throw Error('Resposta sem data[]');
     audit.expectedPages=body.meta?.last_page??audit.expectedPages;audit.total=body.meta?.total??audit.total;audit.obtainedPages++;audit.received+=body.data.length;
     if(body.meta?.current_page!=null&&body.meta.current_page!==page)throw Error('Página fora da sequência');
     for(const row of body.data){const id=String(row.id??'').trim();if(!id){exclude('missing-id');continue;}if(ids.has(id)){audit.duplicates++;continue;}ids.add(id);
      const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
      if(norm(row.cidade)!==norm(cidade)||norm(row.estado)!=='pr'||norm(row.tipo_negocio)!=='aluguel'||norm(row.tipo)!==norm(filters.tipo)){exclude('scope-or-type-mismatch');continue;}
      for(const [field,list] of [['coletado_em',collected],['atualizado_em',updated]]){const d=row[field];if(typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d)list.push(d);else exclude(`invalid-${field}`);}
      if(variant==='original'&&(!row.coletado_em||row.coletado_em<'2026-07-01'||row.coletado_em>'2026-09-30'))exclude('outside-collection-quarter');
      for(const [metric,field] of [['price','preco'],['area','area_util'],['meter','preco_metro']])if(!(Number(row[field])>0))audit.invalidMetrics[metric]++;
     }
     const next=body.links?.next,more=!!next||audit.expectedPages&&page<audit.expectedPages;
     if(next){const u=new URL(next,endpoint);if(u.origin!==new URL(endpoint).origin||u.pathname!==new URL(endpoint).pathname||Number(u.searchParams.get('page'))!==page+1)throw Error('Próxima página inválida');}
     if(!more){if(audit.total!==null&&audit.total!==audit.received)throw Error('Total informado difere do recebido');if(audit.expectedPages===null&&next===undefined&&body.data.length>=100)throw Error('Paginação não comprovada');audit.complete=true;break;}
     if(!body.data.length)throw Error('Página vazia antes do término');
    }
    if(!audit.complete)throw Error('Limite de 500 páginas');
   }catch(e){audit.failure=e.message;}
   audit.unique=ids.size;collected.sort();updated.sort();audit.dates={collectedFirst:collected[0]??null,collectedLast:collected.at(-1)??null,updatedFirst:updated[0]??null,updatedLast:updated.at(-1)??null};out.push(audit);console.log(JSON.stringify({city:cidade,variant,status:audit.status,received:audit.received,unique:audit.unique,complete:audit.complete}));
   if(audit.status===401||audit.status===403||audit.status===429)break;
   await new Promise(r=>setTimeout(r,500));
  }
  if([401,403,429].includes(out.at(-1)?.status))break;
 }
 const folder=resolve('.local-inputs/relatorios-lucas/modelo-03/review-2026-12-03');await mkdir(folder,{recursive:true});await writeFile(resolve(folder,`authenticated-rental-${new Date().toISOString().replace(/[:.]/g,'-')}.json`),JSON.stringify({diagnosticOnly:true,publishedCohortUnchanged:true,execution:new Date().toISOString(),supplierCoverage:'Indeterminada fora dos filtros de cada consulta',results:out},null,2));
}
