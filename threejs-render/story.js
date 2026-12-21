// === INLINED stickman.js ===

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


// === INLINED props_wardrobe.js ===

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
  // Deterministic PRNG only (zero Math.random), high-key daylight + crisp shadows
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


// === INLINED camera_bg_rig.js ===

/* Deterministic Ricks Clips-style 3D Camera & Living Background Rig for Three.js */
function cinemaRig(T) {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  const ease = {
    linear: (t) => t,
    smoothstep: (t) => t * t * (3 - 2 * t),
    inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    inOutQuart: (t) => (t < 0.5 ? 8 * Math.pow(t, 4) : 1 - Math.pow(-2 * t + 2, 4) / 2),
    outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    outBack: (t) => {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },
  };

  function vec3(v) {
    return Array.isArray(v) ? new T.Vector3(v[0], v[1], v[2]) : v.clone();
  }

  // Smooth continuous Catmull-Rom spline camera path across connected 3D zones.
  function createContinuousPath(waypoints, opts = {}) {
    if (!waypoints || waypoints.length < 2) {
      throw new Error('createContinuousPath requires at least 2 waypoints');
    }
    const posCurve = new T.CatmullRomCurve3(waypoints.map((w) => vec3(w.pos)), false, 'catmullrom', opts.tension ?? 0.5);
    const lookCurve = new T.CatmullRomCurve3(waypoints.map((w) => vec3(w.lookAt)), false, 'catmullrom', opts.tension ?? 0.5);
    const times = waypoints.map((w) => w.time);
    const fovs = waypoints.map((w) => w.fov ?? 42);
    const n = waypoints.length;

    function sample(t) {
      const t0 = times[0], tEnd = times[n - 1];
      if (t <= t0) return { pos: posCurve.getPoint(0), lookAt: lookCurve.getPoint(0), fov: fovs[0] };
      if (t >= tEnd) return { pos: posCurve.getPoint(1), lookAt: lookCurve.getPoint(1), fov: fovs[n - 1] };
      let seg = 0;
      for (let i = 0; i < n - 1; i++) {
        if (t >= times[i] && t <= times[i + 1]) { seg = i; break; }
      }
      const localU = clamp((t - times[seg]) / Math.max(0.001, times[seg + 1] - times[seg]), 0, 1);
      const easedU = ease.smoothstep(localU);
      const globalU = clamp((seg + easedU) / (n - 1), 0, 1);
      return {
        pos: posCurve.getPoint(globalU),
        lookAt: lookCurve.getPoint(globalU),
        fov: lerp(fovs[seg], fovs[seg + 1], easedU),
      };
    }

    return { posCurve, lookCurve, sample };
  }

  function createCameraRig(camera) {
    const tmpPos = new T.Vector3();
    const tmpLook = new T.Vector3();

    function evaluateRaw(t, shots) {
      if (!shots || !shots.length) return null;
      let active = shots[shots.length - 1];
      for (let i = 0; i < shots.length; i++) {
        if (t >= shots[i].start && t < shots[i].end) {
          active = shots[i];
          break;
        }
      }
      const dur = Math.max(0.001, active.end - active.start);
      const uRaw = clamp((t - active.start) / dur, 0, 1);
      const easeFn = ease[active.ease || 'inOutCubic'] || ease.inOutCubic;
      const u = easeFn(uRaw);
      let fov = active.fov ?? 42;

      if (active.type === 'path' && active.path) {
        const s = active.path.sample(t);
        tmpPos.copy(s.pos);
        tmpLook.copy(s.lookAt);
        fov = s.fov;
      } else if (active.type === 'orbit') {
        const center = vec3(active.lookAt || [0, 1.5, 0]);
        const r = lerp(active.radiusStart ?? active.radius ?? 8, active.radiusEnd ?? active.radius ?? 8, u);
        const ang = lerp(active.angleStart ?? 0, active.angleEnd ?? Math.PI * 0.35, u);
        const y = lerp(active.heightStart ?? active.height ?? 3, active.heightEnd ?? active.height ?? 3, u);
        tmpPos.set(center.x + Math.sin(ang) * r, y, center.z + Math.cos(ang) * r);
        tmpLook.copy(center);
        const fov0 = active.fovStart ?? active.fov ?? 42;
        const fov1 = active.fovEnd ?? active.fov ?? fov0;
        fov = lerp(fov0, fov1, u);
      } else {
        const p0 = vec3(active.posStart || active.pos || [0, 3, 10]);
        const p1 = vec3(active.posEnd || active.posStart || active.pos || [0, 3, 10]);
        const l0 = vec3(active.lookStart || active.lookAt || [0, 1.5, 0]);
        const l1 = vec3(active.lookEnd || active.lookStart || active.lookAt || [0, 1.5, 0]);
        tmpPos.lerpVectors(p0, p1, u);
        tmpLook.lerpVectors(l0, l1, u);
        const fov0 = active.fovStart ?? active.fov ?? 42;
        const fov1 = active.fovEnd ?? active.fov ?? fov0;
        fov = lerp(fov0, fov1, u);
      }
      return { active, pos: tmpPos.clone(), look: tmpLook.clone(), fov };
    }

    function apply(t, shots, shakes = []) {
      const ev = evaluateRaw(t, shots);
      if (!ev) return;
      const { active, pos, look, fov } = ev;

      // Subtle deterministic handheld micro-breathing so frame never feels frozen
      const hh = active.handheld ?? 0.025;
      if (hh > 0) {
        pos.x += Math.sin(t * 1.7 + 0.3) * hh;
        pos.y += Math.cos(t * 1.3 + 1.1) * hh * 0.7;
        look.x += Math.sin(t * 1.1 + 2.0) * hh * 0.5;
      }

      // Decaying impact camera shake triggers: [{ time, intensity, duration }]
      for (let i = 0; i < shakes.length; i++) {
        const sh = shakes[i];
        const dt = t - sh.time;
        const sd = sh.duration ?? 0.25;
        if (dt >= 0 && dt < sd) {
          const decay = Math.pow(1 - dt / sd, 2);
          const amp = (sh.intensity ?? 0.22) * decay;
          pos.x += Math.sin(dt * 95) * amp;
          pos.y += Math.cos(dt * 115) * amp;
          look.x += Math.sin(dt * 85 + 1.2) * amp * 0.6;
        }
      }

      // Guard minimum floor clearance so near plane never clips ground
      if (active.minHeight !== false) {
        const floorMin = active.minHeight ?? 0.65;
        if (pos.y < floorMin) pos.y = floorMin;
      }

      camera.position.copy(pos);
      camera.lookAt(look);

      if (Math.abs(camera.fov - fov) > 0.01) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }

    // Automated angular speed-limit audit so fast turns never smear frames.
    function auditShots(shots, duration, opts = {}) {
      const step = opts.step ?? 0.05;
      const maxGlideDegPerSec = opts.maxDegPerSec ?? 110;
      const maxWhipDegPerSec = opts.maxWhipDegPerSec ?? 220;
      const warnings = [];
      let prevDir = null;
      let prevShot = null;

      for (let t = 0; t <= duration; t += step) {
        const ev = evaluateRaw(t, shots);
        if (!ev) continue;
        const dir = ev.look.clone().sub(ev.pos).normalize();
        if (prevDir && prevShot === ev.active) {
          const dot = clamp(prevDir.dot(dir), -1, 1);
          const degPerSec = (Math.acos(dot) * (180 / Math.PI)) / step;
          const limit = ev.active.whip ? maxWhipDegPerSec : maxGlideDegPerSec;
          if (degPerSec > limit) {
            warnings.push({ time: Number(t.toFixed(2)), degPerSec: Number(degPerSec.toFixed(1)), limit });
          }
        }
        prevDir = dir;
        prevShot = ev.active;
      }
      return { ok: warnings.length === 0, warnings };
    }

    function syncBillboards(cam, characters) {
      if (!characters) return;
      for (let i = 0; i < characters.length; i++) {
        const c = characters[i];
        const obj = c && (c.root || c);
        if (!obj || !obj.position) continue;
        const dx = cam.position.x - obj.position.x;
        const dz = cam.position.z - obj.position.z;
        obj.rotation.y = Math.atan2(dx, dz);
      }
    }

    return { apply, auditShots, syncBillboards };
  }

  function createLivingBG(scene) {
    const updaters = [];

    function addWindSway(mesh, opts = {}) {
      const baseZ = mesh.rotation.z;
      const baseX = mesh.rotation.x;
      const amp = opts.amp ?? 0.045;
      const speed = opts.speed ?? 1.8;
      const phase = opts.phase ?? (mesh.position.x * 0.7 + mesh.position.z * 0.5);
      updaters.push((t) => {
        mesh.rotation.z = baseZ + Math.sin(t * speed + phase) * amp;
        mesh.rotation.x = baseX + Math.cos(t * speed * 0.75 + phase) * amp * 0.4;
      });
      return mesh;
    }

    function addFlowingWater(mesh, opts = {}) {
      const speedX = opts.speedX ?? 0.14;
      const speedY = opts.speedY ?? 0.04;
      const baseY = mesh.position.y;
      const bob = opts.bob ?? 0.025;
      const tex = mesh.material && mesh.material.map;
      if (tex) {
        tex.wrapS = T.RepeatWrapping;
        tex.wrapT = T.RepeatWrapping;
      }
      updaters.push((t) => {
        if (tex) {
          tex.offset.x = (t * speedX) % 1;
          tex.offset.y = (t * speedY) % 1;
        }
        mesh.position.y = baseY + Math.sin(t * 2.1) * bob;
      });
      return mesh;
    }

    function addDriftingClouds(count = 8, opts = {}) {
      const group = new T.Group();
      const cloudMat = new T.MeshStandardMaterial({
        color: opts.color ?? 0xffffff,
        roughness: 0.95,
        metalness: 0.0,
      });
      const yMin = opts.yMin ?? 14;
      const yMax = opts.yMax ?? 22;
      const span = opts.span ?? 70;
      const zCenter = opts.zCenter ?? -28;
      const speed = opts.speed ?? 0.85;
      const items = [];

      for (let i = 0; i < count; i++) {
        const s = (i * 1.6180339887) % 1;
        const cg = new T.Group();
        const puffs = 3 + (i % 3);
        for (let p = 0; p < puffs; p++) {
          const r = 1.1 + ((i + p) % 3) * 0.45;
          const m = new T.Mesh(new T.IcosahedronGeometry(r, 1), cloudMat);
          m.position.set((p - (puffs - 1) / 2) * 1.35, (p % 2) * 0.35, (p % 2 ? 0.2 : -0.2));
          m.scale.set(1.3, 0.72, 0.9);
          cg.add(m);
        }
        const startX = -span / 2 + s * span;
        const y = lerp(yMin, yMax, ((i * 0.37) % 1));
        const z = zCenter + ((i * 7.3) % 18) - 9;
        cg.position.set(startX, y, z);
        group.add(cg);
        items.push({ cg, startX, sp: speed * (0.7 + (i % 4) * 0.18) });
      }
      if (scene) scene.add(group);

      updaters.push((t) => {
        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          const x = ((it.startX + t * it.sp + span / 2) % span + span) % span - span / 2;
          it.cg.position.x = x;
        }
      });
      return group;
    }

    function addMovingProp(mesh, pathFn, opts = {}) {
      const eps = 0.04;
      const orient = opts.orient !== false;
      updaters.push((t) => {
        const p = pathFn(t);
        mesh.position.set(p[0], p[1], p[2]);
        if (orient) {
          const pNext = pathFn(t + eps);
          const dx = pNext[0] - p[0];
          const dz = pNext[2] - p[2];
          if (dx * dx + dz * dz > 1e-6) {
            mesh.rotation.y = Math.atan2(dx, dz);
          }
        }
        if (opts.onStep) opts.onStep(mesh, t);
      });
      return mesh;
    }

    function addAmbientParticles(count = 40, opts = {}) {
      const geo = new T.BufferGeometry();
      const base = new Float32Array(count * 3);
      const pos = new Float32Array(count * 3);
      const bounds = opts.bounds ?? [22, 10, 22];
      const center = opts.center ?? [0, 4, 0];
      const driftY = opts.driftY ?? 0.35;
      const driftX = opts.driftX ?? 0.25;

      for (let i = 0; i < count; i++) {
        const rx = ((i * 0.7548776) % 1) - 0.5;
        const ry = ((i * 0.5698402) % 1) - 0.5;
        const rz = ((i * 0.3819660) % 1) - 0.5;
        base[i * 3] = rx * bounds[0];
        base[i * 3 + 1] = ry * bounds[1];
        base[i * 3 + 2] = rz * bounds[2];
      }
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      const mat = new T.PointsMaterial({
        color: opts.color ?? 0xfff5d6,
        size: opts.size ?? 0.12,
        transparent: true,
        opacity: opts.opacity ?? 0.65,
      });
      const pts = new T.Points(geo, mat);
      if (scene) scene.add(pts);

      updaters.push((t) => {
        const attr = geo.attributes.position;
        for (let i = 0; i < count; i++) {
          const bx = base[i * 3] + t * driftX + Math.sin(t + i) * 0.25;
          const by = base[i * 3 + 1] + t * driftY;
          const bz = base[i * 3 + 2] + Math.cos(t * 0.8 + i) * 0.25;
          const wx = (((bx + bounds[0] / 2) % bounds[0]) + bounds[0]) % bounds[0] - bounds[0] / 2;
          const wy = (((by + bounds[1] / 2) % bounds[1]) + bounds[1]) % bounds[1] - bounds[1] / 2;
          const wz = (((bz + bounds[2] / 2) % bounds[2]) + bounds[2]) % bounds[2] - bounds[2] / 2;
          attr.setXYZ(i, center[0] + wx, center[1] + wy, center[2] + wz);
        }
        attr.needsUpdate = true;
      });
      return pts;
    }

    function update(t) {
      for (let i = 0; i < updaters.length; i++) updaters[i](t);
    }

    return {
      addWindSway,
      addFlowingWater,
      addDriftingClouds,
      addMovingProp,
      addAmbientParticles,
      update,
    };
  }


  // C1+C2 smootherstep easing (zero velocity AND zero acceleration at both endpoints — eliminates hard-start/hard-stop jerks)
  function smootherstep(t) {
    const x = Math.max(0, Math.min(1, t));
    return x * x * x * (x * (6 * x - 15) + 10);
  }

  // 813-Framing Move -> Land -> Hold helper: glides cleanly then holds 0.5-3.5s while characters act
  function moveLandHold(from, to, moveStart, moveEnd, holdEnd) {
    return [
      { type: 'dolly', start: moveStart, end: moveEnd, fromPos: from.pos, toPos: to.pos,
        fromLook: from.lookAt, toLook: to.lookAt, fromFov: from.fov ?? 44, toFov: to.fov ?? 44, ease: smootherstep },
      { type: 'static', start: moveEnd, end: holdEnd, pos: to.pos, lookAt: to.lookAt, fov: to.fov ?? 44, breathAmp: 0.018 }
    ];
  }

  // Out-and-Back Reveal: pull/crane out on the VO's big noun, hold, then return smoothly to subject
  function outAndBackReveal(subjectView, wideView, tOutStart, tOutEnd, tHoldEnd, tBackEnd) {
    return [
      { type: 'dolly', start: tOutStart, end: tOutEnd, fromPos: subjectView.pos, toPos: wideView.pos,
        fromLook: subjectView.lookAt, toLook: wideView.lookAt, fromFov: subjectView.fov ?? 40, toFov: wideView.fov ?? 50, ease: smootherstep },
      { type: 'static', start: tOutEnd, end: tHoldEnd, pos: wideView.pos, lookAt: wideView.lookAt, fov: wideView.fov ?? 50, breathAmp: 0.015 },
      { type: 'dolly', start: tHoldEnd, end: tBackEnd, fromPos: wideView.pos, toPos: subjectView.pos,
        fromLook: wideView.lookAt, toLook: subjectView.lookAt, fromFov: wideView.fov ?? 50, toFov: subjectView.fov ?? 40, ease: smootherstep }
    ];
  }

  // Locked-Frame Time Change progress [0..1] (camera stays locked while lighting/sky/props grade day -> sunset -> night)
  function lockedTimeChange(t, start, end) {
    return smootherstep((t - start) / Math.max(1e-6, end - start));
  }


  // Measured Beat Camera Grammar timings (in seconds) & subtle drift constants
  const BEAT_TIMINGS = {
    PUSH: 0.63,       // 12-15% push-in
    PULL: 0.66,       // -16 to -22% pull-out
    ORBIT: 0.70,      // 15-25 deg + 3 deg subtle roll
    WHIP: 0.28,       // +-38 deg yaw + blur (0.27-0.30s)
    PUNCH: 0.20,      // 8-15% punch in ~6 frames (30fps)
    BIG_MOVE: 0.92,   // 0.85-1.0s wide crane/dolly moves
    LEAD_SEC: 0.20,   // ~6 frames at 30fps before trigger word
    DRIFT_PUSH_RATE: 0.03,   // ~3%/s subtle drift-push between beats
    SLOW_ARC_RAD: 0.038,     // ~2.2 deg/s slow arc between beats
  };

  // Build a timed beat shot with measured duration and optional 6-frame word lead
  function beatMove(kind, wordTime, from, to, opts = {}) {
    const dur = opts.duration ?? BEAT_TIMINGS[kind] ?? 0.63;
    const lead = opts.lead ?? BEAT_TIMINGS.LEAD_SEC;
    const start = Math.max(0, wordTime - lead);
    const end = start + dur;
    return {
      type: kind === 'ORBIT' ? 'orbit' : 'dolly',
      start, end,
      posStart: from.pos, posEnd: to.pos,
      lookStart: from.lookAt, lookEnd: to.lookAt,
      fovStart: from.fov ?? 42, fovEnd: to.fov ?? from.fov ?? 42,
      rollPeak: kind === 'ORBIT' ? (opts.roll ?? 0.052) : (opts.roll ?? 0), // ~3 deg roll on orbit
      whip: kind === 'WHIP',
      ease: 'inOutCubic',
      ...opts,
    };
  }

  // 3-Frame Push-Through Transition evaluator (at 30fps: 3f out punch+blur -> 3f cross-blend -> 8f in FOV pull)
  function pushThroughTransition(t, cutTime, fps = 30) {
    const f = (t - cutTime) * fps;
    if (f >= -6 && f < -3) {
      const u = (f + 6) / 3;
      return { active: true, phase: 'out_punch', outZoom: 1 + 0.14 * u, blur: u, blend: 0, inFovPull: 0 };
    }
    if (f >= -3 && f < 0) {
      const u = (f + 3) / 3;
      return { active: true, phase: 'cross_blend', outZoom: 1.14, blur: 1, blend: u, inFovPull: 0 };
    }
    if (f >= 0 && f < 8) {
      const u = smootherstep(f / 8);
      return { active: true, phase: 'in_pull', outZoom: 1, blur: Math.max(0, 1 - u * 2.5), blend: 1, inFovPull: (1 - u) * 6.0 };
    }
    return { active: false, phase: 'none', outZoom: 1, blur: 0, blend: t >= cutTime ? 1 : 0, inFovPull: 0 };
  }


  // You Change History Visual-Explainer Camera Pattern presets:
  // 'deadpanPunch' (MS -> tight MCU reaction), 'aerialIso45' (45-deg geography wide),
  // 'macroInsert' (top-down mechanism close-up), 'twoShotBubble' (symmetrical 2-shot),
  // 'sideTrack' (locked side-profile vehicle/character tracking shot).
  function explainerShot(pattern, start, end, anchor = [0, 1.2, 0], opts = {}) {
    const [ax, ay, az] = anchor;
    if (pattern === 'deadpanPunch') {
      return {
        type: 'dolly', start, end,
        posStart: [ax, ay + 0.15, az + (opts.startDist ?? 4.2)],
        posEnd: [ax, ay + 0.25, az + (opts.endDist ?? 2.35)],
        lookStart: [ax, ay + 0.1, az], lookEnd: [ax, ay + 0.22, az],
        fovStart: 42, fovEnd: 32, ease: 'outExpo', handheld: 0.012, ...opts,
      };
    }
    if (pattern === 'aerialIso45') {
      const d = opts.dist ?? 18;
      return {
        type: 'dolly', start, end,
        posStart: [ax + d * 0.72, ay + d * 0.65, az + d * 0.72],
        posEnd: [ax + d * 0.66, ay + d * 0.60, az + d * 0.68],
        lookStart: [ax, ay, az], lookEnd: [ax, ay, az],
        fovStart: 40, fovEnd: 40, ease: 'smoothstep', handheld: 0.01, ...opts,
      };
    }
    if (pattern === 'macroInsert') {
      return {
        type: 'dolly', start, end,
        posStart: [ax, ay + (opts.height ?? 1.9), az + (opts.offsetZ ?? 0.85)],
        posEnd: [ax, ay + (opts.height ?? 1.9) * 0.88, az + (opts.offsetZ ?? 0.85) * 0.85],
        lookStart: [ax, ay, az], lookEnd: [ax, ay, az],
        fovStart: 36, fovEnd: 34, ease: 'smoothstep', handheld: 0.008, ...opts,
      };
    }
    if (pattern === 'sideTrack') {
      const span = opts.span ?? 8.0, dist = opts.dist ?? 4.8;
      return {
        type: 'dolly', start, end,
        posStart: [ax - span * 0.5, ay + 0.4, az + dist],
        posEnd: [ax + span * 0.5, ay + 0.4, az + dist],
        lookStart: [ax - span * 0.5, ay + 0.2, az],
        lookEnd: [ax + span * 0.5, ay + 0.2, az],
        fovStart: 40, fovEnd: 40, ease: 'linear', handheld: 0.015, ...opts,
      };
    }
    // Default: 'twoShotBubble' (clean symmetrical 2-shot with room for speech bubble above heads)
    return {
      type: 'dolly', start, end,
      posStart: [ax, ay + 0.35, az + (opts.dist ?? 4.4)],
      posEnd: [ax, ay + 0.35, az + (opts.dist ?? 4.4) - 0.18],
      lookStart: [ax, ay + 0.45, az], lookEnd: [ax, ay + 0.45, az],
      fovStart: 42, fovEnd: 41, ease: 'smoothstep', handheld: 0.012, ...opts,
    };
  }

  return { ease, smootherstep, explainerShot, BEAT_TIMINGS, beatMove, pushThroughTransition, moveLandHold, outAndBackReveal, lockedTimeChange, createContinuousPath, createCameraRig, createLivingBG };
}


// === STORY SCENE ===

// Self-contained Three.js 9:16 60fps scene: The Siege of Themiscyra (71 BCE)
// Connected 3D World built strictly from world_blueprint.json
function createStory(THREE, canvas, width = 1080, height = 1920) {
  const DURATION = 53.7;
  const kit = stickmanKit(THREE);
  const assets = assetKit(THREE, kit);
  const cinema = cinemaRig(THREE);
  const { mix, smootherstep, spring, whipMix, shake, walkTo, gaitPose,
    actionPunch, actionPull, actionPushProp, actionHandOver, lipSyncEnvelope,
    CHAR_RATIOS, patchStableShadows, snapShadowCenter, tintActorByLight, auditFrame } = kit;

  patchStableShadows();

  // Deterministic seeded PRNG (ZERO Math.random anywhere)
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rnd = mulberry32(71071);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(width, height, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.autoClear = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 220);

  // ── LIGHTING & SKY (Daylight -> Golden Sunset transition at t=40.6..42.0) ──
  const skyObj = assets.buildDaylightSky(scene, {
    zenith: 0x2c6dd5, mid: 0x7cb7f2, horizon: 0xe4eef8,
    clouds: 12, seed: 7101, addLights: false, fog: false
  });
  const fog = new THREE.Fog(0xd8e7f5, 34, 115);
  scene.fog = fog;

  const hemi = new THREE.HemisphereLight(0xbbe0ff, 0x8a7558, 0.88);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff5e0, 2.0);
  sun.position.set(-18, 28, 22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const SHADOW_EXT = 22;
  sun.shadow.camera.left = -SHADOW_EXT; sun.shadow.camera.right = SHADOW_EXT;
  sun.shadow.camera.top = SHADOW_EXT; sun.shadow.camera.bottom = -SHADOW_EXT;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 95;
  sun.shadow.bias = -0.00045;
  scene.add(sun);
  scene.add(sun.target);

  const rimLight = new THREE.DirectionalLight(0x7aa4ff, 0.48);
  rimLight.position.set(-16, 10, -12);
  scene.add(rimLight);

  // Underground warm fill light (soft bounce in tunnel)
  const tunnelFill = new THREE.PointLight(0xffad5c, 4.6, 26, 1.2);
  tunnelFill.position.set(4.5, -2.0, 3.6);
  scene.add(tunnelFill);
  const tunnelFill2 = new THREE.PointLight(0xffba70, 3.6, 22, 1.2);
  tunnelFill2.position.set(-1.5, -2.0, 3.4);
  scene.add(tunnelFill2);
  const tunnelBounce = new THREE.PointLight(0xffcb8c, 2.2, 16, 1.3);
  tunnelBounce.position.set(4.8, -3.55, 2.2);
  scene.add(tunnelBounce);

  // ── SHARED PAINTED PBR MATERIALS (Zero flat plastic) ──
  const stoneTex = assets.makePaintedTex({ color: 0xcbbba0, rows: 10, cols: 5, seed: 101, rx: 3, ry: 2 });
  const darkStoneTex = assets.makePaintedTex({ color: 0x7d7264, rows: 10, cols: 5, seed: 102, rx: 3, ry: 2 });
  const flagstoneTex = assets.makePaintedTex({ color: 0xd6cab2, rows: 8, cols: 8, seed: 103, rx: 4, ry: 4 });
  const dirtTex = assets.makePaintedTex({ color: 0x8f6f4e, rows: 6, cols: 6, seed: 104, rx: 5, ry: 4 });
  const clayTex = assets.makePaintedTex({ color: 0x7a573d, rows: 6, cols: 4, seed: 105, rx: 4, ry: 2 });
  const timberPBR = kit.pbrWoodTex({ base: '#6e4527', line: '#2b160a', rx: 2, ry: 2, seed: 106 });
  const darkWoodPBR = kit.pbrWoodTex({ base: '#4a2c18', line: '#1b0e06', rx: 2, ry: 2, seed: 107 });
  const terracottaTex = assets.makePaintedTex({ color: 0xb85334, rows: 12, cols: 6, seed: 108, rx: 3, ry: 2 });
  const soilTex = assets.makePaintedTex({ color: 0x4b3a28, rows: 4, cols: 4, seed: 109, rx: 3, ry: 2 });

  const matStone = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.88, metalness: 0.04 });
  const matDarkStone = new THREE.MeshStandardMaterial({ map: darkStoneTex, roughness: 0.90, metalness: 0.05 });
  const matFlagstone = new THREE.MeshStandardMaterial({ map: flagstoneTex, roughness: 0.80, metalness: 0.04 });
  const matDirt = new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 0.95 });
  const matClay = new THREE.MeshStandardMaterial({ map: clayTex, roughness: 0.94 });
  const matTimber = new THREE.MeshStandardMaterial({ ...timberPBR, roughness: 0.84, bumpScale: 0.03 });
  const matDarkWood = new THREE.MeshStandardMaterial({ ...darkWoodPBR, roughness: 0.86, bumpScale: 0.03 });
  const matRoof = new THREE.MeshStandardMaterial({ map: terracottaTex, roughness: 0.82 });
  const matSoil = new THREE.MeshStandardMaterial({ map: soilTex, roughness: 0.96 });
  const matBronze = new THREE.MeshStandardMaterial({ color: 0xc9963b, roughness: 0.34, metalness: 0.72 });
  const matIron = new THREE.MeshStandardMaterial({ color: 0x383c47, roughness: 0.48, metalness: 0.65 });
  const matCrimson = new THREE.MeshStandardMaterial({ color: 0x9e1f24, roughness: 0.82 });
  const matPonticBlue = new THREE.MeshStandardMaterial({ color: 0x1e5c78, roughness: 0.80 });
  const matStraw = new THREE.MeshStandardMaterial({
    map: assets.makePaintedTex({ color: 0xd9b252, rows: 16, cols: 2, seed: 110, rx: 2, ry: 2 }),
    roughness: 0.90
  });

  function addInkedBox(parent, w, h, d, material, pos, rot = [0, 0, 0], name = '') {
    const m = assets.buildRoundedBox(w, h, d, 0xffffff, { material, radius: Math.min(0.05, w * 0.15, h * 0.15, d * 0.15), segments: 2 });
    m.position.set(...pos);
    m.rotation.set(...rot);
    if (name) m.name = name;
    kit.inked(m, 28, 0x181527);
    parent.add(m);
    return m;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 1. CONNECTED 3D WORLD ARCHITECTURE (Strictly per world_blueprint.json)
  // ═══════════════════════════════════════════════════════════════════════════
  const world = new THREE.Group();
  scene.add(world);

  // Far Horizon Anatolian Hills (Zero empty void!)
  const hillMatFar = new THREE.MeshStandardMaterial({ color: 0x5c7c68, roughness: 0.95 });
  const hillMatMid = new THREE.MeshStandardMaterial({ color: 0x6e8c58, roughness: 0.94 });
  for (let i = 0; i < 11; i++) {
    const hx = -48 + i * 10 + (rnd() - 0.5) * 3;
    const hr = 10 + rnd() * 9;
    const hh = 5.5 + rnd() * 7.5;
    const hMesh = new THREE.Mesh(new THREE.ConeGeometry(hr, hh, 7), i % 2 ? hillMatFar : hillMatMid);
    hMesh.position.set(hx, hh * 0.42 - 1.0, -34 - rnd() * 18);
    hMesh.scale.set(1.6, 1.0, 0.85);
    world.add(hMesh);
  }

  // Ground Plane (Roman Siege Plain x = -28..-4)
  const westGround = new THREE.Mesh(new THREE.PlaneGeometry(26, 30), matDirt);
  westGround.rotation.x = -Math.PI / 2;
  westGround.position.set(-16.5, 0.0, -1.0);
  westGround.receiveShadow = true;
  world.add(westGround);
  world.add(assets.makeScuffOverlay(16, 12, { x: -12, y: 0.01, z: 0, seed: 201, opacity: 0.85 }));

  // Themiscyra Flagstone Courtyard (x = 1.5..22, z = -7.0..10.0) — with REAL hole at x=6.2, z=0.0!
  // Build courtyard floor around the 2.4m x 2.2m breach shaft opening [x: 5.0..7.4, z: -1.1..1.1]
  function addSlab(xMin, xMax, zMin, zMax, yTop, thickness, mat, name = 'slab') {
    const w = xMax - xMin, d = zMax - zMin;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, thickness, d), mat);
    m.position.set((xMin + xMax) * 0.5, yTop - thickness * 0.5, (zMin + zMax) * 0.5);
    m.receiveShadow = true; m.castShadow = true; m.name = name;
    world.add(m);
    return m;
  }
  // Courtyard stone deck around breach hole [5.0..7.4, -1.1..1.1]
  addSlab(1.5, 5.0, -7.2, 2.05, 0.02, 1.24, matFlagstone, 'courtyard_west');
  addSlab(7.4, 20.5, -7.2, 2.05, 0.02, 1.24, matFlagstone, 'courtyard_east');
  addSlab(5.0, 7.4, -7.2, -1.1, 0.02, 1.24, matFlagstone, 'courtyard_north');
  addSlab(5.0, 7.4, 1.1, 2.05, 0.02, 1.24, matFlagstone, 'courtyard_south');
  world.add(assets.makeScuffOverlay(12, 8, { x: 10.5, y: 0.03, z: 0.5, seed: 202, opacity: 0.65 }));

  // Removable / cracking wooden-and-stone ceiling plug inside the breach opening (breaks open at t=2.45s!)
  const breachPlug = new THREE.Group();
  breachPlug.position.set(6.2, -0.58, 0.0);
  world.add(breachPlug);
  const plugSlabs = [];
  for (let i = 0; i < 4; i++) {
    const sx = (i % 2 === 0 ? -0.55 : 0.55);
    const sz = (i < 2 ? -0.48 : 0.48);
    const sl = addInkedBox(breachPlug, 1.08, 0.22, 0.96, matStone, [sx, 0.48, sz], [0, 0, 0], 'breach_slab_' + i);
    plugSlabs.push({ mesh: sl, bx: sx, bz: sz, dirX: sx > 0 ? 1 : -1, dirZ: sz > 0 ? 1 : -1 });
  }
  // Stone rim curb around breach shaft on courtyard floor (visible pried-up stones)
  const priedStones = new THREE.Group();
  priedStones.position.set(6.2, 0.02, 0.0);
  world.add(priedStones);
  [[-1.35, 0.10, -0.65, 0.18], [1.38, 0.12, 0.55, -0.22], [-0.45, 0.09, -1.32, 0.12]].forEach(([px, py, pz, ry]) => {
    addInkedBox(priedStones, 0.68, 0.16, 0.52, matStone, [px, py, pz], [0.15, ry, 0.08], 'pried_stone');
  });

  // ── ISOLATED STONE-BORDERED PLANTER BEDS (ZERO GRASS ON ROADS/PAVING/INDOORS!) ──
  const grassMeshes = [];
  const windTrees = [];
  function buildIsolatedPlanter(xMin, xMax, zMin, zMax, treeSpots, grassCount, seedBase) {
    const w = xMax - xMin, d = zMax - zMin;
    const cx = (xMin + xMax) * 0.5, cz = (zMin + zMax) * 0.5;
    // Stone curb walls
    addInkedBox(world, w + 0.3, 0.36, 0.26, matDarkStone, [cx, 0.18, zMax], [0, 0, 0], 'planter_curb_s');
    addInkedBox(world, w + 0.3, 0.36, 0.26, matDarkStone, [cx, 0.18, zMin], [0, 0, 0], 'planter_curb_n');
    addInkedBox(world, 0.26, 0.36, d, matDarkStone, [xMin, 0.18, cz], [0, 0, 0], 'planter_curb_w');
    addInkedBox(world, 0.26, 0.36, d, matDarkStone, [xMax, 0.18, cz], [0, 0, 0], 'planter_curb_e');
    // Soil bed strictly inside curb
    const soil = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.22, d - 0.1), matSoil);
    soil.position.set(cx, 0.11, cz);
    soil.receiveShadow = true;
    world.add(soil);
    // Instanced grass strictly inset 0.45m inside soil bed
    const gMesh = assets.buildInstancedGrass(world, {
      count: grassCount, width: w - 0.9, depth: d - 0.9,
      pos: [cx, 0.22, cz], seed: seedBase, bladeHeight: 0.48
    });
    grassMeshes.push(gMesh);
    // Leafy trees strictly inside planter
    treeSpots.forEach(([tx, tz, sc], idx) => {
      const tr = assets.buildLeafyTree(world, { pos: [tx, 0.22, tz], scale: sc, seed: seedBase + idx * 31 });
      windTrees.push(tr);
    });
  }
  // West Camp North Planter: x=-21..-7.5, z=-12.5..-7.5
  buildIsolatedPlanter(-21.0, -7.5, -12.5, -7.5, [[-18.5, -10.2, 0.95], [-13.5, -9.8, 1.08], [-9.2, -10.4, 0.88]], 520, 711);
  // Courtyard North Garden Planter: x=4.0..16.5, z=-12.5..-7.8
  buildIsolatedPlanter(4.0, 16.5, -12.5, -7.8, [[6.0, -10.2, 0.92], [10.8, -10.0, 1.05], [14.8, -10.3, 0.90]], 460, 722);

  // ── CITY FORTIFICATION WALL OF THEMISCYRA (x = -4.0 to +1.5, y = 0..7.8) ──
  const wallGroup = new THREE.Group();
  world.add(wallGroup);
  // Main stone wall with real archway opening via buildHoleWall (x=-4.0 face and x=+1.5 face)
  const mainWallWest = assets.buildHoleWall(18.2, 7.6, [[-4.9, 0.0, 3.4, 4.0]], {
    thickness: 5.5, material: matStone, pos: [-1.25, 0.0, -4.9], rotY: Math.PI / 2
  });
  mainWallWest.name = 'themiscyra_city_wall';
  wallGroup.add(mainWallWest);

  // Stone buttresses on west face (kept strictly clear of banner z=-2.2..+2.2 and cutaway z<=4.2)
  [-9.5, -5.2, 3.5].forEach((bz) => {
    addInkedBox(wallGroup, 0.9, 7.4, 1.1, matDarkStone, [-4.3, 3.7, bz], [0, 0, 0], 'wall_buttress');
  });
  // Crenellations (merlons along parapet y=7.6..8.5, stopping cleanly before cutaway z=4.2)
  for (let mz = -13.0; mz <= 3.6; mz += 1.65) {
    addInkedBox(wallGroup, 0.65, 0.95, 0.95, matStone, [-3.7, 8.05, mz], [0, 0, 0], 'merlon_w');
    addInkedBox(wallGroup, 0.65, 0.95, 0.95, matStone, [1.2, 8.05, mz], [0, 0, 0], 'merlon_e');
  }
  // Heavy iron-studded oak city gates inside archway
  addInkedBox(wallGroup, 0.25, 3.85, 1.62, matDarkWood, [-3.6, 1.92, -0.82], [0, 0.06, 0], 'gate_left');
  addInkedBox(wallGroup, 0.25, 3.85, 1.62, matDarkWood, [-3.6, 1.92, 0.82], [0, -0.06, 0], 'gate_right');
  // Decorative stone arch lintel + carved keystone + cornice string-course molding + gate ironwork
  addInkedBox(wallGroup, 0.65, 0.48, 4.2, matDarkStone, [-4.05, 4.18, 0.0], [0, 0, 0], 'gate_lintel');
  addInkedBox(wallGroup, 0.72, 0.65, 0.55, matStone, [-4.08, 4.35, 0.0], [0, 0, 0], 'gate_keystone');
  addInkedBox(wallGroup, 0.52, 0.28, 18.0, matDarkStone, [-4.05, 7.45, -4.9], [0, 0, 0], 'wall_cornice_molding');
  addInkedBox(wallGroup, 0.58, 0.45, 18.0, matDarkStone, [-4.05, 0.22, -4.9], [0, 0, 0], 'wall_plinth_base');
  // Iron cross-straps & bronze rings on oak city gates
  for (const gy of [1.1, 2.7]) {
    addInkedBox(wallGroup, 0.32, 0.14, 3.2, matIron, [-3.62, gy, 0.0], [0, 0, 0], 'gate_strap');
  }
  for (const gz of [-0.55, 0.55]) {
    const ring = kit.inked(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 14), matBronze), 22);
    ring.rotation.y = Math.PI / 2; ring.position.set(-3.76, 1.95, gz); wallGroup.add(ring);
  }
  // Flanking wall watchtower braziers with warm glow
  for (const bz of [-2.85, 2.85]) {
    const sconce = addInkedBox(wallGroup, 0.55, 0.26, 0.42, matIron, [-4.22, 4.6, bz]);
    kit.glowLamp(wallGroup, [-4.38, 4.88, bz], { color: 0xff9a3c, bulbRadius: 0.10, haloSize: 1.1, intensity: 1.6, distance: 7 });
  }

  // CLEAN UNOCCLUDED WALL BANNER: "THEMISCYRA • 71 BCE" (x=-4.14, y=6.0, z=0)
  function makeSignMesh(title, subtitle, bg, accent, w, h) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192;
    const cx = cv.getContext('2d');
    cx.fillStyle = bg; cx.fillRect(0, 0, 512, 192);
    cx.strokeStyle = accent; cx.lineWidth = 12; cx.strokeRect(10, 10, 492, 172);
    cx.fillStyle = '#fff6df'; cx.font = '900 58px Georgia, serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillText(title, 256, 78);
    if (subtitle) {
      cx.fillStyle = accent; cx.font = 'bold 34px sans-serif';
      cx.fillText(subtitle, 256, 140);
    }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), [
      matDarkStone, matDarkStone, matDarkStone, matDarkStone,
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 }),
      matDarkStone
    ]);
    kit.inked(m, 25, 0x181527);
    return m;
  }
  const cityBanner = makeSignMesh('THEMISCYRA', '71 BCE', '#1e3a52', '#e8b84b', 3.9, 1.45);
  cityBanner.rotation.y = -Math.PI / 2;
  cityBanner.position.set(-4.16, 6.0, 0.0);
  wallGroup.add(cityBanner);

  // Pontic fluttering banners on wall
  const wavingBanners = [];
  [-3.8, 3.8].forEach((bz) => {
    const bg = new THREE.Group();
    bg.position.set(-4.18, 6.8, bz);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.15, 8), matBronze);
    rod.rotation.x = Math.PI / 2;
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.35, 2, 6), matPonticBlue);
    cloth.rotation.y = -Math.PI / 2;
    cloth.position.set(-0.04, -1.2, 0);
    cloth.material.side = THREE.DoubleSide;
    bg.add(rod, cloth);
    wallGroup.add(bg);
    wavingBanners.push(cloth);
  });

  // Roman Victory SPQR Standard atop Themiscyra wall (rises smoothly at t=40.8..42.0!)
  const romanVictoryFlag = new THREE.Group();
  romanVictoryFlag.position.set(-1.5, 4.5, 0.0);
  const vPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 4.2, 10), matBronze);
  vPole.position.y = 2.1;
  const vCv = document.createElement('canvas'); vCv.width = 256; vCv.height = 160;
  const vCx = vCv.getContext('2d');
  vCx.fillStyle = '#9e1b22'; vCx.fillRect(0, 0, 256, 160);
  vCx.strokeStyle = '#f2c14e'; vCx.lineWidth = 10; vCx.strokeRect(8, 8, 240, 144);
  vCx.fillStyle = '#f2c14e'; vCx.font = '900 58px Georgia, serif'; vCx.textAlign = 'center'; vCx.textBaseline = 'middle';
  vCx.fillText('SPQR', 128, 84);
  const vTex = new THREE.CanvasTexture(vCv); vTex.colorSpace = THREE.SRGBColorSpace;
  const vCloth = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.3),
    new THREE.MeshStandardMaterial({ map: vTex, roughness: 0.72, side: THREE.DoubleSide }));
  vCloth.position.set(-1.05, 3.45, 0);
  romanVictoryFlag.add(vPole, vCloth);
  wallGroup.add(romanVictoryFlag);
  wavingBanners.push(vCloth);

  // ── ZONE 1: ROMAN SIEGE CAMP (x = -22..-4, >= 13 distinct props) ──
  const campGroup = new THREE.Group();
  world.add(campGroup);

  // 1. Multi-Part Roman Siege Tower (rolling forward smoothly during Lucullus beat!)
  const siegeTower = new THREE.Group();
  siegeTower.position.set(-15.8, 0.0, -2.6);
  campGroup.add(siegeTower);
  const towerWheels = [];
  [[-1.3, 1.4], [1.3, 1.4], [-1.3, -1.4], [1.3, -1.4]].forEach(([wx, wz]) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.65, wz);
    const rim = kit.inked(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.09, 8, 16), matDarkWood), 22);
    const hub = kit.inked(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 10), matIron), 22);
    hub.rotation.x = Math.PI / 2;
    wg.add(rim, hub);
    for (let s = 0; s < 6; s++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 0.06), matTimber);
      sp.rotation.z = (s * Math.PI) / 6;
      wg.add(sp);
    }
    siegeTower.add(wg);
    towerWheels.push(wg);
  });
  // Tower timber tiers (3 levels)
  addInkedBox(siegeTower, 3.1, 0.35, 2.9, matDarkWood, [0, 0.75, 0], [0, 0, 0], 'tower_base');
  addInkedBox(siegeTower, 2.75, 2.4, 2.6, matTimber, [0, 2.1, 0], [0, 0, 0], 'tower_tier1');
  addInkedBox(siegeTower, 2.45, 2.2, 2.35, matTimber, [0, 4.4, 0], [0, 0, 0], 'tower_tier2');
  addInkedBox(siegeTower, 2.2, 1.9, 2.1, matDarkWood, [0, 6.4, 0], [0, 0, 0], 'tower_tier3');
  // Sloped armored roof + hinged drawbridge + hanging Roman shields
  addInkedBox(siegeTower, 2.55, 0.24, 2.45, matRoof, [0, 7.55, 0], [0, 0, -0.18], 'tower_roof');
  addInkedBox(siegeTower, 0.18, 2.3, 1.65, matDarkWood, [1.22, 6.4, 0], [0, 0, -0.14], 'tower_bridge');
  for (let sy of [2.1, 4.4, 6.3]) {
    addInkedBox(siegeTower, 0.12, 0.95, 0.62, matCrimson, [1.38, sy, 0.72], [0, 0, 0], 'tower_shield');
    addInkedBox(siegeTower, 0.12, 0.95, 0.62, matCrimson, [1.38, sy, -0.72], [0, 0, 0], 'tower_shield');
  }

  // 2. Terraced Earthen Siege Mound (climbing toward wall)
  const mound1 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 4.5, 2.4, 10), matDirt);
  mound1.position.set(-7.6, 1.1, -4.4); mound1.scale.set(1.4, 1.0, 0.95);
  mound1.castShadow = mound1.receiveShadow = true; campGroup.add(mound1);
  const mound2 = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.8, 2.0, 10), matClay);
  mound2.position.set(-6.0, 2.4, -4.6); mound2.scale.set(1.3, 1.0, 0.9);
  mound2.castShadow = mound2.receiveShadow = true; campGroup.add(mound2);

  // 3. Roman Crimson Command Tent
  const tent = new THREE.Group();
  tent.position.set(-18.2, 0.0, 2.4);
  campGroup.add(tent);
  const tentBody = kit.inked(new THREE.Mesh(new THREE.ConeGeometry(2.4, 2.6, 4), matCrimson), 24);
  tentBody.rotation.y = Math.PI / 4; tentBody.position.y = 2.0;
  const tentBase = addInkedBox(tent, 3.1, 1.0, 3.1, matCrimson, [0, 0.5, 0]);
  const tentFinial = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), matBronze);
  tentFinial.position.y = 3.35;
  tent.add(tentBody, tentFinial);

  // 4. Golden Aquila Eagle Standard
  const aquila = new THREE.Group();
  aquila.position.set(-10.8, 0.0, -0.9);
  campGroup.add(aquila);
  const aPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 3.1, 8), matBronze);
  aPole.position.y = 1.55;
  const aBar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.08), matBronze);
  aBar.position.y = 2.8;
  const aEagle = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), matBronze);
  aEagle.position.y = 3.15; aEagle.scale.set(1.4, 0.9, 0.7);
  aquila.add(aPole, aBar, aEagle);

  // 5-10. Supply cart, crates, barrels, shield rack, fire brazier, palisade stakes, foreground parallax post
  const supplyCart = assets.buildCart(campGroup, { wood: 0x7c4a2d, rim: 0x522e1a, spoke: 0xd49a38 });
  supplyCart.position.set(-15.2, 0.0, 2.8); supplyCart.rotation.y = 0.35; supplyCart.scale.setScalar(0.85);
  addInkedBox(campGroup, 0.85, 0.72, 0.85, matTimber, [-11.4, 0.36, -2.5]);
  addInkedBox(campGroup, 0.68, 0.62, 0.68, matDarkWood, [-11.3, 1.02, -2.45], [0, 0.24, 0]);
  [-10.1, -9.45].forEach((bx) => {
    const bar = assets.buildRoundedCylinder(0.32, 0.30, 0.86, 0x6b4226, { material: matDarkWood, inked: true });
    bar.position.set(bx, 0.43, -2.2); campGroup.add(bar);
  });
  // Glowing Camp Fire Brazier
  const brazier = new THREE.Group(); brazier.position.set(-10.2, 0.0, 1.8); campGroup.add(brazier);
  const bBowl = kit.inked(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.24, 0.38, 10), matIron), 22);
  bBowl.position.y = 0.85;
  const bStand = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.28, 0.72, 8), matIron);
  bStand.position.y = 0.36;
  brazier.add(bBowl, bStand);
  const campFireLamp = kit.glowLamp(brazier, [0, 1.18, 0], { color: 0xff9436, bulbRadius: 0.14, haloSize: 1.5, intensity: 2.6, distance: 9 });
  // Palisade stakes along south flank
  for (let sx = -18; sx <= -7; sx += 1.4) {
    const st = new THREE.Mesh(new THREE.ConeGeometry(0.10, 1.45, 6), matDarkWood);
    st.position.set(sx, 0.68, 5.2); st.rotation.z = -0.22; st.castShadow = true; campGroup.add(st);
  }
  // Foreground parallax timber post (west camp)
  addInkedBox(campGroup, 0.28, 3.6, 0.28, matDarkWood, [-11.0, 1.8, 4.4], [0, 0, 0], 'parallax_post_camp');

  // ── ZONE 2: UNDERGROUND ROMAN SIEGE TUNNEL (x = -10.5..11.5, y = -4.2..-1.2) ──
  const tunnelGroup = new THREE.Group();
  world.add(tunnelGroup);

  // Underground floor & cross-section cutaway earth face (like Manhole Rescue!)
  addSlab(-11.0, 12.0, -2.5, 2.2, -4.2, 1.4, matClay, 'tunnel_floor');
  // Multi-layered stratified earth cross-section below tunnel floor (Manhole Rescue style!)
  addInkedBox(tunnelGroup, 23.0, 0.28, 0.38, matTimber, [0.5, -4.32, 2.02], [0, 0, 0], 'tunnel_floor_edge_plank');
  addInkedBox(tunnelGroup, 23.0, 0.45, 0.35, matDirt, [0.5, -4.68, 2.05], [0, 0, 0], 'cutaway_stratum_upper');
  addInkedBox(tunnelGroup, 23.0, 0.68, 0.35, matClay, [0.5, -5.22, 2.05], [0, 0, 0], 'cutaway_stratum_lower');
  // Embedded cross-section stones/pebbles along cutaway lip
  for (let px = -7.0; px <= 9.0; px += 1.85) {
    const peb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14 + (Math.abs(px) % 0.08), 0), matDarkStone);
    peb.position.set(px, -4.75 - (Math.abs(px * 3) % 0.45), 2.20);
    peb.scale.set(1.4, 0.85, 0.6); tunnelGroup.add(peb);
  }
  // Tunnel back wall (earthen clay + massive limestone city wall foundation blocks at x=4.5..9.5)
  addInkedBox(tunnelGroup, 15.5, 3.2, 0.45, matClay, [-3.0, -2.6, -2.3], [0, 0, 0], 'tunnel_back_clay');
  addInkedBox(tunnelGroup, 7.6, 3.2, 0.55, matStone, [8.2, -2.6, -2.25], [0, 0, 0], 'tunnel_foundation_wall');
  // East dead-end digging face at x = 9.2
  addInkedBox(tunnelGroup, 0.8, 3.2, 4.8, matDarkStone, [9.6, -2.6, 0.0], [0, 0, 0], 'tunnel_east_face');
  // Tunnel ceiling left of breach shaft (x=-10.5..5.0) & right of breach shaft (x=7.4..10.5)
  addInkedBox(tunnelGroup, 15.5, 0.45, 4.6, matClay, [-2.75, -1.0, 0.0], [0, 0, 0], 'tunnel_ceil_west');
  addInkedBox(tunnelGroup, 3.2, 0.45, 4.6, matClay, [9.0, -1.0, 0.0], [0, 0, 0], 'tunnel_ceil_east');

  // 7 Timber Shoring Bents (bracketing breach shaft x=6.2 cleanly at 4.7 and 7.7!)
  const bentXs = [-8.2, -5.6, -3.0, -0.4, 2.2, 4.6, 7.7];
  bentXs.forEach((bx, idx) => {
    addInkedBox(tunnelGroup, 0.26, 3.05, 0.26, matDarkWood, [bx, -2.68, -1.85], [0, 0, 0], 'bent_back_' + idx);
    if (idx === 0 || idx === bentXs.length - 1) {
      addInkedBox(tunnelGroup, 0.22, 3.05, 0.22, matDarkWood, [bx, -2.68, 1.85], [0, 0, 0], 'bent_front_' + idx);
    }
    addInkedBox(tunnelGroup, 0.26, 0.24, 3.85, matTimber, [bx, -1.24, 0.0], [0, 0, 0], 'bent_top_' + idx);
    addInkedBox(tunnelGroup, 0.15, 0.76, 0.15, matTimber, [bx, -1.55, -1.52], [0.72, 0, 0]);
  });

  // 6 Flickering Wall Torches with Iron Sconces + Glow Lamps + Sculpted Flames
  const torches = [];
  [-6.9, -4.3, -1.7, 0.9, 3.4, 8.2].forEach((tx, idx) => {
    const tg = new THREE.Group();
    tg.position.set(tx, -2.35, -1.82);
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 0.35), matIron);
    bracket.position.z = 0.12;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.03, 0.52, 8), matDarkWood);
    handle.position.set(0, 0.12, 0.26); handle.rotation.x = 0.22;
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 7),
      new THREE.MeshBasicMaterial({ color: 0xffb838 }));
    flame.position.set(0, 0.45, 0.31);
    const gl = kit.glowLamp(tg, [0, 0.48, 0.32], {
      color: 0xff8c2b, bulbRadius: 0.07, haloSize: 1.15, intensity: idx >= 3 ? 2.4 : 1.8, distance: 7.5
    });
    tg.add(bracket, handle, flame);
    tunnelGroup.add(tg);
    torches.push({ flame, light: gl.light, halo: gl.halo, phase: idx * 1.7 });
  });

  // Fresnel Volumetric Sunbeam pouring down Breach Shaft into dark tunnel!
  const breachShaftBeam = kit.lightShaft(tunnelGroup, [6.2, 0.4, 0.0], [6.2, -4.2, 0.0], {
    color: 0xffe9b5, topRadius: 0.85, bottomRadius: 1.75, opacity: 0.26, softness: 1.8
  });

  // Tunnel Clutter Props (>= 14 distinct props, all >= 0.45m clear of walk lane z=0.0!)
  // Dirt mounds, wooden buckets, spoked wheelbarrow, amphorae, stacked beams, leaning shields, crates, coiled rope
  [[-1.6, -1.2], [1.4, -1.3], [7.9, -1.1]].forEach(([mx, mz]) => {
    const mp = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.48, 9), matClay);
    mp.position.set(mx, -3.96, mz); mp.receiveShadow = true; tunnelGroup.add(mp);
  });
  [[-0.8, -1.25], [3.6, -1.35], [7.2, -1.3]].forEach(([bx, bz]) => {
    const bkt = assets.buildRoundedCylinder(0.22, 0.17, 0.38, 0x7c4e2a, { material: matTimber, inked: true });
    bkt.position.set(bx, -4.01, bz); tunnelGroup.add(bkt);
  });
  // Spoked wooden mine cart / wheelbarrow at x=-2.2, z=-1.1
  const mineCart = assets.buildCart(tunnelGroup, { wood: 0x784a2a, rim: 0x452613, spoke: 0xc99238 });
  mineCart.position.set(-2.2, -4.2, -1.15); mineCart.scale.setScalar(0.55); mineCart.rotation.y = 0.15;
  // Leaning Roman Scutum shields & supply crate + lantern
  [0.2, 0.85].forEach((sx) => {
    addInkedBox(tunnelGroup, 0.56, 1.05, 0.10, matCrimson, [sx, -3.68, -1.85], [-0.18, 0.08, 0], 'tunnel_shield');
  });
  addInkedBox(tunnelGroup, 0.68, 0.55, 0.58, matTimber, [-4.4, -3.92, -1.28], [0, 0.15, 0], 'tunnel_crate');
  addInkedBox(tunnelGroup, 1.65, 0.16, 0.18, matDarkWood, [-6.8, -4.12, -1.35], [0, 0.08, 0], 'spare_beam_1');
  addInkedBox(tunnelGroup, 1.65, 0.16, 0.18, matTimber, [-6.75, -3.96, -1.32], [0, -0.05, 0], 'spare_beam_2');
  // Clay amphorae
  [[-3.6, -1.45], [-3.2, -1.32], [2.7, -1.42]].forEach(([ax, az]) => {
    const amp = assets.buildRoundedCylinder(0.11, 0.18, 0.58, 0xb8623d, { inked: true });
    amp.position.set(ax, -3.91, az); tunnelGroup.add(amp);
  });
  // Coiled hemp rope
  const ropeCoil = kit.inked(new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 8, 16), matStraw), 22);
  ropeCoil.rotation.x = Math.PI / 2; ropeCoil.position.set(4.1, -4.14, -1.35); tunnelGroup.add(ropeCoil);

  // In-World Callout Arrow: "WIDE TUNNEL" (shown via smooth spring scale during Beat 6!)
  const wideTunnelCallout = assets.buildCalloutArrow(tunnelGroup, 'WIDE TUNNEL', {
    pos: [3.2, -1.72, -1.25], color: '#ffe14d', scale: 1.35
  });
  wideTunnelCallout.scale.setScalar(0.001);

  // ── ZONE 3: THEMISCYRA COURTYARD (x = 1.5..19.0, y = 0.02, >= 13 distinct props) ──
  const courtGroup = new THREE.Group();
  world.add(courtGroup);

  // Hellenic Doric Colonnade along north side of courtyard (z = -6.2)
  for (let cx = 3.6; cx <= 16.6; cx += 2.6) {
    const col = assets.buildRoundedCylinder(0.26, 0.30, 4.1, 0xddd0b8, { material: matStone, inked: true, segments: 12 });
    col.position.set(cx, 2.07, -6.0);
    const cap = addInkedBox(courtGroup, 0.78, 0.24, 0.78, matStone, [cx, 4.22, -6.0]);
    const plinth = addInkedBox(courtGroup, 0.76, 0.22, 0.76, matDarkStone, [cx, 0.13, -6.0]);
    courtGroup.add(col);
  }
  // Colonnade entablature + terracotta tiled roof + rafters
  addInkedBox(courtGroup, 15.2, 0.65, 1.4, matStone, [10.1, 4.65, -6.0]);
  addInkedBox(courtGroup, 15.8, 0.32, 2.6, matRoof, [10.1, 5.25, -6.0], [0.22, 0, 0], 'portico_roof');
  for (let rx = 3.2; rx <= 17.0; rx += 1.15) {
    addInkedBox(courtGroup, 0.14, 0.16, 2.75, matDarkWood, [rx, 4.98, -5.95], [0.22, 0, 0], 'portico_rafter');
  }
  // Back portico wall with warm sunlit plaster & Pontic banners
  addInkedBox(courtGroup, 15.2, 4.6, 0.35, matStone, [10.1, 2.32, -7.1]);
  [5.0, 10.1, 15.2].forEach((bx) => {
    const pb = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.2), matPonticBlue);
    pb.position.set(bx, 3.0, -6.85);
    courtGroup.add(pb);
  });

  // Wooden Iron-Barred BEAR CAGE at x = 3.2, z = -1.6 (with swinging hinged door!)
  const bearCage = new THREE.Group();
  bearCage.position.set(3.2, 0.02, -1.6);
  courtGroup.add(bearCage);
  addInkedBox(bearCage, 2.1, 0.16, 1.85, matDarkWood, [0, 0.08, 0]);
  addInkedBox(bearCage, 2.1, 0.16, 1.85, matDarkWood, [0, 1.88, 0]);
  [[-0.95, -0.82], [0.95, -0.82], [-0.95, 0.82], [0.95, 0.82]].forEach(([px, pz]) => {
    addInkedBox(bearCage, 0.14, 1.8, 0.14, matTimber, [px, 0.98, pz]);
  });
  // Iron bars on back & sides
  for (let b = -0.65; b <= 0.65; b += 0.32) {
    const barB = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.72, 6), matIron);
    barB.position.set(b, 0.98, -0.82); bearCage.add(barB);
    const barF = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.72, 6), matIron);
    barF.position.set(b, 0.98, 0.82); bearCage.add(barF);
  }
  // Hinged east cage door (pivots open at t=26.9..27.6!)
  const cageDoorPivot = new THREE.Group();
  cageDoorPivot.position.set(0.95, 0.98, -0.82);
  bearCage.add(cageDoorPivot);
  addInkedBox(cageDoorPivot, 0.08, 1.65, 1.56, matTimber, [0, 0, 0.78]);
  for (let z = 0.25; z <= 1.35; z += 0.35) {
    const dbar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.55, 6), matIron);
    dbar.position.set(0.04, 0, z); cageDoorPivot.add(dbar);
  }

  // Wooden Beehive Stand + 5 Woven Straw Beehive Skeps (x = 9.0, z = -1.3)
  const hiveStand = new THREE.Group();
  hiveStand.position.set(9.0, 0.02, -1.3);
  courtGroup.add(hiveStand);
  addInkedBox(hiveStand, 2.3, 0.12, 0.85, matTimber, [0, 0.68, 0]);
  [[-0.95, -0.32], [0.95, -0.32], [-0.95, 0.32], [0.95, 0.32]].forEach(([lx, lz]) => {
    addInkedBox(hiveStand, 0.12, 0.68, 0.12, matDarkWood, [lx, 0.34, lz]);
  });
  function buildBeehiveSkep(parent, pos) {
    const g = new THREE.Group();
    g.position.set(...pos);
    for (let r = 0; r < 5; r++) {
      const rad = 0.26 - r * 0.036;
      const ring = kit.inked(new THREE.Mesh(new THREE.TorusGeometry(rad, 0.052, 8, 16), matStraw), 22);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.06 + r * 0.085;
      g.add(ring);
    }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), matStraw);
    dome.position.y = 0.45;
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.065, 10), new THREE.MeshBasicMaterial({ color: 0x1a1412 }));
    hole.position.set(0, 0.16, 0.255);
    g.add(dome, hole);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    if (parent) parent.add(g);
    return g;
  }
  [[-0.72, 0.74, 0], [0.0, 0.74, 0], [0.72, 0.74, 0], [-0.36, 0.0, 0.55]].forEach((p) => buildBeehiveSkep(hiveStand, p));
  // Hero Interactive Beehive Skep (carried and tipped down breach shaft by Lyra!)
  const heroHive = buildBeehiveSkep(world, [8.6, 0.76, -1.0]);

  // Bronze Listening Shield on courtyard paving (x = 7.45, z = 0.25)
  const bronzeShield = kit.inked(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.08, 18), matBronze), 22);
  bronzeShield.position.set(7.45, 0.06, 0.25);
  courtGroup.add(bronzeShield);

  // Courtyard Amphorae, Stone Wellhead, Crates & Foreground Parallax Stone Pillar
  [[11.4, -2.5], [11.9, -2.1], [10.9, -2.8]].forEach(([ax, az]) => {
    const a = assets.buildRoundedCylinder(0.13, 0.21, 0.66, 0xb8623d, { inked: true });
    a.position.set(ax, 0.35, az); courtGroup.add(a);
  });
  const well = assets.buildRoundedCylinder(0.62, 0.66, 0.82, 0xcbbba0, { material: matStone, inked: true });
  well.position.set(12.2, 0.43, 1.4); courtGroup.add(well);
  addInkedBox(courtGroup, 0.85, 0.68, 0.75, matTimber, [4.6, 0.36, -3.5]);
  // Foreground parallax stone pillar (courtyard)
  const courtParallaxPillar = assets.buildRoundedCylinder(0.24, 0.26, 3.8, 0xddd0b8, { material: matStone, inked: true });
  courtParallaxPillar.position.set(10.8, 1.92, 1.75); courtGroup.add(courtParallaxPillar);

  // ═══════════════════════════════════════════════════════════════════════════
  // 2. HERO SCULPTED 3D CREATURES (Cave Bear + 28 Angry 3D Bees + Hero Macro Bee)
  // ═══════════════════════════════════════════════════════════════════════════
  function buildBear() {
    const g = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({
      map: assets.makePaintedTex({ color: 0x764c2d, rows: 8, cols: 4, seed: 301 }),
      roughness: 0.90
    });
    const snoutMat = new THREE.MeshStandardMaterial({ color: 0xb08256, roughness: 0.82 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a1518, roughness: 0.6 });
    const fangMat = new THREE.MeshBasicMaterial({ color: 0xfff8ec });

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.78, 8, 16), furMat);
    body.rotation.z = Math.PI / 2; body.position.set(0, 0.74, 0);
    const head = new THREE.Group(); head.position.set(-0.68, 0.96, 0);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), furMat);
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.20, 0.28, 10), snoutMat);
    snout.rotation.z = Math.PI / 2; snout.position.set(-0.32, -0.05, 0);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), darkMat);
    nose.position.set(-0.46, -0.01, 0);
    // Open roaring jaw + fangs
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.22), new THREE.MeshBasicMaterial({ color: 0x8a1c28 }));
    jaw.position.set(-0.28, -0.17, 0);
    for (const fz of [-0.07, 0.07]) {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 6), fangMat);
      fang.rotation.x = Math.PI; fang.position.set(-0.34, -0.13, fz);
      head.add(fang);
    }
    // Round ears + angry eyes
    for (const ez of [-0.22, 0.22]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), furMat);
      ear.position.set(-0.02, 0.28, ez); head.add(ear);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd24c }));
      eye.position.set(-0.26, 0.10, ez * 0.65); head.add(eye);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.14), darkMat);
      brow.position.set(-0.28, 0.16, ez * 0.65); brow.rotation.x = ez > 0 ? 0.35 : -0.35; head.add(brow);
    }
    head.add(skull, snout, nose, jaw);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), snoutMat);
    chest.position.set(-0.34, 0.68, 0); chest.scale.set(0.85, 0.95, 0.85);
    g.add(body, chest, head);

    const legs = [];
    [[-0.38, 0.28], [-0.38, -0.28], [0.42, 0.28], [0.42, -0.28]].forEach(([lx, lz]) => {
      const lg = new THREE.Group(); lg.position.set(lx, 0.56, lz);
      const limbM = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.34, 6, 10), furMat);
      limbM.position.y = -0.22;
      lg.add(limbM);
      g.add(lg);
      legs.push(lg);
    });
    assets.addInvertedHullInk(g, 0.036, 0x14121b);
    g.traverse((o) => { if (o.isMesh && !o.userData.__isInkHull) { o.castShadow = true; o.receiveShadow = true; } });
    return { group: g, head, jaw, legs };
  }
  const bear = buildBear();
  scene.add(bear.group);

  // Sculpted 3D Bee Builder (Striped body + angry brows + flapping translucent wings)
  const beeYellow = new THREE.MeshStandardMaterial({ color: 0xffcf24, roughness: 0.45 });
  const beeBlack = new THREE.MeshStandardMaterial({ color: 0x16141c, roughness: 0.55 });
  const beeWingMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
  function buildBee(scale = 1.0) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), beeYellow);
    body.scale.set(1.45, 0.95, 0.95);
    const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.102, 0.045, 10), beeBlack);
    s1.rotation.z = Math.PI / 2; s1.position.x = -0.02;
    const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.045, 10), beeBlack);
    s2.rotation.z = Math.PI / 2; s2.position.x = 0.06;
    const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.09, 6), beeBlack);
    stinger.rotation.z = -Math.PI / 2; stinger.position.x = 0.18;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), beeBlack);
    eyeL.position.set(-0.12, 0.03, 0.048);
    const eyeR = eyeL.clone(); eyeR.position.z = -0.048;
    const wingGeo = new THREE.PlaneGeometry(0.12, 0.18);
    wingGeo.translate(0, 0.09, 0);
    const wingL = new THREE.Mesh(wingGeo, beeWingMat); wingL.position.set(0.0, 0.08, 0.05);
    const wingR = new THREE.Mesh(wingGeo, beeWingMat); wingR.position.set(0.0, 0.08, -0.05);
    g.add(body, s1, s2, stinger, eyeL, eyeR, wingL, wingR);
    g.scale.setScalar(scale);
    return { group: g, wingL, wingR };
  }
  const beeSwarm = [];
  for (let i = 0; i < 28; i++) {
    const b = buildBee(0.95 + rnd() * 0.45);
    b.phase = rnd() * Math.PI * 2;
    b.r = 0.45 + rnd() * 1.45;
    b.spd = 3.2 + rnd() * 3.8;
    b.yOff = (rnd() - 0.5) * 1.3;
    scene.add(b.group);
    beeSwarm.push(b);
  }
  const heroMacroBee = buildBee(0.95);
  scene.add(heroMacroBee.group);

  // ── 3D HANDHELD PROPS (Pickaxe, Shovel, Gladius Sword, Crowbar, Command Baton) ──
  function buildPickaxe() {
    const g = new THREE.Group();
    const h = kit.inked(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.05, 8), matDarkWood), 22);
    h.position.y = 0.52;
    const head = kit.inked(new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.10, 0.10), matIron), 22);
    head.position.y = 0.98;
    g.add(h, head);
    return g;
  }
  const marcusPickaxe = buildPickaxe(); scene.add(marcusPickaxe);
  const titusPickaxe = buildPickaxe(); scene.add(titusPickaxe);

  function buildGladius() {
    const g = new THREE.Group();
    const blade = kit.inked(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.82, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xd9e0e8, roughness: 0.24, metalness: 0.82 })), 22);
    blade.position.y = 0.52;
    const guard = kit.inked(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.08), matBronze), 22);
    guard.position.y = 0.12;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.20, 8), matDarkWood);
    g.add(blade, guard, grip);
    return g;
  }
  const marcusSword = buildGladius(); scene.add(marcusSword);

  // Dust & Debris Particles (Deterministic)
  const dustPuffs = [];
  for (let i = 0; i < 12; i++) {
    const sp = kit.softSmoke(scene, { color: 0xd8c4a0, size: 0.9, opacity: 0.0 });
    dustPuffs.push({ sp, phase: i * 0.7 });
  }
  // Floating Torch Sparks / Dust Motes in Tunnel
  const livingBG = cinema.createLivingBG(scene);
  livingBG.addAmbientParticles(55, { center: [2.0, -2.5, 0.0], bounds: [18, 3.0, 4.0], color: 0xffd280, size: 0.08, opacity: 0.65, driftY: 0.25, driftX: 0.18 });
  livingBG.addAmbientParticles(35, { center: [5.0, 2.5, -1.0], bounds: [26, 6.0, 12.0], color: 0xfff8dc, size: 0.09, opacity: 0.45, driftY: 0.15, driftX: 0.30 });

  // ═══════════════════════════════════════════════════════════════════════════
  // 3. 5 EXPRESSIVE 2D ROUNDED-PILL CHARACTERS (4-Layer Roman & Pontic Costumes)
  // ═══════════════════════════════════════════════════════════════════════════
  function drawRomanLorica(d, isGeneral = false) {
    const { path, oval, pose } = d;
    const hy = (pose && pose.hip) ? pose.hip[1] : 0.50;
    const plateCol = isGeneral ? '#e0b048' : '#8b93a0';
    const baseY = hy + 0.02;
    for (let k = 0; k < 4; k++) {
      const py = baseY + k * 0.095;
      path([[-0.21, py], [0.21, py], [0.19, py + 0.07], [-0.19, py + 0.07]], 0.014, plateCol, true);
    }
    oval(-0.22, baseY + 0.39, 0.082, 0.062, plateCol, 0.016);
    oval(0.22, baseY + 0.39, 0.082, 0.062, plateCol, 0.016);
    if (isGeneral) oval(0, baseY + 0.36, 0.055, 0.055, '#f4c542', 0.014);
  }
  function drawRomanHelmet(d, plumeColor = '#d62828', tallCrest = false) {
    const { ctx, path, oval, ink } = d;
    const helmCol = tallCrest ? '#d9a441' : '#9aa3b2';
    // Red horsehair crest plume
    const crestH = tallCrest ? 0.56 : 0.48;
    path([[-0.18, 0.26], [-0.24, crestH], [0.24, crestH], [0.18, 0.26]], 0.022, plumeColor, true);
    // Bronze/Iron dome & brow guard
    path([[-0.34, 0.16], [-0.30, 0.34], [0.0, 0.39], [0.30, 0.34], [0.34, 0.16], [0.0, 0.20]], 0.024, helmCol, true);
    // Cheek guards
    path([[-0.32, 0.16], [-0.28, -0.02], [-0.20, 0.02], [-0.22, 0.16]], 0.016, helmCol, true);
    path([[0.32, 0.16], [0.28, -0.02], [0.20, 0.02], [0.22, 0.16]], 0.016, helmCol, true);
  }
  function drawBeeStingBumps(d) {
    const { oval, pose } = d;
    if (!pose.stung) return;
    oval(-0.18, 0.08, 0.048, 0.042, '#f26a6a', 0.012);
    oval(0.19, -0.04, 0.044, 0.038, '#f26a6a', 0.012);
    oval(0.04, 0.15, 0.040, 0.036, '#f26a6a', 0.012);
  }

  const marcus = kit.actor(scene, {
    bodyType: 'short', scale: CHAR_RATIOS.adult * 0.96,
    shirt: '#b82e2a', accent: '#d9a441', belt: '#4a2b16', fabricPattern: 'quilted',
    hair: 'spiky', hairColor: '#3d281c', headShape: 'bean',
    outfit: (d) => drawRomanLorica(d, false),
    head: (d) => { drawRomanHelmet(d, '#d62828', false); drawBeeStingBumps(d); }
  });
  marcus.mesh.userData.__isActor = true; marcus.mesh.name = 'marcus';

  const titus = kit.actor(scene, {
    bodyType: 'thin', scale: CHAR_RATIOS.adult,
    shirt: '#9e2624', accent: '#c8963e', belt: '#3d2212', fabricPattern: 'linen',
    hair: 'spiky', hairColor: '#2a1d15', headShape: 'squircle', mustache: 'short',
    outfit: (d) => drawRomanLorica(d, false),
    head: (d) => { drawRomanHelmet(d, '#c93828', false); drawBeeStingBumps(d); }
  });
  titus.mesh.userData.__isActor = true; titus.mesh.name = 'titus';

  const lucullus = kit.actor(scene, {
    bodyType: 'tall', scale: CHAR_RATIOS.tall, outfitPreset: 'official',
    shirt: '#6e1622', accent: '#f0c14b', neckColor: '#8c1926', belt: '#381e10',
    hair: 'wavy', hairColor: '#4c464e', headShape: 'tapered', goatee: true,
    outfit: (d) => drawRomanLorica(d, true),
    head: (d) => drawRomanHelmet(d, '#f2c14e', true)
  });
  lucullus.mesh.userData.__isActor = true; lucullus.mesh.name = 'lucullus';

  const lyra = kit.actor(scene, {
    bodyType: 'thin', scale: CHAR_RATIOS.adult, outfitPreset: 'tunic',
    shirt: '#246b75', accent: '#e8b44c', neckColor: '#1a4952', belt: '#4a2e1a',
    hair: 'wavy', hairColor: '#261a14', sideHair: true, headband: '#e8b44c', headShape: 'oval'
  });
  lyra.mesh.userData.__isActor = true; lyra.mesh.name = 'lyra';

  const nikias = kit.actor(scene, {
    bodyType: 'short', scale: CHAR_RATIOS.adult * 0.96, outfitPreset: 'tunic',
    shirt: '#b55d2e', accent: '#e0b04b', neckColor: '#75381b', belt: '#3b2414',
    hair: 'spiky', hairColor: '#362318', hat2d: 'feathered', hatColor: '#245866', hatAccent: '#f0be3d', headShape: 'wide'
  });
  nikias.mesh.userData.__isActor = true; nikias.mesh.name = 'nikias';

  // ── 2D COMIC VFX WORLD SPRITES (Scale-animated via spring(), ZERO .visible teleport!) ──
  function makeVfxSprite(text, bgCol, txtCol, scale = 1.6) {
    const cv = document.createElement('canvas'); cv.width = 384; cv.height = 192;
    const cx = cv.getContext('2d');
    // Comic starburst polygon
    cx.fillStyle = bgCol; cx.strokeStyle = '#14121b'; cx.lineWidth = 10;
    cx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = i % 2 === 0 ? 170 : 122;
      const px = 192 + Math.cos(a) * r, py = 96 + Math.sin(a) * (r * 0.48);
      i === 0 ? cx.moveTo(px, py) : cx.lineTo(px, py);
    }
    cx.closePath(); cx.fill(); cx.stroke();
    cx.font = '900 62px "Arial Black", sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.lineWidth = 14; cx.strokeStyle = '#14121b'; cx.strokeText(text, 192, 98);
    cx.fillStyle = txtCol; cx.fillText(text, 192, 98);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.scale.set(scale, scale * 0.5, 1);
    scene.add(sp);
    return { sp, baseScale: scale };
  }
  const vfxRoar = makeVfxSprite('ROAR!', '#ff595e', '#ffe14d', 1.15);
  const vfxThud = makeVfxSprite('THUD!', '#f77f00', '#ffffff', 0.80);
  const vfxBuzz = makeVfxSprite('BZZZ!', '#ffbe0b', '#ffffff', 0.84);

  // ═══════════════════════════════════════════════════════════════════════════
  // 4. ORTHOGRAPHIC HUD: KINETIC 1-3 WORD COMIC CAPTIONS (-2/60 s EARLY LEAD)
  // ═══════════════════════════════════════════════════════════════════════════
  const hudScene = new THREE.Scene();
  const hudCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 10);
  const capCanvas = document.createElement('canvas');
  capCanvas.width = 1080; capCanvas.height = 360;
  const capCtx = capCanvas.getContext('2d');
  const capTex = new THREE.CanvasTexture(capCanvas);
  capTex.colorSpace = THREE.SRGBColorSpace;
  const capPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.0, 2.0 * (360 / 1920)),
    new THREE.MeshBasicMaterial({ map: capTex, transparent: true, depthTest: false })
  );
  // Placed in lower safe zone (~72% from top = y = -0.44 in NDC, safely above Reels/Shorts UI!)
  capPlane.position.set(0, -0.50, -1);
  hudScene.add(capPlane);

  // Speed-line border overlay during fast whip-flights
  const speedCv = document.createElement('canvas'); speedCv.width = 540; speedCv.height = 960;
  const speedCx = speedCv.getContext('2d');
  speedCx.strokeStyle = 'rgba(255,255,255,0.68)'; speedCx.lineWidth = 4;
  for (let i = 0; i < 36; i++) {
    const ang = (i / 36) * Math.PI * 2;
    const x1 = 270 + Math.cos(ang) * 230, y1 = 480 + Math.sin(ang) * 390;
    const x2 = 270 + Math.cos(ang) * 380, y2 = 480 + Math.sin(ang) * 610;
    speedCx.beginPath(); speedCx.moveTo(x1, y1); speedCx.lineTo(x2, y2); speedCx.stroke();
  }
  const speedTex = new THREE.CanvasTexture(speedCv);
  const speedMat = new THREE.MeshBasicMaterial({ map: speedTex, transparent: true, opacity: 0.0, depthTest: false });
  const speedPlane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), speedMat);
  speedPlane.position.set(0, 0, -2);
  hudScene.add(speedPlane);

  // Exact synced 1-3 word captions (with -2/60s = -0.033s onset lead!)
  const CAPTIONS = [
    [0.00, 1.35, 'A Roman soldier', 'Roman'],
    [1.35, 2.55, 'digging under', 'digging'],
    [2.55, 4.10, 'ceiling opened!', 'opened!'],
    [4.50, 5.55, 'Then, a BEAR', 'BEAR'],
    [5.55, 6.75, 'into the tunnel!', 'tunnel!'],
    [7.15, 8.55, 'THEMISCYRA', 'THEMISCYRA'],
    [8.55, 9.85, 'Rome wanted it', 'Rome'],
    [10.25, 11.75, 'General Lucullus', 'Lucullus'],
    [11.75, 13.65, 'towers & mounds', 'towers'],
    [13.65, 15.70, 'tunnels so wide', 'wide'],
    [15.70, 17.65, 'underground battles', 'battles'],
    [18.00, 19.95, 'dug closer', 'closer'],
    [19.95, 21.55, 'wall to fall', 'fall'],
    [21.90, 23.60, 'they were listening', 'listening'],
    [24.00, 25.35, 'cut openings', 'openings'],
    [25.35, 26.55, 'from above', 'above'],
    [26.90, 29.15, 'threw down BEARS', 'BEARS'],
    [29.15, 31.15, 'swarms of BEES!', 'BEES!'],
    [31.50, 33.95, 'trapped underground', 'trapped'],
    [33.95, 35.30, 'no room to run', 'no room'],
    [35.30, 36.75, 'a BEAR ahead', 'BEAR'],
    [36.75, 38.10, 'BEES everywhere!', 'BEES'],
    [38.10, 40.65, 'tunnel turned trap', 'trap'],
    [41.15, 42.90, 'Themiscyra fell', 'fell'],
    [42.90, 44.75, 'before Rome won', 'Rome'],
    [44.75, 46.90, 'something strange', 'strange'],
    [47.25, 49.00, 'most terrifying', 'terrifying'],
    [49.00, 50.35, 'not a sword', 'sword'],
    [50.75, 51.60, 'ALIVE,', 'ALIVE,'],
    [51.90, 52.55, 'ANGRY,', 'ANGRY,'],
    [52.70, 53.70, 'and BUZZING!', 'BUZZING!'],
  ];

  let lastCapIdx = -2;
  function updateCaptionHUD(t) {
    const tLead = t + 2 / 60; // 2 frames early onset!
    let idx = -1;
    for (let i = 0; i < CAPTIONS.length; i++) {
      if (tLead >= CAPTIONS[i][0] && tLead <= CAPTIONS[i][1]) { idx = i; break; }
    }
    if (idx === -1) {
      capPlane.scale.setScalar(0.0001);
      lastCapIdx = -1;
      return;
    }
    const [s, e, text, hi] = CAPTIONS[idx];
    const pop = spring(tLead, s, 0.14, 1.8);
    capPlane.scale.set(0.92 + 0.08 * pop, 0.92 + 0.08 * pop, 1);
    if (idx !== lastCapIdx) {
      lastCapIdx = idx;
      capCtx.clearRect(0, 0, 1080, 360);
      capCtx.font = '900 84px "DejaVu Sans", "Arial Black", sans-serif';
      capCtx.textAlign = 'center'; capCtx.textBaseline = 'middle';
      capCtx.lineJoin = 'round';
      // Measure & draw with highlighted keyword in warm yellow #FFE14D
      const words = text.split(' ');
      const spaceW = capCtx.measureText(' ').width;
      const widths = words.map((w) => capCtx.measureText(w).width);
      const totalW = widths.reduce((a, b) => a + b, 0) + spaceW * (words.length - 1);
      const scaleX = totalW > 940 ? 940 / totalW : 1.0;
      capCtx.save();
      capCtx.translate(540, 180);
      capCtx.scale(scaleX, scaleX);
      let cx = -totalW / 2;
      words.forEach((w, wi) => {
        const wx = cx + widths[wi] / 2;
        capCtx.lineWidth = 22; capCtx.strokeStyle = '#14121b';
        capCtx.strokeText(w, wx, 0);
        capCtx.fillStyle = (hi && w.toUpperCase().includes(hi.toUpperCase().replace(/[^A-Z]/g, ''))) ? '#FFE14D' : '#FFFFFF';
        capCtx.fillText(w, wx, 0);
        cx += widths[wi] + spaceW;
      });
      capCtx.restore();
      capTex.needsUpdate = true;
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 5. ZERO-WOBBLE FLYING CAMERA TIMELINE (Fast Whip-Flights + Steady Glides)
  //    Alternates Wide (6-7.4m) <-> Medium (3.6-4.8m) <-> Tight Macro (2.1-2.7m)
  // ═══════════════════════════════════════════════════════════════════════════
  const CAM_BEATS = [
    // [tStart, tEnd, p0, p1, l0, l1, fov0, fov1, isWhip]
    // Beat 1: Hook MS inside tunnel on Marcus digging
    [0.00, 2.20, [3.35, -2.55, 3.95], [3.75, -2.65, 3.55], [4.75, -3.15, 0.0], [4.85, -3.12, 0.0], 48, 46, false],
    // Beat 2: Tight Macro Zoom-Tilt UP onto cracking tunnel ceiling & sunbeam
    [2.20, 2.58, [3.75, -2.65, 3.55], [4.70, -2.65, 4.65], [4.85, -3.12, 0.0], [5.05, -2.84, 0.0], 46, 52, true],
    [2.58, 4.10, [4.70, -2.65, 4.65], [4.85, -2.60, 4.35], [5.05, -2.84, 0.0], [5.15, -2.80, 0.0], 52, 50, false],
    // Beat 3: Pull-back for Bear Drop + impact shake + reaction push
    [4.10, 4.50, [4.85, -2.60, 4.35], [4.55, -2.45, 5.75], [5.15, -2.80, 0.0], [4.65, -3.05, 0.0], 50, 55, true],
    [4.50, 6.66, [4.55, -2.45, 5.75], [4.50, -2.55, 5.25], [4.65, -3.05, 0.0], [4.60, -3.10, 0.0], 55, 53, false],
    // Beat 4: Fast 0.46s Vertical Whip-Flight UP out of tunnel to sunlit THEMISCYRA Wide Establishing! (z >= 5.25 > 4.2!)
    [6.66, 7.12, [4.50, -2.55, 5.25], [-11.5, 5.2, 5.8], [4.60, -3.10, 0.0], [-4.0, 4.5, 0.0], 53, 58, true],
    [7.12, 9.80, [-11.5, 5.2, 5.8], [-11.2, 5.6, 4.2], [-4.0, 4.5, 0.0], [-4.0, 4.8, 0.0], 58, 56, false],
    // Beat 5: Whip-flight to Roman Siege Camp & Tower -> Zoom-In Tight CU on General Lucullus
    [9.80, 10.25, [-11.2, 5.6, 4.2], [-13.8, 2.4, 6.2], [-4.0, 4.8, 0.0], [-13.2, 2.1, -0.8], 56, 54, true],
    [10.25, 12.10, [-13.8, 2.4, 6.2], [-13.1, 2.1, 5.2], [-13.2, 2.1, -0.8], [-12.6, 1.8, 0.2], 54, 50, false],
    [12.10, 12.48, [-13.1, 2.1, 5.2], [-12.2, 1.72, 3.65], [-12.6, 1.8, 0.2], [-12.5, 1.38, 0.5], 50, 45, true],
    [12.48, 13.58, [-12.2, 1.72, 3.65], [-12.3, 1.68, 3.35], [-12.5, 1.38, 0.5], [-12.5, 1.40, 0.5], 45, 44, false],
    // Beat 6: Fast 0.44s Whip-Flight DOWN into Wide Underground Roman Gallery (stays well south of wall cutaway!)
    [13.58, 14.02, [-12.3, 1.68, 3.35], [0.85, -2.10, 6.15], [-12.5, 1.40, 0.5], [2.8, -2.9, -0.3], 44, 56, true],
    [14.02, 17.62, [0.85, -2.10, 6.15], [2.15, -2.22, 5.45], [2.8, -2.9, -0.3], [3.5, -3.0, -0.2], 56, 54, false],
    // Beat 7: 3/4 Diagonal Action Tracking -> Tight Macro on Pickaxe & Cracking Wall Foundation
    [17.62, 18.00, [2.15, -2.22, 5.45], [2.9, -2.65, 3.9], [3.5, -3.0, -0.2], [4.5, -3.15, 0.0], 54, 48, true],
    [18.00, 19.80, [2.9, -2.65, 3.9], [3.6, -2.75, 3.2], [4.5, -3.15, 0.0], [5.1, -3.15, -0.1], 48, 45, false],
    [19.80, 20.18, [3.6, -2.75, 3.2], [4.5, -2.85, 2.35], [5.1, -3.15, -0.1], [5.5, -3.15, -0.3], 45, 41, true],
    [20.18, 21.50, [4.5, -2.85, 2.35], [4.7, -2.88, 2.25], [5.5, -3.15, -0.3], [5.7, -3.12, -0.3], 41, 40, false],
    // Beat 8: Vertical Whip-Flight UP to Themiscyra Courtyard (z=2.25..3.45 > 2.05 cutaway!)
    [21.50, 21.92, [4.7, -2.88, 2.25], [7.9, 1.35, 3.45], [5.7, -3.12, -0.3], [7.55, 0.82, 0.3], 40, 45, true],
    [21.92, 23.54, [7.9, 1.35, 3.45], [7.7, 1.25, 3.05], [7.55, 0.82, 0.3], [7.50, 0.78, 0.3], 45, 43, false],
    // Beat 9: 3/4 Medium Action Shot of Lyra & Nikias Prying Stones -> Macro Breach Opening
    [23.54, 23.94, [7.7, 1.25, 3.05], [6.2, 2.15, 4.45], [7.50, 0.78, 0.3], [6.2, 0.85, 0.0], 43, 50, true],
    [23.94, 26.48, [6.2, 2.15, 4.45], [6.5, 1.85, 3.65], [6.2, 0.85, 0.0], [6.2, 0.65, 0.0], 50, 46, false],
    // Beat 10: Medium-Wide Courtyard Pull-Out for Bear Cage Opening & Bear Charging into Shaft
    [26.48, 26.88, [6.5, 1.85, 3.65], [5.05, 2.35, 5.85], [6.2, 0.65, 0.0], [5.25, 0.95, -0.4], 46, 56, true],
    [26.88, 29.15, [5.05, 2.35, 5.85], [5.65, 2.15, 5.45], [5.25, 0.95, -0.4], [5.75, 0.85, -0.2], 56, 54, false],
    // Beat 11: Tight Prop Macro on Woven Beehive Tipping & Swarm Erupting!
    [29.15, 29.50, [5.65, 2.15, 5.45], [6.9, 1.55, 3.35], [5.75, 0.85, -0.2], [6.8, 1.05, 0.1], 54, 46, true],
    [29.50, 31.12, [6.9, 1.55, 3.35], [6.7, 1.48, 3.00], [6.8, 1.05, 0.1], [6.7, 1.00, 0.1], 46, 44, false],
    // Beat 12: Fast Vertical Whip-Dive DOWN in front of cutaway (z=3.00..3.85 > 2.05!) into Trapped Dark Tunnel!
    [31.12, 31.52, [6.7, 1.48, 3.00], [3.5, -2.55, 3.85], [6.7, 1.00, 0.1], [3.5, -3.10, 0.0], 44, 48, true],
    [31.52, 34.28, [3.5, -2.55, 3.85], [3.7, -2.62, 3.45], [3.5, -3.10, 0.0], [3.7, -3.12, 0.0], 48, 46, false],
    // Beat 13: Tight Close-Up on Bear Lunging in Narrow Tunnel!
    [34.28, 34.62, [3.7, -2.62, 3.45], [4.55, -2.55, 4.75], [3.7, -3.12, 0.0], [4.60, -3.05, 0.0], 46, 52, true],
    [34.62, 36.70, [4.55, -2.55, 4.75], [4.45, -2.58, 4.35], [4.60, -3.05, 0.0], [4.55, -3.08, 0.0], 52, 50, false],
    // Beat 14: Wide Cross-Section Pull-Out showing Bees Swarming & Romans Fleeing!
    [36.70, 37.14, [4.45, -2.58, 4.35], [2.6, -2.05, 6.2], [4.55, -3.08, 0.0], [2.5, -2.8, 0.0], 50, 56, true],
    [37.14, 40.60, [2.6, -2.05, 6.2], [1.4, -1.95, 6.0], [2.5, -2.8, 0.0], [1.6, -2.7, 0.0], 56, 55, false],
    // Beat 15: Dramatic 0.52s Crane-Out UP to Golden Sunset Roman Flag over Themiscyra! (z=6.0..7.4 > 4.2!)
    [40.60, 41.12, [1.4, -1.95, 6.0], [-12.2, 6.9, 7.4], [1.6, -2.7, 0.0], [-2.8, 6.85, 0.0], 55, 56, true],
    [41.12, 44.70, [-12.2, 6.9, 7.4], [-11.4, 6.6, 6.6], [-2.8, 6.85, 0.0], [-2.9, 6.65, 0.0], 56, 54, false],
    // Beat 16: Medium Two-Shot of Proud Lucullus & Stung Roman Soldiers
    [44.70, 45.10, [-11.4, 6.6, 6.6], [-7.4, 1.75, 4.55], [-2.9, 6.65, 0.0], [-7.5, 1.15, 0.4], 54, 48, true],
    [45.10, 46.90, [-7.4, 1.75, 4.55], [-7.1, 1.65, 3.85], [-7.5, 1.15, 0.4], [-7.2, 1.15, 0.4], 48, 46, false],
    // Beat 17: Medium Close-Up on Marcus holding & lowering his Gladius Sword deadpan
    [46.90, 47.28, [-7.1, 1.65, 3.85], [-6.1, 1.55, 3.35], [-7.2, 1.15, 0.4], [-6.2, 1.12, 0.4], 46, 44, true],
    [47.28, 50.30, [-6.1, 1.55, 3.35], [-6.15, 1.50, 2.95], [-6.2, 1.12, 0.4], [-6.2, 1.15, 0.4], 44, 42, false],
    // Beat 18: Extreme Macro Zoom-In on Angry Buzzing Bee -> Final Punch Pull-Out!
    [50.30, 50.64, [-6.15, 1.50, 2.95], [-5.95, 1.38, 3.05], [-6.2, 1.15, 0.4], [-6.05, 1.08, 0.55], 42, 44, true],
    [50.64, 52.35, [-5.95, 1.38, 3.05], [-6.00, 1.36, 2.85], [-6.05, 1.08, 0.55], [-6.05, 1.08, 0.55], 44, 43, false],
    [52.35, 53.70, [-6.00, 1.36, 2.85], [-6.35, 1.65, 3.65], [-6.05, 1.08, 0.55], [-6.3, 1.18, 0.4], 43, 48, false],
  ];

  function evalCamera(t) {
    let seg = CAM_BEATS[CAM_BEATS.length - 1];
    for (let i = 0; i < CAM_BEATS.length; i++) {
      if (t >= CAM_BEATS[i][0] && t < CAM_BEATS[i][1]) { seg = CAM_BEATS[i]; break; }
    }
    const [t0, t1, p0, p1, l0, l1, fov0, fov1, isWhip] = seg;
    const rawU = Math.max(0, Math.min(1, (t - t0) / Math.max(1e-4, t1 - t0)));
    const u = isWhip ? whipMix(t, t0, t1, 3.0) : rawU; // Steady monotone glide (zero wobble!) or crisp whip-flight!
    const eye = [mix(p0[0], p1[0], u), mix(p0[1], p1[1], u), mix(p0[2], p1[2], u)];
    const look = [mix(l0[0], l1[0], u), mix(l0[1], l1[1], u), mix(l0[2], l1[2], u)];
    const fov = mix(fov0, fov1, u);

    // Impact-only decaying camera shakes (strictly on physical hits!)
    const sh1 = shake(t, 2.45, 0.32, 0.08, 46);
    const sh2 = shake(t, 5.22, 0.42, 0.16, 48);
    const sh3 = shake(t, 19.60, 0.28, 0.07, 45);
    const sh4 = shake(t, 34.45, 0.38, 0.14, 50);
    eye[0] += sh1[0] + sh2[0] + sh3[0] + sh4[0];
    eye[1] += sh1[1] + sh2[1] + sh3[1] + sh4[1];
    look[0] += (sh1[0] + sh2[0] + sh3[0] + sh4[0]) * 0.5;

    // Speed-line burst strictly at peak velocity of whip-flights
    speedMat.opacity = isWhip ? Math.sin(rawU * Math.PI) * 0.38 : 0.0;

    kit.aim(camera, eye, look, fov, 0);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 6. DETERMINISTIC FRAME RENDERER drawAt(t) — ZERO Math.random, ZERO .visible
  // ═══════════════════════════════════════════════════════════════════════════
  const daySkyColor = new THREE.Color(0xd8e7f5);
  const sunsetSkyColor = new THREE.Color(0xf2a66d);
  const daySunColor = new THREE.Color(0xfff5e0);
  const sunsetSunColor = new THREE.Color(0xff9b52);

  function drawAt(t) {
    // 1. Camera + Texel-snapped deterministic shadows
    evalCamera(t);
    const sc = snapShadowCenter([camera.position.x * 0.4, 0, 0], [-18, 28, 22], SHADOW_EXT, 2048);
    sun.target.position.set(sc[0], 0, sc[2]);
    sun.position.set(sc[0] - 18, 28, sc[2] + 22);
    sun.shadow.camera.updateProjectionMatrix();

    // 2. Daylight -> Golden Sunset Grade (t = 40.6..42.2)
    const sunMix = smootherstep((t - 40.6) / 1.6);
    fog.color.copy(daySkyColor).lerp(sunsetSkyColor, sunMix);
    sun.color.copy(daySunColor).lerp(sunsetSunColor, sunMix);
    sun.intensity = mix(2.05, 1.85, sunMix);
    hemi.intensity = mix(0.88, 0.68, sunMix);

    // 3. Living 3D Backgrounds (Clouds, Grass Wind, Trees, Banners, Torches, Particles)
    skyObj.group.userData.updateClouds(t);
    grassMeshes.forEach((gm) => gm.userData.updateWind(t, 0.14));
    windTrees.forEach((tr, i) => { tr.rotation.z = Math.sin(t * 1.4 + i * 1.3) * 0.022; });
    wavingBanners.forEach((cl, i) => { cl.rotation.z = Math.sin(t * 3.1 + i * 1.1) * 0.07; });
    livingBG.update(t);

    // Flickering tunnel torches & campfire
    torches.forEach((tc) => {
      const flk = 0.88 + 0.12 * Math.sin(t * 15.0 + tc.phase) * Math.cos(t * 9.3 + tc.phase);
      tc.flame.scale.set(0.9 + 0.15 * flk, 0.85 + 0.35 * flk, 0.9 + 0.15 * flk);
      tc.light.intensity = 2.1 * flk;
      tc.halo.scale.setScalar(1.05 + 0.18 * flk);
    });
    campFireLamp.light.intensity = 2.4 + 0.45 * Math.sin(t * 13.0);

    // Roman Victory SPQR Standard rises atop Themiscyra wall at t=40.8..42.0
    romanVictoryFlag.position.y = mix(4.2, 7.6, smootherstep((t - 40.8) / 1.2));

    // Siege Tower rolls slowly forward during Beat 5 (t=9.8..13.8)
    const towerU = smootherstep((t - 9.8) / 4.0);
    siegeTower.position.x = mix(-15.8, -13.6, towerU);
    towerWheels.forEach((w) => { w.rotation.z = -towerU * 3.4; });

    // Ceiling Breach Plug breaks open at t=2.45..3.05 (and stays open for rest of story!)
    const crackU = smootherstep((t - 2.45) / 0.55);
    plugSlabs.forEach((ps, i) => {
      ps.mesh.position.set(ps.bx + ps.dirX * crackU * 1.1, 0.48 - crackU * 2.2, ps.bz + ps.dirZ * crackU * 0.8);
      ps.mesh.rotation.set(crackU * 1.2 * ps.dirZ, crackU * 0.7, -crackU * 1.5 * ps.dirX);
      ps.mesh.scale.setScalar(Math.max(0.001, 1 - smootherstep((t - 2.9) / 0.25)));
    });
    // Sunbeam opens up right as ceiling cracks!
    breachShaftBeam.material.uniforms.uOpacity.value = 0.26 * smootherstep((t - 2.45) / 0.45);

    // Bear Cage door swings open at t=26.9..27.5
    const cageOpen = smootherstep((t - 26.9) / 0.6);
    cageDoorPivot.rotation.y = cageOpen * 1.95;

    // Wide Tunnel Callout Arrow spring pop during Beat 6 (t=14.4..17.4)
    const wtScale = (t >= 14.3 && t <= 17.5)
      ? spring(t, 14.3, 0.28) * (1 - smootherstep((t - 17.1) / 0.35))
      : 0.001;
    wideTunnelCallout.scale.set(1.38 * Math.max(0.001, wtScale), 1.04 * Math.max(0.001, wtScale), 1);

    // 4. CONTINUOUS ZERO-TELEPORT ACTOR & CREATURE TIMELINES
    const blinkCycle = (phase) => ((t + phase) % 3.4) > 3.28 ? 1.0 : 0.0;
    const breath = Math.sin(t * 2.4) * 0.014;

    // --- MARCUS (Roman Tunnel Soldier: continuous path per zone!) ---
    let mPos = [4.55, -4.2, 0.08], mExpr = 'deadpan', mHands = [[-0.28, 0.50], [0.34, 0.58]];
    let mFeet = [[-0.14, 0.018], [0.14, 0.018]], mLean = 0.06, mTilt = 0, mGaze = 1, mSweat = false, mStung = false;

    if (t < 6.8) {
      // Digging vigorously -> looks up at ceiling -> recoils smoothly from falling bear!
      const swing = Math.sin(t * 6.5);
      const recoil = walkTo(t, 5.15, 5.95, 4.55, 3.35, { freq: 18, bobAmp: 0.08 });
      mPos = [recoil.x, -4.2 + recoil.bob, 0.08];
      if (t < 2.35) {
        mExpr = 'squint'; mLean = 0.14 + swing * 0.08;
        mHands = [[0.28 + swing * 0.16, 0.62 + swing * 0.18], [0.38 + swing * 0.18, 0.56 + swing * 0.18]];
      } else if (t < 4.5) {
        mExpr = 'surprised'; mTilt = 0.16; mLean = -0.05; mSweat = true;
        mHands = [[-0.24, 0.72], [0.32, 0.76]];
      } else {
        mExpr = 'surprised'; mLean = -0.18; mTilt = -0.10; mSweat = true;
        mHands = [[-0.36, 0.82], [0.28, 0.86]];
        mFeet = [[-0.16 - recoil.stride, 0.018], [0.16 + recoil.stride, 0.018]];
      }
    } else if (t < 40.9) {
      // Tunnel Acts 2 & 3: continuous walk digging -> trapped -> running backward!
      if (t < 22.0) {
        const digW = walkTo(t, 14.0, 18.2, 3.45, 4.65, { freq: 12, bobAmp: 0.05 });
        const swing = Math.sin(t * 7.2);
        mPos = [digW.x, -4.2 + digW.bob, 0.08];
        mExpr = t > 19.2 ? 'smug' : 'happy';
        mLean = 0.12 + swing * 0.07;
        mHands = [[0.26 + swing * 0.16, 0.60 + swing * 0.18], [0.36 + swing * 0.18, 0.54 + swing * 0.18]];
        mFeet = [[-0.14 - digW.stride, 0.018], [0.14 + digW.stride, 0.018]];
      } else {
        // Trapped in dark -> Bear lunges -> Bees swarm & Marcus runs back smoothly!
        const flee = walkTo(t, 36.8, 40.4, 4.25, 1.35, { freq: 20, bobAmp: 0.09, strideAmp: 0.22 });
        const gp = gaitPose('run', t * 2.6, flee.moving ? 6.0 : 0.0, -1, 1.0);
        const punchRec = actionPunch(t, 34.48, -1, { knockback: 0.35 });
        mPos = [flee.x + (t < 36.8 ? punchRec.target.dx * 0.45 : 0), -4.2 + flee.bob, 0.08];
        mExpr = t < 34.3 ? 'tired' : (t < 36.8 ? 'angry' : 'squint');
        mSweat = true; mGaze = t < 36.8 ? 1 : -1;
        mLean = flee.moving ? -0.18 : -0.10;
        const swat = Math.sin(t * 22.0) * 0.22;
        mHands = [[-0.30 + swat, 0.84 - swat * 0.5], [0.30 - swat, 0.86 + swat * 0.5]];
        mFeet = [[-0.15 - flee.stride, 0.018], [0.15 + flee.stride, 0.018]];
      }
    } else {
      // Golden Sunset Exterior: Marcus exits stung & deadpan, inspects & lowers gladius!
      const exitW = walkTo(t, 44.6, 46.8, -5.6, -6.2, { freq: 10, bobAmp: 0.04 });
      mPos = [exitW.x, 0.0 + exitW.bob, 0.42];
      mStung = true; mSweat = t > 50.3;
      const lowerU = smootherstep((t - 48.6) / 0.8);
      mExpr = t < 47.0 ? 'tired' : (t < 50.4 ? 'deadpan' : 'squint');
      mGaze = t > 50.4 ? 0.2 : -0.4;
      mHands = [[-0.26, 0.52], [0.34, mix(0.76, 0.42, lowerU)]];
      mFeet = [[-0.14 - exitW.stride, 0.018], [0.14 + exitW.stride, 0.018]];
    }
    marcus.pose(camera, {
      at: mPos, hip: [0, 0.46 + breath], lean: mLean, tilt: mTilt, gaze: mGaze,
      blink: blinkCycle(0.2), expression: mExpr, hands: mHands, feet: mFeet,
      sweatDrops: mSweat, stung: mStung, mouth: lipSyncEnvelope(t, [])
    });
    tintActorByLight({ group: marcus.mesh }, t < 40.9 ? 0xffc890 : 0xffd2a8, 0.22);

    // Marcus's Pickaxe (in tunnel) & Gladius Sword (at sunset)
    const usePick = t < 40.9 && (t < 5.1 || (t >= 13.5 && t < 31.2));
    marcusPickaxe.position.set(mPos[0] + (usePick ? 0.46 : -30), mPos[1] + 0.55, mPos[2] + 0.14);
    marcusPickaxe.rotation.z = -0.6 + Math.sin(t * 6.8) * 0.75;
    const useSword = t >= 46.8;
    const swLower = smootherstep((t - 48.6) / 0.8);
    marcusSword.position.set(useSword ? mPos[0] + 0.38 : -30, mPos[1] + mix(0.74, 0.36, swLower), mPos[2] + 0.16);
    marcusSword.rotation.z = mix(-0.25, -1.35, swLower);

    // --- TITUS (Second Roman Tunnel Soldier) ---
    let tPos = [2.4, -4.2, -0.35], tExpr = 'deadpan', tLean = 0.05, tSweat = false, tStung = false;
    let tHands = [[-0.26, 0.56], [0.30, 0.60]], tFeet = [[-0.14, 0.018], [0.14, 0.018]];
    if (t < 40.9) {
      if (t < 22.0) {
        const w = walkTo(t, 14.2, 18.5, 2.2, 3.15, { freq: 11, bobAmp: 0.05 });
        const sw = Math.sin(t * 6.8 + 1.4);
        tPos = [w.x, -4.2 + w.bob, -0.35];
        tExpr = t > 18.5 ? 'happy' : 'deadpan';
        tHands = [[0.24 + sw * 0.14, 0.64 + sw * 0.14], [0.34 + sw * 0.16, 0.56 + sw * 0.14]];
        tFeet = [[-0.14 - w.stride, 0.018], [0.14 + w.stride, 0.018]];
      } else {
        const fleeT = walkTo(t, 36.6, 40.3, 2.7, -0.4, { freq: 21, bobAmp: 0.09, strideAmp: 0.22 });
        tPos = [fleeT.x, -4.2 + fleeT.bob, -0.35];
        tExpr = t < 36.5 ? 'sad' : 'angry'; tSweat = true; tLean = -0.16;
        const swat = Math.cos(t * 21.0) * 0.22;
        tHands = [[-0.32 + swat, 0.88], [0.32 - swat, 0.84]];
        tFeet = [[-0.15 - fleeT.stride, 0.018], [0.15 + fleeT.stride, 0.018]];
      }
    } else {
      tPos = [-7.35, 0.0, 0.25]; tExpr = 'drowsy'; tStung = true; tSweat = true;
      tHands = [[-0.24, 0.48], [0.24, 0.48]];
    }
    titus.pose(camera, {
      at: tPos, hip: [0, 0.56 + breath], lean: tLean, gaze: t < 36.5 ? 1 : -1,
      blink: blinkCycle(1.1), expression: tExpr, hands: tHands, feet: tFeet, sweatDrops: tSweat, stung: tStung
    });
    tintActorByLight({ group: titus.mesh }, t < 40.9 ? 0xffc890 : 0xffd2a8, 0.22);
    titusPickaxe.position.set(t < 22.0 ? tPos[0] + 0.44 : -30, tPos[1] + 0.62, tPos[2] + 0.12);
    titusPickaxe.rotation.z = -0.5 + Math.sin(t * 6.8 + 1.4) * 0.65;

    // --- GENERAL LUCULLUS (Tall Commander at Siege Camp & Sunset Gate) ---
    const lAt = t < 40.5 ? [-12.5, 0.0, 0.5] : [-8.85, 0.0, 0.45];
    const pointU = smootherstep((t - 10.6) / 0.55);
    const lExpr = t < 12.2 ? 'smug' : (t < 14.0 ? 'angry' : 'smug');
    lucullus.pose(camera, {
      at: lAt, hip: [0, 0.64 + breath], lean: t < 14.0 ? 0.08 * pointU : -0.04, gaze: 1,
      blink: blinkCycle(1.9), expression: lExpr,
      hands: [[-0.30, 0.66], [0.28 + 0.28 * pointU, 0.68 + 0.24 * pointU]],
      mouth: lipSyncEnvelope(t, [{ start: 10.4, end: 13.4, rate: 18 }])
    });

    // --- LYRA & NIKIAS (Themiscyra Defenders in Courtyard) ---
    let lyPos = [7.65, 0.02, 0.35], lyExpr = 'sly', lyLean = -0.14, lyTilt = -0.12;
    let lyHands = [[-0.30, 0.46], [0.26, 0.48]], lyHipY = 0.56;
    if (t < 23.6) {
      // Kneeling/listening with ear toward bronze shield on flagstones!
      lyHipY = 0.36; lyLean = -0.22; lyTilt = -0.26; lyExpr = 'squint';
      lyHands = [[-0.32, 0.22], [0.18, 0.32]];
    } else if (t < 26.6) {
      // Prying flagstones open with 4-phase actionPull!
      const pull = actionPull(t, 24.0, 26.2, 1, { dist: 0.25 });
      lyPos = [7.35 + pull.puller.dx * 0.4, 0.02, 0.25];
      lyLean = pull.puller.lean * 0.7; lyExpr = 'angry'; lyHands = pull.puller.hands;
    } else if (t < 31.3) {
      // Carrying & tipping woven beehive down the breach shaft via actionHandOver!
      const ho = actionHandOver(t, 27.6, 30.2, 8.2, 6.4, { y: 0.78, z: 0.1 });
      const wHive = walkTo(t, 26.6, 28.8, 7.6, 7.15, { freq: 12, bobAmp: 0.04 });
      lyPos = [wHive.x, 0.02 + wHive.bob, 0.22];
      lyLean = -0.16; lyExpr = 'smug';
      lyHands = [[-0.42, 0.74], [-0.26, 0.68]];
      // Position hero beehive smoothly in Lyra's grip -> tipping over shaft rim!
      const tipU = smootherstep((t - 29.1) / 0.55);
      heroHive.position.set(mix(7.55, 6.48, smootherstep((t - 27.2) / 1.8)), mix(0.86, 0.68, tipU), 0.12);
      heroHive.rotation.z = tipU * 2.15;
    } else {
      lyPos = [7.25, 0.02, 0.22]; lyExpr = 'happy'; lyLean = -0.14;
      lyHands = [[-0.34, 0.72], [0.28, 0.76]];
      heroHive.position.set(6.48, 0.68, 0.12); heroHive.rotation.z = 2.15;
    }
    lyra.pose(camera, {
      at: lyPos, hip: [0, lyHipY + breath], lean: lyLean, tilt: lyTilt, gaze: -1,
      blink: blinkCycle(0.7), expression: lyExpr, hands: lyHands
    });

    // Nikias: prying stones -> opening bear cage -> watching breach shaft
    const nPull = actionPull(t, 26.6, 27.7, -1, { dist: 0.35 });
    const nPos = t < 26.5 ? [4.95, 0.02, -0.25] : [4.35 + nPull.puller.dx * 0.25, 0.02, 0.35];
    const nExpr = t < 26.5 ? 'squint' : (t < 29.2 ? 'angry' : 'smug');
    nikias.pose(camera, {
      at: nPos, hip: [0, 0.46 + breath], lean: t < 26.5 ? 0.14 : -0.12, gaze: 1,
      blink: blinkCycle(2.3), expression: nExpr,
      hands: t < 26.5 ? [[0.34, 0.48], [0.26, 0.40]] : [[-0.30, 0.68], [0.34, 0.72]]
    });

    // --- 3D SCULPTED CAVE BEAR (Continuous physical trajectory!) ---
    if (t < 6.8) {
      // Drops straight down breach shaft at t=4.55..5.22, lands with squat & rears up roaring!
      const dropU = Math.min(1, Math.max(0, (t - 4.55) / 0.67));
      const bearY = mix(0.85, -4.2, dropU * dropU);
      bear.group.position.set(6.2, bearY, 0.0);
      bear.group.rotation.set(0, 0, t > 5.25 ? Math.sin((t - 5.25) * 4.5) * 0.12 - 0.18 : 0.25);
      bear.jaw.scale.y = t > 5.25 ? 1.5 + 0.4 * Math.sin(t * 24) : 0.7;
    } else if (t < 29.3) {
      // Inside Bear Cage (x=3.2, z=-1.55) -> charges out into breach shaft at t=27.2..29.0!
      const chU = smootherstep((t - 27.2) / 1.15);
      const diveU = smootherstep((t - 28.35) / 0.75);
      const bx = mix(3.2, 6.2, chU);
      const bz = mix(-1.55, 0.0, chU);
      const by = mix(0.02, -4.2, diveU * diveU);
      bear.group.position.set(bx, by, bz);
      bear.group.rotation.set(0, Math.PI, diveU * 0.65);
      bear.legs.forEach((lg, i) => { lg.rotation.z = chU > 0.02 ? Math.sin(t * 16 + i * 1.5) * 0.55 : 0; });
    } else {
      // Underground tunnel: lunges forward at Marcus at t=34.45 & chases Romans!
      const lunge = actionPunch(t, 34.48, -1, { knockback: 0.4 });
      const chaseU = smootherstep((t - 36.7) / 3.8);
      const bx = mix(6.1, 4.1, chaseU) + lunge.attacker.dx * 0.85;
      bear.group.position.set(bx, -4.2, 0.0);
      bear.group.rotation.set(0, 0, -0.12 - Math.abs(Math.sin(t * 6.0)) * 0.12);
      bear.jaw.scale.y = 1.4 + 0.5 * Math.sin(t * 26);
      bear.legs.forEach((lg, i) => { lg.rotation.z = Math.sin(t * 12 + i * 1.5) * 0.35; });
    }

    // --- 28 ANGRY 3D BEES SWARM + HERO MACRO BEE ---
    beeSwarm.forEach((b, i) => {
      // Rapid wing flap
      const flap = Math.sin(t * 68 + b.phase) * 0.95;
      b.wingL.rotation.x = flap; b.wingR.rotation.x = -flap;
      let cx = 9.0, cy = 1.2, cz = -1.3, spread = 0.35;
      if (t >= 29.1 && t < 31.3) {
        // Erupting from tipped beehive into breach shaft!
        const eu = smootherstep((t - 29.1) / 1.4);
        cx = mix(6.48, 6.2, eu); cy = mix(0.75, -1.8, eu); cz = 0.0; spread = 0.85;
      } else if (t >= 31.3 && t < 40.9) {
        // Swarming around trapped Marcus & Titus in the tunnel!
        cx = mPos[0] + 0.3; cy = -2.9; cz = 0.15; spread = 1.65;
      } else if (t >= 40.9) {
        // Finale bees buzzing around Marcus at sunset!
        const fu = smootherstep((t - 51.8) / 1.4);
        cx = mPos[0] + mix(4.5, 0.0, fu); cy = 1.55; cz = 0.55; spread = mix(0.5, 1.45, fu);
      }
      const ang = t * b.spd + b.phase;
      b.group.position.set(
        cx + Math.cos(ang) * b.r * spread,
        cy + b.yOff * spread * 0.6 + Math.sin(ang * 1.7) * 0.28,
        cz + Math.sin(ang) * b.r * spread * 0.7
      );
      b.group.rotation.y = -ang;
    });
    // Hero Macro Bee (hovers right in front of Marcus's nose at t=50.3..53.7!)
    const hFlap = Math.sin(t * 76) * 1.05;
    heroMacroBee.wingL.rotation.x = hFlap; heroMacroBee.wingR.rotation.x = -hFlap;
    if (t >= 50.0) {
      const zipU = smootherstep((t - 50.1) / 0.55);
      heroMacroBee.group.position.set(
        mix(-4.8, -5.82, zipU) + Math.sin(t * 9.0) * 0.03,
        1.15 + Math.cos(t * 11.0) * 0.03,
        mix(1.3, 0.95, zipU)
      );
      heroMacroBee.group.rotation.y = 0.4 + Math.sin(t * 5.0) * 0.2;
    } else {
      heroMacroBee.group.position.set(9.0, 1.35, -1.3);
    }

    // Dust puffs on pickaxe hits & bear landing
    dustPuffs.forEach((dp, i) => {
      const landU = (t >= 5.2 && t <= 6.2) ? (t - 5.2) : -1;
      if (landU >= 0) {
        const ang = (i / dustPuffs.length) * Math.PI * 2;
        dp.sp.position.set(6.2 + Math.cos(ang) * (0.4 + landU * 1.4), -3.9 + landU * 0.9, Math.sin(ang) * 0.6);
        dp.sp.material.opacity = (1 - landU) * 0.55;
      } else {
        dp.sp.material.opacity = 0.0;
      }
    });

    // 5. 2D COMIC VFX BURSTS (Scale-animated via spring(), ZERO .visible toggle!)
    function setVfx(vfx, tOn, tOff, pos) {
      const sc = (t >= tOn && t <= tOff) ? spring(t, tOn, 0.16) * (1 - smootherstep((t - (tOff - 0.18)) / 0.18)) : 0.001;
      vfx.sp.position.set(...pos);
      vfx.sp.scale.set(vfx.baseScale * Math.max(0.001, sc), vfx.baseScale * 0.5 * Math.max(0.001, sc), 1);
    }
    setVfx(vfxRoar, 5.28, 6.45, [5.35, -1.95, 0.4]);
    setVfx(vfxThud, 22.15, 23.45, [7.55, 1.58, 0.35]);
    setVfx(vfxBuzz, t >= 50.4 ? 50.4 : 29.4, t >= 50.4 ? 53.5 : 31.1, t >= 50.4 ? [-5.98, 1.88, 0.45] : [6.75, 1.88, 0.22]);

    // 6. KINETIC COMIC CAPTIONS HUD
    updateCaptionHUD(t);

    // 7. Render 3D World + Orthographic HUD cleanly
    renderer.clear();
    renderer.render(scene, camera);
    renderer.clearDepth();
    renderer.render(hudScene, hudCam);
  }

  // Expose raycast occlusion audit hook for animation-code-critic & PNG polish loop
  function runAudit(t) {
    drawAt(t);
    const activeActors = t < 6.8 ? [{ group: marcus.mesh, name: 'marcus' }]
      : (t < 13.8 ? [{ group: lucullus.mesh, name: 'lucullus' }]
      : (t < 21.5 ? [{ group: marcus.mesh, name: 'marcus' }, { group: titus.mesh, name: 'titus' }]
      : (t < 31.2 ? [{ group: lyra.mesh, name: 'lyra' }, { group: nikias.mesh, name: 'nikias' }]
      : (t < 40.8 ? [{ group: marcus.mesh, name: 'marcus' }, { group: titus.mesh, name: 'titus' }]
      : [{ group: marcus.mesh, name: 'marcus' }]))));
    return auditFrame(scene, camera, activeActors);
  }

  return {
    duration: DURATION,
    title: 'The Siege of Themiscyra (71 BCE)',
    ready: Promise.resolve(),
    renderer,
    drawAt,
    auditFrame: runAudit
  };
}
createStory.width = 1080;
createStory.height = 1920;
