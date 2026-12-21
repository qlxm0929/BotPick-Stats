'use strict'
const fs=require('node:fs')
const {lanes,secondary}=require('./secondary.cjs')
const {R,listing,parsePage,parseCross,merge,ensure}=require('./schema.cjs')
const pause=ms=>new Promise(r=>setTimeout(r,ms))
const fixture=process.argv[2]==='--fixtures'
async function request(t,k,kind){
 const cross=t==='cross'||kind==='secondary'
 if(fixture){
  if(cross)return ''
  return fs.readFileSync('../v4/'+(k?k+t+kind:t)+'.html','utf8').replaceAll('\\','')
 }
 const url=cross?'https://lolalytics.com/lol/'+k+'/build/?lane='+(lanes[t]||'bottom')+'&region=kr&tier=master_plus':
 'https://op.gg/ko/lol/champions'+(k?'/'+k+'/'+kind+'/'+t+'?':'?position='+t+'&')+'region=kr&tier=master_plus&type=ranked'
 for(let i=0;i<3;i++){
  await pause(600+3000*i)
  let res=await fetch(url,{signal:AbortSignal.timeout(25000),headers:{'User-Agent':'BotPick/4.2 (KR ranked statistics)'}}).catch(()=>null)
  if(res?.status===429||res?.status===403)throw Error('Source unavailable '+res.status)
  if(res?.ok){let raw=await res.text();return cross?raw:raw.replaceAll('\\','')}
 }
 throw Error('Unavailable '+t+' '+k)
}
async function run(){
 const groups={},docs={},bottom={}
 for(const t of R)groups[t]=listing(await request(t),t)
 const patch=groups.adc.patch
 ensure(R.every(t=>groups[t].patch===patch))
 const jobs=R.flatMap(t=>Object.keys(groups[t].pool).map(k=>[t,k]))
 const initial=Object.fromEntries(R.map(t=>[t,Object.keys(groups[t].pool).length]))
 console.log('KR master_plus ranked',patch,jobs.length)
 async function worker(){
  while(jobs.length){
   let [t,k]=jobs.shift(),both=[],direct=null
   try{
    for(let kind of ['counters','synergies']){
     const html=await request(t,k,kind)
     const row=parsePage(html,t,k,kind,patch)
     if(kind==='counters')direct=html.match(/기준 개인\/2인 랭크 ([\d,]+)게임 승률 ([\d.]+)%[^"]{0,90}마스터\+[^"]{0,30}한국/)
     if(kind==='synergies'){
      // Pair the role win rate and denominator from one page, even during a source refresh.
      const m=html.match(/승률<\/em><b[^>]+>([\d.]+)%/)
      if(!m)throw Error('No local win rate')
      const w=Number(m[1]),n=row.total
      if(direct&&Number(direct[2])===w&&Number(direct[1].replaceAll(',',''))>0){
       row.total=Number(direct[1].replaceAll(',',''));row.origin='direct'
      }else if(Math.abs(100*Math.round(w*n/100)/n-w)>.0052){
       row.total=null;row.origin='unknown'
      }
      if(Math.abs(w-groups[t].pool[k][0])>.0052)console.log('Matched same-page rate',t,k)
      groups[t].pool[k][0]=w
     }
     both.push(row)
    }
   }catch(e){
    if(/429|403/.test(e.message))throw e
    console.log('Omitting unverified candidate',t,k,e.message)
    delete groups[t].pool[k]
    if(Object.keys(groups[t].pool).length<initial[t]*.9)throw Error('Insufficient verified candidates '+t)
    continue
   }
   docs[t+':'+k]=both
  }
 }
 await Promise.all([worker(),worker(),worker()])
 console.log('Verified candidates',Object.keys(docs).length)
 console.log('Base counts not verified',Object.values(docs).filter(x=>x[1].total===null).length)
 if(!fixture){
 let errors=0
 for(let u of Object.keys(docs).sort((a,b)=>Number(b.startsWith('adc:'))-Number(a.startsWith('adc:')))){
  const [t,k]=u.split(':'),a=docs[u][1]
  if(t!=='adc'&&a.total!==null)continue
  try{
   let html=await request(t,k,'secondary')
   if(t==='adc')bottom[k]=parseCross(html,k,patch)
   if(a.total===null)a.alt=secondary(html,t,k,patch,groups[t].roster[k][1])
   errors=0
  }catch(e){console.log('Secondary unavailable',u,e.message);if(/429|403/.test(e.message)||++errors>=3)break}
 }
 console.log('Secondary records',Object.values(docs).filter(x=>x[1].alt).length)
 }
 ensure(listing(await request('adc'),'adc').patch===patch)
 const pack={schema:42,region:'kr',tier:'master_plus',type:'ranked',patch,groups,docs,bottom,time:fixture?Date.parse('2026-12-21T08:52:00+09:00'):Date.now()}
 let data=merge(pack)
 console.log('vs',Object.keys(data.pairs).length,'synergy',Object.keys(data.sy).length,'bottom',Object.keys(bottom).length)
 fs.writeFileSync('stats.json',JSON.stringify(pack))
}
run().catch(e=>{console.error(e.stack);process.exit(1)})
