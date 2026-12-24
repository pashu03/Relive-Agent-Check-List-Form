const columnNames=["checklist_date", "name", "upline_users", "firm_name", "mobile_number", "whatsapp_number", "email_id", "state", "district", "taluka", "city", "pincode", "full_address", "shop_address", "shop_selfie", "latitude", "longitude", "aadhaar_number", "aadhaar_front", "aadhaar_back", "pan_number", "pan_front", "pan_back", "other_document_details", "other_document_1", "other_document_2", "bank_type", "bank_name", "account_number", "bank_branch_state", "bank_branch", "ifsc_code", "gps_accuracy_m", "gps_captured_at", "consent_confirmed", "saved_at", "submitted_agent_code", "agent_name"], encryptedFields=["mobile_number", "whatsapp_number", "email_id", "full_address", "shop_address", "latitude", "longitude", "aadhaar_number", "pan_number", "other_document_details", "account_number"], photoColumns={"shop": "shop_selfie", "aadhaarFront": "aadhaar_front", "aadhaarBack": "aadhaar_back", "panFront": "pan_front", "panBack": "pan_back", "other1": "other_document_1", "other2": "other_document_2"};
const crypto=require('node:crypto');
const base=(process.env.SUPABASE_URL || 'https://dctaofhzhnigxqzzxsta.supabase.co').trim().replace(/\/+$/,'');
const keys=['shop','aadhaarFront','aadhaarBack','panFront','panBack','other1','other2'];
const chunk=4194304;
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 const fail=(status=400)=>res.status(status).json({ok:false});
 if(req.method!=='POST')return fail(405);
 if(req.headers['sec-fetch-site']==='cross-site')return fail(403);
 if(base!=='https://dctaofhzhnigxqzzxsta.supabase.co')return fail(503);
 const secret=process.env.SUPABASE_SECRET_KEY;
 if(!secret?.startsWith('sb_secret_'))return fail(503);
 const {id,key,part}=req.query;
 if(typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id))return fail();
 const headers={apikey:secret};
 const receipt=(k,i,n)=>crypto.createHmac('sha256',secret).update(['relive-v1',id,k,i,n].join('/')).digest('hex');
 const call=(path,opts)=>fetch(base+path,{...opts,signal:AbortSignal.timeout(20000)});
 try{
 if(key!==undefined){
  const bytes=req.body;
  if(!keys.includes(key)||typeof part!=='string'||!(/^[0-5]$/).test(part)||!Buffer.isBuffer(bytes)||!bytes.length||bytes.length>chunk)return fail();
  const path='relive-encrypted/public/'+id+'/'+key+'/'+part+'.bin';
  const r=await call('/storage/v1/object/'+path,{method:'POST',headers:{...headers,'Content-Type':'application/octet-stream','x-upsert':'false'},body:bytes});
  if(!r.ok){
   if(![400,409].includes(r.status))return fail(502);
   const prior=await call('/storage/v1/object/authenticated/'+path,{headers});
   if(!prior.ok||!bytes.equals(Buffer.from(await prior.arrayBuffer())))return fail(409);
  }
  return res.json({receipt:receipt(key,part,bytes.length)});
 }
 const b=req.body;
 const valid=(s,max)=>typeof s==='string'&&s.length>=16&&s.length<=max&&s.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(s);
 if(!b||!valid(b.wrapped_key,1024)||!valid(b.record_iv,16)||!valid(b.record_cipher,262144)||!Array.isArray(b.attachments)||b.attachments.length>7)return fail();
 const attachments=[];
 for(const p of b.attachments){
  if(!p||!keys.includes(p.key)||attachments.some(a=>a.key===p.key)||!Number.isInteger(p.bytes)||p.bytes<29||p.bytes>20*1024*1024+28||!Array.isArray(p.receipts))return fail();
  const parts=Math.ceil(p.bytes/chunk);
  for(let i=0;i<parts;i++)if(p.receipts[i]!==receipt(p.key,i,Math.min(chunk,p.bytes-i*chunk)))return fail();
  attachments.push({key:p.key,bytes:p.bytes,parts});
 }
 if(keys.slice(0,5).some(k=>!attachments.some(a=>a.key===k)))return fail();
 const row={id,vault:'7753d641f0deeb027bf0253a4ebd8b31',owner_id:null,agent_code:null,wrapped_key:b.wrapped_key,record_iv:b.record_iv,record_cipher:b.record_cipher,attachments};
 if(!b.columns||typeof b.columns!=='object'||b.columns.consent_confirmed!==true)return fail();
 const files=Object.entries(photoColumns);
 for(const k of columnNames){
  const file=files.find(([,name])=>name===k);
  if(file){row[k]=attachments.some(p=>p.key===file[0])?'public/'+id+'/'+file[0]+'/':null;continue;}
  const v=b.columns[k];
  if(k==='consent_confirmed'){row[k]=true;continue;}
  if(v===null&&['other_document_details','submitted_agent_code','agent_name'].includes(k)){row[k]=null;continue;}
  if(typeof v!=='string'||!v.trim()||v.length>16384||v.includes('\0'))return fail();
  if(encryptedFields.includes(k)){
   const parts=v.split('.');
   if(parts.length!==2||!valid(parts[0],16)||!valid(parts[1],16384))return fail();
  }
  if(k==='checklist_date'&&!/^\d{4}-\d{2}-\d{2}$/.test(v))return fail();
  if(k==='saved_at'&&!Number.isFinite(Date.parse(v)))return fail();
  row[k]=v;
 }
 const r=await call('/rest/v1/relive_submissions',{method:'POST',headers:{...headers,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(row)});
 if(r.status===409){
  const old=await call('/rest/v1/relive_submissions?id=eq.'+id+'&owner_id=is.null&select=record_cipher,wrapped_key,record_iv',{headers});
  const prev=old.ok&&(await old.json())[0];
  if(!prev||prev.record_cipher!==row.record_cipher||prev.wrapped_key!==row.wrapped_key||prev.record_iv!==row.record_iv)return fail(409);
 }else if(!r.ok)return fail(502);
 return res.json({ok:true,id});
 }catch{return fail(502)}
};
