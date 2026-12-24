/* 遊樂場小遊戲共用轉接：把遊戲內部使用的 Arcade 介面接到遊樂場 ArcadeSDK v1.3（../../../sdk-v1.3.js）。
 * 遊戲頁面先設定 window.ARCADE_GAME = {id, maxLevel, restore(cleared)}，再載入本檔。
 * 從遊樂場大廳進入時，代幣、進度和排行榜交給平台；直接開啟頁面時，遊戲改用內建的 Mock SDK。
 * 平台 SDK 的限制：
 *  - 代幣只有 hint()：每次遊玩只能扣一次 10 枚。
 *  - 進度只存「最高通關關卡」（getProgress / saveProgress）。其他存檔只留在這次遊玩的記憶體裡
 *    （sandbox iframe 不能用 localStorage）。重新進入時用 restore(cleared) 重建必要的狀態。
 *  - submitScore() 每次遊玩只能送一次：在玩家按「返回遊樂場」時送出最高通關關卡。
 */
(()=>{'use strict';
 const cfg=window.ARCADE_GAME||{},MAX_LEVEL=cfg.maxLevel||100;
 const restore=typeof cfg.restore=='function'?cfg.restore:c=>({cleared:c,seenHow:true});
 function store(prefix){
  const mem=new Map();
  return {
   get(k){try{const v=localStorage.getItem(prefix+k);if(v!=null)return JSON.parse(v)}catch(e){}return mem.has(k)?structuredClone(mem.get(k)):null},
   set(k,v){mem.set(k,structuredClone(v));try{localStorage.setItem(prefix+k,JSON.stringify(v))}catch(e){}}
  };
 }
 async function connect(fallback){
  const sdk=window.ArcadeSDK;
  if(!sdk)return fallback;
  try{await sdk.ready}catch(e){return fallback}
  const saves=store((cfg.id||'arcade-game')+':');
  let balance=0,hintUsed=false,saved=0,scored=false,leaving=false;
  try{saved=Math.min(MAX_LEVEL,Math.max(0,(await sdk.getProgress())|0))}catch(e){}
  let best=saved;
  return {
   platform:true,
   init:()=>Promise.resolve(),
   getPlayer:()=>Promise.resolve({id:'player',name:'玩家'}),
   async getBalance(){try{balance=await sdk.balance()}catch(e){}return balance},
   canSpend:n=>n===10&&!hintUsed,
   async spendTokens(n){
    if(n!==10||hintUsed)return {ok:false,balance};
    try{balance=await sdk.hint();hintUsed=true;return {ok:true,balance}}
    catch(e){try{balance=await sdk.balance()}catch(e2){}return {ok:false,balance}}
   },
   rewardTokens:()=>Promise.resolve({ok:false,balance}),
   showAd:()=>fallback.showAd(),
   async saveProgress(id,data){
    saves.set(id,data);
    const c=Math.min(MAX_LEVEL,Math.max(0,(data&&data.cleared)|0));
    best=Math.max(best,c);
    if(c>saved){try{saved=await sdk.saveProgress(c)}catch(e){}}
    return true;
   },
   loadProgress(id){
    const d=saves.get(id);
    if(d)return Promise.resolve(d);
    return Promise.resolve(saved?restore(saved):null);
   },
   submitScore:()=>Promise.resolve(true),
   getLeaderboard:()=>sdk.ranking().catch(()=>[]),
   async returnToLobby(){
    if(leaving)return;leaving=true;
    if(!scored&&best>0){scored=true;try{await sdk.submitScore(best)}catch(e){}}
    try{await sdk.exit()}catch(e){leaving=false}
   }
  };
 }
 window.ArcadeBridge=Object.freeze({connect});
})();
