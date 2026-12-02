import * as T from 'three';
import {CRADLE_Z} from './cradle';
import {batchMeshes, bevelledPanel, brassMaterial, texture} from './materials';
import {blossomGeometry, leafGeometry, leafMaterial, plantBatch, type Plant} from './flowers';
import {createParticles} from './particles';

const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const color = (value: number) => new T.Color(value);
const rot = (x: number, y: number, z: number) => new T.Euler(x, y, z);
const marigold = [0xffa831, 0xe98537, 0xffcb5a, 0xffe3a5].map(color);
const gardenColors = [0x70924c, 0xa7af5c, 0x5b8149, 0xb2b875].map(color);

export function createGarden(scene: T.Scene) {
  const architecture = new T.Group();
  const vegetation = new T.Group();
  const objects = new T.Group();
  scene.add(architecture, vegetation, objects);
  const sandstone = new T.MeshStandardMaterial({color: 0xb57958, roughness: .86});
  const ochre = new T.MeshStandardMaterial({color: 0xba8f71, roughness: .92});
  const trim = new T.MeshStandardMaterial({color: 0xe6ba89, roughness: .77});
  const brass = brassMaterial();
  const bark = new T.MeshStandardMaterial({color: 0x726449, roughness: .94});
  const flowerMaterial = new T.MeshStandardMaterial({side: T.DoubleSide, roughness: .7, emissive: 0x776240, emissiveIntensity: .15});
  const leaves = leafMaterial();

  function mesh(parent: T.Object3D, geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number, cast = false) {
    const piece = new T.Mesh(geometry, material);
    piece.position.set(x, y, z);
    piece.castShadow = cast;
    piece.receiveShadow = parent === architecture || parent === objects;
    parent.add(piece);
    return piece;
  }
  const path = (points: T.Vector3[]) => new T.CatmullRomCurve3(points);
  const tube = (parent: T.Object3D, curve: T.Curve<T.Vector3>, material: T.Material, radius: number, segments = 12) =>
    mesh(parent, new T.TubeGeometry(curve, segments, radius, 5, false), material, 0, 0, 0);
  const profile = (outline: [number, number][], segments = 20) => new T.LatheGeometry(outline.map(([r, y]) => new T.Vector2(r, y)), segments);
  const panel = (w: number, h: number, d: number) => bevelledPanel(w, h, d, Math.min(.035, h * .16));
  const bloom = (position: T.Vector3, size: number, i: number): Plant => ({position, size, color: marigold[i % 4]});

  const floorMap = texture(160, 160, (ctx) => {
    ctx.fillStyle = '#c4a27d';
    ctx.fillRect(0, 0, 160, 160);
    for (let i = 0; i < 2800; i++) {
      ctx.fillStyle = i % 5 === 0 ? '#fff1cc59' : '#51403121';
      ctx.fillRect((i * 87.96) % 160, (i * i * 9.13) % 160, 1 + i % 4, 1);
    }
    ctx.strokeStyle = '#78543a59';
    ctx.strokeRect(1, 1, 158, 158);
  });
  const rough = texture(96, 96, (ctx) => {
    ctx.fillStyle = '#a3a3a3'; ctx.fillRect(0, 0, 96, 96);
    for (let k = 0; k < 870; k++) {
      ctx.fillStyle = k % 3 ? '#eeeeee40' : '#44444450';
      ctx.fillRect((k * 21.7) % 96, (k * k * 1.13) % 96, 1 + k % 4, 1);
    }
  });
  rough.colorSpace = T.NoColorSpace;
  floorMap.wrapS = floorMap.wrapT = rough.wrapS = rough.wrapT = T.RepeatWrapping;
  const stone = new T.MeshStandardMaterial({map: floorMap, roughnessMap: rough, roughness: .95});
  const ground = new T.MeshStandardMaterial({color: 0x697440, roughness: 1, map: floorMap});
  const earth = mesh(architecture, new T.PlaneGeometry(90, 100).rotateX(-Math.PI / 2), ground, 0, -.042, -24);
  earth.receiveShadow = true;
  mesh(architecture, new T.BoxGeometry(5.7, .058, 56), ochre, 0, -.019, -11);
  const slab = panel(1.02, 1.17, .045).rotateX(-Math.PI / 2);
  const slabs = new T.InstancedMesh(slab, stone, 5 * 35);
  const pose = new T.Object3D();
  for (let row = 0; row < 35; row++) for (let col = 0; col < 5; col++) {
    const i = row * 5 + col;
    pose.position.set((col - 2) * 1.06 + .015 * Math.sin(i * 7), .014 + .004 * Math.sin(i), 13 - row * 1.23);
    pose.rotation.y = .017 * Math.sin(i * 5.3);
    pose.scale.set(.94 + .035 * Math.sin(i * 2.71), 1, .99 + .013 * Math.cos(i));
    pose.updateMatrix();
    slabs.setMatrixAt(i, pose.matrix);
    slabs.setColorAt(i, color(0xdccbaf).lerp(color(0xaba083), (Math.sin(i * 8.1) + 1) * .35));
  }
  slabs.receiveShadow = true;
  architecture.add(slabs);

  const mandap = new T.Group();
  architecture.add(mandap);
  for (const [radius, height, y] of [[2.54,.10,.05],[2.42,.09,.143],[2.31,.18,.267]]) {
    mesh(mandap, new T.CylinderGeometry(radius, radius + .05, height, 44), y < .18 ? sandstone : trim, 0, y, CRADLE_Z, true);
  }

  const column = profile([[0,0],[.23,0],[.25,.10],[.17,.23],[.123,.52],[.105,2.73],[.17,2.85],[.24,2.96],[.22,3.07],[0,3.07]]);
  const channel = column.attributes.position;
  for (let i = 0; i < channel.count; i++) {
    const y = channel.getY(i);
    if (y < .4 || y > 2.8) continue;
    const x = channel.getX(i), z = channel.getZ(i);
    const flute = 1 - .095 * Math.cos(Math.atan2(z,x)*8);
    channel.setX(i,x*flute); channel.setZ(i,z*flute);
  }
  column.computeVertexNormals();
  for (const z of [-17.75, -22.45]) for (const x of [-2.33, 2.33]) {
    mesh(mandap, panel(.66,.21,.62), sandstone, x, .102, z, true);
    mesh(mandap, column, trim, x, .21, z, true);
    mesh(mandap, panel(.62,.19,.60), sandstone, x, 3.32, z, true);
    mesh(mandap, panel(.72,.09,.64), ochre, x, 3.464, z, true);
  }
  for (const z of [-17.75, -22.45]) {
    mesh(mandap, panel(5.05,.24,.49), sandstone, 0, 3.62, z, true);
    mesh(mandap, panel(5.24,.085,.58), trim, 0, 3.8, z, true);
  }
  for (const x of [-2.34,2.34]) {
    mesh(mandap, panel(5,.23,.43).rotateY(Math.PI/2), sandstone, x, 3.60, -20.10, true);
  }

  function arch(z: number, half: number, spring: number, crown: number) {
    const shape = new T.Shape();
    const edge = .24;
    shape.moveTo(-half-edge, 0);
    shape.lineTo(-half-edge, spring);
    shape.bezierCurveTo(-half-edge,spring+crown*.58,-half*.35,spring+crown*.72,0,spring+crown+edge);
    shape.bezierCurveTo(half*.35,spring+crown*.72,half+edge,spring+crown*.58,half+edge,spring);
    shape.lineTo(half+edge,0); shape.lineTo(half-edge,0); shape.lineTo(half-edge,spring);
    shape.bezierCurveTo(half-edge,spring+crown*.45,half*.25,spring+crown*.60,0,spring+crown-edge);
    shape.bezierCurveTo(-half*.25,spring+crown*.60,-half+edge,spring+crown*.45,-half+edge,spring);
    shape.lineTo(-half+edge,0); shape.closePath();
    mesh(architecture, new T.ExtrudeGeometry(shape,{depth:.25,bevelThickness:.05,bevelSize:.05,bevelSegments:2,curveSegments:12}), trim, 0,0,z, true);
    for (const x of [-half,half]) mesh(architecture,panel(.80,.23,.72),sandstone,x,.12,z+.13,true);
    const crest = path([V(-half,spring+.07,z+.33), V(-half*.70,spring+crown*.48,z+.34), V(0,spring+crown+.10,z+.34), V(half*.70,spring+crown*.48,z+.34), V(half,spring+.07,z+.33)]);
    tube(architecture, crest, sandstone, .026, 32);
    return crest;
  }
  const innerArch = arch(-22.81, 2.36, 2.38, 1.64);
  const entryArch = arch(1.05, 2.92, 2.78, 1.63);
  const archFlowers: Plant[] = [];
  const archLeaves: Plant[] = [];
  for (const crest of [entryArch, innerArch]) {
    for (let i=0; i<50; i++) {
      const p=crest.getPoint(i/49);
      p.y+=.04*Math.sin(i*2.6); p.z+=.09*Math.cos(i*3);
      archFlowers.push(bloom(p,.16+(i%5)*.028,i));
      if (i%2 === 0) archLeaves.push({position:p.clone().add(V(0,.02,-.075)),size:.25,color:gardenColors[i%4],rotation:rot(.31,.22,i*1.28)});
    }
  }
  vegetation.add(plantBatch(blossomGeometry(),flowerMaterial,archFlowers),plantBatch(leafGeometry(.52,1),leaves,archLeaves));

  const toran = new T.Group();
  toran.position.set(0,3.53,-17.43);
  const toranCurve = path([V(-2.55,0,0),V(-1.7,-.23,0),V(0,-.41,0),V(1.7,-.23,0),V(2.55,0,0)]);
  tube(toran,toranCurve,bark,.014,24);
  const toranLeaves: Plant[] = [], toranFlowers: Plant[]=[];
  for(let i=0;i<27;i++){
    const p=toranCurve.getPoint(i/26);
    toranLeaves.push({position:p,size:.43+(i%4)*.06,color:gardenColors[i%4],rotation:rot(.22*Math.cos(i),.15*Math.sin(i),Math.PI+(i%2 ? .28 : -.24))});
    if(i%3===0) toranFlowers.push(bloom(p.clone().add(V(0,.014,.075)),.175,i));
  }
  toran.add(plantBatch(leafGeometry(.40,1,.17),leaves,toranLeaves),plantBatch(blossomGeometry(10),flowerMaterial,toranFlowers));
  scene.add(toran);

  const strands = [-1,1].map((side) => {
    const strand = new T.Group();
    strand.position.set(side*2.09,3.59,-17.42);
    const blossoms = Array.from({length:9},(_,i)=>bloom(V(Math.sin(i)*.031,-i*.102,.045),.118+(i%2)*.04,i));
    strand.add(plantBatch(blossomGeometry(10),flowerMaterial,blossoms));
    tube(strand,path([V(0,0,0),V(0,-.49,0),V(.02,-.9,0)]),bark,.009);
    scene.add(strand);
    return strand;
  });

  const kolam = texture(256,256,(ctx)=>{
    ctx.translate(128,128);
    ctx.lineWidth=2.8; ctx.strokeStyle='#fff1cbde';
    for(const radius of [15,48,83,100]){
      ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.stroke();
    }
    for(let i=0;i<8;i++){
      ctx.save();ctx.rotate(i*Math.PI/4);
      ctx.beginPath();ctx.moveTo(0,15);ctx.bezierCurveTo(-35,48,-28,83,0,98);ctx.bezierCurveTo(23,80,39,50,0,15);ctx.stroke();
      ctx.beginPath();ctx.arc(0,110,3,0,Math.PI*2);ctx.stroke();
      ctx.restore();
    }
  });
  mesh(architecture,new T.PlaneGeometry(3.13,3.13).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:kolam,alphaTest:.2,depthWrite:false}),0,.049,-14.82);

  const wind={value:0};
  leaves.onBeforeCompile=(shader)=>{
    shader.uniforms.gardenWind=wind;
    shader.vertexShader='uniform float gardenWind;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n transformed.z += sin(gardenWind * 1.27 + instanceMatrix[3].z * .9 + instanceMatrix[3].x) * uv.y * uv.y * .065;\n#endif');
  };
  const smallLeaves: Plant[] = [], bananaLeaves: Plant[] = [], shrubBlooms: Plant[]=[];
  for (const side of [-1,1]) {
    for (const z of [3,-3,-8.5,-13.6,-18.4,-23.2,-28.4,-34]) {
      const x=side*(3.25+Math.sin(z)*.19);
      for(let i=0;i<31;i++){
        const a=i*2.39996;
        const p=V(x+.62*Math.cos(a),.04+(i%6)*.055,z+.85*Math.sin(a));
        smallLeaves.push({position:p,size:.27+(i%7)*.035,color:gardenColors[(i+2)%4],rotation:rot(-.85+(i%4)*.29,Math.sin(a),a)});
        if(i%4===0) shrubBlooms.push({position:p.clone().add(V(0,.21,.02)),size:.15+(i%5)*.014,color:color(i%3===0?0xe88673:0xffe1bc)});
      }
    }
    for (const z of [-16.96,-22.66]) {
      const x=side*3.05;
      tube(vegetation,path([V(x,0,z),V(x,.8,z+.05),V(x+side*.085,1.62,z)]),bark,.051);
      for(let i=0;i<8;i++) bananaLeaves.push({
        position:V(x,1.05+i*.095,z),size:1.12+(i%4)*.21,color:gardenColors[i%4],
        rotation:rot(-.6-(i%3)*.20,i*2.36,side*(i%3-1)*.37),
      });
    }
    for(const z of [3,-7,-26,-34,-42]){
      const x=side*(5.4+Math.sin(z)*.63);
      const height=3.28+Math.cos(z)*.52;
      tube(vegetation,path([V(x,0,z),V(x+.12,height*.55,z),V(x-.21,height,z+.12)]),bark,.084);
      for(let b=0;b<5;b++){
        const a=b*2.39+z,tip=V(x+Math.cos(a)*.84,height+Math.sin(a)*.41,z+Math.sin(a)*.83);
        tube(vegetation,path([V(x,height*.68,z),V(x,height*.83,z),tip]),bark,.026,6);
        for(let i=0;i<12;i++){
          const angle=i*2.39;
          smallLeaves.push({position:tip.clone().add(V(Math.cos(angle)*.31,Math.sin(angle)*.38,Math.sin(angle*3)*.26)),size:.56+(i%4)*.10,color:gardenColors[(i+b)%4],rotation:rot(-.61+i*.19,angle,angle)});
        }
      }
    }
  }
  vegetation.add(plantBatch(leafGeometry(.73,1,.18),leaves,smallLeaves),plantBatch(leafGeometry(.36,1.43,.29),leaves,bananaLeaves),plantBatch(blossomGeometry(10),flowerMaterial,shrubBlooms));

  const flamePoints: Plant[]=[];
  const diya=profile([[0,0],[.15,0],[.17,.034],[.071,.088],[.048,.26],[.066,.30],[.16,.33],[.19,.39],[.176,.411],[.141,.378],[0,.366]],16);
  for(const side of [-1,1]) for(const z of [-5.8,-8.8,-11.64,-14.12,-16,-20.85]){
    const x=side*(2.15+(z<-15?.18:0));
    mesh(objects,diya,brass,x,0,z,true);
    flamePoints.push({position:V(x+.033,.443,z+.039),size:1,color:color(0xffc15a),rotation:rot(0,0,0)});
  }
  const flameMaterial = new T.MeshBasicMaterial({color:0xffdc87,toneMapped:false});
  const flameGeometry=profile([[0,0],[.027,.015],[.030,.054],[.021,.089],[0,.123]],8);
  objects.add(plantBatch(flameGeometry,flameMaterial,flamePoints));
  const halo=texture(64,64,(ctx)=>{
    const gradient=ctx.createRadialGradient(32,32,1,32,32,31);
    gradient.addColorStop(0,'#ffd5a2a0'); gradient.addColorStop(.38,'#f6a25a48'); gradient.addColorStop(1,'#f6a25a00');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
  });
  const glow=new T.MeshBasicMaterial({map:halo,transparent:true,blending:T.AdditiveBlending,opacity:.67,depthWrite:false,toneMapped:false});
  objects.add(plantBatch(new T.PlaneGeometry(.49,.50),glow,flamePoints.map((point)=>({...point,position:point.position.clone().add(V(0,.042,.012)),color:color(0xffffff)}))));
  const urn=profile([[0,0],[.15,0],[.17,.04],[.13,.10],[.27,.22],[.29,.36],[.23,.48],[.13,.55],[.13,.61],[.16,.64],[0,.64]],21);
  mesh(objects,urn,brass,-1.62,.045,-16.93,true);
  const coconut=mesh(objects,profile([[0,0],[.09,.018],[.113,.085],[.09,.164],[.025,.225],[0,.234]],12),bark,-1.62,.68,-16.93);
  coconut.rotation.z=-.28;
  objects.add(plantBatch(leafGeometry(.56,1),leaves,Array.from({length:6},(_,i)=>({
    position:V(-1.62,.68,-16.93),size:.30,color:gardenColors[i%4],rotation:rot(-.87,i*Math.PI/3,i*.29),
  }))));

  const horizon=new T.Group();
  scene.add(horizon);
  const distant=new T.MeshStandardMaterial({color:0xa78972,roughness:1});
  const distantRoof=new T.MeshStandardMaterial({color:0x805f4a,roughness:1});
  for(const [x,z,scale] of [[-7,-40,1],[7,-38,.85],[-11,-46,1.18]]){
    mesh(horizon,panel(5.2*scale,1.83*scale,2.7*scale),distant,x,.9*scale,z);
    const ridge=new T.ConeGeometry(2.26*scale,1.11*scale,4,1).rotateY(Math.PI/4);
    ridge.scale(1.75,1,.95);
    mesh(horizon,ridge,distantRoof,x,2.17*scale,z);
  }
  for(let i=0;i<13;i++){
    const p=V(-20+i*3.3,-.31,-48-Math.sin(i)*5);
    const hill=new T.SphereGeometry(1,12,7);
    hill.scale(5.6,1.25+.75*Math.sin(i*5.18)**2,3.5);
    mesh(horizon,hill,ground,p.x,p.y,p.z);
  }

  const curtain=new T.Group();
  curtain.position.z=1.52;
  scene.add(curtain);
  const silk = new T.MeshPhysicalMaterial({color:0xf0c9a4,roughness:.56,sheen:.81,sheenColor:color(0xffe1b9),sheenRoughness:.78,side:T.DoubleSide});
  const rail=path([V(-3.17,3.78,0),V(0,3.78,0),V(3.17,3.78,0)]);
  tube(curtain,rail,brass,.044);
  const halves=[-1,1].map((side)=>{
    const holder=new T.Group();
    const fabric=new T.PlaneGeometry(3.05,3.73,28,12).translate(-side*1.525,1.895,0);
    const vertices=fabric.attributes.position;
    for(let i=0;i<vertices.count;i++){
      const x=vertices.getX(i), y=vertices.getY(i);
      vertices.setZ(i,Math.sin(x*15.3)*(.077+(3.8-y)*.029)+Math.sin(y*2+x*2.1)*.032);
      vertices.setY(i,y+Math.cos(x*6)*Math.pow(1-y/3.8,4)*.04);
    }
    fabric.computeVertexNormals();
    mesh(holder,fabric,silk,0,0,0,false);
    curtain.add(holder);
    return {side,holder};
  });

  for(const group of [architecture,mandap,vegetation,objects,horizon]) batchMeshes(group);
  const updateParticles=createParticles(scene);

  return {
    update(time:number,opening:number,cameraZ:number,motion:boolean,density=1) {
      for(const {side,holder} of halves){
        holder.position.x=side*(3.05-opening*.14);
        holder.scale.x=1-opening*.76;
        holder.rotation.y=side*opening*.13;
      }
      curtain.visible=cameraZ>1.1;
      wind.value=motion?time:0;
      toran.rotation.x=motion?Math.sin(time*.85)*.042:0;
      strands.forEach((strand,i)=>{strand.rotation.z=motion?Math.sin(time*1.14+i*1.38)*.038:0;});
      glow.opacity=motion?.57+Math.sin(time*8.5)*.09+Math.sin(time*12.6)*.04:.60;
      updateParticles(time,cameraZ,motion,density);
    },
  };
}
