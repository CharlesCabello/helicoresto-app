export const config={rateLimit:{windowLimit:5,windowSize:60,aggregateBy:['ip']}}
export default async function handler(req){
 const fail=status=>Response.json({ok:false},{status})
 if(req.method!=='POST')return fail(405)
 if(req.headers.get('sec-fetch-site')==='cross-site'||!req.headers.get('content-type')?.startsWith('application/json'))return fail(403)
 if(Number(req.headers.get('content-length'))>6000)return fail(413)
 const v=await req.json().catch(()=>null)
 const prices=new Map([['Essentielle','39,90'],['Premium','59,90']])
 if(!v||v.trap||!prices.has(v.formule)||!['venue','town','person','tel','email','landing','intent','uid'].every(k=>typeof v[k]==='string'&&v[k].trim()&&v[k].length<=150&&!/[\r\n]/.test(v[k])))return fail(400)
 if(!/^[a-f0-9-]{36}$/i.test(v.uid)||!/^\S+@[^\s@]+\.\S+$/.test(v.email)||/[,;<>\s]/.test(v.email)||!/^\+?[0-9 ().-]{8,24}$/.test(v.tel)||v.tel.replace(/\D/g,'').length<8)return fail(400)
 if(!['Sur place','À proximité','À étudier avec Fannie'].includes(v.landing)||!['Recevoir le contrat pour cette offre','Être rappelé avant de choisir'].includes(v.intent))return fail(400)
 const key=process.env.RESEND_API_KEY
 if(!key)return fail(503)
 const text=['Référencement HelicoResto 2027',v.formule+' • '+prices.get(v.formule)+' € HT/mois, paiement annuel',v.intent,'',v.venue+' — '+v.town,'Accès en hélicoptère : '+v.landing,'',v.person,v.tel,v.email].join('\n')
 try{
  const result=await fetch('https://api.resend.com/emails',{method:'POST',signal:AbortSignal.timeout(9000),headers:{Authorization:'Bearer '+key,'Content-Type':'application/json','Idempotency-Key':'hr-'+v.uid},body:JSON.stringify({
  from:'HelicoResto <referencement@helicoresto.com>',to:['fannie@helicoresto.com'],cc:['contact@helicoresto.com'],reply_to:v.email,subject:'Référencement 2027 • '+v.formule+' • '+v.venue,text})})
  if(!result.ok||!(await result.json()).id)return fail(502)
  return Response.json({ok:true})
 }catch{return fail(502)}
}
