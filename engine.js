// Conteggio e giudizio. La velocità di discesa NON viene valutata.
(function(g){
const J={s:[11,12],e:[13,14],w:[15,16],h:[23,24],k:[25,26],a:[27,28]};
const EX={
 pullup:{it:'Trazioni',en:'Pull-ups',joint:['s','e','w'],ext:160,flex:90,flexHint:'mouth'},
 pushup:{it:'Piegamenti',en:'Push-ups',joint:['s','e','w'],ext:160,flex:90,line:160},
 dip:{it:'Dip',en:'Dips',joint:['s','e','w'],ext:160,flex:90},
 squat:{it:'Squat',en:'Squats',joint:['h','k','a'],ext:165,flex:100,depth:true}};
const ang=(a,b,c)=>{const ux=a.x-b.x,uy=a.y-b.y,vx=c.x-b.x,vy=c.y-b.y;
 return Math.acos(Math.max(-1,Math.min(1,(ux*vx+uy*vy)/(Math.hypot(ux,uy)*Math.hypot(vx,vy)||1))))*180/Math.PI};
function Counter(key,opt={}){
 const c={...EX[key],...opt};let near=null,hist=[],phase='wait',top=0,rep=null,pend=null;const reps=[];
 function judge(r){
  const fail=[];let status='GOOD';
  if(r.seen<0.7*r.n){status='NE';fail.push('visibility')}
  else{
   if(r.ext<c.ext)fail.push('lockout');
   if(key==='pullup'){ if(r.mouth===false)fail.push('height') }
   else if(c.depth){ if(!r.deep)fail.push('depth') }
   else if(r.min>c.flex)fail.push('depth');
   if(c.line&&r.line<c.line)fail.push('bodyline');
   if(fail.length)status='NOREP';
   else if(key==='pullup'&&r.mouth===null){status='NE';fail.push('height')}
  }
  const o={n:reps.length+1,status,fail,ext:Math.round(r.ext),min:Math.round(r.min),start:r.start,end:r.end};reps.push(o);return o;
 }
 function flush(){if(!pend)return null;const r=pend;pend=null;return judge(r)}
 // lm: 33 punti in pixel {x,y,visibility}; t in secondi
 function update(lm,t){
  const sides=[0,1].filter(i=>lm&&c.joint.every(j=>lm[J[j][i]]&&(lm[J[j][i]].visibility??1)>0.5));
  if(!sides.length){if(rep)rep.n++;return{angle:null,done:null}}
  if(key!=='pullup'&&sides.length===2){const vis=i=>c.joint.reduce((s,j)=>s+(lm[J[j][i]].visibility??1),0);
   if(near===null||vis(1-near)>vis(near)+0.15)near=vis(1)>vis(0)?1:0;sides.splice(0,2,near)}
  const P=(j,i)=>lm[J[j][i]];
  const angs=sides.map(i=>ang(P(c.joint[0],i),P(c.joint[1],i),P(c.joint[2],i)));
  hist.push(angs.reduce((a,b)=>a+b)/angs.length);if(hist.length>5)hist.shift();
  const a=[...hist].sort((x,y)=>x-y)[hist.length>>1];
  const low=Math.min(...angs),i=sides[0];let done=null;
  // fuori dalla sbarra (mani sotto le spalle) non si conta
  if(key==='pullup'&&sides.every(k=>P('w',k).y>P('s',k).y)){rep=null;phase='wait';hist=[];top=0;return{angle:a,done:null}}
  if(pend){ if(a>=145){pend.ext=Math.max(pend.ext,low);pend.end=t}
    if(a<pend.peak-12||t-pend.cross>1)done=flush(); else pend.peak=Math.max(pend.peak,a)}
  if(phase!=='flex'){
   if(a>=145){phase='ext';top=Math.max(top,low)}
   if(phase==='ext'&&a<125){phase='flex';done=flush()||done;
     rep={n:0,seen:0,min:180,ext:top,line:180,deep:false,mouth:null,start:t}}
  }
  if(phase==='flex'){
   rep.n++;rep.seen++;rep.min=Math.min(rep.min,a);
   const front=sides.length===2&&lm[23]&&Math.abs(lm[11].x-lm[12].x)>0.35*Math.hypot(lm[11].x-lm[23].x,lm[11].y-lm[23].y);
   if(key==='pullup'&&front&&lm[9]&&lm[10]&&Math.min(lm[9].visibility??1,lm[10].visibility??1)>0.5){
     const bar=sides.reduce((s,k)=>s+P('w',k).y,0)/sides.length;
     rep.mouth=rep.mouth||(lm[9].y+lm[10].y)/2<bar}
   if(c.depth&&P('h',i).y>=P('k',i).y)rep.deep=true;
   if(c.line&&lm[J.a[i]]&&lm[J.h[i]])rep.line=Math.min(rep.line,ang(P('s',i),P('h',i),P('a',i)));
   if(a>145){rep.end=t;phase='ext';top=low;
     if(key==='pullup')done=judge(rep); else{pend=Object.assign(rep,{ext:low,peak:a,cross:t})}
     rep=null}
  }
  return{angle:a,done};
 }
 return{update,finish:flush,reps};
}
g.Engine={EX,Counter};
})(typeof window!=='undefined'?window:globalThis);
