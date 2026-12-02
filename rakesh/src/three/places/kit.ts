import * as T from 'three';
import {bevelledPanel, texture} from '../materials';
import {blossomGeometry, leafGeometry, leafMaterial, plantBatch, type Plant} from '../flowers';

export const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
export const paint = (color: number, roughness = .88) => new T.MeshStandardMaterial({color, roughness});
export const panel = (w: number, h: number, d: number) => bevelledPanel(w, h, d, Math.min(.055, h * .16));
export const lathe = (profile: number[][], segments = 16) => new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), segments);
export function put<G extends T.BufferGeometry, M extends T.Material>(root: T.Group, geometry: G, material: M, x: number, y: number, z: number, shadow = false) {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  root.add(mesh);
  return mesh;
}
export function tube(root: T.Group, points: T.Vector3[], radius: number, material: T.Material, segments = 13, shadow = false) {
  return put(root, new T.TubeGeometry(new T.CatmullRomCurve3(points), segments, radius, 7, false), material, 0, 0, 0, shadow);
}
export const greens = [0x79a068, 0x8bad64, 0x668d56, 0xb7bc71].map((c) => new T.Color(c));
const marigolds = [0xffaf44, 0xf28836, 0xf8cf68, 0xffefd1].map((c) => new T.Color(c));

export function makeKit() {
  const grit = texture(128, 128, (ctx) => {
    ctx.fillStyle = '#c9b498'; ctx.fillRect(0,0,128,128);
    for (let i=0;i<2500;i++) {
      ctx.fillStyle = i%3 ? '#5d503519' : '#fff8e343';
      ctx.fillRect((i*15.73)%128,(i*i*11.51)%128,1+i%3,1);
    }
  });
  grit.wrapS = grit.wrapT = T.RepeatWrapping;
  const leaf = leafMaterial();
  const flower = new T.MeshStandardMaterial({roughness:.79,side:T.DoubleSide,emissive:0x81704c, emissiveIntensity:.19});
  const bark = new T.MeshStandardMaterial({color:0x745641,map:grit,roughness:.98});
  const limestone = new T.MeshStandardMaterial({color:0xe6c8a4,map:grit,roughnessMap:grit,roughness:.98});
  const bronze = new T.MeshStandardMaterial({color:0xa66e35,metalness:.45,roughness:.46});
  const glimmer = texture(48,48,(ctx)=>{
    const g=ctx.createRadialGradient(24,24,0,24,24,23);
    g.addColorStop(0,'#ffe9bcdf'); g.addColorStop(.36,'#ffb44465');g.addColorStop(1,'#d7722200');
    ctx.fillStyle=g;ctx.fillRect(0,0,48,48);
  });
  const kolam = texture(192,192,(ctx)=>{
    ctx.translate(96,96);ctx.strokeStyle='#f7edcfbf';ctx.lineWidth=1.7;
    for(const radius of [25,54,75]){
      ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.stroke();
    }
    for(let i=0;i<8;i++){
      ctx.rotate(Math.PI/4);
      ctx.beginPath();ctx.moveTo(0,13);ctx.bezierCurveTo(30,47,23,67,0,83);
      ctx.bezierCurveTo(-23,67,-30,47,0,13);ctx.stroke();
      ctx.beginPath();ctx.arc(0,87,2.4,0,Math.PI*2);ctx.stroke();
    }
  });

  function rangoli(root:T.Group,x:number,z:number,size:number) {
    put(root,new T.PlaneGeometry(size,size).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:kolam,transparent:true,depthWrite:false,opacity:.79}),x,.076,z);
  }
  function garland(root:T.Group, width:number, y:number, z:number, sag=.28) {
    const path = new T.CatmullRomCurve3([V(-width/2,y,z),V(-width*.24,y-sag*.78,z),V(0,y-sag,z),V(width*.24,y-sag*.78,z),V(width/2,y,z)]);
    put(root,new T.TubeGeometry(path,20,.017,5,false),bark,0,0,0);
    const leaves:Plant[]=[], flowers:Plant[]=[];
    for(let i=0;i<30;i++){
      const p=path.getPoint(i/29);
      if(i%2===0) leaves.push({position:p.clone(),size:.28+(i%3)*.06,color:greens[i%4],rotation:new T.Euler(.19,.26*Math.sin(i),Math.PI+.34*Math.cos(i))});
      flowers.push({position:p.add(V(0,.012,.052)),size:.16+.047*Math.cos(i*1.7),color:marigolds[i%4]});
    }
    root.add(plantBatch(leafGeometry(.48,1,.145),leaf,leaves),plantBatch(blossomGeometry(9),flower,flowers));
  }
  function diya(root:T.Group, positions:T.Vector3[], size=.85) {
    const entries=positions.map((position)=>({position,size,color:new T.Color(0xffffff),rotation:new T.Euler()}));
    const stand=lathe([[0,0],[.19,0],[.19,.028],[.064,.082],[.049,.20],[.064,.23],[.171,.256],[.190,.299],[.158,.325],[.118,.293],[0,.29]],13);
    const flame=lathe([[0,0],[.022,.009],[.030,.04],[.021,.067],[0,.112]],7);
    const lit=positions.map((position)=>({position:position.clone().add(V(0,.305*size,0)),size,color:new T.Color(0xffffff),rotation:new T.Euler()}));
    const haloMaterial=new T.MeshBasicMaterial({map:glimmer,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.64, toneMapped:false});
    root.add(plantBatch(stand,bronze,entries),plantBatch(flame,new T.MeshBasicMaterial({color:0xffd690,toneMapped:false}),lit),plantBatch(new T.PlaneGeometry(.55,.55),haloMaterial,lit));
    return haloMaterial;
  }
  return {bark, bronze, limestone, grit, leaf, flower, glimmer, rangoli, garland, diya};
}
export type Kit = ReturnType<typeof makeKit>;
