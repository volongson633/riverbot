// The two banks are batched into one coloured mesh so the river stays light on phones.
window.buildBanks = function buildBanks(sim) {
  const T=THREE, {sin,cos,PI}=Math;
  let seed=1353;
  function rnd(min=0,max=1) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return min+(max-min)*seed/4294967296;
  }
  const pick=items=>items[Math.floor(rnd(0,items.length))];
  const points=[],colors=[],v=new T.Vector3(),c=new T.Color(),mat=new T.Matrix4(),quat=new T.Quaternion(),angles=new T.Euler();
  const shapes={
    box:new T.BoxGeometry(), boulder:new T.DodecahedronGeometry(1,0),
    leaf:new T.IcosahedronGeometry(1,0),ball:new T.IcosahedronGeometry(1,1),
    peg:new T.CylinderGeometry(1,1,1,9),cone:new T.ConeGeometry(1,1,5),
    pad:new T.CylinderGeometry(1,1,.03,12,1,false,.18,PI*1.85)
  };
  function part(shape,color,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0) {
    const geo=shapes[shape],pos=geo.attributes.position,index=geo.index;
    const n=index?index.count:pos.count;
    mat.compose(v.set(x,y,z),quat.setFromEuler(angles.set(rx,ry,rz)),new T.Vector3(sx,sy,sz));
    c.set(color);
    for(let i=0;i<n;i++){
      v.fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(mat);
      points.push(v.x,v.y,v.z);
      colors.push(c.r,c.g,c.b);
    }
  }
  const box=(...args)=>part('box',...args);
  function tri(a,b,d,col) {
    points.push(...a,...b,...d);c.set(col);
    for(let j=0;j<3;j++)colors.push(c.r,c.g,c.b);
  }
  const rocks=[0x838487,0x9a9990,0xbab4a9,0x828785,0x777f82,0xaba89b,0xc9c2ac];
  const grass=[0x8dcb54,0xa9d85f,0x95d057,0x97d361,0x8cc751];
  const shrubs=[0x46a341,0x4ea73f,0x65b439,0x339755,0x28904c,0x8bc63c];
  function stone(x,z,r) {
    part('boulder',pick(rocks),x,r*.17-.048,z,r,r*rnd(.53,.93),r*rnd(.65,1.32),rnd(-.35,.35),rnd(0,6),.13);
  }
  function tuft(x,y,z,r,water) {
    const palette=water?[0x589e2d,0x9dca35,0x7fba31,0xc2dd44]:[0x72b229,0x5ca13a,0xbdde42,0x8ecb26];
    for(let j=0;j<7;j++) {
      const a=rnd(0,6.28),h=r*rnd(.49,1.22);
      part('cone',pick(palette),x+cos(a)*r*.25,y+h*.36,z+sin(a)*r*.25,r*.079,h,r*.09,sin(a)*.63,0,-cos(a)*.63);
    }
    if(water && rnd()<.39){
      const h=r*1.31;
      part('peg',0x63992c,x,y+h/2,z,.016,h,.016);
      part('peg',0xa05b22,x,y+h,z,.037,.19,.037);
    }
  }
  function bush(x,y,z,r) {
    const color=pick(shrubs);
    part('boulder',color,x,y+.17*r,z,r,r*.78,r,rnd(),rnd(),rnd());
    for(let i=0;i<4;i++){
      part('leaf',pick([color,0x6abc45,0x90ce42,0x64ad34]),x+r*.69*cos(i*1.6),y+r*.46,z+r*.61*sin(i*1.6),r*.52,r*rnd(.41,.64),r*.46,rnd(),0,rnd());
    }
  }
  function tree(x,z,r) {
    part('peg',0x7a5436,x,.81,z,.12*r,1.2*r,.12*r);
    const palette=pick([[0x157346,0x219452,0x33a354,0x61b742],[0x428830,0x579e2b,0x77b931,0x96cb37],[0x147d51,0x20995c,0x4bae44,0x80c834]]);
    for(let j=0;j<6;j++){
      const a=j*2.4, size=r*rnd(.59,.81);
      part('ball',palette[Math.floor(j*.51)],x+cos(a)*r*.53,.32+r*(1+.13*j),z+sin(a)*r*.5,size,size*.92,size,rnd(),rnd(),rnd());
    }
    part('ball',palette[3],x+.08,.28+2.04*r,z-.04,r*.69,r*.72,r*.74,0,rnd(),.4);
  }
  function lilies(x,z,r) {
    for(let j=0;j<6;j++){
      const a=j*2.39,rad=r*rnd(.42,.91);
      const px=j===0 ? x:x+r*1.5*cos(a),pz=j===0 ? z:z+r*1.45*sin(a);
      part('pad',pick([0x9aca3b,0x62af41,0x5fab35,0x9dd344,0x73be42]),px,.024+j*.008,pz,rad,1,rad,0,a);
    }
    if(rnd()<.74) {
      for(let j=0;j<7;j++){
        const a=j*.898;
        part('leaf',j%2?0xffa0b3:0xffcfda,x+.07*cos(a),.111,z+.07*sin(a),.048,.096,.052,sin(a)*.94,0,-cos(a)*.94);
      }
      part('leaf',0xffc332,x,.146,z,.047,.046,.047);
    }
  }
  const width=sim.w+3;
  for(const side of [-1,1]){
    let last;
    const steps=Math.ceil(width*5.5);
    const sandy=[0xc59966,0xddb87f,0xcaa169,0xe2b780,0xdcaf7a];
    for(let j=0;j<=steps;j++){
      const x=-width+(2*width*j/steps),z=sim.shore(x,side);
      const edge=rnd(.12,.25), rise=rnd(.18,.33);
      const p=[[x,-.18,z-side*.15],[x,.065,z+side*.05],[x,rise,z+side*edge],[x,rise+.075,z+side*(edge+.16)],[x,.39,z+side*1.1],[x,.39,z+side*6]];
      if(last)for(let i=0;i<5;i++) {
        const palette=i<2?sandy:i===2?[0x659e2e,0x80b534,0x73a836]:grass;
        tri(last[i],p[i],p[i+1],pick(palette));tri(last[i],p[i+1],last[i+1],pick(palette));
      }
      last=p;
    }
    const clear=x=>side===1 || Math.abs(x-sim.dockX)>1;
    for(let x=-width;x<width;x+=rnd(.92,2.24)) {
      if(clear(x))tree(x,sim.shore(x,side)+side*rnd(1.26,2.17),rnd(.69,1.03));
    }
    for(let x=-width;x<width;x+=rnd(.28,.94)){
      if(clear(x)) bush(x,.37,sim.shore(x,side)+side*rnd(.6,1.26),rnd(.25,.79));
    }
    for(let x=-width;x<width;x+=rnd(.14,.39)){
      if(!clear(x))continue;
      const z=sim.shore(x,side);
      if(rnd()<.62)tuft(x,.25,z+side*rnd(.23,.59),rnd(.17,.42),false);
      if(rnd()<.18)for(let j=0;j<4;j++) {
        part('leaf',pick([0xffc51f,0xfff6c5,0xffef70,0xff8646]),x+rnd(-.2,.2),rnd(.42,.55),z+side*rnd(.3,.71),.063,.062,.065);
      }
    }
    for(let x=-width;x<width;x+=rnd(1.15,3.21)){
      if(!clear(x))continue;
      const extent=rnd(.6,1.55);
      for(let k=0;k<7;k++){
        const px=x+rnd(-.48,.48)*extent;
        if(!clear(px))continue;
        stone(px,sim.shore(px,side)-side*rnd(-.14,.31),extent*rnd(.1,.37));
      }
    }
    for(let x=-width;x<width;x+=rnd(.77,2.62)){
      if(!clear(x))continue;
      for(let i=0;i<4;i++){
        const px=x+rnd(-.2,.2);
        tuft(px,-.03,sim.shore(px,side)-side*rnd(.07,.41),rnd(.34,.73),true);
      }
    }
    const clusters=side<0?[-.908,-.375,.278,.694]:[-.79,-.406,.332,.887];
    for(const u of clusters){
      const x=sim.w*u;
      lilies(x,sim.shore(x,side)-side*rnd(.53,.82),rnd(.175,.27));
    }
  }
  // Landing stage, pilings with rope collars and a striped life ring.
  const dock=sim.dockX,base=sim.shore(dock,-1);
  for (const dir of [-1,1]) {
    box(0x7d4328,dock+dir*.54,.178,base+.065,.174,.18,3.12);
    for(const k of [-.86,.22,1.416]){
      const x=dock+dir*.724,z=base+k;
      part('peg',0x75422c,x,.267,z,.107,.83,.107);
      part('peg',0xe3b476,x,.687,z,.086,.013,.086);
      for(let n=0;n<2;n++)part('peg',0xf8d19a,x,.536+n*.049,z,.119,.039,.119);
    }
  }
  for(let i=0;i<14;i++){
    const z=base+1.429-i*.213;
    box(pick([0xc78246,0xd89152,0xeaa761,0xbf7943]),dock,.336,z,1.41+rnd(-.04,.04),.13,.201,0,rnd(-.016,.016));
    for(const k of [-.51,.51])part('peg',0x704732,dock+k,.404,z,.018,.012,.018);
  }
  for(let j=0;j<8;j++){
    shapes.ring=new T.TorusGeometry(.236,.072,7,5,.786);
    part('ring',j%2?0xff5222:0xfff4dc,dock+.29,.493,base+.863,1,1,1,PI/2,0,j*PI/4);
    shapes.ring.dispose();
  }
  Object.values(shapes).forEach(geo=>geo.dispose());
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,roughness:.92}));
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
};
