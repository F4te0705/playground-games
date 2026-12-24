/* 水果搬運工：把遊戲內部使用的 Arcade 介面轉接到遊樂場 ArcadeSDK v1.3（../../../sdk-v1.3.js）。
 * 從遊樂場大廳進入時，代幣、進度和排行榜都交給平台；直接開啟頁面時，遊戲改用內建的 Mock SDK。
 * 平台 SDK 的限制：
 *  - 代幣只有 hint()：每次遊玩只能扣一次 10 枚。所以只有「直接補貨（10 代幣）」能用代幣換，其他道具用庫存或模擬廣告。
 *  - 進度只存「最高通關關卡」（getProgress / saveProgress）。最佳時間、道具庫存只留在這次遊玩的記憶體裡
 *    （sandbox iframe 不能用 localStorage）。
 *  - submitScore() 每次遊玩只能送一次：在玩家按「返回遊樂場」時送出最高通關關卡（0–100）。
 */
(()=>{'use strict';
 const MAX_LEVEL=100;
 // 道具在第幾關解鎖（和遊戲內 ITEMS 一致），用來避免從平台讀回進度後重複贈送
 const GIFT_AT={fill:2,vip:3,slot:4};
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
  const saves=store('fruit-porter:');
  let balance=0,hintUsed=false,saved=0,scored=false,leaving=false;
  try{saved=Math.min(MAX_LEVEL,Math.max(0,(await sdk.getProgress())|0))}catch(e){}
  let best=saved;
  return {
   platform:true,
   init:()=>Promise.resolve(),
   getPlayer:()=>Promise.resolve({id:'player',name:'玩家'}),
   async getBalance(){try{balance=await sdk.balance()}catch(e){}return balance},
   // 平台每次遊玩只能扣一次 10 枚代幣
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
   // 本次遊玩的完整存檔優先；沒有的話用平台的最高通關關卡重建
   loadProgress(id){
    const d=saves.get(id);
    if(d)return Promise.resolve(d);
    if(!saved)return Promise.resolve(null);
    const gift={};for(const k in GIFT_AT)if(saved+1>=GIFT_AT[k])gift[k]=1;
    return Promise.resolve({cleared:saved,seenHow:true,gift});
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
