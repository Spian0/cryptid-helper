// Vercel 예약 실행이 하루 한 번 호출한다. Supabase 무료 프로젝트가 활동 부족으로 멈추지 않게 한다.
import{SB_URL,SB_KEY}from'../config.js';
export default async function handler(req,res){
  try{
    const r=await fetch(`${SB_URL}/rest/v1/rpc/keepalive`,{method:'POST',headers:{apikey:SB_KEY,'content-type':'application/json'},body:'{}'});
    res.status(r.ok?200:502).json({ok:r.ok,at:r.ok?await r.json():null});
  }catch{res.status(502).json({ok:false})}
}
