// Corporate deployment: explicit operational enablement required before paid calls.
export function paidAIGate(handler: (req: Request) => Response | Promise<Response>) {
 return (req: Request): Response | Promise<Response> => {
  if (req.method !== 'OPTIONS' && Deno.env.get('RELATORIOS_PAID_AI_ENABLED') !== 'true') {
   const origin=req.headers.get('Origin')??'';
   const allowed=(Deno.env.get('ALLOWED_ORIGINS')??'').split(',').map(x=>x.trim());
   return Response.json({error:'Geracao por IA ainda nao habilitada neste ambiente.'},{status:503,headers:{'Cache-Control':'no-store',...(origin&&allowed.includes(origin)?{'Access-Control-Allow-Origin':origin,Vary:'Origin'}:{})}});
  }
  return handler(req);
 };
}
