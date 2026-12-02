import * as T from 'three';
import {batchMeshes, woodMaterial} from '../materials';
import {blossomGeometry, leafGeometry, plantBatch, type Plant} from '../flowers';
import {type Kit, V, greens, lathe, paint, panel, put, tube} from './kit';

export function createCourtyard(root:T.Group, kit:Kit) {
  const plaster=new T.MeshStandardMaterial({color:0xffeed9,bumpMap:kit.grit,bumpScale:.014,roughness:.98});
  const tile=paint(0x9a4e40);
  const teak=woodMaterial();
  const dark=paint(0x39261d);
  const inset=paint(0x694637);
  const trim=paint(0xd7ae7f);
  const terracotta=paint(0x9b5345);
  const house=new T.Group();
  house.position.set(-2.9,0,-11.5);
  house.rotation.y=.40;
  root.add(house);

  // A solid house wall and shaded front door sit behind the open verandah.
  put(house,panel(6.6,3.6,.45),plaster,0,1.94,-1.05,true);
  put(house,panel(6.65,.45,.16),terracotta,0,.45,-.78);
  put(house,panel(6.65,.08,.19),trim,0,.70,-.76);
  put(house,panel(.26,3.45,2.32),plaster,-3.18,1.88,-2.03,true);
  put(house,panel(6.78,.24,2.72),kit.limestone,0,.18,.05,true);
  put(house,panel(3.33,.11,.69),kit.limestone,.04,.082,1.49);
  put(house,panel(2.60,.11,.35),trim,.04,.18,1.28);

  put(house,panel(1.88,2.66,.16),trim,0,1.69,-.72);
  put(house,panel(1.62,2.51,.08),teak,0,1.61,-.61);
  for(const side of [-1,1]){
    for(const [y,height] of [[.85,.66],[1.99,1.10]]){
      put(house,panel(.61,height,.04),dark,side*.386,y,-.551);
      put(house,panel(.48,height-.13,.045),inset,side*.386,y,-.519);
    }
    put(house,new T.TorusGeometry(.061,.012,5,12),kit.bronze,side*.13,1.46,-.47);
    const windowX=side*2.17;
    put(house,panel(1.17,1.36,.14),trim,windowX,1.83,-.72);
    put(house,panel(.98,1.15,.07),dark,windowX,1.84,-.59);
    put(house,panel(1.30,.11,.28),teak,windowX,1.16,-.60);
    for(let i=0;i<5;i++) put(house,panel(.052,1.16,.08),teak,windowX-.36+i*.18,1.84,-.525);
    put(house,panel(1.03,.071,.09),teak,windowX,1.85,-.512);
  }

  const column=lathe([[0,0],[.19,0],[.22,.1],[.135,.31],[.146,.42],[.102,.55],[.088,2.61],[.15,2.72],[.16,2.86],[0,2.86]]);
  for(const x of [-3.02,-1.37,1.37,3.02]){
    put(house,panel(.42,.15,.49),kit.limestone,x,.33,1.17,true);
    put(house,column,teak,x,.40,1.17,true);
    put(house,panel(.45,.22,.41),teak,x,3.29,1.17,true);
  }
  put(house,panel(6.9,.29,.37),teak,0,3.48,1.26,true);
  put(house,panel(6.93,.055,.38),trim,0,3.38,1.28);
  const roof=new T.Group();
  house.add(roof);
  roof.position.set(0,4.09,-.67);
  roof.rotation.x=.37;
  put(roof,panel(7.12,.14,4.32),tile,0,0,0,true);
  const roofTile=new T.CylinderGeometry(.089,.114,1.49,8,1).rotateX(Math.PI/2);
  for(let i=0;i<29;i++){
    const x=-3.45+i*.246;
    for(const z of [-1.42,0,1.42]) put(roof,roofTile,i%5===0?terracotta:tile,x,.097,z);
  }
  batchMeshes(roof);

  const planterX=-3.22, planterZ=-7.55;
  for(const [width,height,y] of [[.98,.14,.10],[.86,.12,.22],[.60,.43,.48],[.81,.11,.75]]){
    put(root,panel(width,height,width),height>.4?terracotta:kit.limestone,planterX,y,planterZ,true);
  }
  put(root,new T.CircleGeometry(.32,18).rotateX(-Math.PI/2),dark,planterX,.806,planterZ);
  const tulsi:Plant[]=[];
  for(let i=0;i<18;i++){
    const a=i*2.4;
    const base=V(planterX,.80,planterZ);
    const tip=V(planterX+.27*Math.cos(a),1.01+(i%5)*.072,planterZ+.20*Math.sin(a));
    tube(root,[base,tip.clone().lerp(base,.44),tip],.008,kit.bark,5);
    for(const side of [-1,1]) tulsi.push({position:tip.clone(),size:.14+(i%4)*.026,color:greens[i%4],rotation:new T.Euler(-.74,a,side*.81)});
  }
  root.add(plantBatch(leafGeometry(.78,1,.105),kit.leaf,tulsi));
  kit.rangoli(root,-1.77,-7.09,1.87);

  const matMap=makeMat();
  put(house,new T.PlaneGeometry(1.31,.68).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map:matMap,roughness:.97,side:T.DoubleSide}),0,.309,.39);
  const pot=lathe([[0,0],[.14,0],[.17,.07],[.33,.19],[.35,.31],[.28,.52],[.15,.62],[.16,.69],[.12,.69],[.11,.64]],16);
  put(house,pot,terracotta,2.52,.29,.91,true);
  const kalash=put(house,pot,kit.bronze,-1.12,.29,.08,true);
  kalash.scale.setScalar(.67);
  const vine:Plant[]=[];
  for(let i=0;i<44;i++) vine.push({
    position:V(2.97+.24*Math.sin(i*.49),.52+i*.061,1.23+.23*Math.cos(i*.56)),
    size:.18+i%3*.036,color:greens[i%4],rotation:new T.Euler(.32,Math.sin(i),i*.76),
  });
  house.add(plantBatch(leafGeometry(.71,1,.115),kit.leaf,vine),plantBatch(blossomGeometry(7),kit.flower,vine.filter((_,i)=>i%4===0).map(({position,size})=>({position,size:size*.69,color:new T.Color(0xffe5b7)}))));
  const lamp=new T.Group();
  lamp.position.set(.97,3.42,1.09);
  house.add(lamp);
  tube(lamp,[V(0,0,0),V(0,-.64,0),V(0,-1.02,0)],.016,kit.bronze,8);
  kit.diya(lamp,[V(0,-1.26,0)],.75);
  const flame=kit.diya(house,[V(-1.04,.31,.65),V(1.04,.31,.65)],.69);
  batchMeshes(house);
  batchMeshes(root);
  return (time:number,motion:boolean,arrival:number)=>{
    lamp.rotation.z=motion?Math.sin(time*.86)*.04:0;
    flame.opacity=(motion?.61+Math.sin(time*7.6)*.09:.61)*(.46+.54*arrival);
  };
}

function makeMat() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=96;
  const ctx=canvas.getContext('2d')!;
  ctx.fillStyle='#b98e59';ctx.fillRect(0,0,96,96);
  for(let i=0;i<96;i+=3){
    ctx.fillStyle=i%2?'#825b3e74':'#e9c68e98';
    ctx.fillRect(0,i,96,1);ctx.fillRect(i,0,1,96);
  }
  for(const x of [5,9,86,90]){
    ctx.fillStyle='#693f2b';ctx.fillRect(x,0,2,96);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
