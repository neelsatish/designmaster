// The turntable's motor and needle: reads the song at whatever speed the platter is turning.
export class Core{
  constructor(rate){this.sr=rate;this.L=this.R=null;this.pos=0;this.v=0;this.target=0;this.ratio=1;this.slew=.00006;this.hand=null;this.down=false;this.loop=false;this.g=0;this.vol=.8;this.seed=1;this.ended=false}
  set(m){if('L'in m){this.L=m.L;this.R=m.R||m.L;this.ratio=m.rate/this.sr;this.pos=0;this.ended=false;this.loop=!!m.loop}
    for(const k of['target','down','vol','hand','slew'])if(k in m)this[k]=m[k];if('pos'in m){this.pos=m.pos;this.ended=false}}
  rnd(){this.seed=(this.seed*16807)%2147483647;return this.seed/2147483647}
  run(a,b){const n=a.length,N=this.L?this.L.length:0;let pop=this.pop||0,hp=this.hp||0;
    for(let i=0;i<n;i++){
      if(this.hand!==null){const w=(this.hand-this.pos)/1400;this.v+=(Math.max(-9,Math.min(9,w))-this.v)*.004}
      else{const d=this.target*this.ratio-this.v;this.v+=Math.abs(d)<this.slew?d:Math.sign(d)*this.slew}
      this.pos+=this.v;let l=0,r=0;
      if(N){if(this.loop){if(this.pos>=N)this.pos-=N;else if(this.pos<0)this.pos+=N}else{if(this.pos>=N-2){this.pos=N-2;if(this.down&&this.hand===null)this.ended=true}if(this.pos<0)this.pos=0}
        const k=Math.floor(this.pos),f=this.pos-k,q=k+1<N?k+1:this.loop?0:k;l=this.L[k]*(1-f)+this.L[q]*f;r=this.R[k]*(1-f)+this.R[q]*f}
      this.g+=((this.down?1:0)-this.g)*.0012;
      // dust in the groove, only while it moves
      const s=Math.min(1,Math.abs(this.v)/this.ratio);if(this.rnd()<.00010*s)pop=(this.rnd()-.5)*.22*this.rnd();pop*=.82;const w=this.rnd()-.5;hp+=(w-hp)*.2;const dust=(pop+(w-hp)*.006)*s;
      const still=Math.min(1,s*8);a[i]=(l*still+dust)*this.g*this.vol;b[i]=(r*still+dust*.8)*this.g*this.vol}
    this.pop=pop;this.hp=hp}
}
