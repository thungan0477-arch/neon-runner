const socket = io();
const $ = id => document.getElementById(id);
let myId=null, room=null, hostId=null, ready=false, racing=false, lane=1, distance=0, score=0, coins=0, jump=0, slide=0, lastSend=0, raceStart=0;
let players=[], obstacles=[], spawn=0, raf=0, lastFrame=0, touchStart=null;
const canvas=$("track"),ctx=canvas.getContext("2d");
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2600)}
function name(){return $("nickname").value.trim().slice(0,18)||"Runner"}
function show(id){$(id).classList.remove("hidden")}
function hide(id){$(id).classList.add("hidden")}
function enterRoom(data){room=data.code;hostId=data.hostId;$("code").textContent=room;$("shareUrl").textContent=location.origin+location.pathname+"?room="+room;hide("lobby");show("room");$("roomHint").textContent="Gửi mã "+room+" hoặc đường link này cho bạn bè.";history.replaceState({}, "", "?room="+room)}
$("create").onclick=()=>socket.emit("room:create",{name:name()});
$("join").onclick=()=>socket.emit("room:join",{name:name(),code:$("roomCode").value});
$("copy").onclick=async()=>{let url=location.origin+location.pathname+"?room="+room;try{await navigator.clipboard.writeText(url);toast("Đã sao chép link mời bạn bè!")}catch{toast("Mã phòng: "+room)}};
$("ready").onclick=()=>{ready=!ready;socket.emit("player:ready",ready);$("ready").textContent=ready?"✓ ĐÃ SẴN SÀNG":"✓ SẴN SÀNG"};
$("start").onclick=()=>socket.emit("race:start");
$("leave").onclick=()=>location.href=location.pathname;
socket.on("connect",()=>{myId=socket.id;const code=new URLSearchParams(location.search).get("room");if(code){$("roomCode").value=code;setTimeout(()=>$("join").click(),300)}});
socket.on("room:joined",enterRoom);
socket.on("room:error",toast);
socket.on("room:update",data=>{
 room=data.code;hostId=data.hostId;players=data.players;
 $("playerCount").textContent=players.length+" người";
 $("players").innerHTML=players.map(p=>`<div class="player"><span>⚡ ${escapeHtml(p.name)} ${p.id===hostId?"👑":""}</span><span class="tag">${p.ready?"READY":"WAITING"}</span></div>`).join("");
 if(myId===hostId){show("start")}else hide("start");
 if(data.state==="countdown"){$("roomHint").textContent="Chuẩn bị! Cuộc đua sắp bắt đầu..."}
 if(data.state==="racing"||data.state==="finished"){hide("room");show("race")}
});
socket.on("players:state",data=>{players=data;renderLeaderboard()});
socket.on("race:go",()=>{hide("room");show("race");beginRace()});
socket.on("race:finished",data=>{racing=false;$("raceState").textContent="FINISH";toast("🏆 Người về đích: "+(data.winner||"Runner"));renderLeaderboard()});
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function renderLeaderboard(){let sorted=[...players].sort((a,b)=>b.distance-a.distance);$("leaderboard").innerHTML="<h3>🏆 BẢNG XẾP HẠNG TRỰC TIẾP</h3>"+sorted.map((p,i)=>`<div class="rank"><span>${i+1}. ${escapeHtml(p.name)} ${p.id===myId?"(Bạn)":""}</span><b>${Math.floor(p.distance)} m</b></div>`).join("")}
function beginRace(){racing=true;distance=0;score=0;coins=0;lane=1;jump=0;slide=0;obstacles=[];spawn=.7;raceStart=performance.now();$("raceState").textContent="● LIVE";$("distance").textContent="0 m";$("score").textContent="0";$("coins").textContent="0";lastFrame=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}
function move(a){if(!racing)return;if(a==="left")lane=Math.max(0,lane-1);if(a==="right")lane=Math.min(2,lane+1);if(a==="jump"&&jump<=0&&slide<=0)jump=.65;if(a==="slide"&&jump<=0)slide=.7}
document.querySelectorAll("[data-move]").forEach(b=>{b.addEventListener("pointerdown",e=>{e.preventDefault();move(b.dataset.move)})});
window.addEventListener("keydown",e=>{let k=e.key.toLowerCase();if(["arrowleft","arrowright","arrowup","arrowdown"," "].includes(k))e.preventDefault();if(k==="arrowleft"||k==="a")move("left");if(k==="arrowright"||k==="d")move("right");if(k==="arrowup"||k==="w"||k===" ")move("jump");if(k==="arrowdown"||k==="s")move("slide")});
canvas.addEventListener("pointerdown",e=>touchStart={x:e.clientX,y:e.clientY});
canvas.addEventListener("pointerup",e=>{if(!touchStart)return;let dx=e.clientX-touchStart.x,dy=e.clientY-touchStart.y;if(Math.max(Math.abs(dx),Math.abs(dy))>20)move(Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy<0?"jump":"slide"));touchStart=null});
function resizeCanvas(){let r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);canvas.width=r.width*d;canvas.height=r.height*d;ctx.setTransform(d,0,0,d,0,0)}
new ResizeObserver(resizeCanvas).observe(canvas);resizeCanvas();
function draw(){
 const w=canvas.clientWidth,h=canvas.clientHeight;ctx.clearRect(0,0,w,h);
 let g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,"#111b42");g.addColorStop(1,"#080b1c");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 for(let i=0;i<18;i++){let x=(i*73)%w,y=15+(i*37)%(h*.42);ctx.fillStyle="#263d67";ctx.fillRect(x,y,15,25+(i%4)*9)}
 ctx.fillStyle="#182844";ctx.beginPath();ctx.moveTo(w*.39,h*.38);ctx.lineTo(w*.61,h*.38);ctx.lineTo(w*.94,h);ctx.lineTo(w*.06,h);ctx.fill();
 ctx.strokeStyle="#22d9ff";ctx.lineWidth=2;ctx.shadowBlur=12;ctx.shadowColor="#22d9ff";ctx.beginPath();ctx.moveTo(w*.39,h*.38);ctx.lineTo(w*.06,h);ctx.moveTo(w*.61,h*.38);ctx.lineTo(w*.94,h);ctx.stroke();ctx.shadowBlur=0;
 for(let i=0;i<2;i++){let x=w*(.445+i*.11);ctx.strokeStyle="#617b9d";ctx.setLineDash([9,12]);ctx.beginPath();ctx.moveTo(x,h*.4);ctx.lineTo(w*(.25+i*.25),h);ctx.stroke()}ctx.setLineDash([]);
 for(const o of obstacles){let y=h*.42+(1-o.z)*h*.55,x=w*(.5+(o.lane-1)*(.07+(1-o.z)*.24)),s=.25+(1-o.z)*.9;ctx.fillStyle=o.type==="coin"?"#ffd64a":o.type==="bar"?"#f34ca9":"#fa526f";ctx.shadowBlur=12;ctx.shadowColor=ctx.fillStyle;if(o.type==="coin"){ctx.beginPath();ctx.arc(x,y-10*s,7*s,0,Math.PI*2);ctx.fill()}else{ctx.fillRect(x-13*s,y-28*s,26*s,28*s)}ctx.shadowBlur=0}
 let px=w*(.5+(lane-1)*.23),py=h*.82-jump*h*.28;ctx.fillStyle="#4deaff";ctx.shadowBlur=20;ctx.shadowColor="#4deaff";ctx.beginPath();ctx.ellipse(px,py+5,16,5,0,0,7);ctx.fill();ctx.fillStyle="#e8fcff";ctx.fillRect(px-9,py-32,18,24);ctx.fillStyle="#655cff";ctx.fillRect(px-8,py-47,16,16);ctx.shadowBlur=0;
 // Other racers are rendered as luminous runners in their current lanes.
 players.filter(p=>p.id!==myId).forEach((p,i)=>{let x=w*(.5+(p.lane-1)*.23),y=h*.91-i%3*7;ctx.fillStyle="#ff62c5";ctx.fillRect(x-5,y-24,10,20);ctx.fillStyle="#ffe4f6";ctx.beginPath();ctx.arc(x,y-29,6,0,7);ctx.fill()});
}
function loop(t){if(!racing)return;let dt=Math.min(.05,(t-lastFrame)/1000);lastFrame=t;distance+=dt*85;score+=dt*10;jump=Math.max(0,jump-dt);slide=Math.max(0,slide-dt);spawn-=dt;if(spawn<=0){let laneNo=Math.floor(Math.random()*3),r=Math.random();obstacles.push({lane:laneNo,z:1,type:r<.28?"coin":r<.55?"block":r<.78?"bar":"gap",hit:false});spawn=.85+Math.random()*.6}
 obstacles.forEach(o=>{o.z-=dt*.42;if(o.z<.11&&!o.hit&&o.lane===lane){o.hit=true;if(o.type==="coin"){coins++;score+=100}else if((o.type==="block"&&jump>.1)||(o.type==="bar"&&slide>.1)||(o.type==="gap"&&jump>.1)){score+=25}else{score=Math.max(0,score-80);toast("Va chạm! Cẩn thận nhé!")}}});obstacles=obstacles.filter(o=>o.z>-.1);
 $("distance").textContent=Math.floor(distance)+" m";$("score").textContent=Math.floor(score);$("coins").textContent=coins;draw();
 if(t-lastSend>100){socket.emit("player:state",{lane,distance,score,coins,alive:true});lastSend=t}
 if(distance>=1000){racing=false;socket.emit("player:state",{lane,distance:1000,score,coins,alive:true});$("raceState").textContent="FINISH";toast("🏁 Bạn đã hoàn thành đường đua!");return}
 raf=requestAnimationFrame(loop)}
