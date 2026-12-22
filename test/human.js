// Tries per level of a simple human player, a better guide for difficulty than test/bot.js. Usage: node test/human.js 32,34,40 [runs]
// A player who looks at one thing: sees a few of the possible matches, takes the one that helps the goals, cools only when it is late, rarely uses tools.
const lv = process.argv[2].split(',').map(Number), R = +process.argv[3] || 40, SEE = 4;   // SEE: matches noticed per move
import * as E from '../js/engine.js';
import { build, isBonus } from '../js/levels.js';
import { history, derive } from '../js/progress.js';
const need=S=>S.goals.reduce((a,g)=>a+E.left(S,g)*({collect:1,sector:1.6,virus:3,mail:4,boss:.5})[g.k],0);
for(const n of lv.filter(n=>!isBonus(n))){let win=0,tries=0,worst=0,heat=0;for(let r=0;r<R;r++){const p=derive(history(n,true,r*31+5));let ok=0,t=0;for(;t<8&&!ok;t++){let S=build(n,r*977+t,p.cards,[],{seed:r},t);heat+=S.heatStep;let k=0;
while(!E.won(S)&&!E.crashed(S)&&k++<400){if(S.heat>70&&E.canUse(S,E.TOOLS[2])&&Math.random()<.7){S=E.use(S,E.TOOLS[2]).S;continue}
const all=E.moves(S),see=[...Array(SEE)].map(()=>all[Math.floor(Math.random()*all.length)]);
const v=m=>{const q=E.move(S,...m).steps.find(q=>q.k==='clear');if(!q)return 0;return need(S)-need(q.S)+(S.heat>55?(S.heat-q.S.heat)*.25:0)};
S=E.move(S,...see.map(m=>({m,v:v(m)})).sort((a,b)=>b.v-a.v)[0].m).S}
ok=E.won(S)}tries+=t;win+=ok;worst=Math.max(worst,t)}console.log(n,Math.round(100*win/tries),'% per try, tries',(tries/R).toFixed(1),'worst',worst,'heat',(heat/tries).toFixed(1))}
