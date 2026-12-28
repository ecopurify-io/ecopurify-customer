/* The login page's live water, the same as on the business dashboard. */
window.epWater=L=>{
// ---------- login: live water background ----------
const cv=document.createElement('canvas');cv.id='lbg';cv.setAttribute('aria-hidden','true');L.prepend(cv);
const g=cv.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;let W=0,H=0,R=1,B=[],run=0;
function size(){R=Math.min(devicePixelRatio||1,2);W=L.clientWidth;H=L.clientHeight;cv.width=Math.round(W*R);cv.height=Math.round(H*R);g.setTransform(R,0,0,R,0,0);
 const n=Math.round(Math.min(46,W*H/26000));B=Array.from({length:n},()=>bub(true))}
function bub(any){return{x:Math.random()*W,y:any?Math.random()*H:H+20+Math.random()*80,r:1.5+Math.random()*5,s:.25+Math.random()*.9,w:Math.random()*6.28,a:.18+Math.random()*.35}}
function draw(t){const s=t/1000;
 const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#062a63');bg.addColorStop(.45,'#0a4fa8');bg.addColorStop(1,'#0b7fb6');g.fillStyle=bg;g.fillRect(0,0,W,H);
 // light rays from the surface
 g.save();g.globalCompositeOperation='lighter';
 for(let i=0;i<6;i++){const x=W*(i+.5)/6+Math.sin(s*.35+i*1.7)*W*.06,w=W*.05+Math.sin(s*.5+i)*W*.02;const gr=g.createLinearGradient(0,0,0,H*.85);gr.addColorStop(0,'rgba(170,225,255,.16)');gr.addColorStop(1,'rgba(170,225,255,0)');g.fillStyle=gr;g.beginPath();g.moveTo(x-w,0);g.lineTo(x+w,0);g.lineTo(x+w*3.2+Math.sin(s*.4+i)*40,H*.85);g.lineTo(x-w*1.4+Math.sin(s*.4+i)*40,H*.85);g.closePath();g.fill()}
 g.restore();
 // caustic shimmer near the top
 g.save();g.globalAlpha=.10;g.strokeStyle='#bfe8ff';g.lineWidth=1.2;
 for(let k=0;k<5;k++){g.beginPath();for(let x=0;x<=W;x+=14){const y=H*(.06+k*.045)+Math.sin(x*.018+s*1.1+k)*6+Math.sin(x*.007-s*.7+k*2)*9;x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
 g.restore();
 // bubbles
 for(const b of B){b.y-=b.s*(still?0:1);b.w+=.03;const x=b.x+Math.sin(b.w)*6;if(b.y<-20)Object.assign(b,bub(false));
  g.beginPath();g.arc(x,b.y,b.r,0,6.283);g.strokeStyle=`rgba(220,244,255,${b.a})`;g.lineWidth=1;g.stroke();g.fillStyle=`rgba(220,244,255,${b.a*.18})`;g.fill();
  g.beginPath();g.arc(x-b.r*.35,b.y-b.r*.35,b.r*.28,0,6.283);g.fillStyle=`rgba(255,255,255,${b.a*.9})`;g.fill()}
 // waves at the bottom
 const layers=[[.80,16,.9,.0024,'rgba(20,163,184,.30)'],[.85,12,1.3,.0031,'rgba(79,182,242,.26)'],[.90,9,1.8,.0042,'rgba(255,255,255,.10)']];
 for(const [base,amp,sp,fr,c] of layers){g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=8){g.lineTo(x,H*base+Math.sin(x*fr*Math.PI*2/1.6+s*sp)*amp+Math.sin(x*fr*3.1-s*sp*.6)*amp*.45)}g.lineTo(W,H);g.closePath();g.fillStyle=c;g.fill()}
}
function loop(t){run=0;if(!L.isConnected||document.hidden)return;draw(t);if(!still)run=requestAnimationFrame(loop)}
function start(){if(!run&&!!L.isConnected&&!document.hidden)run=requestAnimationFrame(loop)}
const rs=()=>{if(!L.isConnected)return removeEventListener('resize',rs);size();if(still)draw(0)},vs=()=>{if(!L.isConnected)return document.removeEventListener('visibilitychange',vs);start()};
size();addEventListener('resize',rs);document.addEventListener('visibilitychange',vs);start();
};
