const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
let players=[],goal=5,target=null,history=[],lastTarget=null,gameActive=false,volume=.7,locked=false;
const saved=localStorage.getItem('dtc_players');
if(saved){try{players=JSON.parse(saved).map(p=>typeof p==='string'?{name:p,score:0}:{name:p.name,score:0})}catch{players=[]}}
function savePlayers(){localStorage.setItem('dtc_players',JSON.stringify(players.map(p=>p.name)))}
function renderPlayers(){
  const names=players.map(p=>p.name);
  $('#playerList').innerHTML=names.map((n,i)=>`<div class="player-chip">${esc(n)} <button data-remove="${i}" aria-label="${esc(n)} entfernen">×</button></div>`).join('');
  $('#startGame').disabled=players.length<2;
  $('#hitButtons').innerHTML=players.map((p,i)=>`<button class="hit-player" data-hit="${i}"><span>${esc(p.name)}</span><em>+ TREFFER</em></button>`).join('');
  $('#playerList').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{players.splice(+b.dataset.remove,1);savePlayers();renderPlayers()});
  $('#hitButtons').querySelectorAll('[data-hit]').forEach(b=>b.onclick=()=>award(+b.dataset.hit));
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
$('#addPlayer').onclick=addPlayer;
$('#playerName').addEventListener('keydown',e=>{if(e.key==='Enter')addPlayer()});
function addPlayer(){
  const n=$('#playerName').value.trim();if(!n)return;
  if(players.some(p=>p.name.toLowerCase()===n.toLowerCase())){say('Diesen Namen gibt es schon.');return}
  players.push({name:n,score:0});$('#playerName').value='';savePlayers();renderPlayers();
}
$$('.goal').forEach(b=>b.onclick=()=>{$$('.goal').forEach(x=>x.classList.remove('active'));b.classList.add('active');goal=+b.dataset.goal;$('#goalLabel').textContent=goal});
$('#startGame').onclick=()=>{
  if(players.length<2)return;
  players=players.map(p=>({name:p.name,score:0}));history=[];gameActive=true;locked=false;
  $('#nextTarget').classList.add('hidden');$('#setup').classList.add('hidden');$('#winner').classList.add('hidden');$('#game').classList.remove('hidden');
  renderPlayers();drawTarget(true);
};
function randomTarget(){
  const pick=Math.floor(Math.random()*41);
  if(pick<20)return{n:pick+1,type:'DOPPEL'};
  if(pick<40)return{n:pick-19,type:'TRIPLE'};
  return{n:null,type:'BULLSEYE'};
}
const order=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
function polar(cx,cy,r,a){const rad=(a-90)*Math.PI/180;return [cx+r*Math.cos(rad),cy+r*Math.sin(rad)]}
function wedge(cx,cy,r1,r2,a1,a2){const p1=polar(cx,cy,r2,a1),p2=polar(cx,cy,r2,a2),p3=polar(cx,cy,r1,a2),p4=polar(cx,cy,r1,a1);return `M${p1[0]} ${p1[1]} A${r2} ${r2} 0 0 1 ${p2[0]} ${p2[1]} L${p3[0]} ${p3[1]} A${r1} ${r1} 0 0 0 ${p4[0]} ${p4[1]}Z`}
function drawBoard(t){
  const cx=210,cy=210;
  let s=`<svg viewBox="0 0 420 420" role="img" aria-label="Dartboard, Ziel ${t.type==='BULLSEYE'?'Double Bull':t.type+' '+t.n}"><defs><filter id="glow"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><circle cx="210" cy="210" r="184" fill="#070809" stroke="#bfc1c3" stroke-width="3"/><circle cx="210" cy="210" r="178" fill="#151719" stroke="#555" stroke-width="2"/>`;
  order.forEach((num,i)=>{
    const a1=i*18-9,a2=a1+18,base=i%2?'#17191b':'#d7d0bc',triple=i%2?'#bd1820':'#218b58',double=i%2?'#bd1820':'#218b58';
    const is=t.n===num;
    [[18,96,base,'inner-single'],[99,111,triple,'triple'],[114,159,base,'outer-single'],[162,174,double,'double']].forEach(([r1,r2,col,ring])=>{
      const active=is&&((t.type==='TRIPLE'&&ring==='triple')||(t.type==='DOPPEL'&&ring==='double'));
      s+=`<path d="${wedge(cx,cy,r1,r2,a1,a2)}" fill="${active?'#00eaff':col}" stroke="${active?'#ffffff':'#090a0b'}" stroke-width="${active?'3.5':'1.2'}" class="${active?'target-segment':''}" ${active?'filter="url(#glow)"':''}/>`;
    });
    const mid=(a1+a2)/2,[x,y]=polar(cx,cy,194,mid);
    s+=`<text x="${x}" y="${y+5}" text-anchor="middle" fill="#f2eee3" font-family="Arial" font-weight="bold" font-size="17">${num}</text>`;
  });
  const bullActive=t.type==='BULLSEYE';
  s+=`<circle cx="210" cy="210" r="18" fill="#218b58" stroke="${bullActive?'#ffffff':'#eee'}" stroke-width="${bullActive?'3':'1.5'}" ${bullActive?'filter="url(#glow)"':''}/>`;
  if(bullActive)s+=`<circle cx="210" cy="210" r="11" fill="none" stroke="#00eaff" stroke-width="3" filter="url(#glow)"/>`;
  s+=`<circle cx="210" cy="210" r="7" fill="${bullActive?'#00eaff':'#bd1820'}" stroke="#ffffff" stroke-width="${bullActive?'2.5':'1'}" ${bullActive?'filter="url(#glow)"':''}/><circle cx="210" cy="210" r="3" fill="#fff"/></svg>`;
  $('#dartboard').innerHTML=s;
}
function updateTargetDisplay(t){
  const isBull=t.type==='BULLSEYE';
  $('#targetType').textContent=isBull?'DOUBLE BULL':t.type;
  $('#targetNumber').textContent=isBull?'50':t.n;
  $('#targetCaption').textContent=isBull?'BULLSEYE':`${t.type} ${t.n}`;
  drawBoard(t);
}
function drawTarget(animate=false){
  target=randomTarget();$('#nextTarget').classList.add('hidden');updateTargetDisplay(target);
  const label=target.type==='BULLSEYE'?'BULLSEYE':`${target.type} ${target.n}`;
  const lines=['DAS DARTBOARD BRENNT!','JETZT BRAUCHT ES NERVEN AUS STAHL!','WER ZEIGT UNS DEN PERFEKTEN WURF?','DIE ARENA IST BEREIT!'];
  $('#announcerText').textContent=`${label} – ${lines[Math.floor(Math.random()*lines.length)]}`;
  if(animate){$('#dartboard').classList.add('spinning');setTimeout(()=>$('#dartboard').classList.remove('spinning'),700)}
  playFieldVoice(target);
}
function renderRanking(){
  const sorted=[...players].sort((a,b)=>b.score-a.score);
  $('#ranking').innerHTML=sorted.map((p,i)=>`<div class="rank-row ${i===0?'leader':''}"><div class="rank-num">${String(i+1).padStart(2,'0')}</div><div><div class="rank-name">${esc(p.name)}</div><div class="rank-progress"><i style="width:${Math.min(100,p.score/goal*100)}%"></i></div></div><div class="rank-score">${p.score}<small>/${goal}</small></div></div>`).join('');
}
function snapshot(){return{players:players.map(p=>({...p})),target:{...target}}}
async function award(i){
  if(!gameActive||locked)return;
  const previousLeader=[...players].sort((a,b)=>b.score-a.score)[0];history.push(snapshot());players[i].score++;renderRanking();
  $('#hitPlayerName').textContent=players[i].name;$('#hitOverlay').classList.remove('hidden');locked=true;$('#undo').disabled=false;$('#nextTarget').classList.add('hidden');
  $('#announcerText').textContent=`${players[i].name.toUpperCase()} – WAS FÜR EIN WURF!`;
  const currentLeader=[...players].sort((a,b)=>b.score-a.score)[0];
  const changedLead=currentLeader.name===players[i].name&&previousLeader.name!==currentLeader.name;
  const isWinner=players[i].score>=goal;
  try{
    const announcement=isWinner?playVoice('sieg'):(changedLead?playVoice('lead').then(()=>say(players[i].name)):playVoice('treffer'));
    await Promise.race([announcement,new Promise(resolve=>setTimeout(resolve,10000))]);
    await new Promise(resolve=>setTimeout(resolve,2200));
  }catch(e){console.warn('Sprachansage konnte nicht vollständig abgespielt werden',e)}
  if(!gameActive)return;
  $('#hitOverlay').classList.add('hidden');
  if(isWinner){showWinner(i);return}
  locked=false;$('#nextTarget').classList.remove('hidden');
  $('#announcerText').textContent=changedLead?'NEUER SPITZENREITER! – BEREIT FÜR DAS NÄCHSTE FELD?':'TREFFER BESTÄTIGT – BEREIT FÜR DAS NÄCHSTE FELD?';
}
$('#undo').onclick=()=>{
  if(!history.length||!gameActive)return;
  locked=false;$('#nextTarget').classList.add('hidden');$('#hitOverlay').classList.add('hidden');
  const prev=history.pop();players=prev.players;target=prev.target;updateTargetDisplay(target);renderPlayers();renderRanking();$('#undo').disabled=!history.length;
  $('#announcerText').textContent='Letzter Treffer wurde zurückgenommen.';say('Punkt zurückgenommen.');
};
function showWinner(i){
  gameActive=false;$('#game').classList.add('hidden');$('#winner').classList.remove('hidden');$('#winnerName').textContent=players[i].name.toUpperCase();
  const sorted=[...players].sort((a,b)=>b.score-a.score);
  $('#finalRanking').innerHTML=sorted.map((p,i)=>`<div class="final-row"><span>${i+1}. ${esc(p.name)}</span><span>${p.score} TREFFER</span></div>`).join('');
}
$('#newGame').onclick=()=>{players=players.map(p=>({name:p.name,score:0}));history=[];locked=false;$('#nextTarget').classList.add('hidden');$('#winner').classList.add('hidden');$('#setup').classList.remove('hidden');renderPlayers()};
$('#quit').onclick=()=>{if(confirm('Partie wirklich beenden?')){gameActive=false;locked=false;$('#hitOverlay').classList.add('hidden');$('#game').classList.add('hidden');$('#setup').classList.remove('hidden');players=players.map(p=>({name:p.name,score:0}));history=[];renderPlayers()}};
$('#nextTarget').onclick=()=>{if(!gameActive||locked)return;locked=true;drawTarget(true);renderRanking();locked=false};
$('#volume').value='0.7';$('#volume').oninput=e=>{volume=+e.target.value};
let callerOn=localStorage.getItem('dtc_caller')!=='off';
let activeVoiceAudio=null;
function playAudioFile(path){
  if(!callerOn||volume===0)return Promise.resolve();
  if(activeVoiceAudio){try{activeVoiceAudio.pause();activeVoiceAudio.currentTime=0}catch{}}
  const audio=new Audio(path);audio.volume=volume;activeVoiceAudio=audio;
  return new Promise(resolve=>{
    let settled=false;
    const finish=()=>{if(settled)return;settled=true;clearTimeout(failsafe);if(activeVoiceAudio===audio)activeVoiceAudio=null;resolve()};
    const failsafe=setTimeout(finish,10000);
    audio.addEventListener('ended',finish,{once:true});audio.addEventListener('error',finish,{once:true});
    audio.play().catch(finish);
  });
}
function playVoice(kind){const count=8,index=Math.floor(Math.random()*count)+1;return playAudioFile(`./audio/${kind}/${kind}_${String(index).padStart(2,'0')}.m4a`)}
function playFieldVoice(t){
  if(t.type==='BULLSEYE')return playAudioFile('./audio/bullseye/bullseye.m4a');
  const folder=t.type==='DOPPEL'?'doppel':'triple';
  return playAudioFile(`./audio/${folder}/${folder}_${String(t.n).padStart(2,'0')}.m4a`);
}
function say(text){
  if(!callerOn||!('speechSynthesis'in window)||volume===0)return Promise.resolve();
  window.speechSynthesis.cancel();
  return new Promise(resolve=>{
    const u=new SpeechSynthesisUtterance(text);u.lang='de-DE';u.rate=.96;u.pitch=.96;u.volume=volume;
    const voices=window.speechSynthesis.getVoices();
    u.voice=voices.find(v=>v.lang.toLowerCase().startsWith('de-DE')&&/premium|enhanced|natural/i.test(v.name))||voices.find(v=>v.lang.toLowerCase().startsWith('de-DE'))||voices.find(v=>v.lang.toLowerCase().startsWith('de'))||null;
    u.onend=resolve;u.onerror=resolve;window.speechSynthesis.speak(u);
  });
}
renderPlayers();renderRanking();
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
