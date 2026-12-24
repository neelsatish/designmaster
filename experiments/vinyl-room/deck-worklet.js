import{Core}from'./deck-core.js';
registerProcessor('deck',class extends AudioWorkletProcessor{constructor(){super();this.c=new Core(sampleRate);this.n=0;this.port.onmessage=e=>this.c.set(e.data)}
  process(_,o){const[a,b]=o[0];this.c.run(a,b||new Float32Array(a.length));if(++this.n%4===0)this.port.postMessage({pos:this.c.pos,v:this.c.v/this.c.ratio,ended:this.c.ended});return true}});
