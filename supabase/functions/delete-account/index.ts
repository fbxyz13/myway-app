// Deploy with Supabase CLI. Service-role key stays exclusively in the Edge runtime.
// @ts-nocheck Deno runtime, intentionally outside the web TypeScript project.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const cors = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info'};
Deno.serve(async request => {
 if(request.method==='OPTIONS')return new Response('ok',{headers:cors});
 if(request.method!=='POST')return new Response('Metodo non consentito',{status:405,headers:cors});
 const admin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false}});
 const token=request.headers.get('Authorization')?.replace(/^Bearer /i,'');
 const {data:{user},error}=await admin.auth.getUser(token||'');
 if(error||!user)return new Response('Accesso richiesto',{status:401,headers:cors});
 try {
   // Paginate before deletion to avoid skipping keys as pages shrink.
   const prefixes: [string,string][]=[['avatars',user.id],['posts',user.id],['stories',user.id]];
   const members=await admin.from('conversation_members').select('conversation_id').eq('user_id',user.id);
   if(members.error)throw members.error;
   for(const member of members.data)prefixes.push(['chat-media',`${member.conversation_id}/${user.id}`]);
   for(const [bucket,prefix] of prefixes){
     const keys:string[]=[];
     for(let offset=0;;offset+=100){const {data,error}=await admin.storage.from(bucket).list(prefix,{limit:100,offset});if(error)throw error;keys.push(...data.filter(x=>x.id).map(x=>`${prefix}/${x.name}`));if(data.length<100)break;}
     for(let i=0;i<keys.length;i+=100){const {error}=await admin.storage.from(bucket).remove(keys.slice(i,i+100));if(error)throw error;}
   }
   const result=await admin.auth.admin.deleteUser(user.id);if(result.error)throw result.error;
   return Response.json({deleted:true},{headers:cors});
 }catch{return Response.json({error:'Eliminazione non completata. Riprova o contatta il supporto.'},{status:500,headers:cors})}
});
