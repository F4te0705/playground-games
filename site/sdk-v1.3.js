/* Arcade external SDK v1. No account identifiers or authentication credentials. */
(()=>{'use strict';let port,seq=0;const pending=new Map(),q=new URLSearchParams(location.search);
 const parentOrigin=q.get('parentOrigin'),session=q.get('session');
 const trusted=['https://f4te0705.github.io','https://arcade-pages-staging-241.howard840705jp.chatgpt.site','https://arcade-workbench-howard.howard840705jp.chatgpt.site'];
 let readyResolve,readyReject;const ready=new Promise((a,b)=>{readyResolve=a;readyReject=b});
 if(parent===window||!trusted.includes(parentOrigin)||!session){readyReject(Error('請從測試大廳進入'));ready.catch(()=>{});}
 else{const start=e=>{if(e.source!==parent||e.origin!==parentOrigin||e.data?.type!=='ARCADE_CONNECT'||e.data?.session!==session||e.ports.length!==1)return;window.removeEventListener('message',start);port=e.ports[0];port.onmessage=e=>{const d=e.data,p=pending.get(d?.id);if(p){pending.delete(d.id);clearTimeout(p.timer);d.ok?p.resolve(d.value):p.reject(Error(d.error||'操作失敗'));}};readyResolve();};window.addEventListener('message',start);parent.postMessage({type:'ARCADE_READY',session},parentOrigin);setTimeout(()=>{if(!port)readyReject(Error('連線逾時'));},10000);}
 async function call(op,value){await ready;return new Promise((resolve,reject)=>{const id=++seq;const timer=setTimeout(()=>{pending.delete(id);reject(Error('操作逾時'));},op==='hint'?120000:15000);pending.set(id,{resolve,reject,timer});port.postMessage({id,op,value});});}
 window.ArcadeSDK=Object.freeze({ready,balance:()=>call('balance'),hint:()=>call('hint'),getProgress:()=>call('getProgress'),saveProgress:level=>call('progress',level),submitScore:score=>call('score',score),ranking:()=>call('ranking'),exit:()=>call('exit')});
})();
