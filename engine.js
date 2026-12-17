/* Shared picture engine: drawings, shading and the kit builder.
   Pictures are drawn on a 360 x 480 sheet; kits use a 480 x 640 grid. */
let DW=360,DH=480,W=480,H=640,N=W*H,K=W/DW;
/* wide pictures (land) use a 640 x 480 grid; everything else is tall */
function setDims(p){const l=!!(p&&p.land);DW=l?480:360;DH=l?360:480;W=l?640:480;H=l?480:640;N=W*H;K=W/DW}
function rng(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hex2=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(h,t)=>'rgb('+hex2(h).map(v=>Math.round(t>0?v+(255-v)*t:v*(1+t))).join()+')';
function G(X,col,L){
  let cur='#000000',bx;
  const B=(x,y)=>{if(x<bx[0])bx[0]=x;if(y<bx[1])bx[1]=y;if(x>bx[2])bx[2]=x;if(y>bx[3])bx[3]=y};
  const T={moveTo:(x,y)=>{B(x,y);X.moveTo(x,y)},lineTo:(x,y)=>{B(x,y);X.lineTo(x,y)},
    quadraticCurveTo:(a,b,x,y)=>{B(a,b);B(x,y);X.quadraticCurveTo(a,b,x,y)},
    bezierCurveTo:(a,b,e,f,x,y)=>{B(a,b);B(e,f);B(x,y);X.bezierCurveTo(a,b,e,f,x,y)},
    ellipse:(x,y,rx,ry,...r)=>{B(x-rx,y-ry);B(x+rx,y+ry);X.ellipse(x,y,rx,ry,...r)},
    arc:(x,y,r,...a)=>{B(x-r,y-r);B(x+r,y+r);X.arc(x,y,r,...a)},closePath:()=>X.closePath()};
  const c=i=>{cur=col(i);X.fillStyle=X.strokeStyle=cur};
  const lin=(x0,y0,x1,y1)=>{if(!L)return;const cx=(x0+x1)/2,cy=(y0+y1)/2,r=Math.hypot(x1-x0,y1-y0)/2||1;
    const g=X.createLinearGradient(cx+L[0]*r,cy+L[1]*r,cx-L[0]*r,cy-L[1]*r);g.addColorStop(0,mix(cur,.2));g.addColorStop(.5,cur);g.addColorStop(1,mix(cur,-.24));X.fillStyle=g};
  const rad=(x,y,rx,ry)=>{if(!L)return;const r=Math.max(rx,ry);
    const g=X.createRadialGradient(x+L[0]*r*.45,y+L[1]*r*.45,0,x,y,r*1.15);g.addColorStop(0,mix(cur,.28));g.addColorStop(.6,cur);g.addColorStop(1,mix(cur,-.26));X.fillStyle=g};
  const E=(x,y,rx,ry,r=0)=>{rad(x,y,rx,ry);X.beginPath();X.ellipse(x,y,rx,ry,r,0,Math.PI*2);X.fill()};
  const R=(x,y,w,h)=>{lin(x,y,x+w,y+h);X.fillRect(x,y,w,h)};
  const P=a=>{bx=[1e9,1e9,-1e9,-1e9];X.beginPath();T.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)T.lineTo(a[i],a[i+1]);X.closePath();lin(...bx);X.fill()};
  const wave=(y,a,f,ph,yb)=>{lin(0,y-a,DW,yb);X.beginPath();X.moveTo(0,y+a*Math.sin(ph));for(let x=6;x<=DW;x+=6)X.lineTo(x,y+a*Math.sin(x*f+ph));X.lineTo(DW,yb);X.lineTo(0,yb);X.closePath();X.fill()};
  const band=(y,h,a,f,ph)=>{lin(0,y-a,DW,y+h+a);X.beginPath();for(let x=0;x<=DW;x+=6)X.lineTo(x,y+a*Math.sin(x*f+ph));for(let x=DW;x>=0;x-=6)X.lineTo(x,y+h+a*Math.sin(x*f+ph+0.6));X.closePath();X.fill()};
  const line=(w,...p)=>{X.strokeStyle=cur;X.lineWidth=w;X.lineCap='round';X.beginPath();X.moveTo(p[0],p[1]);if(p.length===4)X.lineTo(p[2],p[3]);else if(p.length===6)X.quadraticCurveTo(p[2],p[3],p[4],p[5]);else X.bezierCurveTo(p[2],p[3],p[4],p[5],p[6],p[7]);X.stroke()};
  const sh=f=>{bx=[1e9,1e9,-1e9,-1e9];X.beginPath();f(T);X.closePath();lin(...bx);X.fill()};
  const cl=(x,y,s,a,b)=>{c(b);E(x+3*s,y+5*s,34*s,11*s);c(a);E(x,y,30*s,12*s);E(x+20*s,y-7*s,20*s,12*s);E(x-22*s,y+s,18*s,9*s)};
  const clip=(f,g)=>{X.save();X.beginPath();bx=[0,0,0,0];f(T);X.closePath();X.clip();g();X.restore()};
  return {X,c,E,R,P,wave,band,line,sh,cl,clip,rnd:rng(11)};
}
/* full painted picture: shading, glow and a soft vignette */
function art(p,sc){
  setDims(p);
  const cv=document.createElement('canvas');cv.width=Math.round(W*sc);cv.height=Math.round(H*sc);
  const X=cv.getContext('2d');X.scale(sc*K,sc*K);
  if(p.img){const e=p.el;if(!e)return cv;const r=DW/DH,iw=e.naturalWidth,ih=e.naturalHeight,sw=Math.min(iw,ih*r),shh=sw/r;
    X.imageSmoothingQuality='high';X.drawImage(e,(iw-sw)/2,(ih-shh)/2,sw,shh,0,0,DW,DH);return cv}
  p.draw(G(X,i=>p.pal[i],p.light||[-.55,-.83]));
  for(const [x,y,r,col,a] of p.glow||[]){const g=X.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(1,`rgba(${col},0)`);X.fillStyle=g;X.fillRect(0,0,DW,DH)}
  const w=X.createLinearGradient(0,0,DW,DH);w.addColorStop(0,'rgba(255,236,200,.10)');w.addColorStop(1,'rgba(20,24,70,.12)');X.fillStyle=w;X.fillRect(0,0,DW,DH);
  const v=X.createRadialGradient(DW/2,DH/2,DH*.32,DW/2,DH/2,DH*.78);v.addColorStop(0,'rgba(30,10,30,0)');v.addColorStop(1,'rgba(30,10,30,.30)');X.fillStyle=v;X.fillRect(0,0,DW,DH);
  return cv;
}

/* ---------- pictures ---------- */
const pics=[
{id:'c1',name:'Canvas No. 1',img:'pics/c1.jpg',land:1},
{id:'c2',name:'Canvas No. 2',img:'pics/c2.jpg',land:1},
{id:'c3',name:'Canvas No. 3',img:'pics/c3.jpg'},
{id:'c4',name:'Canvas No. 4',img:'pics/c4.jpg'},
{id:'c5',name:'Canvas No. 5',img:'pics/c5.jpg',land:1},
{id:'c6',name:'Canvas No. 6',img:'pics/c6.jpg',land:1},
{id:'c7',name:'Canvas No. 7',img:'pics/c7.jpg'},
{id:'c8',name:'Canvas No. 8',img:'pics/c8.jpg'},
{id:'c9',name:'Canvas No. 9',img:'pics/c9.jpg',land:1},
];


/* photos load before anything is drawn; a photo that fails to load is left out */
/* each picture has its finished illustrated art (img) and a coloring-book line drawing (line) */
function loadPics(){const ld=(p,src,k)=>new Promise(ok=>{if(!src)return ok();const e=new Image();
  e.onload=()=>{p[k]=e;ok()};e.onerror=()=>{p.bad=true;ok()};e.src=src});
  return Promise.all(pics.map(p=>Promise.all([ld(p,p.img,'el'),ld(p,p.line,'lineEl')])))}
/* ---------- region tools ---------- */
function cc(lab){
  const comp=new Int32Array(N).fill(-1),st=new Int32Array(N),area=[];let k=0;
  for(let s=0;s<N;s++){if(comp[s]>=0)continue;const L=lab[s];let sp=0,a=0;st[sp++]=s;comp[s]=k;
    while(sp){const i=st[--sp];a++;const x=i%W;
      if(x>0&&comp[i-1]<0&&lab[i-1]===L){comp[i-1]=k;st[sp++]=i-1}
      if(x<W-1&&comp[i+1]<0&&lab[i+1]===L){comp[i+1]=k;st[sp++]=i+1}
      if(i>=W&&comp[i-W]<0&&lab[i-W]===L){comp[i-W]=k;st[sp++]=i-W}
      if(i<N-W&&comp[i+W]<0&&lab[i+W]===L){comp[i+W]=k;st[sp++]=i+W}}
    area.push(a);k++}
  return {comp,area,k};
}
function dt(comp){
  const D=new Float32Array(N),r2=1.414;
  for(let i=0;i<N;i++){const x=i%W,c=comp[i];D[i]=(x===0||x===W-1||i<W||i>=N-W||comp[i-1]!==c||comp[i+1]!==c||comp[i-W]!==c||comp[i+W]!==c)?1:1e9}
  for(let y=1;y<H;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(D[i]>1)D[i]=Math.min(D[i],D[i-1]+1,D[i-W]+1,D[i-W-1]+r2,D[i-W+1]+r2)}
  for(let y=H-2;y>=0;y--)for(let x=W-2;x>0;x--){const i=y*W+x;if(D[i]>1)D[i]=Math.min(D[i],D[i+1]+1,D[i+W]+1,D[i+W+1]+r2,D[i+W-1]+r2)}
  return D;
}
function lists(comp,k){
  const start=new Int32Array(k+1);for(let i=0;i<N;i++)start[comp[i]+1]++;
  for(let c=0;c<k;c++)start[c+1]+=start[c];
  const pix=new Int32Array(N),pos=start.slice(0,k);for(let i=0;i<N;i++)pix[pos[comp[i]]++]=i;
  return {start,pix};
}
/* big areas are cut into several spaces with the same number, like a real kit */
function split(old,k,area,SPACE){
  const {start,pix}=lists(old,k),out=new Int32Array(N),OD=dt(old),omd=new Float32Array(k);let nk=0;
  for(let i=0;i<N;i++)if(OD[i]>omd[old[i]])omd[old[i]]=OD[i];
  for(let c=0;c<k;c++){const a=area[c],ns=omd[c]<6?1:Math.round(a/SPACE),s0=start[c],s1=start[c+1];
    if(ns<2){for(let j=s0;j<s1;j++)out[pix[j]]=nk;nk++;continue}
    const sx=[],sy=[],md=new Float32Array(a).fill(1e18);let pick=s0+(a>>1);
    for(let s=0;s<ns;s++){const i=pix[pick],x=i%W,y=(i/W)|0;sx.push(x);sy.push(y);let bm=-1;
      for(let j=s0;j<s1;j++){const q=pix[j],dx=q%W-x,dy=((q/W)|0)-y,d=dx*dx+dy*dy;if(d<md[j-s0])md[j-s0]=d;if(md[j-s0]>bm){bm=md[j-s0];pick=j}}}
    const asg=new Int32Array(a);
    for(let it=0;it<4;it++){const ax=new Float64Array(ns),ay=new Float64Array(ns),an=new Float64Array(ns);
      for(let j=s0;j<s1;j++){const q=pix[j],x=q%W,y=(q/W)|0;let b=0,bd=1e18;
        for(let s=0;s<ns;s++){const dx=x-sx[s],dy=y-sy[s],d=dx*dx+dy*dy;if(d<bd){bd=d;b=s}}
        asg[j-s0]=b;ax[b]+=x;ay[b]+=y;an[b]++}
      if(it<3)for(let s=0;s<ns;s++)if(an[s]){sx[s]=ax[s]/an[s];sy[s]=ay[s]/an[s]}}
    for(let j=s0;j<s1;j++)out[pix[j]]=nk+asg[j-s0];nk+=ns}
  for(let it=0;it<8;it++){
    const r=cc(out),D=dt(r.comp),m2=new Float32Array(r.k),best=new Map();
    for(let i=0;i<N;i++)if(D[i]>m2[r.comp[i]])m2[r.comp[i]]=D[i];
    const L=lists(r.comp,r.k);
    for(let c=0;c<r.k;c++){const id=out[L.pix[L.start[c]]];if(!best.has(id)||r.area[c]>r.area[best.get(id)])best.set(id,c)}
    const bad=[];for(let c=0;c<r.k;c++){const id=out[L.pix[L.start[c]]];if(best.get(id)!==c||r.area[c]<36||m2[c]<2)bad.push(c)}
    if(!bad.length)break;
    bad.sort((a,b)=>r.area[a]-r.area[b]);let changed=0;
    for(const c of bad){const v=new Map(),id=out[L.pix[L.start[c]]];
      for(let j=L.start[c];j<L.start[c+1];j++){const i=L.pix[j],x=i%W;
        for(const t of [x>0?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(t>=0&&t<N&&old[t]===old[i]&&out[t]!==id)v.set(out[t],(v.get(out[t])||0)+1)}
      let b=-1,bv=0;for(const [o,n] of v)if(n>bv){bv=n;b=o}
      if(b>=0){changed=1;for(let j=L.start[c];j<L.start[c+1];j++)out[L.pix[j]]=b}}
    if(!changed)break}
  const f=cc(out);return {comp:f.comp,k:f.k};
}

/* ---------- kit builder (run ahead of time; results saved in data/*.json) ---------- */
function oklab(r,g,b){const f=v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4;r=f(r);g=f(g);b=f(b);
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
  return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]}
function buildKit(p,{colors=92,space=370,mina=60,thin=3,minD=0,minF=0}={}){
  const d=art(p,1).getContext('2d').getImageData(0,0,W,H).data,Q=new Float32Array(N*3);
  for(let i=0;i<N;i++){const o=oklab(d[i*4],d[i*4+1],d[i*4+2]);Q[i*3]=o[0];Q[i*3+1]=o[1]*1.4;Q[i*3+2]=o[2]*1.4}
  const rnd=rng(5),S=30000,smp=new Int32Array(S);for(let i=0;i<S;i++)smp[i]=Math.floor(rnd()*N);
  const C=new Float32Array(colors*3),dd=new Float32Array(S).fill(1e9);
  const dist=(i,k)=>{const a=Q[i*3]-C[k*3],b=Q[i*3+1]-C[k*3+1],e=Q[i*3+2]-C[k*3+2];return a*a+b*b+e*e};
  const setC=(k,i)=>{C[k*3]=Q[i*3];C[k*3+1]=Q[i*3+1];C[k*3+2]=Q[i*3+2]};
  setC(0,smp[0]);
  for(let k=1;k<colors;k++){let tot=0;for(let j=0;j<S;j++){const v=dist(smp[j],k-1);if(v<dd[j])dd[j]=v;tot+=dd[j]}
    let t=rnd()*tot,j=0;for(;j<S-1;j++){t-=dd[j];if(t<=0)break}setC(k,smp[j])}
  const alive=new Uint8Array(colors).fill(1);
  const near=i=>{let b=0,bd=1e9;for(let k=0;k<colors;k++){if(!alive[k])continue;const v=dist(i,k);if(v<bd){bd=v;b=k}}return b};
  for(let it=0;it<16;it++){const acc=new Float64Array(colors*4);
    for(let j=0;j<S;j++){const i=smp[j],k=near(i);acc[k*4]+=Q[i*3];acc[k*4+1]+=Q[i*3+1];acc[k*4+2]+=Q[i*3+2];acc[k*4+3]++}
    for(let k=0;k<colors;k++)if(acc[k*4+3]){C[k*3]=acc[k*4]/acc[k*4+3];C[k*3+1]=acc[k*4+1]/acc[k*4+3];C[k*3+2]=acc[k*4+2]/acc[k*4+3]}}
  /* keep every color clearly different: merge any two colors closer than minD */
  {const cnt=new Float64Array(colors);for(let j=0;j<S;j++)cnt[near(smp[j])]++;
   for(;;){let ba=-1,bb=-1,bd=minD*minD;
     for(let a=0;a<colors;a++)if(alive[a])for(let b=a+1;b<colors;b++)if(alive[b]){const x=C[a*3]-C[b*3],y=C[a*3+1]-C[b*3+1],z=C[a*3+2]-C[b*3+2],v=x*x+y*y+z*z;if(v<bd){bd=v;ba=a;bb=b}}
     if(ba<0)break;const wa=cnt[ba]||1,wb=cnt[bb]||1;
     for(let t=0;t<3;t++)C[ba*3+t]=(C[ba*3+t]*wa+C[bb*3+t]*wb)/(wa+wb);cnt[ba]=wa+wb;alive[bb]=0}}
  let lab=new Int16Array(N);for(let i=0;i<N;i++)lab[i]=near(i);
  for(let pass=0;pass<2;pass++){const nl=new Int16Array(N),cnt=new Int32Array(colors);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;let b=lab[i],bc=0;const seen=[];
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=W||yy>=H)continue;const v=lab[yy*W+xx];if(!cnt[v])seen.push(v);cnt[v]++}
      for(const v of seen){if(cnt[v]>bc||(cnt[v]===bc&&v===lab[i])){bc=cnt[v];b=v}}
      if(cnt[lab[i]]===bc)b=lab[i];for(const v of seen)cnt[v]=0;nl[i]=b}
    lab=nl}
  for(let it=0;it<14;it++){
    const {comp,area,k}=cc(lab),D=dt(comp),md=new Float32Array(k);
    for(let i=0;i<N;i++)if(D[i]>md[comp[i]])md[comp[i]]=D[i];
    const bad=[];for(let c=0;c<k;c++)if(area[c]<mina||md[c]<thin)bad.push(c);
    if(!bad.length)break;
    bad.sort((a,b)=>area[a]-area[b]);
    const {start,pix}=lists(comp,k),votes=new Float32Array(colors);
    for(const c of bad){votes.fill(0);const L0=lab[pix[start[c]]];
      for(let j=start[c];j<start[c+1];j++){const i=pix[j],x=i%W;
        for(const t of [x>0?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(t>=0&&t<N&&comp[t]!==c&&lab[t]!==L0)votes[lab[t]]++}
      let b=-1,bv=0;for(let l=0;l<colors;l++)if(votes[l]>bv){bv=votes[l];b=l}
      if(b>=0)for(let j=start[c];j<start[c+1];j++)lab[pix[j]]=b}
  }
  const base=cc(lab),{comp,k}=split(base.comp,base.k,base.area,space);
  const {start,pix}=lists(comp,k);
  const sum=new Float64Array(colors*4);for(let i=0;i<N;i++){const l=lab[i];sum[l*4]+=d[i*4];sum[l*4+1]+=d[i*4+1];sum[l*4+2]+=d[i*4+2];sum[l*4+3]++}
  let used=[...new Set(Array.from({length:k},(_,c)=>lab[pix[start[c]]]))];
  /* final check on the real paint colors: any two still too close become one color */
  {const col=l=>oklab(...[0,1,2].map(j=>sum[l*4+j]/sum[l*4+3]));
   for(;;){let ba=-1,bb=-1,bd=minF;
     for(let a=0;a<used.length;a++){const A=col(used[a]);for(let b=a+1;b<used.length;b++){const B=col(used[b]),v=Math.hypot(A[0]-B[0],(A[1]-B[1])*1.4,(A[2]-B[2])*1.4);if(v<bd){bd=v;ba=a;bb=b}}}
     if(ba<0)break;const la=used[ba],lb=used[bb];
     for(let i=0;i<N;i++)if(lab[i]===lb)lab[i]=la;for(let t=0;t<4;t++){sum[la*4+t]+=sum[lb*4+t];sum[lb*4+t]=0}
     used.splice(bb,1)}}
  const info=used.map(l=>{const rgb=[0,1,2].map(j=>Math.round(sum[l*4+j]/sum[l*4+3])),o=oklab(...rgb),ch=Math.hypot(o[1],o[2]);
    return {l,hex:'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join(''),key:ch<.03?100+o[0]:Math.round(((Math.atan2(o[2],o[1])+Math.PI*1.1)%(2*Math.PI))*6)+o[0]*.9}});
  info.sort((a,b)=>a.key-b.key);const map={};info.forEach((o,i)=>map[o.l]=i);
  const rc=Array.from({length:k},(_,c)=>map[lab[pix[start[c]]]]);
  const runs=[];let prev=comp[0],len=0;for(let i=0;i<N;i++){if(comp[i]===prev)len++;else{runs.push(prev,len);prev=comp[i];len=1}}runs.push(prev,len);
  let ck=k;for(let c=0;c<k;c++)ck=(ck*31+(start[c+1]-start[c])*(rc[c]+1))%1000000007;
  return {id:p.id,W,H,k,sig:'v3-'+k+'-'+ck,pal:info.map(o=>o.hex),rc,runs};
}

/* ---------- richer display colors ----------
   Kits keep their original palette; on screen each color gets more saturation
   and a little more contrast so it reads bolder. Saves are unaffected. */
function vivid(hex,sat=1.35,con=1.08){
  const [r,g,b]=hex2(hex).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
  let L=.2104542553*l+.793617785*m-.0040720468*s,A=1.9779984951*l-2.428592205*m+.4505937099*s,B=.0259040371*l+.7827717662*m-.808675766*s;
  L=Math.min(.99,Math.max(.03,.55+(L-.55)*con));
  const toRGB=k=>{const l_=(L+.3963377774*A*k+.2158037573*B*k)**3,m_=(L-.1055613458*A*k-.0638541728*B*k)**3,s_=(L-.0894841775*A*k-1.291485548*B*k)**3;
    return [4.0767416621*l_-3.3077115913*m_+.2309699292*s_,-1.2684380046*l_+2.6097574011*m_-.3413193965*s_,-.0041960863*l_-.7034186147*m_+1.707614701*s_]};
  let k=sat,c=toRGB(k);while(k>1&&c.some(v=>v<-.002||v>1.002)){k-=.05;c=toRGB(k)}
  return '#'+c.map(v=>{v=Math.min(1,Math.max(0,v));v=v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055;return Math.round(v*255).toString(16).padStart(2,'0')}).join('');
}
