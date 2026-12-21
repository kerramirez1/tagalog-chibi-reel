// Self-contained Three.js Stickman Animation: Pedro at ang Nawawalang Disyembre 31, 1844
// Inlines stickman.js, props_wardrobe.js, and camera_bg_rig.js for zero-dependency cloud rendering.

var stickmanKit = (function() { // always use inlined kit; harness prepends an older assets/stickman.js with divergent helper signatures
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

  return {
    mix,ease,actionPunch,actionPull,actionPushProp,actionHandOver,walkTo,comicDaylight,pillActor,smootherstep,backOut,spring,whipMix,shake,keys,aim,limb,inked,truss,lipSyncEnvelope,buildCardNormalMap,
    patchStableShadows,snapShadowCenter,CHAR_RATIOS,cinematicLights,glowLamp,lightShaft,softSmoke,
    pbrBrickTex,pbrWoodTex,pbrCobbleTex,canyonTex,waterTex,EXPR,actor
  };
}

return stickmanKit;
})();

var assetKit = (typeof assetKit === 'function') ? assetKit : (function() {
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
    buildInstancedGrass, buildLeafyTree, buildAsphaltRoad, buildDaylightSky, buildSUV, buildStorefront
  };
}

return assetKit;
})();

var cinemaRig = (typeof cinemaRig === 'function') ? cinemaRig : (function() {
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

return cinemaRig;
})();

function createStory(THREE, canvas, width = 1080, height = 1920) {
  const DURATION = 91.1;
  const kit = stickmanKit(THREE);
  const assets = assetKit(THREE, kit);
  const rig = cinemaRig(THREE);
  const { CHAR_RATIOS, smootherstep, shake, walkTo, actionPunch, actionPull, actionPushProp, actionHandOver, lipSyncEnvelope } = kit;

  // Normalized smootherstep helper (stickman.js smootherstep takes a single 0..1 argument)
  const sstep = (a, b, t) => smootherstep((t - a) / Math.max(0.001, b - a));

  kit.patchStableShadows();

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setSize(width, height, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.autoClear = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 220);

  // =========================================================================
  // 1. LIGHTING & SKY (High-Key Daylight + Dynamic Interior/Night Mood)
  // =========================================================================
  const sky = assets.buildDaylightSky(scene, { horizonColor: '#dbeeff', zenithColor: '#3f8de0', sunDir: [0.45, 0.72, 0.52] });
  const hemiLight = new THREE.HemisphereLight(0xd6eeff, 0x829660, 1.02);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff6e5, 1.6);
  sunLight.position.set(14, 24, 16);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 75;
  const SHADOW_EXT = 14;
  sunLight.shadow.camera.left = -SHADOW_EXT;
  sunLight.shadow.camera.right = SHADOW_EXT;
  sunLight.shadow.camera.top = SHADOW_EXT;
  sunLight.shadow.camera.bottom = -SHADOW_EXT;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.035;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const rimLight = new THREE.DirectionalLight(0xaad2ff, 0.50);
  rimLight.position.set(-12, 10, -14);
  scene.add(rimLight);

  // =========================================================================
  // HELPER: Canvas Texture Sign / Calendar / Map Builder (auto-fit maxWidth!)
  // =========================================================================
  function makeSignMesh(w, h, drawFn) {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = Math.round(512 * (h / w));
    const ctx = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.05 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), mat);
    mesh.castShadow = true; mesh.receiveShadow = true;
    const grp = new THREE.Group();
    grp.add(mesh);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x4b2f1d, roughness: 0.8 });
    const t = 0.07;
    const topF = new THREE.Mesh(new THREE.BoxGeometry(w + t * 2, t, 0.12), frameMat); topF.position.y = h / 2 + t / 2;
    const botF = new THREE.Mesh(new THREE.BoxGeometry(w + t * 2, t, 0.12), frameMat); botF.position.y = -h / 2 - t / 2;
    const lF = new THREE.Mesh(new THREE.BoxGeometry(t, h, 0.12), frameMat); lF.position.x = -w / 2 - t / 2;
    const rF = new THREE.Mesh(new THREE.BoxGeometry(t, h, 0.12), frameMat); rF.position.x = w / 2 + t / 2;
    grp.add(topF, botF, lF, rF);
    drawFn(ctx, cv.width, cv.height, 0);
    tex.needsUpdate = true;
    return {
      group: grp,
      redraw(state) { drawFn(ctx, cv.width, cv.height, state); tex.needsUpdate = true; }
    };
  }

  function buildRiceSack(scale = 1.0, seed = 11) {
    const g = new THREE.Group();
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#e4c790'; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(130,92,45,0.25)'; ctx.lineWidth = 2;
    for (let i = 0; i < 256; i += 10) {
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
    }
    ctx.fillStyle = '#b83227'; ctx.fillRect(0, 108, 256, 52);
    ctx.fillStyle = '#fff9e6'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('BIGAS', 128, 146);
    const burlapTex = new THREE.CanvasTexture(cv); burlapTex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({ map: burlapTex, roughness: 0.92, metalness: 0 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 14), mat);
    body.scale.set(1.06, 1.15, 0.82);
    body.position.y = 0.36;
    body.castShadow = true; body.receiveShadow = true;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 0.14, 12), mat);
    neck.position.y = 0.72; neck.castShadow = true;
    const rope = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 8, 16), new THREE.MeshStandardMaterial({ color: 0x734422, roughness: 0.9 }));
    rope.rotation.x = Math.PI / 2; rope.position.y = 0.70;
    g.add(body, neck, rope);
    assets.addInvertedHullInk(body, 0.018, 0x1b1622);
    g.scale.setScalar(scale);
    return g;
  }

  function buildLedgerProp() {
    const g = new THREE.Group();
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.56, 0.06), new THREE.MeshStandardMaterial({ color: 0x7a2424, roughness: 0.72 }));
    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.52, 0.075), new THREE.MeshStandardMaterial({ color: 0xf7edd5, roughness: 0.9 }));
    pages.position.x = 0.015;
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.14), new THREE.MeshBasicMaterial({ color: 0xf5d682 }));
    label.position.set(0, 0.10, 0.038);
    g.add(cover, pages, label);
    assets.addInvertedHullInk(cover, 0.016, 0x1b1622);
    return g;
  }

  // =========================================================================
  // 2. ZONE 1 (x = 0): TINDAHAN NI ALING ROSA — 1844 MANILA STREET
  // =========================================================================
  const z1 = new THREE.Group();
  scene.add(z1);

  const z1GroundMat = new THREE.MeshStandardMaterial({ ...kit.pbrCobbleTex({ seed: 101, wet: false, rx: 10, ry: 8 }), bumpScale: 0.04, roughness: 0.9 });
  const z1Ground = new THREE.Mesh(new THREE.PlaneGeometry(36, 30), z1GroundMat);
  z1Ground.rotation.x = -Math.PI / 2; z1Ground.position.set(0, 0, 2); z1Ground.receiveShadow = true;
  z1.add(z1Ground);

  const z1RoadMat = new THREE.MeshStandardMaterial({ ...kit.pbrCobbleTex({ seed: 109, wet: false, rx: 14, ry: 3 }), bumpScale: 0.05, roughness: 0.88, color: 0xb8b0a4 });
  const z1Road = new THREE.Mesh(new THREE.PlaneGeometry(34, 4.8), z1RoadMat);
  z1Road.rotation.x = -Math.PI / 2; z1Road.position.set(0, 0.015, 5.2); z1Road.receiveShadow = true; z1.add(z1Road);

  const z1Scuff = assets.makeScuffOverlay(16, 12, { seed: 204 });
  z1Scuff.position.set(0, 0.025, 1.5);
  z1.add(z1Scuff);

  // Properly positioned Instanced 3D Grass Patches on roadside verges (NEVER on street/foreground!)
  const gL = assets.buildInstancedGrass(z1, { width: 7.5, depth: 4.2, count: 550, seed: 301 });
  gL.position.set(-9.2, 0, 0.4);
  const gR = assets.buildInstancedGrass(z1, { width: 7.5, depth: 4.2, count: 550, seed: 302 });
  gR.position.set(9.2, 0, 0.4);
  const gFar = assets.buildInstancedGrass(z1, { width: 26, depth: 3.6, count: 750, seed: 303 });
  gFar.position.set(0, 0, 9.6);

  // Hero Colonial Storefront placed cleanly at z = -4.8 (front face at z = -2.5 -> wide open porch!)
  const tindahan = assets.buildStorefront(z1, {
    width: 8.8, height: 6.8, depth: 4.6,
    wallColor: '#ebd8b8', trimColor: '#6d3e24', awningColor: '#a63429',
    signText: 'TINDAHAN NI ALING ROSA', seed: 401
  });
  tindahan.position.set(0, 0, -4.8);

  const leftShop = assets.buildStorefront(z1, {
    width: 6.4, height: 6.2, depth: 4.2,
    wallColor: '#dcc7a5', trimColor: '#4e3b2e', awningColor: '#2d5c52',
    signText: 'PANADERIA 1844', seed: 402
  });
  leftShop.position.set(-8.6, 0, -5.0);

  const rightShop = assets.buildStorefront(z1, {
    width: 6.6, height: 6.5, depth: 4.2,
    wallColor: '#e4cba8', trimColor: '#5c3422', awningColor: '#37517a',
    signText: 'BOTICA MANILA', seed: 403
  });
  rightShop.position.set(8.8, 0, -5.0);

  const skyline1 = assets.buildCitySkyline(z1, { count: 14, spread: 48, z: -20, seed: 409 });
  skyline1.position.set(0, 0, 0);

  // Swaying Branching Alpha-Cutout Leafy Trees
  const swayTrees = [];
  for (const [tx, tz, sc, sd] of [[-6.5, 0.8, 1.08, 501], [6.8, 0.8, 1.12, 502], [-11.5, 7.6, 1.2, 503], [11.2, 7.6, 1.15, 504]]) {
    const tr = assets.buildLeafyTree(z1, { scale: sc, seed: sd });
    tr.position.set(tx, 0, tz);
    swayTrees.push({ obj: tr, phase: sd * 0.13 });
  }

  // Wooden Tindahan Counter (z ∈ [-0.15, 0.65], x ∈ [-1.75, 1.75]) — Aling Rosa at z = -0.75, Pedro at z = 1.45 (>= 0.60 clearance!)
  const woodMat = new THREE.MeshStandardMaterial({ ...kit.pbrWoodTex({ seed: 601, base: '#8c5a32', line: '#4b2a12' }), bumpScale: 0.03, roughness: 0.78 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4c2d1b, roughness: 0.82 });
  const counterGrp = new THREE.Group();
  const cBase = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.92, 0.76), woodMat);
  cBase.position.y = 0.46; cBase.castShadow = true; cBase.receiveShadow = true;
  const cTop = new THREE.Mesh(new THREE.BoxGeometry(3.72, 0.10, 0.90), darkWoodMat);
  cTop.position.y = 0.95; cTop.castShadow = true; cTop.receiveShadow = true;
  for (let i = -3; i <= 3; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.78, 0.05), darkWoodMat);
    slat.position.set(i * 0.48, 0.46, 0.39);
    counterGrp.add(slat);
  }
  counterGrp.add(cBase, cTop);
  counterGrp.position.set(0, 0, 0.25);
  z1.add(counterGrp);

  // Porch timber posts behind Aling Rosa (z = -2.35, zero camera sightline occlusion!)
  for (const px of [-3.7, -1.95, 1.95, 3.7]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 3.3, 10), darkWoodMat);
    post.position.set(px, 1.65, -2.35); post.castShadow = true; z1.add(post);
  }
  const curb = new THREE.Mesh(new THREE.BoxGeometry(34, 0.14, 0.35), new THREE.MeshStandardMaterial({ color: 0x8f887d, roughness: 0.9 }));
  curb.position.set(0, 0.07, 2.75); curb.receiveShadow = true; z1.add(curb);

  // Stacked Burlap Rice Sacks flanking the counter
  const staticSacks = [
    [-2.55, 0, 0.15, 1.05, 12], [-3.25, 0, -0.05, 0.96, 13], [-2.88, 0.72, 0.05, 0.90, 14],
    [2.65, 0, 0.20, 1.02, 15], [3.35, 0, 0.0, 0.94, 16]
  ];
  for (const [sx, sy, sz, sc, sd] of staticSacks) {
    const sk = buildRiceSack(sc, sd);
    sk.position.set(sx, sy, sz);
    z1.add(sk);
  }

  // Hero Transferable Rice Sack (prominently visible on counter -> transfers to Pedro!)
  const heroSack = buildRiceSack(1.08, 77);
  heroSack.position.set(0.75, 1.00, 0.22);
  z1.add(heroSack);

  // Countertop details: Brass weighing scale & open ledger
  const scaleGrp = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a438, roughness: 0.35, metalness: 0.75 });
  const scPole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.42, 10), brassMat); scPole.position.y = 0.21;
  const scBar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.025), brassMat); scBar.position.y = 0.38;
  const scPanL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.03, 12), brassMat); scPanL.position.set(-0.16, 0.24, 0);
  const scPanR = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.03, 12), brassMat); scPanR.position.set(0.16, 0.24, 0);
  scaleGrp.add(scPole, scBar, scPanL, scPanR);
  scaleGrp.position.set(-1.25, 1.00, 0.22);
  z1.add(scaleGrp);

  const counterLedger = buildLedgerProp();
  counterLedger.rotation.x = -Math.PI / 2;
  counterLedger.position.set(-0.35, 1.04, 0.28);
  z1.add(counterLedger);

  // Ceramic tapayan jars placed cleanly along the porch wall (never blocking camera!)
  const clayMat = new THREE.MeshStandardMaterial({ color: 0x9c4b2d, roughness: 0.78 });
  for (const [jx, jz, jr] of [[-3.15, -1.65, 0.26], [3.15, -1.65, 0.28], [4.3, -0.45, 0.26]]) {
    const jar = new THREE.Mesh(new THREE.SphereGeometry(jr, 14, 12), clayMat);
    jar.scale.set(1, 1.28, 1); jar.position.set(jx, jr * 1.1, jz); jar.castShadow = true;
    const lip = new THREE.Mesh(new THREE.TorusGeometry(jr * 0.52, 0.04, 8, 14), clayMat);
    lip.rotation.x = Math.PI / 2; lip.position.set(jx, jr * 2.25, jz);
    z1.add(jar, lip);
  }
  const basketMat = new THREE.MeshStandardMaterial({ color: 0xb5864c, roughness: 0.9 });
  for (const [bx, bz, fruitCol] of [[-2.15, 0.85, 0xf2b705], [2.25, 0.85, 0xd94e2a]]) {
    const bsk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.30, 12), basketMat);
    bsk.position.set(bx, 0.15, bz); bsk.castShadow = true; z1.add(bsk);
    const fMat = new THREE.MeshStandardMaterial({ color: fruitCol, roughness: 0.65 });
    for (let k = 0; k < 5; k++) {
      const fr = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), fMat);
      fr.position.set(bx + Math.cos(k * 1.25) * 0.13, 0.32 + (k % 2) * 0.04, bz + Math.sin(k * 1.25) * 0.13);
      z1.add(fr);
    }
  }
  assets.buildClutterCluster(z1, { x: -4.6, z: -0.6, seed: 610 });
  assets.buildClutterCluster(z1, { x: 4.8, z: -0.9, seed: 611 });
  const cart1 = assets.buildCart(z1, { color: 0x7a4c28 });
  cart1.position.set(-5.8, 0, 3.6); cart1.rotation.y = 0.22;

  kit.glowLamp(z1, [-2.2, 3.15, -1.6], { color: 0xffd27d, intensity: 1.2, radius: 0.16 });
  kit.glowLamp(z1, [2.2, 3.15, -1.6], { color: 0xffd27d, intensity: 1.2, radius: 0.16 });

  const priceBoard = makeSignMesh(1.05, 0.85, (ctx, W, H) => {
    ctx.fillStyle = '#252b26'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f8f2d8'; ctx.font = 'bold 46px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('BIGAS', W / 2, H * 0.34, W - 36);
    ctx.fillStyle = '#ffe066'; ctx.font = 'bold 40px sans-serif';
    ctx.fillText('2 REALES', W / 2, H * 0.64, W - 36);
    ctx.fillStyle = '#ff9980'; ctx.font = 'bold 34px sans-serif';
    ctx.fillText('BAWAL UTANG!', W / 2, H * 0.88, W - 36);
  });
  priceBoard.group.position.set(-2.35, 2.35, -2.32);
  z1.add(priceBoard.group);

  // Storefront Wall Calendar mounted cleanly on porch wall (z = -2.32, always visible behind counter!)
  const shopCal = makeSignMesh(1.25, 1.42, (ctx, W, H, state) => {
    ctx.fillStyle = '#faf3e0'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#b72d25'; ctx.fillRect(0, 0, W, H * 0.26);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 48px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('DISYEMBRE 1844', W / 2, H * 0.18, W - 32);
    ctx.fillStyle = '#1b1622'; ctx.font = 'bold 165px sans-serif';
    ctx.fillText(state === 1 ? '31' : '30', W / 2, H * 0.68, W - 32);
    ctx.fillStyle = '#8b231d'; ctx.font = 'bold 42px sans-serif';
    ctx.fillText(state === 1 ? 'ARAW NG BAYAD!' : 'LUNES', W / 2, H * 0.88, W - 32);
    if (state === 1) {
      ctx.strokeStyle = '#d92626'; ctx.lineWidth = 18;
      ctx.beginPath(); ctx.arc(W / 2, H * 0.56, 128, 0, Math.PI * 2); ctx.stroke();
    }
  });
  shopCal.group.position.set(1.55, 2.40, -2.32);
  z1.add(shopCal.group);

  // =========================================================================
  // 3. ZONE 2 (x = 32): PEDRO'S BAHAY INTERIOR (SLEEP, KALDERO, DOOR FINALE)
  // =========================================================================
  const Z2X = 32;
  const z2 = new THREE.Group();
  z2.position.set(Z2X, 0, 0);
  scene.add(z2);

  const floorWood = new THREE.MeshStandardMaterial({ ...kit.pbrWoodTex({ seed: 701, base: '#7d502d', line: '#3e220f', rx: 6, ry: 6 }), bumpScale: 0.03, roughness: 0.85 });
  const wallWood = new THREE.MeshStandardMaterial({ map: assets.makePaintedTex({ base: '#dfbe8f', accent: '#bc9662', strokes: 55, seed: 702 }), roughness: 0.88 });
  const z2Floor = new THREE.Mesh(new THREE.PlaneGeometry(11, 10.6), floorWood);
  z2Floor.rotation.x = -Math.PI / 2; z2Floor.receiveShadow = true;
  const z2BackWall = new THREE.Mesh(new THREE.BoxGeometry(11, 5.6, 0.24), wallWood);
  z2BackWall.position.set(0, 2.8, -3.9); z2BackWall.receiveShadow = true;
  const z2LeftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 5.6, 10.6), wallWood);
  z2LeftWall.position.set(-5.4, 2.8, 0.8); z2LeftWall.receiveShadow = true;
  const z2RightWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 5.6, 10.6), wallWood);
  z2RightWall.position.set(4.4, 2.8, 0.8); z2RightWall.receiveShadow = true;
  z2.add(z2Floor, z2BackWall, z2LeftWall, z2RightWall);

  // Clean wainscoting baseboard along back wall (no foreground pillars)
  const z2Base = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.35, 0.12), darkWoodMat); z2Base.position.set(0, 0.175, -3.74); z2.add(z2Base);
  for (const rx of [-3.6, -1.2, 1.2, 3.4]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 10.2), darkWoodMat);
    beam.position.set(rx, 4.95, 0.8); z2.add(beam);
  }
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.7, 0.16), darkWoodMat);
  winFrame.position.set(-2.6, 2.75, -3.76);
  const winGlowMat = new THREE.MeshBasicMaterial({ color: 0x1d2b53 });
  const winPane = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 1.45), winGlowMat);
  winPane.position.set(-2.6, 2.75, -3.66);
  z2.add(winFrame, winPane);
  for (const mx of [-3.05, -2.6, -2.15]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.48, 0.06), darkWoodMat);
    bar.position.set(mx, 2.75, -3.64); z2.add(bar);
  }
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.05, 0.06), darkWoodMat);
  hBar.position.set(-2.6, 2.75, -3.64); z2.add(hBar);

  const z2Shaft = kit.lightShaft(z2, [-2.6, 2.9, -3.5], [-1.5, 0.2, -0.5], { color: 0x7ba7ff, opacity: 0.18, radiusTop: 0.85, radiusBottom: 1.85 });
  kit.glowLamp(z2, [0.4, 3.6, -2.2], { color: 0xffc66d, intensity: 1.5, radius: 0.18 });

  // PEDRO'S BED (x = -2.6, z = -1.6) — Head rests DIRECTLY on pillow, blanket draped cleanly over torso!
  const bedGrp = new THREE.Group();
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.48, 1.45), darkWoodMat);
  bedFrame.position.y = 0.24; bedFrame.castShadow = true; bedFrame.receiveShadow = true;
  const bedHead = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.25, 1.50), darkWoodMat);
  bedHead.position.set(-1.32, 0.62, 0); bedHead.castShadow = true;
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.22, 1.32), new THREE.MeshStandardMaterial({ color: 0xe8d8b2, roughness: 0.9 }));
  mattress.position.y = 0.58; mattress.receiveShadow = true;
  const pillow = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), new THREE.MeshStandardMaterial({ color: 0xfaf7ef, roughness: 0.85 }));
  pillow.scale.set(0.85, 0.42, 1.35);
  pillow.position.set(-0.92, 0.78, 0); pillow.castShadow = true;
  const blanketTex = assets.makePaintedTex({ base: '#3d6ea3', accent: '#284a70', strokes: 45, seed: 709 });
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.28, 1.38), new THREE.MeshStandardMaterial({ map: blanketTex, roughness: 0.88 }));
  blanket.position.set(0.32, 0.84, 0.08); blanket.castShadow = true;
  bedGrp.add(bedFrame, bedHead, mattress, pillow, blanket);
  bedGrp.position.set(-2.6, 0, -1.6);
  z2.add(bedGrp);

  // Wall Peg beside bed with Pedro's REMOVED Salakot hanging while he sleeps!
  const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 8), darkWoodMat);
  peg.rotation.x = Math.PI / 2; peg.position.set(-4.35, 1.85, -3.68);
  const hungSalakot = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.24, 16), new THREE.MeshStandardMaterial({ color: 0xc2934b, roughness: 0.85 }));
  hungSalakot.rotation.x = Math.PI / 2; hungSalakot.position.set(-4.35, 1.82, -3.55);
  z2.add(peg, hungSalakot);

  const nightStand = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.56), darkWoodMat);
  nightStand.position.set(-4.35, 0.31, -1.55); nightStand.castShadow = true; z2.add(nightStand);
  kit.glowLamp(z2, [-4.35, 0.82, -1.55], { color: 0xffb84d, intensity: 1.1, radius: 0.10 });

  // Zone 2 Wall Calendar (switches from DISYEMBRE 30 -> ENERO 1, 1845)
  const roomCal = makeSignMesh(1.30, 1.48, (ctx, W, H, state) => {
    ctx.fillStyle = '#fdf6e4'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = state === 1 ? '#1e7845' : '#b72d25'; ctx.fillRect(0, 0, W, H * 0.27);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 48px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(state === 1 ? 'ENERO 1845' : 'DISYEMBRE 1844', W / 2, H * 0.19, W - 32);
    ctx.fillStyle = '#1b1622'; ctx.font = 'bold 170px sans-serif';
    ctx.fillText(state === 1 ? '1' : '30', W / 2, H * 0.69, W - 32);
    ctx.fillStyle = state === 1 ? '#1e7845' : '#8b231d'; ctx.font = 'bold 44px sans-serif';
    ctx.fillText(state === 1 ? 'MIYERKULES!' : 'LUNES', W / 2, H * 0.89, W - 32);
  });
  roomCal.group.position.set(0.35, 2.60, -3.72);
  z2.add(roomCal.group);

  // Hearth & Kaldero Cooking Stove (x = 1.6, z = -2.35) + Rising Steam
  const kalanGrp = new THREE.Group();
  const kalanBase = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.82, 0.92), new THREE.MeshStandardMaterial({ ...kit.pbrBrickTex({ seed: 720 }), bumpScale: 0.04, roughness: 0.9 }));
  kalanBase.position.y = 0.41; kalanBase.castShadow = true; kalanBase.receiveShadow = true;
  const embers = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.25, 0.25), new THREE.MeshBasicMaterial({ color: 0xff6b22 }));
  embers.position.set(0, 0.35, 0.38);
  const kaldero = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.29, 0.36, 18), new THREE.MeshStandardMaterial({ color: 0xaab2ba, roughness: 0.38, metalness: 0.68 }));
  kaldero.position.y = 1.00; kaldero.castShadow = true;
  const kalderoLid = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.34, 0.10, 18), new THREE.MeshStandardMaterial({ color: 0xc4cbd2, roughness: 0.35, metalness: 0.72 }));
  kalderoLid.position.y = 1.22;
  kalanGrp.add(kalanBase, embers, kaldero, kalderoLid);
  kalanGrp.position.set(1.6, 0, -2.35);
  z2.add(kalanGrp);

  const riceSteam = kit.softSmoke(z2, { count: 10, color: 0xffffff, baseY: 1.32, spread: 0.28, x: 1.6, z: -2.35 });
  const homeSack = buildRiceSack(0.95, 78);
  homeSack.position.set(-0.35, 0, -2.45);
  z2.add(homeSack);

  const banga = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), clayMat);
  banga.scale.set(1, 1.22, 1); banga.position.set(3.2, 0.36, -2.9); banga.castShadow = true; z2.add(banga);
  for (let f = 0; f < 4; f++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.52, 8), darkWoodMat);
    log.rotation.z = Math.PI / 2; log.position.set(1.6, 0.08 + (f % 2) * 0.08, -1.85 + Math.floor(f / 2) * 0.12);
    z2.add(log);
  }

  // Woven rug & Wooden Dining Table (x = -0.35, z = 1.35)
  const rugTex = assets.makePaintedTex({ base: '#9e4736', accent: '#d9a441', strokes: 40, seed: 731 });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.5), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.95 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(0.2, 0.012, 0.95); rug.receiveShadow = true; z2.add(rug);

  const tableGrp = new THREE.Group();
  const tTop = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.10, 0.92), darkWoodMat);
  tTop.position.y = 0.80; tTop.castShadow = true; tTop.receiveShadow = true;
  for (const [lx, lz] of [[-0.60, -0.34], [0.60, -0.34], [-0.60, 0.34], [0.60, 0.34]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.80, 0.09), darkWoodMat);
    leg.position.set(lx, 0.40, lz); leg.castShadow = true; tableGrp.add(leg);
  }
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.12, 0.14, 16), new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.5 }));
  bowl.position.set(-0.18, 0.92, 0.05);
  const riceMound = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }));
  riceMound.scale.set(1, 0.55, 1); riceMound.position.set(-0.18, 0.99, 0.05);
  const pitcher = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.28, 12), clayMat);
  pitcher.position.set(0.38, 0.99, -0.15);
  tableGrp.add(tTop, bowl, riceMound, pitcher);
  tableGrp.position.set(-0.45, 0, 1.35);
  z2.add(tableGrp);

  // Hinged Wooden Door on right wall (x = 4.24, z = 0.2) + Sunlit Exterior Porch
  const doorPivot = new THREE.Group();
  doorPivot.position.set(4.24, 0, -0.58);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.55, 1.25), darkWoodMat);
  doorPanel.position.set(0, 1.275, 0.625); doorPanel.castShadow = true;
  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), brassMat);
  doorKnob.position.set(-0.11, 1.18, 1.06);
  doorPivot.add(doorPanel, doorKnob);
  z2.add(doorPivot);

  const extBack = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 5.5), new THREE.MeshBasicMaterial({ color: 0x9cd0ff }));
  extBack.rotation.y = -Math.PI / 2; extBack.position.set(7.4, 2.6, 0.2); z2.add(extBack);
  const extFloor = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 5.5), z1GroundMat);
  extFloor.rotation.x = -Math.PI / 2; extFloor.position.set(6.0, 0.01, 0.2); z2.add(extFloor);

  // =========================================================================
  // 4. ZONE 3 (x = 64): MANILA PLAZA / TOWN SQUARE (NEW YEAR SHOCK)
  // =========================================================================
  const Z3X = 64;
  const z3 = new THREE.Group();
  z3.position.set(Z3X, 0, 0);
  scene.add(z3);

  const z3Ground = new THREE.Mesh(new THREE.PlaneGeometry(34, 28), z1GroundMat);
  z3Ground.rotation.x = -Math.PI / 2; z3Ground.position.set(0, 0, 1.5); z3Ground.receiveShadow = true;
  z3.add(z3Ground);
  const g3L = assets.buildInstancedGrass(z3, { width: 7, depth: 5, count: 420, seed: 801 });
  g3L.position.set(-9.5, 0, 1.5);
  const g3R = assets.buildInstancedGrass(z3, { width: 7, depth: 5, count: 420, seed: 802 });
  g3R.position.set(9.5, 0, 1.5);

  const churchMat = new THREE.MeshStandardMaterial({ map: assets.makePaintedTex({ base: '#dfd0b8', accent: '#b7a07e', strokes: 65, seed: 805 }), roughness: 0.88 });
  const churchTower = new THREE.Mesh(new THREE.BoxGeometry(4.2, 8.8, 3.8), churchMat);
  churchTower.position.set(-5.4, 4.4, -7.4); churchTower.castShadow = true;
  const churchRoof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.6, 4), new THREE.MeshStandardMaterial({ color: 0x9b3b2c, roughness: 0.85 }));
  churchRoof.rotation.y = Math.PI / 4; churchRoof.position.set(-5.4, 10.0, -7.4);
  const bellPivot = new THREE.Group(); bellPivot.position.set(-5.4, 7.6, -5.4);
  const churchBell = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.58, 14), brassMat);
  churchBell.position.y = -0.35;
  bellPivot.add(churchBell);
  z3.add(churchTower, churchRoof, bellPivot);

  const plazaShopR = assets.buildStorefront(z3, {
    width: 6.8, height: 6.2, depth: 4.0,
    wallColor: '#e6d2b3', trimColor: '#5a3622', awningColor: '#2c5b7c',
    signText: 'PLAZA MAYOR 1845', seed: 810
  });
  plazaShopR.position.set(6.8, 0, -5.5);

  for (const [tx, tz, sc, sd] of [[-7.6, -1.2, 1.15, 815], [7.8, 1.0, 1.1, 816]]) {
    const tr = assets.buildLeafyTree(z3, { scale: sc, seed: sd });
    tr.position.set(tx, 0, tz);
    swayTrees.push({ obj: tr, phase: sd * 0.17 });
  }

  const plazaBase = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.1, 1.4), new THREE.MeshStandardMaterial({ ...kit.pbrBrickTex({ seed: 820 }), bumpScale: 0.04, roughness: 0.9 }));
  plazaBase.position.set(0, 0.55, -3.2); plazaBase.castShadow = true; plazaBase.receiveShadow = true;
  z3.add(plazaBase);

  // Auto-fitted Plaza Calendar text (maxWidth guarantees ZERO edge clipping!)
  const plazaCal = makeSignMesh(3.2, 2.6, (ctx, W, H, state) => {
    ctx.fillStyle = '#fff9eb'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = state === 0 ? '#b72d25' : '#187544'; ctx.fillRect(0, 0, W, H * 0.28);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 38px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(state === 0 ? 'LUNES — DIS 30' : 'MIYERKULES — ENERO 1', W / 2, H * 0.19, W - 40);
    ctx.fillStyle = '#1b1622'; ctx.font = 'bold 142px sans-serif';
    ctx.fillText(state === 0 ? '1844' : '1845!', W / 2, H * 0.68, W - 40);
    ctx.fillStyle = state === 0 ? '#8c231c' : '#d67818'; ctx.font = 'bold 40px sans-serif';
    ctx.fillText(state === 0 ? 'DISYEMBRE 30' : 'BAGONG TAON NA!', W / 2, H * 0.89, W - 40);
  });
  plazaCal.group.position.set(0, 2.50, -3.15);
  z3.add(plazaCal.group);

  const cColors = [0xe84a3c, 0xf2c94c, 0x2f80ed, 0x27ae60, 0xf2994a];
  const lampPostMat = new THREE.MeshStandardMaterial({ color: 0x24262e, roughness: 0.45, metalness: 0.7 });
  for (const [lx, lz] of [[-4.4, -1.6], [4.4, -1.6]]) {
    const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.8, 10), lampPostMat);
    lp.position.set(lx, 1.9, lz); lp.castShadow = true; z3.add(lp);
    kit.glowLamp(z3, [lx, 3.95, lz], { color: 0xffe299, intensity: 1.4, radius: 0.18 });
  }
  for (const bx of [-4.8, 4.8]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.48, 0.55), darkWoodMat);
    bench.position.set(bx, 0.24, 1.9); bench.castShadow = true; z3.add(bench);
  }
  for (let b = 0; b < 11; b++) {
    const u = b / 10;
    const fx = -5.5 + u * 11.0;
    const fy = 4.6 - Math.sin(u * Math.PI) * 0.65;
    const flag = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 3), new THREE.MeshBasicMaterial({ color: cColors[b % cColors.length], side: THREE.DoubleSide }));
    flag.rotation.x = Math.PI; flag.position.set(fx, fy, -1.4); z3.add(flag);
  }

  const confetti = [];
  let _cs = 888; const confRnd = () => { _cs = (_cs * 1664525 + 1013904223) >>> 0; return _cs / 4294967296; };
  for (let i = 0; i < 36; i++) {
    const cf = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.12), new THREE.MeshBasicMaterial({ color: cColors[i % cColors.length], side: THREE.DoubleSide }));
    const cx = (confRnd() - 0.5) * 9.5, cy = 1.6 + confRnd() * 4.5, cz = (confRnd() - 0.5) * 6.0;
    cf.position.set(cx, cy, cz);
    z3.add(cf);
    confetti.push({ mesh: cf, x: cx, y: cy, z: cz, spd: 0.4 + confRnd() * 0.6, ph: confRnd() * 6.28 });
  }

  // =========================================================================
  // 5. ZONE 4 (x = 96): PALACIO DEL GOBERNADOR-HENERAL (1844 DECREE & MAP)
  // =========================================================================
  const Z4X = 96;
  const z4 = new THREE.Group();
  z4.position.set(Z4X, 0, 0);
  scene.add(z4);

  const palFloor = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), new THREE.MeshStandardMaterial({ ...kit.pbrWoodTex({ seed: 901, base: '#5e341c', line: '#2b1408', rx: 6, ry: 6 }), bumpScale: 0.03, roughness: 0.65 }));
  palFloor.rotation.x = -Math.PI / 2; palFloor.receiveShadow = true;
  const palWallMat = new THREE.MeshStandardMaterial({ map: assets.makePaintedTex({ base: '#6e2824', accent: '#4d1916', strokes: 60, seed: 902 }), roughness: 0.82 });
  const palBack = new THREE.Mesh(new THREE.BoxGeometry(14, 6.4, 0.28), palWallMat);
  palBack.position.set(0, 3.2, -3.8); palBack.receiveShadow = true;
  const palLeft = new THREE.Mesh(new THREE.BoxGeometry(0.28, 6.4, 12), palWallMat);
  palLeft.position.set(-6.8, 3.2, 1.5);
  z4.add(palFloor, palBack, palLeft);
  const z4Base = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.42, 0.14), darkWoodMat); z4Base.position.set(0, 0.21, -3.62); z4.add(z4Base);

  kit.lightShaft(z4, [-3.8, 4.8, -3.2], [0.2, 0.2, 0.4], { color: 0xffe4a1, opacity: 0.16, radiusTop: 0.9, radiusBottom: 2.2 });
  kit.glowLamp(z4, [-1.5, 1.65, 0.15], { color: 0xffd07a, intensity: 1.6, radius: 0.13 });

  // Mahogany Desk (z ∈ [-0.45, 0.45], Governor stands at z = -1.05 -> clean sightline!)
  const deskGrp = new THREE.Group();
  const deskBody = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.86, 0.90), darkWoodMat);
  deskBody.position.y = 0.43; deskBody.castShadow = true; deskBody.receiveShadow = true;
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.10, 1.02), new THREE.MeshStandardMaterial({ color: 0x3b1f12, roughness: 0.5 }));
  deskTop.position.y = 0.90; deskTop.castShadow = true; deskTop.receiveShadow = true;
  const decreePaper = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.02, 0.52), new THREE.MeshStandardMaterial({ color: 0xf7ebd0, roughness: 0.9 }));
  decreePaper.position.set(0, 0.96, 0.08);
  const waxSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.025, 14), new THREE.MeshStandardMaterial({ color: 0xc22222, roughness: 0.5 }));
  waxSeal.position.set(0.22, 0.98, 0.20);
  deskGrp.add(deskBody, deskTop, decreePaper, waxSeal);
  deskGrp.position.set(0, 0, 0.0);
  z4.add(deskGrp);

  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 8.0), new THREE.MeshStandardMaterial({ color: 0x8a1c1c, roughness: 0.92 }));
  carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, 0.015, 0.5); carpet.receiveShadow = true; z4.add(carpet);
  const curtMat = new THREE.MeshStandardMaterial({ color: 0x7a161a, roughness: 0.85 });
  for (const cx of [-4.8, -3.1]) {
    const curt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.4, 10), curtMat);
    curt.position.set(cx, 2.9, -3.5); z4.add(curt);
  }
  const bookCols = [0x2c4a3e, 0x702626, 0x263c5e];
  for (let k = 0; k < 3; k++) {
    const bk = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.09, 0.32), new THREE.MeshStandardMaterial({ color: bookCols[k], roughness: 0.8 }));
    bk.position.set(-1.15, 1.00 + k * 0.095, -0.05); bk.rotation.y = k * 0.14; bk.castShadow = true; z4.add(bk);
  }
  const inkwell = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.10, 10), brassMat);
  inkwell.position.set(0.65, 1.00, 0.05); z4.add(inkwell);
  const quill = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.34, 6), new THREE.MeshStandardMaterial({ color: 0xfaf7ef, roughness: 0.7 }));
  quill.position.set(0.70, 1.15, 0.05); quill.rotation.z = -0.35; z4.add(quill);
  const royalCrest = new THREE.Mesh(new THREE.CircleGeometry(0.58, 20), new THREE.MeshStandardMaterial({ color: 0xd9a738, roughness: 0.4, metalness: 0.6 }));
  royalCrest.position.set(0, 3.65, -3.62); z4.add(royalCrest);

  // Asia-Philippines Calendar Lag Map Board
  const asiaMap = makeSignMesh(2.45, 1.85, (ctx, W, H) => {
    ctx.fillStyle = '#d9ecf7'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#89b872';
    ctx.beginPath(); ctx.ellipse(W * 0.34, H * 0.44, W * 0.25, H * 0.27, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3b572d'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#e5a93c';
    ctx.beginPath(); ctx.ellipse(W * 0.74, H * 0.56, W * 0.07, H * 0.18, 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#734a0c'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#1b1622'; ctx.font = 'bold 32px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('ASYA (ENERO 1)', W * 0.34, H * 0.38, W * 0.46);
    ctx.fillStyle = '#a81f1a'; ctx.font = 'bold 34px sans-serif';
    ctx.fillText('PILIPINAS', W * 0.74, H * 0.30, W * 0.36);
    ctx.fillText('-1 ARAW!', W * 0.74, H * 0.85, W * 0.36);
    ctx.strokeStyle = '#d62828'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(W * 0.56, H * 0.52); ctx.lineTo(W * 0.66, H * 0.52); ctx.stroke();
  });
  asiaMap.group.position.set(-2.45, 2.25, -2.55);
  asiaMap.group.rotation.y = 0.22;
  z4.add(asiaMap.group);

  // Giant Royal 1844 Calendar Easel (positioned cleanly to the right at x = 2.45, z = -1.95 so it NEVER blocks Gobernador!)
  const easelStand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.8, 0.14), darkWoodMat);
  easelStand.position.set(2.45, 1.35, -2.18); easelStand.rotation.x = -0.14;
  z4.add(easelStand);

  const royalCal = makeSignMesh(1.95, 2.25, (ctx, W, H, state) => {
    ctx.fillStyle = '#fdf5e2'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = state === 2 ? '#1d7545' : '#a82520'; ctx.fillRect(0, 0, W, H * 0.25);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 42px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(state === 2 ? 'ENERO 1845' : 'DISYEMBRE 1844', W / 2, H * 0.17, W - 36);
    ctx.fillStyle = '#1b1622'; ctx.font = 'bold 168px sans-serif';
    ctx.fillText(state === 2 ? '1' : '31', W / 2, H * 0.65, W - 36);
    ctx.fillStyle = state === 2 ? '#1d7545' : '#801c18'; ctx.font = 'bold 40px sans-serif';
    ctx.fillText(state === 2 ? 'DERETSO NA!' : 'MARTES', W / 2, H * 0.80, W - 36);
    if (state === 1) {
      ctx.strokeStyle = '#e01f1f'; ctx.lineWidth = 28; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(W * 0.18, H * 0.34); ctx.lineTo(W * 0.82, H * 0.78); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(W * 0.82, H * 0.34); ctx.lineTo(W * 0.18, H * 0.78); ctx.stroke();
      ctx.fillStyle = '#e01f1f'; ctx.font = 'bold 48px sans-serif';
      ctx.fillText('BURADO!', W / 2, H * 0.96, W - 36);
    }
  });
  royalCal.group.position.set(2.45, 2.15, -1.95);
  royalCal.group.rotation.y = -0.20;
  z4.add(royalCal.group);

  // =========================================================================
  // 6. CAST — REAL 4-LAYER actor() RIGS FROM stickman.js (3 DISTINCT SILHOUETTES)
  // =========================================================================
  const pedro = kit.actor(scene, {
    bodyType: 'thin', outfitPreset: 'tunic', shirt: '#3a7a5f', accent: '#e8b84b',
    belt: '#5c3a21', hair: 'spiky', hairColor: '#2d1c12', headband: '#c93b2b',
    hat2d: 'salakot', hatColor: '#c99b4e', hatAccent: '#7a451c',
    scale: CHAR_RATIOS.adult * 1.02, fabricPattern: 'quilted'
  });

  const alingRosa = kit.actor(scene, {
    bodyType: 'short', outfitPreset: 'overalls', shirt: '#b83c4a', accent: '#3d5a80',
    neckColor: '#e6a838', belt: '#4a2b18', hair: 'bun', hairColor: '#362319',
    sideHair: true, hat2d: 'none',
    scale: CHAR_RATIOS.elder * 1.05, fabricPattern: 'quilted'
  });

  const gobernador = kit.actor(scene, {
    bodyType: 'tall', outfitPreset: 'official', shirt: '#1f2e4d', accent: '#f2c344',
    belt: '#3b2012', hair: 'parted', hairColor: '#5c5856',
    hat2d: 'shako', hatColor: '#b52a24', hatAccent: '#f2c344',
    monocle: true, goatee: true,
    scale: CHAR_RATIOS.tall * 1.0, fabricPattern: 'quilted'
  });

  const town1 = kit.actor(scene, {
    bodyType: 'short', outfitPreset: 'overalls', shirt: '#c97b2b', accent: '#4f6d4a',
    neckColor: '#c93b2b', hair: 'spiky', hairColor: '#2b1b12', hat2d: 'newsboy', hatColor: '#7a5230',
    scale: CHAR_RATIOS.elder * 0.98
  });
  const town2 = kit.actor(scene, {
    bodyType: 'thin', outfitPreset: 'tunic', shirt: '#5e4b8b', accent: '#e0b84c',
    hair: 'bun', hairColor: '#241710', sideHair: true, hat2d: 'none',
    scale: CHAR_RATIOS.adult * 0.96
  });
  const town3 = kit.actor(scene, {
    bodyType: 'tall', outfitPreset: 'tunic', shirt: '#2f6c8a', accent: '#d99b38',
    hair: 'parted', hairColor: '#382519', hat2d: 'salakot', hatColor: '#b88c44',
    scale: CHAR_RATIOS.tall * 0.95
  });

  // Physical Held Props
  const rosaHeldLedger = buildLedgerProp();
  rosaHeldLedger.scale.setScalar(0.88);
  scene.add(rosaHeldLedger);
  const govStamp = new THREE.Group();
  const stBase = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.08, 12), brassMat);
  const stHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.24, 10), darkWoodMat);
  stHandle.position.y = 0.16;
  govStamp.add(stBase, stHandle);
  scene.add(govStamp);
  const pedroLadle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.68, 8), darkWoodMat);
  scene.add(pedroLadle);

  // =========================================================================
  // 7. 2D COMIC CAPTIONS (-2/60s LEAD) & 2D COMIC VFX OVERLAY (HUD SCENE)
  // =========================================================================
  const hudCanvas = document.createElement('canvas');
  hudCanvas.width = 540; hudCanvas.height = 960;
  const hctx = hudCanvas.getContext('2d');
  const hudTex = new THREE.CanvasTexture(hudCanvas);
  hudTex.colorSpace = THREE.SRGBColorSpace;
  hudTex.minFilter = THREE.LinearFilter;
  const hudScene = new THREE.Scene();
  const hudCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 10);
  const hudMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.MeshBasicMaterial({ map: hudTex, transparent: true, depthTest: false, depthWrite: false })
  );
  hudScene.add(hudMesh);

  const CAPTIONS = [
    [0.0,  2.4,  'NANGUTANG NG', '#ffe047'],
    [2.4,  4.8,  'ISANG SAKONG BIGAS!', '#ffffff'],
    [4.8,  7.5,  'HINDI DARATING?!', '#ff5e4d'],
    [8.6,  11.0, 'LUNES SA MAYNILA', '#ffe047'],
    [11.0, 13.2, 'TINDAHAN NI ALING ROSA', '#ffffff'],
    [13.4, 16.0, 'PAUTANG NG BIGAS!', '#ffffff'],
    [16.0, 18.7, 'SA DISYEMBRE 31!', '#ffe047'],
    [19.1, 21.1, 'NAPATAAS ANG KILAY!', '#ff8c42'],
    [21.3, 23.3, 'BUKAS NA YUN AH!', '#ff5e4d'],
    [23.3, 25.5, 'DALAWANG PASKO NA!', '#ffe047'],
    [25.8, 27.8, 'KUMPYANSANG NGUMITI', '#ffffff'],
    [28.0, 29.6, 'ISULAT SA PAPEL!', '#ffe047'],
    [29.8, 32.6, 'IBINIGAY ANG BIGAS', '#ffffff'],
    [33.3, 36.2, 'MAHIMBING NA NATULOG', '#9cd4ff'],
    [36.4, 39.8, 'NAGULAT ANG BAYAN!', '#ff5e4d'],
    [40.0, 43.4, 'LUNES → MIYERKULES?!', '#ffe047'],
    [43.4, 46.8, 'BAGONG TAON AGAD!', '#5ef28f'],
    [47.2, 49.0, 'PAANO NANGYARI YUN?!', '#ffe047'],
    [49.5, 53.2, 'PANAHON NG KASTILA', '#ffffff'],
    [53.2, 56.9, 'NAHULING KALENDARYO', '#ff8c42'],
    [57.2, 61.4, 'UTOS NG GOBERNADOR!', '#ffe047'],
    [61.4, 65.8, 'BURAHIN ANG ARAW!', '#ff5e4d'],
    [66.0, 69.6, 'DIS 30 → ENERO 1!', '#5ef28f'],
    [69.8, 74.8, 'WALANG DISYEMBRE 31!', '#ffe047'],
    [75.4, 78.3, 'TUWANG-TUWANG NAGSAING', '#ffffff'],
    [78.5, 81.9, 'BIGLANG KUMATOK!', '#ff5e4d'],
    [82.2, 84.9, 'SI ALING ROSA!', '#ffe047'],
    [85.2, 88.0, 'PETSA LANG BINURA!', '#ff8c42'],
    [88.0, 91.1, 'UTANG MO, AKO MAGBUBURA!', '#ff5e4d']
  ];

  const PEDRO_SPEAK = [[13.4, 18.6], [28.0, 29.4]];
  const ROSA_SPEAK  = [[21.3, 25.4], [85.2, 91.0]];
  const GOV_SPEAK   = [[57.2, 65.7]];

  function drawHudVfx(t) {
    hctx.clearRect(0, 0, 540, 960);

    // 1. Anime Speed Lines VFX on high-energy beats
    const speedActive = (t < 1.2) || (t >= 36.4 && t < 38.0) || (t >= 61.4 && t < 64.8) || (t >= 79.8 && t < 81.5) || (t >= 85.2 && t < 86.2);
    if (speedActive) {
      hctx.save();
      hctx.strokeStyle = 'rgba(255,255,255,0.42)';
      hctx.lineWidth = 3;
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2 + Math.sin(t * 18 + i) * 0.04;
        const r1 = 230 + (i % 3) * 35;
        const r2 = 580;
        hctx.beginPath();
        hctx.moveTo(270 + Math.cos(ang) * r1, 440 + Math.sin(ang) * r1);
        hctx.lineTo(270 + Math.cos(ang) * r2, 440 + Math.sin(ang) * r2);
        hctx.stroke();
      }
      hctx.restore();
    }

    // 2. Floating Zzz VFX while Pedro sleeps (t = 33.3 - 36.2)
    if (t >= 33.3 && t < 36.2) {
      hctx.save();
      hctx.font = '900 36px sans-serif';
      hctx.strokeStyle = '#14121b'; hctx.lineWidth = 7;
      hctx.fillStyle = '#bfe3ff';
      for (let k = 0; k < 3; k++) {
        const u = ((t - 33.3) * 0.75 + k * 0.33) % 1;
        const zx = 215 + Math.sin(u * 5 + k) * 18 + k * 24;
        const zy = 415 - u * 130;
        hctx.globalAlpha = Math.sin(u * Math.PI);
        hctx.strokeText('Z', zx, zy); hctx.fillText('Z', zx, zy);
      }
      hctx.restore();
    }

    // 3. Comic "TOK! TOK!" burst on door knock (t = 79.8 - 81.6)
    if (t >= 79.8 && t < 81.6) {
      const pop = Math.min(1, (t - 79.8) * 6);
      hctx.save();
      hctx.translate(385, 290);
      hctx.rotate(-0.14 + Math.sin(t * 28) * 0.05);
      hctx.scale(0.85 + 0.25 * pop, 0.85 + 0.25 * pop);
      hctx.font = '900 44px sans-serif'; hctx.textAlign = 'center';
      hctx.strokeStyle = '#14121b'; hctx.lineWidth = 10;
      hctx.fillStyle = '#ffeb3b';
      hctx.strokeText('TOK! TOK!', 0, 0); hctx.fillText('TOK! TOK!', 0, 0);
      hctx.restore();
    }

    // 4. Comic Sweat Drops on Pedro during finale confrontation (t = 85.2 - 91.1)
    if (t >= 85.2) {
      hctx.save();
      hctx.fillStyle = '#6ec6ff'; hctx.strokeStyle = '#14121b'; hctx.lineWidth = 3;
      const dropY = 350 + ((t * 95) % 45);
      hctx.beginPath(); hctx.arc(130, dropY, 9, 0, Math.PI * 2); hctx.fill(); hctx.stroke();
      hctx.restore();
    }

    // 4b. Pass 8-10 Comedy Sparkles on Pedro's smug victory (t = 69.8 - 75.0)
    if (t >= 69.8 && t < 75.0) {
      hctx.save();
      hctx.fillStyle = '#ffe96b'; hctx.strokeStyle = '#14121b'; hctx.lineWidth = 3;
      for (let k = 0; k < 4; k++) {
        const sx = 120 + k * 95 + Math.sin(t * 4 + k) * 14;
        const sy = 240 + (k % 2) * 90 + Math.cos(t * 5 + k) * 12;
        const r = 8 + Math.sin(t * 9 + k * 2) * 4;
        hctx.beginPath();
        hctx.moveTo(sx, sy - r * 1.8); hctx.lineTo(sx + r * 0.5, sy - r * 0.5);
        hctx.lineTo(sx + r * 1.8, sy); hctx.lineTo(sx + r * 0.5, sy + r * 0.5);
        hctx.lineTo(sx, sy + r * 1.8); hctx.lineTo(sx - r * 0.5, sy + r * 0.5);
        hctx.lineTo(sx - r * 1.8, sy); hctx.lineTo(sx - r * 0.5, sy - r * 0.5);
        hctx.closePath(); hctx.fill(); hctx.stroke();
      }
      hctx.restore();
    }

    // 5. Comic "?" VFX stamps
    if ((t >= 19.1 && t < 20.9) || (t >= 47.2 && t < 49.0)) {
      const bob = Math.sin(t * 14) * 8;
      hctx.save();
      hctx.font = '900 66px sans-serif'; hctx.textAlign = 'center';
      hctx.strokeStyle = '#14121b'; hctx.lineWidth = 12;
      hctx.fillStyle = '#ffe047';
      hctx.strokeText('?', 395, 255 + bob); hctx.fillText('?', 395, 255 + bob);
      hctx.restore();
    }

    // 6. Bold Outlined 1-3 Word Comic Captions (-2/60s lead-in, safe zone y = 755 / 960, maxWidth = 468!)
    const leadT = t + 2 / 60;
    let activeCap = null;
    for (const c of CAPTIONS) {
      if (leadT >= c[0] && leadT < c[1]) { activeCap = c; break; }
    }
    if (activeCap) {
      const [cs, ce, text, col] = activeCap;
      const age = Math.max(0, leadT - cs);
      const popScale = age < 0.14 ? (0.76 + 0.30 * sstep(0, 0.14, age)) : 1.0 + Math.sin(age * 6) * 0.012;
      hctx.save();
      hctx.translate(270, 755);
      hctx.scale(popScale, popScale);
      hctx.font = '900 38px "Impact", "Arial Black", sans-serif';
      hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
      hctx.lineJoin = 'round';
      hctx.strokeStyle = '#14121b'; hctx.lineWidth = 13;
      hctx.strokeText(text, 0, 4, 468);
      hctx.fillStyle = col;
      hctx.fillText(text, 0, 0, 468);
      hctx.restore();
    }
    hudTex.needsUpdate = true;
  }

  // =========================================================================
  // 8. 22-SHOT CINEMATIC CAMERA RIG (9:16 Portrait Safe-Zone Calibrated!)
  // =========================================================================
  const camRig = rig.createCameraRig(camera);
  const SHOTS = [
    // Shot 1 (0.0-3.2): Hook orbital crane-in on Pedro, Rice Sack & Tindahan
    { start: 0.0,  end: 3.2,  type: 'orbit', lookAt: [0.35, 1.35, 0.7], radiusStart: 6.2, radiusEnd: 4.8, angleStart: -0.42, angleEnd: 0.24, heightStart: 2.5, heightEnd: 1.9, fovStart: 46, fovEnd: 43, handheld: 0.024 },
    // Shot 2 (3.2-7.6): 3D parallax dolly framing Pedro + Dec 31 storefront calendar cleanly
    { start: 3.2,  end: 7.6,  type: 'dolly', posStart: [-1.2, 2.05, 5.4], posEnd: [1.5, 2.15, 4.9], lookStart: [0.6, 1.65, 0.0], lookEnd: [0.9, 1.80, -0.4], fovStart: 46, fovEnd: 43, handheld: 0.022 },
    // Shot 3 (7.6-13.0): Aerial crane-down onto 1844 Manila street as Pedro walks to tindahan
    { start: 7.6,  end: 13.0, type: 'dolly', posStart: [-5.6, 4.8, 8.8], posEnd: [-1.4, 2.15, 5.8], lookStart: [-2.2, 1.3, 1.8], lookEnd: [0.1, 1.45, 0.6], fovStart: 48, fovEnd: 44, ease: 'outCubic', handheld: 0.020 },
    // Shot 4 (13.0-18.6): Two-shot 3/4 dolly at the counter (Pedro & Aling Rosa BOTH clearly visible!)
    { start: 13.0, end: 18.6, type: 'dolly', posStart: [-2.8, 2.05, 5.2], posEnd: [-1.9, 1.95, 4.5], lookStart: [0.1, 1.45, 0.3], lookEnd: [0.15, 1.45, 0.2], fovStart: 46, fovEnd: 43, handheld: 0.022 },
    // Shot 5 (18.6-21.1): Clean telephoto punch-in on Aling Rosa behind counter (zero wall occlusion!)
    { start: 18.6, end: 21.1, type: 'dolly', posStart: [0.4, 1.85, 3.3], posEnd: [0.1, 1.75, 2.45], lookStart: [-0.25, 1.48, -0.75], lookEnd: [-0.25, 1.52, -0.75], fovStart: 42, fovEnd: 35, ease: 'outBack', handheld: 0.018 },
    // Shot 6 (21.1-25.5): Dynamic 3/4 orbit as Aling Rosa lectures Pedro waving her ledger
    { start: 21.1, end: 25.5, type: 'orbit', lookAt: [0.0, 1.45, 0.1], radiusStart: 4.9, radiusEnd: 4.2, angleStart: 0.36, angleEnd: -0.22, heightStart: 1.85, heightEnd: 2.05, fovStart: 45, fovEnd: 42, handheld: 0.028 },
    // Shot 7 (25.5-29.5): Snappy close-up dolly on Pedro smiling smugly & tapping counter
    { start: 25.5, end: 29.5, type: 'dolly', posStart: [1.8, 1.85, 4.5], posEnd: [1.1, 1.78, 3.85], lookStart: [0.35, 1.45, 1.35], lookEnd: [0.35, 1.45, 1.35], fovStart: 44, fovEnd: 38, handheld: 0.024 },
    // Shot 8 (29.5-32.8): Clean side-angle parallax truck for rice sack hand-over
    { start: 29.5, end: 32.8, type: 'dolly', posStart: [3.6, 2.05, 3.8], posEnd: [2.8, 1.95, 4.5], lookStart: [0.15, 1.35, 0.45], lookEnd: [0.25, 1.35, 0.75], fovStart: 46, fovEnd: 44, handheld: 0.024 },
    // Shot 9 (32.8-36.5): Zone 2 Night — slow dreamy dolly over Pedro lying asleep on pillow under blanket
    { start: 32.8, end: 36.5, type: 'dolly', posStart: [Z2X - 2.3, 2.45, 2.75], posEnd: [Z2X - 2.85, 2.15, 2.15], lookStart: [Z2X - 3.05, 0.92, -1.6], lookEnd: [Z2X - 3.15, 0.92, -1.6], fovStart: 48, fovEnd: 43, handheld: 0.015 },
    // Shot 10 (36.5-39.5): Sunrise snap! Pull-back as Pedro bolts upright in bed
    { start: 36.5, end: 39.5, type: 'dolly', posStart: [Z2X - 1.8, 2.0, 1.8], posEnd: [Z2X - 0.5, 2.25, 3.0], lookStart: [Z2X - 2.5, 1.35, -1.6], lookEnd: [Z2X - 1.0, 1.85, -2.5], fovStart: 42, fovEnd: 48, ease: 'outCubic', handheld: 0.036 },
    // Shot 11 (39.5-43.2): Zone 3 Manila Plaza — wide orbital sweep around shocked crowd & calendar
    { start: 39.5, end: 43.2, type: 'orbit', lookAt: [Z3X, 1.75, -0.8], radiusStart: 7.8, radiusEnd: 6.4, angleStart: -0.38, angleEnd: 0.30, heightStart: 2.9, heightEnd: 2.2, fovStart: 48, fovEnd: 45, handheld: 0.026 },
    // Shot 12 (43.2-47.0): Telephoto dolly-in on giant Plaza Calendar ("ENERO 1, 1845!")
    { start: 43.2, end: 47.0, type: 'dolly', posStart: [Z3X + 1.2, 2.3, 3.2], posEnd: [Z3X + 0.1, 2.45, 2.1], lookStart: [Z3X, 2.45, -3.1], lookEnd: [Z3X, 2.50, -3.15], fovStart: 44, fovEnd: 38, handheld: 0.020 },
    // Shot 13 (47.0-49.2): Punch-in on Pedro scratching head ("PAANO?!")
    { start: 47.0, end: 49.2, type: 'dolly', posStart: [Z3X - 1.1, 1.85, 4.4], posEnd: [Z3X - 0.9, 1.75, 3.5], lookStart: [Z3X - 0.9, 1.48, 0.8], lookEnd: [Z3X - 0.9, 1.50, 0.8], fovStart: 42, fovEnd: 35, ease: 'outBack', handheld: 0.028 },
    // Shot 14 (49.2-57.0): Zone 4 Palacio — slow parallax dolly past Asia-Philippines lag map
    { start: 49.2, end: 57.0, type: 'dolly', posStart: [Z4X - 3.2, 2.35, 2.8], posEnd: [Z4X - 1.1, 2.15, 2.5], lookStart: [Z4X - 2.35, 2.2, -2.5], lookEnd: [Z4X - 1.5, 2.0, -2.0], fovStart: 46, fovEnd: 40, handheld: 0.018 },
    // Shot 15 (57.0-61.5): Heroic crane-up on Gobernador-Heneral slamming decree at desk!
    { start: 57.0, end: 61.5, type: 'dolly', posStart: [Z4X - 0.9, 1.85, 4.1], posEnd: [Z4X + 0.3, 2.05, 3.5], lookStart: [Z4X, 1.65, -0.9], lookEnd: [Z4X, 1.70, -0.9], fovStart: 45, fovEnd: 40, handheld: 0.024 },
    // Shot 16 (61.5-65.8): Dynamic orbital pan onto Royal 1844 Calendar as Dec 31 gets slashed!
    { start: 61.5, end: 65.8, type: 'dolly', posStart: [Z4X + 0.6, 2.05, 3.8], posEnd: [Z4X + 2.25, 2.15, 2.95], lookStart: [Z4X + 1.6, 2.0, -1.8], lookEnd: [Z4X + 2.45, 2.15, -1.95], fovStart: 46, fovEnd: 42, handheld: 0.024 },
    // Shot 17 (65.8-69.7): Macro dolly on Royal Calendar snapping Dis 30 -> Enero 1
    { start: 65.8, end: 69.7, type: 'dolly', posStart: [Z4X + 2.25, 2.15, 2.85], posEnd: [Z4X + 2.38, 2.15, 2.25], lookStart: [Z4X + 2.45, 2.05, -1.95], lookEnd: [Z4X + 2.45, 2.05, -1.95], fovStart: 44, fovEnd: 40, handheld: 0.020 },
    // Shot 18 (69.7-75.0): Back to Zone 2 — Pedro grinning smugly beside room calendar ("WALANG DIS 31!")
    { start: 69.7, end: 75.0, type: 'orbit', lookAt: [Z2X - 0.1, 1.65, -1.5], radiusStart: 4.8, radiusEnd: 4.0, angleStart: -0.32, angleEnd: 0.24, heightStart: 2.05, heightEnd: 1.90, fovStart: 46, fovEnd: 42, handheld: 0.022 },
    // Shot 19 (75.0-78.4): Cozy dolly as Pedro happily cooks rice at steaming kaldero (full head + pot visible!)
    { start: 75.0, end: 78.4, type: 'dolly', posStart: [Z2X - 0.6, 2.05, 3.2], posEnd: [Z2X + 0.5, 1.95, 2.55], lookStart: [Z2X + 0.85, 1.40, -1.8], lookEnd: [Z2X + 0.95, 1.42, -1.9], fovStart: 48, fovEnd: 44, handheld: 0.024 },
    // Shot 20 (78.4-82.1): Pedro at dining table -> SUDDEN DOOR KNOCK + pan toward opening door!
    { start: 78.4, end: 82.1, type: 'dolly', posStart: [Z2X - 1.4, 1.95, 4.2], posEnd: [Z2X + 0.2, 1.95, 4.4], lookStart: [Z2X - 0.4, 1.40, 0.8], lookEnd: [Z2X + 2.6, 1.50, 0.2], fovStart: 46, fovEnd: 48, ease: 'inOutCubic', handheld: 0.030 },
    // Shot 21 (82.1-85.0): Dramatic low-angle reveal of Aling Rosa in doorway with ledger!
    { start: 82.1, end: 85.0, type: 'dolly', posStart: [Z2X + 0.2, 1.55, 3.6], posEnd: [Z2X + 1.0, 1.62, 2.9], lookStart: [Z2X + 3.2, 1.40, 0.2], lookEnd: [Z2X + 2.8, 1.42, 0.2], fovStart: 45, fovEnd: 38, ease: 'outCubic', handheld: 0.026 },
    // Shot 22 (85.0-91.1): Two-shot punchline dolly framing BOTH Pedro (left) & Aling Rosa (right) cleanly!
    { start: 85.0, end: 91.1, type: 'dolly', posStart: [Z2X + 0.25, 1.95, 5.4], posEnd: [Z2X + 0.25, 1.85, 4.65], lookStart: [Z2X + 0.25, 1.35, 0.45], lookEnd: [Z2X + 0.25, 1.38, 0.45], fovStart: 50, fovEnd: 45, handheld: 0.024 }
  ];

  const SHAKES = [
    { time: 1.15, dur: 0.35, amp: 0.08 },
    { time: 28.4, dur: 0.28, amp: 0.06 },
    { time: 31.1, dur: 0.35, amp: 0.08 },
    { time: 36.5, dur: 0.45, amp: 0.11 },
    { time: 57.5, dur: 0.45, amp: 0.14 },
    { time: 64.2, dur: 0.40, amp: 0.12 },
    { time: 79.9, dur: 0.55, amp: 0.14 },
    { time: 85.4, dur: 0.38, amp: 0.09 }
  ];

  // =========================================================================
  // 9. DETERMINISTIC ANIMATION LOOP drawAt(t) — ZERO Math.random()!
  // =========================================================================
  let lastShopCal = -1, lastRoomCal = -1, lastPlazaCal = -1, lastRoyalCal = -1;

  function drawAt(t) {
    // A. Camera + Impact Shakes
    camRig.apply(t, SHOTS, SHAKES);
    const sh1 = shake(t, 79.9, 0.55, 0.08, 42), sh2 = shake(t, 57.5, 0.45, 0.07, 46);
    camera.position.x += sh1[0] + sh2[0]; camera.position.y += sh1[1] + sh2[1]; camera.position.z += sh1[2] + sh2[2];

    // B. Snap Directional Shadow Frustum to Active Zone
    const activeZoneX = t < 32.8 ? 0 : (t < 39.5 ? Z2X : (t < 49.2 ? Z3X : (t < 69.7 ? Z4X : Z2X)));
    const [ssx, ssy, ssz] = kit.snapShadowCenter([activeZoneX, 0, 0], [14, 24, 16], SHADOW_EXT, 2048);
    sunLight.target.position.set(ssx, ssy, ssz);
    sunLight.position.set(ssx + 14, ssy + 24, ssz + 16);

    // C. Living-World Motion (clouds, wind sway, church bell, steam, confetti, night/day)
    if (sky && sky.update) sky.update(t);
    for (const st of swayTrees) {
      st.obj.rotation.z = Math.sin(t * 1.45 + st.phase) * 0.028;
      st.obj.rotation.x = Math.cos(t * 1.1 + st.phase) * 0.015;
    }
    bellPivot.rotation.z = Math.sin(t * 4.5) * 0.38;
    if (riceSteam && riceSteam.update) riceSteam.update(t);
    kalderoLid.position.y = 1.22 + Math.abs(Math.sin(t * 11)) * 0.045;
    kalderoLid.rotation.z = Math.sin(t * 14) * 0.08;
    for (const c of confetti) {
      c.mesh.position.y = 1.2 + ((c.y - t * c.spd) % 4.8 + 4.8) % 4.8;
      c.mesh.position.x = c.x + Math.sin(t * 2.2 + c.ph) * 0.35;
      c.mesh.rotation.x = t * 2.6 + c.ph;
      c.mesh.rotation.y = t * 1.9 + c.ph;
    }

    // Night vs Daylight Lighting Mood in Zone 2 (t = 32.8 - 36.4 is cozy indigo night!)
    const nightMix = (t >= 32.8 && t < 36.5) ? (1 - sstep(36.1, 36.5, t)) : 0;
    hemiLight.intensity = 1.02 - nightMix * 0.62;
    sunLight.intensity = 1.60 - nightMix * 1.15;
    winGlowMat.color.setHex(nightMix > 0.4 ? 0x1a2852 : 0xfff0c2);
    if (z2Shaft && z2Shaft.material && z2Shaft.material.uniforms && z2Shaft.material.uniforms.uColor) {
      z2Shaft.material.uniforms.uColor.value.setHex(nightMix > 0.4 ? 0x7ba7ff : 0xffe49e);
    }

    // D. Calendar State Updates
    const shopState = (t < 7.6 || (t >= 16.0 && t < 29.8)) ? 1 : 0;
    if (shopState !== lastShopCal) { shopCal.redraw(shopState); lastShopCal = shopState; }

    const roomState = t >= 36.5 ? 1 : 0;
    if (roomState !== lastRoomCal) { roomCal.redraw(roomState); lastRoomCal = roomState; }

    const plazaState = t >= 41.2 ? 1 : 0;
    if (plazaState !== lastPlazaCal) { plazaCal.redraw(plazaState); lastPlazaCal = plazaState; }

    const royalState = t >= 66.2 ? 2 : (t >= 62.0 ? 1 : 0);
    if (royalState !== lastRoyalCal) { royalCal.redraw(royalState); lastRoyalCal = royalState; }

    // Door Swing in Zone 2 (shudders at knock t=79.9, opens smoothly t=81.2-82.3)
    const doorKnockShake = (t >= 79.9 && t < 81.0) ? Math.sin(t * 48) * 0.06 : 0;
    const doorOpenU = sstep(81.2, 82.3, t);
    doorPivot.rotation.y = -doorOpenU * 1.38 + doorKnockShake;

    // E. Breathing, Blinking & Lip-Sync Envelopes
    const breath = Math.sin(t * 2.8) * 0.014;
    const blinkP = ((t % 3.7) > 3.58) ? 1 : 0;
    const blinkR = (((t + 1.4) % 4.1) > 3.98) ? 1 : 0;
    const blinkG = (((t + 0.7) % 3.9) > 3.78) ? 1 : 0;
    const pMouth = lipSyncEnvelope(t, PEDRO_SPEAK);
    const rMouth = lipSyncEnvelope(t, ROSA_SPEAK);
    const gMouth = lipSyncEnvelope(t, GOV_SPEAK);

    // F. CHARACTER CHOREOGRAPHY (Zero .visible teleporting! Real gravity & clearance >= 0.40)
    pedro.mesh.rotation.z = 0;

    if (t < 32.8) {
      // === ZONE 1: TINDAHAN NI ALING ROSA ===
      let px = 0.42, pz = 1.45, pExpr = 'sly', pLean = 0.04, pGaze = 0, pBob = 0;
      let pFeet = [[-0.14, 0.018], [0.14, 0.018]];
      let pHands = [[-0.28, 0.58 + breath], [0.30, 0.64 + breath]];

      if (t < 7.6) {
        px = 0.42; pz = 1.45; pExpr = t < 3.2 ? 'sly' : 'smug';
        pHands = [[-0.24, 0.68 + breath], [0.36, 0.88 + Math.sin(t * 4) * 0.06]];
        heroSack.position.set(0.75, 1.00, 0.22);
      } else if (t < 12.6) {
        const w = walkTo(t, 7.6, 12.4, -4.4, 0.42, { stride: 0.24, speed: 3.2 });
        px = w.x; pz = 1.65 - sstep(7.6, 12.4, t) * 0.20;
        pBob = w.bob || 0;
        const st = w.stride || 0;
        pFeet = [[-0.14 + st * 0.14, 0.018 + Math.max(0, st) * 0.06], [0.14 - st * 0.14, 0.018 + Math.max(0, -st) * 0.06]];
        pHands = [[-0.26 - st * 0.12, 0.58], [0.26 + st * 0.12, 0.58]];
        pLean = 0.06; pExpr = 'happy'; pGaze = 0.35;
        heroSack.position.set(0.75, 1.00, 0.22);
      } else if (t < 18.6) {
        pExpr = 'happy'; pLean = -0.05; pGaze = -0.25;
        pHands = [[-0.22, 0.76 + Math.sin(t * 6) * 0.05], [0.32, 0.84 + Math.cos(t * 5) * 0.05]];
        heroSack.position.set(0.75, 1.00, 0.22);
      } else if (t < 25.5) {
        pExpr = t < 21.1 ? 'smug' : 'tired'; pLean = 0.06; pGaze = -0.2;
        pHands = [[-0.24, 0.54 + breath], [0.24, 0.54 + breath]];
        heroSack.position.set(0.75, 1.00, 0.22);
      } else if (t < 29.8) {
        const tap = actionPunch(t, 28.4, -1, { reach: 0.32 });
        pExpr = 'smug'; pLean = tap.attacker.lean * 0.5;
        pHands = [tap.attacker.punchHand, [0.28, 0.72 + breath]];
        heroSack.position.set(0.75, 1.00, 0.22);
      } else {
        actionHandOver(t, 29.8, 31.6, 0.1, 0.45);
        const pl = actionPull(t, 31.2, 32.6, 1);
        const u = sstep(29.8, 31.6, t);
        pExpr = 'happy'; pLean = u > 0.5 ? pl.puller.lean * 0.4 : -0.06;
        pHands = [[-0.26, 0.70 + u * 0.08], [0.26, 0.70 + u * 0.08]];
        heroSack.position.set(0.75 - u * 0.30, 1.00 + Math.sin(u * Math.PI) * 0.28 - u * 0.18, 0.22 + u * 0.96);
      }

      pedro.pose(camera, {
        at: [px, 0, pz], hip: [0, 0.56 + breath + pBob], lean: pLean, gaze: pGaze,
        blink: blinkP, expression: pExpr, mouth: pMouth, feet: pFeet, hands: pHands, hat2d: 'salakot'
      });

      // Aling Rosa behind counter (z = -0.75, fully outside storefront wall z = -2.5!)
      let rExpr = 'deadpan', rLean = 0, rHands = [[-0.26, 0.52 + breath], [0.26, 0.52 + breath]];
      if (t >= 18.6 && t < 21.1) {
        rExpr = 'oneEye'; rHands = [[-0.26, 0.50], [0.28, 0.68]];
      } else if (t >= 21.1 && t < 25.5) {
        rExpr = 'angry'; rLean = 0.08;
        rHands = [[-0.32, 0.72 + Math.sin(t * 8) * 0.08], [0.34, 0.78 + Math.cos(t * 8) * 0.08]];
      } else if (t >= 29.5) {
        actionPushProp(t, 29.6, 31.4, 0.0, 0.35);
        rExpr = 'tired'; rLean = 0.06;
        rHands = [[-0.22, 0.66], [0.30, 0.68]];
      }
      alingRosa.pose(camera, {
        at: [-0.25, 0, -0.75], hip: [0, 0.46 + breath], lean: rLean, gaze: 0.15,
        blink: blinkR, expression: rExpr, mouth: rMouth, hands: rHands, hat2d: 'none'
      });

    } else if (t < 39.5) {
      // === ZONE 2: PEDRO SLEEPING HORIZONTALLY IN BED -> SUNRISE WAKEUP ===
      const wakeU = sstep(36.4, 37.2, t);
      blanket.scale.y = 1 + Math.sin(t * 2.4) * 0.09 * (1 - wakeU);

      if (wakeU < 0.12) {
        // Lying flat horizontally on mattress: head rests DIRECTLY on white pillow (x = Z2X - 3.5), salakot REMOVED (hat2d: 'none')!
        pedro.pose(camera, {
          at: [Z2X - 2.25, 0.92, -1.68], yaw: 0,
          hip: [0, 0.56], lean: 0, blink: 1, expression: 'asleep',
          hands: [[-0.18, 0.58], [0.18, 0.58]], hat2d: 'none', shadow: false
        });
        pedro.mesh.rotation.z = Math.PI / 2;
      } else {
        // Jolts upright in bed at sunrise!
        pedro.mesh.rotation.z = (1 - wakeU) * (Math.PI / 2);
        pedro.pose(camera, {
          at: [Z2X - 2.55, 0.54 + wakeU * 0.06, -1.55],
          hip: [0, 0.56 + breath], lean: -0.04, blink: 0, expression: 'surprised',
          hands: [[-0.36, 0.86], [0.36, 0.86]], hat2d: 'none', shadow: false
        });
      }

    } else if (t < 49.2) {
      // === ZONE 3: MANILA PLAZA — SHOCKED TOWNSFOLK & GIANT CALENDAR ===
      const pExpr3 = t < 43.2 ? 'surprised' : (t < 47.0 ? 'squint' : 'oneEye');
      pedro.pose(camera, {
        at: [Z3X - 0.9, 0, 0.8], hip: [0, 0.56 + breath], lean: 0.04, gaze: 0.2,
        blink: blinkP, expression: pExpr3, hat2d: 'salakot',
        hands: t >= 47.0 ? [[-0.24, 0.58], [0.22, 0.96]] : [[-0.34, 0.78], [0.34, 0.78]]
      });
      town1.pose(camera, {
        at: [Z3X + 1.45, 0, 0.65], hip: [0, 0.46 + breath], lean: -0.05, gaze: -0.3,
        blink: blinkR, expression: 'surprised',
        hands: [[-0.32, 0.74 + Math.sin(t * 7) * 0.05], [0.32, 0.74 + Math.cos(t * 7) * 0.05]]
      });
      town2.pose(camera, {
        at: [Z3X - 2.65, 0, -0.35], hip: [0, 0.56 + breath], lean: 0.05, gaze: 0.35,
        blink: blinkG, expression: 'oneEye', hat2d: 'none',
        hands: [[-0.26, 0.66], [0.36, 0.86]]
      });
      town3.pose(camera, {
        at: [Z3X + 2.85, 0, -0.55], hip: [0, 0.64 + breath], lean: -0.04, gaze: -0.25,
        blink: blinkP, expression: 'squint',
        hands: [[-0.34, 0.88], [0.28, 0.62]]
      });

    } else if (t < 69.7) {
      // === ZONE 4: PALACIO DEL GOBERNADOR-HENERAL ===
      const slam = actionPunch(t, 57.5, 1, { reach: 0.36 });
      const slash = actionPull(t, 61.5, 64.5, 1);
      let gExpr = 'deadpan', gLean = 0;
      let gHands = [[-0.30, 0.68 + breath], [0.32, 0.74 + breath]];
      if (t >= 57.0 && t < 61.5) {
        gExpr = 'angry'; gLean = slam.attacker.lean * 0.6;
        gHands = [[-0.28, 0.74], slam.attacker.punchHand];
      } else if (t >= 61.5 && t < 65.8) {
        gExpr = 'squint'; gLean = slash.puller.lean * 0.4;
        gHands = [[-0.28, 0.72], [0.42, 0.86 + Math.sin(t * 9) * 0.10]];
      } else if (t >= 65.8) {
        gExpr = 'smug';
        gHands = [[-0.26, 0.68], [0.38, 0.84]];
      }
      gobernador.pose(camera, {
        at: [Z4X, 0, -1.05], hip: [0, 0.64 + breath], lean: gLean, gaze: t >= 61.5 ? 0.4 : 0,
        blink: blinkG, expression: gExpr, mouth: gMouth, hands: gHands
      });

    } else {
      // === ZONE 2 FINALE: PEDRO COOKING RICE -> ALING ROSA DOOR KNOCK ===
      if (t < 75.0) {
        pedro.pose(camera, {
          at: [Z2X - 0.15, 0, -1.2], hip: [0, 0.56 + breath], lean: 0.04, gaze: 0,
          blink: blinkP, expression: 'sly', hat2d: 'none',
          hands: [[-0.30, 0.70 + Math.sin(t * 5) * 0.05], [0.34, 0.88 + Math.cos(t * 5) * 0.05]]
        });
      } else if (t < 78.4) {
        pedro.pose(camera, {
          at: [Z2X + 0.55, 0, -1.35], hip: [0, 0.56 + Math.abs(Math.sin(t * 6)) * 0.04], lean: 0.06, gaze: 0.25,
          blink: blinkP, expression: 'happy', hat2d: 'none',
          hands: [[-0.24, 0.64], [0.34, 0.74 + Math.sin(t * 8) * 0.07]]
        });
      } else {
        const pFinExpr = t < 79.9 ? 'happy' : (t < 85.2 ? 'surprised' : 'sad');
        pedro.pose(camera, {
          at: [Z2X - 0.38, 0, 0.45], hip: [0, 0.56 + breath], lean: t >= 85.2 ? -0.09 : 0.02, gaze: 0.45,
          blink: blinkP, expression: pFinExpr, hat2d: 'none',
          hands: t < 79.9
            ? [[-0.22, 0.64], [0.24, 0.82]]
            : [[-0.32, 0.78 + Math.sin(t * 10) * 0.03], [0.32, 0.78 + Math.cos(t * 10) * 0.03]]
        });
      }

      // Aling Rosa walks through open door to stand right across from Pedro at x = Z2X + 1.15!
      const rw = walkTo(t, 81.8, 86.0, Z2X + 3.45, Z2X + 0.92, { stride: 0.22, speed: 2.8 });
      const rx = t < 81.8 ? (Z2X + 3.45) : rw.x;
      const rSt = (t >= 81.8 && t < 86.0) ? (rw.stride || 0) : 0;
      const rFinExpr = t < 85.2 ? 'smug' : 'angry';
      alingRosa.pose(camera, {
        at: [rx, 0, 0.45], hip: [0, 0.46 + breath + (rw.bob || 0)], lean: t >= 85.2 ? -0.08 : 0.04, gaze: -0.45,
        blink: blinkR, expression: rFinExpr, mouth: rMouth, hat2d: 'none',
        feet: [[-0.13 + rSt * 0.12, 0.018 + Math.max(0, rSt) * 0.05], [0.13 - rSt * 0.12, 0.018 + Math.max(0, -rSt) * 0.05]],
        hands: [[-0.34, 0.76 + Math.sin(t * 7) * 0.06], [0.26, 0.64]]
      });
    }

    // Animate physical held props smoothly in their active zones
    if (t >= 21.1 && t < 25.5) {
      rosaHeldLedger.position.set(-0.68, 1.08 + Math.sin(t * 8) * 0.06, -0.42);
      rosaHeldLedger.rotation.set(0.15, 0.2, Math.sin(t * 8) * 0.22);
    } else if (t >= 81.2) {
      const rwX = t < 81.8 ? (Z2X + 3.45) : walkTo(t, 81.8, 86.0, Z2X + 3.45, Z2X + 0.92, { stride: 0.22, speed: 2.8 }).x;
      rosaHeldLedger.position.set(rwX - 0.48, 0.92 + Math.sin(t * 7) * 0.05, 0.68);
      rosaHeldLedger.rotation.set(0.1, -0.35, Math.sin(t * 7) * 0.18);
    } else {
      rosaHeldLedger.position.set(0, -10, 0);
    }
    if (t >= 57.0 && t < 65.8) {
      const slamY = t < 57.5 ? 1.55 : (1.00 + Math.abs(Math.sin(t * 6)) * 0.18);
      govStamp.position.set(Z4X + 0.38, slamY, -0.35);
      govStamp.rotation.z = Math.sin(t * 7) * 0.25;
    } else {
      govStamp.position.set(Z4X, -10, 0);
    }
    if (t >= 75.0 && t < 78.4) {
      pedroLadle.position.set(Z2X + 1.05, 1.28 + Math.sin(t * 8) * 0.06, -1.88);
      pedroLadle.rotation.set(0.35, 0, Math.sin(t * 8) * 0.22);
    } else {
      pedroLadle.position.set(Z2X, -10, 0);
    }

    // G. Render 3D Scene + 2D Comic HUD Overlay
    drawHudVfx(t);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.clearDepth();
    renderer.render(hudScene, hudCamera);
  }

  return {
    renderer,
    title: 'Pedro at ang Nawawalang Disyembre 31, 1844',
    duration: DURATION,
    width,
    height,
    ready: Promise.resolve(),
    drawAt
  };
}
createStory.width = 1080;
createStory.height = 1920;

