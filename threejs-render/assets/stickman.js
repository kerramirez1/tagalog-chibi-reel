// Optional drawing + motion + inked-3D environment primitives. All time comes from the caller, in seconds.
// Local coordinates are meters with the origin on the floor and +Y up.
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
  function actor(scene,options={}){
    const {ink='#181527',face='#f8f7f3',shirt='#14828b',accent='#e87c2a',scale=1,
      rimShade=true,castShadow=true,headShape='bean',mustache=null,hair=null,
      limbWidth=.021,feetStyle='minimal'}=options;
    const canvas=document.createElement('canvas');canvas.width=canvas.height=768;
    const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
    const mesh=new T.Mesh(new T.PlaneGeometry(2.56,2.56).translate(0,1.12,0),
      new T.MeshBasicMaterial({map,alphaTest:.43,side:T.DoubleSide,depthWrite:true}));
    mesh.scale.setScalar(scale);
    if(castShadow){
      mesh.castShadow=true;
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
      const {at=[0,0,0],hip=[0,.56],lean=0,tilt=0,gaze=0,blink=0,expression='deadpan',
        feet=[[-.135,.018],[.135,.018]],hands=[[-.28,.58],[.28,.58]],mouth=0}=p;
      mesh.position.set(...at);mesh.rotation.y=p.yaw??Math.atan2(camera.position.x-at[0],camera.position.z-at[2]);
      shadow.position.set(at[0],(p.floor??at[1])+.003,at[2]);shadow.visible=p.shadow!==false;
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,768,768);
      ctx.setTransform(300,0,0,-300,384,720);ctx.lineCap=ctx.lineJoin='round';
      const [x,y]=hip,sx=x+lean,sy=y+.49,actorHands=[],actorFeet=[];
      const drawing={ctx,oval,path,ink,pose:p};
      function hook(key){ctx.save();options[key]?.(drawing);ctx.restore()}
      hook('behind');
      for(const [i,s] of [-1,1].entries()){
        const leg=limb([x+s*.082,y-.06],feet[i],.285,.285,p.knees?.[i]??s);
        path(leg,limbWidth);const [fx,fy]=leg[2];actorFeet.push(leg[2]);
        if(feetStyle==='shoes')oval(fx+.02*s,fy,.054,.022);
        else if(feetStyle==='minimal')oval(fx+.01*s,fy,.024,.012);
      }
      const torso=[[x-.215,y-.135],[sx-.165,sy+.01],[sx,sy+.055],[sx+.165,sy+.01],[x+.215,y-.135]];
      path(torso,.032,shirt,true);
      if(rimShade){
        ctx.save();
        ctx.beginPath();torso.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.closePath();ctx.clip();
        ctx.fillStyle='rgba(24,21,39,.17)';
        ctx.fillRect(sx+.065,y-.16,.24,.75);
        ctx.fillStyle='rgba(255,255,255,.11)';
        ctx.fillRect(sx-.24,y-.16,.11,.75);
        ctx.restore();
        path(torso,.032,ink,false);
      }
      path([[sx-.105,sy+.012],[sx,sy-.115],[sx+.105,sy+.012]],.024,accent,true);
      hook('outfit');
      for(const [i,s] of [-1,1].entries()){
        const arm=limb([sx+s*.155,sy-.045],hands[i],.245,.235,p.elbows?.[i]??s);
        path(arm,limbWidth*1.05);oval(...arm[2],.025,.025);actorHands.push(arm[2]);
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
      if(hair==='wavy'){
        ctx.save();traceHead(hShape);ctx.clip();
        ctx.beginPath();ctx.moveTo(-.38,.36);ctx.lineTo(.38,.36);ctx.lineTo(.38,.15);
        ctx.bezierCurveTo(.26,.14,.21,.22,.13,.16);
        ctx.bezierCurveTo(.06,.11,.02,.22,-.06,.17);
        ctx.bezierCurveTo(-.14,.12,-.20,.23,-.38,.16);
        ctx.closePath();ctx.fillStyle=ink;ctx.fill();ctx.restore();
      }
      traceHead(hShape);
      ctx.lineWidth=.034;ctx.strokeStyle=ink;ctx.stroke();
      if(!p.back){
        const happy=expression==='happy',sad=expression==='sad',mad=expression==='angry',
          shock=expression==='surprised',smug=expression==='smug',
          drowsy=expression==='drowsy',deadpan=expression==='deadpan';
        ctx.save();ctx.translate(.058*gaze,-.01);
        for(const s of [-1,1]){
          const ex=.095*s,ey=.028;
          if(blink>.82)path([[ex-.038,ey],[ex,ey+.008],[ex+.038,ey]],.02);
          else{
            if(shock)oval(ex,ey,.054,.066,'white',.018);
            const lidded=deadpan||drowsy||smug;
            const eh=(shock?.021:.036)*(1-blink)*(drowsy?.48:lidded?.62:1);
            oval(ex+gaze*.015,ey-(lidded?.011:0),shock?.016:.024,eh,ink);
            if(lidded)path([[ex-.044,ey+.016],[ex+.044,ey+.016]],.021);
          }
          const slope=mad?.042:sad?-.038:smug?-.014:0,by=shock?.148:drowsy?.088:.108;
          path([[ex-s*.042,by-slope/2],[ex+s*.042,by+slope/2]],.022);
        }
        const stache=p.mustache??mustache;
        if(stache==='handlebar'){
          path([[-.145,-.025],[-.11,-.058],[-.04,-.045],[0,-.028],[.04,-.045],[.11,-.058],[.145,-.025]],.026);
        }else if(stache==='short'){
          path([[-.068,-.048],[0,-.032],[.068,-.048]],.024);
        }
        if(shock||mouth>0)oval(0,-.088,.044,.019+.05*(shock?1:mouth));
        else if(deadpan||drowsy)path([[-.034,-.078],[.034,-.084]],.02);
        else{
          const dy=happy?-.048:smug?-.032:sad||mad?.034:0;
          path(Array.from({length:9},(_,i)=>[(i-4)*.015,-.084+dy*Math.sin(i*Math.PI/8)]),.02);
        }
        ctx.restore();
      }
      hook('head');ctx.restore();
      drawing.hands=actorHands;drawing.feet=actorFeet;
      hook('overlay');hook('front');
      map.needsUpdate=true;
      return {hands:actorHands,feet:actorFeet};
    }
    function dispose(){
      for(const part of [mesh,shadow]){
        scene.remove(part);part.geometry.dispose();part.material.dispose();
        if(part.customDepthMaterial)part.customDepthMaterial.dispose();
      }
      map.dispose();
    }
    return {mesh,shadow,pose,dispose};
  }
  // ── Expanded helpers expected by newer compact packs (added 2026-12-21) ──
  const smootherstep=(x)=>{const u=clamp(x);return u*u*u*(u*(u*6-15)+10)};
  const CHAR_RATIOS={adult:1.0,tall:1.12,elder:0.90,kid:0.68,tiny:0.52};
  function patchStableShadows(){
    if(T.ShaderChunk&&T.ShaderChunk.shadowmap_pars_fragment){
      const IGN='interleavedGradientNoise( gl_FragCoord.xy )';
      if(T.ShaderChunk.shadowmap_pars_fragment.includes(IGN))
        T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.split(IGN).join('0.5');
    }
  }
  function snapShadowCenter(c,dir,extent,mapSize=2048){
    const l=Math.hypot(dir[0],dir[1],dir[2])||1,dx=dir[0]/l,dy=dir[1]/l,dz=dir[2]/l;
    let rx=-dz,rz=dx;const rl=Math.hypot(rx,rz);
    if(rl>1e-4){rx/=rl;rz/=rl}else{rx=1;rz=0}
    const ux=-dy*rz,uy=dx*rz-dz*rx,uz=dy*rx,texel=(2*extent)/mapSize;
    const dr=c[0]*rx+c[2]*rz,du=c[0]*ux+c[1]*uy+c[2]*uz;
    const er=Math.round(dr/texel)*texel-dr,eu=Math.round(du/texel)*texel-du;
    return [c[0]+er*rx+eu*ux,c[1]+eu*uy,c[2]+er*rz+eu*uz];
  }
  function comicDaylight(scene,opts={}){
    const {sky=0x5aaef5,horizon=0xd6efff,sunColor=0xfff7e2,sunInt=2.15,sunPos=[16,26,14],
      hemiInt=0.95,shadowBound=26,shadowMapSize=2048}=opts;
    scene.background=new T.Color(sky);
    const hemi=new T.HemisphereLight(horizon,0x8a6a4a,hemiInt);scene.add(hemi);
    const sun=new T.DirectionalLight(sunColor,sunInt);
    sun.position.set(...sunPos);sun.castShadow=true;
    sun.shadow.mapSize.set(shadowMapSize,shadowMapSize);
    const sc=sun.shadow.camera;
    sc.left=-shadowBound;sc.right=shadowBound;sc.top=shadowBound;sc.bottom=-shadowBound;
    sc.near=1;sc.far=90;sc.updateProjectionMatrix();
    sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.02;
    scene.add(sun);scene.add(sun.target);
    const fill=new T.DirectionalLight(0xd6efff,0.35);fill.position.set(-12,10,18);scene.add(fill);
    return {sun,hemi,fill};
  }
  const INK_HEX=0x14121b,INK_CSS='#14121b';
  const INK_MAT=new T.MeshBasicMaterial({color:INK_HEX,side:T.BackSide});
  function hullOutline(mesh,s=1.05){
    const hull=new T.Mesh(mesh.geometry,INK_MAT);hull.scale.setScalar(s);mesh.add(hull);
    mesh.castShadow=true;mesh.receiveShadow=true;return mesh;
  }
  function toonMat(color){return new T.MeshStandardMaterial({color,roughness:0.78,metalness:0.05})}
  function glowLamp(parent,pos=[0,3,0],opts={}){
    const {color=0xffcf70,intensity=1.8,distance=8,bulbRadius,radius=bulbRadius??0.16}=opts;
    const grp=new T.Group();grp.position.set(...pos);
    grp.add(hullOutline(new T.Mesh(new T.SphereGeometry(radius,12,10),
      new T.MeshBasicMaterial({color})),1.14));
    const cv=document.createElement('canvas');cv.width=cv.height=128;
    const cx=cv.getContext('2d'),c=new T.Color(color);
    const r=Math.round(c.r*255),g=Math.round(c.g*255),b=Math.round(c.b*255);
    const grad=cx.createRadialGradient(64,64,4,64,64,64);
    grad.addColorStop(0,`rgba(${r},${g},${b},0.82)`);
    grad.addColorStop(0.45,`rgba(${r},${g},${b},0.25)`);
    grad.addColorStop(1,`rgba(${r},${g},${b},0)`);
    cx.fillStyle=grad;cx.fillRect(0,0,128,128);
    const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
    const halo=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,
      blending:T.AdditiveBlending,depthWrite:false}));
    halo.scale.setScalar(radius*7.5);grp.add(halo);
    const light=new T.PointLight(color,intensity,distance,1.6);grp.add(light);
    parent.add(grp);return {grp,light,halo};
  }
  function lightShaft(parent,from,to,opts={}){
    const {topRadius=0.55,bottomRadius=1.65,color=0xfff0b8,opacity=0.22}=opts;
    const A=new T.Vector3(...from),B=new T.Vector3(...to);
    const dir=B.clone().sub(A),len=dir.length();
    const geo=new T.CylinderGeometry(topRadius,bottomRadius,len,20,1,true);
    const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
      blending:T.AdditiveBlending,
      uniforms:{uColor:{value:new T.Color(color)},uOpacity:{value:opacity}},
      vertexShader:`varying vec2 vUv;varying vec3 vN;varying vec3 vV;
        void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.0);
        vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);
        gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`uniform vec3 uColor;uniform float uOpacity;
        varying vec2 vUv;varying vec3 vN;varying vec3 vV;
        void main(){float fres=pow(abs(dot(vN,vV)),1.35);
        float fade=smoothstep(0.0,0.22,vUv.y)*smoothstep(1.0,0.18,vUv.y);
        gl_FragColor=vec4(uColor,uOpacity*fres*fade);}`});
    const mesh=new T.Mesh(geo,mat);
    mesh.position.copy(A).addScaledVector(dir,0.5);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize());
    parent.add(mesh);mesh.mesh=mesh;mesh.mat=mat;return mesh;
  }
  function softSmoke(parent,pos=[0,0,0],count=8){
    const cv=document.createElement('canvas');cv.width=cv.height=128;
    const cx=cv.getContext('2d');
    const g=cx.createRadialGradient(64,64,8,64,64,60);
    g.addColorStop(0,'rgba(255,255,255,0.75)');g.addColorStop(0.55,'rgba(245,245,250,0.32)');
    g.addColorStop(1,'rgba(255,255,255,0)');
    cx.fillStyle=g;cx.fillRect(0,0,128,128);
    const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
    const grp=new T.Group();grp.position.set(...pos);parent.add(grp);
    const puffs=[];
    for(let i=0;i<count;i++){
      const sp=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,opacity:0.55,depthWrite:false}));
      grp.add(sp);puffs.push({sp,phase:i/count});
    }
    return {grp,update(t){for(const p of puffs){const u=(t*0.42+p.phase)%1;
      p.sp.position.set(Math.sin(u*5+p.phase*9)*0.14,u*1.15,Math.cos(u*4+p.phase*7)*0.08);
      const s=0.22+u*0.48;p.sp.scale.set(s,s,1);p.sp.material.opacity=Math.sin(u*Math.PI)*0.58;}}};
  }
  function lipSyncEnvelope(t,windows=[]){
    for(const w of windows)if(t>=w.start&&t<=w.end)
      return 0.25+0.65*Math.abs(Math.sin(t*(w.rate??26)*0.5));
    return 0;
  }
  function pillActor(parent,opts={}){
    const {skin=0xf5d4b3,shirt=0xf5f2ea,pants=0x4b3b2c,accent=0xd6362c,scale=1.0,
      hat='none',hatColor=0xdcb468,apron=false,sash=false,bun=false,mustache=false,
      hair=false,hairColor=0x1e1924,outlineScale=1.06,buttons=false,bowtie=false}=opts;
    const root=new T.Group();root.scale.setScalar(scale);parent.add(root);
    const shadow=new T.Mesh(new T.CircleGeometry(0.42,24),
      new T.MeshBasicMaterial({color:INK_HEX,transparent:true,opacity:0.26,depthWrite:false}));
    shadow.rotation.x=-Math.PI/2;shadow.position.y=0.014;root.add(shadow);
    const legGeo=new T.CylinderGeometry(0.032,0.028,0.58,10);legGeo.translate(0,-0.29,0);
    const legMat=new T.MeshBasicMaterial({color:INK_HEX});
    const legL=new T.Group();legL.position.set(-0.12,0.58,0);legL.add(new T.Mesh(legGeo,legMat));
    const legR=new T.Group();legR.position.set(0.12,0.58,0);legR.add(new T.Mesh(legGeo,legMat));
    root.add(legL,legR);
    const body=new T.Group();body.position.y=0.94;root.add(body);
    body.add(hullOutline(new T.Mesh(new T.CapsuleGeometry(0.245,0.38,10,18),toonMat(shirt)),outlineScale));
    const belt=hullOutline(new T.Mesh(new T.CylinderGeometry(0.252,0.256,0.10,16),toonMat(pants)),1.05);
    belt.position.y=-0.18;body.add(belt);
    if(apron){const ap=hullOutline(new T.Mesh(new T.BoxGeometry(0.32,0.34,0.08),toonMat(accent)),1.06);
      ap.position.set(0,-0.10,0.23);body.add(ap);}
    if(sash){const sh=hullOutline(new T.Mesh(new T.BoxGeometry(0.11,0.56,0.06),toonMat(0xf4c430)),1.08);
      sh.position.set(0,0.02,0.235);sh.rotation.z=-0.52;body.add(sh);}
    if(buttons)for(let i=0;i<3;i++){
      const b=new T.Mesh(new T.SphereGeometry(0.028,8,8),toonMat(accent));
      b.position.set(0,0.16-i*0.15,0.245);body.add(b);}
    if(bowtie){const bt=hullOutline(new T.Mesh(new T.BoxGeometry(0.20,0.08,0.05),toonMat(accent)),1.08);
      bt.position.set(0,0.30,0.24);body.add(bt);}
    const armGeo=new T.CylinderGeometry(0.028,0.026,0.48,8);armGeo.translate(0,-0.24,0);
    const armL=new T.Group();armL.position.set(-0.26,0.20,0);armL.add(new T.Mesh(armGeo,legMat));
    const armR=new T.Group();armR.position.set(0.26,0.20,0);armR.add(new T.Mesh(armGeo,legMat));
    const handGeo=new T.SphereGeometry(0.055,10,8);
    const handL=hullOutline(new T.Mesh(handGeo,toonMat(skin)),1.15);handL.position.y=-0.47;armL.add(handL);
    const handR=hullOutline(new T.Mesh(handGeo,toonMat(skin)),1.15);handR.position.y=-0.47;armR.add(handR);
    body.add(armL,armR);
    const head=new T.Group();head.position.y=0.62;body.add(head);
    const skull=hullOutline(new T.Mesh(new T.SphereGeometry(0.30,20,16),toonMat(skin)),outlineScale);
    skull.scale.set(1.04,0.96,0.98);head.add(skull);
    if(bun||hair){
      const cap=hullOutline(new T.Mesh(new T.SphereGeometry(0.308,16,12,0,Math.PI*2,0,Math.PI*0.45),toonMat(hairColor)),1.04);
      cap.position.y=0.03;head.add(cap);
      if(bun){const bm=hullOutline(new T.Mesh(new T.SphereGeometry(0.12,12,10),toonMat(hairColor)),1.08);
        bm.position.set(0,0.25,-0.22);head.add(bm);}
    }
    if(hat==='salakot'){
      const cone=hullOutline(new T.Mesh(new T.ConeGeometry(0.50,0.24,16),toonMat(hatColor)),1.05);
      cone.position.y=0.28;head.add(cone);
    }else if(hat==='colonial'){
      const brim=hullOutline(new T.Mesh(new T.CylinderGeometry(0.45,0.45,0.04,18),toonMat(hatColor)),1.05);
      brim.position.y=0.23;head.add(brim);
      const crown=hullOutline(new T.Mesh(new T.CylinderGeometry(0.24,0.28,0.34,16),toonMat(hatColor)),1.05);
      crown.position.y=0.40;head.add(crown);
    }else if(hat==='cap'){
      const dome=hullOutline(new T.Mesh(new T.SphereGeometry(0.31,16,10,0,Math.PI*2,0,Math.PI*0.46),toonMat(hatColor)),1.04);
      dome.position.y=0.04;head.add(dome);
    }
    const fcv=document.createElement('canvas');fcv.width=fcv.height=256;
    const fcx=fcv.getContext('2d');
    const ftex=new T.CanvasTexture(fcv);ftex.colorSpace=T.SRGBColorSpace;
    const facePlane=new T.Mesh(new T.PlaneGeometry(0.46,0.46),
      new T.MeshBasicMaterial({map:ftex,transparent:true,depthWrite:false}));
    facePlane.position.set(0,0,0.302);head.add(facePlane);
    let lastFaceKey='';
    function paintFace(expr='happy',blink=0,mouthOpen=0){
      const qm=Math.round(mouthOpen*4),qb=blink>0.7?1:0,fKey=`${expr}_${qb}_${qm}`;
      if(fKey===lastFaceKey)return;lastFaceKey=fKey;
      fcx.clearRect(0,0,256,256);fcx.strokeStyle=INK_CSS;fcx.fillStyle=INK_CSS;
      fcx.lineCap='round';fcx.lineJoin='round';
      if(expr==='happy'||expr==='sly'){
        fcx.fillStyle='rgba(235,115,105,0.36)';
        fcx.beginPath();fcx.ellipse(66,146,18,10,0,0,Math.PI*2);fcx.fill();
        fcx.beginPath();fcx.ellipse(190,146,18,10,0,0,Math.PI*2);fcx.fill();
        fcx.fillStyle=INK_CSS;
      }
      if(hat==='none'&&!bun&&!hair){
        fcx.lineWidth=14;fcx.beginPath();fcx.moveTo(46,56);
        fcx.quadraticCurveTo(128,22,210,58);fcx.stroke();
      }
      for(const s of [-1,1]){
        const ex=128+s*46,ey=114;
        if(qb||expr==='sleep'){
          fcx.lineWidth=10;fcx.beginPath();fcx.arc(ex,ey-4,18,0.15*Math.PI,0.85*Math.PI);fcx.stroke();
        }else if(expr==='deadpan'){
          fcx.lineWidth=10;fcx.beginPath();fcx.moveTo(ex-20,ey);fcx.lineTo(ex+20,ey);fcx.stroke();
        }else if(expr==='happy'){
          fcx.lineWidth=10;fcx.beginPath();fcx.arc(ex,ey+8,18,Math.PI*1.12,Math.PI*1.88);fcx.stroke();
        }else if(expr==='angry'){
          fcx.beginPath();fcx.arc(ex,ey+6,11,0,Math.PI*2);fcx.fill();
          fcx.lineWidth=11;fcx.beginPath();
          fcx.moveTo(ex-24,ey-18-s*10);fcx.lineTo(ex+24,ey-18+s*10);fcx.stroke();
        }else if(expr==='shock'||expr==='surprised'){
          fcx.fillStyle='#ffffff';fcx.lineWidth=9;
          fcx.beginPath();fcx.arc(ex,ey,22,0,Math.PI*2);fcx.fill();fcx.stroke();
          fcx.fillStyle=INK_CSS;fcx.beginPath();fcx.arc(ex,ey,7,0,Math.PI*2);fcx.fill();
        }else{
          fcx.beginPath();fcx.arc(ex,ey,11,0,Math.PI*2);fcx.fill();
        }
      }
      if(mustache){
        fcx.lineWidth=12;fcx.beginPath();fcx.moveTo(86,152);
        fcx.quadraticCurveTo(108,138,128,148);fcx.quadraticCurveTo(148,138,170,152);fcx.stroke();
      }
      fcx.lineWidth=10;
      if(expr==='shock'||expr==='surprised'){
        fcx.fillStyle='#8b1e24';fcx.beginPath();fcx.ellipse(128,174,20,24,0,0,Math.PI*2);
        fcx.fill();fcx.stroke();fcx.fillStyle=INK_CSS;
      }else if(mouthOpen>0.22){
        fcx.fillStyle='#8b1e24';fcx.beginPath();fcx.ellipse(128,170,18,10+14*mouthOpen,0,0,Math.PI*2);
        fcx.fill();fcx.stroke();fcx.fillStyle=INK_CSS;
      }else if(expr==='happy'||expr==='sly'){
        fcx.beginPath();fcx.arc(128,156,24,0.16*Math.PI,0.84*Math.PI);fcx.stroke();
      }else if(expr==='angry'){
        fcx.beginPath();fcx.arc(128,188,22,1.18*Math.PI,1.82*Math.PI);fcx.stroke();
      }else{
        fcx.beginPath();fcx.moveTo(106,170);fcx.lineTo(150,170);fcx.stroke();
      }
      ftex.needsUpdate=true;
    }
    paintFace('happy',0,0);
    function pose(p={}){
      if(p.at)root.position.set(...p.at);
      if(p.yaw!==undefined)root.rotation.y=p.yaw;
      root.rotation.x=p.pitch??0;root.rotation.z=p.lean??0;
      body.position.y=0.94+(p.bob??0);
      head.rotation.z=p.tilt??0;head.rotation.y=p.headYaw??0;
      const stride=p.stride??0;legL.rotation.x=stride;legR.rotation.x=-stride;
      if(p.crossedArms){armL.rotation.set(-0.45,0,0.65);armR.rotation.set(-0.45,0,-0.65);}
      else{
        armL.rotation.set(p.armLX??-stride*0.7,0,p.armLZ??0.22);
        armR.rotation.set(p.armRX??stride*0.7,0,p.armRZ??-0.22);
      }
      paintFace(p.expression??p.expr??'happy',p.blink??0,p.mouth??0);
    }
    return {root,body,head,armL,armR,legL,legR,shadow,pose};
  }
  function walkTo(t,start,end,fromX,toX,opts={}){
    const dur=Math.max(1e-4,end-start),u=smootherstep((t-start)/dur);
    const moving=t>start&&t<end,freq=opts.freq??13.5;
    const bob=moving?Math.abs(Math.sin((t-start)*freq))*(opts.bobAmp??0.065):0;
    const stride=moving?Math.sin((t-start)*freq)*(opts.strideAmp??0.55):0;
    return {x:mix(fromX,toX,u),bob,stride,moving};
  }
  function actionPushProp(t,start,end,fromX,toX,opts={}){
    const w=walkTo(t,start,end,fromX,toX,opts);
    const dir=Math.sign(toX-fromX)||1;
    const hands=[[0.26*dir,0.60+w.bob],[0.26*dir,0.60+w.bob]];
    return {...w,hands,propX:w.x+dir*(opts.propOffset??opts.gap??0.55)};
  }
  function actionPunch(t,hitTime,dir=1,opts={}){
    const ant=opts.anticipation??0.16,str=opts.strike??0.08,hold=opts.hitStop??0.05;
    const rec=opts.recoil??0.30,rcv=opts.recover??0.24,kb=opts.knockback??0.44;
    const t0=hitTime-ant-str,tWind=hitTime-str,tEndHold=hitTime+hold;
    const tPeakRec=tEndHold+rec*0.45,tDone=tEndHold+rec+rcv;
    let aDx=0,aLean=0,aArmX=0,tDx=0,tLean=0,tTilt=0,impact=0,shakeAmp=0;
    if(t>=t0&&t<tWind){const u=smootherstep((t-t0)/ant);
      aDx=-0.14*dir*u;aLean=-0.16*dir*u;aArmX=-0.45*u;
    }else if(t>=tWind&&t<hitTime){const u=1-Math.pow(2,-10*clamp((t-tWind)/str));
      aDx=mix(-0.14,0.26,u)*dir;aLean=mix(-0.16,0.22,u)*dir;aArmX=mix(-0.45,-1.55,u);
    }else if(t>=hitTime&&t<tEndHold){
      aDx=0.26*dir;aLean=0.22*dir;aArmX=-1.55;
      tDx=0.16*dir;tLean=0.22*dir;tTilt=0.26*dir;impact=1;shakeAmp=0.18;
    }else if(t>=tEndHold&&t<tDone){
      const uA=smootherstep((t-tEndHold)/(rec+rcv));
      aDx=mix(0.26,0,uA)*dir;aLean=mix(0.22,0,uA)*dir;aArmX=mix(-1.55,-0.6,uA);
      if(t<tPeakRec){const uR=smootherstep((t-tEndHold)/(tPeakRec-tEndHold));
        tDx=mix(0.16,kb,uR)*dir;tLean=mix(0.22,0.28,uR)*dir;tTilt=mix(0.26,0.34,uR)*dir;
        impact=Math.max(0,1-uR*1.4);shakeAmp=0.13*(1-uR);
      }else{const uB=smootherstep((t-tPeakRec)/(tDone-tPeakRec));
        tDx=mix(kb,kb*0.68,uB)*dir;tLean=mix(0.28,0,uB)*dir;tTilt=mix(0.34,0,uB)*dir;}
    }else if(t>=tDone){tDx=kb*0.68*dir;}
    return {aDx,aLean,aArmX,tDx,tLean,tTilt,impact,shakeAmp,
      attacker:{dx:aDx,lean:aLean,tilt:aLean,armX:aArmX},
      target:{dx:tDx,lean:tLean,tilt:tTilt}};
  }
  function actionPull(t,start,end,dirOrX=1,opts={}){
    const dir=typeof opts==='number'?opts:(Math.sign(dirOrX)||1);
    const o=typeof opts==='object'?opts:{};
    const dur=Math.max(0.2,end-start),u=clamp((t-start)/dur);
    const reach=u<0.25?smootherstep(u/0.25):1;
    const tug=(u>=0.25&&u<0.88)?(0.5+0.5*Math.sin((u-0.25)*Math.PI*4)):0;
    const pullAmt=u>=0.25?smootherstep((u-0.25)/0.65)*(o.dist??0.65):0;
    const dx=pullAmt*dir;
    const lean=u<0.25?-0.14*dir*reach:(0.20+0.08*tug)*dir;
    const expression=u<0.25?'curious':'angry';
    return {dx,lean,tug,u,puller:{dx,lean,expression,tug,u}};
  }
  function actionHandOver(t,start,end,from,to,opts={}){
    const dur=Math.max(0.2,end-start),u=clamp((t-start)/dur),e=smootherstep(u);
    let pos;
    if(Array.isArray(from)&&Array.isArray(to)){
      const mid=[(from[0]+to[0])*0.5,Math.max(from[1],to[1])+0.22,(from[2]+to[2])*0.5];
      pos=u<0.5
        ?[mix(from[0],mid[0],smootherstep(u*2)),mix(from[1],mid[1],smootherstep(u*2)),mix(from[2],mid[2],smootherstep(u*2))]
        :[mix(mid[0],to[0],smootherstep((u-0.5)*2)),mix(mid[1],to[1],smootherstep((u-0.5)*2)),mix(mid[2],to[2],smootherstep((u-0.5)*2))];
    }else{
      pos=[mix(from,to,e),(opts.y??1.15)+Math.sin(u*Math.PI)*0.22,opts.z??0];
    }
    const extG=u<0.5?smootherstep(u*2):smootherstep((1-u)*2);
    const extR=u<0.35?0:(u<0.65?smootherstep((u-0.35)/0.30):smootherstep((1-u)/0.35));
    return {pos,propPos:pos,extG,extR,transferred:u>=0.5};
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
  function cinematicLights(scene,opts={}){
    const {sky=0xffe4b8,ground=0x5c432c,hemiInt=0.68,keyColor=0xfff0cc,keyInt=2.35,
      keyPos=[16,24,14],shadowBound=28,shadowMapSize=2048,rimColor=0x9ac2ff,
      rimInt=0.8,rimPos=[-16,12,-18]}=opts;
    const hemi=new T.HemisphereLight(sky,ground,hemiInt);scene.add(hemi);
    const key=new T.DirectionalLight(keyColor,keyInt);
    key.position.set(...keyPos);key.castShadow=true;
    key.shadow.mapSize.set(shadowMapSize,shadowMapSize);
    const sc=key.shadow.camera;
    sc.left=-shadowBound;sc.right=shadowBound;sc.top=shadowBound;sc.bottom=-shadowBound;
    sc.near=1;sc.far=90;sc.updateProjectionMatrix();
    key.shadow.bias=-0.0004;key.shadow.normalBias=0.02;
    scene.add(key);scene.add(key.target);
    const rim=new T.DirectionalLight(rimColor,rimInt);
    rim.position.set(...rimPos);scene.add(rim);scene.add(rim.target);
    return {hemi,key,rim,sun:key,fill:rim};
  }
  function auditFrame(scene,camera,items=[]){
    return items.map(it=>{
      const p=new T.Vector3();
      if(it&&it.obj&&it.obj.getWorldPosition)it.obj.getWorldPosition(p);
      const v=p.clone().project(camera);
      return {name:it&&it.name,x:v.x,y:v.y,z:v.z,
        onScreen:Math.abs(v.x)<=1&&Math.abs(v.y)<=1&&v.z>=-1&&v.z<=1};
    });
  }
  return {mix,ease,backOut,spring,whipMix,shake,keys,aim,limb,inked,truss,canyonTex,waterTex,actor,
    smootherstep,CHAR_RATIOS,patchStableShadows,snapShadowCenter,comicDaylight,cinematicLights,
    auditFrame,glowLamp,lightShaft,
    softSmoke,lipSyncEnvelope,pillActor,walkTo,actionPushProp,actionPunch,actionPull,actionHandOver,
    pbrBrickTex,pbrWoodTex,pbrCobbleTex};
}
