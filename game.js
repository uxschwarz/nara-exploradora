(() => {'use strict';
const $=id=>document.getElementById(id),canvas=$('scene'),ctx=canvas.getContext('2d');let W=480,H=850,state='menu',t=0,x=0,target=0,hp=5,power=3,score=0,best=0,shot=0,spawn=0,starClock=0,catcherAt=0,starSide=1,gate=0,inv=0,toastTime=0,scroll=0,entities=[],arrows=[],particles=[],keys={},muted=false,audio,last=0,doubleUntil=0;
try{best=+localStorage.getItem('arqueiro-best')||0}catch{}$('record').textContent='RECORDE '+best;
function resize(){W=canvas.clientWidth;H=canvas.clientHeight;const d=Math.min(devicePixelRatio||1,2);canvas.width=W*d;canvas.height=H*d;ctx.setTransform(d,0,0,d,0,0);ctx.imageSmoothingEnabled=false}window.addEventListener('resize',resize);resize();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));function project(x,z){let k=1-z*.76;return {x:W/2+x*W*.43*k,y:H*(.754-z*.502),k}}
function tone(f,d=.08,type='sine',v=.025){if(muted||!audio)return;const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(f,audio.currentTime);o.frequency.exponentialRampToValueAtTime(f*.55,audio.currentTime+d);g.gain.setValueAtTime(v,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+d)}
function notice(s){$('toast').textContent=s;toastTime=1.8}function burst(a,z,color,n=12){let p=project(a,z);for(let i=0;i<n;i++)particles.push({x:p.x,y:p.y,vx:(Math.random()-.5)*180,vy:-Math.random()*130,life:.6,color})}
function gain(n){const old=power;power=clamp(power+n,0,15);n=power-old;notice(!n?(power===15?"Máximo de 15 bolinhas":"Procure o verde"):(n>0?'+':'')+n+' bolinhas · '+power+' por disparo');burst(x,0,n>0?'#83ffbd':'#ff8e79',25);tone(n>0?880:180,.25,'triangle',.08)}
function rows(){return t<doubleUntil?2:1}
function reward(){doubleUntil=t+4;score+=35;const heal=hp<5&&Math.random()<.35;if(heal)hp++;notice('★ '+rows()+' fileiras'+(heal?' · +1 vida':''));burst(x,0,'#ffd66b',30);tone(880,.25,'triangle',.08)}
function hud(){$('score').textContent=String(Math.floor(score)).padStart(5,'0');$('life').textContent='♥ '.repeat(hp)+'♡ '.repeat(5-hp);$('power').textContent='● '+power+' × '+rows()+' ●';$('wave').textContent='PARQUE · TRILHA '+(1+Math.floor(t/20));$('balltype').textContent=!power?'SEM BOLINHAS · BUSQUE O VERDE':rows()===2?'★ 2 FILEIRAS · '+Math.ceil(doubleUntil-t)+' s':'1 FILEIRA'}
function begin(){state='play';t=0;x=target=0;hp=5;power=3;redPairs=0;refillUntil=0;saved=false;keys={};drag=false;doubleUntil=0;score=0;shot=0;spawn=.6;gate=starClock=3;catcherAt=0;inv=0;entities=[];arrows=[];particles=[];$('overlay').classList.add('hidden');$('results').hidden=true;$('pause').textContent='Ⅱ';notice('Mova-se e escolha seu caminho');hud();try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume()}catch{}}
let redPairs=0;let refillUntil=0;let saved=false,board=[];
const boardKey='nara.top10.v1',format=n=>n.toLocaleString('pt-BR');
function loadBoard(){
 try{const data=JSON.parse(localStorage.getItem(boardKey)||'[]');
 if(Array.isArray(data))board=data.filter(v=>v&&typeof v.name==='string'&&Number.isSafeInteger(v.points)&&v.points>=0).sort((a,b)=>b.points-a.points).slice(0,10)}catch{}
}
function renderBoard(current){
 const list=$('ranking');list.replaceChildren();
 if(!board.length)list.textContent='Seu apelido pode ser o primeiro!';
 board.forEach((v,i)=>{
 const li=document.createElement('li');
 for(const part of [['🥇','🥈','🥉'][i]||String(i+1),v.name,format(v.points)]){
 const span=document.createElement('span');span.textContent=part;li.append(span)}
 if(v===current)li.className='mine';list.append(li)
 })
}
function end(reason='Acabaram as vidas'){
 state='dead';hud();const points=Math.floor(score);loadBoard();
 best=Math.max(best,board[0]?.points||0);
 $('resultTitle').textContent=points>best?'★ Novo recorde!':'Fim do passeio';
 best=Math.max(best,points);try{localStorage.setItem('arqueiro-best',best)}catch{}
 $('resultScore').textContent=format(points)+' pontos';
 $('reason').textContent=reason+' · '+Math.floor(t)+' s';
 $('share').href='https://wa.me/?text='+encodeURIComponent('🐾 Fiz '+format(points)+' pontos em Nara Exploradora! Consegue superar? https://uxschwarz.github.io/nara-exploradora/');
 $('entry').hidden=false;$('nick').value='';$('feedback').textContent='';
 renderBoard();$('results').hidden=false;$('results').scrollTop=0;tone(130,.7,'sawtooth',.06)
}
$('entry').onsubmit=e=>{
 e.preventDefault();if(saved||state!=='dead')return;
 const name=$('nick').value.trim().slice(0,16);
 if(!name){$('feedback').textContent='Digite um apelido.';return}
 loadBoard();const row={name,points:Math.floor(score)};
 board=[...board,row].sort((a,b)=>b.points-a.points).slice(0,10);
 saved=true;$('entry').hidden=true;renderBoard(row);
 if(!board.includes(row)){$('feedback').textContent='Desta vez você ficou fora do Top 10.';return}
 try{localStorage.setItem(boardKey,JSON.stringify(board));$('feedback').textContent='Seu lugar no parque: '+(board.indexOf(row)+1)+'º'}
 catch{$('feedback').textContent='Armazenamento indisponível. Resultado só nesta sessão.'}
};
$('restart').onclick=begin;
function pause(){if(state==='play'){state='paused';notice('Pausado');$('pause').textContent='▶'}else if(state==='paused'){state='play';notice('De volta ao passeio');$('pause').textContent='Ⅱ'}}
$('start').onclick=begin;$('pause').onclick=pause;$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'♫̸':'♪';$('sound').setAttribute('aria-label',muted?'Ativar som':'Silenciar')};document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')pause()});
window.addEventListener('keydown',e=>{if(state==='dead')return;if(['ArrowLeft','ArrowRight',' ','a','d','A','D','Escape'].includes(e.key)){e.preventDefault();keys[e.key.toLowerCase()]=true;if(e.key==='Escape'||e.key===' ')pause()}});window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);window.addEventListener('blur',()=>{keys={};if(state==='play')pause()});let drag=false,origin=0,base=0;function move(e){target=clamp(base+(e.clientX-origin)/(W*.36),-.87,.87)}canvas.onpointerdown=e=>{drag=true;origin=e.clientX;base=x;canvas.setPointerCapture(e.pointerId);move(e)};canvas.onpointermove=e=>{if(drag)move(e)};canvas.onpointerup=canvas.onpointercancel=()=>drag=false;
function difficulty(){
 const boost=Math.log2(Math.max(1,power*rows()));
 return {speed:Math.min(.44,.19+t*.0021+boost*.016),interval:Math.max(.82,1.58/(1+boost*.09+t*.005)),count:Math.min(4,2+Math.floor(t/32+boost/5)),heavy:Math.min(.42,.23+boost*.038),elite:Math.min(.22,.09+boost*.027)}
}
function volley(){
 const count=power,n=rows();
 for(let j=0;j<n;j++)for(let i=0;i<count;i++){
 const offset=(i-(count-1)/2)*Math.min(.065,.78/count);
 arrows.push({x:clamp(x+offset,-.97,.97),z:.02,delay:j*.21/n,extra:j>0,damage:1,skin:0})
 }
 tone(620,.035,'triangle',.014)
}
function addEnemy(a,z,type){const health={ogre:10,knight:15,goblin:4,catcher:20}[type];const drift=(type==='ogre'||type==='knight')&&Math.random()<.55?(a>0?-1:a<0?1:Math.random()<.5?-1:1)*.38:0;entities.push({type,x:a,drift,z,hp:health,max:health,r:type==='goblin'?.11:.19,hit:0})}
function gateValue(e){
 if(e.value>0)return e.value;
 if(e.milder&&power<3)return 1;
 return -Math.min(-e.value,Math.max(1,power-(e.milder?1:0)));
}
function update(dt){t+=dt;score+=dt*3;inv-=dt;scroll+=dt*difficulty().speed*1.28;shot-=dt;spawn-=dt;starClock-=dt;gate-=dt*(power>10?.65:1);if(keys.arrowleft||keys.a)target-=dt*1.8;if(keys.arrowright||keys.d)target+=dt*1.8;target=clamp(target,-.87,.87);x+=(target-x)*Math.min(1,dt*14);
if(shot<=0){shot+=.23;if(power)volley()}
if(spawn<=0){
 const d=difficulty();spawn=d.interval;
 const lanes=[-.76,-.38,0,.38,.76];lanes.splice(Math.floor(Math.random()*5),1);
 let dog=false;
 for(let i=0;i<d.count;i++){
 const lane=lanes.splice(Math.floor(Math.random()*lanes.length),1)[0];
 const visitor=i===0&&power>=8&&t>=catcherAt&&Math.random()<.19;
 if(visitor)catcherAt=t+9;
 const type=visitor?'catcher':dog?'goblin':t>14&&Math.random()<d.elite?'knight':t>6&&Math.random()<d.heavy?'ogre':'goblin';
 if(type!=='goblin')dog=true;
 addEnemy(lane,1.05+i*.055,type);
 const foe=entities[entities.length-1];
 if(type==='ogre'||type==='knight'){
   foe.rush=t>12&&Math.random()<Math.min(.85,.4+power*.04+t*.002);
   if(foe.rush)foe.drift=0;
 }
 }
}
if(gate<=0){
 gate=6.5;const side=Math.random()<.5?-1:1;
 const risk=power>=11?.62:power>=8?.55:.45;
 const trap=redPairs<2&&power>=3&&(t>20||power>=7)&&Math.random()<risk;
 redPairs=trap?redPairs+1:0;
 const gap=trap?(Math.random()<.5?-.23:.23):power>=8?side*(power>=11?.48:.32):(Math.random()<.5?-.14:.14);
 for(const sign of [-1,1]){
 const edge=gap+sign*.08;
 entities.push({type:'gate',x:(sign+edge)/2,z:1.05,r:Math.abs(sign-edge)/2,value:sign===side?(trap?(power>=7?-2:-1):(power>=7?1:Math.random()<.5?1:2)):(power>=11?-5:power>=7?-4:power>=4?-3:power>=3?-2:-1),milder:trap&&sign===side});
 }
 starSide=power>=5?-side:side
}
if(starClock<=0){starClock+=6.5;entities.push({type:'leaves',x:starSide*.48,z:1.38,r:.23})}
for(let a of arrows){if(a.delay>0){if(!power||a.extra&&rows()===1){a.z=2;continue}a.delay-=dt;continue}a.z+=dt*1.85;for(let e of entities){if(e.dead||e.type==='gate'||e.type==='leaves'||e.z>1.12)continue;if(Math.abs(a.z-e.z)<.055&&Math.abs(a.x-e.x)<e.r+.012){e.hp-=a.damage;e.hit=.1;a.z=2;burst(e.x,e.z,'#ffd88c',2);if(e.hp<=0){e.dead=true;score+=e.type==='goblin'?10:60;burst(e.x,e.z,e.type==='goblin'?'#b7df8c':'#ffcf75',15);tone(200,.07,'triangle');}break}}}
const speed=difficulty().speed;for(let e of entities){if(e.rush&&e.z<=.48&&!e.locked){
 e.locked=true;e.drift=clamp(x-e.x,-.76,.76)*.78/.30;
 }
 if(e.drift&&e.z>.18&&e.z<.96)e.x+=e.drift*dt*speed/.78;e.z-=dt*speed;e.hit=Math.max(0,(e.hit||0)-dt);if(e.z<=.025&&!e.dead){if(e.type==='gate'){if(Math.abs(x-e.x)<=e.r+(!power&&gateValue(e)>0?.075:0)){if(!power&&gateValue(e)<0){end('Portão vermelho sem bolinhas');return}const refill=power===0;gain(gateValue(e));if(refill){refillUntil=t+.5;volley();shot=.23;notice("Recarga! +"+power+(power===1?" bolinha":" bolinhas"))}for(let f of entities)if(f.type==='gate'&&Math.abs(f.z-e.z)<.05)f.dead=true}}else if(e.type==='leaves'){if(Math.abs(x-e.x)<e.r+.085)reward()}else if(Math.abs(x-e.x)<e.r+.085&&inv<=0){hp--;const lost=t<refillUntil?0:Math.min(power>=11?4:power>=8?3:2,power);power-=lost;inv=1.1;burst(x,0,'#ff685d',25);notice('−1 vida'+(lost?' · −'+lost+(lost===1?' bolinha':' bolinhas'):''));tone(90,.2,'sawtooth',.05);if(hp<=0){end();return}}e.dead=true}}
entities=entities.filter(e=>!e.dead&&e.z>-.1);arrows=arrows.filter(a=>a.z<1.15);hud()}
function poly(points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
function ellipse(x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,7);ctx.fill()}function text(s,x,y,size,color='#fff4db'){ctx.font='bold '+size+'px system-ui';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(s,x,y)}
const sprites={
 catcher:[
 '.....KKKKKK.....','....KBBBBBBK....','....KBBwwBBKK...','....KKKKKKKKK...','....KssssssK....','....KsKssKsK....','....KssssssK....','.....KddddK.....','....KKssssKK....','...KBBOOOOBBK...','..KBBBOBBOBBBK..','..KssKOOOOKssK..','..KssKBBBOKssK..','...KKKKKKKKKK...','....KBBKKBBK....','....KBBKKBBK....','....KBBKKBBK....','...KKKKKKKKKK...'],

 dog:["......................","......................","...............KKK....","..............KcccK...",".K............KcwcKKK.",".K............KcccbbK.",".KK..........KKcddKK..","..K.KKKKKKKKKcKdddK...","..KKccccccccccKdddK...","...KcbbbbbbcccKddK....","...KccccccccccKddK....","...KccccccccccKKK.....","....KKKKKKKKKKK.......",".....KdK..KdK.KdK.....",".....KdK..KdK.KdK.....",".....KKK..KKK.KKK....."],
 lady:[".....hhhh.............","....hHHHHh............",".....hhhh.............","....hhhhh.............","...hsssssh.......pp...","...hsKssKh......pPPp..","...hswsswh......pLLp..","...hssnnsh......pPPp..","....ssKKs.......pLLp..",".....sss........pPPp..","....KvvvK.......pLLp..","...KvvvvvK......pPPp..","...KvVvvvKsssssspPPp..","...KvVvvvK......pppp..","...KvVvvvK............","...KvVvvvK............","..KvvVvvvvK...........","..KvvvvvvvK...........","..KKKKKKKKK...........","...KK...KK............"],
 brute:[
 '..KKK........KKK..','..KddKKKKKKKKddK..','.KKdccccccccccdKK.','.KKKKKKKKKKKKKKK..',
 '.KKKKKKKKKKKKKKK..','.KKKKKKKKKKKKKKK..','.KKKKKKKKKKKKKKK..','.KKKKKKKKKKKKKKK..',
 '..KKKKKKKKKKKKK...','..KKKKKKKKKKKKK...','.KwKKwKKwKKwKKwK..','.KrrrrrrrrrrrrrK..',
 'KKrrrOrrwrrOrrrKK.','KccKKKKrrrKKKKccK.','KccKKbbbObbbKKccK.','KKKKKKbbbbbKKKKKK.',
 '.KKKKKKbbbKKKKKK..','.KKKKKKKKKKKKKKK..','..KccKK...KKccK...','..KbbKK...KKbbK...','.KKKKKK...KKKKKK..'],
 rott:["...KKK......KKK...","..KdddKKKKKKdddK..","..KddKKKKKKKKddK..","..KKKKKKKKKKKKKK..","...KKbbKKKKbbKK...","...KKwKKKKKKwKK...","...KKbbbbbbbbKK...","...KbbbKKKKbbbK...","...KKbbKKKKbbKK...","....KKbbbbbbKK....","...KKrrrrrrrrKK...","..KKKKKKKKKKKKKK..","..KKKKbbbbbbKKKK..","..KKKKbbbbbbKKKK..","..KKKKKKKKKKKKKK..","...KKKKKKKKKKKK...","...KbbK....KbbK...","...KbbK....KbbK...","...KKKK....KKKK..."]};
function sprite(rows,palette,unit){for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++){const c=palette[rows[y][x]];if(c){ctx.fillStyle=c;ctx.fillRect(x*unit,y*unit,unit,unit)}}}
function actor(a,z,type,hit=false){const p=project(a,z),large=type==='ogre'||type==='knight',rows=type==='catcher'?sprites.catcher:type==='archer'?sprites.dog:type==='goblin'?sprites.lady:type==='knight'?sprites.brute:sprites.rott,unit=type==='archer'?3*p.k:(type==='catcher'?6.3:large?(type==='knight'?4.55:3.45):3.5)*Math.max(.58,p.k);ctx.save();ctx.translate(Math.round(p.x-rows[0].length*unit/2),Math.round(p.y-rows.length*unit));if(type==='catcher'&&a>0){ctx.translate(rows[0].length*unit,0);ctx.scale(-1,1)}const pal={B:'#26587b',O:'#ffad32',K:type==='knight'?'#542915':'#302a31',c:'#b56b35',b:'#df9b53',d:'#75412c',w:'#fff2db',h:'#9d9ca8',H:'#e3dfdd',s:'#eab496',n:'#c17968',v:'#704366',V:'#a86183',p:'#777b73',P:'#e4e2cb',L:'#adb2a1',r:type==='knight'?'#f5c754':'#d76452'};if(hit)for(const k of Object.keys(pal))if(k!=='K')pal[k]='#fff3bb';sprite(rows,pal,unit);
if(type==='catcher'){
 ctx.scale(unit,unit);ctx.lineWidth=.85;ctx.strokeStyle='#382a22';ctx.beginPath();ctx.moveTo(12,12);ctx.lineTo(17,5);ctx.stroke();
 ellipse(18,4,3.8,4.2,'#e1f6fc88');ctx.stroke();ctx.lineWidth=.35;ctx.strokeStyle='#36556b';
 for(let i=-2;i<=2;i+=2){ctx.beginPath();ctx.moveTo(15,4+i);ctx.lineTo(21,4+i);ctx.moveTo(18+i,1);ctx.lineTo(18+i,7);ctx.stroke()}
}else if(type==='goblin'){
 // Large readable pixel portrait: scowling brows, eyes and a downturned mouth.
 const u=unit;ctx.fillStyle='#e9b497';ctx.fillRect(2*u,3*u,10*u,7*u);ctx.fillStyle='#bfc1cb';ctx.fillRect(2*u,2*u,10*u,2*u);ctx.fillRect(u,3*u,2*u,5*u);ctx.fillRect(11*u,3*u,2*u,5*u);ctx.fillStyle='#f5d3b5';ctx.fillRect(4*u,4*u,6*u,4*u);
 ctx.fillStyle='#332c37';ctx.fillRect(3*u,4*u,2*u,u);ctx.fillRect(5*u,5*u,1.5*u,u);ctx.fillRect(9*u,4*u,2*u,u);ctx.fillRect(7.5*u,5*u,1.5*u,u);ctx.fillStyle='#fff9e9';ctx.fillRect(3*u,6*u,3*u,u);ctx.fillRect(8*u,6*u,3*u,u);ctx.fillStyle='#332c37';ctx.fillRect(5*u,6*u,u,u);ctx.fillRect(8*u,6*u,u,u);ctx.fillStyle='#bb695e';ctx.fillRect(6*u,6*u,2*u,2*u);ctx.fillStyle='#572c36';ctx.fillRect(5*u,8*u,4*u,u);ctx.fillRect(4*u,9*u,u,u);ctx.fillRect(9*u,9*u,u,u);
 }else if(large){const u=unit;ctx.fillStyle=type==='knight'?'#482311':'#181b22';ctx.fillRect(3*u,3*u,11*u,7*u);ctx.fillStyle='#b97942';ctx.fillRect(4*u,6*u,9*u,4*u);ctx.fillStyle='#fff3c3';ctx.fillRect(4*u,4*u,3*u,2*u);ctx.fillRect(10*u,4*u,3*u,2*u);ctx.fillStyle='#16171d';ctx.fillRect(6*u,5*u,u,u);ctx.fillRect(10*u,5*u,u,u);ctx.fillRect(3*u,3*u,2*u,u);ctx.fillRect(5*u,4*u,2*u,u);ctx.fillRect(12*u,3*u,2*u,u);ctx.fillRect(10*u,4*u,2*u,u);ctx.fillRect(7*u,6*u,3*u,2*u);ctx.fillRect(4*u,8*u,9*u,2*u);ctx.fillStyle='#fff9df';ctx.fillRect(5*u,8*u,u,2*u);ctx.fillRect(11*u,8*u,u,2*u);ctx.fillStyle='#d16f75';ctx.fillRect(8*u,9*u,2*u,u);
 }ctx.restore()}
function tree(a,z){const p=project(a,z),u=4*p.k;ctx.save();ctx.translate(p.x-9*u,p.y-15*u);sprite(['.......gggg.......','.....ggGGGGgg.....','...ggGGllGGGGgg...','..gGGllllGGGGGGg..','.gGGGllGGGGGGGGGg.','gGGGGGGGGGGGllGGGg','gGGGGGGGGGGGlllGGg','.gGGGGGGGGGGGllGg.','..ggGGGGGGGGGGgg..','....gggGGGGggg....','.......bbbb.......','.......bBbb.......','.......bBbb.......','.......bBbb.......','......bbBbbb......'],{g:'#235c37',G:'#388b46',l:'#6bba53',b:'#65402d',B:'#a7743e'},u);ctx.restore()}
function draw(){ctx.fillStyle='#80c8ae';ctx.fillRect(0,0,W,H);ctx.fillStyle='#bce3b1';ctx.fillRect(0,H*.12,W,H*.12);ctx.fillStyle='#5f9d49';ctx.fillRect(0,project(0,1.1).y,W,H);const corners=[project(-1.13,-.35),project(1.13,-.35),project(1.13,1.1),project(-1.13,1.1)];poly(corners.map(p=>[p.x,p.y]),'#bd915b');
for(let j=0;j<75;j++){const z=(j/75+scroll)%1.2-.1,a=Math.sin(j*73)*1.08,p=project(a,z);ctx.fillStyle=j%3?'#a47c4e':'#d5b078';ctx.fillRect(Math.round(p.x),Math.round(p.y),Math.max(2,6*p.k),Math.max(2,3*p.k))}
for(let j=12;j>=0;j--){let z=(j/12+scroll%(.0833));for(const side of [-1,1]){let p=project(side*(1.18+(j%3)*.22),z);ctx.fillStyle=j%2?'#a9ce68':'#2e783d';ctx.fillRect(p.x,p.y,5*p.k,7*p.k);if(j%3===0){ctx.fillStyle='#fff2ae';ctx.fillRect(p.x+6*p.k,p.y,3*p.k,3*p.k)}if(j%2===0)tree(side*1.65,z)}}
for(let e of [...entities].sort((a,b)=>b.z-a.z)){if(e.z>1.1)continue;let p=project(e.x,e.z);if(e.type==='gate'){const value=gateValue(e);let ww=W*.43*e.r*2*p.k,hh=65*p.k;ctx.fillStyle=value>0?'#34e5af55':'#ff6d6255';ctx.fillRect(p.x-ww/2,p.y-hh,ww,hh);ctx.strokeStyle=value>0?'#8dffd0':'#ff9d88';ctx.lineWidth=3*p.k;ctx.strokeRect(p.x-ww/2,p.y-hh,ww,hh);text((!power&&value<0?'FIM':value>0?'+'+value:String(value)),p.x,p.y-hh*.34,Math.max(14,28*p.k));text(!power&&value<0?'PERIGO':'BOLINHAS',p.x,p.y-hh-8*p.k,Math.max(11,10*p.k))}else if(e.type==='leaves'){const scale=Math.max(.55,p.k);ellipse(p.x,p.y,22*scale,6*scale,'#6b512d55');ctx.save();ctx.translate(p.x,p.y-29*scale);ctx.scale(scale*(.45+.55*Math.abs(Math.cos(t*3))),scale);ctx.rotate(Math.sin(t*2)*.12);const points=[];for(let i=0;i<10;i++){const angle=-Math.PI/2+i*Math.PI/5,r=i%2?12:27;points.push([Math.cos(angle)*r,Math.sin(angle)*r])}ctx.lineWidth=3;poly(points,'#ffe16a','#9b5c1c');ctx.fillStyle='#fff8cc';ctx.fillRect(-5,-13,5,8);ctx.restore();text('+1 FILEIRA · 4 s',p.x,p.y-64*scale,Math.max(11,13*scale),'#fff9d2');}else{actor(e.x,e.z,e.type,e.hit);if(e.rush&&e.z>.18){text('!',p.x+21,p.y-22,20,'#ffec65')}if(e.type!=='goblin'){ctx.fillStyle='#1e2935';ctx.fillRect(p.x-24*p.k,p.y-(e.type==='catcher'?124:e.type==='knight'?104:77)*Math.max(.58,p.k),48*p.k,5*p.k);ctx.fillStyle='#ecb66a';ctx.fillRect(p.x-24*p.k,p.y-(e.type==='catcher'?124:e.type==='knight'?104:77)*Math.max(.58,p.k),48*p.k*Math.max(0,e.hp/e.max),5*p.k)}}}
for(let a of arrows){if(a.delay>0)continue;const p=project(a.x,a.z),skin=a.skin||0,u=Math.max(1,2*p.k);ctx.save();ctx.translate(Math.round(p.x-3*u),Math.round(p.y-6*u));const color=['#cce83f','#ef7262','#73c7ef','#e5ba4e','#bd83ef','#7492e8'][skin%6];sprite(['..ccc..','.ccccc.','ccwwwcc','ccwcccc','cccwccc','.cccwc.','..ccc..'],{c:color,w:skin%6===5?'#ffd98c':'#fff4d5'},u);if(skin%6>1){ctx.fillStyle=skin%6===4?'#ef8697':'#403c66';ctx.fillRect(2*u,2*u,u,u);ctx.fillRect(4*u,4*u,u,u)}ctx.restore()}let pp=project(x,0);ellipse(pp.x,pp.y,24,9,'#77f5c866');if(inv<=0||Math.floor(inv*12)%2)actor(x,0,'archer');for(let p of particles){ctx.globalAlpha=Math.max(0,p.life/.6);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,4,4)}ctx.globalAlpha=1;const fog=ctx.createLinearGradient(0,0,0,H*.28);fog.addColorStop(0,'#163a2bc9');fog.addColorStop(1,'#163a2b00');ctx.fillStyle=fog;ctx.fillRect(0,0,W,H*.28)}
function frame(now){let dt=Math.min(.033,(now-last)/1000||.016);last=now;if(state==='play')update(dt);if(state!=='paused'){for(let p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dt*250;p.life-=dt}particles=particles.filter(p=>p.life>0);toastTime-=dt;if(toastTime<=0)$('toast').textContent=''}draw();requestAnimationFrame(frame)}hud();requestAnimationFrame(frame);
})();


