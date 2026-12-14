const $=q=>document.querySelector(q), canvas=$('canvas'), c=canvas.getContext('2d')
const {sin,cos,min,max,abs,floor}=Math
let W,H=720,C
function resize(){
 W=H*innerWidth/innerHeight; C=W/2
 canvas.width=innerWidth;canvas.height=innerHeight
 c.scale(innerHeight/H,innerHeight/H)
}
resize();onresize=resize
const rect=(color,...args)=>{c.fillStyle=color;c.fillRect(...args)}
function poly(color,...v){
 c.fillStyle=color;c.beginPath()
 for(let i=0;i<v.length;i+=2)c.lineTo(v[i],v[i+1])
 c.fill()
}
function oval(color,x,y,w,h){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fill()
}
function grad(y,h,...colors){
 let g=c.createLinearGradient(0,y,0,h)
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
 return g
}
function label(t,x,y,size,color='#fff7de',font='Race',align='center'){
 c.textAlign=align;c.font=size+'px '+font;c.fillStyle=color;c.fillText(t,x,y)
}
const ink='#170e2a',gold='#ffda44',skyline=280
let mode='menu',keys={},speed,pos,lane,clock,elapsed,gate,traffic,flash,notice,message,turn,best=0
try{best=Number(localStorage.rushTime)||0}catch{}
let audio,motor,gain,muted=false
function sound(){
 if(!window.AudioContext)return
 if(!audio){
 audio=new AudioContext();gain=audio.createGain();gain.gain.value=0;gain.connect(audio.destination)
 motor=audio.createOscillator();motor.type='triangle';motor.connect(gain);motor.start()
 }
 audio.resume()
}
function beep(freq,duration){
 if(!audio||muted)return
 let o=audio.createOscillator(),g=audio.createGain()
 o.frequency.value=freq;g.gain.value=.14;g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration)
 o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration)
}
$('#sound').onclick=e=>{
 muted=!muted;e.currentTarget.blur()
 $('#waves').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M15 8q4 4 0 8M18 5q7 7 0 14')
}
function state(next){
 mode=next
 $('#menu').hidden=next!=='menu'
 $('section').hidden=['menu','run'].includes(next)
 if($('section').hidden)return
 const paused=next==='pause'
 $('small').textContent='HIGHWAY 101  /  '+floor(pos)+' M'
 $('h2').textContent=paused?'PAUSED':next==='win'?'FINISH!':'TIME UP'
 $('p').textContent='Race time '+elapsed.toFixed(2)+' s'+(best?'   •   Best '+best.toFixed(2)+' s':'')
 $('#resume').textContent=paused?'RESUME  ↵':'RACE AGAIN  ↵'
}
function begin(){
 sound();state('run');speed=pos=lane=elapsed=flash=turn=0;clock=36;gate=1
 message='REACH THE CHECKPOINT';notice=2
 traffic=Array.from({length:70},(_,i)=>({z:110+i*98,x:[-3.5,0,3.5,0,3.5,-3.5,0][i%7],v:21+i*7%13,color:['#28bade','#ffad26','#e1e2fa','#996ad3'][i%4]}))
 beep(660,.4)
}
function enter(){if(mode==='pause')state('run');else if(mode!=='run')begin()}
$('#start').onclick=begin;$('#resume').onclick=enter
onkeydown=e=>{
 if(e.repeat){keys[e.code]=true;return}
 if(['Enter','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
 keys[e.code]=true
 if(e.code==='Enter')enter()
 if(e.code==='Escape' || e.code==='KeyP'){
 if(mode==='run')state('pause');else if(mode==='pause')enter()
 }
 if(mode!=='menu'&&e.code==='KeyR')begin()
 if(mode!=='menu'&&e.code==='KeyM')state('menu')
}
onkeyup=e=>keys[e.code]=false
onblur=()=>{keys={};if(mode==='run')state('pause')}
const road=z=>36*sin(z/136)+13*sin(z/88)
const slope=z=>36/136*cos(z/136)+13/88*cos(z/88)
function update(dt){
 clock-=dt;elapsed+=dt;flash-=dt;notice-=dt
 const steer=Number(!!(keys.ArrowRight||keys.KeyD))-Number(!!(keys.ArrowLeft||keys.KeyA))
 turn+=(steer-turn)*min(1,dt*12)
 const brake=keys.ArrowDown||keys.KeyS||keys.Space
 speed=max(0,min(78,speed+dt*(brake?-34:keys.ArrowUp||keys.KeyW?14-speed*.11:-7)))
 const drift=(slope(pos+5)-slope(pos))*speed*speed*.038
 lane=max(-6.3,min(6.3,lane+dt*(turn*8.5*min(speed/14,1)-drift)))
 if(abs(lane)>5.1&&speed>28)speed-=dt*42
 pos+=dt*speed
 for(const car of traffic){
 car.z+=dt*car.v
 if(!car.hit&&abs(car.z-pos)<3.8&&abs(lane-car.x)<1.85){
 car.hit=true;speed*=.43;flash=.44;beep(65,.45)
 }
 if(car.hit&&abs(car.z-pos)>12)car.hit=false
 }
 if(pos>=gate*1800){
 if(gate===4){
 if(!best||elapsed<best){best=elapsed;try{localStorage.rushTime=best}catch{}}
 state('win');beep(990,1);return
 }
 gate++;clock+=31;notice=1.8;message='CHECKPOINT  +31 SEC';beep(880,.6)
 }
 if(clock<=0)state('lost')
}
function panorama(){
 const x=C+W*.24-320*slope(pos)
 rect(grad(0,280,'#522895','#db437d','#ff7656','#ffd376'),0,0,W,281)
 oval('#fff491',x,199,87,87)
 for(let i=0;i<8;i++)rect('#ff9256',x-88,208+i*10,176,2+i*.48)
 for(let i=0;i<80;i++)rect('#ffb18077',(i*353+pos*.08)%W,100+sin(i*8)*86,20+i%8*18,2+i%4)
 rect(grad(280,720,'#fc9382','#86488b','#312d6b'),0,280,W,440)
 for(let i=0;i<170;i++){
 let y=280+((i*61+pos*.28)%240)
 rect(i%2?'#ffdb81':'#ff9081',x+sin(i*31)*(y-220)-40,y,25+i%72,2)
 }
 for(let j=0;j<3;j++){
 for(let i=-20;i<W;i+=16){
 const k=i+230*slope(pos)
 let h=max(0,1.2-i/C-j*.18)*(110+28*sin(k/70+j)+16*cos(k/31)+5*sin(k/6))
 rect(['#cb5874','#894071','#47244f'][j],i,284+j*7-h,17,h+1)
 }}
}
function palm(x,y,s){
 c.save();c.translate(x,y);c.scale(s,s)
 poly('#331636',-10,0,5,-120,32,-230,22,-120,10,0)
 c.translate(28,-223)
 for(let i=0;i<10;i++){
 c.save();c.rotate(i*.63)
 let l=85+i%3*16
 poly('#241431',0,0,27,-17,66,-16,l,16,67,0,68,8,48,-1,50,7,25,0)
 c.restore()
 }
 c.restore()
}
function car(x,y,s,color,player=false){
 c.save();c.translate(x,y);c.scale(s,s)
 oval('#160d29aa',0,-3,116,13)
 if(player)c.rotate(turn*.026)
 for(let f of [-1,1]){
 rect('#110e20',f*81-14,-48,28,48)
 rect(color,f*103-10,-84,20,8)
 }
 poly(grad(-125,-8,'#fff1bc',color,color,'#4b112f'),-99,-16,-102,-73,-81,-85,-55,-120,-36,-125,36,-125,55,-120,81,-85,102,-73,99,-16,70,-8,-70,-8)
 poly(grad(-122,-81,'#46244c','#181632','#090d22'),-74,-85,-51,-117,-30,-120,30,-120,51,-117,74,-85)
 poly('#a6526c88',-68,-90,-50,-115,35,-117,-33,-105)
 poly('#ffca98',-97,-76,-72,-84,72,-84,97,-76,62,-79,-62,-79)
 rect(ink,-77,-78,154,4)
 poly('#1a1125',-94,-30,-61,-38,61,-38,94,-30,81,-11,-81,-11)
 for(let f of [-1,1]){
 c.save();c.scale(f,1)
 poly('#670d30',28,-65,96,-72,95,-54,71,-48,45,-51)
 poly('#ff1740',34,-64,94,-69,90,-56,67,-52)
 poly('#ffead7',39,-63,92,-67,87,-63,65,-56,78,-63)
 for(let i of [57,74]){oval('#ada0b5',i,-21,8,7);oval(ink,i,-21,6,5)}
 c.restore()
 }
 oval('#e5dbce',0,-65,6,6);oval('#283045',0,-65,4,4)
 rect('#ffedca',-21,-54,42,14);label('RUSH',0,-43,12,ink)
 if(player&&keys.ArrowDown)rect('#ff2723',-27,-91,54,4)
 c.restore()
}
function draw(){
 panorama()
 const origin=road(pos),heading=slope(pos)
 function project(d){
 const scale=800/(d+7)
 return [C+(road(pos+d)-origin-heading*d-lane)*scale,280+3*scale,scale]
 }
 let last=project(400)
 const objects=[]
 for(let n=floor(pos)+398;n>=pos-3;n--){
 const d=n-pos,[x,y,s]=project(d),[a,b,t]=last
 function strip(l,r,color){
 poly(color,a+t*l,b-.6,a+t*r,b-.6,x+s*r,y,x+s*l,y)
 }
 const alt=floor(n/4)%2
 strip(-100,-5,alt?'#713459':'#77365a')
 strip(5,7,alt?'#ee865f':'#ed956d')
 strip(-5.65,5.65,alt?'#faf0c3':'#d73a49')
 strip(-5.35,5.35,alt?'#39304b':'#3c314e')
 for(let f of [-1,1]){
 strip(f*5.04,f*5.16,'#ffcb55')
 if(n%10<5)strip(f*1.7,f*1.8,'#fff2d9')
 }
 if(n%5===0)objects.push([d,()=>{
 rect(ink,x+5.96*s,y-.85*s,.11*s,.85*s)
 }])
 stripRail()
 function stripRail(){
 for(let offset of [0,.17]){
 poly(offset?'#753758':'#ffc286',a+t*6,b-t*(.9-offset),x+s*6,y-s*(.9-offset),x+s*6,y-s*(.7-offset),a+t*6,b-t*(.7-offset))
 }}
 if(n%20===0)objects.push([d,()=>palm(x-s*(7+sin(n)),y,s*.042)])
 if(n%55===0)objects.push([d,()=>palm(x+s*7,y,s*.035)])
 if(n===gate*1800)objects.push([d,()=>{
 rect(ink,x-6*s,y-6*s,.25*s,6*s);rect(ink,x+5.75*s,y-6*s,.25*s,6*s)
 rect(ink,x-6*s,y-6*s,12*s,s*1.7)
 label(gate===4?'FINISH':'CHECKPOINT',x,y-4.72*s,1.26*s,gold)
 }])
 last=[x,y,s]
 }
 for(const v of traffic){
 const d=v.z-pos
 if(d< -2||d>390)continue
 const [x,y,s]=project(d)
 objects.push([d,()=>car(x+v.x*s,y,s*.0094,v.color)])
 }
 objects.push([0,()=>car(C,623,1.11,'#fa232e',true)])
 objects.sort((a,b)=>b[0]-a[0]).forEach(o=>o[1]())
 if(flash>0)rect('#ff303044',0,0,W,H)
 rect(grad(0,133,'#120d2ad9','#120d2a00'),0,0,W,133)
 label('CHECKPOINT  '+gate+'/4',34,40,14,gold,'Pixel','left')
 label(Math.ceil(gate*1800-pos)+' m',34,86,43,'white','Race','left')
 label('TIME',C,36,14,gold,'Pixel')
 label(max(0,clock).toFixed(1),C,92,58,clock<8?'#ff5050':'white')
 label(Math.round(speed*2.237)+' MPH',W-110,68,42,'white','Race','right')
 rect(ink,C-208,669,416,14);rect(gold,C-208,669,416*pos/7200,14)
 for(let i=1;i<=4;i++)rect('white',C-208+i*104,666,4,20)
 if(notice>0||abs(lane)>5.1){
 rect('#1d1037cc',C-205,133,410,44)
 label(notice>0?message:'OFF ROAD',C,162,16,gold,'Pixel')
 }
}
let previous=performance.now()
function frame(now){
 let dt=min(.1,(now-previous)/1000);previous=now
 if(mode==='run'){
 while(dt>0&&mode==='run'){update(min(dt,.016));dt-=.016}
 draw()
 }
 if(audio){
 motor.frequency.value=42+(speed||0)*1.6
 gain.gain.setTargetAtTime(mode==='run'&&!muted?.09:0,audio.currentTime,.04)
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
