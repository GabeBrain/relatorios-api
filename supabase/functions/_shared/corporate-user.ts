// Explicit real-user authentication before persistent processing.
export function requireCorporateUser(handler: (req: Request) => Response | Promise<Response>) {
 return async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') return handler(req);
  const auth=req.headers.get('Authorization')??'';
  if (!auth.startsWith('Bearer ')) return Response.json({error:'Login obrigatorio.'},{status:401});
  const url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_ANON_KEY');
  if (!url||!key) return Response.json({error:'Auth indisponivel.'},{status:503});
  try {
   const response=await fetch(`${url}/auth/v1/user`,{headers:{Authorization:auth,apikey:key},signal:AbortSignal.timeout(10000)});
   if (!response.ok) return Response.json({error:'Sessao invalida.'},{status:401});
   const user=await response.json();
   if(!user.id||user.role!=='authenticated'||user.is_anonymous===true)return Response.json({error:'Nao autorizado.'},{status:403});
  } catch {return Response.json({error:'Auth indisponivel.'},{status:503});}
  return handler(req);
 };
}
