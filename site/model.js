export function mockModel(initial={balance:30,progress:0,ranking:[]}){
 let s=structuredClone(initial),spent=false,finished=false;return {state:()=>structuredClone(s),dispatch(op,v){
 switch(op){case'balance':return s.balance;case'getProgress':return s.progress;case'hint':if(spent||s.balance<10)throw Error();spent=true;return s.balance-=10;
 case'progress':if(!Number.isSafeInteger(v)||v<1||v>100)throw Error();return s.progress=Math.max(s.progress,v);
 case'score':if(finished||!Number.isSafeInteger(v)||v<0||v>100)throw Error();finished=true;s.ranking=[...s.ranking,v].sort((a,b)=>b-a).slice(0,3);return s.ranking;
 case'ranking':return [...s.ranking];case'exit':return true;default:throw Error();}
 }};
}
