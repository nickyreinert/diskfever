// Is the board calm enough? Plays the wildest scenes in a browser. Usage: node tools/calm.cjs [tempo 50 to 200] [port]. Needs playwright.
// The limit: no more than a tenth of the board may flash over 3 times in a second. A guide after WCAG 2.3.1, no medical proof.
// share of the board that flashes more than 3 times in one second (WCAG idea: light change of 10 % up and down again, darker side below 0.8)
const {chromium}=require('playwright');const {spawn}=require('child_process');const [,,tempo='100',port='8871']=process.argv,dir=__dirname+'/..';
(async()=>{const n=spawn('python3',['-m','http.server',port,'-d',dir],{stdio:'ignore'});await new Promise(r=>setTimeout(r,700));const b=await chromium.launch();
for(const scene of ['move','blasts','ai','boss','idle']){const p=await(await b.newContext({viewport:{width:412,height:785}})).newPage();p.on('pageerror',e=>console.log('ERR',scene,e.message));
await p.goto(`http://localhost:${port}/`);
const r=await p.evaluate(async([scene,tempo])=>{
 const E=await import('./js/engine.js'),{createView}=await import('./js/view.js'),AI=await import('./js/ai.js'),{history,derive}=await import('./js/progress.js'),L=await import('./js/levels.js');
 let seed=5;Math.random=()=>{seed=seed*16807%2147483647;return seed/2147483647};
 const lv={move:12,blasts:28,ai:96,boss:100,idle:100}[scene];
 const c=document.createElement('canvas');c.style.cssText='position:fixed;inset:0 auto auto 0;width:400px;height:400px;z-index:99999;background:#000';document.body.append(c);
 const v=createView(c,{play(){}},{tempo:+tempo},()=>false),wait=ms=>new Promise(r=>setTimeout(r,ms));
 let st=L.build(lv,7,[],[]);v.show(st);await wait(500);
 const Z=16,t=document.createElement('canvas');t.width=t.height=Z;const tg=t.getContext('2d',{willReadFrequently:true});tg.imageSmoothingQuality='high';
 const lin=[...Array(256)].map((_,i)=>{i/=255;return i<=.04045?i/12.92:((i+.055)/1.055)**2.4});
 const ref=new Float32Array(Z*Z),dir=new Int8Array(Z*Z),turns=Array.from({length:Z*Z},()=>[]);let first=1,motion=0,frames=0,run=true,prev=new Float32Array(Z*Z),means=[];const t0=performance.now();
 const look=()=>{if(!run)return;const now=performance.now()-t0;tg.drawImage(c,0,0,Z,Z);const d=tg.getImageData(0,0,Z,Z).data;let sum=0,diff=0;
  for(let i=0;i<Z*Z;i++){const l=.2126*lin[d[i*4]]+.7152*lin[d[i*4+1]]+.0722*lin[d[i*4+2]];sum+=l;if(first){ref[i]=l}else{diff+=Math.abs(l-prev[i]);
   const dl=l-ref[i];if(dir[i]>=0&&dl>0&&dir[i]===1||dir[i]===-1&&dl<0)ref[i]=l;else if(Math.abs(dl)>=.1&&Math.min(l,ref[i])<.8){dir[i]=dl>0?1:-1;ref[i]=l;turns[i].push(now)}}prev[i]=l}
  if(!first)motion+=diff/(Z*Z);first=0;frames++;means.push(sum/(Z*Z));requestAnimationFrame(look)};requestAnimationFrame(look);
 let bangs=0;
 if(scene==='move')for(let k=0;k<4;k++){const m=E.moves(st)[0],q=E.move(st,...m);await v.play(q.steps,()=>{});st=q.S||q.steps.at(-1).S;await wait(200)}
 if(scene==='blasts')for(let k=0;k<3;k++){st=E.clone(st);st.grid.forEach((x,i)=>{if(typeof x.t==='number'&&!x.lock&&i%4===k)x.s=['bomb','row','col'][(i>>2)%3]});v.show(st);const m=E.moves(st)[0],q=E.move(st,...m);bangs+=q.steps.reduce((n,s)=>n+(s.blasts?.length||0),0);await v.play(q.steps,()=>{});st=q.S||q.steps.at(-1).S;await wait(200)}
 if(scene==='ai'){const q=AI.program(st,'chain');bangs=q.steps.length;await v.play(q.steps,()=>{})}
 if(scene==='boss')await v.play([{k:'phase',n:1,S:st}],()=>{});
 if(scene==='idle'){v.ui.sel=20;v.ui.hint=[30,31];await wait(3000)}
 if(scene!=='idle')await wait(900);
 run=false;const T=performance.now()-t0;let worst=0,avg=0,full=0;
 for(let w=0;w<T;w+=100){let n=0;for(const q of turns){let k=0;for(const x of q)if(x>=w&&x<w+1000)k++;if(k>6)n++}worst=Math.max(worst,n/(Z*Z))}
 let d=0,r=means[0];const mt=[];means.forEach(m=>{if(d*(m-r)>0)r=m;else if(Math.abs(m-r)>=.1){d=m>r?1:-1;r=m;mt.push(1)}});
 return {bangs,seconds:+(T/1000).toFixed(1),fps:Math.round(frames/T*1000),over3FlashesASecond:(worst*100).toFixed(1)+' % of the board',wholeBoardChanges:mt.length,restless:+(motion/T*1e6).toFixed(0)}
},[scene,tempo]);console.log(scene,JSON.stringify(r));if(parseFloat(r.over3FlashesASecond)>10)process.exitCode=1}
await b.close();n.kill()})()
