/* 水果搬運工：把遊戲內部使用的 Arcade 介面轉接到遊樂場 ArcadeSDK v1（../../../sdk.js）。
 * 從遊樂場大廳進入時，代幣、進度和排行榜都交給平台；直接開啟頁面時，遊戲改用內建的 Mock SDK。
 * 平台 SDK v1 的限制：
 *  - 代幣只有 hint()：每次遊玩只能扣一次 10 枚。所以只有「直接補貨（10 代幣）」能用代幣換，其他道具用庫存或模擬廣告。
 *  - 沒有讀取進度的介面：sandbox iframe 也不能用 localStorage，完整存檔（最佳時間、道具庫存）只留在這次遊玩的記憶體裡。
 *  - submitScore() 每次遊玩只能送一次：在玩家按「返回遊樂場」時送出最高通關關卡（0–100）。
 */
(()=>{'use strict';
 const MAX_LEVEL=100;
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
  let balance=0,hintUsed=false,saved=0,best=0,scored=false,leaving=false;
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
   loadProgress:id=>Promise.resolve(saves.get(id)),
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
