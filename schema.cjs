const R=['top','jungle','mid','adc','support'],K=Object.keys,id=(r,k)=>r+':'+k,baseline='16.24',D={names:{}}
function ensure(ok){if(!ok)throw Error('통계 형식 또는 표본 검증 실패')}
function ver(s){ensure(/^\d{1,3}\.\d{1,3}$/.test(s));let a=s.split('.');return +a[0]*1000+Number(a[1])}
function listing(s,t){
 let m=s.match(/"params":\{"type":"ranked","region":"kr","tier":"master_plus","position":"(\w+)","version":"([\d.]+)"/)
 ensure(m&&m[1]===t);ver(m[2])
 let pool={},roster={}
 for(let [,k,n,h] of s.matchAll(/"key":"([a-z0-9]+)","id":(\d+),"name":"([^"]+)","image_url":/g)){
 if(/^[가-힣a-zA-Z0-9 .’'·-]+$/.test(h)&&+n>0)roster[k]=[h,+n]
 }
 for(let [,k,pos,w,f] of s.matchAll(/"key":"([a-z0-9]+)","name":"[^"]+","image_url":"[^"]+","positionName":"(\w+)","positionWinRate":([\d.]+),"positionPickRate":[\d.]+,"positionBanRate":[\d.]+,"positionRoleRate":([\d.]+)/g)){
 if(!s.includes('href="/ko/lol/champions/'+k+'/build/'+t+'?region=kr&amp;tier=master_plus&amp;type=ranked"'))continue
 ensure(pos.toLowerCase()===t&&+w>=0&&+w<=100&&+f>=0&&+f<=1&&roster[k]);pool[k]=[+w,+f]
 }
 ensure(K(pool).length>=10);return {patch:m[2],pool,roster}
}
function parsePage(s,t,k,kind,patch){
 ensure(s.includes('"champion","'+k+'","d"')&&s.includes('"category","'+kind+'","d"')&&s.includes('"position","'+t+'"')&&s.includes('"params":{"game_region":"kr","game_tier":"master_plus","game_patch_version":"'+patch+'","game_position":"'+t+'"')&&s.includes('"type":"ranked"'))
 let rows=[],total=null
 if(kind==='counters'){
 for(let [,g,w,j] of s.matchAll(/\{"play":(\d+),"win":(\d+),"win_rate":[\d.]+,"champion":\{[^{}]+?"key":"([a-z0-9]+)"/g)){
 ensure(+w<=+g&&+g>0);rows.push([t,j,+w,+g])
 }
 }else{
 for(let [,g,role,w,pr,j] of s.matchAll(/\{"play":(\d+),"synergy_position":"(\w+)","win_rate":([\d.]+),"pick_rate":([\d.]+),[^{}]*?"synergy_champion_key":"([a-z0-9]+)"/g)){
 let n=Math.round(g/pr),p=role.toLowerCase()
 ensure(+pr>0&&+pr<=1&&+w>=0&&+w<=1&&+g>0&&Math.abs(n-g/pr)<.001&&(!total||total===n)&&R.includes(p)&&p!==t)
 total=n;rows.push([p,j,Math.round(g*w),+g])
 }
 ensure(rows.length>=2&&total>0)
 }
 return {rows,total}
}
function parseCross(raw,k,patch){
 ensure(raw.includes(k+'_bottom_ranked_list_master_plus_'+patch+'_kr__all'))
 let a=JSON.parse(raw.split('<script type="qwik/json">')[1].split('<'+'/script>')[0]).objs
 let ref=x=>a[parseInt(x,36)],src=a.find(x=>x?.enemy&&x?.enemy_h&&x?.header)
 let rows=ref(ref(src.enemy).support).map(x=>ref(x).map(ref))
 ensure(rows.length>0&&rows.every(x=>x.length===6&&Number.isInteger(x[0])&&Number.isFinite(x[1])&&x[1]>=0&&x[1]<=100&&Number.isInteger(x[5])&&x[5]>0))
 return rows.map(x=>[x[0],x[1],x[5]])
}
function merge(pack){
 const {patch,groups,docs}=pack,roles={},pairs={},sy={},extra={}
 ensure(ver(patch)>=ver(baseline)&&Number.isFinite(pack.time))
 const valid=k=>/^[a-z0-9]{1,32}$/.test(k)&&!Object.hasOwn(Object.prototype,k)
 for(let r of R){
 let g=groups[r];ensure(g.patch===patch&&K(g.pool).length>=10)
 for(let [k,[h,n]] of Object.entries(g.roster)){
 ensure(valid(k)&&Number.isInteger(n)&&n>0&&/^[가-힣a-zA-Z0-9 .’'·-]+$/.test(h))
 if(!D.names[k])extra[k]=[h,n,[],k]
 }
 roles[r]={};let count=0,links=0
 for(let [k,[w,f]] of Object.entries(g.pool)){
 ensure(valid(k)&&g.roster[k]&&Number.isFinite(w)&&w>=0&&w<=100&&Number.isFinite(f)&&f>=0&&f<=1)
 let u=id(r,k),[c,a]=docs[u],n=a.total
 ensure(a.rows.length>=2&&((n===null&&a.origin==='unknown')||(Number.isInteger(n)&&n>0&&Math.abs(100*Math.round(w*n/100)/n-w)<.0052)))
 roles[r][k]=[+w.toFixed(2),n,f,a.origin==='direct'||n===null?null:'denominator']
 if(c.rows.length)count++
 for(let doc of [c,a])for(let [p,j,wins,games] of doc.rows){
 ensure(valid(j)&&R.includes(p)&&(doc===c?p===r:p!==r)&&j!==k&&Number.isInteger(games)&&games>0&&Number.isInteger(wins)&&wins>=0&&wins<=games)
 if(!D.names[j]&&!extra[j])continue
 let v=id(p,j),obj=doc===c?pairs:sy,key=[u,v].sort().join('|')
 if(doc===a)links++
 if(!obj[key]||obj[key][1]<games)obj[key]=[doc===c&&u>v?games-wins:wins,games,u]
 }
 }
 ensure(count>=K(g.pool).length*.5&&links>=K(g.pool).length*4)
 }
 let cross={},tiny={},ids=Object.fromEntries(Object.entries(groups.adc.roster).map(([k,v])=>[v[1],k]))
 for(let k in pack.bottom||{}){
 ensure(Object.hasOwn(roles.adc,k))
 cross[k]={};tiny[k]={}
 for(let [i,w,g] of pack.bottom[k]){
 let j=ids[i];if(!j||!Object.hasOwn(roles.support,j))continue
 ensure(Number.isInteger(g)&&g>0&&Number.isFinite(w)&&w>=0&&w<=100)
 if(g<10)tiny[k][j]=g;else cross[k][j]=[Math.round(w*g/100),g]
 }}
 return {roles,pairs,sy,extra,cross,tiny}
}

module.exports={R,listing,parsePage,parseCross,merge,ensure}
