// Model-space botanical studies. The same meshes appear from every viewing angle.
function createSpecimens(T, scene) {
  let state = 429;
  const sample = () => ((state = (1664525 * state + 1013904223) >>> 0) / 4294967296);
  const v = (x,y,z) => new T.Vector3(x,y,z);
  const material = (color, roughness=.7) => new T.MeshStandardMaterial({color,roughness});
  function add(group, geometry, mat) {
    const mesh = new T.Mesh(geometry,mat);
    group.add(mesh);
    return mesh;
  }
  function twig(group,points,radius,mat) {
    return add(group,new T.TubeGeometry(new T.CatmullRomCurve3(points),12,radius,6,false),mat);
  }
  function texture(width,height,painter) {
    const c=document.createElement('canvas');c.width=width;c.height=height;
    painter(c.getContext('2d'),width,height);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    return map;
  }
  const pepper=new T.Group(),iris=new T.Group(),wood=new T.Group();
  const stem=material(0x655038);
  const skin=texture(256,128,(g,w,h)=>{
    g.fillStyle='#cb8c87';g.fillRect(0,0,w,h);
    for(let i=0;i<1200;i++){
      const x=sample()*w,y=sample()*h;
      g.strokeStyle=sample()>.5?'#703a4275':'#e6b8a77a';
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+2,y+3,x+4*sample(),y+7*sample());g.stroke();
    }
  });
  const berries=['#c75a63','#d16f76','#b54356','#a5434f'].map(color=>new T.MeshStandardMaterial({color,map:skin,bumpMap:skin,bumpScale:.018,roughness:.67}));
  const berryShape=new T.IcosahedronGeometry(.165,3);
  const pts=berryShape.attributes.position;
  for(let i=0;i<pts.count;i++){
    const x=pts.getX(i),y=pts.getY(i),z=pts.getZ(i);
    const f=1+.045*Math.sin(33*x+9*y)*Math.cos(22*z-16*y);
    pts.setXYZ(i,x*f,y*f*.94,z*f);
  }
  berryShape.computeVertexNormals();
  twig(pepper,[v(-.7,-.44,0),v(-.28,-.12,.06),v(.05,.1,.09),v(.6,.43,0)],.037,stem);
  for(let i=0;i<18;i++){
    const t=i/18,a=i*2.4;
    const root=v(-.53+t*1.05,-.3+t*.68,.03);
    const end=root.clone().add(v(Math.cos(a)*.31,.12+sample()*.11,Math.sin(a)*.34));
    twig(pepper,[root,root.clone().lerp(end,.5).add(v(0,.05,0)),end],.014,stem);
    const fruit=add(pepper,berryShape,berries[i%4]);fruit.position.copy(end);fruit.rotation.y=a;
    const crown=add(pepper,new T.ConeGeometry(.033,.023,5),stem);crown.position.copy(end);crown.position.y+=.147;
  }
  const petalMap=texture(384,512,(g,w,h)=>{
    const wash=g.createLinearGradient(0,0,0,h);wash.addColorStop(0,'#bda9ec');wash.addColorStop(.5,'#8261be');wash.addColorStop(1,'#5b377b');g.fillStyle=wash;g.fillRect(0,0,w,h);
    for(let i=0;i<125;i++){const x=w*i/125;g.strokeStyle=i%4?'#54416e48':'#f0dffb80';g.lineWidth=i%4?1:1.6;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+sample()*12,h*.4,w*.5+(x-w*.5)*.42,h*.78,w*.5+(x-w*.5)*.20,h);g.stroke();}
  });
  const petalMat=new T.MeshPhysicalMaterial({map:petalMap,bumpMap:petalMap,bumpScale:.008,side:T.DoubleSide,roughness:.67,sheen:.8,sheenColor:0xeadbff});
  for(let k=0;k<6;k++){
    const outer=k%2===0,geometry=new T.PlaneGeometry(1,1,30,38),pos=geometry.attributes.position,uv=geometry.attributes.uv;
    for(let i=0;i<pos.count;i++){
      const t=uv.getY(i),u=uv.getX(i)*2-1;
      const width=(outer?.41:.30)*Math.pow(Math.sin(Math.PI*t),.64)+.012;
      const fringe=Math.pow(Math.abs(u),2)*(.03+.065*t)*Math.sin(t*33+k+u*7);
      const y=outer?.65*Math.sin(Math.PI*t)-.20*t:1.05*t-.15*t*t;
      pos.setXYZ(i,u*width,y+.10*u*u+fringe,(outer?.96:.37)*t+.09*Math.cos(u*Math.PI/2)*Math.sin(t*Math.PI)+fringe);
    }
    geometry.computeVertexNormals();const petal=add(iris,geometry,petalMat);petal.rotation.y=k*Math.PI/3+.15;
    if(outer){const beard=add(iris,new T.SphereGeometry(.08,14,10),material(0xe4ad3e));beard.scale.set(.63,.7,2.4);beard.position.set(Math.sin(petal.rotation.y)*.27,.45,Math.cos(petal.rotation.y)*.27);}
  }
  twig(iris,[v(-.19,-.68,.04),v(-.05,-.34,0),v(0,.035,0)],.034,material(0x637254));
  const woodMap=texture(512,192,(g,w,h)=>{
    g.fillStyle='#b37c51';g.fillRect(0,0,w,h);
    for(let i=0;i<1200;i++){
      const y=sample()*h,phase=sample()*.6,amp=2+sample()*5;
      g.strokeStyle=sample()>.47?'rgba(75,42,29,.31)':'rgba(246,203,146,.42)';
      g.lineWidth=.4+sample();
      g.beginPath();for(let x=0;x<=w;x+=4){const yy=y+amp*Math.sin(x/68+y*.022+phase)+.9*Math.sin(x/17);if(x===0)g.moveTo(x,yy);else g.lineTo(x,yy);}g.stroke();
    }
  });
  const woodMat=new T.MeshStandardMaterial({map:woodMap,bumpMap:woodMap,bumpScale:.018,roughness:.87,side:T.DoubleSide});
  for(let k=0;k<4;k++){
    const geo=new T.PlaneGeometry(1,1,28,9),pos=geo.attributes.position,uv=geo.attributes.uv;
    for(let i=0;i<pos.count;i++){
      const u=uv.getX(i),t=uv.getY(i);
      const a=(u-.5)*(1.8+k*.61),r=.50+k*.035;
      const edge=(t<.01||t>.99)?.025*Math.sin(92*u+k):0;
      pos.setXYZ(i,1.2*Math.sin(a)*r,.18*k+r*(1-Math.cos(a))+.11*Math.sin(3*u+t),(.42+.08*k)*(t-.5)+edge);
    }
    geo.computeVertexNormals();const shaving=add(wood,geo,woodMat);shaving.rotation.set(.18,.55*k-.7,.12*k);
  }
  const specimens=[pepper,iris,wood];specimens.forEach(group=>scene.add(group));
  function update(progress) {
    let presence=0;
    specimens.forEach((group,k)=>{
      const delta=progress-(k+1);
      const amount=1-T.MathUtils.smoothstep(Math.abs(delta),.13,.64);
      group.visible=amount>.002;
      if(!group.visible)return;
      presence=Math.max(presence,amount);
      group.scale.setScalar(amount*(k===1?.95:1.10));
      group.position.set(-.66+.45*delta,.69+.19*delta,1.12);
      group.rotation.set(.16+.07*delta,-.32+delta*.86,-.13+.19*delta);
    });
    return presence;
  }
  return {update};
}
