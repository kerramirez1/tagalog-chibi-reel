// Self-contained Three.js Stickman Animation: Pedro Disyembre 31 1844 (v2 - v3 Connected 3D World + Zero-Wobble Flying Camera + Round 6-10 Realism)
// Optional drawing + motion + inked-3D environment + Blender-style lighting & PBR primitives.
// All time comes from the caller, in seconds. Local coordinates are meters (+Y up).
function stickmanKit(T) {
  const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
  const mix=(a,b,u)=>a+(b-a)*u;
  const ease=(t,start,end)=>T.MathUtils.smoothstep(t,start,end);
  const backOut=(u,s=1.70158)=>{const k=clamp(u)-1;return 1+(s+1)*k*k*k+s*k*k};
  const spring=(t,start,dur=.32,s=1.70158)=>t<=start?0:backOut((t-start)/Math.max(1e-4,dur),s);
  const whipMix=(t,start,end,p=3.2)=>{
    const u=clamp((t-start)/Math.max(1e-4,end-start));
    return u<.5?.5*Math.pow(2*u,p):1-.5*Math.pow(2*(1-u),p);
  };
  function shake(t,start,dur=.45,amp=.12,freq=48){
    if(t<start||t>start+dur)return [0,0,0];
    const u=(t-start)/dur,decay=(1-u)*(1-u);
    return [Math.sin(t*freq*1.13)*amp*decay,Math.cos(t*freq*.89)*amp*decay,Math.sin(t*freq*.67)*amp*.28*decay];
  }
  function keys(t,frames) {
    if(!frames.length)throw Error('Empty keys');
    if(t<=frames[0][0])return frames[0].slice(1);
    for(let i=1;i<frames.length;i++){
      const a=frames[i-1],b=frames[i];
      if(t<=b[0])return a.slice(1).map((v,k)=>mix(v,b[k+1],ease(t,a[0],b[0])));
    }
    return frames.at(-1).slice(1);
  }
  function aim(camera,eye,target,fov=camera.fov,roll=0){
    camera.position.set(...eye);camera.lookAt(...target);
    camera.rotateZ(roll);camera.fov=fov;camera.updateProjectionMatrix();
  }
  function limb(root,goal,a,b,sign=1) {
    const x=goal[0]-root[0],y=goal[1]-root[1],len=Math.hypot(x,y);
    const nx=len?x/len:0,ny=len?y/len:-1;
    const d=Math.max(Math.abs(a-b)+1e-6,Math.min(len,a+b-1e-6));
    const p=(a*a-b*b+d*d)/(2*d),h=sign*Math.sqrt(Math.max(0,a*a-p*p));
    return [root,[root[0]+p*nx-h*ny,root[1]+p*ny+h*nx],[root[0]+d*nx,root[1]+d*ny]];
  }
  // Inked 3D comic-book environment helpers: crisp EdgesGeometry outlines & open-lattice trusses.
  function inked(mesh,threshold=18,color=0x181527){
    const edges=new T.EdgesGeometry(mesh.geometry,threshold);
    const lines=new T.LineSegments(edges,new T.LineBasicMaterial({color}));
    lines.renderOrder=1;
    mesh.add(lines);
    return mesh;
  }
  function truss(parent,a,b,width=1.2,bays=4,mat=null,thickness=.09,outline=true){
    const A=new T.Vector3(...a),B=new T.Vector3(...b),dir=B.clone().sub(A),len=dir.length();
    const grp=new T.Group();
    grp.position.copy(A);
    grp.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize());
    const m=mat||new T.MeshStandardMaterial({color:0x1f2533,roughness:.6,metalness:.35});
    const hw=width*.5,boxGeo=new T.BoxGeometry(1,1,1);
    function strut(p1,p2,r=thickness){
      const v1=new T.Vector3(...p1),v2=new T.Vector3(...p2),d=v2.clone().sub(v1);
      const mesh=new T.Mesh(boxGeo,m);
      mesh.scale.set(r,d.length(),r);
      mesh.position.copy(v1).lerp(v2,.5);
      mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
      mesh.castShadow=mesh.receiveShadow=true;
      if(outline)inked(mesh,25);
      grp.add(mesh);
    }
    const corners=[[-hw,-hw],[hw,-hw],[hw,hw],[-hw,hw]];
    for(const [cx,cz] of corners)strut([cx,0,cz],[cx,len,cz],thickness*1.2);
    for(let i=0;i<=bays;i++){
      const y=len*i/bays,yn=len*(i+1)/bays;
      for(let c=0;c<4;c++){
        const [x1,z1]=corners[c],[x2,z2]=corners[(c+1)%4];
        strut([x1,y,z1],[x2,y,z2],thickness*.85);
        if(i<bays){
          strut([x1,y,z1],[x2,yn,z2],thickness*.68);
          strut([x2,y,z2],[x1,yn,z1],thickness*.68);
        }
      }
    }
    parent.add(grp);
    return grp;
  }
  // Cinematic low-ambient lighting rig: deep shadows + motivated key + subtle cool shadow fill.

  // Deterministic PCF Shadow Patch (removes Three.js interleavedGradientNoise screen stipple
  // that causes shadow flicker across 15-chunk parallel renders) + texel-snapped shadow frustum.
  function patchStableShadows(){
    const IGN='interleavedGradientNoise( gl_FragCoord.xy )';
    if(T.ShaderChunk&&T.ShaderChunk.shadowmap_pars_fragment&&T.ShaderChunk.shadowmap_pars_fragment.includes(IGN)){
      T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.split(IGN).join('0.0');
    }
  }
  function snapShadowCenter(c,dir,extent,mapSize=2048){
    const l=Math.hypot(dir[0],dir[1],dir[2])||1;
    const f=[-dir[0]/l,-dir[1]/l,-dir[2]/l];
    let rx=-f[2],rz=f[0];
    const rl=Math.hypot(rx,rz);
    if(rl<1e-4)return c;
    rx/=rl;rz/=rl;
    const ux=-rz*f[1],uy=rz*f[0]-rx*f[2],uz=rx*f[1];
    const texel=(2*extent)/mapSize;
    const dr=c[0]*rx+c[2]*rz,du=c[0]*ux+c[1]*uy+c[2]*uz;
    const er=Math.round(dr/texel)*texel-dr,eu=Math.round(du/texel)*texel-du;
    return [c[0]+rx*er+ux*eu,c[1]+uy*eu,c[2]+rz*er+uz*eu];
  }
  // Character Family strict height ratio presets (adults, kids, elders)
  const CHAR_RATIOS={adult:1.0,tall:1.12,elder:0.90,kid:0.68,tiny:0.52};

  function cinematicLights(scene,opts={}){
    patchStableShadows();
    const {sky=0x4a5d82,ground=0x141222,hemiInt=.32,keyColor=0xfff0d4,keyInt=1.9,
      keyPos=[10,16,9],shadowBound=18,shadowMapSize=2048,rimColor=0x7aa4ff,rimInt=.5,
      rimPos=[-10,8,-10]}=opts;
    const hemi=new T.HemisphereLight(sky,ground,hemiInt);
    scene.add(hemi);
    const key=new T.DirectionalLight(keyColor,keyInt);
    key.position.set(...keyPos);
    key.castShadow=true;
    key.shadow.mapSize.set(shadowMapSize,shadowMapSize);
    key.shadow.camera.near=.5;key.shadow.camera.far=60;
    key.shadow.camera.left=-shadowBound;key.shadow.camera.right=shadowBound;
    key.shadow.camera.top=shadowBound;key.shadow.camera.bottom=-shadowBound;
    key.shadow.bias=-0.0004;
    scene.add(key);
    const rim=new T.DirectionalLight(rimColor,rimInt);
    rim.position.set(...rimPos);
    scene.add(rim);
    return {hemi,key,rim};
  }
  // Glowing practical lamp: emissive bulb + additive halo sprite + local PointLight.
  function glowLamp(parent,pos=[0,3,0],opts={}){
    const {color=0xffd27d,bulbRadius=.14,haloSize=1.6,intensity=3.8,distance=12,decay=1.6,castShadow=false}=opts;
    const grp=new T.Group();
    grp.position.set(...pos);
    const bulb=new T.Mesh(
      new T.SphereGeometry(bulbRadius,14,12),
      new T.MeshBasicMaterial({color:0xfff6dc})
    );
    grp.add(bulb);
    const cv=document.createElement('canvas');cv.width=cv.height=128;
    const cx=cv.getContext('2d');
    const col=new T.Color(color);
    const r=Math.round(col.r*255),g=Math.round(col.g*255),b=Math.round(col.b*255);
    const grad=cx.createRadialGradient(64,64,4,64,64,64);
    grad.addColorStop(0,'rgba(255,255,245,0.95)');
    grad.addColorStop(.26,`rgba(${r},${g},${b},0.60)`);
    grad.addColorStop(.62,`rgba(${r},${g},${b},0.16)`);
    grad.addColorStop(1,`rgba(${r},${g},${b},0)`);
    cx.fillStyle=grad;cx.fillRect(0,0,128,128);
    const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
    const halo=new T.Sprite(new T.SpriteMaterial({
      map:tex,transparent:true,blending:T.AdditiveBlending,depthWrite:false
    }));
    halo.scale.setScalar(haloSize);
    grp.add(halo);
    const light=new T.PointLight(color,intensity,distance,decay);
    light.castShadow=castShadow;
    grp.add(light);
    if(parent)parent.add(grp);
    return {group:grp,bulb,halo,light};
  }
  // Fresnel Soft-Edge Volumetric Light Shaft (melts smoothly at grazing edges like Blender volume).
  function lightShaft(parent,from=[0,6,0],to=[0,0,0],opts={}){
    const {color=0xffe8b8,topRadius=.30,bottomRadius=2.2,opacity=.24,softness=1.9}=opts;
    const A=new T.Vector3(...from),B=new T.Vector3(...to),dir=B.clone().sub(A),len=dir.length();
    const geo=new T.CylinderGeometry(topRadius,bottomRadius,len,28,1,true);
    const mat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
      uniforms:{
        uColor:{value:new T.Color(color)},
        uOpacity:{value:opacity},
        uSoftness:{value:softness}
      },
      vertexShader:`
        varying vec2 vUv;
        varying vec3 vNorm;
        varying vec3 vView;
        void main(){
          vUv=uv;
          vec4 mvPos=modelViewMatrix*vec4(position,1.0);
          vNorm=normalize(normalMatrix*normal);
          vView=normalize(-mvPos.xyz);
          gl_Position=projectionMatrix*mvPos;
        }
      `,
      fragmentShader:`
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uSoftness;
        varying vec2 vUv;
        varying vec3 vNorm;
        varying vec3 vView;
        void main(){
          float fresnel=pow(abs(dot(normalize(vNorm),normalize(vView))),uSoftness);
          float vFade=smoothstep(0.0,0.85,vUv.y)*smoothstep(1.0,0.90,vUv.y);
          float alpha=fresnel*vFade*uOpacity;
          gl_FragColor=vec4(uColor,alpha);
        }
      `
    });
    const mesh=new T.Mesh(geo,mat);
    mesh.position.copy(A).lerp(B,.5);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),dir.normalize());
    if(parent)parent.add(mesh);
    return mesh;
  }
  // Soft painterly sprite smoke/steam puff (replaces blocky low-poly smoke spheres).
  function softSmoke(parent,opts={}){
    const {color=0xdce6f5,size=1.4,opacity=.38}=opts;
    const cv=document.createElement('canvas');cv.width=cv.height=128;
    const cx=cv.getContext('2d');
    const col=new T.Color(color);
    const r=Math.round(col.r*255),g=Math.round(col.g*255),b=Math.round(col.b*255);
    const grad=cx.createRadialGradient(64,64,8,64,64,62);
    grad.addColorStop(0,`rgba(${r},${g},${b},0.85)`);
    grad.addColorStop(.45,`rgba(${r},${g},${b},0.42)`);
    grad.addColorStop(.80,`rgba(${r},${g},${b},0.10)`);
    grad.addColorStop(1,`rgba(${r},${g},${b},0)`);
    cx.fillStyle=grad;cx.fillRect(0,0,128,128);
    const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
    const sp=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,opacity,depthWrite:false}));
    sp.scale.setScalar(size);
    if(parent)parent.add(sp);
    return sp;
  }
  // Procedural PBR texture sets ({ map, bumpMap, roughnessMap }) for Blender-like surface relief.
  function _wrapTex(cv,rx=2,ry=2,isColor=true){
    const tex=new T.CanvasTexture(cv);
    if(isColor)tex.colorSpace=T.SRGBColorSpace;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(rx,ry);
    return tex;
  }
  function pbrBrickTex(opts={}){
    const {rx=3,ry=2,seed=88}=opts;
    let s=seed>>>0;const rnd=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
    const cC=document.createElement('canvas'),cB=document.createElement('canvas'),cR=document.createElement('canvas');
    cC.width=cC.height=cB.width=cB.height=cR.width=cR.height=256;
    const ctx=cC.getContext('2d'),btx=cB.getContext('2d'),rtx=cR.getContext('2d');
    ctx.fillStyle='#191522';ctx.fillRect(0,0,256,256);
    btx.fillStyle='#202020';btx.fillRect(0,0,256,256);
    rtx.fillStyle='#f0f0f0';rtx.fillRect(0,0,256,256);
    for(let r=0;r<12;r++){
      const y=r*22,off=(r%2)*24;
      for(let col=-1;col<7;col++){
        const x=col*48+off,v=Math.floor(42+rnd()*26);
        ctx.fillStyle=`rgb(${v+30},${v+2},${v+6})`;ctx.fillRect(x+2,y+2,44,18);
        const bv=Math.floor(175+rnd()*55);
        btx.fillStyle=`rgb(${bv},${bv},${bv})`;btx.fillRect(x+3,y+3,42,16);
        const rv=Math.floor(170+rnd()*50);
        rtx.fillStyle=`rgb(${rv},${rv},${rv})`;rtx.fillRect(x+2,y+2,44,18);
      }
    }
    return {map:_wrapTex(cC,rx,ry,true),bumpMap:_wrapTex(cB,rx,ry,false),roughnessMap:_wrapTex(cR,rx,ry,false)};
  }
  function pbrWoodTex(opts={}){
    const {base='#56331d',line='#241208',rx=3,ry=3,seed=104}=opts;
    let s=seed>>>0;const rnd=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
    const cC=document.createElement('canvas'),cB=document.createElement('canvas'),cR=document.createElement('canvas');
    cC.width=cC.height=cB.width=cB.height=cR.width=cR.height=256;
    const ctx=cC.getContext('2d'),btx=cB.getContext('2d'),rtx=cR.getContext('2d');
    ctx.fillStyle=base;ctx.fillRect(0,0,256,256);
    btx.fillStyle='#909090';btx.fillRect(0,0,256,256);
    rtx.fillStyle='#686868';rtx.fillRect(0,0,256,256);
    for(let i=0;i<8;i++){
      const y=i*32;
      ctx.fillStyle=i%2?'rgba(0,0,0,0.08)':'rgba(255,215,170,0.05)';ctx.fillRect(0,y,256,32);
      ctx.strokeStyle=line;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(256,y);ctx.stroke();
      btx.strokeStyle='#222';btx.lineWidth=3;btx.beginPath();btx.moveTo(0,y);btx.lineTo(256,y);btx.stroke();
      rtx.strokeStyle='#d8d8d8';rtx.lineWidth=3;rtx.beginPath();rtx.moveTo(0,y);rtx.lineTo(256,y);rtx.stroke();
      for(let g=0;g<12;g++){
        const gy=y+rnd()*30;
        btx.fillStyle=rnd()<.5?'rgba(255,255,255,0.12)':'rgba(0,0,0,0.12)';
        btx.fillRect(0,gy,256,1.5);
      }
    }
    return {map:_wrapTex(cC,rx,ry,true),bumpMap:_wrapTex(cB,rx,ry,false),roughnessMap:_wrapTex(cR,rx,ry,false)};
  }
  function pbrCobbleTex(opts={}){
    const {rx=5,ry=5,wet=true,seed=1952}=opts;
    let s=seed>>>0;const rnd=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
    const cC=document.createElement('canvas'),cB=document.createElement('canvas'),cR=document.createElement('canvas');
    cC.width=cC.height=cB.width=cB.height=cR.width=cR.height=512;
    const ctx=cC.getContext('2d'),btx=cB.getContext('2d'),rtx=cR.getContext('2d');
    ctx.fillStyle='#131724';ctx.fillRect(0,0,512,512);
    btx.fillStyle='#181818';btx.fillRect(0,0,512,512);
    rtx.fillStyle=wet?'#505050':'#e0e0e0';rtx.fillRect(0,0,512,512);
    for(let r=0;r<16;r++){
      const y=r*32,off=(r%2)*24;
      for(let col=-1;col<12;col++){
        const x=col*48+off,v=Math.floor(28+rnd()*24);
        ctx.fillStyle=`rgb(${v},${v+5},${v+16})`;ctx.fillRect(x+2,y+2,44,28);
        const bv=Math.floor(170+rnd()*65);
        btx.fillStyle=`rgb(${bv},${bv},${bv})`;btx.fillRect(x+3,y+3,42,26);
        const rv=wet?Math.floor(35+rnd()*55):Math.floor(165+rnd()*55);
        rtx.fillStyle=`rgb(${rv},${rv},${rv})`;rtx.fillRect(x+2,y+2,44,28);
      }
    }
    return {map:_wrapTex(cC,rx,ry,true),bumpMap:_wrapTex(cB,rx,ry,false),roughnessMap:_wrapTex(cR,rx,ry,false)};
  }
  function canyonTex(seed=101){
    let s=seed>>>0;const rnd=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
    const cv=document.createElement('canvas');cv.width=cv.height=512;
    const c=cv.getContext('2d');
    const bands=['#f8cd7e','#ee964b','#d96b27','#c24c22','#e8833a','#f3b263','#b54324','#e47a35'];
    for(let y=0;y<512;){
      const h=14+Math.floor(rnd()*34);
      c.fillStyle=bands[Math.floor(rnd()*bands.length)];
      c.fillRect(0,y,512,h);
      c.fillStyle='rgba(78,26,18,.18)';
      c.fillRect(0,y+h-3,512,3);
      y+=h;
    }
    for(let i=0;i<260;i++){
      const x=rnd()*512,y=rnd()*512,h=40+rnd()*140;
      c.fillStyle=rnd()<.5?'rgba(95,30,20,.14)':'rgba(255,232,175,.14)';
      c.fillRect(x,y,2+rnd()*4,h);
    }
    const tex=new T.CanvasTexture(cv);
    tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
    return tex;
  }
  function waterTex(seed=202){
    let s=seed>>>0;const rnd=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
    const cv=document.createElement('canvas');cv.width=cv.height=512;
    const c=cv.getContext('2d');
    const g=c.createLinearGradient(0,0,512,512);
    g.addColorStop(0,'#2eaec4');g.addColorStop(.5,'#3cc4d4');g.addColorStop(1,'#248ea8');
    c.fillStyle=g;c.fillRect(0,0,512,512);
    c.strokeStyle='rgba(232,252,255,.72)';c.lineWidth=3.2;c.lineCap='round';
    for(let i=0;i<95;i++){
      const x=rnd()*512,y=rnd()*512,r=10+rnd()*22;
      c.beginPath();c.arc(x,y,r,.15*Math.PI,.85*Math.PI);c.stroke();
    }
    const tex=new T.CanvasTexture(cv);
    tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
    return tex;
  }
  // C1+C2 zero-velocity/zero-acceleration smootherstep easing (anti-jerk camera & acting)
  const smootherstep=t=>{const x=Math.max(0,Math.min(1,t));return x*x*x*(x*(6*x-15)+10);};
  // Deterministic audio-envelope lip-sync helper (cues: [{start, end, rate?, amp?}])
  function lipSyncEnvelope(t,cues=[]){
    for(const c of cues){
      if(t>=c.start&&t<=c.end){
        const fade=Math.min(1,(t-c.start)/.08,(c.end-t)/.08);
        const chatter=.5+.5*Math.sin((t-c.start)*(c.rate??26))*Math.cos((t-c.start)*11.3);
        return Math.max(0,Math.min(1,chatter*(c.amp??.92)*fade));
      }
    }
    return 0;
  }
  // Procedural OpenGL tangent-space pillow normal map from a 2D character canvas alpha channel
  // (ported from Cartoon Shorts Kit flat_paint.py normal_map — gives 2D cutouts real 3D rim/side shading)
  function buildCardNormalMap(srcCanvas,blurPx=10,depth=1.45,size=192){
    const tmp=document.createElement('canvas');tmp.width=tmp.height=size;
    const tctx=tmp.getContext('2d');
    tctx.filter=`blur(${blurPx}px)`;
    tctx.drawImage(srcCanvas,0,0,size,size);
    tctx.filter='none';
    const src=tctx.getImageData(0,0,size,size).data;
    const out=tctx.createImageData(size,size),od=out.data;
    const sc=depth*2.2;
    for(let y=0;y<size;y++){
      const y0=Math.max(0,y-1),y1=Math.min(size-1,y+1);
      for(let x=0;x<size;x++){
        const x0=Math.max(0,x-1),x1=Math.min(size-1,x+1);
        const aL=src[(y*size+x0)*4+3]/255, aR=src[(y*size+x1)*4+3]/255;
        const aU=src[(y0*size+x)*4+3]/255, aD=src[(y1*size+x)*4+3]/255;
        const gx=(aR-aL)*sc, gy=(aD-aU)*sc;
        let nx=-gx, ny=gy, nz=1.0;
        const len=Math.hypot(nx,ny,nz)||1;
        nx/=len; ny/=len; nz/=len;
        const idx=(y*size+x)*4;
        od[idx]=Math.round((nx*.5+.5)*255);
        od[idx+1]=Math.round((ny*.5+.5)*255);
        od[idx+2]=Math.round((nz*.5+.5)*255);
        od[idx+3]=255;
      }
    }
    tctx.putImageData(out,0,0);
    const ntex=new T.CanvasTexture(tmp);
    ntex.generateMipmaps=false;ntex.minFilter=T.LinearFilter;
    return {canvas:tmp,tex:ntex,update(){
      tctx.clearRect(0,0,size,size);
      tctx.filter=`blur(${blurPx}px)`;
      tctx.drawImage(srcCanvas,0,0,size,size);
      tctx.filter='none';
      const s=tctx.getImageData(0,0,size,size).data;
      for(let y=0;y<size;y++){
        const y0=Math.max(0,y-1),y1=Math.min(size-1,y+1);
        for(let x=0;x<size;x++){
          const x0=Math.max(0,x-1),x1=Math.min(size-1,x+1);
          const gx=((s[(y*size+x1)*4+3]-s[(y*size+x0)*4+3])/255)*sc;
          const gy=((s[(y1*size+x)*4+3]-s[(y0*size+x)*4+3])/255)*sc;
          let nx=-gx,ny=gy,nz=1.0;const len=Math.hypot(nx,ny,nz)||1;
          const i=(y*size+x)*4;
          od[i]=Math.round(((nx/len)*.5+.5)*255);
          od[i+1]=Math.round(((ny/len)*.5+.5)*255);
          od[i+2]=Math.round(((nz/len)*.5+.5)*255);
          od[i+3]=255;
        }
      }
      tctx.putImageData(out,0,0);ntex.needsUpdate=true;
    }};
  }
  // Asymmetric & expressive face presets (Rick's Clips / Gurwo acting vocabulary).
  const EXPR={
    deadpan:  {eyesL:'halflid',eyesR:'halflid',browL:[.108,0],browR:[.108,0],mouth:'line'},
    happy:    {eyesL:'open',eyesR:'open',browL:[.112,-.012],browR:[.112,-.012],mouth:'smile'},
    sad:      {eyesL:'open',eyesR:'open',browL:[.108,-.038],browR:[.108,-.038],mouth:'frown'},
    angry:    {eyesL:'open',eyesR:'open',browL:[.104,.044],browR:[.104,.044],mouth:'frown'},
    surprised:{eyesL:'shock',eyesR:'shock',browL:[.148,0],browR:[.148,0],mouth:'open'},
    smug:     {eyesL:'halflid',eyesR:'halflid',browL:[.112,-.014],browR:[.118,.018],mouth:'smirk'},
    drowsy:   {eyesL:'drowsy',eyesR:'drowsy',browL:[.088,0],browR:[.088,0],mouth:'line'},
    oneEye:   {eyesL:'halflid',eyesR:'closed',browL:[.118,-.018],browR:[.095,.028],mouth:'line'},
    wakeSmirk:{eyesL:'halflid',eyesR:'closed',browL:[.115,-.018],browR:[.095,.024],mouth:'smirk'},
    squint:   {eyesL:'flat',eyesR:'flat',browL:[.092,.024],browR:[.092,.024],mouth:'flat'},
    yawn:     {eyesL:'closed',eyesR:'closed',browL:[.135,-.015],browR:[.135,-.015],mouth:'drop'},
    tired:    {eyesL:'drowsy',eyesR:'drowsy',browL:[.092,-.024],browR:[.092,-.024],mouth:'flat'},
    sly:      {eyesL:'halflid',eyesR:'halflid',browL:[.124,-.022],browR:[.096,.028],mouth:'smirk'},
    asleep:   {eyesL:'closed',eyesR:'closed',browL:[.098,0],browR:[.098,0],mouth:'line'},
  };
  function actor(scene,options={}){
    const {ink='#1a1720',face='#faf9f6',shirt='#b8324a',accent='#e8a838',scale=1,
      rimShade=true,castShadow=true,lit=true,emissiveFloor=.28,normalShading=true,normalDepth=1.35,headShape='bean',mustache=null,hair='spiky',
      hairColor='#4a3121',headband=null,torsoStyle='pill',bodyType='thin',outfitPreset=null,
      hat2d=null,hatColor='#8a5228',hatAccent='#f0be3d',neckColor='#2a7b5f',
      monocle=false,goatee=false,sideHair=false,fabricPattern='quilted',belt='#5c3a21',
      limbWidth=.025,curvedLimbs=true,feetStyle='minimal'}=options;
    const BODY_PROFILES={
      short:{wB:.36,wT:.30,torsoH:.44,hipY:.46,legSeg:.235},
      thin: {wB:.29,wT:.25,torsoH:.50,hipY:.56,legSeg:.285},
      tall: {wB:.32,wT:.27,torsoH:.58,hipY:.64,legSeg:.325}
    };
    const bp=BODY_PROFILES[bodyType]||BODY_PROFILES.thin;
    const canvas=document.createElement('canvas');canvas.width=canvas.height=768;
    const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
    const nMapObj=(lit&&normalShading)?buildCardNormalMap(canvas,9,normalDepth,192):null;
    const actorMat=lit
      ? new T.MeshStandardMaterial({
          map,normalMap:nMapObj?nMapObj.tex:null,normalScale:new T.Vector2(.85,.85),
          alphaTest:.43,side:T.DoubleSide,depthWrite:true,roughness:.88,metalness:0,
          emissiveMap:map,emissive:0xffffff,emissiveIntensity:emissiveFloor
        })
      : new T.MeshBasicMaterial({map,alphaTest:.43,side:T.DoubleSide,depthWrite:true});
    const mesh=new T.Mesh(new T.PlaneGeometry(2.56,2.56).translate(0,1.12,0),actorMat);
    mesh.scale.setScalar(scale);
    if(castShadow){
      mesh.castShadow=true;
      mesh.receiveShadow=lit;
      mesh.customDepthMaterial=new T.MeshDepthMaterial({
        depthPacking:T.RGBADepthPacking,map,alphaTest:.43,side:T.DoubleSide
      });
    }
    scene.add(mesh);
    const shadow=new T.Mesh(new T.CircleGeometry(1,36),new T.MeshBasicMaterial({
      color:0x241e36,transparent:true,opacity:.22,depthWrite:false}));
    shadow.rotation.x=-Math.PI/2;shadow.scale.set(.34*scale,.115*scale,1);scene.add(shadow);
    function path(points,width=.032,color=ink,solid=false){
      ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      if(solid){ctx.closePath();ctx.fillStyle=color;ctx.fill()}
      if(width){ctx.lineWidth=width;ctx.strokeStyle=solid?ink:color;ctx.stroke()}
    }
    function oval(x,y,rx,ry,color=ink,width=0){
      ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
      if(width){ctx.lineWidth=width;ctx.strokeStyle=ink;ctx.stroke()}
    }
    function traceHead(shape=headShape){
      ctx.beginPath();
      if(shape==='wide'){
        ctx.moveTo(0,.265);
        ctx.bezierCurveTo(.24,.265,.355,.185,.355,-.01);
        ctx.bezierCurveTo(.355,-.195,.23,-.285,0,-.29);
        ctx.bezierCurveTo(-.23,-.285,-.355,-.195,-.355,-.01);
        ctx.bezierCurveTo(-.355,.185,-.24,.265,0,.265);
        ctx.closePath();
      }else if(shape==='squircle'){
        ctx.moveTo(0,.305);
        ctx.bezierCurveTo(.23,.305,.33,.22,.325,.01);
        ctx.bezierCurveTo(.32,-.19,.245,-.305,0,-.31);
        ctx.bezierCurveTo(-.245,-.305,-.32,-.19,-.325,.01);
        ctx.bezierCurveTo(-.33,.22,-.23,.305,0,.305);
        ctx.closePath();
      }else if(shape==='oval'){
        ctx.ellipse(0,0,.29,.345,0,0,Math.PI*2);
      }else if(shape==='tapered'){
        ctx.moveTo(0,.33);
        ctx.bezierCurveTo(.22,.33,.315,.20,.305,.01);
        ctx.bezierCurveTo(.295,-.16,.185,-.32,0,-.33);
        ctx.bezierCurveTo(-.185,-.32,-.295,-.16,-.305,.01);
        ctx.bezierCurveTo(-.315,.20,-.22,.33,0,.33);
        ctx.closePath();
      }else{
        ctx.moveTo(0,.295);
        ctx.bezierCurveTo(.235,.298,.335,.22,.348,.025);
        ctx.bezierCurveTo(.36,-.165,.245,-.30,0,-.308);
        ctx.bezierCurveTo(-.245,-.30,-.36,-.165,-.348,.025);
        ctx.bezierCurveTo(-.335,.22,-.235,.298,0,.295);
        ctx.closePath();
      }
    }
    function pose(camera,p={}){
      const {at=[0,0,0],hip=[0,bp.hipY],lean=0,tilt=0,gaze=0,blink=0,expression='deadpan',
        feet=[[-.135,.018],[.135,.018]],hands=[[-.28,bp.hipY+.02],[.28,bp.hipY+.02]],mouth=0}=p;
      mesh.position.set(...at);mesh.rotation.y=p.yaw??Math.atan2(camera.position.x-at[0],camera.position.z-at[2]);
      shadow.position.set(at[0],(p.floor??at[1])+.003,at[2]);shadow.visible=p.shadow!==false;
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,768,768);
      ctx.setTransform(300,0,0,-300,384,720);ctx.lineCap=ctx.lineJoin='round';
      const [x,y]=hip,sx=x+lean,sy=y+bp.torsoH,actorHands=[],actorFeet=[];
      const drawing={ctx,oval,path,ink,pose:p};
      function hook(key){ctx.save();options[key]?.(drawing);ctx.restore()}
      hook('behind');
      function curveLimb(pts,w){
        ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);
        if(curvedLimbs)ctx.quadraticCurveTo(pts[1][0],pts[1][1],pts[2][0],pts[2][1]);
        else{ctx.lineTo(pts[1][0],pts[1][1]);ctx.lineTo(pts[2][0],pts[2][1]);}
        ctx.lineWidth=w;ctx.strokeStyle=ink;ctx.stroke();
      }
      function traceTorso(){
        if(torsoStyle==='trapezoid'){
          const pts=[[x-.215,y-.135],[sx-.165,sy+.01],[sx,sy+.055],[sx+.165,sy+.01],[x+.215,y-.135]];
          ctx.beginPath();pts.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.closePath();
          return;
        }
        // Default Rounded-Pill / Egg Torso (short/thin/tall body silhouettes)
        const bx=x,by=y-.145,tx=sx,ty=sy+.055,wB=bp.wB,wT=bp.wT;
        ctx.beginPath();
        ctx.moveTo(bx,by);
        ctx.bezierCurveTo(bx+wB*1.12,by,tx+wT*1.16,by+.22,tx+wT,ty-.10);
        ctx.bezierCurveTo(tx+wT*.88,ty+.02,tx+wT*.42,ty+.04,tx,ty+.04);
        ctx.bezierCurveTo(tx-wT*.42,ty+.04,tx-wT*.88,ty+.02,tx-wT,ty-.10);
        ctx.bezierCurveTo(tx-wT*1.16,by+.22,bx-wB*1.12,by,bx,by);
        ctx.closePath();
      }
      for(const [i,s] of [-1,1].entries()){
        const leg=limb([x+s*.085,y-.06],feet[i],bp.legSeg,bp.legSeg,p.knees?.[i]??s);
        curveLimb(leg,limbWidth);const [fx,fy]=leg[2];actorFeet.push(leg[2]);
        if(feetStyle==='shoes')oval(fx+.02*s,fy,.054,.022);
        else if(feetStyle==='minimal')oval(fx+.01*s,fy,.020,.010);
      }
      traceTorso();ctx.fillStyle=shirt;ctx.fill();
      ctx.save();traceTorso();ctx.clip();
      const pat=p.fabricPattern??fabricPattern;
      if(pat==='quilted'){
        ctx.strokeStyle='rgba(20,14,24,.22)';ctx.lineWidth=.009;
        for(let d=-.55;d<=.55;d+=.075){
          ctx.beginPath();ctx.moveTo(sx-.32,y+d-.22);ctx.lineTo(sx+.32,y+d+.42);ctx.stroke();
          ctx.beginPath();ctx.moveTo(sx-.32,y+d+.42);ctx.lineTo(sx+.32,y+d-.22);ctx.stroke();
        }
      }else if(pat==='linen'){
        ctx.strokeStyle='rgba(255,250,240,.10)';ctx.lineWidth=.008;
        for(let ly=y-.16;ly<=sy+.08;ly+=.045){ctx.beginPath();ctx.moveTo(sx-.26,ly);ctx.lineTo(sx+.26,ly);ctx.stroke();}
      }else if(pat==='stripes'){
        ctx.fillStyle='rgba(255,255,255,.12)';
        for(let lx=sx-.22;lx<=sx+.22;lx+=.08)ctx.fillRect(lx,y-.18,.032,.80);
      }
      if(rimShade){
        const tg=ctx.createLinearGradient(sx-.22,sy+.06,sx+.24,y-.16);
        tg.addColorStop(0,'rgba(255,255,255,.18)');
        tg.addColorStop(.48,'rgba(255,255,255,0)');
        tg.addColorStop(1,'rgba(20,14,32,.28)');
        ctx.fillStyle=tg;ctx.fillRect(sx-.32,y-.22,.64,.90);
      }
      const bCol=p.belt??belt;
      const oPre=p.outfitPreset??outfitPreset;
      if(oPre==='overalls'){
        // Patched overalls + straps + bib pocket (SHORT worker archetype)
        ctx.fillStyle=accent;ctx.fillRect(x-.145,y-.15,.29,.34);
        ctx.strokeStyle=ink;ctx.lineWidth=.018;ctx.strokeRect(x-.145,y-.15,.29,.34);
        for(const s of [-1,1]){
          ctx.fillStyle=accent;ctx.fillRect(sx+s*.10-.028,y+.18,.056,.26);
          ctx.strokeRect(sx+s*.10-.028,y+.18,.056,.26);
        }
        ctx.fillStyle='#c47d24';ctx.fillRect(x-.08,y-.07,.16,.11);ctx.strokeRect(x-.08,y-.07,.16,.11);
        ctx.fillStyle='#e5c07b';ctx.fillRect(x+.03,y-.12,.08,.05);ctx.strokeRect(x+.03,y-.12,.08,.05);
      }else if(oPre==='tunic'){
        // V-neck criss-cross laced tunic + stitched side pockets (THIN merchant archetype)
        path([[sx-.058,sy+.03],[sx,sy-.14],[sx+.058,sy+.03]],.016,'#f2dcc2',true);
        for(let k=0;k<3;k++){
          const ly=sy-.02-k*.036;
          path([[sx-.042,ly],[sx+.042,ly-.024]],.011,ink);
          path([[sx+.042,ly],[sx-.042,ly-.024]],.011,ink);
        }
        ctx.strokeStyle=ink;ctx.lineWidth=.014;
        ctx.beginPath();ctx.moveTo(sx,sy-.14);ctx.lineTo(x,y-.15);ctx.stroke();
        for(const s of [-1,1]){
          ctx.strokeRect(x+s*.09-.038,y+.02,.076,.085);
          path([[x+s*.09-.038,y+.105],[x+s*.09,y+.075],[x+s*.09+.038,y+.105]],.012,ink);
        }
      }else if(oPre==='official'){
        // Ceremonial coat + gold chain-of-office medallions + center seam (TALL official archetype)
        ctx.strokeStyle=ink;ctx.lineWidth=.016;
        ctx.beginPath();ctx.moveTo(sx,sy+.02);ctx.lineTo(x,y-.15);ctx.stroke();
        for(const s of [-1,1])ctx.strokeRect(x+s*.105-.042,y+.01,.084,.095);
        path([[sx-.14,sy-.02],[sx-.06,sy-.11],[sx,sy-.14],[sx+.06,sy-.11],[sx+.14,sy-.02]],.014,accent);
        for(const [cx,cy,cr] of [[-.11,sy-.05,.022],[-.055,sy-.105,.024],[0,sy-.135,.040],[.055,sy-.105,.024],[.11,sy-.05,.022]]){
          oval(sx+cx,cy,cr,cr,accent,.012);
        }
      }
      if(bCol){
        ctx.fillStyle=bCol;ctx.fillRect(x-.28,y-.055,.56,.064);
        ctx.strokeStyle=ink;ctx.lineWidth=.014;ctx.strokeRect(x-.28,y-.055,.56,.064);
        ctx.fillStyle=accent;ctx.fillRect(x-.032,y-.050,.064,.054);ctx.strokeRect(x-.032,y-.050,.064,.054);
      }
      ctx.restore();
      traceTorso();ctx.lineWidth=.036;ctx.strokeStyle=ink;ctx.stroke();
      // Neck / shoulder mantle layer (scarf, capelet, or heavy official collar)
      if(oPre==='overalls'){
        path([[sx-.16,sy+.02],[sx,sy-.035],[sx+.16,sy+.02],[sx+.14,sy+.075],[sx-.14,sy+.075]],.022,neckColor,true);
        oval(sx,sy-.01,.045,.036,neckColor,.018);
      }else if(oPre==='tunic'){
        path([[sx-.24,sy-.04],[sx-.17,sy+.08],[sx+.17,sy+.08],[sx+.24,sy-.04],[sx,sy-.01]],.024,neckColor,true);
      }else if(oPre==='official'){
        path([[sx-.24,sy+.01],[sx-.21,sy+.10],[sx+.21,sy+.10],[sx+.24,sy+.01],[sx,sy-.03]],.024,'#1c1d2e',true);
      }
      if(torsoStyle==='trapezoid')path([[sx-.105,sy+.012],[sx,sy-.115],[sx+.105,sy+.012]],.024,accent,true);
      hook('outfit');
      for(const [i,s] of [-1,1].entries()){
        const arm=limb([sx+s*(bp.wT*.82),sy-.05],hands[i],.26,.25,p.elbows?.[i]??s);
        curveLimb(arm,limbWidth*1.12);oval(...arm[2],.034,.034,ink);actorHands.push(arm[2]);
      }
      ctx.save();ctx.translate(sx,sy+.318);ctx.rotate(tilt);
      const hShape=p.headShape??headShape;
      traceHead(hShape);
      ctx.fillStyle=face;ctx.fill();
      if(rimShade){
        ctx.save();ctx.clip();
        const hgrad=ctx.createRadialGradient(-.09,.09,.05,0,0,.38);
        hgrad.addColorStop(0,'rgba(255,255,255,.18)');hgrad.addColorStop(.70,'rgba(255,255,255,0)');hgrad.addColorStop(1,'rgba(24,21,39,.13)');
        ctx.fillStyle=hgrad;ctx.fillRect(-.42,-.42,.84,.84);
        ctx.restore();
      }
      const hStyle=p.hair??hair;
      if(hStyle==='wavy'||hStyle==='spiky'){
        ctx.save();traceHead(hShape);ctx.clip();
        ctx.beginPath();ctx.moveTo(-.38,.38);ctx.lineTo(.38,.38);ctx.lineTo(.38,.10);
        if(hStyle==='spiky'){
          ctx.lineTo(.29,.12);ctx.lineTo(.25,.21);ctx.lineTo(.16,.15);ctx.lineTo(.08,.24);
          ctx.lineTo(-.02,.17);ctx.lineTo(-.12,.25);ctx.lineTo(-.22,.16);ctx.lineTo(-.30,.12);ctx.lineTo(-.38,.08);
        }else{
          ctx.bezierCurveTo(.26,.14,.21,.22,.13,.16);
          ctx.bezierCurveTo(.06,.11,.02,.22,-.06,.17);
          ctx.bezierCurveTo(-.14,.12,-.20,.23,-.38,.16);
        }
        ctx.closePath();ctx.fillStyle=hStyle==='spiky'?hairColor:ink;ctx.fill();
        if(hStyle==='spiky'){
          ctx.strokeStyle='rgba(255,220,165,.28)';ctx.lineWidth=.014;
          ctx.beginPath();ctx.moveTo(-.18,.26);ctx.quadraticCurveTo(0,.31,.19,.24);ctx.stroke();
        }
        if(headband){
          ctx.fillStyle=headband;ctx.fillRect(-.36,.155,.72,.052);
          ctx.strokeStyle=ink;ctx.lineWidth=.012;ctx.strokeRect(-.36,.155,.72,.052);
        }
        ctx.restore();
      }
      traceHead(hShape);
      ctx.lineWidth=.034;ctx.strokeStyle=ink;ctx.stroke();
      if(!p.back){
        const preset=EXPR[expression]||EXPR.deadpan;
        const eyeStates=[p.eyesL??preset.eyesL,p.eyesR??preset.eyesR];
        const browStates=[p.browL??preset.browL,p.browR??preset.browR];
        const mStyle=p.mouthStyle??preset.mouth;
        ctx.save();ctx.translate(.058*gaze,-.01);
        for(const [idx,s] of [-1,1].entries()){
          const ex=.095*s,ey=.028;
          const eState=blink>.82?'closed':eyeStates[idx];
          if(eState==='closed'){
            path([[ex-.038,ey],[ex,ey-.009],[ex+.038,ey]],.021);
          }else if(eState==='flat'){
            path([[ex-.042,ey],[ex+.042,ey]],.022);
            oval(ex+gaze*.012,ey-.006,.019,.010,ink);
          }else{
            const isShock=eState==='shock',isDrowsy=eState==='drowsy',isLid=eState==='halflid'||isDrowsy;
            if(isShock)oval(ex,ey,.054,.066,'white',.018);
            const eh=(isShock?.024:.042)*(1-blink)*(isDrowsy?.48:isLid?.68:1);
            oval(ex+gaze*.015,ey-(isLid?.010:0),isShock?.018:.034,eh,ink);
            if(isLid)path([[ex-.050,ey+.018],[ex+.050,ey+.018]],.026);
          }
          const [by,slope]=browStates[idx];
          path([[ex-s*.048,by-slope/2],[ex+s*.048,by+slope/2]],.027);
        }
        const stache=p.mustache??mustache;
        if(stache==='handlebar'){
          path([[-.145,-.025],[-.11,-.058],[-.04,-.045],[0,-.028],[.04,-.045],[.11,-.058],[.145,-.025]],.026);
        }else if(stache==='short'){
          path([[-.068,-.048],[0,-.032],[.068,-.048]],.024);
        }
        if(mStyle==='open'||mStyle==='drop'||mouth>0){
          const openAmt=mStyle==='drop'?.78:mStyle==='open'?1:mouth;
          const my=-.088,mh=.019+.05*openAmt;
          oval(0,my,.044,mh,ink);
          if(openAmt>.25)oval(0,my-mh*.32,.026,mh*.38,'#e87888');
        }else if(mStyle==='line'||mStyle==='flat'){
          const tiltM=mStyle==='flat'?0:-.006;
          path([[-.034,-.080],[.034,-.080+tiltM]],.02);
        }else if(mStyle==='smirk'){
          path([[-.036,-.084],[.004,-.086],[.038,-.068]],.021);
        }else{
          const dy=mStyle==='smile'?-.048:mStyle==='frown'?.034:0;
          path(Array.from({length:9},(_,i)=>[(i-4)*.015,-.084+dy*Math.sin(i*Math.PI/8)]),.02);
        }
        ctx.restore();
      }
      // Optional side hair curls, blush, sweat drops, monocle, goatee & 2D comic hats
      if(sideHair){
        for(const s of [-1,1]){
          oval(s*.33,.03,.068,.095,hairColor,.024);
          oval(s*.31,-.04,.052,.065,hairColor,.020);
        }
      }
      if(!p.back){
        if(p.blush){for(const s of [-1,1])oval(s*.18,-.04,.045,.024,'rgba(242,135,148,.48)');}
        if(p.sweatDrops){
          for(const [dx,dy] of [[-.24,.10],[.23,.14]]){
            path([[dx,dy+.045],[dx-.022,dy],[dx,dy-.02],[dx+.022,dy]],.014,'#8ed6ff',true);
          }
        }
        if(monocle){
          const mx=.095+.058*gaze,my=.018;
          ctx.beginPath();ctx.arc(mx,my,.068,0,Math.PI*2);ctx.lineWidth=.016;ctx.strokeStyle='#f0be3d';ctx.stroke();
          path([[mx+.068,my],[mx+.11,my-.12],[mx+.09,my-.26]],.010,'#f0be3d');
        }
        if(goatee){path([[-.045,-.125],[.045,-.125],[0,-.22]],.016,ink,true);}
        if(p.teethGrin){
          path([[-.11,-.07],[.11,-.07],[.08,-.13],[-.08,-.13]],.018,'#ffffff',true);
          for(let tx=-.07;tx<=.07;tx+=.035)path([[tx,-.07],[tx,-.13]],.008,ink);
        }
      }
      const h2=p.hat2d??hat2d;
      if(h2==='newsboy'){
        path([[-.34,.22],[-.28,.42],[.18,.44],[.36,.28],[.30,.19],[-.32,.18]],.028,hatColor,true);
        path([[-.34,.20],[0,.24],[.32,.20]],.024,ink);
      }else if(h2==='feathered'){
        path([[-.36,.16],[-.22,.34],[.22,.34],[.36,.16],[0,.22]],.028,hatColor,true);
        path([[.18,.26],[.26,.46],[.36,.40],[.28,.24]],.022,hatAccent,true);
      }else if(h2==='shako'){
        path([[-.28,.22],[-.31,.52],[.31,.52],[.28,.22]],.028,'#1c1d2e',true);
        path([[-.29,.22],[-.29,.31],[.29,.31],[.29,.22]],.022,hatColor,true);
        oval(0,.28,.055,.055,hatAccent,.018);
      }else if(h2==='salakot'){
        path([[-.44,.19],[0,.46],[.44,.19],[0,.24]],.028,hatColor,true);
        oval(0,.46,.032,.032,hatAccent,.016);
      }
      hook('head');ctx.restore();
      drawing.hands=actorHands;drawing.feet=actorFeet;
      hook('overlay');hook('front');
      map.needsUpdate=true;
      if(nMapObj&&p.updateNormal!==false)nMapObj.update();
      return {hands:actorHands,feet:actorFeet};
    }
    function dispose(){
      for(const part of [mesh,shadow]){
        scene.remove(part);part.geometry.dispose();part.material.dispose();
        if(part.customDepthMaterial)part.customDepthMaterial.dispose();
      }
      map.dispose();if(nMapObj)nMapObj.tex.dispose();
    }
    return {mesh,shadow,pose,dispose};
  }

  // ── YOU CHANGE HISTORY PRESET: Bright Daylight Cel-Comic World + Chunky 3D Pill Character ──
  function _toonGradient(){
    const cv=document.createElement('canvas');cv.width=4;cv.height=1;
    const cx=cv.getContext('2d');
    cx.fillStyle='#a8a4b2';cx.fillRect(0,0,2,1);
    cx.fillStyle='#ffffff';cx.fillRect(2,0,2,1);
    const tex=new T.CanvasTexture(cv);
    tex.minFilter=tex.magFilter=T.NearestFilter;tex.generateMipmaps=false;
    return tex;
  }
  function comicDaylight(scene,opts={}){
    patchStableShadows();
    const {sky=0x4da6f2,horizon=0xbfe4ff,sunColor=0xfffaf0,sunInt=2.1,
      sunPos=[14,22,12],hemiInt=0.95,shadowBound=24,shadowMapSize=2048}=opts;
    scene.background=new T.Color(sky);
    const hemi=new T.HemisphereLight(horizon,0xd9b382,hemiInt);
    scene.add(hemi);
    const sun=new T.DirectionalLight(sunColor,sunInt);
    sun.position.set(...sunPos);
    sun.castShadow=true;
    sun.shadow.mapSize.set(shadowMapSize,shadowMapSize);
    sun.shadow.camera.near=0.5;sun.shadow.camera.far=80;
    sun.shadow.camera.left=-shadowBound;sun.shadow.camera.right=shadowBound;
    sun.shadow.camera.top=shadowBound;sun.shadow.camera.bottom=-shadowBound;
    sun.shadow.bias=-0.0005;
    scene.add(sun);
    return {hemi,sun};
  }
  // Chunky cel-shaded 3D pill/capsule character with thick uniform black inverted-hull outline,
  // round 3D head, facial expression canvas, thin stick limbs & crisp contact shadow.
  function pillActor(scene,options={}){
    const {ink=0x14121b,skin=0xf7ddc4,shirt=0xf5f5f7,accent=0xd6362c,scale=1,
      outlineScale=1.055,hat=null,hatColor=0x8a5a2b,bowtie=false,buttons=false,hair=true}=options;
    const grad=_toonGradient();
    const toon=(col)=>new T.MeshToonMaterial({color:col,gradientMap:grad});
    const hullMat=new T.MeshBasicMaterial({color:ink,side:T.BackSide});
    const outline=(mesh,s=outlineScale)=>{
      const h=new T.Mesh(mesh.geometry,hullMat);h.scale.setScalar(s);mesh.add(h);
      mesh.castShadow=true;mesh.receiveShadow=true;return mesh;
    };
    const root=new T.Group();root.scale.setScalar(scale);scene.add(root);
    // Crisp dark oval contact shadow
    const shadow=new T.Mesh(new T.CircleGeometry(0.42,28),
      new T.MeshBasicMaterial({color:0x14121b,transparent:true,opacity:0.28,depthWrite:false}));
    shadow.rotation.x=-Math.PI/2;shadow.position.y=0.006;root.add(shadow);
    // Legs (thin dark cylinders)
    const legGeo=new T.CylinderGeometry(0.026,0.026,0.62,8);
    const legMat=new T.MeshBasicMaterial({color:ink});
    const legL=new T.Mesh(legGeo,legMat);legL.position.set(-0.12,0.31,0);
    const legR=new T.Mesh(legGeo,legMat);legR.position.set(0.12,0.31,0);
    legL.castShadow=legR.castShadow=true;
    root.add(legL,legR);
    // Body group (torso + arms + head)
    const body=new T.Group();body.position.y=0.96;root.add(body);
    const torso=outline(new T.Mesh(new T.CapsuleGeometry(0.24,0.38,10,18),toon(shirt)),outlineScale);
    body.add(torso);
    if(bowtie){
      const bt=outline(new T.Mesh(new T.BoxGeometry(0.16,0.06,0.05),toon(accent)),1.12);
      bt.position.set(0,0.30,0.23);body.add(bt);
    }
    if(buttons){
      for(const by of [0.16,0.02,-0.12]){
        const b=new T.Mesh(new T.SphereGeometry(0.024,8,8),new T.MeshBasicMaterial({color:ink}));
        b.position.set(0,by,0.24);body.add(b);
      }
    }
    // Arms (pivoting at shoulders)
    const armGeo=new T.CylinderGeometry(0.024,0.024,0.46,8);armGeo.translate(0,-0.23,0);
    const armL=new T.Group();armL.position.set(-0.24,0.22,0);armL.add(new T.Mesh(armGeo,legMat));
    const armR=new T.Group();armR.position.set(0.24,0.22,0);armR.add(new T.Mesh(armGeo,legMat));
    body.add(armL,armR);
    // Round 3D head with cel shading + thick outline
    const head=new T.Group();head.position.y=0.62;body.add(head);
    const skull=outline(new T.Mesh(new T.SphereGeometry(0.29,20,16),toon(skin)),outlineScale);
    skull.scale.set(1.04,0.96,0.98);head.add(skull);
    if(hat==='cap'||hat==='helmet'){
      const dome=outline(new T.Mesh(new T.SphereGeometry(0.305,18,12,0,Math.PI*2,0,Math.PI*0.48),toon(hatColor)),1.04);
      dome.position.y=0.04;head.add(dome);
    }else if(hat==='tophat'||hat==='fedora'){
      const brim=outline(new T.Mesh(new T.CylinderGeometry(0.42,0.42,0.035,18),toon(hatColor)),1.05);
      brim.position.y=0.22;
      const crown=outline(new T.Mesh(new T.CylinderGeometry(0.24,0.27,hat==='tophat'?0.36:0.20,16),toon(hatColor)),1.05);
      crown.position.y=hat==='tophat'?0.40:0.32;
      head.add(brim,crown);
    }
    // Dynamic 2D facial expression canvas curved slightly in front of 3D head
    const fcv=document.createElement('canvas');fcv.width=fcv.height=256;
    const fcx=fcv.getContext('2d'),ftex=new T.CanvasTexture(fcv);
    ftex.colorSpace=T.SRGBColorSpace;
    const facePlane=new T.Mesh(new T.PlaneGeometry(0.44,0.44),
      new T.MeshBasicMaterial({map:ftex,transparent:true,depthWrite:false}));
    facePlane.position.set(0,0,0.295);head.add(facePlane);
    function paintFace(expr='happy',blink=0,mouthOpen=0){
      fcx.clearRect(0,0,256,256);
      fcx.strokeStyle='#14121b';fcx.fillStyle='#14121b';fcx.lineCap='round';fcx.lineJoin='round';
      if(hair&&!hat){
        fcx.beginPath();fcx.moveTo(48,54);fcx.quadraticCurveTo(128,28,208,60);
        fcx.lineWidth=14;fcx.stroke();
      }
      for(const s of [-1,1]){
        const ex=128+s*46,ey=118;
        if(blink>0.7||expr==='deadpan'){
          fcx.lineWidth=10;fcx.beginPath();fcx.moveTo(ex-20,ey);fcx.lineTo(ex+20,ey);fcx.stroke();
        }else if(expr==='happy'){
          fcx.lineWidth=10;fcx.beginPath();fcx.arc(ex,ey+8,18,Math.PI*1.12,Math.PI*1.88);fcx.stroke();
        }else if(expr==='angry'){
          fcx.beginPath();fcx.arc(ex,ey+4,9,0,Math.PI*2);fcx.fill();
          fcx.lineWidth=10;fcx.beginPath();fcx.moveTo(ex-22,ey-18-s*8);fcx.lineTo(ex+22,ey-18+s*8);fcx.stroke();
        }else if(expr==='shock'){
          fcx.lineWidth=8;fcx.beginPath();fcx.moveTo(ex-14,ey-14);fcx.lineTo(ex+14,ey+14);
          fcx.moveTo(ex+14,ey-14);fcx.lineTo(ex-14,ey+14);fcx.stroke();
        }else{
          fcx.beginPath();fcx.arc(ex,ey,10,0,Math.PI*2);fcx.fill();
        }
      }
      fcx.lineWidth=10;
      if(mouthOpen>0.15||expr==='shock'){
        fcx.beginPath();fcx.ellipse(128,166,18,14+14*mouthOpen,0,0,Math.PI*2);fcx.fill();
      }else if(expr==='happy'){
        fcx.beginPath();fcx.arc(128,154,22,0.18*Math.PI,0.82*Math.PI);fcx.stroke();
      }else if(expr==='angry'||expr==='sad'){
        fcx.beginPath();fcx.arc(128,184,22,1.18*Math.PI,1.82*Math.PI);fcx.stroke();
      }else{
        fcx.beginPath();fcx.moveTo(108,168);fcx.lineTo(148,168);fcx.stroke();
      }
      ftex.needsUpdate=true;
    }
    paintFace('happy',0,0);
    function pose(p={}){
      if(p.at)root.position.set(...p.at);
      if(p.yaw!==undefined)root.rotation.y=p.yaw;
      body.position.y=0.96+(p.bob??0);
      head.rotation.z=p.tilt??0;head.rotation.y=p.headYaw??0;
      if(p.crossedArms){
        armL.rotation.set(0,0,0.65);armR.rotation.set(0,0,-0.65);
      }else{
        armL.rotation.set(p.armLX??0,0,p.armLZ??0.18);
        armR.rotation.set(p.armRX??0,0,p.armRZ??-0.18);
      }
      paintFace(p.expression??'happy',p.blink??0,p.mouth??0);
    }
    return {root,body,head,armL,armR,legL,legR,shadow,pose};
  }


  // Deterministic physical walk-in / walk-out helper (prevents .visible teleporting).
  // Returns { x, bob, stride, moving } with smootherstep ease + 12f/step stride cycle.
  function walkTo(t,start,end,fromX,toX,opts={}){
    const dur=Math.max(1e-4,end-start);
    const u=smootherstep((t-start)/dur);
    const moving=t>start&&t<end;
    const freq=opts.freq??14;
    const bob=moving?Math.abs(Math.sin((t-start)*freq))*(opts.bobAmp??0.07):0;
    const stride=moving?Math.sin((t-start)*freq)*(opts.strideAmp??0.18):0;
    return {x:mix(fromX,toX,u),bob,stride,moving};
  }


  // ── ACTION-VERB CHOREOGRAPHY ENGINE (No Generic Wiggle: 4-Phase Anticipation -> Contact -> Hit-Stop -> Recoil) ──
  // 1. actionPunch(t, hitTime, dir=1): dir=+1 punches right, dir=-1 punches left.
  //    Returns { attacker, target, impact, shakeAmp } for both 2D actor() and 3D pillActor().
  function actionPunch(t,hitTime,dir=1,opts={}){
    const ant=opts.anticipation??0.16, str=opts.strike??0.08, hold=opts.hitStop??0.045;
    const rec=opts.recoil??0.30, rcv=opts.recover??0.22, kb=opts.knockback??0.42;
    const t0=hitTime-ant-str, tWind=hitTime-str, tEndHold=hitTime+hold, tPeakRec=tEndHold+rec*0.45, tDone=tEndHold+rec+rcv;
    let aDx=0,aLean=0,aTilt=0,pReach=0,tDx=0,tLean=0,tTilt=0,hatLift=0,impact=0,shakeAmp=0;
    let aExpr='angry',tExpr='deadpan';
    if(t>=t0&&t<tWind){
      const u=smootherstep((t-t0)/ant);
      aDx=-0.16*dir*u; aLean=-0.14*dir*u; aTilt=-0.10*dir*u; pReach=-0.38*u;
    }else if(t>=tWind&&t<hitTime){
      const u=1-Math.pow(2,-10*clamp((t-tWind)/str));
      aDx=mix(-0.16,0.28,u)*dir; aLean=mix(-0.14,0.22,u)*dir; aTilt=mix(-0.10,0.08,u)*dir; pReach=mix(-0.38,0.82,u);
    }else if(t>=hitTime&&t<tEndHold){
      aDx=0.28*dir; aLean=0.22*dir; aTilt=0.08*dir; pReach=0.82;
      tDx=0.14*dir; tLean=0.20*dir; tTilt=0.28*dir; hatLift=0.10; impact=1; shakeAmp=0.18; tExpr='shock';
    }else if(t>=tEndHold&&t<tDone){
      const uA=smootherstep((t-tEndHold)/(rec+rcv));
      aDx=mix(0.28,0,uA)*dir; aLean=mix(0.22,0,uA)*dir; aTilt=mix(0.08,0,uA)*dir; pReach=mix(0.82,0,uA);
      if(t<tPeakRec){
        const uR=smootherstep((t-tEndHold)/(tPeakRec-tEndHold));
        tDx=mix(0.14,kb,uR)*dir; tLean=mix(0.20,0.26,uR)*dir; tTilt=mix(0.28,0.36,uR)*dir; hatLift=mix(0.10,0.24,uR);
        tExpr='shock'; impact=Math.max(0,1-uR*1.4); shakeAmp=0.14*(1-uR);
      }else{
        const uB=smootherstep((t-tPeakRec)/(tDone-tPeakRec));
        tDx=mix(kb,kb*0.65,uB)*dir; tLean=mix(0.26,0,uB)*dir; tTilt=mix(0.36,0,uB)*dir; hatLift=mix(0.24,0,uB);
        tExpr=uB<0.6?'squint':'angry';
      }
    }else if(t>=tDone){
      tDx=kb*0.65*dir; aExpr='deadpan'; tExpr='angry';
    }
    const punchHand=[dir*(0.24+pReach*0.58),0.68+Math.max(0,pReach)*0.14];
    const guardHand=[-dir*0.26,0.58];
    return {
      attacker:{dx:aDx,lean:aLean,tilt:aTilt,gaze:dir,punchHand,guardHand,expression:aExpr},
      target:{dx:tDx,lean:tLean,tilt:tTilt,gaze:-dir,hatLift,expression:tExpr},
      impact,shakeAmp
    };
  }
  // 2. actionPull(t, start, end, dir=1): dir=+1 pulls toward +X (reaching toward -X, leaning toward +X).
  function actionPull(t,start,end,dir=1,opts={}){
    const dur=Math.max(0.2,end-start);
    const u=clamp((t-start)/dur);
    const reach=u<0.25?smootherstep(u/0.25):1;
    const tug=(u>=0.25&&u<0.88)?(0.5+0.5*Math.sin((u-0.25)*Math.PI*4)):0;
    const pullAmt=u>=0.25?smootherstep((u-0.25)/0.65)*(opts.dist??0.55):0;
    const lean=u<0.25?-0.16*dir*reach:(0.22+0.10*tug)*dir;
    return {
      puller:{dx:pullAmt*dir,lean,tilt:lean*0.6,gaze:-dir,
        hands:[[-dir*(0.42+0.20*reach),0.64],[-dir*(0.32+0.18*reach),0.56]],
        expression:tug>0.3?'squint':'angry'},
      pulled:{dx:pullAmt*dir,lean:-0.18*dir*tug,tilt:-0.20*dir*tug}
    };
  }
  // 3. actionPushProp(t, start, end, fromX, toX): hands stay locked on prop handle with forward lean & walk stride.
  function actionPushProp(t,start,end,fromX,toX,opts={}){
    const w=walkTo(t,start,end,fromX,toX,opts);
    const dir=toX>=fromX?1:-1;
    const gap=opts.propOffset??0.68;
    const lean=w.moving?0.18*dir:0;
    return {
      x:w.x,bob:w.bob,stride:w.stride,moving:w.moving,lean,gaze:dir,
      hands:[[dir*0.42,0.62],[dir*0.36,0.56]],
      propX:w.x+dir*gap
    };
  }
  // 4. actionHandOver(t, start, end, fromX, toX): giver extends arm, prop transfers at midpoint to receiver.
  function actionHandOver(t,start,end,fromX,toX,opts={}){
    const dur=Math.max(0.2,end-start), u=clamp((t-start)/dur);
    const dir=toX>=fromX?1:-1;
    const midX=(fromX+toX)*0.5;
    const extG=u<0.5?smootherstep(u/0.5):smootherstep((1-u)/0.5);
    const extR=u<0.35?0:(u<0.65?smootherstep((u-0.35)/0.30):smootherstep((1-u)/0.35));
    const propX=u<0.5?mix(fromX+dir*0.28,midX,smootherstep(u/0.5)):mix(midX,toX-dir*0.28,smootherstep((u-0.5)/0.5));
    const propY=(opts.y??0.66)+Math.sin(u*Math.PI)*0.08;
    return {
      giverHand:[dir*(0.24+0.34*extG),0.64+0.06*extG],
      receiverHand:[-dir*(0.24+0.32*extR),0.64+0.06*extR],
      propPos:[propX,propY,opts.z??0.08],
      transferred:u>=0.5
    };
  }

  
  // ═══════════════════════════════════════════════════════════════════════════
  // WORLD-SPACE HAND GRIPS, ANTI-FOOT-SLIDE GAITS, LIGHT TINT & RAYCAST AUDIT
  // (Adapted from Stick3D-Pack-v5 heistVideo.js & rig/motion.js)
  // ═══════════════════════════════════════════════════════════════════════════

  // True world-space hand position for attaching props to a 2D billboard actor
  function handWorldPos(actorObj, localOffset = [0.28, 1.05, 0.08]) {
    if (!actorObj || !actorObj.group) return new THREE.Vector3();
    actorObj.group.updateMatrixWorld(true);
    return actorObj.group.localToWorld(new THREE.Vector3(localOffset[0], localOffset[1], localOffset[2] ?? 0.08));
  }

  // Position a 2D billboard actor so its hand physically grips a 3D world target
  function placeByHand(actorObj, handLocal, worldTarget, camPos) {
    if (!actorObj || !actorObj.group || !worldTarget) return;
    const gx = worldTarget.x, gy = worldTarget.y, gz = worldTarget.z;
    const yaw = camPos ? Math.atan2(camPos.x - gx, camPos.z - gz) : actorObj.group.rotation.y;
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const lx = handLocal[0] ?? 0.28, ly = handLocal[1] ?? 1.05, lz = handLocal[2] ?? 0.06;
    actorObj.group.position.set(
      gx - (lx * cosY + lz * sinY),
      gy - ly,
      gz - (-lx * sinY + lz * cosY)
    );
    actorObj.group.rotation.y = yaw;
  }

  // Analytic anti-foot-slide gait generator (walk, run, waddle) with squash-and-stretch
  const GAITS = {
    walk:   { stride: 0.34, stance: 0.60, lift: 0.14, bob: 0.032, lean: 0.045, armAmp: 0.52, v0: 3.2 },
    run:    { stride: 0.52, stance: 0.40, lift: 0.32, bob: 0.072, lean: 0.165, armAmp: 0.92, v0: 7.5 },
    waddle: { stride: 0.44, stance: 0.50, lift: 0.22, bob: 0.048, lean: 0.11,  armAmp: 0.60, v0: 6.2 },
  };

  function gaitPose(gaitName = 'walk', cycleU = 0, speed = 2.4, facing = 1, jelly = 1.0) {
    const g = GAITS[gaitName] || GAITS.walk;
    const sp = Math.max(0, Math.min(1.15, speed / g.v0));
    const u = ((cycleU % 1) + 1) % 1;
    const bobPh = 0.5 - 0.5 * Math.cos(Math.PI * 4 * (u - g.stance * 0.5));
    const bobY = -g.bob * bobPh * sp;
    const sy = 1 + (0.08 * bobPh * sp - 0.04 * sp) * jelly;
    const sx = 1 / Math.sqrt(Math.max(0.75, sy));
    const swing = Math.sin(u * Math.PI * 2) * g.armAmp * sp;
    return {
      bobY,
      leanZ: -facing * g.lean * Math.min(1, sp * 1.1),
      scaleX: sx,
      scaleY: sy,
      armSwingL: swing,
      armSwingR: -swing,
      legStride: g.stride * Math.max(0.25, Math.min(1, sp)),
      legLift: g.lift * sp,
    };
  }

  // Tint 2D actor sprite by active room/scene light so cutouts never look pasted on
  function tintActorByLight(actorObj, hexColor = 0xffffff, strength = 0.35) {
    if (!actorObj || !actorObj.group) return;
    const base = new THREE.Color(0xffffff);
    const tintCol = new THREE.Color(hexColor);
    const finalCol = base.lerp(tintCol, Math.max(0, Math.min(1, strength)));
    actorObj.group.traverse((o) => {
      if (o.isMesh && o.material && o.material.color && o.material.map) {
        o.material.color.copy(finalCol);
      }
    });
  }

  // Automated 3D Raycast Occlusion & 9:16 Framing Audit Hook (for animation-code-critic)
  function auditFrame(scene, camera, actors = [], occluders = null) {
    const rc = new THREE.Raycaster();
    camera.updateMatrixWorld(true);
    const cp = camera.position.clone();
    const blockers = occluders || [];
    if (!occluders) {
      scene.traverse((o) => {
        if (o.isMesh && o.visible && !o.userData.__isActor && !o.userData.__isInkHull) blockers.push(o);
      });
    }
    // 6-direction camera inside-geometry check
    let inside = 0;
    const dirs = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
    for (const d of dirs) {
      rc.set(cp, new THREE.Vector3(...d));
      rc.far = 0.35;
      if (rc.intersectObjects(blockers, false).length > 0) inside++;
    }
    // Per-actor visibility, screen height fraction, edge-crop, and raycast occlusion check
    const acts = actors.map((item) => {
      const grp = item.group || item.obj || item;
      const name = item.name || grp.name || 'actor';
      const head = new THREE.Vector3();
      const foot = new THREE.Vector3();
      grp.updateMatrixWorld(true);
      grp.getWorldPosition(foot);
      head.copy(foot).add(new THREE.Vector3(0, item.height ?? 1.75, 0));
      const mid = foot.clone().lerp(head, 0.55);
      const pHead = head.clone().project(camera);
      const pFoot = foot.clone().project(camera);
      const inFrame = Math.abs(pHead.x) <= 0.92 && Math.abs(pFoot.x) <= 0.92 &&
                      pHead.y <= 0.96 && pFoot.y >= -0.96 && pHead.z < 1 && pHead.z > -1;
      const heightFrac = Math.abs(pHead.y - pFoot.y) * 0.5;
      const dir = mid.clone().sub(cp);
      const dist = dir.length();
      rc.set(cp, dir.normalize());
      rc.far = Math.max(0.05, dist - 0.25);
      const hits = rc.intersectObjects(blockers, false);
      const blocked = hits.length > 0;
      const blockerName = blocked ? (hits[0].object.name || 'mesh') : null;
      return { name, dist: +dist.toFixed(2), inFrame, heightFrac: +heightFrac.toFixed(3), blocked, blockerName };
    });
    return { cam: [+cp.x.toFixed(2), +cp.y.toFixed(2), +cp.z.toFixed(2)], inside, acts };
  }

  return {
    handWorldPos, placeByHand, GAITS, gaitPose, tintActorByLight, auditFrame,
    mix,ease,actionPunch,actionPull,actionPushProp,actionHandOver,walkTo,comicDaylight,pillActor,smootherstep,backOut,spring,whipMix,shake,keys,aim,limb,inked,truss,lipSyncEnvelope,buildCardNormalMap,
    patchStableShadows,snapShadowCenter,CHAR_RATIOS,cinematicLights,glowLamp,lightShaft,softSmoke,
    pbrBrickTex,pbrWoodTex,pbrCobbleTex,canyonTex,waterTex,EXPR,actor
  };
}


/* Reusable inked-3D hero props, character wardrobe, 3-layer set dressing & skyline backdrop helpers for stickmanKit(THREE) */
function assetKit(T, kit) {
  const ink = (m, th = 18) => (kit && kit.inked ? kit.inked(m, th) : m);
  const mat = (color, rough = 0.72, metal = 0.05) =>
    new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal });

  function addHat(char, style = 'cap', opts = {}) {
    const g = new T.Group();
    const primary = opts.color ?? 0x222634;
    const accent = opts.accent ?? 0xf4c430;
    if (style === 'kabuto') {
      const dome = ink(new T.Mesh(new T.CylinderGeometry(0.24, 0.34, 0.16, 12), mat(primary, 0.45, 0.3)));
      dome.position.y = 0.32;
      g.add(dome);
      const neckGuard = ink(new T.Mesh(new T.BoxGeometry(0.62, 0.16, 0.24), mat(opts.guardColor ?? 0xd93829, 0.55)));
      neckGuard.position.set(0, 0.22, -0.06);
      g.add(neckGuard);
      const crest = ink(new T.Mesh(new T.TorusGeometry(0.22, 0.028, 6, 16, Math.PI), mat(accent, 0.3, 0.5)));
      crest.rotation.z = Math.PI;
      crest.position.set(0, 0.44, 0.14);
      g.add(crest);
    } else if (style === 'tophat') {
      const brim = ink(new T.Mesh(new T.CylinderGeometry(0.38, 0.38, 0.03, 14), mat(primary)));
      brim.position.y = 0.28;
      const cyl = ink(new T.Mesh(new T.CylinderGeometry(0.24, 0.22, 0.34, 14), mat(primary)));
      cyl.position.y = 0.45;
      const band = ink(new T.Mesh(new T.CylinderGeometry(0.23, 0.23, 0.06, 14), mat(accent)));
      band.position.y = 0.33;
      g.add(brim, cyl, band);
    } else if (style === 'conical') {
      const cone = ink(new T.Mesh(new T.ConeGeometry(0.46, 0.22, 12), mat(opts.color ?? 0xd8b36a, 0.85)));
      cone.position.y = 0.36;
      g.add(cone);
    } else if (style === 'crown') {
      const base = ink(new T.Mesh(new T.CylinderGeometry(0.22, 0.19, 0.16, 6), mat(accent, 0.3, 0.6)));
      base.position.y = 0.35;
      g.add(base);
    } else {
      const crown = ink(new T.Mesh(new T.SphereGeometry(0.27, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(primary)));
      crown.position.y = 0.24;
      const visor = ink(new T.Mesh(new T.BoxGeometry(0.32, 0.03, 0.24), mat(accent)));
      visor.position.set(0, 0.25, 0.22);
      g.add(crown, visor);
    }
    if (char && char.head) char.head.add(g);
    return g;
  }

  function buildCart(parent, opts = {}) {
    const g = new T.Group();
    const wood = mat(opts.wood ?? 0x8f563b, 0.85);
    const rimMat = mat(opts.rim ?? 0x6b3e26, 0.8);
    const spokeMat = mat(opts.spoke ?? 0xe8a838, 0.7);
    const bed = ink(new T.Mesh(new T.BoxGeometry(2.2, 0.22, 1.3), wood));
    bed.position.y = 0.85;
    g.add(bed);
    [-0.6, 0.6].forEach((z) => {
      const rail = ink(new T.Mesh(new T.BoxGeometry(2.2, 0.32, 0.08), wood));
      rail.position.set(0, 1.1, z);
      g.add(rail);
    });
    const mkWheel = (z) => {
      const wg = new T.Group();
      wg.position.set(0, 0.72, z);
      const rim = ink(new T.Mesh(new T.TorusGeometry(0.68, 0.075, 8, 18), rimMat), 22);
      const hub = ink(new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 0.18, 10), rimMat));
      hub.rotation.x = Math.PI / 2;
      wg.add(rim, hub);
      for (let i = 0; i < 10; i++) {
        const sp = ink(new T.Mesh(new T.BoxGeometry(0.06, 1.28, 0.045), spokeMat));
        sp.rotation.z = (i * Math.PI) / 10;
        wg.add(sp);
      }
      return wg;
    };
    g.add(mkWheel(0.76), mkWheel(-0.76));
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    if (parent) parent.add(g);
    return g;
  }

  function buildCar(parent, opts = {}) {
    const g = new T.Group();
    const bodyCol = mat(opts.color ?? 0x3b82f6, 0.55, 0.15);
    const glass = mat(0x9bd6f5, 0.2, 0.1);
    const tire = mat(0x1f222c, 0.9);
    const chassis = ink(new T.Mesh(new T.BoxGeometry(3.2, 0.72, 1.55), bodyCol));
    chassis.position.y = 0.68;
    const cabin = ink(new T.Mesh(new T.BoxGeometry(1.65, 0.62, 1.38), bodyCol));
    cabin.position.set(-0.15, 1.32, 0);
    const wind = ink(new T.Mesh(new T.BoxGeometry(1.48, 0.44, 1.42), glass));
    wind.position.set(-0.15, 1.34, 0);
    g.add(chassis, cabin, wind);
    [[-1.0, 0.8], [1.0, 0.8], [-1.0, -0.8], [1.0, -0.8]].forEach(([x, z]) => {
      const w = ink(new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 0.24, 12), tire));
      w.rotation.x = Math.PI / 2;
      w.position.set(x, 0.36, z);
      g.add(w);
    });
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    if (parent) parent.add(g);
    return g;
  }

  function buildHouse(parent, opts = {}) {
    const g = new T.Group();
    const w = opts.width ?? 4.2;
    const h = opts.height ?? 3.0;
    const d = opts.depth ?? 3.6;
    const wall = ink(new T.Mesh(new T.BoxGeometry(w, h, d), mat(opts.wallColor ?? 0xd8b894, 0.85)));
    wall.position.y = h / 2;
    const roof = ink(new T.Mesh(new T.ConeGeometry(Math.max(w, d) * 0.78, 1.5, 4), mat(opts.roofColor ?? 0x5c3d2e, 0.8)));
    roof.rotation.y = Math.PI / 4;
    roof.position.y = h + 0.72;
    const door = ink(new T.Mesh(new T.BoxGeometry(0.85, 1.55, 0.1), mat(0x4a2f21, 0.8)));
    door.position.set(0, 0.78, d / 2 + 0.03);
    g.add(wall, roof, door);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    if (parent) parent.add(g);
    return g;
  }

  function buildTree(parent, opts = {}) {
    const g = new T.Group();
    const leafMat = mat(opts.leafColor ?? 0x4b8f3b, 0.85);
    if (!opts.shrub) {
      const trunk = ink(new T.Mesh(new T.CylinderGeometry(0.14, 0.22, 1.6, 7), mat(0x6e472b, 0.9)));
      trunk.position.y = 0.8;
      g.add(trunk);
    }
    const baseY = opts.shrub ? 0.38 : 1.95;
    [[0, 0, 0, 0.75], [-0.45, -0.15, 0.2, 0.52], [0.42, -0.1, -0.18, 0.55]].forEach(([x, y, z, r]) => {
      const puff = ink(new T.Mesh(new T.IcosahedronGeometry(r, 0), leafMat), 15);
      puff.position.set(x, baseY + y, z);
      g.add(puff);
    });
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    if (parent) parent.add(g);
    return g;
  }

  // ── LAYER 1: ARCHITECTURAL WALL TRIM (baseboard, wainscoting & pilasters) ──
  function buildWallTrim(parent, opts = {}) {
    const g = new T.Group();
    const width = opts.width ?? 8.0;
    const height = opts.height ?? 4.6;
    const trimMat = mat(opts.color ?? 0x3a2216, 0.55, 0.06);
    const panelMat = mat(opts.panelColor ?? 0x4b2d1d, 0.62, 0.05);
    // Baseboard + chair rail + crown molding
    const base = ink(new T.Mesh(new T.BoxGeometry(width, 0.22, 0.12), trimMat));
    base.position.set(0, 0.11, 0.06);
    const wainscot = ink(new T.Mesh(new T.BoxGeometry(width, 1.15, 0.06), panelMat));
    wainscot.position.set(0, 0.68, 0.03);
    const rail = ink(new T.Mesh(new T.BoxGeometry(width, 0.10, 0.14), trimMat));
    rail.position.set(0, 1.28, 0.07);
    const crown = ink(new T.Mesh(new T.BoxGeometry(width, 0.18, 0.16), trimMat));
    crown.position.set(0, height - 0.09, 0.08);
    g.add(base, wainscot, rail, crown);
    // Vertical wall pilasters
    const count = opts.pilasters ?? 3;
    for (let i = 0; i < count; i++) {
      const x = count === 1 ? 0 : -width * 0.44 + (i / (count - 1)) * width * 0.88;
      const pil = ink(new T.Mesh(new T.BoxGeometry(0.24, height, 0.16), trimMat));
      pil.position.set(x, height / 2, 0.08);
      g.add(pil);
    }
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    if (parent) parent.add(g);
    return g;
  }

  // ── LAYER 2A: FRAMED POSTER / SCHEDULE BOARD ──
  function buildPosterBoard(parent, opts = {}) {
    const g = new T.Group();
    const w = opts.width ?? 1.15, h = opts.height ?? 1.45;
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 320;
    const cx = cv.getContext('2d');
    cx.fillStyle = opts.bg ?? '#f2e4c4'; cx.fillRect(0, 0, 256, 320);
    cx.fillStyle = opts.accent ?? '#9e2a2b'; cx.fillRect(16, 16, 224, 58);
    cx.fillStyle = '#fff5dc'; cx.font = 'bold 28px sans-serif'; cx.textAlign = 'center';
    cx.fillText(opts.title ?? 'SCHEDULE', 128, 54);
    cx.fillStyle = '#241e2e'; cx.font = 'bold 20px sans-serif';
    const lines = opts.lines ?? ['08:00  MANILA', '12:00  CAVITE', '18:30  LAGUNA', '23:59  LAST TRIP'];
    lines.forEach((ln, idx) => cx.fillText(ln, 128, 122 + idx * 42));
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    const frame = ink(new T.Mesh(new T.BoxGeometry(w + 0.12, h + 0.12, 0.08), mat(0x2b1910, 0.5)));
    const paper = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex, roughness: 0.82 }));
    paper.position.z = 0.045;
    g.add(frame, paper);
    if (parent) parent.add(g);
    return g;
  }

  // ── LAYER 2B: MIDGROUND COUNTER / DESK CLUTTER CLUSTER ──
  function buildClutterCluster(parent, opts = {}) {
    const g = new T.Group();
    // Stacked ledger books
    const b1 = ink(new T.Mesh(new T.BoxGeometry(0.42, 0.07, 0.30), mat(0x7c2d2d, 0.78)));
    b1.position.set(-0.35, 0.035, 0);
    const b2 = ink(new T.Mesh(new T.BoxGeometry(0.36, 0.06, 0.26), mat(0x2d4f6b, 0.78)));
    b2.position.set(-0.34, 0.10, 0.02); b2.rotation.y = 0.22;
    // Ceramic mug
    const mug = ink(new T.Mesh(new T.CylinderGeometry(0.075, 0.068, 0.16, 12), mat(0xf3ede0, 0.28)));
    mug.position.set(0.28, 0.08, 0.05);
    // Paper stack + pen holder
    const papers = ink(new T.Mesh(new T.BoxGeometry(0.26, 0.04, 0.34), mat(0xf5eedc, 0.85)));
    papers.position.set(0.0, 0.02, -0.06); papers.rotation.y = -0.14;
    const cup = ink(new T.Mesh(new T.CylinderGeometry(0.055, 0.05, 0.14, 10), mat(0x262c3d, 0.5, 0.4)));
    cup.position.set(0.50, 0.07, -0.08);
    g.add(b1, b2, mug, papers, cup);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    if (parent) parent.add(g);
    return g;
  }

  // ── LAYER 3: FAR HORIZON CITY SKYLINE + GLOWING WINDOWS (NO BLACK VOID) ──
  function buildCitySkyline(parent, opts = {}) {
    const g = new T.Group();
    const count = opts.count ?? 14;
    const span = opts.span ?? 58;
    const zPos = opts.z ?? -26;
    const baseMat = mat(opts.color ?? 0x11172a, 0.92);
    const winMat = new T.MeshBasicMaterial({ color: opts.windowColor ?? 0xffd584 });
    let s = (opts.seed ?? 404) >>> 0;
    const rnd = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);

    for (let i = 0; i < count; i++) {
      const bw = 2.6 + rnd() * 3.2;
      const bh = 6.0 + rnd() * 11.5;
      const bx = -span / 2 + (i / (count - 1)) * span + (rnd() - 0.5) * 1.4;
      const bz = zPos - rnd() * 8.0;
      const bld = new T.Mesh(new T.BoxGeometry(bw, bh, 2.4), baseMat);
      bld.position.set(bx, bh / 2 - 1.0, bz);
      g.add(bld);
      // Warm lit window grid on front face
      const cols = Math.max(2, Math.floor(bw / 0.85));
      const rows = Math.max(3, Math.floor(bh / 1.45));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (rnd() < 0.42) {
            const win = new T.Mesh(new T.PlaneGeometry(0.32, 0.46), winMat);
            win.position.set(
              bx - bw * 0.34 + (c / Math.max(1, cols - 1)) * bw * 0.68,
              0.8 + r * 1.25,
              bz + 1.22
            );
            g.add(win);
          }
        }
      }
    }
    // Optional distant moon glow
    if (opts.moon !== false) {
      const moon = new T.Mesh(new T.CircleGeometry(2.1, 24), new T.MeshBasicMaterial({ color: 0xeaf2ff }));
      moon.position.set(opts.moonX ?? -12, opts.moonY ?? 15, zPos - 10);
      g.add(moon);
    }
    if (parent) parent.add(g);
    return g;
  }


  // Inverted-hull cartoon ink outline for 3D props & Poly Haven GLTF models (world.md Sec 3)
  function addInvertedHullInk(target, thickness = 0.032, color = 0x1b1622) {
    const hullMat = new T.MeshBasicMaterial({ color, side: T.BackSide });
    const added = [];
    target.traverse((obj) => {
      if (!obj.isMesh || !obj.geometry || obj.userData.__isInkHull) return;
      const hull = new T.Mesh(obj.geometry, hullMat);
      hull.scale.setScalar(1 + thickness);
      hull.userData.__isInkHull = true;
      obj.add(hull);
      added.push(hull);
    });
    return added;
  }

  // Procedural ground scuff / grime overlay plane to break up clean 3D floors
  function makeScuffOverlay(w = 6, d = 6, opts = {}) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 512;
    const cx = cv.getContext('2d');
    cx.clearRect(0, 0, 512, 512);
    let s = (opts.seed ?? 919) >>> 0;
    const rnd = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);
    const col = opts.color ?? '24,18,14';
    for (let i = 0; i < (opts.count ?? 65); i++) {
      const x = rnd() * 512, y = rnd() * 512, r = 14 + rnd() * 54;
      const g = cx.createRadialGradient(x, y, 0, x, y, r);
      const a = (0.04 + rnd() * 0.14) * (opts.opacity ?? 1.0);
      g.addColorStop(0, `rgba(${col},${a.toFixed(3)})`);
      g.addColorStop(1, `rgba(${col},0)`);
      cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, Math.PI * 2); cx.fill();
    }
    const tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    const mesh = new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.95, depthWrite: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(opts.x ?? 0, (opts.y ?? 0) + 0.012, opts.z ?? 0);
    mesh.receiveShadow = true;
    return mesh;
  }


  // Real-world toy-scale architectural reference constants (in meters)
  const WORLD_SCALE = { doorH: 2.15, doorW: 0.95, counterH: 0.90, crateSize: 0.70, lampPostH: 3.75 };

  // 3-Layer Painted Material Texture: large value drift (+-4-8%), directional brush strokes (+-3%),
  // edge wear/grime, and per-plank/tile variation (+-5% value, +-3 deg hue) -> texture energy >= 0.45.
  function makePaintedTex(opts = {}) {
    const size = opts.size ?? 512;
    const cv = document.createElement('canvas'); cv.width = cv.height = size;
    const cx = cv.getContext('2d');
    let s = (opts.seed ?? 31415) >>> 0;
    const rnd = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);
    const base = new T.Color(opts.color ?? 0x8b6a4e);
    const hsl = {}; base.getHSL(hsl);
    const toCss = (h, sa, l, a = 1) => `hsla(${Math.round(((h % 1) + 1) % 1 * 360)},${Math.round(Math.max(0, Math.min(1, sa)) * 100)}%,${Math.round(Math.max(0, Math.min(1, l)) * 100)}%,${a})`;

    cx.fillStyle = toCss(hsl.h, hsl.s, hsl.l);
    cx.fillRect(0, 0, size, size);

    // Optional plank/brick per-unit variation (+-5% lightness, +-3 deg hue)
    const rows = opts.rows ?? 8, cols = opts.cols ?? 1;
    const rh = size / rows, cw = size / cols;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const dh = ((rnd() - 0.5) * 6) / 360;
        const dl = (rnd() - 0.5) * 0.10;
        cx.fillStyle = toCss(hsl.h + dh, hsl.s, hsl.l + dl, 0.72);
        cx.fillRect(c * cw, r * rh, cw, rh);
        cx.strokeStyle = 'rgba(20,14,24,0.22)'; cx.lineWidth = 2;
        cx.strokeRect(c * cw + 1, r * rh + 1, cw - 2, rh - 2);
      }
    }
    // Layer 1: large soft value drift (+-4-8%)
    for (let i = 0; i < 18; i++) {
      const x = rnd() * size, y = rnd() * size, rad = size * (0.18 + rnd() * 0.25);
      const g = cx.createRadialGradient(x, y, 0, x, y, rad);
      const dl = (rnd() < 0.5 ? 1 : -1) * (0.04 + rnd() * 0.04);
      g.addColorStop(0, toCss(hsl.h, hsl.s, hsl.l + dl, 0.26));
      g.addColorStop(1, toCss(hsl.h, hsl.s, hsl.l, 0));
      cx.fillStyle = g; cx.fillRect(0, 0, size, size);
    }
    // Layer 2: brush strokes along grain (+-3%)
    const vertical = opts.grain === 'vertical';
    for (let i = 0; i < 240; i++) {
      const x = rnd() * size, y = rnd() * size, len = 28 + rnd() * 88;
      cx.strokeStyle = rnd() < 0.5 ? 'rgba(255,250,240,0.06)' : 'rgba(20,14,26,0.07)';
      cx.lineWidth = 1.5 + rnd() * 3.5;
      cx.beginPath();
      if (vertical) { cx.moveTo(x, y); cx.lineTo(x + (rnd() - 0.5) * 4, y + len); }
      else { cx.moveTo(x, y); cx.lineTo(x + len, y + (rnd() - 0.5) * 4); }
      cx.stroke();
    }
    // Layer 3: edge wear & corner grime
    const eg = cx.createRadialGradient(size / 2, size / 2, size * 0.28, size / 2, size / 2, size * 0.72);
    eg.addColorStop(0, 'rgba(0,0,0,0)');
    eg.addColorStop(1, 'rgba(18,12,22,0.20)');
    cx.fillStyle = eg; cx.fillRect(0, 0, size, size);

    const tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(opts.rx ?? 1, opts.ry ?? 1);
    return tex;
  }

  // Glossy Thick-Liquid Shader Material (mud, lava, oil, sauce, tar):
  // dark core floor + banded glossy specular highlights + grazing-angle translucent rim glow.
  function makeThickLiquidMat(opts = {}) {
    return new T.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uCoreColor: { value: new T.Color(opts.coreColor ?? 0x160e0b) },
        uEdgeColor: { value: new T.Color(opts.edgeColor ?? 0xb85224) },
        uSpecColor: { value: new T.Color(opts.specColor ?? 0xfff0d4) },
        uLightDir: { value: new T.Vector3(...(opts.lightDir ?? [0.45, 0.82, 0.35])).normalize() },
      },
      vertexShader: `
        varying vec3 vNorm; varying vec3 vView; varying vec2 vUv;
        void main(){
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNorm = normalize(normalMatrix * normal);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime; uniform vec3 uCoreColor; uniform vec3 uEdgeColor;
        uniform vec3 uSpecColor; uniform vec3 uLightDir;
        varying vec3 vNorm; varying vec3 vView; varying vec2 vUv;
        void main(){
          vec3 N = normalize(vNorm); vec3 V = normalize(vView); vec3 L = normalize(uLightDir);
          vec3 H = normalize(L + V);
          float ridge = sin(vUv.y * 28.0 - uTime * 3.2 + sin(vUv.x * 12.0) * 1.4) * 0.14;
          float ndh = max(0.0, dot(N, H) + ridge * 0.25);
          float specBand = smoothstep(0.92, 0.95, ndh) * 0.85 + smoothstep(0.78, 0.84, ndh) * 0.20;
          float fresnel = pow(1.0 - max(0.0, dot(N, V)), 2.6);
          vec3 col = mix(uCoreColor, uEdgeColor, fresnel * 0.85);
          col += uSpecColor * specBand;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }


  // ── YOU CHANGE HISTORY VISUAL-EXPLAINER OVERLAYS & IN-WORLD CALLOUTS ──
  function buildSpeechBubble(parent, text, opts = {}) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
    const cx = cv.getContext('2d');
    cx.fillStyle = '#ffffff'; cx.strokeStyle = '#14121b'; cx.lineWidth = 10;
    const r = 36, x = 20, y = 20, w = 472, h = 165;
    cx.beginPath();
    cx.moveTo(x + r, y); cx.lineTo(x + w - r, y); cx.quadraticCurveTo(x + w, y, x + w, y + r);
    cx.lineTo(x + w, y + h - r); cx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    cx.lineTo(x + w * 0.56, y + h); cx.lineTo(x + w * 0.48, y + h + 46); cx.lineTo(x + w * 0.44, y + h);
    cx.lineTo(x + r, y + h); cx.quadraticCurveTo(x, y + h, x, y + h - r);
    cx.lineTo(x, y + r); cx.quadraticCurveTo(x, y, x + r, y); cx.closePath();
    cx.fill(); cx.stroke();
    cx.fillStyle = '#14121b'; cx.font = 'bold 38px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    const lines = String(text).split('\n');
    lines.forEach((ln, i) => cx.fillText(ln, 256, 102 + (i - (lines.length - 1) / 2) * 46));
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: opts.depthTest ?? true }));
    sp.scale.set(opts.width ?? 2.4, opts.height ?? 1.2, 1);
    if (opts.pos) sp.position.set(...opts.pos);
    if (parent) parent.add(sp);
    return sp;
  }

  function buildCalloutArrow(parent, label, opts = {}) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 384;
    const cx = cv.getContext('2d');
    const col = opts.color ?? '#ff7a33';
    cx.font = '900 72px "Arial Black", sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.lineJoin = 'round'; cx.lineWidth = 16; cx.strokeStyle = '#14121b';
    cx.strokeText(label, 256, 86); cx.fillStyle = col; cx.fillText(label, 256, 86);
    if (opts.arrow !== false) {
      cx.fillStyle = col; cx.strokeStyle = '#14121b'; cx.lineWidth = 10;
      cx.beginPath();
      cx.moveTo(234, 148); cx.lineTo(278, 148); cx.lineTo(278, 258);
      cx.lineTo(324, 258); cx.lineTo(256, 352); cx.lineTo(188, 258);
      cx.lineTo(234, 258); cx.closePath();
      cx.fill(); cx.stroke();
    }
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.scale.set(opts.scale ?? 2.2, (opts.scale ?? 2.2) * 0.75, 1);
    if (opts.pos) sp.position.set(...opts.pos);
    if (parent) parent.add(sp);
    return sp;
  }

  function buildHeadlineProp(parent, headline, opts = {}) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 640;
    const cx = cv.getContext('2d');
    cx.fillStyle = '#f4efe2'; cx.fillRect(0, 0, 512, 640);
    cx.strokeStyle = '#14121b'; cx.lineWidth = 14; cx.strokeRect(7, 7, 498, 626);
    cx.fillStyle = '#14121b'; cx.font = 'italic bold 30px Georgia, serif'; cx.textAlign = 'center';
    cx.fillText(opts.paperName ?? 'THE DAILY GAZETTE', 256, 58);
    cx.fillRect(32, 82, 448, 6);
    cx.font = '900 58px "Arial Black", sans-serif';
    String(headline).split('\n').forEach((ln, i) => cx.fillText(ln, 256, 158 + i * 68));
    cx.font = 'bold 26px sans-serif';
    if (opts.subhead) cx.fillText(opts.subhead, 256, 330);
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    const mesh = new T.Mesh(new T.PlaneGeometry(opts.width ?? 1.6, opts.height ?? 2.0),
      new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }));
    if (opts.pos) mesh.position.set(...opts.pos);
    if (parent) parent.add(mesh);
    return mesh;
  }


  // ═══════════════════════════════════════════════════════════════════════════
  // SEMI-REALISTIC DAYLIGHT 3D WORLD BUILDERS (bg_realism_reference_1 & _2)
  // Deterministic PRNG only (zero unseeded RNG), high-key daylight + crisp shadows
  // ═══════════════════════════════════════════════════════════════════════════

  function makeSeededRnd(seed = 1337) {
    let s = (seed >>> 0) || 1;
    return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  }

  // 1. DENSE INSTANCED 3D GRASS FIELD (matches bg_realism_reference_1.png)
  function buildInstancedGrass(parent, opts = {}) {
    const count = opts.count ?? 900;
    const width = opts.width ?? 14;
    const depth = opts.depth ?? 18;
    const rnd = makeSeededRnd(opts.seed ?? 7711);

    // Tapered curved grass blade geometry (3-segment ribbon)
    const geo = new T.PlaneGeometry(opts.bladeWidth ?? 0.085, opts.bladeHeight ?? 0.55, 1, 3);
    geo.translate(0, (opts.bladeHeight ?? 0.55) * 0.5, 0);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const frac = y / (opts.bladeHeight ?? 0.55);
      pos.setX(i, pos.getX(i) * (1 - frac * 0.85)); // taper tip
      pos.setZ(i, frac * frac * 0.14);              // natural curve
    }
    geo.computeVertexNormals();

    const grassMat = new T.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.0,
      side: T.DoubleSide,
    });

    const mesh = new T.InstancedMesh(geo, grassMat, count);
    mesh.receiveShadow = true;
    mesh.castShadow = !!opts.castShadow;

    const dummy = new T.Object3D();
    const cBase = new T.Color(opts.baseColor ?? 0x4d8c2a);
    const cTip = new T.Color(opts.tipColor ?? 0x9fd13b);
    const cTmp = new T.Color();
    const baseData = [];

    for (let i = 0; i < count; i++) {
      const x = (rnd() - 0.5) * width;
      const z = (rnd() - 0.5) * depth;
      const sy = 0.55 + rnd() * 0.95;
      const sx = 0.75 + rnd() * 0.65;
      const ry = rnd() * Math.PI * 2;
      const rx = (rnd() - 0.5) * 0.32;
      const phase = rnd() * Math.PI * 2;

      dummy.position.set(x, 0, z);
      dummy.rotation.set(rx, ry, 0);
      dummy.scale.set(sx, sy, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      cTmp.copy(cBase).lerp(cTip, rnd() * 0.85);
      mesh.setColorAt(i, cTmp);
      baseData.push({ x, z, sx, sy, rx, ry, phase });
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    // Deterministic gentle wind sway updater
    mesh.userData.updateWind = (t, strength = 0.14) => {
      for (let i = 0; i < baseData.length; i++) {
        const d = baseData[i];
        const sway = Math.sin(t * 2.1 + d.phase + d.x * 0.35) * strength;
        dummy.position.set(d.x, 0, d.z);
        dummy.rotation.set(d.rx + sway, d.ry, sway * 0.4);
        dummy.scale.set(d.sx, d.sy, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };

    if (opts.pos) mesh.position.set(...opts.pos);
    if (parent) parent.add(mesh);
    return mesh;
  }

  // 2. REALISTIC-CARTOON BRANCHING LEAFY TREE WITH DAPPLED SHADOWS (bg_realism_reference_1.png)
  function buildLeafyTree(parent, opts = {}) {
    const g = new T.Group();
    const rnd = makeSeededRnd(opts.seed ?? 4421);
    const scale = opts.scale ?? 1.0;

    // Bark canvas texture with deep vertical grooves
    const bcv = document.createElement('canvas'); bcv.width = 256; bcv.height = 256;
    const bcx = bcv.getContext('2d');
    bcx.fillStyle = '#3b3029'; bcx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 180; i++) {
      const x = rnd() * 256, w = 2 + rnd() * 7;
      bcx.fillStyle = rnd() < 0.5 ? '#261d18' : '#53443a';
      bcx.fillRect(x, 0, w, 256);
    }
    const barkTex = new T.CanvasTexture(bcv);
    barkTex.colorSpace = T.SRGBColorSpace;
    barkTex.wrapS = barkTex.wrapT = T.RepeatWrapping;
    barkTex.repeat.set(2, 3);
    const barkMat = new T.MeshStandardMaterial({ map: barkTex, roughness: 0.94, metalness: 0.0 });

    // Tapered main trunk with flared roots
    const trunkH = opts.trunkHeight ?? 3.6;
    const trunk = new T.Mesh(new T.CylinderGeometry(0.28, 0.52, trunkH, 10), barkMat);
    trunk.position.y = trunkH * 0.5;
    trunk.castShadow = true; trunk.receiveShadow = true;
    g.add(trunk);

    // 5 flared root buttresses at ground contact
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2 + rnd() * 0.3;
      const root = new T.Mesh(new T.CylinderGeometry(0.08, 0.22, 0.9, 6), barkMat);
      root.position.set(Math.cos(ang) * 0.38, 0.28, Math.sin(ang) * 0.38);
      root.rotation.z = -Math.cos(ang) * 0.65;
      root.rotation.x = Math.sin(ang) * 0.65;
      root.castShadow = true; root.receiveShadow = true;
      g.add(root);
    }

    // Main angled branches
    const branchTips = [[0, trunkH + 1.2, 0]];
    const bCount = opts.branches ?? 5;
    for (let i = 0; i < bCount; i++) {
      const ang = (i / bCount) * Math.PI * 2 + rnd() * 0.45;
      const len = 1.8 + rnd() * 1.1;
      const tilt = 0.55 + rnd() * 0.38;
      const br = new T.Mesh(new T.CylinderGeometry(0.09, 0.21, len, 7), barkMat);
      const startY = trunkH * (0.68 + rnd() * 0.24);
      const dx = Math.cos(ang) * Math.sin(tilt) * len * 0.5;
      const dy = Math.cos(tilt) * len * 0.5;
      const dz = Math.sin(ang) * Math.sin(tilt) * len * 0.5;
      br.position.set(dx, startY + dy, dz);
      br.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        new T.Vector3(dx, dy, dz).normalize()
      );
      br.castShadow = true; br.receiveShadow = true;
      g.add(br);
      branchTips.push([dx * 2, startY + dy * 2, dz * 2]);
    }

    // Alpha-cutout leaf sprig cluster texture (casts real dappled sunlight shadows)
    const lcv = document.createElement('canvas'); lcv.width = 256; lcv.height = 256;
    const lcx = lcv.getContext('2d');
    lcx.clearRect(0, 0, 256, 256);
    const leafColors = opts.leafColors ?? ['#2c5918', '#3e7821', '#5c9c26', '#86bd32', '#a5d13d'];
    for (let i = 0; i < 42; i++) {
      const lx = 44 + rnd() * 168, ly = 44 + rnd() * 168;
      const rx = 14 + rnd() * 18, ry = 10 + rnd() * 13;
      const rot = rnd() * Math.PI;
      lcx.save();
      lcx.translate(lx, ly); lcx.rotate(rot);
      lcx.fillStyle = leafColors[Math.floor(rnd() * leafColors.length)];
      lcx.beginPath();
      lcx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      lcx.fill();
      lcx.restore();
    }
    const leafTex = new T.CanvasTexture(lcv);
    leafTex.colorSpace = T.SRGBColorSpace;
    const leafMat = new T.MeshStandardMaterial({
      map: leafTex,
      alphaTest: 0.42,
      roughness: 0.82,
      metalness: 0.0,
      side: T.DoubleSide,
    });

    // Inner shaded foliage volume puffs + outer crossed leaf-card clusters
    const innerMat = new T.MeshStandardMaterial({ color: opts.innerColor ?? 0x2a5219, roughness: 0.9 });
    const cardGeo = new T.PlaneGeometry(1.75, 1.75);
    branchTips.forEach(([tx, ty, tz]) => {
      const core = new T.Mesh(new T.IcosahedronGeometry(0.95 + rnd() * 0.4, 1), innerMat);
      core.position.set(tx, ty + 0.35, tz);
      core.castShadow = true; core.receiveShadow = true;
      g.add(core);
      for (let k = 0; k < 10; k++) {
        const card = new T.Mesh(cardGeo, leafMat);
        const r = 0.65 + rnd() * 1.15;
        const th = rnd() * Math.PI * 2;
        const ph = (rnd() - 0.35) * Math.PI * 0.65;
        card.position.set(
          tx + Math.cos(th) * Math.cos(ph) * r,
          ty + 0.45 + Math.sin(ph) * r * 0.85,
          tz + Math.sin(th) * Math.cos(ph) * r
        );
        card.rotation.set((rnd() - 0.5) * 1.2, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.9);
        const cs = 0.72 + rnd() * 0.55;
        card.scale.setScalar(cs);
        card.castShadow = true;
        card.receiveShadow = true;
        g.add(card);
      }
    });

    g.scale.setScalar(scale);
    if (opts.pos) g.position.set(...opts.pos);
    if (parent) parent.add(g);
    return g;
  }

  // 3. WEATHERED ASPHALT ROAD + GRAVEL SHOULDER + WOODEN FENCE (bg_realism_reference_1 & _2)
  function buildAsphaltRoad(parent, opts = {}) {
    const g = new T.Group();
    const width = opts.width ?? 8.4;
    const length = opts.length ?? 90;
    const rnd = makeSeededRnd(opts.seed ?? 9021);

    // Asphalt canvas with stone aggregate, subtle tire tracks, white edge & double yellow lines
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
    const cx = cv.getContext('2d');
    cx.fillStyle = '#474c54'; cx.fillRect(0, 0, 512, 512);
    // Subtle dark tire-wear lanes
    [135, 205, 307, 377].forEach((tx) => {
      const gr = cx.createLinearGradient(tx - 24, 0, tx + 24, 0);
      gr.addColorStop(0, 'rgba(20,22,26,0)');
      gr.addColorStop(0.5, 'rgba(20,22,26,0.22)');
      gr.addColorStop(1, 'rgba(20,22,26,0)');
      cx.fillStyle = gr; cx.fillRect(tx - 24, 0, 48, 512);
    });
    // Aggregate grain & fine speckles
    for (let i = 0; i < 3600; i++) {
      const v = 52 + Math.floor(rnd() * 48);
      cx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      cx.fillRect(rnd() * 512, rnd() * 512, 1.5 + rnd() * 2, 1.5 + rnd() * 2);
    }
    // Crisp white edge lines
    cx.fillStyle = '#eef1f5';
    cx.fillRect(24, 0, 12, 512);
    cx.fillRect(476, 0, 12, 512);
    // Double yellow center lines
    if (opts.doubleYellow !== false) {
      cx.fillStyle = '#eab321';
      cx.fillRect(246, 0, 8, 512);
      cx.fillRect(258, 0, 8, 512);
    }

    const roadTex = new T.CanvasTexture(cv);
    roadTex.colorSpace = T.SRGBColorSpace;
    roadTex.wrapS = roadTex.wrapT = T.RepeatWrapping;
    roadTex.repeat.set(1, Math.max(1, Math.round(length / 8)));
    roadTex.anisotropy = 8;

    const road = new T.Mesh(
      new T.PlaneGeometry(width, length),
      new T.MeshStandardMaterial({ map: roadTex, roughness: 0.72, metalness: 0.04 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.015;
    road.receiveShadow = true;
    g.add(road);

    // Textured gravel shoulder strips on both sides
    if (opts.shoulders !== false) {
      const gcv = document.createElement('canvas'); gcv.width = 256; gcv.height = 256;
      const gcx = gcv.getContext('2d');
      gcx.fillStyle = '#998e7c'; gcx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2400; i++) {
        const lum = 105 + Math.floor(rnd() * 78);
        gcx.fillStyle = `rgb(${lum},${lum - 8},${lum - 18})`;
        gcx.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 3, 2 + rnd() * 3);
      }
      const gravelTex = new T.CanvasTexture(gcv);
      gravelTex.colorSpace = T.SRGBColorSpace;
      gravelTex.wrapS = gravelTex.wrapT = T.RepeatWrapping;
      gravelTex.repeat.set(1, Math.max(1, Math.round(length / 5)));
      const gravelMat = new T.MeshStandardMaterial({ map: gravelTex, roughness: 0.96 });
      const shW = opts.shoulderWidth ?? 1.8;
      [-1, 1].forEach((side) => {
        const sh = new T.Mesh(new T.PlaneGeometry(shW, length), gravelMat);
        sh.rotation.x = -Math.PI / 2;
        sh.position.set(side * (width * 0.5 + shW * 0.5), 0.01, 0);
        sh.receiveShadow = true;
        g.add(sh);
      });
    }

    // Optional wooden roadside pasture fence (bg_realism_reference_1.png)
    if (opts.fence) {
      const postMat = new T.MeshStandardMaterial({ color: 0x5c4738, roughness: 0.92 });
      const wireMat = new T.MeshStandardMaterial({ color: 0x3b3d42, roughness: 0.6, metalness: 0.4 });
      const fenceOffset = width * 0.5 + (opts.shoulderWidth ?? 1.8) + 2.4;
      const sides = opts.fence === 'left' ? [-1] : opts.fence === 'right' ? [1] : [-1, 1];
      sides.forEach((side) => {
        const fx = side * fenceOffset;
        for (let z = -length * 0.45; z <= length * 0.45; z += 3.2) {
          const post = new T.Mesh(new T.CylinderGeometry(0.065, 0.08, 1.25, 6), postMat);
          post.position.set(fx, 0.62, z);
          post.castShadow = true; post.receiveShadow = true;
          g.add(post);
        }
        [0.45, 0.85, 1.12].forEach((ry) => {
          const rail = new T.Mesh(new T.BoxGeometry(0.03, 0.025, length * 0.9), wireMat);
          rail.position.set(fx, ry, 0);
          g.add(rail);
        });
      });
    }

    if (opts.pos) g.position.set(...opts.pos);
    if (parent) parent.add(g);
    return g;
  }

  // 4. BRIGHT HIGH-KEY DAYLIGHT SKY DOME + LAYERED CLOUDS + CRISP SUN (bg_realism_reference_2.png)
  function buildDaylightSky(scene, opts = {}) {
    const g = new T.Group();
    const zenith = new T.Color(opts.zenith ?? 0x2c6dd5);
    const mid = new T.Color(opts.mid ?? 0x7cb7f2);
    const horizon = new T.Color(opts.horizon ?? 0xe4eef8);

    const skyMat = new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: zenith },
        uMid: { value: mid },
        uHorizon: { value: horizon },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith; uniform vec3 uMid; uniform vec3 uHorizon;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
          col = mix(col, uZenith, smoothstep(0.24, 0.88, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const dome = new T.Mesh(new T.SphereGeometry(opts.radius ?? 140, 24, 16), skyMat);
    g.add(dome);

    // Layered flat-bottom stylized daylight clouds (bg_realism_reference_2.png)
    const rnd = makeSeededRnd(opts.seed ?? 5150);
    const cloudMat = new T.MeshStandardMaterial({ color: 0xf4f6f9, roughness: 0.92, metalness: 0.0 });
    const cloudCount = opts.clouds ?? 10;
    const cloudList = [];
    for (let i = 0; i < cloudCount; i++) {
      const cg = new T.Group();
      const ang = (i / cloudCount) * Math.PI * 2 + rnd() * 0.4;
      const dist = 48 + rnd() * 38;
      const cy = 14 + rnd() * 16;
      const puffs = 3 + Math.floor(rnd() * 3);
      for (let p = 0; p < puffs; p++) {
        const rx = 2.6 + rnd() * 3.8;
        const ry = 0.75 + rnd() * 0.7;
        const pf = new T.Mesh(new T.SphereGeometry(1, 14, 10), cloudMat);
        pf.scale.set(rx, ry, rx * 0.65);
        pf.position.set((p - (puffs - 1) * 0.5) * 2.4, p * 0.45, (rnd() - 0.5) * 1.4);
        cg.add(pf);
      }
      cg.position.set(Math.cos(ang) * dist, cy, Math.sin(ang) * dist);
      cg.lookAt(0, cy, 0);
      g.add(cg);
      cloudList.push({ cg, baseX: cg.position.x, speed: 0.25 + rnd() * 0.35 });
    }
    g.userData.updateClouds = (t) => {
      cloudList.forEach((c) => { c.cg.position.x = c.baseX + Math.sin(t * 0.05 * c.speed) * 4.5; });
    };

    // High-key daylight lighting + crisp shadows + atmospheric horizon fog
    let sun = null, hemi = null;
    if (opts.addLights !== false && scene) {
      hemi = new T.HemisphereLight(0xaad2ff, 0x7c8a62, opts.hemiIntensity ?? 0.72);
      sun = new T.DirectionalLight(0xfff7e6, opts.sunIntensity ?? 2.05);
      sun.position.set(...(opts.sunPos ?? [22, 34, 18]));
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      const sd = opts.shadowSpan ?? 24;
      sun.shadow.camera.left = -sd; sun.shadow.camera.right = sd;
      sun.shadow.camera.top = sd; sun.shadow.camera.bottom = -sd;
      sun.shadow.camera.near = 1; sun.shadow.camera.far = 110;
      sun.shadow.bias = -0.0005;
      scene.add(hemi, sun);
      if (opts.fog !== false) {
        scene.fog = new T.Fog(opts.fogColor ?? 0xd8e7f5, opts.fogNear ?? 38, opts.fogFar ?? 125);
      }
    }
    if (scene) scene.add(g);
    return { group: g, sun, hemi };
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // ROUNDED 3D GEOMETRY, CUTOUT WALLS, DRAPED CLOTH & TINTED OUTLINES
  // (Adapted from Stick3D-Pack-v5 lib.js — zero sharp BoxGeometry primitives)
  // ═══════════════════════════════════════════════════════════════════════════

  // Dark-tinted adaptive outline color (blends base hex toward deep indigo #1a1745)
  function tintOutlineColor(hex, amt = 0.62) {
    const c = new T.Color(hex);
    const o = new T.Color(0x1a1745);
    return c.lerp(o, amt);
  }

  // Smooth beveled box (vanilla Three.js ExtrudeGeometry — no external addon required)
  function buildRoundedBox(w, h, d, color = 0xc8b8a0, opts = {}) {
    const r = Math.max(0.01, Math.min(opts.radius ?? 0.05, w * 0.25, h * 0.25, d * 0.25));
    const sw = Math.max(0.01, w - r * 2);
    const sh = Math.max(0.01, h - r * 2);
    const s = new T.Shape();
    s.moveTo(-sw / 2, -sh / 2 - r);
    s.lineTo(sw / 2, -sh / 2 - r);
    s.quadraticCurveTo(sw / 2 + r, -sh / 2 - r, sw / 2 + r, -sh / 2);
    s.lineTo(sw / 2 + r, sh / 2);
    s.quadraticCurveTo(sw / 2 + r, sh / 2 + r, sw / 2, sh / 2 + r);
    s.lineTo(-sw / 2, sh / 2 + r);
    s.quadraticCurveTo(-sw / 2 - r, sh / 2 + r, -sw / 2 - r, sh / 2);
    s.lineTo(-sw / 2 - r, -sh / 2);
    s.quadraticCurveTo(-sw / 2 - r, -sh / 2 - r, -sw / 2, -sh / 2 - r);
    const geo = new T.ExtrudeGeometry(s, {
      depth: Math.max(0.01, d - r * 2),
      bevelEnabled: true,
      bevelThickness: r,
      bevelSize: r,
      bevelSegments: opts.segments ?? 3,
    });
    geo.center();
    const m = new T.Mesh(
      geo,
      opts.material ?? new T.MeshStandardMaterial({
        color,
        map: opts.map ?? null,
        roughness: opts.roughness ?? 0.78,
        metalness: opts.metalness ?? 0.04,
      })
    );
    m.castShadow = true; m.receiveShadow = true;
    if (opts.inked) addInvertedHullInk(m, opts.outlineThickness ?? 0.028, tintOutlineColor(color));
    return m;
  }

  // Smooth lathe-rounded cylinder (clean beveled edges & smooth normals for outlines)
  function buildRoundedCylinder(rt = 0.4, rb = 0.4, h = 1.0, color = 0x8b6a4e, opts = {}) {
    const r = Math.min(opts.radius ?? 0.06, rt * 0.4, rb * 0.4, h * 0.25);
    const pts = [
      new T.Vector2(0.001, -h / 2),
      new T.Vector2(Math.max(0.01, rb - r), -h / 2),
      new T.Vector2(rb, -h / 2 + r),
      new T.Vector2(rt, h / 2 - r),
      new T.Vector2(Math.max(0.01, rt - r), h / 2),
      new T.Vector2(0.001, h / 2),
    ];
    const geo = new T.LatheGeometry(pts, opts.segments ?? 20);
    const m = new T.Mesh(
      geo,
      opts.material ?? new T.MeshStandardMaterial({
        color,
        map: opts.map ?? null,
        roughness: opts.roughness ?? 0.75,
        metalness: opts.metalness ?? 0.05,
      })
    );
    m.castShadow = true; m.receiveShadow = true;
    if (opts.inked) addInvertedHullInk(m, opts.outlineThickness ?? 0.026, tintOutlineColor(color));
    return m;
  }

  // Real wall with true cutout doorways/windows/hatches (cameras can fly through cleanly)
  function buildHoleWall(w, h, holes = [], opts = {}) {
    const shape = new T.Shape();
    shape.moveTo(-w / 2, 0);
    shape.lineTo(w / 2, 0);
    shape.lineTo(w / 2, h);
    shape.lineTo(-w / 2, h);
    shape.closePath();
    holes.forEach(([hx, hy, hw, hh]) => {
      const hole = new T.Path();
      hole.moveTo(hx - hw / 2, hy);
      hole.lineTo(hx + hw / 2, hy);
      hole.lineTo(hx + hw / 2, hy + hh);
      hole.lineTo(hx - hw / 2, hy + hh);
      hole.closePath();
      shape.holes.push(hole);
    });
    const depth = opts.thickness ?? 0.24;
    const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    geo.translate(0, 0, -depth / 2);
    const m = new T.Mesh(
      geo,
      opts.material ?? new T.MeshStandardMaterial({
        color: opts.color ?? 0xc9b598,
        map: opts.map ?? null,
        roughness: opts.roughness ?? 0.85,
      })
    );
    m.castShadow = true; m.receiveShadow = true;
    if (opts.pos) m.position.set(...opts.pos);
    if (opts.rotY !== undefined) m.rotation.y = opts.rotY;
    return m;
  }

  // Soft curved/draped blanket mesh (replaces sharp rectangular BoxGeometry blankets)
  function buildDrapedBlanket(parent, opts = {}) {
    const w = opts.width ?? 1.45;
    const d = opts.depth ?? 1.35;
    const h = opts.height ?? 0.34;
    const geo = new T.PlaneGeometry(w, d, 16, 12);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const nx = x / (w * 0.5), nz = z / (d * 0.5);
      // Soft dome over sleeping body + gently draped edges + subtle fabric fold ripples
      const dome = Math.cos(nx * Math.PI * 0.48) * Math.cos(nz * Math.PI * 0.42);
      const fold = Math.sin(nx * 5.2 + nz * 2.1) * 0.022;
      const y = Math.max(0, dome * h + fold);
      pos.setY(i, y);
    }
    geo.computeVertexNormals();
    const m = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        color: opts.color ?? 0x5c3a28,
        map: opts.map ?? null,
        roughness: 0.92,
        side: T.DoubleSide,
      })
    );
    m.castShadow = true; m.receiveShadow = true;
    if (opts.pos) m.position.set(...opts.pos);
    if (parent) parent.add(m);
    return m;
  }

  // 5A. SCULPTED MULTI-PART REALISTIC-CARTOON SUV / POLICE VEHICLE (bg_realism_reference_2.png)
  function buildSUV(parent, opts = {}) {
    const g = new T.Group();
    const applyInk = (m) => (opts.inked ? ink(m, 24) : m);
    const bodyMat = new T.MeshStandardMaterial({
      color: opts.color ?? 0xf3f5f8,
      roughness: 0.28,
      metalness: 0.18,
    });
    const trimMat = new T.MeshStandardMaterial({ color: 0x22262e, roughness: 0.65, metalness: 0.2 });
    const chromeMat = new T.MeshStandardMaterial({ color: 0xd9dee6, roughness: 0.22, metalness: 0.82 });
    const glassMat = new T.MeshStandardMaterial({ color: 0x3b4d5e, roughness: 0.14, metalness: 0.35 });
    const redLightMat = new T.MeshStandardMaterial({ color: 0xd92626, emissive: 0x550808, roughness: 0.25 });
    const headLightMat = new T.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0x665c33, roughness: 0.2 });
    const tireMat = new T.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.92 });

    // Lower chassis + sculpted hood + rear bumper
    const body = applyInk(new T.Mesh(new T.BoxGeometry(2.05, 0.72, 4.45), bodyMat));
    body.position.set(0, 0.72, 0);
    const cabin = applyInk(new T.Mesh(new T.BoxGeometry(1.86, 0.68, 2.55), bodyMat));
    cabin.position.set(0, 1.38, -0.25);
    const frontBumper = applyInk(new T.Mesh(new T.BoxGeometry(2.12, 0.26, 0.28), trimMat));
    frontBumper.position.set(0, 0.44, 2.22);
    const rearBumper = applyInk(new T.Mesh(new T.BoxGeometry(2.12, 0.28, 0.30), bodyMat));
    rearBumper.position.set(0, 0.46, -2.22);
    const rearTrim = new T.Mesh(new T.BoxGeometry(2.14, 0.08, 0.32), trimMat);
    rearTrim.position.set(0, 0.56, -2.22);
    g.add(body, cabin, frontBumper, rearBumper, rearTrim);

    // Front grille + headlights + rear taillights
    const grille = new T.Mesh(new T.BoxGeometry(1.12, 0.26, 0.08), trimMat);
    grille.position.set(0, 0.76, 2.23);
    g.add(grille);
    [-0.72, 0.72].forEach((x) => {
      const hl = new T.Mesh(new T.BoxGeometry(0.42, 0.18, 0.08), headLightMat);
      hl.position.set(x, 0.80, 2.23);
      const tl = new T.Mesh(new T.BoxGeometry(0.48, 0.22, 0.08), redLightMat);
      tl.position.set(x, 0.82, -2.23);
      g.add(hl, tl);
    });

    // Recessed front & rear windshields + side windows
    const frontGlass = new T.Mesh(new T.PlaneGeometry(1.66, 0.56), glassMat);
    frontGlass.position.set(0, 1.38, 1.035);
    const rearGlass = new T.Mesh(new T.PlaneGeometry(1.58, 0.54), glassMat);
    rearGlass.rotation.y = Math.PI;
    rearGlass.position.set(0, 1.38, -1.535);
    [-0.935, 0.935].forEach((x) => {
      const sg = new T.Mesh(new T.PlaneGeometry(2.22, 0.50), glassMat);
      sg.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2;
      sg.position.set(x, 1.38, -0.25);
      g.add(sg);
    });
    g.add(frontGlass, rearGlass);

    // License plate canvas
    const pcv = document.createElement('canvas'); pcv.width = 160; pcv.height = 80;
    const pcx = pcv.getContext('2d');
    pcx.fillStyle = '#e8ecf2'; pcx.fillRect(0, 0, 160, 80);
    pcx.strokeStyle = '#1f2937'; pcx.lineWidth = 6; pcx.strokeRect(4, 4, 152, 72);
    pcx.fillStyle = '#111827'; pcx.font = 'bold 34px monospace'; pcx.textAlign = 'center'; pcx.textBaseline = 'middle';
    pcx.fillText(opts.plate ?? 'SO 1142', 80, 44);
    const plateTex = new T.CanvasTexture(pcv); plateTex.colorSpace = T.SRGBColorSpace;
    const plate = new T.Mesh(new T.PlaneGeometry(0.44, 0.22), new T.MeshStandardMaterial({ map: plateTex, roughness: 0.4 }));
    plate.rotation.y = Math.PI;
    plate.position.set(0, 0.68, -2.24);
    g.add(plate);

    // Side mirrors + roof rails + dual chrome exhaust
    [-1.08, 1.08].forEach((x) => {
      const mir = new T.Mesh(new T.BoxGeometry(0.22, 0.14, 0.16), trimMat);
      mir.position.set(x, 1.16, 0.85);
      const rail = new T.Mesh(new T.BoxGeometry(0.06, 0.06, 2.2), chromeMat);
      rail.position.set(x * 0.72, 1.75, -0.28);
      g.add(mir, rail);
    });
    [-0.58, -0.44].forEach((ex) => {
      const pipe = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.34, 10), chromeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(ex, 0.28, -2.32);
      g.add(pipe);
    });

    // Optional police roof lightbar (bg_realism_reference_2.png)
    if (opts.police) {
      const barBase = new T.Mesh(new T.BoxGeometry(1.36, 0.07, 0.22), trimMat);
      barBase.position.set(0, 1.76, 0.15);
      const redBar = new T.Mesh(new T.BoxGeometry(0.62, 0.11, 0.20),
        new T.MeshStandardMaterial({ color: 0xff2b2b, emissive: 0xaa1111, roughness: 0.2 }));
      redBar.position.set(-0.34, 1.83, 0.15);
      const blueBar = new T.Mesh(new T.BoxGeometry(0.62, 0.11, 0.20),
        new T.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x1133aa, roughness: 0.2 }));
      blueBar.position.set(0.34, 1.83, 0.15);
      g.add(barBase, redBar, blueBar);
    }

    // 4 multi-part wheels (tire + alloy rim + center hub)
    [[-1.02, 1.36], [1.02, 1.36], [-1.02, -1.36], [1.02, -1.36]].forEach(([x, z]) => {
      const wg = new T.Group();
      wg.position.set(x, 0.39, z);
      const tire = new T.Mesh(new T.CylinderGeometry(0.39, 0.39, 0.28, 16), tireMat);
      tire.rotation.z = Math.PI / 2;
      const rim = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 0.295, 12), chromeMat);
      rim.rotation.z = Math.PI / 2;
      wg.add(tire, rim);
      g.add(wg);
    });

    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    if (opts.pos) g.position.set(...opts.pos);
    if (opts.rotY !== undefined) g.rotation.y = opts.rotY;
    if (parent) parent.add(g);
    return g;
  }

  // 5B. MAIN STREET MULTI-PART STOREFRONT + AWNING + LAMP (bg_realism_reference_2.png)
  function buildStorefront(parent, opts = {}) {
    const g = new T.Group();
    const w = opts.width ?? 6.2;
    const h = opts.height ?? 5.6;
    const d = opts.depth ?? 4.8;
    const wallTex = makePaintedTex({ color: opts.wallColor ?? 0xb8523d, rows: 14, cols: 6, seed: opts.seed ?? 303 });
    const wallMat = new T.MeshStandardMaterial({ map: wallTex, roughness: 0.86 });
    const trimMat = new T.MeshStandardMaterial({ color: opts.trimColor ?? 0xd8cdb8, roughness: 0.72 });
    const darkMat = new T.MeshStandardMaterial({ color: 0x232730, roughness: 0.7 });
    const glassMat = new T.MeshStandardMaterial({ color: 0x43576b, roughness: 0.18, metalness: 0.25 });

    // Main brick body + decorative roof parapet cornice
    const body = new T.Mesh(new T.BoxGeometry(w, h, d), wallMat);
    body.position.y = h * 0.5;
    const cornice = new T.Mesh(new T.BoxGeometry(w + 0.28, 0.36, d + 0.28), trimMat);
    cornice.position.y = h + 0.14;
    const plinth = new T.Mesh(new T.BoxGeometry(w + 0.16, 0.55, d + 0.16), trimMat);
    plinth.position.y = 0.275;
    g.add(body, cornice, plinth);

    // Recessed ground-floor display windows + framed entrance door
    const fz = d * 0.5;
    [-w * 0.28, w * 0.28].forEach((wx) => {
      const frame = new T.Mesh(new T.BoxGeometry(w * 0.32, 1.85, 0.16), darkMat);
      frame.position.set(wx, 1.48, fz + 0.04);
      const pane = new T.Mesh(new T.PlaneGeometry(w * 0.28, 1.65), glassMat);
      pane.position.set(wx, 1.48, fz + 0.13);
      g.add(frame, pane);
    });
    const doorFrame = new T.Mesh(new T.BoxGeometry(1.15, 2.25, 0.18), darkMat);
    doorFrame.position.set(0, 1.125, fz + 0.04);
    const doorGlass = new T.Mesh(new T.PlaneGeometry(0.86, 1.85), glassMat);
    doorGlass.position.set(0, 1.24, fz + 0.14);
    g.add(doorFrame, doorGlass);

    // Slanted storefront awning
    const awning = new T.Mesh(
      new T.BoxGeometry(w * 0.92, 0.12, 1.25),
      new T.MeshStandardMaterial({ color: opts.awningColor ?? 0x2c4b75, roughness: 0.85 })
    );
    awning.position.set(0, 2.75, fz + 0.55);
    awning.rotation.x = 0.28;
    g.add(awning);

    // Upper-story framed windows with stone sills & lintels
    if (h >= 4.8) {
      [-w * 0.28, 0, w * 0.28].forEach((wx) => {
        const uw = new T.Mesh(new T.BoxGeometry(0.95, 1.35, 0.14), darkMat);
        uw.position.set(wx, h * 0.72, fz + 0.04);
        const up = new T.Mesh(new T.PlaneGeometry(0.78, 1.18), glassMat);
        up.position.set(wx, h * 0.72, fz + 0.12);
        const sill = new T.Mesh(new T.BoxGeometry(1.12, 0.12, 0.22), trimMat);
        sill.position.set(wx, h * 0.72 - 0.70, fz + 0.08);
        g.add(uw, up, sill);
      });
    }

    // Optional vintage sidewalk street lamp
    if (opts.lamp !== false) {
      const lx = w * 0.44, lz = fz + 1.45;
      const pole = new T.Mesh(new T.CylinderGeometry(0.055, 0.085, 3.6, 8), darkMat);
      pole.position.set(lx, 1.8, lz);
      const globe = new T.Mesh(
        new T.SphereGeometry(0.20, 10, 8),
        new T.MeshStandardMaterial({ color: 0xfff4d6, emissive: 0x443a20, roughness: 0.3 })
      );
      globe.position.set(lx, 3.72, lz);
      g.add(pole, globe);
    }

    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    if (opts.pos) g.position.set(...opts.pos);
    if (opts.rotY !== undefined) g.rotation.y = opts.rotY;
    if (parent) parent.add(g);
    return g;
  }

  return {
    addHat, buildCart, buildCar, buildHouse, buildTree,
    buildWallTrim, buildPosterBoard, buildClutterCluster, buildCitySkyline,
    addInvertedHullInk, makeScuffOverlay, WORLD_SCALE, makePaintedTex, makeThickLiquidMat, buildSpeechBubble, buildCalloutArrow, buildHeadlineProp,
    buildInstancedGrass, buildLeafyTree, buildAsphaltRoad, buildDaylightSky, buildSUV, buildStorefront,
    tintOutlineColor, buildRoundedBox, buildRoundedCylinder, buildHoleWall, buildDrapedBlanket
  };
}


function createStory(THREE, canvas, width = 1080, height = 1920) {
  const DURATION = 91.09;
  const FPS = 60;

  // Deterministic PRNG (ZERO unseeded RNG anywhere in story.js)
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rng = mulberry32(18441231);

  // Renderer & Scene
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9ec8eb);
  scene.fog = new THREE.FogExp2(0xdce8f4, 0.0065);

  const camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 240);

  // Initialize upgraded skill kits
  const kit = stickmanKit(THREE);
  const props = assetKit(THREE, kit);
  const rBox = (w, h, d, rad, mat) => props.buildRoundedBox(w, h, d, 0xc8b8a0, { radius: rad, material: mat });
  const rCyl = (rt, rb, h, rad, mat) => props.buildRoundedCylinder(rt, rb, h, 0x8b6a4e, { radius: rad, material: mat });
  const hWall = (w, h, thick, holes, mat) => props.buildHoleWall(w, h, holes.map(o => [o.x, o.y - o.h/2, o.w, o.h]), { thickness: thick, material: mat });
  kit.patchStableShadows();

  // Lighting rig (smoothly interpolated across connected 3D world flights)
  const hemi = new THREE.HemisphereLight(0xfff4df, 0x6a5c4f, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.55);
  sun.position.set(14, 22, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 95;
  const S_EXT = 16;
  sun.shadow.camera.left = -S_EXT;
  sun.shadow.camera.right = S_EXT;
  sun.shadow.camera.top = S_EXT;
  sun.shadow.camera.bottom = -S_EXT;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.025;
  scene.add(sun);
  scene.add(sun.target);

  const fillLight = new THREE.DirectionalLight(0xc2dcff, 0.45);
  fillLight.position.set(-10, 8, 12);
  scene.add(fillLight);

  // Shared PBR Textures
  const woodTex = kit.pbrWoodTex({ base: '#8c5e3c', grain: '#5e3b21', seed: 11 });
  const darkWoodTex = kit.pbrWoodTex({ base: '#4f3220', grain: '#2e1b10', seed: 22 });
  const warmWallTex = props.makePaintedTex({ color: 0xebd8b7, seed: 33 });
  const creamPlasterTex = props.makePaintedTex({ color: 0xf2e6cf, seed: 44 });
  const brickTex = kit.pbrBrickTex({ base: '#9e4e3a', mortar: '#d8ccb8', seed: 55 });
  const cobbleTex = kit.pbrCobbleTex({ base: '#8e8a82', grout: '#55514a', seed: 66 });
  cobbleTex.map.wrapS = cobbleTex.map.wrapT = THREE.RepeatWrapping;
  cobbleTex.map.repeat.set(9, 2.5);
  cobbleTex.bumpMap.wrapS = cobbleTex.bumpMap.wrapT = THREE.RepeatWrapping;
  cobbleTex.bumpMap.repeat.set(9, 2.5);

  const darkWoodMat = new THREE.MeshStandardMaterial({ map: darkWoodTex.map, bumpMap: darkWoodTex.bumpMap, bumpScale: 0.03, roughness: 0.78 });
  const medWoodMat = new THREE.MeshStandardMaterial({ map: woodTex.map, bumpMap: woodTex.bumpMap, bumpScale: 0.03, roughness: 0.82 });
  const trimStoneMat = new THREE.MeshStandardMaterial({ color: 0xc8beae, roughness: 0.88 });
  const aoMat = new THREE.MeshBasicMaterial({ color: 0x120e0b, transparent: true, opacity: 0.28, depthWrite: false });

  // Helper: Grounded contact shadow (AO strip) under furniture/counters/beds
  function addContactAO(parent, w, d, x, z, y = 0.012) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), aoMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  // Helper: Architectural molding, baseboard, and corner timber columns (Round 6 Realism)
  function addRoomArchitecture(parent, roomW, roomH, backZ, sideX, opts = {}) {
    const trimCol = opts.mat || darkWoodMat;
    // Crown molding along top of back wall
    const crown = rBox(roomW + 0.1, 0.20, 0.22, 0.02, trimCol);
    crown.position.set(0, roomH - 0.16, backZ + 0.16);
    parent.add(crown);
    // Baseboard along bottom of back wall
    const baseB = rBox(roomW + 0.1, 0.18, 0.12, 0.015, trimCol);
    baseB.position.set(0, 0.09, backZ + 0.15);
    parent.add(baseB);
    // Vertical timber pilasters / columns framing left, center-flanks, right
    const xs = opts.pilasters || [-sideX + 0.15, sideX - 0.15];
    xs.forEach((px) => {
      const col = rBox(0.24, roomH, 0.26, 0.03, trimCol);
      col.position.set(px, roomH * 0.5, backZ + 0.16);
      col.castShadow = true; col.receiveShadow = true;
      parent.add(col);
      // Column plinth
      const plinth = rBox(0.34, 0.28, 0.34, 0.02, trimCol);
      plinth.position.set(px, 0.14, backZ + 0.16);
      parent.add(plinth);
    });
    // Exposed ceiling rafters
    if (opts.rafters) {
      for (let rx = -sideX + 1.1; rx <= sideX - 1.1; rx += 2.2) {
        const rafter = rBox(0.18, 0.22, 5.8, 0.02, trimCol);
        rafter.position.set(rx, roomH - 0.24, backZ + 3.0);
        parent.add(rafter);
      }
    }
  }

  // Helper: Sculpted colonial brass hanging lantern housing (replaces bare glowing orbs!)
  function addSculptedLantern(parent, pos, opts = {}) {
    const g = new THREE.Group();
    const brass = new THREE.MeshStandardMaterial({ color: 0x3b2c1d, roughness: 0.45, metalness: 0.65 });
    const glass = new THREE.MeshStandardMaterial({ color: opts.color || 0xffd27a, emissive: opts.color || 0xffb84d, emissiveIntensity: 1.4, roughness: 0.25 });
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 8), brass);
    chain.position.y = 0.48;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 6), brass);
    cap.position.y = 0.18;
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.10, 0.26, 6), glass);
    core.position.y = 0.0;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.10, 0.07, 6), brass);
    base.position.y = -0.15;
    g.add(chain, cap, core, base);
    g.position.set(pos[0], pos[1], pos[2]);
    parent.add(g);
    const pt = new THREE.PointLight(opts.color || 0xffcf78, opts.intensity || 1.35, opts.distance || 8.5, 1.8);
    pt.position.set(pos[0], pos[1] - 0.05, pos[2]);
    parent.add(pt);
    return g;
  }

  // Helper: create crisp CanvasTexture sign/calendar/poster
  function makeSignMesh(w, h, drawFn, opts = {}) {
    const cw = opts.cw || 768;
    const ch = opts.ch || Math.round(cw * (h / w));
    const cv = document.createElement('canvas');
    cv.width = cw; cv.height = ch;
    const ctx = cv.getContext('2d');
    drawFn(ctx, cw, ch);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.02 });
    const grp = new THREE.Group();
    const frameDepth = opts.depth || 0.08;
    const border = opts.border || 0.09;
    const frameMat = new THREE.MeshStandardMaterial({ color: opts.frameColor || 0x4b2f1d, roughness: 0.78 });
    const frame = rBox(w + border * 2, h + border * 2, frameDepth, 0.025, frameMat);
    frame.castShadow = true; frame.receiveShadow = true;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    face.position.z = frameDepth * 0.5 + 0.008;
    grp.add(frame, face);
    grp.userData.canvas = cv;
    grp.userData.ctx = ctx;
    grp.userData.tex = tex;
    grp.userData.redraw = (fn) => { fn(ctx, cw, ch); tex.needsUpdate = true; };
    return grp;
  }

  // Helper: build detailed burlap rice sack
  function buildRiceSack(labelText = 'BIGAS', scale = 1.0) {
    const g = new THREE.Group();
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    const cx = cv.getContext('2d');
    cx.fillStyle = '#d6bc8e'; cx.fillRect(0, 0, 512, 512);
    cx.strokeStyle = 'rgba(120,86,48,0.25)'; cx.lineWidth = 2;
    for (let i = 0; i < 512; i += 10) {
      cx.beginPath(); cx.moveTo(i, 0); cx.lineTo(i, 512); cx.stroke();
      cx.beginPath(); cx.moveTo(0, i); cx.lineTo(512, i); cx.stroke();
    }
    cx.fillStyle = '#a83328'; cx.fillRect(0, 195, 512, 118);
    cx.fillStyle = '#f8f0dc'; cx.font = 'bold 88px Georgia, serif';
    cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillText(labelText, 256, 256);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const bodyMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 16), bodyMat);
    body.scale.set(1.0, 1.32, 0.86);
    body.position.y = 0.44;
    body.castShadow = true; body.receiveShadow = true;
    const rope = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.032, 8, 18), new THREE.MeshStandardMaterial({ color: 0x6e4724, roughness: 0.9 }));
    rope.rotation.x = Math.PI / 2; rope.position.y = 0.86;
    const topRuffle = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.20, 12), new THREE.MeshStandardMaterial({ color: 0xcab082, roughness: 0.92 }));
    topRuffle.rotation.x = Math.PI; topRuffle.position.y = 0.96;
    g.add(body, rope, topRuffle);
    g.scale.setScalar(scale);
    g.name = 'rice_sack';
    return g;
  }

  // Helper: varied shelf props (clay jar, corked glass bottle, woven basket)
  function buildJar(r, h, col) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.55, metalness: 0.06 });
    const body = rCyl(r, r * 0.82, h, 0.03, mat);
    body.position.y = h * 0.5;
    const lip = new THREE.Mesh(new THREE.TorusGeometry(r * 0.68, 0.025, 8, 14), mat);
    lip.rotation.x = Math.PI / 2; lip.position.y = h;
    g.add(body, lip);
    return g;
  }

  function buildGlassBottle(h, col) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.22, metalness: 0.12 });
    const body = rCyl(0.085, 0.085, h * 0.62, 0.02, mat);
    body.position.y = h * 0.31;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.055, h * 0.32, 10), mat);
    neck.position.y = h * 0.76;
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.06, 8), new THREE.MeshStandardMaterial({ color: 0xb88b54, roughness: 0.9 }));
    cork.position.y = h * 0.95;
    g.add(body, neck, cork);
    return g;
  }

  function buildSpiceBasket(r = 0.16, h = 0.15) {
    const g = new THREE.Group();
    const bMat = new THREE.MeshStandardMaterial({ color: 0xc29152, roughness: 0.92 });
    const tub = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.78, h, 14), bMat);
    tub.position.y = h * 0.5;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.022, 6, 14), new THREE.MeshStandardMaterial({ color: 0x8f6232, roughness: 0.9 }));
    rim.rotation.x = Math.PI / 2; rim.position.y = h;
    const fill = new THREE.Mesh(new THREE.SphereGeometry(r * 0.86, 10, 8), new THREE.MeshStandardMaterial({ color: 0xd9a03b, roughness: 0.88 }));
    fill.scale.set(1, 0.42, 1); fill.position.y = h * 0.95;
    g.add(tub, rim, fill);
    return g;
  }

  function tintActor(act, hexCol, strength = 0.22) {
    if (!act || !act.mesh || !act.mesh.material || !act.mesh.material.color) return;
    act.mesh.material.color.setHex(0xffffff).lerp(new THREE.Color(hexCol), strength);
  }

  function registerActor(act, name, height = 1.78) {
    act.mesh.userData.__isActor = true;
    act.shadow.userData.__isActor = true;
    act.mesh.name = name;
    return { act, name, height, obj: act.mesh };
  }

  // =========================================================================
  // ONE CONNECTED 1844 MANILA 3D WORLD (ZERO TELEPORTING — CONTINUOUS STREET!)
  // Z1 Tindahan (X=0) -> Z2 Bedroom (X=12) -> Z3 Plaza (X=26) -> Z4 Palace (X=40) -> Z5 Kitchen (X=52)
  // =========================================================================
  const X_Z1 = 0;
  const X_Z2 = 12;
  const X_Z3 = 26;
  const X_Z4 = 40;
  const X_Z5 = 52;

  // Continuous 1844 Manila Cobblestone Avenue & Curbstones connecting ALL 5 zones!
  const mainStreet = new THREE.Mesh(
    new THREE.PlaneGeometry(88, 22),
    new THREE.MeshStandardMaterial({ map: cobbleTex.map, bumpMap: cobbleTex.bumpMap, bumpScale: 0.035, roughness: 0.92 })
  );
  mainStreet.rotation.x = -Math.PI / 2;
  mainStreet.position.set(26, -0.02, 7.2);
  mainStreet.receiveShadow = true;
  scene.add(mainStreet);

  // Stone curbstone dividing interior sidewalks & street
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x767068, roughness: 0.92 });
  const curbstone = rBox(82, 0.14, 0.30, 0.03, curbMat);
  curbstone.position.set(26, 0.05, 2.75);
  curbstone.receiveShadow = true;
  scene.add(curbstone);

  // Connecting colonial street lamp posts along the street between zones (creates rich 3D parallax during whip-flights!)
  [6.0, 17.5, 34.5, 46.2].forEach((lx) => {
    const post = new THREE.Group();
    const pole = rCyl(0.06, 0.10, 3.6, 0.02, new THREE.MeshStandardMaterial({ color: 0x26242a, roughness: 0.55, metalness: 0.6 }));
    pole.position.y = 1.8;
    const arm = rBox(0.65, 0.08, 0.08, 0.02, new THREE.MeshStandardMaterial({ color: 0x26242a, roughness: 0.55, metalness: 0.6 }));
    arm.position.set(0.28, 3.55, 0);
    const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 1), new THREE.MeshStandardMaterial({ color: 0xffe09c, emissive: 0xffbe55, emissiveIntensity: 1.1 }));
    bulb.position.set(0.55, 3.35, 0);
    post.add(pole, arm, bulb);
    post.position.set(lx, 0, 2.25);
    scene.add(post);
  });

  // Connecting exterior colonial stucco dividers between adjoining buildings (so flying between zones looks like a continuous street block!)
  [6.0, 46.2].forEach((bx) => {
    const alleyWall = rBox(2.2, 5.4, 0.45, 0.04, new THREE.MeshStandardMaterial({ map: brickTex.map, bumpMap: brickTex.bumpMap, bumpScale: 0.03, roughness: 0.9 }));
    alleyWall.position.set(bx, 2.7, -2.9);
    const eave = rBox(2.4, 0.25, 1.1, 0.03, new THREE.MeshStandardMaterial({ color: 0x7a3426, roughness: 0.85 }));
    eave.position.set(bx, 5.35, -2.55);
    scene.add(alleyWall, eave);
  });

  // =========================================================================
  // ZONE 1 (X = 0): TINDAHAN NI ALING ROSA (1844 MANILA STOREFRONT & COUNTER)
  // =========================================================================
  const Z1 = new THREE.Group();
  Z1.position.set(X_Z1, 0, 0);
  scene.add(Z1);

  const z1Floor = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.14, 6.2), medWoodMat);
  z1Floor.position.set(0, -0.05, -0.8); z1Floor.receiveShadow = true;
  Z1.add(z1Floor);

  const z1BackWall = new THREE.Mesh(new THREE.BoxGeometry(10.2, 5.5, 0.26), new THREE.MeshStandardMaterial({ map: warmWallTex, roughness: 0.88 }));
  z1BackWall.position.set(0, 2.75, -3.2); z1BackWall.receiveShadow = true;
  Z1.add(z1BackWall);
  const z1Wainscot = new THREE.Mesh(new THREE.BoxGeometry(10.1, 1.28, 0.30), darkWoodMat);
  z1Wainscot.position.set(0, 0.64, -3.14);
  const z1ChairRail = rBox(10.15, 0.09, 0.34, 0.02, darkWoodMat);
  z1ChairRail.position.set(0, 1.30, -3.12);
  Z1.add(z1Wainscot, z1ChairRail);

  const z1LeftWall = hWall(6.4, 5.5, 0.26, [{ x: 0.2, y: 2.2, w: 1.5, h: 1.7 }], new THREE.MeshStandardMaterial({ map: creamPlasterTex, roughness: 0.88 }));
  z1LeftWall.rotation.y = Math.PI / 2; z1LeftWall.position.set(-4.8, 0, -0.2);
  Z1.add(z1LeftWall);
  // Right wall has real arched colonial doorway opening connecting toward Z2!
  const z1RightWall = hWall(6.4, 5.5, 0.26, [{ x: 0.5, y: 1.35, w: 1.4, h: 2.55 }], new THREE.MeshStandardMaterial({ map: creamPlasterTex, roughness: 0.88 }));
  z1RightWall.rotation.y = Math.PI / 2; z1RightWall.position.set(4.8, 0, -0.2);
  Z1.add(z1RightWall);

  // Architectural moldings, pilasters & exposed rafters (Round 6 Realism)
  addRoomArchitecture(Z1, 9.8, 5.4, -3.2, 4.7, { pilasters: [-4.55, -2.35, 2.35, 4.55], rafters: true });

  const z1RoofBeam = rBox(10.6, 0.30, 0.42, 0.04, darkWoodMat);
  z1RoofBeam.position.set(0, 4.82, 0.45);
  Z1.add(z1RoofBeam);

  // Hero Shop Signboard mounted HIGH & CLEANLY framed (slightly narrower 3.85m so NEVER clipped!)
  const z1ShopSign = makeSignMesh(3.85, 0.58, (ctx, w, h) => {
    ctx.fillStyle = '#5c2419'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e5be67'; ctx.lineWidth = 10; ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#fdf3d6'; ctx.font = 'bold 52px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('TINDAHAN NI ALING ROSA', w / 2, h / 2 + 2);
  }, { frameColor: 0x3b1f12, border: 0.08 });
  z1ShopSign.position.set(0, 3.92, -2.96);
  Z1.add(z1ShopSign);

  // Hero Wall Calendar "DISYEMBRE 1844"
  const z1Calendar = makeSignMesh(1.48, 1.56, (ctx, w, h) => {
    ctx.fillStyle = '#fbf4e2'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#9e2620'; ctx.fillRect(0, 0, w, h * 0.24);
    ctx.fillStyle = '#fff9eb'; ctx.font = 'bold 46px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('DISYEMBRE 1844', w / 2, h * 0.125);
    ctx.fillStyle = '#2a221d'; ctx.font = 'bold 34px sans-serif';
    ctx.fillText('LUNES 30   |   MARTES 31', w / 2, h * 0.36);
    ctx.beginPath(); ctx.arc(w * 0.50, h * 0.64, 128, 0, Math.PI * 2);
    ctx.strokeStyle = '#c4261f'; ctx.lineWidth = 16; ctx.stroke();
    ctx.fillStyle = '#1b1614'; ctx.font = 'bold 148px Georgia, serif';
    ctx.fillText('31', w * 0.50, h * 0.65);
    ctx.fillStyle = '#9e2620'; ctx.font = 'bold 34px sans-serif';
    ctx.fillText('ARAW NG BAYARAN', w * 0.50, h * 0.90);
  }, { frameColor: 0x4a2c18, border: 0.07 });
  z1Calendar.position.set(0.15, 2.48, -2.98);
  Z1.add(z1Calendar);

  // Wooden shop counter with decorative front wood paneling + grounded AO strip
  const z1CounterBase = rBox(5.2, 0.82, 0.86, 0.04, medWoodMat);
  z1CounterBase.position.set(-0.35, 0.41, -0.35); z1CounterBase.castShadow = true; z1CounterBase.receiveShadow = true;
  const z1CounterTop = rBox(5.44, 0.11, 1.04, 0.03, darkWoodMat);
  z1CounterTop.position.set(-0.35, 0.865, -0.35); z1CounterTop.castShadow = true; z1CounterTop.receiveShadow = true;
  Z1.add(z1CounterBase, z1CounterTop);
  [-1.9, -0.35, 1.2].forEach((px) => {
    const panel = rBox(1.25, 0.52, 0.04, 0.015, darkWoodMat);
    panel.position.set(px, 0.42, 0.08);
    Z1.add(panel);
  });
  addContactAO(Z1, 5.5, 1.15, -0.35, -0.35);

  // Counter Props: Open Utang Ledger + Brass Balance Scale
  const z1Ledger = rBox(0.56, 0.07, 0.42, 0.015, new THREE.MeshStandardMaterial({ color: 0xa42822, roughness: 0.72 }));
  z1Ledger.position.set(-1.55, 0.955, -0.22); z1Ledger.rotation.y = 0.14;
  const z1LedgerPage = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.02, 0.34), new THREE.MeshStandardMaterial({ color: 0xf7ecd2, roughness: 0.85 }));
  z1LedgerPage.position.set(-1.55, 0.995, -0.22); z1LedgerPage.rotation.y = 0.14;
  Z1.add(z1Ledger, z1LedgerPage);

  const scaleGrp = new THREE.Group();
  const scaleMat = new THREE.MeshStandardMaterial({ color: 0xd4a644, roughness: 0.32, metalness: 0.72 });
  const scaleBase = rCyl(0.14, 0.18, 0.08, 0.02, scaleMat); scaleBase.position.y = 0.04;
  const scalePost = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.48, 10), scaleMat); scalePost.position.y = 0.28;
  const scaleArm = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.025), scaleMat); scaleArm.position.y = 0.48;
  [-0.21, 0.21].forEach((px) => {
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.04, 12), scaleMat);
    pan.position.set(px, 0.31, 0);
    scaleGrp.add(pan);
  });
  scaleGrp.add(scaleBase, scalePost, scaleArm);
  scaleGrp.position.set(-2.45, 0.92, -0.35);
  Z1.add(scaleGrp);

  // Left & Right Wall Shelves with brackets + VARIED jars, corked glass bottles, and spice baskets!
  [-2.85, 2.75].forEach((sx, si) => {
    [1.65, 2.45].forEach((sy, row) => {
      const plank = rBox(2.25, 0.08, 0.46, 0.02, darkWoodMat);
      plank.position.set(sx, sy, -2.85);
      Z1.add(plank);
      // Corbel shelf brackets
      [-0.82, 0.82].forEach((bx) => {
        const br = rBox(0.08, 0.22, 0.32, 0.015, darkWoodMat);
        br.position.set(sx + bx, sy - 0.14, -2.90);
        Z1.add(br);
      });
      const cols = si === 0 ? [0xb55a34, 0x2e6b4a, 0xd8a84a, 0x8f342c] : [0x3d5c82, 0xc77a38, 0x6b4b32, 0xa83b32];
      for (let k = 0; k < 4; k++) {
        let item;
        if ((k + row) % 3 === 0) item = buildGlassBottle(0.38, cols[(k + row) % 4]);
        else if ((k + row) % 3 === 1) item = buildSpiceBasket(0.15, 0.16);
        else item = buildJar(0.12, 0.28 + (k % 2) * 0.07, cols[(k + row) % 4]);
        item.position.set(sx - 0.80 + k * 0.53, sy + 0.04, -2.84);
        Z1.add(item);
      }
    });
  });

  // Woven bilao basket with mangoes + stacked floor rice sacks
  const bilao = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.38, 0.14, 18), new THREE.MeshStandardMaterial({ color: 0xc29354, roughness: 0.9 }));
  bilao.position.set(-2.85, 0.07, 0.85);
  Z1.add(bilao);
  for (let m = 0; m < 6; m++) {
    const ang = (m / 6) * Math.PI * 2;
    const mango = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf0be32, roughness: 0.52 }));
    mango.scale.set(1.25, 0.85, 0.95);
    mango.position.set(-2.85 + Math.cos(ang) * 0.20, 0.18, 0.85 + Math.sin(ang) * 0.20);
    Z1.add(mango);
  }
  const bgSack1 = buildRiceSack('BIGAS', 0.95); bgSack1.position.set(2.85, 0.0, -1.65); bgSack1.rotation.y = -0.35;
  const bgSack2 = buildRiceSack('BIGAS', 0.90); bgSack2.position.set(3.45, 0.0, -1.15); bgSack2.rotation.y = -0.6;
  Z1.add(bgSack1, bgSack2);

  const heroSack = buildRiceSack('BIGAS', 0.88);
  heroSack.position.set(0.82, 0.92, -0.32);
  Z1.add(heroSack);

  addSculptedLantern(Z1, [-3.1, 3.72, -0.5], { color: 0xffd27a, intensity: 1.4, distance: 8.5 });
  addSculptedLantern(Z1, [3.1, 3.72, -0.5], { color: 0xffd27a, intensity: 1.4, distance: 8.5 });

  const pot = rCyl(0.28, 0.22, 0.45, 0.03, new THREE.MeshStandardMaterial({ color: 0xa65032, roughness: 0.85 }));
  pot.position.set(3.85, 0.225, 1.2);
  const shrub = props.buildLeafyTree(null, { pos: [3.85, 0.1, 1.2], scale: 0.42, leafColor: 0x3b7a3e });
  Z1.add(pot, shrub);
  // Round 8 Foreground Parallax: colonial wooden hitching posts flanking street foreground
  [-2.75, 2.85].forEach((px) => {
    const hPost = rCyl(0.08, 0.10, 0.92, 0.02, darkWoodMat);
    hPost.position.set(px, 0.46, 3.35);
    const hCap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), darkWoodMat);
    hCap.position.set(px, 0.95, 3.35);
    Z1.add(hPost, hCap);
  });

  // =========================================================================
  // ZONE 2 (X = 12): PEDRO'S 1844 BEDROOM (CONNECTED NEXT DOOR!)
  // =========================================================================
  const Z2 = new THREE.Group();
  Z2.position.set(X_Z2, 0, 0);
  scene.add(Z2);

  const z2Floor = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.14, 7.6), darkWoodMat);
  z2Floor.position.set(0, -0.06, 0); z2Floor.receiveShadow = true;
  Z2.add(z2Floor);

  const z2BackWall = hWall(9.6, 5.4, 0.26, [{ x: 1.35, y: 2.55, w: 1.85, h: 1.65 }], medWoodMat);
  z2BackWall.position.set(0, 0, -2.55);
  Z2.add(z2BackWall);

  // Starry night sky backing behind capiz window cutout
  const nightSkyCv = document.createElement('canvas');
  nightSkyCv.width = 512; nightSkyCv.height = 512;
  const ncx = nightSkyCv.getContext('2d');
  const nGrad = ncx.createLinearGradient(0, 0, 0, 512);
  nGrad.addColorStop(0, '#0a1230'); nGrad.addColorStop(1, '#1d3261');
  ncx.fillStyle = nGrad; ncx.fillRect(0, 0, 512, 512);
  ncx.fillStyle = '#fff2be'; ncx.beginPath(); ncx.arc(340, 155, 52, 0, Math.PI * 2); ncx.fill();
  ncx.fillStyle = '#111d42'; ncx.beginPath(); ncx.arc(362, 142, 46, 0, Math.PI * 2); ncx.fill();
  ncx.fillStyle = '#ffffff';
  for (let s = 0; s < 36; s++) {
    ncx.beginPath(); ncx.arc(rng() * 512, rng() * 440, 2 + rng() * 3.2, 0, Math.PI * 2); ncx.fill();
  }
  const nightTex = new THREE.CanvasTexture(nightSkyCv);
  nightTex.colorSpace = THREE.SRGBColorSpace;
  const z2NightBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.8), new THREE.MeshBasicMaterial({ map: nightTex }));
  z2NightBackdrop.position.set(1.35, 2.55, -2.85);
  Z2.add(z2NightBackdrop);

  // Recessed Capiz window frame, mullions, sill & linen side curtains!
  const mullionMat = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.78 });
  const winV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.65, 0.14), mullionMat); winV.position.set(1.35, 2.55, -2.55);
  const winH = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.07, 0.14), mullionMat); winH.position.set(1.35, 2.55, -2.55);
  const winTop = rBox(2.12, 0.12, 0.30, 0.02, mullionMat); winTop.position.set(1.35, 3.40, -2.48);
  const winSill = rBox(2.12, 0.10, 0.34, 0.02, mullionMat); winSill.position.set(1.35, 1.70, -2.48);
  const curtainMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb2, roughness: 0.92 });
  const curL = rBox(0.32, 1.82, 0.10, 0.04, curtainMat); curL.position.set(0.38, 2.55, -2.38);
  const curR = rBox(0.32, 1.82, 0.10, 0.04, curtainMat); curR.position.set(2.32, 2.55, -2.38);
  Z2.add(winV, winH, winTop, winSill, curL, curR);

  const z2LeftWall = new THREE.Mesh(new THREE.BoxGeometry(0.26, 5.4, 7.6), medWoodMat); z2LeftWall.position.set(-4.6, 2.7, 0);
  const z2RightWall = new THREE.Mesh(new THREE.BoxGeometry(0.26, 5.4, 7.6), medWoodMat); z2RightWall.position.set(4.6, 2.7, 0);
  Z2.add(z2LeftWall, z2RightWall);
  addRoomArchitecture(Z2, 9.2, 5.4, -2.55, 4.45, { pilasters: [-4.35, -2.2, 4.35], rafters: true });

  kit.lightShaft(Z2, [1.5, 3.2, -2.5], [0.2, 0.5, 0.4], { color: 0x9ec0ff, opacity: 0.16, rTop: 0.45, rBottom: 1.55 });

  // Wooden Bed Frame + Grounded AO + Sculpted Pillow + Draped Blanket
  const bedBase = rBox(2.75, 0.36, 1.48, 0.05, darkWoodMat);
  bedBase.position.set(-0.35, 0.34, -0.55); bedBase.castShadow = true; bedBase.receiveShadow = true;
  const bedHead = rBox(0.16, 1.38, 1.56, 0.04, darkWoodMat); bedHead.position.set(-1.72, 0.76, -0.55);
  const bedFoot = rBox(0.14, 0.92, 1.56, 0.04, darkWoodMat); bedFoot.position.set(1.02, 0.52, -0.55);
  const mattress = rBox(2.58, 0.24, 1.38, 0.09, new THREE.MeshStandardMaterial({ color: 0xefe7d3, roughness: 0.92 }));
  mattress.position.set(-0.35, 0.60, -0.55); mattress.receiveShadow = true;
  Z2.add(bedBase, bedHead, bedFoot, mattress);
  addContactAO(Z2, 2.95, 1.75, -0.35, -0.55);

  const pillow = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 14), new THREE.MeshStandardMaterial({ color: 0xfaf6eb, roughness: 0.88 }));
  pillow.scale.set(0.88, 0.44, 1.35); pillow.position.set(-1.18, 0.80, -0.55);
  Z2.add(pillow);

  const z2Blanket = props.buildDrapedBlanket(Z2, { width: 1.65, depth: 1.42, height: 0.34, color: 0x3b6e8c, pos: [0.18, 0.74, -0.44] });

  // Nightstand + Sculpted Oil Lamp + Pitcher
  const nightstand = rBox(0.68, 0.72, 0.58, 0.03, darkWoodMat);
  nightstand.position.set(-2.25, 0.36, -1.25);
  Z2.add(nightstand);
  addContactAO(Z2, 0.82, 0.72, -2.25, -1.25);
  kit.glowLamp(Z2, [-2.25, 0.92, -1.25], { color: 0xffb85c, radius: 0.11, intensity: 1.25, distance: 6.5 });
  const pitcher = buildJar(0.09, 0.24, 0x9c5a38); pitcher.position.set(-2.05, 0.72, -1.12);
  Z2.add(pitcher);

  // Salakot hat hung neatly on wooden wall peg
  const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 8), darkWoodMat);
  peg.rotation.x = Math.PI / 2; peg.position.set(-1.35, 2.25, -2.38);
  const wallSalakot = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.24, 18), new THREE.MeshStandardMaterial({ color: 0xd4a652, roughness: 0.82 }));
  wallSalakot.rotation.x = Math.PI * 0.42; wallSalakot.position.set(-1.35, 2.20, -2.26);
  const salakotTip = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), new THREE.MeshStandardMaterial({ color: 0x6b451c, roughness: 0.7 }));
  salakotTip.position.set(-1.35, 2.16, -2.14);
  Z2.add(peg, wallSalakot, salakotTip);

  // Woven Geometric Pandan Banig Mat (Round 6 Realism — replaces flat tan slab!)
  const banigCv = document.createElement('canvas');
  banigCv.width = 512; banigCv.height = 256;
  const bcx = banigCv.getContext('2d');
  bcx.fillStyle = '#c9a362'; bcx.fillRect(0, 0, 512, 256);
  bcx.strokeStyle = '#9c7338'; bcx.lineWidth = 4;
  for (let i = 0; i < 512; i += 16) { bcx.beginPath(); bcx.moveTo(i, 0); bcx.lineTo(i, 256); bcx.stroke(); }
  for (let j = 0; j < 256; j += 16) { bcx.beginPath(); bcx.moveTo(0, j); bcx.lineTo(512, j); bcx.stroke(); }
  bcx.strokeStyle = '#8f2d24'; bcx.lineWidth = 14; bcx.strokeRect(14, 14, 484, 228);
  bcx.strokeStyle = '#2d5c46'; bcx.lineWidth = 6; bcx.strokeRect(32, 32, 448, 192);
  const banigTex = new THREE.CanvasTexture(banigCv); banigTex.colorSpace = THREE.SRGBColorSpace;
  const banig = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.025, 1.35), new THREE.MeshStandardMaterial({ map: banigTex, roughness: 0.94 }));
  banig.position.set(-0.2, 0.015, 0.78);
  // Wooden slippers (bakya) beside the bed
  [-0.55, -0.32].forEach((sx, si) => {
    const bakya = rBox(0.14, 0.05, 0.28, 0.015, new THREE.MeshStandardMaterial({ color: 0x7c4824, roughness: 0.8 }));
    bakya.position.set(sx, 0.04, 0.42); bakya.rotation.y = si === 0 ? 0.12 : -0.18;
    Z2.add(bakya);
  });

  const baul = rBox(1.15, 0.58, 0.62, 0.04, darkWoodMat); baul.position.set(1.85, 0.29, -1.65);
  const z2Sack = buildRiceSack('BIGAS', 0.82); z2Sack.position.set(2.35, 0, -0.55); z2Sack.rotation.y = -0.45;
  const z2Pic = makeSignMesh(0.75, 0.92, (ctx, w, h) => {
    ctx.fillStyle = '#d8c7a4'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#4e735c'; ctx.fillRect(40, 220, w - 80, h - 260);
    ctx.fillStyle = '#e5a94e'; ctx.beginPath(); ctx.arc(w * 0.5, 160, 60, 0, Math.PI * 2); ctx.fill();
  }, { frameColor: 0x3a2315, border: 0.05 });
  z2Pic.position.set(-0.35, 2.45, -2.40);
  Z2.add(baul, banig, z2Sack, z2Pic);

  // =========================================================================
  // ZONE 3 (X = 26): DAYLIGHT 1844 MANILA TOWN PLAZA (CONNECTED DOWN THE STREET!)
  // =========================================================================
  const Z3 = new THREE.Group();
  Z3.position.set(X_Z3, 0, 0);
  scene.add(Z3);

  const z3Sky = props.buildDaylightSky(Z3, { radius: 68, cloudCount: 11 });

  const z3Plaza = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshStandardMaterial({ map: cobbleTex.map, bumpMap: cobbleTex.bumpMap, bumpScale: 0.03, roughness: 0.92 })
  );
  z3Plaza.rotation.x = -Math.PI / 2; z3Plaza.position.set(0, 0.005, -2.0); z3Plaza.receiveShadow = true;
  Z3.add(z3Plaza);

  // Dedicated stone-bordered green park lawn beds (ZERO grass on cobblestone road or indoor floors!)
  const lawnMat = new THREE.MeshStandardMaterial({ color: 0x3b6e35, roughness: 0.95 });
  [-6.2, 6.2].forEach((gx) => {
    const border = rBox(3.4, 0.14, 6.8, 0.03, trimStoneMat);
    border.position.set(gx, 0.07, -4.6); border.receiveShadow = true;
    const soil = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.16, 6.45), lawnMat);
    soil.position.set(gx, 0.08, -4.6); soil.receiveShadow = true;
    Z3.add(border, soil);
  });
  const z3GrassL = props.buildInstancedGrass(Z3, { width: 2.7, depth: 5.9, count: 240, pos: [-6.2, 0.15, -4.6] });
  const z3GrassR = props.buildInstancedGrass(Z3, { width: 2.7, depth: 5.9, count: 240, pos: [6.2, 0.15, -4.6] });

  props.buildStorefront(Z3, { pos: [-6.4, 0, -8.8], rotY: 0.22, width: 5.4, height: 5.6, wallColor: 0xe6d3b3, awningColor: 0x8f2e24, lamp: true });
  props.buildStorefront(Z3, { pos: [6.4, 0, -8.8], rotY: -0.22, width: 5.4, height: 5.8, wallColor: 0xdfd4c0, awningColor: 0x2c5678, lamp: true });
  props.buildStorefront(Z3, { pos: [0, 0, -13.2], rotY: 0, width: 7.4, height: 6.4, wallColor: 0xebd9be, awningColor: 0x3b6948, lamp: false });
  // Terracotta tiled roof eaves crowning the center plaza hall (Round 6 Realism)
  const plazaRoof = rBox(8.0, 0.45, 2.2, 0.06, new THREE.MeshStandardMaterial({ color: 0x993d29, roughness: 0.85 }));
  plazaRoof.position.set(0, 6.5, -12.6); plazaRoof.rotation.x = 0.25;
  Z3.add(plazaRoof);

  const z3Trees = [
    props.buildLeafyTree(Z3, { pos: [-5.6, 0, -4.2], scale: 1.05, leafColor: 0x3f7d3a }),
    props.buildLeafyTree(Z3, { pos: [5.6, 0, -4.4], scale: 1.12, leafColor: 0x488a40 }),
    props.buildLeafyTree(Z3, { pos: [-6.4, 0.15, -2.6], scale: 0.92, leafColor: 0x377035 }),
    props.buildLeafyTree(Z3, { pos: [6.4, 0.15, -2.6], scale: 0.95, leafColor: 0x44823d })
  ];

  // Giant Clean Town-Square Calendar Monument
  const calStandL = rBox(0.24, 3.85, 0.24, 0.03, darkWoodMat); calStandL.position.set(-1.72, 1.92, -3.55);
  const calStandR = calStandL.clone(); calStandR.position.x = 1.72;
  const calBase = rBox(4.05, 0.40, 0.78, 0.04, trimStoneMat); calBase.position.set(0, 0.20, -3.55);
  Z3.add(calStandL, calStandR, calBase);
  [-2.35, 2.35].forEach((fx) => {
    const planter = rBox(0.68, 0.36, 0.56, 0.03, new THREE.MeshStandardMaterial({ color: 0x9c5234, roughness: 0.88 }));
    planter.position.set(fx, 0.18, -3.45);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), new THREE.MeshStandardMaterial({ color: 0x3b7d38, roughness: 0.85 }));
    bush.scale.set(1.15, 0.75, 0.9); bush.position.set(fx, 0.46, -3.45);
    Z3.add(planter, bush);
    for (let fl = 0; fl < 5; fl++) {
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: fl % 2 === 0 ? 0xf2b724 : 0xe35224, roughness: 0.6 }));
      petal.position.set(fx - 0.18 + fl * 0.09, 0.62 + (fl % 2) * 0.06, -3.30);
      Z3.add(petal);
    }
  });
  addContactAO(Z3, 4.3, 1.1, 0, -3.55);

  const z3BigCalendar = makeSignMesh(3.25, 2.55, (ctx, w, h) => {
    ctx.fillStyle = '#fcf6e6'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1f6a46'; ctx.fillRect(0, 0, w, h * 0.24);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 48px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('MIYERKULES — ENERO 1', w / 2, h * 0.125);
    ctx.fillStyle = '#1d1920'; ctx.font = 'bold 186px Georgia, serif';
    ctx.fillText('1845!', w / 2, h * 0.56);
    ctx.fillStyle = '#c45a1e'; ctx.font = 'bold 54px sans-serif';
    ctx.fillText('BAGONG TAON NA!', w / 2, h * 0.85);
  }, { frameColor: 0x4a2c18, border: 0.12 });
  z3BigCalendar.position.set(0, 2.65, -3.52);
  Z3.add(z3BigCalendar);

  // Festive Fiesta Bunting Pennants
  const buntingCols = [0xd6392e, 0xf2bf38, 0x2d7ab8, 0x3b9152];
  for (let b = 0; b < 11; b++) {
    const bx = -4.5 + b * 0.90;
    const sag = -0.35 * Math.sin((b / 10) * Math.PI);
    const flag = new THREE.Mesh(
      new THREE.ConeGeometry(0.20, 0.38, 3),
      new THREE.MeshStandardMaterial({ color: buntingCols[b % 4], roughness: 0.7 })
    );
    flag.rotation.x = Math.PI; flag.position.set(bx, 4.75 + sag, -2.9);
    Z3.add(flag);
  }

  const z3Cart = props.buildCart(Z3, { scale: 0.78 }); z3Cart.position.set(-4.6, 0, -1.6); z3Cart.rotation.y = 0.55;
  const plazaBench = rBox(1.85, 0.45, 0.56, 0.04, darkWoodMat);
  plazaBench.position.set(4.1, 0.225, -1.8); plazaBench.rotation.y = -0.38;
  Z3.add(plazaBench);
  // Round 8 Foreground Parallax: wrought-iron plaza bollards
  [-3.1, 3.1].forEach((bx) => {
    const bol = rCyl(0.07, 0.10, 0.85, 0.02, new THREE.MeshStandardMaterial({ color: 0x26242a, roughness: 0.5, metalness: 0.65 }));
    bol.position.set(bx, 0.425, 3.55);
    Z3.add(bol);
  });

  const confettiList = [];
  for (let c = 0; c < 36; c++) {
    const cf = new THREE.Mesh(
      new THREE.PlaneGeometry(0.14, 0.08),
      new THREE.MeshBasicMaterial({ color: buntingCols[c % 4], side: THREE.DoubleSide })
    );
    const bx = -3.6 + rng() * 7.2;
    const by = 1.6 + rng() * 4.2;
    const bz = -2.8 + rng() * 4.2;
    cf.userData = { bx, by, bz, sp: 0.6 + rng() * 0.9, ph: rng() * 6.28 };
    cf.position.set(bx, by, bz);
    Z3.add(cf);
    confettiList.push(cf);
  }

  // =========================================================================
  // ZONE 4 (X = 40): GOVERNOR-GENERAL'S PALACE OFFICE (INTRAMUROS, 1844)
  // =========================================================================
  const Z4 = new THREE.Group();
  Z4.position.set(X_Z4, 0, 0);
  scene.add(Z4);

  const z4Floor = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.14, 8.2), darkWoodMat);
  z4Floor.position.set(0, -0.06, 0); z4Floor.receiveShadow = true;
  Z4.add(z4Floor);

  // Ornate Crimson & Gold Royal Carpet Texture (Round 6 Realism)
  const rugCv = document.createElement('canvas'); rugCv.width = 512; rugCv.height = 512;
  const rcx = rugCv.getContext('2d');
  rcx.fillStyle = '#7a1e24'; rcx.fillRect(0, 0, 512, 512);
  rcx.strokeStyle = '#d9ae4c'; rcx.lineWidth = 18; rcx.strokeRect(24, 24, 464, 464);
  rcx.strokeStyle = '#a8342e'; rcx.lineWidth = 8; rcx.strokeRect(52, 52, 408, 408);
  const rugTex = new THREE.CanvasTexture(rugCv); rugTex.colorSpace = THREE.SRGBColorSpace;
  const z4Carpet = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.03, 5.2), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.9 }));
  z4Carpet.position.set(0, 0.015, 0.4); z4Carpet.receiveShadow = true;
  Z4.add(z4Carpet);

  const z4BackWall = new THREE.Mesh(new THREE.BoxGeometry(10.4, 5.6, 0.26), medWoodMat);
  z4BackWall.position.set(0, 2.8, -2.8); z4BackWall.receiveShadow = true;
  Z4.add(z4BackWall);
  const z4LeftWall = hWall(8.2, 5.6, 0.26, [{ x: -0.4, y: 2.5, w: 1.8, h: 2.4 }], new THREE.MeshStandardMaterial({ map: creamPlasterTex, roughness: 0.85 }));
  z4LeftWall.rotation.y = Math.PI / 2; z4LeftWall.position.set(-4.6, 0, 0);
  Z4.add(z4LeftWall);
  const z4RightWall = new THREE.Mesh(new THREE.BoxGeometry(0.26, 5.6, 8.2), new THREE.MeshStandardMaterial({ map: creamPlasterTex, roughness: 0.85 }));
  z4RightWall.position.set(4.6, 2.8, 0);
  Z4.add(z4RightWall);
  addRoomArchitecture(Z4, 10.0, 5.5, -2.8, 4.45, { pilasters: [-4.3, -2.15, 2.15, 4.3], rafters: true });
  kit.lightShaft(Z4, [-4.3, 3.8, -0.4], [-0.4, 0.8, -0.2], { color: 0xffe4a8, opacity: 0.16, rTop: 0.6, rBottom: 2.1 });

  // Framed Royal Seal positioned slightly inward so NEVER cropped!
  const z4RoyalSeal = makeSignMesh(1.38, 1.25, (ctx, w, h) => {
    ctx.fillStyle = '#2d1c16'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d9ae4c'; ctx.lineWidth = 14; ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.fillStyle = '#9e2620';
    ctx.beginPath(); ctx.moveTo(w * 0.34, h * 0.28); ctx.lineTo(w * 0.66, h * 0.28);
    ctx.lineTo(w * 0.66, h * 0.58); ctx.quadraticCurveTo(w * 0.50, h * 0.78, w * 0.34, h * 0.58); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#f0c659'; ctx.lineWidth = 10; ctx.stroke();
    ctx.fillStyle = '#f0c659'; ctx.font = 'bold 38px Georgia, serif';
    ctx.textAlign = 'center'; ctx.fillText('GOBERNADOR-HENERAL', w * 0.5, h * 0.88);
    ctx.font = 'bold 64px Georgia, serif'; ctx.fillText('1844', w * 0.5, h * 0.54);
  }, { frameColor: 0x8c6323, border: 0.08 });
  z4RoyalSeal.position.set(-1.12, 3.05, -2.62);
  Z4.add(z4RoyalSeal);

  const bookCols = [0x7a2420, 0x26486b, 0x2f5e3e, 0x8f6b29, 0x54314a];
  [-3.35, 3.35].forEach((bx) => {
    const caseBody = rBox(1.75, 3.35, 0.48, 0.03, darkWoodMat); caseBody.position.set(bx, 1.675, -2.42);
    Z4.add(caseBody);
    for (let row = 0; row < 4; row++) {
      const sy = 0.62 + row * 0.74;
      for (let bk = 0; bk < 8; bk++) {
        const bh = 0.38 + ((bk + row) % 3) * 0.08;
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, bh, 0.32),
          new THREE.MeshStandardMaterial({ color: bookCols[(bk + row) % bookCols.length], roughness: 0.78 })
        );
        book.position.set(bx - 0.68 + bk * 0.195, sy + bh * 0.5, -2.26);
        Z4.add(book);
      }
    }
  });

  // Heavy Carved Mahogany Desk with brass trim panels + scrolls + wax seal + AO
  const z4Desk = rBox(3.45, 0.80, 1.12, 0.04, darkWoodMat);
  z4Desk.position.set(0, 0.40, -0.25); z4Desk.castShadow = true; z4Desk.receiveShadow = true;
  Z4.add(z4Desk);
  [-1.05, 0, 1.05].forEach((dx) => {
    const dPanel = rBox(0.86, 0.52, 0.05, 0.015, new THREE.MeshStandardMaterial({ color: 0x3b2214, roughness: 0.72 }));
    dPanel.position.set(dx, 0.40, 0.32);
    Z4.add(dPanel);
  });
  addContactAO(Z4, 3.7, 1.35, 0, -0.25);

  const decreePaper = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.02, 0.62), new THREE.MeshStandardMaterial({ color: 0xf7ecd0, roughness: 0.85 }));
  decreePaper.position.set(-0.25, 0.815, -0.10); decreePaper.rotation.y = 0.06;
  const waxSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.018, 12), new THREE.MeshStandardMaterial({ color: 0xb8221c, roughness: 0.4 }));
  waxSeal.position.set(0.05, 0.83, 0.08);
  const inkwell = buildJar(0.065, 0.12, 0x20222b); inkwell.position.set(0.95, 0.80, -0.18);
  const quill = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.48, 6), new THREE.MeshStandardMaterial({ color: 0xfaf6eb, roughness: 0.6 }));
  quill.position.set(1.02, 1.10, -0.18); quill.rotation.z = -0.32;
  const brassBell = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.18, 12), new THREE.MeshStandardMaterial({ color: 0xdfb143, roughness: 0.28, metalness: 0.75 }));
  brassBell.position.set(-1.12, 0.89, -0.12);
  Z4.add(decreePaper, waxSeal, inkwell, quill, brassBell);
  // Round 7 Hero Props: Rolled parchment scrolls with crimson ribbon + brass candlestick
  const scrollMat = new THREE.MeshStandardMaterial({ color: 0xf4e4c1, roughness: 0.85 });
  const scroll1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.44, 12), scrollMat);
  scroll1.rotation.z = Math.PI / 2; scroll1.rotation.y = 0.25; scroll1.position.set(-0.85, 0.85, 0.14);
  const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.012, 8, 14), new THREE.MeshStandardMaterial({ color: 0xb8221c, roughness: 0.6 }));
  ribbon.rotation.y = Math.PI / 2 + 0.25; ribbon.position.set(-0.85, 0.85, 0.14);
  const candleBase = rCyl(0.06, 0.09, 0.06, 0.015, new THREE.MeshStandardMaterial({ color: 0xd4a644, roughness: 0.3, metalness: 0.72 }));
  candleBase.position.set(1.28, 0.83, 0.08);
  const candleWax = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.22, 10), new THREE.MeshStandardMaterial({ color: 0xfaf0d7, roughness: 0.7 }));
  candleWax.position.set(1.28, 0.96, 0.08);
  const candleFlame = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.075, 8), new THREE.MeshBasicMaterial({ color: 0xffcf4d }));
  candleFlame.position.set(1.28, 1.11, 0.08);
  Z4.add(scroll1, ribbon, candleBase, candleWax, candleFlame);
  // Round 8 Foreground Parallax: palace foreground archway columns (outside actor sightline)
  [-2.85, 2.85].forEach((ax) => {
    const fCol = rBox(0.28, 4.8, 0.28, 0.03, darkWoodMat);
    fCol.position.set(ax, 2.4, 2.75);
    Z4.add(fCol);
  });

  const globeStand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.24, 0.88, 12), darkWoodMat);
  globeStand.position.set(-2.35, 0.44, -0.75);
  const globeBall = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), new THREE.MeshStandardMaterial({ color: 0x7ea4a8, roughness: 0.58 }));
  globeBall.position.set(-2.35, 1.15, -0.75);
  Z4.add(globeStand, globeBall);

  let lastStampState = -1;
  const z4DecreeCal = makeSignMesh(1.78, 1.56, (ctx, w, h) => {}, { frameColor: 0x5c361c, border: 0.08 });
  z4DecreeCal.position.set(0.96, 2.75, -2.60);
  Z4.add(z4DecreeCal);

  function drawDecreeCalendar(stampProgress) {
    const quantized = Math.round(stampProgress * 10);
    if (quantized === lastStampState) return;
    lastStampState = quantized;
    z4DecreeCal.userData.redraw((ctx, w, h) => {
      ctx.fillStyle = '#fbf3de'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#7a1f1c'; ctx.fillRect(0, 0, w, h * 0.24);
      ctx.fillStyle = '#fff8e6'; ctx.font = 'bold 42px Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('KALENDARYO NG PILIPINAS', w / 2, h * 0.125);
      const boxes = [
        { lbl: 'DIS 30', sub: 'LUNES', x: w * 0.18, bg: '#f0e5c8' },
        { lbl: 'DIS 31', sub: 'BURADO!', x: w * 0.50, bg: '#f8dfd8' },
        { lbl: 'ENE 1', sub: 'MIYER.', x: w * 0.82, bg: '#dff0e2' }
      ];
      boxes.forEach((b) => {
        ctx.fillStyle = b.bg; ctx.fillRect(b.x - 108, h * 0.34, 216, h * 0.54);
        ctx.strokeStyle = '#3b2b20'; ctx.lineWidth = 6; ctx.strokeRect(b.x - 108, h * 0.34, 216, h * 0.54);
        ctx.fillStyle = '#1d1614'; ctx.font = 'bold 54px Georgia, serif';
        ctx.fillText(b.lbl, b.x, h * 0.55);
        ctx.fillStyle = '#5c4b3c'; ctx.font = 'bold 28px sans-serif';
        ctx.fillText(b.sub, b.x, h * 0.77);
      });
      if (stampProgress > 0.02) {
        const s = Math.min(1, stampProgress);
        ctx.save();
        ctx.strokeStyle = '#d11f1a'; ctx.lineWidth = 26; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(w * 0.50 - 92 * s, h * 0.38); ctx.lineTo(w * 0.50 + 92 * s, h * 0.84);
        ctx.moveTo(w * 0.50 + 92 * s, h * 0.38); ctx.lineTo(w * 0.50 - 92 * s, h * 0.84);
        ctx.stroke();
        ctx.restore();
      }
    });
  }
  drawDecreeCalendar(0);

  const govStamp = new THREE.Group();
  const stHandle = rCyl(0.055, 0.04, 0.24, 0.02, new THREE.MeshStandardMaterial({ color: 0x8f221c, roughness: 0.55 }));
  stHandle.position.y = 0.14;
  const stPad = rBox(0.22, 0.06, 0.16, 0.015, new THREE.MeshStandardMaterial({ color: 0x3b2214, roughness: 0.75 }));
  stPad.position.y = 0.03;
  govStamp.add(stHandle, stPad);
  govStamp.position.set(0.35, 0.94, -0.10);
  Z4.add(govStamp);

  addSculptedLantern(Z4, [-2.2, 3.65, -2.35], { color: 0xffd27a, intensity: 1.35, distance: 8.5 });
  addSculptedLantern(Z4, [2.2, 3.65, -2.35], { color: 0xffd27a, intensity: 1.35, distance: 8.5 });

  // =========================================================================
  // ZONE 5 (X = 52): PEDRO'S 1844 KITCHEN & DINING ROOM (FINALE!)
  // =========================================================================
  const Z5 = new THREE.Group();
  Z5.position.set(X_Z5, 0, 0);
  scene.add(Z5);

  const z5Floor = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.14, 8.4), medWoodMat);
  z5Floor.position.set(0, -0.06, 0); z5Floor.receiveShadow = true;
  Z5.add(z5Floor);

  const z5BackWall = new THREE.Mesh(new THREE.BoxGeometry(10.8, 5.4, 0.26), new THREE.MeshStandardMaterial({ map: warmWallTex, roughness: 0.88 }));
  z5BackWall.position.set(0, 2.7, -2.75); z5BackWall.receiveShadow = true;
  const z5Wainscot = new THREE.Mesh(new THREE.BoxGeometry(10.7, 1.18, 0.30), darkWoodMat);
  z5Wainscot.position.set(0, 0.59, -2.70);
  // Brick hearth backsplash behind the kalan stove (Round 6 Realism!)
  const kalanBacksplash = rBox(2.2, 3.1, 0.18, 0.02, new THREE.MeshStandardMaterial({ map: brickTex.map, bumpMap: brickTex.bumpMap, bumpScale: 0.035, roughness: 0.92 }));
  kalanBacksplash.position.set(1.15, 1.55, -2.58);
  Z5.add(z5BackWall, z5Wainscot, kalanBacksplash);
  addRoomArchitecture(Z5, 10.4, 5.3, -2.75, 4.55, { pilasters: [-4.45, -1.65, 2.45, 3.35], rafters: true });

  const z5LeftWall = new THREE.Mesh(new THREE.BoxGeometry(0.26, 5.4, 8.4), new THREE.MeshStandardMaterial({ map: creamPlasterTex, roughness: 0.88 }));
  z5LeftWall.position.set(-4.8, 2.7, 0);
  Z5.add(z5LeftWall);

  // Real Doorway Opening on Right Wall with Hinged Swinging Wooden Door!
  const z5RightWall = hWall(8.4, 5.4, 0.26, [{ x: -0.35, y: 1.25, w: 1.35, h: 2.50 }], new THREE.MeshStandardMaterial({ map: creamPlasterTex, roughness: 0.88 }));
  z5RightWall.rotation.y = Math.PI / 2; z5RightWall.position.set(3.45, 0, 0);
  Z5.add(z5RightWall);

  const z5DoorPivot = new THREE.Group();
  z5DoorPivot.position.set(3.38, 0, -0.32);
  const z5DoorLeaf = rBox(0.10, 2.46, 1.32, 0.02, darkWoodMat);
  z5DoorLeaf.position.set(0, 1.23, 0.66);
  const z5DoorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshStandardMaterial({ color: 0xdfb143, roughness: 0.35, metalness: 0.7 }));
  z5DoorKnob.position.set(-0.08, 1.15, 1.12);
  z5DoorPivot.add(z5DoorLeaf, z5DoorKnob);
  Z5.add(z5DoorPivot);

  // Brick & Clay Kalan + Sculpted Firewood + Layered 3D Flames + Palayok + Rising Steam
  const kalanBase = rBox(1.55, 0.92, 0.96, 0.04, new THREE.MeshStandardMaterial({ map: brickTex.map, bumpMap: brickTex.bumpMap, bumpScale: 0.03, roughness: 0.9 }));
  kalanBase.position.set(1.15, 0.46, -1.95); kalanBase.castShadow = true; kalanBase.receiveShadow = true;
  addContactAO(Z5, 1.75, 1.15, 1.15, -1.95);
  const hearthGroup = new THREE.Group();
  hearthGroup.position.set(1.15, 0.38, -1.46);
  const hearthCavity = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.14), new THREE.MeshStandardMaterial({ color: 0x1a100c, roughness: 0.95 }));
  const logMat = new THREE.MeshStandardMaterial({ color: 0x3b2214, roughness: 0.92 });
  const log1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.46, 8), logMat);
  log1.rotation.z = Math.PI / 2 - 0.18; log1.position.set(0, -0.10, 0.05);
  const log2 = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.44, 8), logMat);
  log2.rotation.z = Math.PI / 2 + 0.22; log2.position.set(0.02, -0.07, 0.07);
  const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 8), new THREE.MeshBasicMaterial({ color: 0xe64515 }));
  flameOuter.position.set(0, 0.03, 0.07);
  const flameMid = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 8), new THREE.MeshBasicMaterial({ color: 0xff8c1a }));
  flameMid.position.set(-0.04, 0.02, 0.09);
  const flameCore = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.17, 7), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
  flameCore.position.set(0.03, 0.00, 0.10);
  hearthGroup.add(hearthCavity, log1, log2, flameOuter, flameMid, flameCore);
  Z5.add(hearthGroup);
  const hearthLight = new THREE.PointLight(0xff7722, 1.35, 4.2, 1.8);
  hearthLight.position.set(1.15, 0.48, -1.25);
  Z5.add(hearthLight);
  // Hanging garlic & chili braid beside brick hearth
  for (let gIdx = 0; gIdx < 5; gIdx++) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshStandardMaterial({ color: gIdx % 2 === 0 ? 0xf2ebd9 : 0xc42a22, roughness: 0.75 }));
    bulb.position.set(2.15 + (gIdx % 2) * 0.04, 2.38 - gIdx * 0.11, -2.44);
    Z5.add(bulb);
  }

  const palayok = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), new THREE.MeshStandardMaterial({ color: 0x5c3728, roughness: 0.85 }));
  palayok.scale.set(1.05, 0.82, 1.05); palayok.position.set(1.15, 1.12, -1.95);
  const palayokRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 16), new THREE.MeshStandardMaterial({ color: 0x45281c, roughness: 0.85 }));
  palayokRim.rotation.x = Math.PI / 2; palayokRim.position.set(1.15, 1.34, -1.95);
  Z5.add(kalanBase, palayok, palayokRim);

  const z5Steam = Array.from({ length: 5 }, (_, i) => {
    const sp = kit.softSmoke(Z5, { color: 0xffffff, size: 0.78 + i * 0.10, opacity: 0.65 });
    sp.position.set(1.15, 1.45 + i * 0.25, -1.95);
    return sp;
  });

  const z5Calendar = makeSignMesh(1.38, 1.52, (ctx, w, h) => {
    ctx.fillStyle = '#fbf4e2'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#226b44'; ctx.fillRect(0, 0, w, h * 0.24);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 46px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('ENERO 1845', w / 2, h * 0.125);
    ctx.fillStyle = '#1d1816'; ctx.font = 'bold 172px Georgia, serif';
    ctx.fillText('1', w / 2, h * 0.56);
    ctx.fillStyle = '#226b44'; ctx.font = 'bold 38px sans-serif';
    ctx.fillText('MIYERKULES!', w / 2, h * 0.86);
  }, { frameColor: 0x4a2c18, border: 0.06 });
  z5Calendar.position.set(-0.55, 2.65, -2.58);
  Z5.add(z5Calendar);

  // Kitchen Shelf with varied bottles & spice jars + Hanging Copper Pans
  const kShelf = rBox(2.25, 0.08, 0.42, 0.02, darkWoodMat); kShelf.position.set(-2.65, 2.35, -2.42);
  Z5.add(kShelf);
  [0xb85b35, 0x2f6b4b, 0xd8a84a, 0x7c4a32].forEach((c, idx) => {
    const item = idx % 2 === 0 ? buildGlassBottle(0.36, c) : buildJar(0.11, 0.28, c);
    item.position.set(-3.35 + idx * 0.46, 2.39, -2.40);
    Z5.add(item);
  });
  const rackBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.35, 8), new THREE.MeshStandardMaterial({ color: 0x2a2523, roughness: 0.5, metalness: 0.6 }));
  rackBar.rotation.z = Math.PI / 2; rackBar.position.set(1.25, 2.55, -2.46);
  Z5.add(rackBar);
  [-0.35, 0.25].forEach((px, pi) => {
    const pan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.20, 0.18, 0.05, 14),
      new THREE.MeshStandardMaterial({ color: pi === 0 ? 0xa85a32 : 0x2e2b30, roughness: 0.42, metalness: 0.65 })
    );
    pan.rotation.x = Math.PI / 2; pan.position.set(1.25 + px, 2.15, -2.44);
    Z5.add(pan);
  });

  const z5Sack = buildRiceSack('BIGAS', 0.88);
  z5Sack.position.set(-2.95, 0, -1.65); z5Sack.rotation.y = 0.35;
  Z5.add(z5Sack);

  // Dining Table with checkered runner + steaming bowl + clay cup + AO
  const z5TableTop = rBox(1.55, 0.09, 0.92, 0.03, darkWoodMat);
  z5TableTop.position.set(-1.68, 0.82, 0.65); z5TableTop.castShadow = true; z5TableTop.receiveShadow = true;
  const runner = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.015, 0.94), new THREE.MeshStandardMaterial({ color: 0xa63229, roughness: 0.88 }));
  runner.position.set(-1.68, 0.87, 0.65);
  Z5.add(z5TableTop, runner);
  addContactAO(Z5, 1.75, 1.12, -1.68, 0.65);
  [[-0.65, -0.35], [0.65, -0.35], [-0.65, 0.35], [0.65, 0.35]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.80, 0.09), darkWoodMat);
    leg.position.set(-1.68 + lx, 0.40, 0.65 + lz);
    Z5.add(leg);
  });
  const riceBowl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0xeae4d3, roughness: 0.55 }));
  riceBowl.position.set(-1.45, 0.96, 0.65);
  const riceMound = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 }));
  riceMound.scale.set(1, 0.55, 1); riceMound.position.set(-1.45, 0.98, 0.65);
  const clayCup = buildJar(0.08, 0.18, 0xa85534); clayCup.position.set(-1.92, 0.86, 0.58);
  Z5.add(riceBowl, riceMound, clayCup);

  const ladle = new THREE.Group();
  const ladleStick = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 8), new THREE.MeshStandardMaterial({ color: 0x7a4c28, roughness: 0.8 }));
  ladleStick.position.y = 0.25;
  const ladleScoop = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshStandardMaterial({ color: 0x5c361a, roughness: 0.8 }));
  ladleScoop.scale.set(1, 0.55, 1); ladleScoop.position.y = -0.05;
  ladle.add(ladleStick, ladleScoop);
  ladle.position.set(1.15, 1.35, -1.95);
  Z5.add(ladle);

  const rosaHandLedger = makeSignMesh(0.36, 0.44, (ctx, w, h) => {
    ctx.fillStyle = '#9e231c'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f0c659'; ctx.lineWidth = 14; ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.fillStyle = '#fff5d6'; ctx.font = 'bold 58px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('LISTAHAN', w / 2, h * 0.36);
    ctx.fillStyle = '#ffd54a'; ctx.font = 'bold 74px Georgia, serif';
    ctx.fillText('UTANG', w / 2, h * 0.62);
  }, { frameColor: 0x5c1410, border: 0.025, depth: 0.05 });
  rosaHandLedger.position.set(X_Z5 + 2.5, -5.0, 0.55);
  scene.add(rosaHandLedger);

  // Sculpted brass kitchen ceiling lantern (no washed-out orb!)
  addSculptedLantern(Z5, [0.1, 3.85, -0.4], { color: 0xffd37d, intensity: 1.5, distance: 10 });

  // =========================================================================
  // CAST OF CHARACTERS (4-layer pill rigs — faithful to saved character refs!)
  // =========================================================================
  const pedro = kit.actor(scene, {
    bodyType: 'thin', outfitPreset: 'tunic', shirt: '#3f7d58', accent: '#c99738', neckColor: '#2c593e',
    face: '#fff8ec', hair: 'spiky', hairColor: '#1e1a24', headband: '#b83227',
    hat2d: 'salakot', hatColor: '#d9ab54', hatAccent: '#6b451c', scale: 1.0, lit: true
  });
  const pedroReg = registerActor(pedro, 'Pedro', 1.82);

  const rosa = kit.actor(scene, {
    bodyType: 'short', outfitPreset: 'overalls', shirt: '#b83c34', accent: '#e8b954', neckColor: '#f2e0ba',
    face: '#fff7eb', hair: 'wavy', hairColor: '#241d26', sideHair: true, headShape: 'wide', scale: 0.94, lit: true
  });
  const rosaReg = registerActor(rosa, 'AlingRosa', 1.66);

  const gov = kit.actor(scene, {
    bodyType: 'tall', outfitPreset: 'official', shirt: '#263459', accent: '#e5bc52', neckColor: '#1a233d',
    face: '#fdf5e6', hat2d: 'shako', hatColor: '#9e2620', hatAccent: '#f0c659', monocle: true, goatee: true, scale: 1.08, lit: true
  });
  const govReg = registerActor(gov, 'Gobernador', 2.02);

  const town1 = kit.actor(scene, {
    bodyType: 'short', outfitPreset: 'overalls', shirt: '#486c8c', accent: '#d6a449', neckColor: '#e8d8b9',
    face: '#fff7eb', hair: 'wavy', hat2d: 'newsboy', hatColor: '#6e5034', scale: 0.92, lit: true
  });
  const town1Reg = registerActor(town1, 'Townsperson1', 1.65);

  const town2 = kit.actor(scene, {
    bodyType: 'thin', outfitPreset: 'tunic', shirt: '#8f5236', accent: '#d9b159', neckColor: '#5c3320',
    face: '#fff7eb', hair: 'spiky', hat2d: 'feathered', hatColor: '#405945', hatAccent: '#d9483b', scale: 0.96, lit: true
  });
  const town2Reg = registerActor(town2, 'Townsperson2', 1.76);

  // =========================================================================
  // ZERO-WOBBLE FLYING CAMERA ENGINE (Fast Flight -> Steady Monotone Glide)
  // ZERO Math.sin(t) wobble! ZERO camera teleporting!
  // =========================================================================
  const SHOTS = [
    // Act 1: Tindahan ni Aling Rosa (X = 0)
    { t0: 0.0,  t1: 4.0,  fly: 0.00, p0: [-1.75, 2.55, 6.25], p1: [-0.85, 2.10, 5.55], l0: [-0.05, 1.55, -0.85], l1: [-0.05, 1.48, -0.75], f0: 58, f1: 56 },
    { t0: 4.0,  t1: 8.0,  fly: 0.38, p0: [1.35, 1.88, 5.80],  p1: [0.65, 1.96, 5.45],  l0: [-0.05, 1.48, -0.75], l1: [-0.05, 1.48, -0.75], f0: 56, f1: 55 },
    { t0: 8.0,  t1: 13.0, fly: 0.40, p0: [1.15, 1.95, 5.90],  p1: [-0.30, 1.88, 5.35], l0: [0.35, 1.45, -0.65],  l1: [-0.05, 1.45, -0.65], f0: 57, f1: 56 },
    { t0: 13.0, t1: 16.0, fly: 0.36, p0: [-0.45, 1.92, 5.75], p1: [0.30, 1.85, 5.55],  l0: [-0.05, 1.45, -0.75], l1: [-0.05, 1.45, -0.75], f0: 56, f1: 55 },
    { t0: 16.0, t1: 19.0, fly: 0.36, p0: [0.45, 1.82, 5.45],  p1: [0.85, 1.78, 5.15],  l0: [0.05, 1.50, -0.85],  l1: [0.08, 1.52, -0.85],  f0: 55, f1: 54 },
    // Aling Rosa MCU eyebrow raise -> angry push-in
    { t0: 19.0, t1: 21.8, fly: 0.40, p0: [-0.62, 1.58, 2.80], p1: [-0.35, 1.56, 2.62], l0: [-0.95, 1.18, -1.12], l1: [-0.95, 1.18, -1.12], f0: 52, f1: 51 },
    { t0: 21.8, t1: 25.0, fly: 0.34, p0: [-0.30, 1.56, 2.52], p1: [-0.05, 1.54, 2.34], l0: [-0.95, 1.18, -1.12], l1: [-0.95, 1.18, -1.12], f0: 51, f1: 50 },
    // Pedro pitch & rice sack handover
    { t0: 25.0, t1: 29.0, fly: 0.40, p0: [-0.45, 1.88, 5.65], p1: [0.55, 1.84, 5.25],  l0: [0.0, 1.42, -0.65],   l1: [0.0, 1.42, -0.65],   f0: 56, f1: 55 },
    { t0: 29.0, t1: 33.0, fly: 0.38, p0: [-0.15, 1.92, 5.72], p1: [0.95, 1.88, 5.28],  l0: [0.05, 1.42, -0.55],  l1: [0.10, 1.42, -0.55],  f0: 56, f1: 55 },
    // Act 2: WHIP-FLIGHT East along street into Pedro's Bedroom (X = 12)
    { t0: 33.0, t1: 36.5, fly: 0.48, p0: [X_Z2 - 0.80, 2.35, 4.30], p1: [X_Z2 + 0.70, 1.92, 3.70], l0: [X_Z2 - 0.25, 1.08, -0.65], l1: [X_Z2 - 0.20, 1.05, -0.65], f0: 54, f1: 53 },
    // Act 3: WHIP-FLIGHT East into Daylight Town Plaza (X = 26) — 2 continuous gliding angles
    { t0: 36.5, t1: 41.5, fly: 0.48, p0: [X_Z3 - 2.35, 2.85, 6.95], p1: [X_Z3 - 0.35, 2.25, 6.20], l0: [X_Z3, 1.65, -1.65], l1: [X_Z3, 1.65, -1.65], f0: 58, f1: 57 },
    { t0: 41.5, t1: 46.5, fly: 0.40, p0: [X_Z3 + 0.25, 2.15, 6.05], p1: [X_Z3 + 2.15, 1.85, 5.55], l0: [X_Z3, 1.65, -1.65], l1: [X_Z3, 1.62, -1.65], f0: 57, f1: 56 },
    // Act 4: WHIP-FLIGHT East into Governor's Palace Office (X = 40) — 3 crisp angles (zero 22s parked camera!)
    { t0: 46.5, t1: 53.0, fly: 0.48, p0: [X_Z4 - 1.45, 2.12, 5.75], p1: [X_Z4 + 0.35, 2.02, 5.25], l0: [X_Z4 + 0.05, 1.65, -1.25], l1: [X_Z4 + 0.05, 1.65, -1.25], f0: 57, f1: 56 },
    { t0: 53.0, t1: 62.6, fly: 0.40, p0: [X_Z4 + 0.85, 2.05, 5.35], p1: [X_Z4 - 0.15, 2.08, 4.95], l0: [X_Z4 + 0.10, 1.65, -1.25], l1: [X_Z4 + 0.15, 1.68, -1.25], f0: 56, f1: 54 },
    { t0: 62.6, t1: 70.0, fly: 0.36, p0: [X_Z4 + 0.55, 2.12, 4.78], p1: [X_Z4 - 0.35, 2.04, 4.42], l0: [X_Z4 + 0.18, 1.68, -1.25], l1: [X_Z4 + 0.18, 1.68, -1.25], f0: 54, f1: 52 },
    // Act 5: WHIP-FLIGHT East into Pedro's Kitchen (X = 52) — 2 dynamic gliding angles
    { t0: 70.0, t1: 79.0, fly: 0.48, p0: [X_Z5 - 1.15, 2.08, 5.20], p1: [X_Z5 + 0.65, 1.82, 4.48], l0: [X_Z5 + 0.15, 1.45, -1.25], l1: [X_Z5 + 0.15, 1.45, -1.25], f0: 55, f1: 54 },
    { t0: 79.0, t1: 91.09,fly: 0.42, p0: [X_Z5 + 0.72, 2.02, 5.25], p1: [X_Z5 - 0.52, 1.82, 5.75], l0: [X_Z5 + 0.05, 1.40, -0.45], l1: [X_Z5 + 0.05, 1.40, -0.45], f0: 58, f1: 57 }
  ];

  function evalCamera(t) {
    let idx = 0;
    for (let i = 0; i < SHOTS.length; i++) {
      if (t >= SHOTS[i].t0 && t < SHOTS[i].t1) { idx = i; break; }
      if (t >= SHOTS[SHOTS.length - 1].t0) idx = SHOTS.length - 1;
    }
    const sh = SHOTS[idx];
    const localT = t - sh.t0;
    const dur = Math.max(0.01, sh.t1 - sh.t0);
    let pos, look, fov, flightVel = 0;

    if (sh.fly > 0 && idx > 0 && localT < sh.fly) {
      // Fast Whip-Flight (quintic smootherstep) from previous shot's exact end pose!
      const prev = SHOTS[idx - 1];
      const fu = localT / sh.fly;
      const e = kit.smootherstep(fu);
      // Slight elevated arc (+0.35m) when flying across street between zones so we glide cleanly over curbs
      const distX = Math.abs(sh.p0[0] - prev.p1[0]);
      const arcY = distX > 6 ? Math.sin(fu * Math.PI) * 0.45 : 0;
      const arcZ = distX > 6 ? Math.sin(fu * Math.PI) * 1.65 : 0;
      pos = [
        kit.mix(prev.p1[0], sh.p0[0], e),
        kit.mix(prev.p1[1], sh.p0[1], e) + arcY,
        kit.mix(prev.p1[2], sh.p0[2], e) + arcZ
      ];
      look = [
        kit.mix(prev.l1[0], sh.l0[0], e),
        kit.mix(prev.l1[1], sh.l0[1], e),
        kit.mix(prev.l1[2], sh.l0[2], e)
      ];
      fov = kit.mix(prev.f1, sh.f0, e) + (distX > 6 ? Math.sin(fu * Math.PI) * 5.0 : 0);
      flightVel = distX > 6 ? Math.sin(fu * Math.PI) : Math.sin(fu * Math.PI) * 0.45;
    } else {
      // Steady Monotone Directional Glide (ZERO sine-wave wobble!)
      const glideU = (localT - sh.fly) / Math.max(0.01, dur - sh.fly);
      pos = [kit.mix(sh.p0[0], sh.p1[0], glideU), kit.mix(sh.p0[1], sh.p1[1], glideU), kit.mix(sh.p0[2], sh.p1[2], glideU)];
      look = [kit.mix(sh.l0[0], sh.l1[0], glideU), kit.mix(sh.l0[1], sh.l1[1], glideU), kit.mix(sh.l0[2], sh.l1[2], glideU)];
      fov = kit.mix(sh.f0, sh.f1, glideU);
    }
    return { pos, look, fov, flightVel };
  }

  // =========================================================================
  // 2D COMIC CAPTIONS & VFX OVERLAY (synced at t - 2/60, clear of faces!)
  // =========================================================================
  const CAPTIONS = [
    [0.0, 2.8, 'NANGUTANG NG BIGAS!'],
    [2.8, 6.2, 'ARAW NA HINDI DARATING?!'],
    [6.2, 8.2, 'UTANG PLANO NI PEDRO!'],
    [8.2, 12.8, 'LUNES SA MAYNILA, 1844'],
    [12.8, 16.0, 'PAUTANG NG BIGAS!'],
    [16.0, 19.0, 'BAYAD SA DISYEMBRE 31!'],
    [19.0, 21.8, 'NAPATAAS ANG KILAY!'],
    [21.8, 25.0, 'DALAWANG PASKO NA!'],
    [25.0, 29.0, 'ISULAT NYO SA PAPEL!'],
    [29.0, 33.0, 'IBINIGAY ANG BIGAS!'],
    [33.0, 36.5, 'MAHIMBING NA NATULOG...'],
    [36.5, 40.5, 'NAGULAT ANG BUONG BAYAN!'],
    [40.5, 43.8, 'LUNES → MIYERKULES?!'],
    [43.8, 46.5, 'BAGONG TAON NA AGAD!'],
    [46.5, 51.5, 'PAANO NANGYARI YUN?!'],
    [51.5, 57.0, 'ISANG ARAW NA NAHUHULI!'],
    [57.0, 63.0, 'UTOS NG GOBERNADOR!'],
    [63.0, 66.8, 'BURAHIN ANG DISYEMBRE 31!'],
    [66.8, 70.0, 'DIS 30 → ENERO 1!'],
    [70.0, 74.5, 'WALANG DISYEMBRE 31!'],
    [74.5, 79.0, 'TUWANG-TUWANG NAGSAING!'],
    [79.0, 82.8, 'MAY BIGLANG KUMATOK!'],
    [82.8, 86.5, 'PETSA LANG ANG BINURA!'],
    [86.5, 91.09, 'UTANG MO, AKO MAGBUBURA!']
  ];

  const hudCanvas = document.createElement('canvas');
  hudCanvas.width = 1080; hudCanvas.height = 1920;
  const hudCtx = hudCanvas.getContext('2d');
  const hudTex = new THREE.CanvasTexture(hudCanvas);
  hudTex.colorSpace = THREE.SRGBColorSpace;
  const hudScene = new THREE.Scene();
  const hudCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const hudQuad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.MeshBasicMaterial({ map: hudTex, transparent: true, depthTest: false, depthWrite: false })
  );
  hudScene.add(hudQuad);

  function drawHud(t, flightVel) {
    const ct = Math.max(0, t - 2 / FPS);
    hudCtx.clearRect(0, 0, 1080, 1920);

    // Subtle directional speed-streak overlay ONLY at peak whip-flight velocity!
    if (flightVel > 0.35) {
      const alpha = Math.min(0.28, (flightVel - 0.35) * 0.42);
      hudCtx.save();
      hudCtx.strokeStyle = `rgba(255, 248, 232, ${alpha.toFixed(3)})`;
      hudCtx.lineWidth = 5;
      for (let i = 0; i < 14; i++) {
        const y = 140 + i * 124;
        const x0 = ((i * 217) % 520);
        hudCtx.beginPath();
        hudCtx.moveTo(x0, y);
        hudCtx.lineTo(x0 + 460, y);
        hudCtx.stroke();
      }
      hudCtx.restore();
    }

    if (t >= 19.2 && t <= 22.0) {
      const p = kit.backOut(Math.min(1, (t - 19.2) / 0.35));
      hudCtx.save();
      hudCtx.translate(760, 560); hudCtx.scale(p, p);
      hudCtx.font = '900 132px "Arial Black", Impact, sans-serif';
      hudCtx.textAlign = 'center';
      hudCtx.lineWidth = 16; hudCtx.strokeStyle = '#181527'; hudCtx.strokeText('?', 0, 0);
      hudCtx.fillStyle = '#ffd54a'; hudCtx.fillText('?', 0, 0);
      hudCtx.restore();
    } else if (t >= 33.4 && t <= 36.4) {
      for (let i = 0; i < 3; i++) {
        const u = ((t - 33.4) * 0.65 + i * 0.33) % 1;
        hudCtx.save();
        hudCtx.globalAlpha = Math.sin(u * Math.PI) * 0.92;
        hudCtx.translate(520 + i * 52 + Math.sin(u * 5) * 14, 780 - u * 230);
        hudCtx.font = `900 ${54 + i * 16}px "Arial Black", sans-serif`;
        hudCtx.lineWidth = 10; hudCtx.strokeStyle = '#14172b'; hudCtx.strokeText('Z', 0, 0);
        hudCtx.fillStyle = '#d4e6ff'; hudCtx.fillText('Z', 0, 0);
        hudCtx.restore();
      }
    } else if (t >= 63.1 && t <= 65.2) {
      const u = (t - 63.1) / 2.1;
      const pop = kit.backOut(Math.min(1, u * 4.5));
      hudCtx.save();
      hudCtx.translate(540, 390); hudCtx.scale(pop, pop); hudCtx.rotate(-0.12);
      hudCtx.font = '900 94px "Arial Black", Impact, sans-serif';
      hudCtx.textAlign = 'center';
      hudCtx.lineWidth = 16; hudCtx.strokeStyle = '#181527'; hudCtx.strokeText('BURADO!', 0, 0);
      hudCtx.fillStyle = '#ff4136'; hudCtx.fillText('BURADO!', 0, 0);
      hudCtx.restore();
    } else if (t >= 79.2 && t <= 81.4) {
      const pulse = 1 + 0.12 * Math.sin((t - 79.2) * 18);
      hudCtx.save();
      hudCtx.translate(820, 560); hudCtx.scale(pulse, pulse); hudCtx.rotate(0.14);
      hudCtx.font = '900 84px "Arial Black", Impact, sans-serif';
      hudCtx.textAlign = 'center';
      hudCtx.lineWidth = 14; hudCtx.strokeStyle = '#181527'; hudCtx.strokeText('TOK! TOK!', 0, 0);
      hudCtx.fillStyle = '#ffd54a'; hudCtx.fillText('TOK! TOK!', 0, 0);
      hudCtx.restore();
    }

    const active = CAPTIONS.find(([s, e]) => ct >= s && ct < e);
    if (active) {
      const [s, , text] = active;
      const dt = ct - s;
      const pop = dt < 0.16 ? 0.78 + 0.22 * kit.backOut(dt / 0.16) : 1.0;
      hudCtx.save();
      hudCtx.translate(540, 1615);
      hudCtx.scale(pop, pop);
      let fontSize = 68;
      hudCtx.font = `900 ${fontSize}px "Arial Black", Impact, sans-serif`;
      const mw = hudCtx.measureText(text).width;
      if (mw > 900) {
        fontSize = Math.floor(fontSize * (900 / mw));
        hudCtx.font = `900 ${fontSize}px "Arial Black", Impact, sans-serif`;
      }
      hudCtx.textAlign = 'center'; hudCtx.textBaseline = 'middle'; hudCtx.lineJoin = 'round';
      hudCtx.fillStyle = 'rgba(12, 10, 20, 0.62)'; hudCtx.fillText(text, 6, 8);
      hudCtx.lineWidth = Math.max(12, Math.round(fontSize * 0.25));
      hudCtx.strokeStyle = '#161322'; hudCtx.strokeText(text, 0, 0);
      hudCtx.fillStyle = '#ffe052'; hudCtx.fillText(text, 0, 0);
      hudCtx.restore();
    }
    hudTex.needsUpdate = true;
  }

  let currentActiveRegs = [pedroReg, rosaReg];

  // =========================================================================
  // DETERMINISTIC PER-FRAME CHOREOGRAPHY (ZERO WOBBLE + CONNECTED 3D WORLD)
  // =========================================================================
  function drawAt(t) {
    const time = Math.max(0, Math.min(DURATION - 1e-4, t));
    pedro.mesh.rotation.z = 0;
    const blink = (Math.sin(time * 2.1 + 0.7) > 0.965) ? 1 : 0;
    const talk = 0.28 + 0.58 * Math.abs(Math.sin(time * 12.0)) * (Math.sin(time * 3.4) > -0.45 ? 1 : 0.18);
    const idleBob = Math.sin(time * 4.2) * 0.032;
    const idleTilt = Math.sin(time * 2.8) * 0.055;

    // Continuous living 3D background motion
    if (z3Sky && z3Sky.userData && z3Sky.userData.clouds) {
      z3Sky.userData.clouds.forEach((cl, idx) => {
        cl.position.x = -30 + ((time * (0.95 + idx * 0.14) + idx * 7.5) % 60);
      });
    }
    z3Trees.forEach((tr, idx) => {
      tr.rotation.z = Math.sin(time * 2.2 + idx * 1.1) * 0.045;
    });
    confettiList.forEach((cf) => {
      const d = cf.userData;
      cf.position.y = 0.5 + ((d.by - time * d.sp * 1.55 + 30) % 4.8);
      cf.position.x = d.bx + Math.sin(time * 3.2 + d.ph) * 0.42;
      cf.rotation.x = time * 3.6 + d.ph;
      cf.rotation.y = time * 2.8 + d.ph;
    });
    z5Steam.forEach((sp, i) => {
      const u = (time * 0.65 + i * 0.20) % 1;
      sp.position.set(1.15 + Math.sin(u * 6 + i) * 0.18, 1.42 + u * 1.25, -1.95);
      sp.scale.setScalar(0.58 + u * 0.85);
      sp.material.opacity = Math.sin(u * Math.PI) * 0.72;
    });

    // Evaluate Zero-Wobble Flying Camera + impact shake ONLY on physical hits (63.1s stamp, 79.2s door knock)
    const camState = evalCamera(time);
    let impactX = 0, impactY = 0;
    if (time >= 63.1 && time < 63.65) {
      const shk = kit.shake(time, 63.1, 0.45, 0.14, 52);
      impactX = shk[0]; impactY = shk[1];
    } else if (time >= 79.2 && time < 79.75) {
      const shk = kit.shake(time, 79.2, 0.45, 0.11, 44);
      impactX = shk[0]; impactY = shk[1];
    }
    kit.aim(
      camera,
      [camState.pos[0] + impactX, camState.pos[1] + impactY, camState.pos[2]],
      camState.look,
      camState.fov
    );

    // Park off-camera props cleanly
    rosaHandLedger.position.set(X_Z5 + 4.5, -5.0, 0);

    // -----------------------------------------------------------------------
    // ACT 1: TINDAHAN NI ALING ROSA (0.0s – 33.0s)
    // -----------------------------------------------------------------------
    if (time < 33.0) {
      scene.background.setHex(0xb8d7ef);
      scene.fog.color.setHex(0xd8e6f2);
      scene.fog.density = 0.0065;
      hemi.intensity = 1.02; hemi.color.setHex(0xfff4df);
      sun.intensity = 1.55; sun.color.setHex(0xfff0d1);
      sun.position.set(X_Z1 + 10, 18, 14); sun.target.position.set(X_Z1, 1.2, -1);
      kit.snapShadowCenter(sun.target.position, sun, S_EXT, 2048);

      currentActiveRegs = [pedroReg, rosaReg];
      const rosaPos = [X_Z1 - 0.95, 0.32, -1.12];

      if (time < 8.0) {
        pedro.pose(camera, {
          at: [X_Z1 + 0.92, 0, 0.95], expression: time < 4.0 ? 'smug' : 'happy', hat2d: 'salakot',
          gaze: -0.45 + Math.sin(time * 2.4) * 0.15, mouth: time > 1.0 ? talk * 0.55 : 0, blink,
          hip: [0, 0.56 + idleBob], tilt: idleTilt,
          hands: [[-0.24, 0.92 + Math.sin(time * 5) * 0.08], [0.36, 1.38 + Math.cos(time * 6) * 0.08]],
          lean: -0.05 + Math.sin(time * 2.6) * 0.04
        });
        rosa.pose(camera, {
          at: rosaPos, expression: 'sly', gaze: 0.55, blink,
          hip: [0, 0.46 - idleBob * 0.7], tilt: -idleTilt * 0.8,
          hands: [[-0.26, 0.98 + Math.sin(time * 3.5) * 0.05], [0.24, 0.96]]
        });
        heroSack.position.set(0.82, 0.92, -0.32);
      } else if (time < 13.0) {
        const u = kit.smootherstep((time - 8.0) / 4.2);
        const px = kit.mix(2.05, 0.92, u);
        const g = kit.gaitPose('walk', (time - 8.0) * 2.6, 2.6, -1, 1.0);
        pedro.pose(camera, {
          at: [X_Z1 + px, 0, 0.95], expression: 'happy', hat2d: 'salakot', gaze: -0.65, blink,
          feet: u < 0.98 && g.feet ? g.feet : [[-0.14, 0.02], [0.14, 0.02]],
          hip: [0, 0.56 + (u < 0.98 ? Math.abs(Math.sin((time - 8.0) * 8)) * 0.06 : idleBob)],
          tilt: Math.sin((time - 8.0) * 6) * 0.06,
          hands: [[-0.26, 0.88 + Math.sin(time * 8) * 0.12], [0.28, 0.88 - Math.sin(time * 8) * 0.12]]
        });
        rosa.pose(camera, { at: rosaPos, expression: 'deadpan', gaze: 0.65, blink, hip: [0, 0.46 + idleBob], hands: [[-0.24, 0.98], [0.24, 0.98]] });
        heroSack.position.set(0.82, 0.92, -0.32);
      } else if (time < 19.0) {
        pedro.pose(camera, {
          at: [X_Z1 + 0.92, 0, 0.95], expression: 'smug', hat2d: 'salakot', gaze: -0.55, mouth: talk, blink,
          hip: [0, 0.56 + idleBob * 1.3], tilt: Math.sin(time * 4.5) * 0.07,
          hands: [[-0.32, 1.24 + Math.sin(time * 8) * 0.10], [0.34, 1.46 + Math.cos(time * 7) * 0.08]],
          lean: -0.06 + Math.sin(time * 4) * 0.04
        });
        rosa.pose(camera, { at: rosaPos, expression: 'sly', gaze: 0.60, blink, hip: [0, 0.46 - idleBob], hands: [[-0.24, 1.02], [0.26, 1.00]] });
        heroSack.position.set(0.82, 0.92, -0.32);
      } else if (time < 25.0) {
        currentActiveRegs = [rosaReg];
        pedro.pose(camera, { at: [X_Z1 + 1.55, 0, 1.05], expression: 'sad', hat2d: 'salakot', gaze: -0.6, blink });
        rosa.pose(camera, {
          at: rosaPos,
          expression: time < 21.8 ? 'sly' : 'angry',
          eyesL: 'open',
          eyesR: time < 21.8 ? 'halflid' : 'open',
          browL: time < 21.8 ? [0.168, -0.028] : [0.104, 0.052],
          browR: time < 21.8 ? [0.086, 0.046] : [0.104, 0.052],
          mouthStyle: time < 21.8 ? 'smirk' : 'frown',
          gaze: 0.50, mouth: time > 20.5 ? talk : 0, blink,
          hip: [0, 0.46 + Math.sin(time * 6.5) * 0.035],
          tilt: time < 21.8 ? 0.08 + Math.sin(time * 4.2) * 0.04 : Math.sin(time * 5.2) * 0.07,
          hands: time < 21.8
            ? [[-0.28, 1.05 + Math.sin(time * 4) * 0.06], [0.28, 1.02]]
            : [[-0.32, 1.22 + Math.sin(time * 11) * 0.08], [0.34, 1.32 + Math.cos(time * 11) * 0.10]],
          lean: time >= 21.8 ? 0.08 + Math.sin(time * 7) * 0.04 : 0
        });
        heroSack.position.set(1.05, 0.92, -0.32);
      } else if (time < 29.0) {
        pedro.pose(camera, {
          at: [X_Z1 + 0.92, 0, 0.95], expression: 'happy', teethGrin: true, hat2d: 'salakot', gaze: -0.45,
          mouth: talk * 0.65, blink, hip: [0, 0.56 + Math.abs(Math.sin(time * 6)) * 0.05],
          tilt: Math.sin(time * 4.8) * 0.07,
          hands: [[-0.32, 1.14 + Math.sin(time * 8) * 0.09], [0.34, 1.26 - Math.sin(time * 8) * 0.09]], lean: -0.04
        });
        rosa.pose(camera, { at: rosaPos, expression: 'squint', gaze: 0.55, blink, hip: [0, 0.46 + idleBob], hands: [[-0.22, 1.04], [0.22, 1.02]] });
        heroSack.position.set(0.82, 0.92, -0.32);
      } else {
        const u = kit.smootherstep((time - 29.0) / 3.4);
        const px = kit.mix(0.92, 1.38, Math.max(0, (u - 0.50) / 0.50));
        pedro.pose(camera, {
          at: [X_Z1 + px, 0, 0.95], expression: 'smug', hat2d: 'salakot', gaze: -0.35, blink,
          hip: [0, 0.56 + Math.sin(time * 6) * 0.04],
          hands: [[-0.30, 1.08 + Math.sin(u * Math.PI) * 0.14], [0.26, 1.08 + Math.sin(u * Math.PI) * 0.14]], lean: 0.06
        });
        rosa.pose(camera, { at: rosaPos, expression: 'squint', gaze: 0.55, blink, hip: [0, 0.46 + idleBob], hands: [[-0.24, 1.00], [0.34, 1.12]] });
        const sx = u < 0.65 ? kit.mix(-0.15, 0.12, u / 0.65) : kit.mix(0.12, px - 0.28, (u - 0.65) / 0.35);
        const sy = u < 0.65 ? 0.92 : kit.mix(0.92, 0.56, (u - 0.65) / 0.35) + Math.sin(((u - 0.65) / 0.35) * Math.PI) * 0.18;
        const sz = u < 0.65 ? kit.mix(-0.22, 0.02, u / 0.65) : kit.mix(0.02, 1.38, (u - 0.65) / 0.35);
        heroSack.position.set(sx, sy, sz);
      }
      tintActor(pedro, 0xfff5e4, 0.18);
      tintActor(rosa, 0xfff5e4, 0.18);
    }

    // -----------------------------------------------------------------------
    // ACT 2: PEDRO'S BEDROOM AT NIGHT (33.0s – 36.5s)
    // -----------------------------------------------------------------------
    else if (time < 36.5) {
      const f2 = kit.smootherstep(Math.min(1, (time - 33.0) / 0.48));
      scene.background.setHex(0xb8d7ef).lerp(new THREE.Color(0x0d152b), f2);
      scene.fog.color.setHex(0xd8e6f2).lerp(new THREE.Color(0x131d36), f2);
      scene.fog.density = kit.mix(0.0065, 0.011, f2);
      hemi.intensity = kit.mix(1.02, 0.65, f2); hemi.color.setHex(0xfff4df).lerp(new THREE.Color(0x88a8e8), f2);
      sun.intensity = kit.mix(1.55, 0.55, f2); sun.color.setHex(0xfff0d1).lerp(new THREE.Color(0x9ec0ff), f2);
      sun.position.set(X_Z2 + 4, 10, -8); sun.target.position.set(X_Z2, 0.9, -0.5);
      kit.snapShadowCenter(sun.target.position, sun, S_EXT, 2048);

      currentActiveRegs = [pedroReg];
      const breath = Math.sin(time * 3.2) * 0.03;
      pedro.pose(camera, {
        at: [X_Z2 + 0.25, 0.92 + breath, -0.52], yaw: 0, shadow: false,
        expression: 'happy', eyesL: 'closed', eyesR: 'closed', hat2d: 'none', mouth: 0,
        hands: [[-0.18, 0.95], [0.18, 0.95]]
      });
      pedro.mesh.rotation.z = Math.PI * 0.48;
      pedro.shadow.visible = false;
      tintActor(pedro, 0xc2d6fa, 0.26);
    }

    // -----------------------------------------------------------------------
    // ACT 3: DAYLIGHT 1844 MANILA TOWN PLAZA (36.5s – 46.5s)
    // -----------------------------------------------------------------------
    else if (time < 46.5) {
      pedro.shadow.visible = true;
      const f3 = kit.smootherstep(Math.min(1, (time - 36.5) / 0.48));
      scene.background.setHex(0x0d152b).lerp(new THREE.Color(0x8bc3f2), f3);
      scene.fog.color.setHex(0x131d36).lerp(new THREE.Color(0xcbe2f7), f3);
      scene.fog.density = kit.mix(0.011, 0.0045, f3);
      hemi.intensity = kit.mix(0.65, 1.15, f3); hemi.color.setHex(0x88a8e8).lerp(new THREE.Color(0xfff7e6), f3);
      sun.intensity = kit.mix(0.55, 1.75, f3); sun.color.setHex(0x9ec0ff).lerp(new THREE.Color(0xfff4d9), f3);
      sun.position.set(X_Z3 + 12, 24, 16); sun.target.position.set(X_Z3, 1.5, -2.0);
      kit.snapShadowCenter(sun.target.position, sun, 18, 2048);

      currentActiveRegs = [pedroReg, town1Reg];
      pedro.pose(camera, {
        at: [X_Z3 - 0.95, 0, 0.65], expression: 'surprised', hat2d: 'salakot',
        gaze: Math.sin(time * 4.5) * 0.35, mouth: 0.7, blink: 0,
        hip: [0, 0.56 + Math.abs(Math.sin(time * 6.5)) * 0.05], tilt: Math.sin(time * 7) * 0.06,
        hands: [[-0.36, 1.38 + Math.sin(time * 11) * 0.08], [0.36, 1.38 - Math.sin(time * 11) * 0.08]], lean: -0.06
      });
      town1.pose(camera, {
        at: [X_Z3 + 1.15, 0, 0.45], expression: 'happy', gaze: -0.35, mouth: 0.55, blink,
        hip: [0, 0.46 + Math.abs(Math.sin(time * 6.2)) * 0.14],
        hands: [[-0.34, 1.50 + Math.sin(time * 9) * 0.12], [0.34, 1.52 + Math.cos(time * 9) * 0.12]]
      });
      town2.pose(camera, {
        at: [X_Z3 - 1.55, 0, -1.65], expression: 'happy', gaze: 0.35, blink,
        hip: [0, 0.56 + Math.abs(Math.sin(time * 5.8 + 1)) * 0.10],
        hands: [[-0.28, 1.46 + Math.sin(time * 8) * 0.10], [0.32, 1.46 - Math.sin(time * 8) * 0.10]]
      });
      tintActor(pedro, 0xfff8eb, 0.14);
      tintActor(town1, 0xfff8eb, 0.14);
      tintActor(town2, 0xfff8eb, 0.14);
    }

    // -----------------------------------------------------------------------
    // ACT 4: GOVERNOR-GENERAL'S PALACE OFFICE (46.5s – 70.0s)
    // -----------------------------------------------------------------------
    else if (time < 70.0) {
      pedro.shadow.visible = true;
      scene.background.setHex(0x3a281d);
      scene.fog.color.setHex(0x473124);
      scene.fog.density = 0.008;
      hemi.intensity = 0.92; hemi.color.setHex(0xffebd0);
      sun.intensity = 1.48; sun.color.setHex(0xffdfaa);
      sun.position.set(X_Z4 - 8, 14, 10); sun.target.position.set(X_Z4, 1.5, -1.0);
      kit.snapShadowCenter(sun.target.position, sun, S_EXT, 2048);

      currentActiveRegs = [govReg];
      const stampU = time < 63.1 ? 0 : Math.min(1, (time - 63.1) / 0.25);
      drawDecreeCalendar(stampU);

      const windUp = time >= 61.5 && time < 63.1 ? kit.smootherstep((time - 61.5) / 1.6) : 0;
      const slam = time >= 63.1 ? 1 : 0;
      const handR = slam
        ? [0.22, 0.96 + Math.sin(time * 5) * 0.04]
        : windUp > 0
          ? [0.34, 1.12 + windUp * 0.45]
          : [0.30, 1.10 + Math.sin(time * 4.5) * 0.09];
      gov.pose(camera, {
        at: [X_Z4, 0.18, -1.18],
        expression: time < 57.0 ? 'stern' : (time < 63.1 ? 'determined' : 'angry'),
        gaze: time > 63.0 ? 0.35 : Math.sin(time * 2.2) * 0.25,
        mouth: time > 57.5 && time < 68.5 ? talk * 0.7 : 0, blink,
        hip: [0, 0.64 + idleBob], tilt: Math.sin(time * 3.1) * 0.05,
        hands: [[-0.28, 1.04 + Math.sin(time * 4.2) * 0.07], handR],
        lean: slam ? 0.09 : -0.02 + Math.sin(time * 2.4) * 0.03
      });
      govStamp.position.set(0.32, windUp > 0 ? 0.88 + windUp * 0.55 : 0.80, -0.10);
      candleFlame.scale.set(1 + Math.sin(time * 19) * 0.10, 1 + Math.cos(time * 24) * 0.18, 1);
      tintActor(gov, 0xffe8c7, 0.22);
    }

    // -----------------------------------------------------------------------
    // ACT 5: PEDRO'S 1844 KITCHEN & ALING ROSA FINALE (70.0s – 91.09s)
    // -----------------------------------------------------------------------
    else {
      pedro.shadow.visible = true;
      scene.background.setHex(0x452f21);
      scene.fog.color.setHex(0x523928);
      scene.fog.density = 0.0075;
      hemi.intensity = 0.98; hemi.color.setHex(0xfff0d4);
      sun.intensity = 1.48; sun.color.setHex(0xffe4b3);
      sun.position.set(X_Z5 + 6, 16, 12); sun.target.position.set(X_Z5, 1.4, -0.8);
      kit.snapShadowCenter(sun.target.position, sun, S_EXT, 2048);

      flameOuter.scale.set(1 + Math.sin(time * 17) * 0.12, 1 + Math.cos(time * 21) * 0.22, 1);
      flameMid.scale.set(1 + Math.cos(time * 19) * 0.14, 1 + Math.sin(time * 23) * 0.24, 1);
      flameCore.scale.set(1, 1 + Math.sin(time * 27) * 0.20, 1);
      hearthLight.intensity = 1.25 + Math.sin(time * 16) * 0.28 + Math.cos(time * 23) * 0.12;

      if (time < 79.0) {
        currentActiveRegs = [pedroReg];
        const stir = Math.sin(time * 6.4);
        pedro.pose(camera, {
          at: [X_Z5 + 0.58, 0, -1.18], expression: 'happy', teethGrin: true, hat2d: 'none', gaze: 0.55, blink,
          hip: [0, 0.56 + Math.abs(Math.sin(time * 5.2)) * 0.06], tilt: Math.sin(time * 4.5) * 0.08,
          hands: [[-0.24, 1.02 + Math.cos(time * 6.4) * 0.08], [0.46 + stir * 0.09, 1.24 + Math.cos(time * 6.4) * 0.06]]
        });
        ladle.position.set(1.08 + stir * 0.09, 1.30, -1.78);
        ladle.rotation.z = -0.25 + stir * 0.18;
        z5DoorPivot.rotation.y = 0;
        rosa.pose(camera, { at: [X_Z5 + 5.2, 0, 0.35], expression: 'angry', gaze: -0.5, blink });
      } else {
        currentActiveRegs = [pedroReg, rosaReg];
        const openU = kit.smootherstep(Math.max(0, Math.min(1, (time - 80.0) / 1.0)));
        z5DoorPivot.rotation.y = openU * 1.45;
        const walkU = kit.smootherstep(Math.max(0, Math.min(1, (time - 80.5) / 2.2)));
        const rosaX = kit.mix(X_Z5 + 3.6, X_Z5 + 1.05, walkU);
        const g = kit.gaitPose('walk', (time - 80.5) * 2.8, 2.8, -1, 1.0);

        pedro.pose(camera, {
          at: [X_Z5 - 0.95, 0, -0.45], expression: time < 82.0 ? 'shock' : 'nervous', hat2d: 'none',
          gaze: 0.72, mouth: time > 82.5 ? 0.25 : 0.65, blink,
          hip: [0, 0.56 + Math.sin(time * 7.5) * 0.035], tilt: Math.sin(time * 8) * 0.05,
          hands: [[-0.28, 1.16 + Math.sin(time * 9) * 0.07], [0.24, 1.18 - Math.sin(time * 9) * 0.07]], lean: -0.08
        });

        rosa.pose(camera, {
          at: [rosaX, 0, -0.35], expression: 'angry', gaze: -0.75, mouth: time > 82.0 ? talk : 0, blink,
          feet: walkU < 0.98 && g.feet ? g.feet : [[-0.14, 0.02], [0.14, 0.02]],
          hip: [0, 0.46 + (walkU < 0.98 ? Math.abs(Math.sin((time - 80.5) * 9)) * 0.06 : Math.abs(Math.sin(time * 7)) * 0.045)],
          tilt: Math.sin(time * 6.5) * 0.07,
          hands: [[-0.36, 1.24 + Math.sin(time * 11) * 0.10], [0.28, 1.12 + Math.cos(time * 9) * 0.08]],
          lean: -0.07 + Math.sin(time * 6) * 0.04
        });

        rosaHandLedger.position.set(rosaX + 0.42, 1.02 + Math.sin(time * 10) * 0.05, -0.22);
        rosaHandLedger.rotation.set(0, -0.18, -0.08 + Math.sin(time * 10) * 0.06);
      }
      tintActor(pedro, 0xfff0d8, 0.20);
      tintActor(rosa, 0xfff0d8, 0.20);
    }

    renderer.autoClear = true;
    renderer.render(scene, camera);
    drawHud(time, camState.flightVel);
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(hudScene, hudCam);
  }

  function auditFrame(t) {
    if (typeof t === 'number') drawAt(t);
    return kit.auditFrame(scene, camera, currentActiveRegs);
  }

  return {
    title: 'Pedro Disyembre 31 1844',
    width, height, fps: FPS, duration: DURATION,
    ready: Promise.resolve(),
    renderer,
    drawAt, auditFrame
  };
}
createStory.width = 1080;
createStory.height = 1920;
