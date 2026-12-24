const root=(process.env.SUPABASE_URL || 'https://dctaofhzhnigxqzzxsta.supabase.co').trim().replace(/\/+$/,'');
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 const fail=(status,message)=>res.status(status).json({message});
 if(req.method!=='POST'||!/^application\/json\b/i.test(req.headers['content-type']||''))return fail(400,'Expected JSON POST.');
 const {code,activation}=req.body||{};
 if(typeof code!=='string'||typeof activation!=='string'||!/^[A-Z0-9]{1,40}$/.test(code)||!/^[A-F0-9]{32}$/.test(activation))return fail(400,'Check the codes.');
 if(root!=='https://dctaofhzhnigxqzzxsta.supabase.co')return fail(503);
 const secret=process.env.SUPABASE_SECRET_KEY;
 if(!secret?.startsWith('sb_secret_'))return fail(503,'Server key missing. Contact administrator.');
 async function post(path,data,key=secret){
   const r=await fetch(root+path,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(7500)});
   if(!r.ok)throw Error('Service error');
   return r.json();
 }
 try{
   const [account]=await post('/rest/v1/rpc/relive_claim',{p_code:code,p_token:activation});
   if(!account)return fail(401,'Incorrect, expired or already used activation. Request a new code.');
   const link=await post('/auth/v1/admin/generate_link',{type:'magiclink',email:account.login_email});
   if(link.id!==account.uid||!link.hashed_token)throw Error();
   const session=await post('/auth/v1/verify',{type:'magiclink',token_hash:link.hashed_token},(process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_WJhe236yDJkKQP-9RUWeTA_6FRU3Aiv'));
   if(session.user?.id!==account.uid||!session.access_token||!session.refresh_token)throw Error();
   const {access_token,refresh_token,expires_in,expires_at}=session;
   return res.status(200).json({access_token,refresh_token,expires_in,expires_at,user:{id:account.uid}});
 }catch{return fail(502,'Activation failed. Check server setup and issue a fresh code.');}
};
