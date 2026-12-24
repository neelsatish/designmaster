import{Core}from'./deck-core.js';
const $=s=>document.querySelector(s),st=$('#st'),cv=$('#c'),step=location.search.includes('step'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const gl=cv.getContext('webgl2',{antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:step});
const LT=['sun','sky','lamp','pend','wash','amp'],clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,ease=x=>{x=clamp(x);return x*x*(3-2*x)},soft=x=>1-(1-clamp(x))**3,TAU=Math.PI*2;
const[S,recs]=await Promise.all(['scene.json','records.json'].map(f=>fetch(f).then(r=>r.json())));
// ---------- small matrix and rotation kit. World is z up, in metres, as in Blender
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const app=(m,p,w=1)=>[0,1,2].map(r=>m[r]*p[0]+m[4+r]*p[1]+m[8+r]*p[2]+m[12+r]*w);
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qa=(x,y,z,a)=>[x*Math.sin(a/2),y*Math.sin(a/2),z*Math.sin(a/2),Math.cos(a/2)];
const qs=(a,b,k)=>{let d=a.reduce((s,v,i)=>s+v*b[i],0),s=1;if(d<0){d=-d;s=-1}let A=1-k,B=k*s;if(d<.9995){const t=Math.acos(d);A=Math.sin((1-k)*t)/Math.sin(t);B=s*Math.sin(k*t)/Math.sin(t)}const o=a.map((v,i)=>v*A+b[i]*B),l=Math.hypot(...o);return o.map(v=>v/l)};
const pose=(p,q)=>{const[x,y,z,w]=q;return new Float32Array([1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w),0,2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w),0,2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y),0,...p,1])};
const qmat=m=>{const t=m[0]+m[5]+m[10];if(t>0){const s=2*Math.sqrt(t+1);return[(m[6]-m[9])/s,(m[8]-m[2])/s,(m[1]-m[4])/s,s/4]}if(m[0]>m[5]&&m[0]>m[10]){const s=2*Math.sqrt(1+m[0]-m[5]-m[10]);return[s/4,(m[1]+m[4])/s,(m[8]+m[2])/s,(m[6]-m[9])/s]}if(m[5]>m[10]){const s=2*Math.sqrt(1+m[5]-m[0]-m[10]);return[(m[1]+m[4])/s,s/4,(m[6]+m[9])/s,(m[8]-m[2])/s]}const s=2*Math.sqrt(1+m[10]-m[0]-m[5]);return[(m[8]+m[2])/s,(m[6]+m[9])/s,s/4,(m[1]-m[4])/s]};
const lerp3=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k)),CAM=S.cam;for(const k in CAM){CAM[k].q=qmat(CAM[k].v)}
const inCam=(c,p,q)=>({p:app(CAM[c].v,p),q:qm(CAM[c].q,q)});
const slot=f=>{const c=lerp3(f[0],f[2],.5),up=f[3].map((v,i)=>v-f[0][i]);return{p:c,q:qa(1,0,0,-Math.atan2(up[1],up[2]))}};
const[SX,SY,LZ]=S.spin,[AX,AY,AZ]=S.pivot,CW=.312;
// ---------- shaders
const COMMON=`#version 300 es
precision highp float;precision highp sampler2DArray;out vec4 O;uniform sampler2D P0,P1,P2,P3,P4,P5;uniform vec3 C[6];uniform float ex,al;uniform vec4 vw;uniform vec2 res;
vec3 d8(vec3 c){c*=c;return c/(1.004-c);}
vec3 lim(vec3 c,float k){return c*min(1.,k/max(max(c.r,max(c.g,c.b)),1e-4));}
vec3 plate(vec2 v){return d8(textureLod(P0,v,0.).rgb)*C[0]+d8(textureLod(P1,v,0.).rgb)*C[1]+lim(d8(textureLod(P2,v,0.).rgb),2.2)*C[2]+lim(d8(textureLod(P3,v,0.).rgb),6.)*C[3]+d8(textureLod(P4,v,0.).rgb)*C[4]+d8(textureLod(P5,v,0.).rgb)*C[5];}
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 at(){return vw.xy+vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/res*vw.zw;}
vec4 fin(vec3 c,float a){c*=ex;vec2 s=gl_FragCoord.xy/res-.5;c*=1.-.45*dot(s,s);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));return vec4((c+(h1(gl_FragCoord.xy)-.5)/200.)*a,a);}
`;
const FP=COMMON+`uniform sampler2D mt;uniform vec4 mr;uniform float mk,thump;uniform vec4 cone[2];uniform float asp;
void main(){vec2 v=at();
 for(int i=0;i<2;i++){vec2 d=(v-cone[i].xy)/cone[i].zw;float l=length(d);if(l<1.)v=cone[i].xy+(v-cone[i].xy)*(1.-thump*smoothstep(1.,.78,l));}
 vec3 c=plate(v);
 vec2 q=(v-mr.xy)/(mr.zw-mr.xy);
 if(mk>0.&&q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){vec3 m=vec3(0.);for(int i=0;i<6;i++){vec2 o=(clamp(q,.002,.998)+vec2(i%2,i/2))/vec2(2.,3.);m+=d8(textureLod(mt,o,0.).rgb)*C[i];}c=mix(c,m,mk);}
 O=fin(c,al);}`;
const VM=`#version 300 es
layout(location=0)in vec3 a;layout(location=1)in vec3 n;layout(location=2)in vec4 m;uniform mat4 M,V,Pm;uniform vec4 vw;uniform vec4 flat_;out vec3 vN,vE,vL,vW;out vec4 vM;
void main(){vL=a;vM=m;vec4 w=M*vec4(a,1.);
 if(flat_.w>0.){float r=length(w.xy-vec2(${SX},${SY}));float z=flat_.w>1.5?2.*${S.vinylZ}-w.z:(r<${S.disc}?${S.vinylZ+.0003}:${S.plate+.0004});if(flat_.w<1.5)w.xy+=flat_.xy*(w.z-z);w.z=z;}
 vW=w.xyz;vec4 e=V*w;vE=e.xyz;vN=mat3(V)*mat3(M)*n;vec4 c=Pm*e;gl_Position=vec4((c.x+c.w)/vw.z-(2.*vw.x/vw.z+1.)*c.w,c.y/vw.w+c.w*(1.-1./vw.w+2.*vw.y/vw.w),c.z,c.w);}`;
const FM=COMMON+`in vec3 vN,vE,vL;in vec4 vM;uniform int mode;uniform sampler2D tx;uniform sampler2DArray env;uniform mat3 Ri;uniform float ke,spin,lab;uniform vec4 col;uniform float mir;in vec3 vW;
vec3 E(vec3 d,float l){vec2 u=vec2(.5+atan(d.x,d.y)/6.28318,.5-asin(clamp(d.z,-1.,1.))/3.14159);vec3 c=vec3(0.);for(int i=0;i<6;i++)c+=min(textureLod(env,vec3(u,i),l).rgb,vec3(14.))*C[i];return c;}
vec3 srgb(vec3 c){return pow(c,vec3(2.2));}
void main(){vec2 v=at();vec3 N=normalize(vN),I=normalize(vE);if(dot(N,I)>0.)N=-N;vec3 Nw=Ri*N,Rw=Ri*reflect(I,N);float fr=pow(1.-max(0.,-dot(N,I)),5.);
 if(mode==0){ // a sleeve: standing in the picture it takes the light that was rendered there, in the hand the light of the room
  bool f=vM.x>.5;vec3 A=f?srgb(texture(tx,vM.yz).rgb):vec3(.62,.60,.56);vec3 p=ke<1.?plate(v)/.8:vec3(0.);vec3 h=E(Nw,5.)*1.5+E(vec3(0.,-.6,.8),7.)*1.3;h=mix(h,vec3(dot(h,vec3(.3,.55,.15))),.35);vec3 c=A*mix(p,h,ke);if(ke>0.)c+=ke*(.035+.5*fr)*E(Rw,2.5);O=fin(c,al);return;}
 if(mode==1){ // a record: the label turns, the shine stays where the light is
  float r=length(vL.xy);if(r>${S.disc})discard;float a=atan(vL.y,vL.x);vec2 p=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*vL.xy;
  float e=smoothstep(${S.disc},${S.disc}-fwidth(r)*1.5,r);bool L=r<.0508;vec3 A=srgb(texture(tx,.5+vec2(p.x,-p.y)/.1).rgb);
  float g=fract(r*90.);float band=smoothstep(.0,.06,g)*smoothstep(1.,.94,g);
  if(ke>0.){vec3 c;if(L&&r>.0037)c=A*(E(Nw,5.)*1.1);else{c=vec3(.004)*E(Nw,5.);float s=pow(abs(sin(a+1.1)),28.)+.6*pow(abs(sin(a-.5)),40.);c+=E(Rw,3.)*(.05+.6*fr)+E(vec3(-.6,-.3,.74),4.)*s*.16*(.7+.3*band);}O=fin(c,al*e);return;}
  vec3 q=plate(v);if(L){O=fin(q/.8*A,al);return;}
  vec2 k=floor(p*900.);float du=step(.9988,h1(k))+.35*step(.996,h1(floor(vec2(atan(p.y,p.x)*40.,r*1400.))));float sh=.5+.5*sin(atan(p.y,p.x)*3.+r*40.);O=fin(q*(1.6*du+.10*sh)+.015*du*q,al*(du*.5));O=vec4(q*ex*(du*.9+.08*sh)*al,0.);return;}
 if(mode==2){ // the arm
  if(mir>0.&&length(vW.xy-vec2(${SX},${SY}))>${S.disc})discard;vec3 A=vM.rgb;float ro=vM.w;bool me=ro>1.;if(me)ro-=2.;vec3 c=me?A*mix(E(Rw,ro*7.),E(Nw,5.),.12):A*E(Nw,4.5)+(.04+.6*fr)*E(Rw,ro*6.);O=fin(c,al);return;}
 if(mode==4){float r=length(vL.xy)/${S.disc};O=vec4(0.,0.,0.,col.a*smoothstep(1.,.55,r));return;}
 if(mode==5){vec3 A=srgb(texture(tx,vM.yz).rgb);O=fin(A*col.rgb*1.1/ex,al);return;}
 O=vec4(fin(col.rgb*plate(v),1.).rgb*col.a,col.a);}`;
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o};
const prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))console.error(gl.getProgramInfoLog(p));gl.useProgram(p);const U=new Proxy({},{get:(o,k)=>k in o?o[k]:o[k]=gl.getUniformLocation(p,k)});for(let i=0;i<6;i++)gl.uniform1i(U['P'+i],i);gl.uniform1i(U.mt,6);gl.uniform1i(U.env,7);gl.uniform1i(U.tx,8);return{p,U}};
const PP=prog(`#version 300 es
layout(location=0)in vec3 a;void main(){gl_Position=vec4(a.xy,0.,1.);}`,FP),PM=prog(VM,FM);
// ---------- meshes: position, normal, four spare numbers
const mesh=(f)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW);[[0,3,0],[1,3,12],[2,4,24]].forEach(([i,n,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,40,o)});return{v,n:f.length/10}};
const tri=mesh(new Float32Array([-1,-1,0,0,0,1,0,0,0,0,3,-1,0,0,0,1,0,0,0,0,-1,3,0,0,0,1,0,0,0,0]));
const quad=(p,n,f)=>[0,1,2,0,2,3].flatMap(i=>[...p[i],...n,f,[0,1,1,0][i],[1,1,0,0][i],0]);
const h=CW/2,t2=.0016,sleeve=mesh(new Float32Array([...quad([[-h,-t2,-h],[h,-t2,-h],[h,-t2,h],[-h,-t2,h]],[0,-1,0],1),...quad([[h,t2,-h],[-h,t2,-h],[-h,t2,h],[h,t2,h]],[0,1,0],0),...quad([[-h,t2,-h],[-h,-t2,-h],[-h,-t2,h],[-h,t2,h]],[-1,0,0],0),...quad([[h,-t2,-h],[h,t2,-h],[h,t2,h],[h,-t2,h]],[1,0,0],0),...quad([[-h,-t2,h],[h,-t2,h],[h,t2,h],[-h,t2,h]],[0,0,1],0),...quad([[-h,t2,-h],[h,t2,-h],[h,-t2,-h],[-h,-t2,-h]],[0,0,-1],0)]));
const dR=S.disc*1.01,disc=mesh(new Float32Array(quad([[-dR,-dR,0],[dR,-dR,0],[dR,dR,0],[-dR,dR,0]],[0,0,1],1)));
const unit=mesh(new Float32Array(quad([[-1,0,0],[1,0,0],[1,0,1],[-1,0,1]],[0,-1,0],1)));
const ab=new Int16Array(Uint8Array.from(atob(S.arm),c=>c.charCodeAt(0)).buffer),af=new Float32Array(ab.length);for(let i=0;i<ab.length;i++)af[i]=ab[i]/(i%10<3?1e5:i%10<6?3e4:8e3);const arm=mesh(af);
// ---------- pictures
const small=Math.min(screen.width,screen.height)<700,img=(u)=>new Promise((ok,no)=>{const m=new Image;m.onload=()=>ok(m);m.onerror=()=>no(new Error('Could not load '+u));m.src=u});
const tex=(m,mip,wrap)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,m);if(mip)gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);for(const w of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,w,gl.CLAMP_TO_EDGE);const an=mip&&gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameteri(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,8);return t};
const fit=m=>{if(!small)return m;const c=document.createElement('canvas');c.width=1600;c.height=900;c.getContext('2d').drawImage(m,0,0,1600,900);return c};
const PL={room:[],deck:[]};let matT,ready=false;gl.activeTexture(gl.TEXTURE15);
const plates=v=>Promise.all(LT.map(async(l,i)=>{const m=fit(await img(`plates/${v}_${l}.jpg`));gl.activeTexture(gl.TEXTURE15);PL[v][i]=tex(m)}));
{const m=await img('plates/env.png'),c=document.createElement('canvas');c.width=256;c.height=768;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(m,0,0);const t=gl.createTexture();gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);
 let lv=LT.map((_,i)=>{const d=x.getImageData(0,i*128,256,128).data,f=new Float32Array(256*128*4);for(let k=0;k<f.length;k+=4){for(let j=0;j<3;j++){const q=(d[k+j]/255)**2;f[k+j]=q/(1.004-q)}f[k+3]=1}return f}),w=256,hh=128,l=0;
 while(1){const all=new Float32Array(w*hh*24);lv.forEach((f,i)=>all.set(f,i*w*hh*4));gl.texImage3D(gl.TEXTURE_2D_ARRAY,l++,gl.RGBA16F,w,hh,6,0,gl.RGBA,gl.FLOAT,all);if(w===1&&hh===1)break;const W=Math.max(1,w>>1),H=Math.max(1,hh>>1);lv=lv.map(f=>{const o=new Float32Array(W*H*4);for(let y=0;y<H;y++)for(let X=0;X<W;X++)for(let j=0;j<4;j++){const q=(a,b)=>f[(Math.min(b,hh-1)*w+Math.min(a,w-1))*4+j];o[(y*W+X)*4+j]=(q(2*X,2*y)+q(2*X+1,2*y)+q(2*X,2*y+1)+q(2*X+1,2*y+1))/4}return o});w=W;hh=H}
 gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}
// ---------- sleeves and labels. A record without a cover gets a white sleeve with its name in marker pen
await Promise.race([document.fonts.load('60px "Permanent Marker"'),new Promise(r=>setTimeout(r,1500))]).catch(()=>{});
const canvas=(w,f)=>{const c=document.createElement('canvas');c.width=c.height=w;f(c.getContext('2d'),w);return c};
const pen=(x,s,cx,cy,w,px,lh=1.05)=>{x.textAlign='center';x.textBaseline='middle';let L;for(;px>16;px-=4){x.font=`${px}px "Permanent Marker",cursive`;L=[''];for(const q of s.split(/\s+/)){const n=(L.at(-1)+' '+q).trim();if(x.measureText(n).width>w&&L.at(-1))L.push(q);else L[L.length-1]=n}if(L.length*px*lh<w&&L.every(l=>x.measureText(l).width<=w))break}L.forEach((l,i)=>x.fillText(l,cx,cy+(i-(L.length-1)/2)*px*lh))};
const paper=(x,w,c)=>{x.fillStyle=c;x.fillRect(0,0,w,w);for(let i=0;i<w*8;i++){x.fillStyle=`rgba(${Math.random()<.5?'0,0,0':'255,255,255'},.035)`;x.fillRect(Math.random()*w,Math.random()*w,2,2)}x.strokeStyle='rgba(0,0,0,.05)';x.lineWidth=3;x.beginPath();x.arc(w/2,w/2,w*.475,0,TAU);x.stroke()};
const white=s=>canvas(768,(x,w)=>{paper(x,w,'#e9e4d8');x.fillStyle='#1b1a1d';x.save();x.translate(w/2,w/2);x.rotate(-.05);pen(x,s,0,0,w*.76,130);x.restore()});
const kraft=tex(canvas(512,(x,w)=>paper(x,w,'#9a7650')),1),blank=tex(white('Your track goes here'),1);
// the meter face, drawn to the same centre the needle swings from
const dial=tex((()=>{const c=document.createElement('canvas');c.width=1040;c.height=600;const x=c.getContext('2d'),cx=520,cy=720,g=x.createRadialGradient(520,560,40,520,300,640);g.addColorStop(0,'#fffdf4');g.addColorStop(1,'#cdbf9e');x.fillStyle=g;x.fillRect(0,0,1040,600);const an=k=>-.74+1.52*k-Math.PI/2,R=500;x.lineCap='butt';
 [['#1b1713',0,.72],['#c22a16',.72,1]].forEach(([k,a,b])=>{x.strokeStyle=k;x.lineWidth=k==='#1b1713'?5:16;x.beginPath();x.arc(cx,cy,R,an(a),an(b));x.stroke()});
 [[-20,0],[-10,.24],[-7,.36],[-5,.47],[-3,.58],[0,.72],[1,.79],[2,.88],[3,1]].forEach(([n,k])=>{const a=an(k),C=Math.cos(a),D=Math.sin(a);x.strokeStyle=x.fillStyle=n>0?'#c22a16':'#1b1713';x.lineWidth=6;x.beginPath();x.moveTo(cx+R*C,cy+R*D);x.lineTo(cx+(R+34)*C,cy+(R+34)*D);x.stroke();x.font='600 44px "Hanken Grotesk",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(Math.abs(n),cx+(R+68)*C,cy+(R+68)*D)});
 x.fillStyle='#1b1713';x.font='600 64px "Hanken Grotesk",sans-serif';x.fillText('VU',cx,430);return c})(),1);
const palette=m=>{const c=canvas(40,(x,w)=>x.drawImage(m,0,0,w,w)),d=c.getContext('2d').getImageData(0,0,40,40).data,B=Array.from({length:18},()=>[0,0,0,0]);
 for(let i=0;i<d.length;i+=4){const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255,M=Math.max(r,g,b),n=Math.min(r,g,b),s=M?(M-n)/M:0;if(s<.28||M<.15)continue;let u=M===r?(g-b)/(M-n):M===g?2+(b-r)/(M-n):4+(r-g)/(M-n);const k=B[Math.floor(((u+6)%6)*3)%18],w=s*s*M;k[0]+=w;k[1]+=r*w;k[2]+=g*w;k[3]+=b*w}
 const near=(a,b)=>Math.min(Math.abs(a-b),18-Math.abs(a-b)),o=B.map((b,i)=>[b[0],i]).sort((a,b)=>b[0]-a[0]),A=o[0],Q=o.find(q=>near(q[1],A[1])>2&&q[0]>A[0]*.05)||A;if(A[0]<4)return null;
 return[A,Q].map(([,i])=>{const b=B[i],c=b.slice(1).map(v=>(v/b[0])**2.2),M=Math.max(...c),l=c.map(v=>(v/M)**1.15),Y=l[0]*.3+l[1]*.55+l[2]*.15;return l.map(v=>v*.62/(Y*.7+.18))})};
const dress=(r,m)=>{r.t=tex(m,1);r.pal=palette(m);const im=m;r.lab=tex(canvas(512,(x,w)=>{x.drawImage(im,0,0,w,w);const g=(a,c)=>{x.strokeStyle=c;x.lineWidth=2;x.beginPath();x.arc(w/2,w/2,a,0,TAU);x.stroke()};g(w*.485,'rgba(0,0,0,.35)');g(w*.17,'rgba(0,0,0,.18)');x.fillStyle='#0c0a0a';x.beginPath();x.arc(w/2,w/2,w*.036,0,TAU);x.fill()}),1)};
await Promise.all([plates('room'),...recs.map(async r=>dress(r,(r.cover&&await img(r.cover).catch(()=>0))||white(r.title)))]);
plates('deck').then(async()=>{const m=await img('plates/mat.jpg');gl.activeTexture(gl.TEXTURE6);matT=tex(m);ready=true});
// ---------- sound
let ac,node,port,gain,anL,anR,buf=new Float32Array(1024),fd=new Uint8Array(128),rep={pos:0,v:0,ended:false};
async function sound(){if(ac)return ac.resume();ac=new(window.AudioContext||webkitAudioContext)();
 const spl=ac.createChannelSplitter(2);anL=ac.createAnalyser();anR=ac.createAnalyser();anL.fftSize=anR.fftSize=1024;anL.smoothingTimeConstant=.5;
 try{await ac.audioWorklet.addModule('deck-worklet.js');node=new AudioWorkletNode(ac,'deck',{numberOfInputs:0,outputChannelCount:[2]});port=m=>node.port.postMessage(m);node.port.onmessage=e=>{rep=e.data}}
 catch{const c=new Core(ac.sampleRate);node=ac.createScriptProcessor(1024,0,2);node.onaudioprocess=e=>{c.run(e.outputBuffer.getChannelData(0),e.outputBuffer.getChannelData(1));rep={pos:c.pos,v:c.v/c.ratio,ended:c.ended}};port=m=>c.set(m)}
 node.connect(ac.destination);node.connect(spl);spl.connect(anL,0);spl.connect(anR,1);port({vol:vol*vol})}
const load=r=>r.buf??=(r.file?r.file.arrayBuffer():fetch(r.audio).then(q=>{if(!q.ok)throw Error(q.status);return q.arrayBuffer()})).then(b=>ac.decodeAudioData(b)).catch(()=>{r.buf=null;r.bad=true;say();return null});
let cur=7,prev=7,loaded=null,dur=0,play=false,speed=1,pitch=0,vol=.8,rate=44100;
const motor=()=>play?speed*(1+pitch*.12):0;
async function put(r){await sound();const b=await load(r);if(!b||recs[cur]!==r)return;const L=b.getChannelData(0).slice(),R=b.numberOfChannels>1?b.getChannelData(1).slice():null;port({L,R,rate:b.sampleRate,loop:!!r.loop,down:false});dur=b.length;rate=b.sampleRate;rep.pos=0;rep.ended=false;loaded=r;say()}
// ---------- state
const RAMP=[[-1,[.25,.55,1.9]],[-.6,[.62,.95,1.5]],[-.3,[1,.92,.82]],[0,[1,.66,.38]],[.3,[1.25,.34,.06]],[.55,[1.4,.10,.16]],[.8,[1.15,.12,.95]],[1,[.55,.14,1.7]]];
const ramp=x=>{for(let i=1;i<RAMP.length;i++)if(x<=RAMP[i][0]){const[a,A]=RAMP[i-1],[b,B]=RAMP[i],k=(x-a)/(b-a);return A.map((v,j)=>v+(B[j]-v)*k)}return RAMP.at(-1)[1]};
const WARM=[1,.66,.38],L={day:1,lamp:.62,pend:.3,wash:.6},hue={lamp:0,pend:0,wash:0},now={day:1,lamp:0,pend:0,wash:0,amp:0},mem={lamp:.7,pend:.6,wash:.7},col={lamp:WARM,pend:WARM,wash:WARM},cc={lamp:[...WARM],pend:[...WARM],wash:[...WARM]};
// day, evening, night: sun strength and colour, then sky
const DAY=[[1.5,[1,.93,.82],1.35,[.86,.95,1.1]],[1.35,[1.25,.68,.34],.34,[.72,.66,.95]],[0,[1,.5,.2],.075,[.35,.5,1.3]]];
const daylight=d=>{const i=Math.min(1,Math.floor(d)),k=d-i,a=DAY[i],b=DAY[i+1];return{sun:lerp3(a[1],b[1],k).map(v=>v*mix(a[0],b[0],k)),sky:lerp3(a[3],b[3],k).map(v=>v*mix(a[2],b[2],k))}};
let view='room',fade=null,seq=null,page=0,t=0,ex=1,spin=0,phi=.056,lift=0,seek=null,hand=null,thump=0,vu=[0,0],vv=[0,0],hov=-1,tilt=Array(10).fill(0),pan={room:.5,deck:.36};
// where the arm points for a place in the song, from the lengths of a real one
const D=Math.hypot(AX-SX,AY-SY),A0=Math.atan2(AX-SX,AY-SY),AL=S.armL,REST=.056;
const atR=r=>Math.acos((AL*AL+D*D-r*r)/(2*AL*D))-A0,OUT=atR(.1455),IN=atR(.060),armAt=k=>mix(OUT,IN,k);
// ---------- layout
let VW=1,VH=1,base={},vr={};const A=16/9;
function lay(){VW=innerWidth;const tall=VW<innerHeight;VH=tall?Math.min(innerHeight-$('#ui').offsetHeight+4,VW*1.75):innerHeight;st.style.height=VH+'px';const a=VW/VH;
 for(const v of['room','deck']){if(a>A){const h=A/a;base[v]=[0,(1-h)*(v==='room'?.62:.55),1,h]}else{const w=a/A;base[v]=[clamp(pan[v]-w/2,0,1-w),0,w,1];pan[v]=base[v][0]+w/2}}
 const k=Math.min(devicePixelRatio||1,2),W=Math.round(VW*k),H=Math.round(VH*k);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}spots()}
const zoom=(r,f,z)=>{const w=r[2]/z,h=r[3]/z;return[clamp(mix(r[0],f[0]-w/2,1-1/z),0,1-w),clamp(mix(r[1],f[1]-h/2,1-1/z),0,1-h),w,h]};
const uv=(v,p)=>{const e=app(CAM[v].v,p),P=CAM[v].p,w=-e[2];return[((P[0]*e[0]+P[8]*e[2])/w+1)/2,(1-(P[5]*e[1]+P[9]*e[2])/w)/2]};
const px=(v,p)=>{const q=uv(v,p),r=base[v];return[(q[0]-r[0])/r[2]*VW,(q[1]-r[1])/r[3]*VH]};
const ring=(c,r,n=[1,1,0])=>[0,1,2,3,4,5,6,7].map(i=>{const a=i*Math.PI/4;return n[2]?[c[0]+r*Math.cos(a),c[1],c[2]+r*Math.sin(a)]:[c[0]+r*Math.cos(a),c[1]+r*Math.sin(a),c[2]]});
// ---------- things to take hold of
const mm=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`,rec=i=>recs[page*10+i],pc=v=>v>.01?Math.round(v*100)+'%':'Off',TOD=()=>['Day','Evening','Night'][Math.round(L.day)];
const lampSpot=(k,n,pts)=>({v:'room',n,pts,hue:k,val:()=>pc(L[k]),get:()=>L[k],set:x=>{L[k]=x},tap:()=>{if(L[k]>.01){mem[k]=L[k];L[k]=0}else L[k]=mem[k]||.7}});
const SP=[...S.cards.map((c,i)=>({v:'room',i,pts:c,nm:()=>rec(i)?.title??'Add a track',tap:()=>rec(i)?choose(page*10+i):$('#file').click()})),
 {v:'room',nm:()=>recs[cur].title,n:'Turntable',pts:[[-.53,-.44,.66],[-.07,-.44,.66],[-.53,-.08,.78],[-.07,-.08,.78]],val:()=>play?'Playing':'Stopped',tap:()=>{go('deck');if(!play)toggle(true)}},
 lampSpot('lamp','Table lamp',[[.80,-.25,.66],[1.06,-.25,.98]]),lampSpot('pend','Ceiling lamp',[[1.46,-.66,1.60],[1.86,-.66,1.80]]),lampSpot('wash','Shelf lights',[[-1.0,-.05,.985],[1.0,-.05,1.085]]),
 {v:'room',n:'Daylight',w:1,pts:[[-2.05,-.05,1.0],[-1.31,-.05,2.0]],val:TOD,get:()=>1-L.day/2,set:x=>{L.day=clamp((1-x)*2,0,2)},tap:()=>{L.day=(Math.round(L.day)+1)%3}},
 ...S.cones.map(([c,r],i)=>({v:'room',n:i?'Right speaker, volume':'Left speaker, volume',sn:'Volume',pts:[[c[0]-.16,c[1],c[2]-.16],[c[0]+.16,c[1],c[2]+.42]],val:()=>pc(vol),get:()=>vol,set:x=>{vol=x;port?.({vol:x*x})},tap(){}})),
 {v:'deck',n:'Record',g:1,pts:ring([SX,SY,LZ],S.disc)},
 {v:'deck',nm:()=>play?'Stop':'Start',n:'Start and stop',pts:ring(S.start,.021),tap:()=>toggle()},
 ...S.speed.map((p,i)=>({v:'deck',n:i?'45 speed':'33 speed',pts:[[p[0]-.015,p[1]-.009,p[2]],[p[0]+.015,p[1]+.009,p[2]]],val:()=>(speed>1)==!!i?'On':'',tap:()=>{speed=i?1.35:1}})),
 {v:'deck',n:'Pitch',pts:[[S.pitch[0]-.016,S.pitch[1]-.062,S.pitch[2]],[S.pitch[0]+.016,S.pitch[1]+.062,S.pitch[2]]],val:()=>(pitch>=0?'+':'−')+Math.abs(pitch*12).toFixed(1)+'%',get:()=>(pitch+1)/2,set:x=>{pitch=Math.abs(x*2-1)<.06?0:x*2-1},tap:()=>{pitch=0}},
 {v:'deck',n:'Arm',arm:1,w:1,pts:[],val:()=>seek!==null?mm(seek*dur/rate):'Drag to move the needle'},
 {v:'deck',n:'Back to the records',pts:S.stand,tap:()=>go('room')}];
const tag=$('#tag');let hold=null,over=null;
const rectOf=o=>{if(o.arm){const a=pose([AX,AY,AZ],qa(0,0,1,phi));o.pts=[[-.03,-.25,0],[.03,-.25,0],[-.02,-.12,0],[.02,-.12,0]].map(p=>app(a,p))}const q=o.pts.map(p=>px(o.v,p)),x=q.map(p=>p[0]),y=q.map(p=>p[1]);let r=[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)];const gx=Math.max(0,40-(r[2]-r[0]))/2,gy=Math.max(0,40-(r[3]-r[1]))/2;return[r[0]-gx,r[1]-gy,r[2]+gx,r[3]+gy]};
function place(o){const r=rectOf(o);Object.assign(o.e.style,{left:r[0]+'px',top:r[1]+'px',width:r[2]-r[0]+'px',height:r[3]-r[1]+'px'});o.r=r}
function spots(){for(const o of SP){o.e.hidden=o.v!==view||!!seq;if(!o.e.hidden)place(o)}label()}
function label(){const o=hold?.o||over;tag.classList.toggle('on',!!o&&!seq&&o.v===view);if(!o||!o.r)return;const s=tag.children;s[1].textContent=o.nm?o.nm():o.sn||o.n;s[2].textContent=o.i>=0?(rec(o.i)?.note??''):o.val?.()??'';s[0].style.display=o.hue?'':'none';if(o.hue){const c=col[o.hue],m=Math.max(...c);s[0].style.background=`rgb(${c.map(v=>Math.round(255*(v/m)**.45))})`}
 const w=tag.offsetWidth,x=(o.r[0]+o.r[2])/2-w/2,y=o.r[1]<64?o.r[3]+10:o.r[1]-52;tag.style.transform=`translate(${clamp(x,8,VW-w-8)}px,${clamp(y,8,VH-48)}px)`}
const aria=()=>SP.forEach(o=>{const e=o.e;e.setAttribute('aria-label',o.i>=0?(rec(o.i)?`Play ${rec(o.i).title}`:'Add a track'):o.n==='Turntable'?`Turntable, ${recs[cur].title}`:o.n);if(o.get){e.setAttribute('aria-valuenow',Math.round(o.get()*100));e.setAttribute('aria-valuetext',o.val())}});
// the pointer as a place on the record
const onDeck=e=>{const r=base.deck,c=CAM.deck,u=r[0]+e.clientX/VW*r[2],w=r[1]+e.clientY/VH*r[3],d=[(u*2-1+c.p[8])/c.p[0],(1-w*2+c.p[9])/c.p[5],-1],m=c.v,D=[0,1,2].map(i=>m[i*4]*d[0]+m[i*4+1]*d[1]+m[i*4+2]*d[2]),k=(LZ-c.eye[2])/D[2];return[c.eye[0]+D[0]*k,c.eye[1]+D[1]*k]};
for(const o of SP){const slide=o.get||o.g||o.arm,e=document.createElement(slide?'div':'button');o.e=e;e.className='o'+(o.w?' w':'')+(o.g?' g':'');if(slide){e.tabIndex=o.g?-1:0;if(!o.g){e.setAttribute('role','slider');e.setAttribute('aria-valuemin',0);e.setAttribute('aria-valuemax',100)}else e.setAttribute('role','img')}st.append(e);
 e.onpointerenter=()=>{if(hold)return;over=o;hov=o.i??-1;label()};e.onpointerleave=()=>{if(over===o){over=null;hov=-1}label()};e.onfocus=()=>{if(e.matches(':focus-visible')){over=o;hov=o.i??-1;label()}};e.onblur=()=>{if(over===o){over=null;hov=-1;label()}};
 e.onpointerdown=v=>{v.stopPropagation();if(v.button)return;e.setPointerCapture(v.pointerId);hold={o,x:v.clientX,y:v.clientY,s:o.get?.(),q:o.hue&&hue[o.hue],p:pan[view],m:0};
  if(o.g){sound();const p=onDeck(v);hand={a:Math.atan2(p[1]-SY,p[0]-SX),pos:rep.pos,turn:0};port?.({hand:rep.pos})}
  label()};
 e.onpointermove=v=>{if(hold?.o!==o)return;const dx=v.clientX-hold.x,dy=v.clientY-hold.y;
  if(o.g&&hand){const p=onDeck(v),a=Math.atan2(p[1]-SY,p[0]-SX);let d=a-hand.a;d-=Math.round(d/TAU)*TAU;hand.a=a;spin+=d;hand.pos-=d/TAU*1.8*rate;if(!recs[cur].loop)hand.pos=clamp(hand.pos,0,dur);port?.({hand:hand.pos});return}
  if(!hold.m&&Math.hypot(dx,dy)<6)return;if(!hold.m)hold.m=Math.abs(dx)>Math.abs(dy)?'x':'y';
  if(o.arm){if(!dur)return;const p=onDeck(v),r=clamp(Math.hypot(p[0]-SX,p[1]-SY),.060,.1455),k=clamp((atR(r)-OUT)/(IN-OUT));seek=k;port?.({down:false});label();return}
  if(o.get){if(o.hue&&hold.m==='x'){hue[o.hue]=clamp(hold.q+dx/220,-1,1);col[o.hue]=ramp(hue[o.hue])}else o.set(clamp(hold.s+(o.w?dx/Math.max(260,VW*.25):-dy/200)));say();label()}
  else if(VW<VH){pan[view]=hold.p-dx/VW*base[view][2];lay()}};
 e.onpointerup=e.onpointercancel=v=>{if(hold?.o===o){if(o.g){hand=null;port?.({hand:null})}else if(o.arm){if(seek!==null){port?.({pos:seek*dur});rep.pos=seek*dur;seek=null;if(!play)toggle(true)}}else if(slide&&!hold.m&&v.type==='pointerup'){o.tap();say()}if(!slide&&hold.m)o.skip=1}hold=null;label()};
 if(!slide)e.onclick=()=>{if(o.skip){o.skip=0;return}o.tap();say();label()};
 e.onkeydown=v=>{if(!slide||o.g)return;const s={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1}[v.key];if(s){v.preventDefault();if(o.arm){if(dur){const k=clamp(rep.pos/dur+s*.05,0,.98);port({pos:k*dur});rep.pos=k*dur}}else if(o.hue&&/Left|Right/.test(v.key)){hue[o.hue]=clamp(hue[o.hue]+s*.1,-1,1);col[o.hue]=ramp(hue[o.hue])}else o.set(clamp(o.get()+s*(o.n==='Daylight'?.25:.1)));say();label()}else if((v.key==='Enter'||v.key===' ')&&o.tap){v.preventDefault();o.tap();say();label()}}}
let pd=null;st.onpointerdown=e=>{pd={x:e.clientX,p:pan[view]};st.setPointerCapture(e.pointerId)};st.onpointermove=e=>{if(pd&&VW<VH&&!seq){pan[view]=pd.p-(e.clientX-pd.x)/VW*base[view][2];lay()}};st.onpointerup=st.onpointercancel=()=>pd=null;
addEventListener('keydown',e=>{if(e.key==='Escape'&&view==='deck'&&!seq)go('room')});
// ---------- buttons and words
const BT=[['Day',()=>{L.day=0},'room',()=>L.day<.5],['Evening',()=>{L.day=1},'room',()=>L.day>=.5&&L.day<1.5],['Night',()=>{L.day=2},'room',()=>L.day>=1.5],['More records',()=>{page=(page+1)%Math.ceil((recs.length+1)/10)},'room',null,()=>recs.length>9],['Add a track',()=>$('#file').click(),'room'],['Back to the records',()=>go('room'),'deck'],[()=>play?'Stop':'Start',()=>toggle(),'deck'],['Next record',()=>choose((cur+1)%recs.length),'deck']].map(([n,f,v,on,show])=>{const b=document.createElement('button');b.onclick=()=>{f();say()};$('#bt').append(b);return{b,n,v,on,show}});
function say(){const r=recs[cur];$('#ti').textContent=r.title;const s=r===loaded&&dur?`${mm(rep.pos/rate)} of ${mm(dur/rate)}`:'';$('#sub').textContent=r.bad?'This track could not be read. Try an MP3 or WAV.':[r.note,play?(s||'Loading'):'Stopped'].filter(Boolean).join(', ');for(const{b,n,v,on,show}of BT){b.textContent=typeof n==='string'?n:n();b.hidden=v!==view||(show&&!show());b.disabled=!!seq;if(on)b.setAttribute('aria-pressed',on())}aria()}
// ---------- playing
async function toggle(on=!play){play=on;await sound();if(on&&loaded!==recs[cur])put(recs[cur]);if(on&&rep.ended){port({pos:0});rep.pos=0;rep.ended=false}wear(recs[cur]);say()}
const wear=r=>{const p=r.pal;if(!p){for(const k in col){col[k]=WARM;hue[k]=0}return}const w=p.map(c=>c.map((v,i)=>mix(v,[1,.88,.76][i],.27)));col.wash=w[0];col.lamp=w[1];col.pend=w[1];if(L.wash<.3)L.wash=.6;if(L.lamp<.2)L.lamp=.55};
function go(v){if(v===view||seq||!PL[v][5])return;fade={from:view,t:0};view=v;over=null;hov=-1;lay();say()}
function choose(i){if(seq||(i===cur&&view==='room')){if(!seq){go('deck');if(!play)toggle(true)}return}sound();prev=cur;cur=i;const s=i-page*10;seq={t:0,from:view,slot:view==='room'&&s>=0&&s<10?s:-1,swap:view==='deck',land:false};play=false;port?.({down:false});over=null;hov=-1;put(recs[i]);if(calm){seq=null;fade=view==='deck'?null:{from:view,t:0};view='deck';prev=cur;play=true;wear(recs[i])}lay();say()}
async function take(files){const F=[...files],au=F.filter(f=>/^audio|\.(mp3|wav|m4a|ogg|flac|aac)$/i.test(f.type||f.name)),im=F.filter(f=>f.type.startsWith('image'));let first=-1;
 for(const[i,f]of au.entries()){const stem=f.name.replace(/\.[^.]+$/,''),pic=im.find(q=>q.name.replace(/\.[^.]+$/,'')===stem)||im[i],r={title:stem.replace(/[_]+/g,' ').trim(),file:f,note:'Added just now'};let m=null;if(pic){const u=URL.createObjectURL(pic);m=await img(u).then(q=>canvas(1000,(x,w)=>{const s=Math.min(q.width,q.height);x.drawImage(q,(q.width-s)/2,(q.height-s)/2,s,s,0,0,w,w)})).catch(()=>null)}gl.activeTexture(gl.TEXTURE15);dress(r,m||white(r.title));recs.push(r);if(first<0)first=recs.length-1}
 if(first>=0){page=Math.floor(first/10);say();if(view==='room')choose(first)}}
$('#file').onchange=e=>{take(e.target.files);e.target.value=''};let dn=0;
addEventListener('dragenter',e=>{e.preventDefault();dn++;$('#drop').classList.add('on')});addEventListener('dragleave',()=>{if(--dn<=0)$('#drop').classList.remove('on')});addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();dn=0;$('#drop').classList.remove('on');take(e.dataTransfer.files)});
// ---------- drawing
const CC=new Float32Array(18);
const bind=(u,t)=>{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t)};
function common(q,v,r,a){gl.useProgram(q.p);gl.uniform3fv(q.U.C,CC);gl.uniform1f(q.U.ex,ex);gl.uniform1f(q.U.al,a);gl.uniform4fv(q.U.vw,r);gl.uniform2f(q.U.res,cv.width,cv.height)}
const FL=[0,0,0,0],ID=pose([0,0,0],[0,0,0,1]);
function draw(m,mode,M,V,o={}){const U=PM.U;gl.uniform1i(U.mode,mode);gl.uniformMatrix4fv(U.M,false,M);gl.uniformMatrix4fv(U.V,false,V);gl.uniform1f(U.ke,o.ke||0);gl.uniform1f(U.mir,o.mir||0);gl.uniform4fv(U.flat_,o.flat||FL);gl.uniform4fv(U.col,o.col||FL);gl.uniform1f(U.spin,o.spin||0);if(o.r)gl.uniform4fv(U.vw,o.r);if('al'in o)gl.uniform1f(U.al,o.al);if(o.t)bind(8,o.t);gl.bindVertexArray(m.v);if(mode===0)gl.enable(gl.CULL_FACE);gl.drawArrays(gl.TRIANGLES,0,m.n);gl.disable(gl.CULL_FACE)}
function scene(v,r,a,first){
 PL[v].forEach((t,i)=>bind(i,t));gl.disable(gl.DEPTH_TEST);common(PP,v,r,a);const U=PP.U,dk=v==='deck';
 gl.uniform1f(U.thump,dk?0:thump);if(!dk)gl.uniform4fv(U.cone,S.cones.flatMap(([c,R])=>{const p=uv(v,c),q=uv(v,[c[0]+R*.96,c[1],c[2]]);return[...p,Math.abs(q[0]-p[0]),Math.abs(q[0]-p[0])*A]}));
 const mk=dk&&seq&&matT?seq.mat??0:0;gl.uniform1f(U.mk,mk);if(dk){const m=CAM.deck.mat;gl.uniform4f(U.mr,m[0],1-m[3],m[1],1-m[2]);if(matT)bind(6,matT)}
 gl.bindVertexArray(tri.v);gl.drawArrays(gl.TRIANGLES,0,3);
 common(PM,v,r,a);const c=CAM[v],V=c.v;gl.uniformMatrix4fv(PM.U.Pm,false,c.p);gl.uniformMatrix3fv(PM.U.Ri,false,[V[0],V[4],V[8],V[1],V[5],V[9],V[2],V[6],V[10]]);
 // sleeves on the wall
 if(!dk)S.cards.forEach((f,i)=>{const R=rec(i),gone=R&&page*10+i===cur,s=slot(f),k=tilt[i];const q=qm(s.q,qa(1,0,0,.16*k)),up=app(pose([0,0,0],q),[0,0,h]),b=lerp3(f[0],f[1],.5);draw(sleeve,0,pose([b[0],b[1]-.006*k-.0003,b[2]].map((x,j)=>x+up[j]+(j===2?.012*k:0)),q),V,{t:gone?kraft:R?R.t:blank})});
 const s=slot(S.stand);draw(sleeve,0,pose([s.p[0],s.p[1]-.0005,s.p[2]],s.q),V,{t:recs[seq&&!seq.land?prev:cur].t});
 // the record, then the shadow, the mirror image and the arm itself
 if(mk<.99)draw(disc,1,pose([SX,SY,LZ+.0003],[0,0,0,1]),V,{al:a*(1-mk),t:recs[seq&&!seq.swap&&!dk?prev:cur].lab,spin:-spin});
 if(dk&&seq?.drop>0)draw(disc,4,pose([SX,SY,LZ],[0,0,0,1]),V,{col:[0,0,0,.6*seq.drop*mk]});
 gl.enable(gl.DEPTH_TEST);const am=mul(pose([AX,AY,AZ],qa(0,0,1,phi)),pose([0,0,0],qa(1,0,0,-.045*lift)));
 for(const[x,y]of[[.25,-.30],[.36,-.24],[.20,-.42],[.33,-.38],[.28,-.18]]){gl.clear(gl.DEPTH_BUFFER_BIT);draw(arm,3,am,V,{flat:[x,y,0,1],col:[0,0,0,.10]})}
 gl.clear(gl.DEPTH_BUFFER_BIT);if(dk&&mk<.5)draw(arm,2,am,V,{flat:[0,0,0,2],mir:1,al:.13*a});
 gl.clear(gl.DEPTH_BUFFER_BIT);draw(arm,2,am,V,{al:a});
 gl.disable(gl.DEPTH_TEST);
 for(let i=0;i<2;i++){const[x,y,z]=S.meters[i],g=.12+.95*now.amp;draw(unit,5,new Float32Array([.052,0,0,0,0,1,0,0,0,0,.060,0,x,y-.0004,z-.030,1]),V,{t:dial,al:a,col:[g,g*.80,g*.50,1]})}
 for(let i=0;i<2;i++){const[x,y,z]=S.meters[i],q=mix(-.74,.78,vu[i]),M=mul(pose([x,y-.0008,z-.042],qa(0,1,0,q)),new Float32Array([.00045,0,0,0,0,1,0,0,0,0,.0385,0,0,0,.0145,1]));draw(unit,3,M,V,{col:[.02,.015,.012,.95*a]})}
}
const poseMix=(a,b,k,arc=0)=>({p:lerp3(a.p,b.p,k).map((x,i)=>i===1?x+arc*Math.sin(Math.PI*k):x),q:qs(a.q,b.q,k)});
// a pose in front of the camera: how much of the frame's short side the sleeve fills
const held=(v,f,x=0,y=0,q=[0,0,0,1])=>{const c=CAM[v].p,r=base[v],hh=2/c[5]*r[3],ww=2/c[0]*r[2],d=CW/(f*Math.min(hh,ww)),cx=(r[0]+r[2]/2)*2-1,cy=1-(r[1]+r[3]/2)*2;return{p:[(cx+c[8])/c[0]*d+x*ww*d/2,(cy+c[9])/c[5]*d+y*hh*d/2,-d],q:qm(q,qa(1,0,0,-Math.PI/2))}};
function flight(v){ // the sleeve in the hand, and the record leaving it. Everything here is in the camera's own space
 const s=seq,T=s.t;let P,ke=1,dk=null;
 if(!s.swap){const f=slot(S.cards[s.slot]);const a=inCam('room',f.p,f.q),b=held('room',.62,0,.04,qm(qa(0,1,0,-.20*Math.sin(clamp(T/.9)*Math.PI)),qa(0,0,1,.02))),c=held('room',2.7);const k=ease(T/.8);P=T<1?poseMix(a,b,k,.05):poseMix(b,c,ease((T-1)/.5));ke=clamp(k*2.2);s.vk=k}
 else{const u=T-1.5,in_=u<0?poseMix(held('deck',.7,0,-2.4),held('deck',2.7),ease((T-.9)/.6)):null,e=slot(S.stand),stn=inCam('deck',e.p,e.q);
  const a=held('deck',2.7),b=held('deck',.66,-.22,.10,qa(0,1,0,.22));P=in_||(u<.75?poseMix(a,b,soft(u/.75)):poseMix(b,stn,ease((u-.95)/.75),.03));ke=1-ease((u-1.45)/.25);
  const D0={p:app(pose(P.p,P.q),[.315*ease((u-.25)/.55),0,0]),q:qm(P.q,qa(1,0,0,Math.PI/2))},top=inCam('deck',[SX,SY,LZ+.0004],[0,0,0,1]),ov=inCam('deck',[SX,SY-.02,LZ+.16],qa(1,0,0,.35));
  const m=u<1.35?poseMix(D0,ov,ease((u-.75)/.6)):poseMix(ov,top,ease((u-1.35)/.45));dk=u>.1?m:null;s.drop=ease((u-1.1)/.7);s.mat=u<1.8?1:1-ease((u-1.8)/.12);if(u>1.7)s.land=true}
 const c=CAM[v],full=s.swap?vr[v]:lerp3([...vr[v]],base[v],s.vk);gl.uniform1f(PM.U.al,1);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
 const D=()=>{if(dk&&s.mat>0)draw(disc,1,pose(dk.p,dk.q),ID,{ke:1,t:recs[cur].lab,r:full,spin:0,al:s.mat})},out=T>2.3;if(!out)D();
 if(!s.land)draw(sleeve,0,pose(P.p,P.q),ID,{ke,t:recs[cur].t,r:full,al:1});if(out){gl.clear(gl.DEPTH_BUFFER_BIT);D()}gl.disable(gl.DEPTH_TEST)}
function tick(dt){t+=dt;const e=1-Math.exp(-dt*4.5),e2=1-Math.exp(-dt*2.2);
 if(seq){seq.t+=dt;if(!ready&&seq.t>1.4)seq.t=1.4;if(!seq.swap&&seq.t>1.5){seq.swap=true;view='deck';pan.deck=uv('deck',[SX,SY,LZ])[0]+.02;lay()}if(seq.t>3){if(!seq.lit){seq.lit=1;play=true;wear(recs[cur]);say()}}if(seq.t>3.45){seq=null;prev=cur;lay();say()}}
 if(fade&&(fade.t+=dt/(calm?.3:.8))>=1)fade=null;
 // motor and arm
 const goal=seek!==null?armAt(seek):play&&loaded===recs[cur]&&!rep.ended&&!(seq&&seq.t<3)?armAt(dur?clamp(rep.pos/dur):0):REST,off=Math.abs(goal-phi)>.02||seek!==null;
 if(off&&lift<1){lift=Math.min(1,lift+dt*4)}else if(off){const s=dt*(seek!==null?6:.62);phi+=clamp(goal-phi,-s,s);if(seek===null&&Math.abs(goal-phi)<.0005)phi=goal;if(Math.abs(goal-phi)<=.02&&seek===null)phi=goal}else{phi=goal;lift=Math.max(0,lift-dt*2.2)}
 if(port){const dn=lift<.05&&!off&&goal!==REST&&!seq;if(dn!==tick.dn){tick.dn=dn;port({down:dn})}const m=motor();if(m!==tick.m){tick.m=m;port({target:m})}}
 if(rep.ended&&play&&!recs[cur].loop&&lift<.05&&goal===REST){play=false;say()}
 if(!hand)spin-=rep.v*dt*TAU/1.8;
 // what the room hears
 let lv=[0,0],bass=0;if(anL&&ac.state==='running'){[anL,anR].forEach((n,i)=>{n.getFloatTimeDomainData(buf);let s=0;for(const x of buf)s+=x*x;lv[i]=clamp((20*Math.log10(Math.sqrt(s/1024)/Math.max(.05,vol*vol)+1e-5)+34)/32)});anL.getByteFrequencyData(fd);bass=clamp(((fd[1]+fd[2]+fd[3])/765-.45)*1.9)*vol}
 lv.forEach((g,i)=>{vv[i]+=((g-vu[i])*170-vv[i]*19)*dt;vu[i]=clamp(vu[i]+vv[i]*dt,-.03,1.06)});thump+=((calm?0:bass*.075)-thump)*Math.min(1,dt*28);
 // light
 for(const k of['day','lamp','pend','wash'])now[k]+=(L[k]-now[k])*(k==='day'?e2:e);now.amp+=((play||rep.v>.05?1:.35)-now.amp)*e2;for(const k in cc)cc[k]=lerp3(cc[k],col[k],e2);
 const d=daylight(now.day),G=window.GAIN,pulse=1+(calm?0:thump*3.2),set=(i,c,g)=>c.forEach((v,j)=>CC[i*3+j]=v*g);
 set(0,d.sun,G.sun);set(1,d.sky,G.sky);set(2,cc.lamp,now.lamp**1.7*G.lamp);set(3,cc.pend,now.pend**1.7*G.pend);set(4,cc.wash,now.wash**1.7*G.wash*pulse);set(5,[1,.70,.36],now.amp*G.amp);
 const Y=[0,1,2,3,4].map(i=>CC[i*3]*.3+CC[i*3+1]*.55+CC[i*3+2]*.15),tot=Y[0]*.55+Y[1]+Y[2]*.7+Y[3]*.8+Y[4]*.75;ex+=(G.ex*(view==='deck'?.74:1)/(.30+tot*.80)-ex)*(1-Math.exp(-dt*3));
 for(let i=0;i<10;i++)tilt[i]+=((i===hov&&!seq?1:0)-tilt[i])*Math.min(1,dt*11);
 // draw
 gl.viewport(0,0,cv.width,cv.height);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 const f=uv('room',[SX,SY,LZ]),fd_=uv('deck',[SX,SY,LZ]);vr={room:base.room,deck:base.deck};
 if(seq&&!seq.swap)vr.room=zoom(base.room,f,1+.9*ease((seq.t-.5)/1.0)**1.5);if(seq?.swap&&seq.from==='room')vr.deck=zoom(base.deck,fd_,1+.22*(1-soft((seq.t-1.5)/1.3)));
 if(fade){const k=ease(fade.t),q=fade.from;vr.room=zoom(base.room,f,1+1.3*(q==='room'?k:1-k));vr.deck=zoom(base.deck,fd_,1+.18*(q==='deck'?k:1-k));scene(q,vr[q],1);if(PL[view][5])scene(view,vr[view],k)}
 else scene(view,vr[view],1);
 if(seq)flight(view);
 if(!seq&&!hold){const a=SP.find(o=>o.arm);if(view==='deck'&&!a.e.hidden)place(a)}
 if((tick.c=(tick.c||0)+dt)>.25){tick.c=0;if(play||over)say()}}
window.GAIN={sun:1.05,sky:1.5,lamp:1.35,pend:1.3,wash:1.9,amp:.05,ex:1.35};
addEventListener('resize',lay);say();lay();$('#load').style.opacity=0;
let last=0;const loop=n=>{const dt=Math.min(.05,(n-last)/1000||.016);last=n;tick(dt);requestAnimationFrame(loop)};if(!step)requestAnimationFrame(loop);
Object.assign(window,{vr_:{tick:(s,n=.016)=>{for(let i=0;i<s/n;i++)tick(n)},L,go,choose,toggle,take,recs,col,state:()=>({view,play,phi,lift,rep,dur,seq:seq?.t,vu,thump,ready,cur,ac:ac?.state,node:node?.constructor.name})}});window.ready=1;
