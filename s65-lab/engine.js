// Six Thousand | S65 Lab. WebGL 2 renderer for these two packed glTF assets.
window.buildEngine=function(cn,data){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const vs=`#version 300 es
precision highp float;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 nrm;
layout(location=2) in vec3 loc;
layout(location=3) in vec4 rot;
layout(location=4) in vec3 sca;
layout(location=5) in vec2 meta;
flat out vec2 label;
uniform vec3 pivot;
uniform mat3 camera;
uniform vec4 proj;
out vec3 pn;
out vec3 ve;
out vec3 lc;
vec3 transform(vec3 p){return p+2.*cross(rot.xyz, cross(rot.xyz,p)+rot.w*p);}
void main(){
 label=meta;vec3 q=camera*(transform(sca*pos)+loc-pivot);
 pn=camera*transform(nrm/sca);
 lc=pos;ve=q-vec3(0,0,proj.y);
 float z=proj.y-q.z;
 gl_Position=vec4(q.x*proj.w,q.y*proj.z,1.00753*z-.06023,z);
}`;
const fs=`#version 300 es
precision highp float;
in vec3 pn;
in vec3 ve;
in vec3 lc;
uniform vec4 mat;
uniform float metallic;
uniform bool picking;
flat in vec2 label;
out vec4 frag;
float stripe(vec3 r,vec3 l,vec3 scale,float edge){
 vec3 d=(r-l)*scale;
 return exp(-dot(d,d)*edge);
}
vec3 film(vec3 c){
 return pow(clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.),vec3(.45454));
}
void main(){
 if(picking){frag=vec4(mod(label.x,256.),floor(label.x/256.),0.,255.)/255.;return;}
 vec3 n=normalize(pn),v=normalize(-ve);if(dot(n,v)<0.)n=-n;
 vec3 r=reflect(-v,n);
 float nv=max(0.,dot(n,v)),f=pow(1.-nv,4.),rough=mat.w;
 vec3 al=mat.rgb;
 float h=clamp(n.y*.5+.5,0.,1.);
 float far=clamp(.97+ve.z*.1,.7,1.);
 vec3 key=vec3(1.,.99,.965),cool=vec3(.61,.78,1.);
 float d=max(0.,dot(n,normalize(vec3(-.5,.78,.46))));
 vec3 fill=mix(vec3(.074,.081,.11),vec3(.34,.42,.50),h)+d*.75*key;
 float sharp=1./(.25+rough*2.6);
 vec3 sky=mix(vec3(.017,.025,.038),vec3(.16,.20,.275),smoothstep(-.19,.88,r.y));
 sky+=cool*(2.0*stripe(r,vec3(-.91,.22,.27),vec3(2.6,1.37,9.),sharp));
 sky+=vec3(.94,.99,1.)*(2.6*stripe(r,vec3(-.25,.905,.29),vec3(1.1,2.2,7.1),sharp));
 sky+=key*(1.48*stripe(r,vec3(.988,.12,-.23),vec3(1.33,1.86,6.0),sharp));
 sky+=cool*(1.18*stripe(r,vec3(.1,.29,-.92),vec3(1.,4.,2.),sharp));
 sky+=vec3(.94,.98,1.)*(.45*stripe(r,vec3(.48,.02,.88),vec3(3.,1.65,4.5),sharp));
 sky+=key*(.53*stripe(r,vec3(.1,-.94,.23),vec3(1.9,3.7,6.6),sharp));
 vec3 f0=mix(vec3(.042),al,metallic);
 vec3 base=fill*al*(1.-.852*metallic)+mix(f0,vec3(.87),f)*sky*(1.-.36*rough);
 float rim=pow(1.-nv,5.)*smoothstep(-.94,.7,n.y);
 base+=cool*rim*.073;
 base*=far;
 base=mix(base,vec3(1.,.24,.035)*(.44+base.g*1.3+d*.42),label.y);
 vec3 c=film(1.05*base);frag=vec4(max(vec3(0),1.082*c-.032),1.);
}`;
function shader(gl,type,s){
 const h=gl.createShader(type);gl.shaderSource(h,s);gl.compileShader(h);
 if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));
 return h
}
function unpack(){
 const view=new DataView(data);
 const size=view.getUint32(12,true),doc=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,size)));
 let off=28+size;const cache={};
 function take(id){
  if(cache[id])return cache[id];
  const a=doc.accessors[id],b=doc.bufferViews[a.bufferView],typ={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType];
  return cache[id]=new typ(data,off+(b.byteOffset||0)+(a.byteOffset||0),b.byteLength/typ.BYTES_PER_ELEMENT)
 }
 return {doc,take}
}

function init(){
 const gl=cn.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true,depth:true,powerPreference:'high-performance',preserveDrawingBuffer:false});
 if(!gl)throw new Error('Missing WebGL2');
 const {doc,take}=unpack();
 const prog=gl.createProgram();
 gl.attachShader(prog,shader(gl,gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl,gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));
 gl.useProgram(prog);
 gl.disable(gl.DITHER);
 const pick=gl.getUniformLocation(prog,'picking'),pivot=gl.getUniformLocation(prog,'pivot');
 const keys=doc.nodes.map(n=>doc.meshes[n.mesh]?.name||'');
 const bounds=doc.meshes.map(m=>{
   const a=m.primitives.map(p=>doc.accessors[p.attributes.POSITION]);
   const lo=[0,1,2].map(i=>Math.min(...a.map(v=>v.min[i])));
   const hi=[0,1,2].map(i=>Math.max(...a.map(v=>v.max[i])));
   return {mid:lo.map((v,i)=>(v+hi[i])/2),width:Math.hypot(...hi.map((v,i)=>v-lo[i]))}
 });
 const cam=gl.getUniformLocation(prog,'camera'),pro=gl.getUniformLocation(prog,'proj'),mat=gl.getUniformLocation(prog,'mat'),met=gl.getUniformLocation(prog,'metallic');
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);
 const vb={},group=[];
 const nodes=doc.nodes.map((p,i)=>{
  for(let x of p.children||[])group[x]=i;
  return new Float32Array([...(p.translation||[0,0,0]),...(p.rotation||[0,0,0,1]),...(p.scale||[1,1,1])])
 });
 const defaults=nodes.map(a=>a.slice());
 const anim=doc.animations.map(clip=>clip.channels.map(c=>{
  const s=clip.samplers[c.sampler],v=take(s.output),ts=take(s.input),to=nodes[c.target.node];
  const k={translation:0,rotation:3,scale:7}[c.target.path],len=k===3?4:3;
  return t=>{
   let a=0,b=ts.length-1;
   while(b-a>1){let m=(b+a)>>1;if(ts[m]<t)a=m;else b=m}
   let u=clamp((t-ts[a])/(ts[b]-ts[a]),0,1),d=0;
   for(let j=0;j<len;j++){let f=v[len*a+j]+(v[len*b+j]-v[len*a+j])*u;to[k+j]=f;d+=f*f}
   if(len===4){d=1/Math.sqrt(d);for(let j=3;j<7;j++)to[j]*=d}
  }
 }));
 function bind(index,type){
  if(vb[index])gl.bindBuffer(type,vb[index]);
  else{const buf=gl.createBuffer();vb[index]=buf;gl.bindBuffer(type,buf);gl.bufferData(type,take(index),gl.STATIC_DRAW)}
 }
 const jobs=doc.meshes.map((m,id)=>{
  let ins=doc.nodes.map((q,i)=>q.mesh===id?i:-1).filter(i=>i>=0);
  const ab=gl.createBuffer(),arr=new Float32Array(ins.length*12);
  gl.bindBuffer(gl.ARRAY_BUFFER,ab);gl.bufferData(gl.ARRAY_BUFFER,arr.byteLength,gl.DYNAMIC_DRAW);
  const vaos=[];
  const draws=m.primitives.map(p=>{
   const vao=gl.createVertexArray();
   vaos.push(vao);gl.bindVertexArray(vao);
   for(let [key,i] of [['POSITION',0],['NORMAL',1]]){
    bind(p.attributes[key],gl.ARRAY_BUFFER);
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,12,0)
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,ab);
   for(let [i,num,off]of [[2,3,0],[3,4,12],[4,3,28],[5,2,40]]){
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,num,gl.FLOAT,false,48,off);gl.vertexAttribDivisor(i,1)
   }
   bind(p.indices,gl.ELEMENT_ARRAY_BUFFER);
   const a=doc.accessors[p.indices],q=doc.materials[p.material].pbrMetallicRoughness;
   const al=q.baseColorFactor;
   return n=>{gl.bindVertexArray(vao);gl.uniform4f(mat,al[0],al[1],al[2],q.roughnessFactor);gl.uniform1f(met,q.metallicFactor);gl.drawElementsInstanced(gl.TRIANGLES,a.count,a.componentType,0,n)}
  });
  function run(show,heat){
   let count=0;
   for(const i of ins){
    if(!show(i))continue;
    arr.set(nodes[i],count*12);
    arr[count*12+10]=i;
    arr[count*12+11]=heat(i);
    count++
   }
   if(!count)return;
   gl.bindBuffer(gl.ARRAY_BUFFER,ab);gl.bufferSubData(gl.ARRAY_BUFFER,0,arr,0,count*12);
   for(const draw of draws)draw(count)
  }
  run.dispose=()=>{for(const vao of vaos)gl.deleteVertexArray(vao);gl.deleteBuffer(ab)};
  return run
 });
 const rad=Math.PI/180;
 function center(i){
  const n=nodes[i],m=bounds[doc.nodes[i].mesh].mid;
  const x=m[0]*n[7],y=m[1]*n[8],z=m[2]*n[9],a=n[3],b=n[4],c=n[5],w=n[6];
  const u=2*(b*z-c*y),v=2*(c*x-a*z),f=2*(a*y-b*x);
  return [n[0]+x+w*u+b*f-c*v,n[1]+y+w*v+c*u-a*f,n[2]+z+w*f+a*v-b*u]
 }
 const lift=i=>Math.hypot(...nodes[i].slice(0,3).map((v,k)=>v-nodes[i+1][k]))*1000;
 let current=-1,project=()=>null;
 function render(state,point){
  const {mode,angle,yaw,pitch,zoom,sel,solo,alt,quiz,active,view}=state;
  const {width:w,height:h}=cn.getBoundingClientRect();
  if(!w||!h)return 0;
  let ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(3050000/(w*h)));
  if(cn.width!==Math.round(w*ratio)||cn.height!==Math.round(h*ratio)){
   cn.width=Math.round(w*ratio);cn.height=Math.round(h*ratio)
  }
  gl.viewport(0,0,cn.width,cn.height);gl.useProgram(prog);
  if(current!==mode){nodes.forEach((n,i)=>n.set(defaults[i]));current=mode}
  // At 0 s in the motion clip the crank is 96° past cylinder one's firing TDC.
  const t=mode===1?angle*.04:((angle-96+720)%720)/90;
  for(const move of anim[mode===1?1:0])move(t);
  if(mode===4)for(let i=8;i<keys.length;i++)if(keys[i]==='butterfly'){
   const r=(9+.78*angle)*rad/2;nodes[i][5]=Math.sin(r);nodes[i][6]=Math.cos(r)
  }
  const a=yaw*rad,b=pitch*rad,c=Math.cos(a),s=Math.sin(a),d=Math.cos(b),j=Math.sin(b);
  const R=[c,-s*j,s*d,0,d,j,-s,-c*j,c*d];
  gl.uniformMatrix3fv(cam,false,R);
  const split=clamp(t/3.15,0,1),aspect=w/h;
  let origin=mode===6?[-.11,.11,.157]:[0,mode===1?.098+.09*split:view[2],0];
  let span=mode===1?.785+.56*split:view[3],dist=view[4],fit=view[5];
  if(mode===2&&alt){origin=[0,0,0];span=.26;dist=4.5;fit=1}
  if(solo&&sel){
   origin=center(sel);span=Math.max(.009,bounds[doc.nodes[sel].mesh].width*1.14);
   fit=1;dist=Math.max(span*2.7,.18)
  }
  const scale=2*dist*zoom/(span*Math.max(1,fit/aspect));
  gl.uniform3fv(pivot,origin);
  gl.uniform4f(pro,0,dist,scale,scale/aspect);
  project=i=>{
   const [x,y,z]=center(i).map((q,k)=>q-origin[k]);
   const f=h*scale*.5/(dist-R[2]*x-R[5]*y-R[8]*z);
   return [w/2+f*(c*x-s*z),h/2-f*(R[1]*x+d*y+R[7]*z)]
  };
  const show=i=>{
   if(solo)return i===sel;
   const g=group[i];
   switch(mode){
    case 7:return g===1||g===2;
    case 2:return g===1||(!alt&&g===2);
    case 3:return g===5||keys[i]==='phaser'||keys[i]==='camdrive';
    case 4:return g===6&&(alt||keys[i]!=='horn');
    case 5:return g===2||g===1;
    case 6:return (i>=45&&i<56)||(i>=137&&i<158)||i===23;
    default:return true
   }
  };
  const heat=i=>{
   if(sel)return i===sel&&!solo?1:0;
   if(mode===5||mode===7)return i===45+11*(active-1)?1:0;
   if(mode===2&&alt&&keys[i]==='journal')return 1;
   if(mode===6&&((keys[i]==='invalve'&&lift(138)>.15)||(keys[i]==='exvalve'&&lift(148)>.15)))return 1;
   return 0
  };
  function draw(test){
   gl.uniform1i(pick,test);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   for(const run of jobs)run(show,heat);
   gl.bindVertexArray(null)
  }
  let id=0;
  if(point){
   draw(1);
   const pixel=new Uint8Array(4);
   gl.readPixels(Math.floor(point[0]*cn.width/w),cn.height-1-Math.floor(point[1]*cn.height/h),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
   id=pixel[0]+256*pixel[1]
  }
  draw(0);
  return keys[id]?id:0
 }
 function dispose(){
  jobs.forEach(j=>j.dispose());Object.values(vb).forEach(b=>gl.deleteBuffer(b));gl.deleteProgram(prog)
 }
 return {keys,render,dispose,lift,group,project:i=>project(i)}
}
return init()
};
