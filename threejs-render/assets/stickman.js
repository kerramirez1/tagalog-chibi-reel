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
  return {mix,ease,backOut,spring,whipMix,shake,keys,aim,limb,inked,truss,canyonTex,waterTex,actor};
}
