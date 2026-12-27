(() => {
  const water = `
    varying vec3 wp;
    uniform float seconds;
    uniform vec2 dims;
    uniform vec4 boatPos;
    uniform vec2 engines;
    uniform vec3 stripRail;
    uniform vec4 stripLight;
    uniform bool onboard;
    float hash(vec2 p){
      vec3 v=fract(p.xyx*vec3(.11369,.13787,.09987));
      v+=dot(v,v.yzx+19.19);
      return fract((v.x+v.y)*v.z);
    }
    // Planar interpolation on triangles gives the water its small facets.
    float facets(vec2 p){
      vec2 uv=fract(p);
      vec2 k=floor(p);
      if(uv.x+uv.y>1.0) {
        uv=1.0-uv;
        k+=1.0;
        return dot(vec3(hash(k),hash(k-vec2(1,0)),hash(k-vec2(0,1))),vec3(1.-uv.x-uv.y,uv));
      }
      return dot(vec3(hash(k),hash(k+vec2(1,0)),hash(k+vec2(0,1))),vec3(1.-uv.x-uv.y,uv));
    }
    float line(float dist,float width) {
      return 1.0-smoothstep(width,width+.019,abs(dist));
    }
    void main(){
      vec2 p=wp.xz;
      float u=p.x/dims.x;
      float a=dims.y*(-.743+.051*sin(u*6.-1.6)+.037*cos(u*11.+.5)+.011*sin(p.x*3.));
      float b=dims.y*(.906+.073*cos(u*6.+.1)+.038*sin(u*9.-.2)+.015*sin(p.x*3.));
      float dist=min(b-p.y,p.y-a);
      float t=seconds;
      float l=facets(p*vec2(.6,1.12)+vec2(-t*.075,t*.047));
      float n=facets(p*vec2(1.8,3.6)+vec2(-t*.16,.16*sin(t*.65)));
      float f=facets(p*vec2(2.7,7.5)+vec2(-t*.37,t*.26));
      float wave=.39*l+.39*n+.22*f;
      float deep=smoothstep(-.8,3.95,dist-.72+1.24*l);
      vec3 col=mix(vec3(.31,.857,.71),vec3(.035,.576,.721),deep);
      col=mix(col,vec3(.015,.665,.72),.17+.12*sin(p.x*.91+2.*l));
      col+=vec3(.16,.169,.141)*(l-.5)+vec3(.27,.19,.15)*(wave-.5);
      vec2 r=p*vec2(.72,1.9);
      r.y+=.21*sin(2.*p.x+t*.6)+.11*sin(4.*p.x+.2*t);
      float d=facets(r*2.05+vec2(-.22*t,.035*t))-.5;
      float sheen=facets(p*vec2(.65,1.1)+t*.045);
      col+=vec3(.083,.07,.035)*(1.0-smoothstep(.006,.072,abs(d)))*(.18+.92*sheen)*(1.4-deep);
      float foam=dist+.28*(f-.51)+.143*sin(t*1.4+3.*p.x);
      col+=vec3(.52,.36,.28)*line(foam-.14,.052)*(.68+.32*l);
      col+=vec3(.28,.24,.2)*line(foam-.34,.014)*smoothstep(.35,.64,n);
      col+=.11*(1.-smoothstep(.03,.63,dist));
      // Slender highlights move at different speeds across the current.
      vec2 cell=vec2(p.x*.78-t*.147,p.y*2.1);
      vec2 id=floor(cell);
      float phase=hash(id);
      vec2 uv=fract(cell)-.5+vec2(.25,.34)*(2.*vec2(phase,hash(id+4.2))-1.);
      float shimmer=.5+.5*sin(1.63*t+phase*43.);
      float streak=length(uv*vec2(1.,4.4));
      col+=vec3(.57,.6,.56)*(1.-smoothstep(.055,.086,streak/(.42+1.71*phase)))*shimmer*shimmer*.68;
      col+=vec3(.46,.42,.39)*smoothstep(.79,.99,f)*smoothstep(.4,.69,l);
      // Hull shadow, bow ripples, foam and the twin paddle wakes.
      vec2 dp=p-boatPos.xy;
      vec2 q=vec2(dot(dp,vec2(boatPos.w,-boatPos.z)),dot(dp,boatPos.zw));
      float shadow=1.-smoothstep(.66,1.28,length(q*vec2(1.,.66)));
      col*=1.-.34*shadow;
      float wake=0.;
      float power=abs(engines.x)+abs(engines.y);
      for(int i=0;i<2;i++){
        float s=i==0?-1.:1.;
        float speed=abs(i==0?engines.y:engines.x);
        vec2 e=vec2(q.x*s-.95,q.y+1.03);
        float along=-e.y;
        float noise=facets(e*vec2(8.,5.)+vec2(s*1.23,t*2.1));
        float radius=length(e*vec2(1.,.8))+.14*(noise-.5);
        float ring=fract(radius-.44*t);
        wake+=line(ring-.43,.014)*max(0.,1.-radius)*(.62+speed);
        wake+=max(0.,.31-radius)*2.*noise;
        float spread=abs(e.x-along*.24+.15*(noise-.5));
        float tail=(1.-smoothstep(0.,.29+along*.19,spread))*smoothstep(-.24,.17,along)*(1.-smoothstep(.17,3.5,along));
        wake+=tail*(.21+speed*1.62)*(noise+.16);
        float head=length(vec2((q.x-s*.62)*1.35,q.y-1.1))+.072*f;
        wake+=line(head-.69,.016)*smoothstep(.94,1.43,q.y)*(.39+power*.47);
        float ripple=abs(q.x)-.88-(1.-q.y)*.11+.065*sin(q.y*9.+t*3.)+.09*n;
        wake+=line(ripple,.012)*smoothstep(-1.6,.14,q.y)*(1.-smoothstep(.96,1.5,q.y))*(.42+.45*power);
      }
      // A soft patch just outside the upper roller, below the angled LED bar.
      float dz=max(0.,abs(q.y-stripRail.y)-stripRail.z);
      float gap=length(vec2(q.x-stripRail.x,dz*1.18));
      float reflected=(1.-smoothstep(.045,.69,gap))*smoothstep(.74,.92,q.x*sign(stripRail.x));
      col=mix(col,stripLight.rgb,stripLight.a*reflected*(.18+.26*f));
      col=mix(col,vec3(.91,1.,1.),clamp(wake,0.,.96));
      if(onboard) col=mix(col,vec3(.78,.93,.96),smoothstep(10.,36.,length(dp)));
      gl_FragColor=vec4(col,1.);
    }`;
  function rippleTexture() {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=128;
    const ctx=canvas.getContext('2d');
    const radial=ctx.createRadialGradient(64,64,2,64,64,55);
    radial.addColorStop(0,'#003444bd');
    radial.addColorStop(.48,'#00435b74');
    radial.addColorStop(1,'#00496a00');
    ctx.fillStyle=radial;
    ctx.fillRect(0,0,128,128);
    for(const [radius,begin,end] of [[44,.12,1.74],[43,2.21,3.97],[44,4.4,5.86],[55,.71,1.58],[53,3.54,4.5]]){
      ctx.strokeStyle=radius>50?'#c8fff7a6':'#e7ffffd6';
      ctx.lineWidth=radius>50?2:2.8;
      ctx.beginPath();ctx.arc(64,64,radius,begin,end);ctx.stroke();
    }
    const tex=new THREE.CanvasTexture(canvas);
    tex.colorSpace=THREE.SRGBColorSpace;
    return tex;
  }
  // The orthographic view ends just outside the play area. Continue both
  // shores for the lower camera so it can see downstream, even at the edge.
  function distantBanks(sim) {
    const T=THREE, group=new T.Group();
    const terrain=[], colors=[], color=new T.Color(), part=new T.Object3D();
    const forest=new T.InstancedMesh(new T.DodecahedronGeometry(1),
      new T.MeshStandardMaterial({flatShading:true,roughness:.95}), 512);
    let count=0;
    const mound=(x,y,z,r,h,tint)=>{
      part.position.set(x,y,z);
      part.rotation.y=x*2;
      part.scale.set(r,h,r);
      part.updateMatrix();
      forest.setMatrixAt(count,part.matrix);
      forest.setColorAt(count++,color.setHex(tint));
    };
    for(const end of [-1,1])for(const side of [-1,1]) {
      let prev;
      for(let i=0;i<=56;i++) {
        const x=end*(sim.w+2.93+i*.68),z=sim.shore(x,side);
        const row=[[x,-.24,z-.12*side],[x,.25,z+.26*side],[x,.32,z+side*1.3],[x,.32,z+side*9]];
        if(prev)for(let k=0;k<3;k++){
          terrain.push(...prev[k],...prev[k+1],...row[k],...row[k],...prev[k+1],...row[k+1]);
          color.setHex([0xd5a86f,0x8dc656,0x6bb34a][k]);
          for(let j=0;j<6;j++)colors.push(color.r,color.g,color.b);
        }
        prev=row;
        const r=.79+.32*Math.sin(x*7.7);
        mound(x,.46,z+side*.83,.62,.36+r*.2,i%2?0x64b341:0x52a038);
        if(i%2===0) {
          mound(x,.88,z+side*2.06,1.14,1.02,0x288b4e);
          mound(x,1.38+r*.4,z+side*2.08,r*1.18,r*1.35,i%4?0x3e9e48:0x64b243);
        }
      }
    }
    forest.count=count;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(terrain,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    group.add(forest,new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})));
    group.children.forEach(m=>m.layers.set(1));
    return group;
  }
  function skyDome() {
    // Low mountain ridges in the haze above the water. This mesh follows the
    // camera position, keeping the horizon steady as the boat turns.
    const T=THREE;
    const sky=new T.Mesh(new T.SphereGeometry(53,32,16),new T.ShaderMaterial({
      side:T.BackSide, depthWrite:false,
      vertexShader:`varying vec3 dir;
        void main(){dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec3 dir;
        void main(){
          vec3 d=normalize(dir);
          float a=atan(d.x,d.z);
          vec3 horizon=vec3(.78,.93,.96);
          vec3 color=mix(horizon,vec3(.27,.69,.96),smoothstep(.01,.48,d.y));
          float farHill=.067+.029*sin(12.*a)+.012*cos(36.*a)+.017*sin(5.*a);
          float nearHill=.042+.016*cos(a*15.)+.014*sin(a*6.+2.)+.006*cos(a*38.);
          if(d.y<farHill)color=vec3(.63,.84,.91);
          if(d.y<nearHill)color=vec3(.48,.79,.82);
          gl_FragColor=vec4(mix(horizon,color,smoothstep(-.02,.04,d.y)),1.);
        }`
    }));
    sky.layers.set(1);
    return sky;
  }
  const pitch=.81;
  window.webRiver = function webRiver(viewport) {
    const T=THREE;
    const scene=new T.Scene(),cam=new T.OrthographicCamera(-10,10,4,-4,.1,100);
    const sky=skyDome(), haze=new T.Fog(0xc7edf5,10,36);
    scene.add(sky);
    cam.position.set(0,32*pitch,32*Math.sqrt(1-pitch*pitch));
    cam.lookAt(0,0,0);
    const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    viewport.appendChild(renderer.domElement);
    const sun=new T.DirectionalLight(0xfff3d9,2.26);
    sun.position.set(-9,16,-6);
    sun.castShadow=true;
    sun.shadow.mapSize.set(2048,2048);
    sun.shadow.bias=-.00021;
    sun.shadow.normalBias=.016;
    scene.add(sun,new T.HemisphereLight(0xf1fbff,0xb5dbea,1.93));
    const {stripX,stripZ,stripLength,stripLean}=window.boatFittings;
    const halfReach=stripLength*Math.sin(stripLean)/2;
    const uniforms={
      seconds:{value:0},dims:{value:new T.Vector2()},boatPos:{value:new T.Vector4()},
      engines:{value:new T.Vector2()},
      stripRail:{value:new T.Vector3(stripX,stripZ+halfReach,halfReach)},
      stripLight:{value:new T.Vector4(0,0,0,0)},onboard:{value:false}
    };
    const plane=new T.PlaneGeometry(1,1);
    const surface=new T.Mesh(plane,new T.ShaderMaterial({
      uniforms,
      vertexShader:'varying vec3 wp; void main(){vec4 p=modelMatrix*vec4(position,1.); wp=p.xyz; gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader:water
    }));
    const shade=new T.Mesh(plane,new T.ShadowMaterial({opacity:.27,color:0x083049,depthWrite:false}));
    shade.receiveShadow=true;
    shade.position.y=.006;
    shade.rotation.x=surface.rotation.x=-Math.PI/2;
    shade.renderOrder=-1;
    scene.add(surface,shade);
    const boat=createBoat(), onboard=boat.onboard;
    scene.add(boat.group);
    // The inspection view looks straight into the hold, independent of yaw.
    const binCam=new T.OrthographicCamera(-.84,.84,.63,-.63,.05,4);
    binCam.position.set(0,2.6,-.899);
    binCam.rotation.x=-Math.PI/2;
    binCam.name='Bên trong thùng';
    boat.group.add(binCam);
    const reflection=new T.Color();
    let previousLight;
    function tintReflection(sim) {
      const key=sim.light?(sim.rgb||'white'):'off';
      if(key===previousLight)return;
      previousLight=key;
      reflection.set(window.boatFittings.colours[key] || '#ffffff').convertLinearToSRGB();
      uniforms.stripLight.value.set(reflection.r,reflection.g,reflection.b,key==='off'?0:1);
    }
    const ripple=new T.MeshBasicMaterial({map:rippleTexture(),transparent:true,depthWrite:false});
    const objects=new Map();
    let banks, extensions, lastTime=0, currentSim=null;
    let output=null, ctx=null, lastCapture=-Infinity, hasFrame=false;
    const captureMatrix=new T.Matrix4(), projected=new T.Vector3(), fullViewport=new T.Vector4();
    const riverScale=new T.Vector3();
    function resize(sim) {
      const {clientWidth:width,clientHeight:height}=viewport;
      renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1,Math.sqrt(2400000/(width*height))));
      renderer.setSize(width,height,false);
      cam.left=-sim.w;cam.right=sim.w;cam.top=sim.h*pitch;cam.bottom=-cam.top;
      cam.updateProjectionMatrix();
      uniforms.dims.value.set(sim.w,sim.h);
      const reach=Math.hypot(sim.w,sim.h)+1;
      Object.assign(sun.shadow.camera,{left:-reach,right:reach,top:reach,bottom:-reach,near:.1,far:55});
      sun.shadow.camera.updateProjectionMatrix();
      surface.scale.set(2*sim.w+1,2*sim.h+1,1);
      shade.scale.copy(surface.scale);
      if(banks){
        scene.remove(banks);
        banks.geometry.dispose();banks.material.dispose();
      }
      banks=buildBanks(sim);
      scene.add(banks);
      if(extensions){
        scene.remove(extensions);
        for(const part of extensions.children) {
          if(part.isInstancedMesh)part.dispose();
          part.geometry.dispose();
          part.material.dispose();
        }
        extensions=null;
      }
      currentSim=sim;
      lastCapture=-Infinity;
      hasFrame=false;
    }
    // Copy the forward view before redrawing the full overhead view. Both
    // passes stay in a single frame, with one GL context and one shadow pass.
    function capture(sim,now) {
      if(!extensions) {
        extensions=distantBanks(sim);
        scene.add(extensions);
      }
      const buffer=renderer.domElement, dpr=renderer.getPixelRatio();
      const factor=Math.min(1,buffer.width/output.width,buffer.height/output.height);
      if(!factor)return false;
      const w=Math.max(1,Math.floor(output.width*factor)),h=Math.max(1,Math.floor(output.height*factor));
      const aspect=output.width/output.height;
      if(aspect!==onboard.aspect){
        onboard.aspect=aspect;
        onboard.updateProjectionMatrix();
      }
      renderer.getViewport(fullViewport);
      riverScale.copy(surface.scale);
      surface.scale.set(2*sim.w+82,2*sim.h+14,1);
      onboard.getWorldPosition(sky.position);
      scene.fog=haze;
      uniforms.onboard.value=true;
      try {
        renderer.setViewport(0,0,w/dpr,h/dpr);
        renderer.render(scene,onboard);
        ctx.drawImage(buffer,0,buffer.height-h,w,h,0,0,output.width,output.height);
        captureMatrix.multiplyMatrices(onboard.projectionMatrix,onboard.matrixWorldInverse);
        lastCapture=now;
        hasFrame=true;
      } finally {
        renderer.setViewport(fullViewport);
        surface.scale.copy(riverScale);
        uniforms.onboard.value=false;
        scene.fog=null;
      }
      return true;
    }
    function captureBin(canvas,sim,layer) {
      const buffer=renderer.domElement, dpr=renderer.getPixelRatio();
      const factor=Math.min(1,buffer.width/canvas.width,buffer.height/canvas.height);
      if(!factor)return;
      const w=Math.floor(canvas.width*factor), h=Math.floor(canvas.height*factor);
      renderer.getViewport(fullViewport);
      const shadows=renderer.shadowMap.autoUpdate;
      // Cut away the lid only in this pass. Leave the solar panel and its
      // 30-degree hinge untouched in both of the normal views.
      boat.solarPanel.visible=false;
      renderer.shadowMap.autoUpdate=false;
      const hidden=[];
      try {
        if(layer)for(const [item,{model}] of objects){
          if(item.progress<1 || !sim.inLayer(item,layer)){
            hidden.push(model);
            model.visible=false;
          }
        }
        renderer.setViewport(0,0,w/dpr,h/dpr);
        renderer.render(scene,binCam);
        canvas.getContext('2d').drawImage(buffer,0,buffer.height-h,w,h,0,0,canvas.width,canvas.height);
      } finally {
        renderer.setViewport(fullViewport);
        renderer.shadowMap.autoUpdate=shadows;
        boat.solarPanel.visible=true;
        for(const model of hidden)model.visible=true;
      }
    }
    function projectCamera(x,z,y=.1) {
      if(!hasFrame || !output)return null;
      projected.set(x,y,z).applyMatrix4(captureMatrix);
      if(Math.max(Math.abs(projected.x),Math.abs(projected.y),Math.abs(projected.z))>1)return null;
      return {x:(1+projected.x)/2,y:(1-projected.y)/2};
    }
    function setCamera(canvasOrNull) {
      output=canvasOrNull||null;
      ctx=output && output.getContext('2d');
      lastCapture=-Infinity;
      hasFrame=false;
      if(ctx && currentSim)snapCamera();
    }
    function snapCamera() {
      if(!ctx || !currentSim)return null;
      draw(currentSim,{force:true});
      return hasFrame ? output : null;
    }
    function draw(sim,{binCanvas=null,layer=0,force=false}={}) {
      currentSim=sim;
      const b=sim.boat,t=sim.time;
      const dt=Math.min(.16,Math.max(0,t-lastTime));
      lastTime=t;
      uniforms.seconds.value=t;
      uniforms.boatPos.value.set(b.x,b.z,Math.sin(b.yaw),Math.cos(b.yaw));
      uniforms.engines.value.set(b.left,b.right);
      boat.group.position.set(b.x,.016*Math.sin(t*2.33),b.z);
      boat.group.rotation.set(.019*Math.sin(t*1.67),b.yaw,.019*Math.sin(t*2.07),'YXZ');
      boat.update(dt,b.left,b.right,sim.belt,sim.light,sim.rgb,sim.ledCount);
      tintReflection(sim);
      for(const [item,record] of objects){
        if(sim.items.includes(item))continue;
        record.model.removeFromParent();scene.remove(record.ring);objects.delete(item);
      }
      for(const item of sim.items) {
        let record=objects.get(item);
        if(!record) {
          record={model:createLitter(item.type),ring:new T.Mesh(plane,ripple)};
          scene.add(record.model,record.ring);
          objects.set(item,record);
        }
        const {model,ring}=record;
        const wobble=t*1.8+item.id*5.63;
        ring.visible=item.progress<0;
        if(item.progress<0){
          model.position.set(item.x,.066+.021*Math.sin(wobble),item.z);
          model.rotation.set(.09*Math.sin(wobble),item.angle+.135*Math.sin(wobble*.44),.093*Math.cos(wobble),'YXZ');
          const r=1+.077*Math.sin(wobble*1.27);
          ring.position.set(item.x,.017,item.z);
          ring.rotation.set(-Math.PI/2,0,model.rotation.y);
          ring.scale.set(r,r*(item.type==='bag'?1:.76),1);
        }else{
          if(model.parent!==boat.group)boat.group.add(model);
          const p=window.boatFittings.carriedPose(item);
          model.position.set(p.x,p.y,p.z);
          model.rotation.set(p.pitch,p.yaw,p.roll,'YXZ');
          model.scale.set(p.scale,p.height,p.depth);
        }
      }
      const now=performance.now();
      const fresh=ctx && output.width && output.height &&
        (force || now-lastCapture>=1000/12-1) && capture(sim,now);
      if(binCanvas)captureBin(binCanvas,sim,layer);
      if(fresh)renderer.shadowMap.autoUpdate=false;
      try {renderer.render(scene,cam)}
      finally {if(fresh)renderer.shadowMap.autoUpdate=true}
    }
    return {resize,draw,setCamera,snapCamera,projectCamera};
  };
})();
