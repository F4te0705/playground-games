export const BASE='https://f4te0705.github.io/playground-games/';
export function mergeCatalog(legacy,remote,{test=false}={}){
 const ids=new Set(legacy.map(g=>g.id)),result=[...legacy];
 if(!Array.isArray(remote)||remote.length>100)return result;
 for(const g of remote){if(!g||!/^([a-z0-9]+-)*[a-z0-9]+$/.test(g.id)||g.id.length>64||!/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(g.version)||ids.has(g.id)||(!test&&g.testOnly!==false)||!['sample','puzzle','reaction','management','action'].includes(g.category)||typeof g.name!=='string'||g.name.length>80||typeof g.description!=='string'||g.description.length>500||typeof g.badge!=='string'||g.badge.length>80||!Number.isSafeInteger(g.maxScore)||g.maxScore<0||!Number.isSafeInteger(g.maxDurationMs)||g.maxDurationMs<1)continue;
 ids.add(g.id);result.push({...g,entry:BASE+'games/'+g.id+'/'+g.version+'/index.html',external:true});}
 return result;
}
export function mount(frame,game,dispatch){
 const session=crypto.randomUUID();let channel,closed=false,connected=false,last=0,count=0;
 const u=new URL(game.entry);if(u.href!==BASE+'games/'+game.id+'/'+game.version+'/index.html')throw Error('invalid entry');
 u.searchParams.set('session',session);u.searchParams.set('parentOrigin',location.origin);
 const listener=e=>{if(closed||connected||e.source!==frame.contentWindow||e.origin!=='null'||e.data?.type!=='ARCADE_READY'||e.data?.session!==session)return;
 connected=true;channel=new MessageChannel();channel.port1.onmessage=async e=>{const d=e.data;
 if(closed||!Number.isSafeInteger(d?.id)||d.id<=last||++count>200||!['balance','hint','progress','getProgress','score','ranking','exit'].includes(d.op))return;
 last=d.id;try{const value=await dispatch(d.op,d.value);if(!closed)channel.port1.postMessage({id:d.id,ok:true,value});}catch{if(!closed)channel.port1.postMessage({id:d.id,ok:false,error:'操作未完成'});}};
 frame.contentWindow.postMessage({type:'ARCADE_CONNECT',session},'*',[channel.port2]);};
 window.addEventListener('message',listener);frame.setAttribute('sandbox','allow-scripts');frame.referrerPolicy='no-referrer';frame.src=u.href;
 return ()=>{closed=true;window.removeEventListener('message',listener);channel?.port1.close();frame.src='about:blank';};
}
