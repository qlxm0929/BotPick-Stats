'use strict'
const lanes={adc:'bottom',mid:'middle',top:'top',jungle:'jungle',support:'support'}
function secondary(raw,r,k,patch,cid){
 const lane=lanes[r]
 if(!raw.includes(k+'_'+lane+'_ranked_list_master_plus_'+patch+'_kr__all'))throw Error('filter mismatch')
 const a=JSON.parse(raw.split('<script type="qwik/json">')[1].split('</script>')[0]).objs
 const ref=x=>a[parseInt(x,36)],root=a.find(x=>x?.enemy&&x?.enemy_h&&x?.header),h=ref(root.header)
 const games=ref(h.n),wr=ref(h.wr),mean=ref(root.avgWr),gameAvg=ref(h.avgWr)
 if(ref(h.cid)!==cid||ref(h.lane)!==lane||ref(h.queue)!==420||ref(h.patch)!==patch||ref(root.n)!==games)throw Error('header mismatch')
 if(!Number.isSafeInteger(games)||games<1||![wr,mean,gameAvg].every(x=>Number.isFinite(x)&&x>=0&&x<=100)||Math.abs(100*Math.round(games*wr/100)/games-wr)>.0051)throw Error('invalid count')
 return {source:'lolalytics',lane,cid,patch,games,wr,mean,gameAvg}
}
module.exports={lanes,secondary}
