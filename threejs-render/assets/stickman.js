// Optional drawing + motion primitives. All time comes from the caller, in seconds.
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
  function actor(scene,options={}){
    const {ink='#181527',face='#fffaf0',shirt='#158b92',accent='#ffc967',scale=1,
      rimShade=true,castShadow=true}=options;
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
    function path(points,width=.04,color=ink,solid=false){
      ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      if(solid){ctx.closePath();ctx.fillStyle=color;ctx.fill()}
      if(width){ctx.lineWidth=width;ctx.strokeStyle=solid?ink:color;ctx.stroke()}
    }
    function oval(x,y,rx,ry,color=ink,width=0){
      ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
      if(width){ctx.lineWidth=width;ctx.strokeStyle=ink;ctx.stroke()}
    }
    function pose(camera,p={}){
      const {at=[0,0,0],hip=[0,.62],lean=0,tilt=0,gaze=0,blink=0,expression='neutral',
        feet=[[-.155,.026],[.155,.026]],hands=[[-.29,.63],[.29,.63]],mouth=0}=p;
      mesh.position.set(...at);mesh.rotation.y=p.yaw??Math.atan2(camera.position.x-at[0],camera.position.z-at[2]);
      shadow.position.set(at[0],(p.floor??at[1])+.003,at[2]);shadow.visible=p.shadow!==false;
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,768,768);
      ctx.setTransform(300,0,0,-300,384,720);ctx.lineCap=ctx.lineJoin='round';
      const [x,y]=hip,sx=x+lean,sy=y+.45,actorHands=[],actorFeet=[];
      const drawing={ctx,oval,path,ink,pose:p};
      function hook(key){ctx.save();options[key]?.(drawing);ctx.restore()}
      hook('behind');
      for(const [i,s] of [-1,1].entries()){
        const leg=limb([x+s*.084,y],feet[i],.306,.306,p.knees?.[i]??s);
        path(leg,.04);const [fx,fy]=leg[2];actorFeet.push(leg[2]);oval(fx+.021*s,fy,.062,.026);
      }
      path([[x-.149,y-.02],[sx-.168,sy],[sx,sy+.07],[sx+.168,sy],[x+.149,y-.02]],.032,shirt,true);
      if(rimShade){
        const grad=ctx.createLinearGradient(sx-.17,sy,sx+.17,y);
        grad.addColorStop(0,'rgba(255,255,255,.16)');grad.addColorStop(.55,'rgba(255,255,255,0)');grad.addColorStop(1,'rgba(24,21,39,.14)');
        path([[x-.142,y-.012],[sx-.16,sy-.006],[sx,sy+.06],[sx+.16,sy-.006],[x+.142,y-.012]],0,grad,true);
      }
      path([[sx-.122,sy-.006],[sx,sy-.132],[sx+.122,sy-.006]],.026,accent,true);
      hook('outfit');
      for(const [i,s] of [-1,1].entries()){
        const arm=limb([sx+s*.155,sy-.035],hands[i],.249,.239,p.elbows?.[i]??s);
        path(arm,.038);oval(...arm[2],.038,.038);actorHands.push(arm[2]);
      }
      ctx.save();ctx.translate(sx,sy+.353);ctx.rotate(tilt);
      oval(0,0,.352,.342,face,.035);
      if(rimShade){
        const hgrad=ctx.createRadialGradient(-.08,.1,.04,0,0,.36);
        hgrad.addColorStop(0,'rgba(255,255,255,.22)');hgrad.addColorStop(.72,'rgba(255,255,255,0)');hgrad.addColorStop(1,'rgba(24,21,39,.12)');
        oval(0,0,.334,.324,hgrad,0);
      }
      if(!p.back){
        const happy=expression==='happy',sad=expression==='sad',mad=expression==='angry',
          shock=expression==='surprised',smug=expression==='smug',drowsy=expression==='drowsy';
        ctx.save();ctx.translate(.068*gaze,0);
        for(const s of [-1,1]){
          const ex=.121*s,ey=.02;
          if(blink>.82)path([[ex-.046,ey],[ex,ey+.011],[ex+.046,ey]],.021);
          else{
            if(shock)oval(ex,ey,.067,.081,'white',.019);
            const eh=(shock?.024:.05)*(1-blink)*(drowsy?.48:smug?.65:1);
            oval(ex+gaze*.019,ey-(drowsy?.014:0),shock?.017:.026,eh,ink);
            if(drowsy||smug)path([[ex-.052,ey+.024],[ex+.052,ey+.024]],.022);
          }
          const slope=mad?.049:sad?-.044:smug?-.018:0,by=shock?.171:drowsy?.095:.127;
          path([[ex-s*.055,by-slope/2],[ex+s*.052,by+slope/2]],.024);
        }
        if(shock||mouth>0)oval(0,-.122,.055,.023+.061*(shock?1:mouth));
        else if(drowsy)path([[-.045,-.12],[.045,-.12]],.021);
        else{
          const dy=happy?-.059:smug?-.038:sad||mad?.041:0;
          path(Array.from({length:11},(_,i)=>[(i-5)*.018,-.115+dy*Math.sin(i*Math.PI/10)]),.021);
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
  return {mix,ease,backOut,spring,whipMix,shake,keys,aim,limb,actor};
}
