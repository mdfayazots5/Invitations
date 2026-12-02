import * as T from 'three';
import {batchMeshes, texture} from './materials';
import {leafGeometry, plantBatch, type Plant} from './flowers';
import {greens, panel, put, tube, type Kit, V} from './places/kit';

export function createHorizon(scene:T.Scene) {
  const layer=new T.Group();
  scene.add(layer);
  const hills=new T.MeshBasicMaterial({color:0x8e9a8f, fog:false});
  const grove=new T.MeshBasicMaterial({color:0x8e9a8f, fog:false});
  for(let i=0;i<14;i++){
    const hill=new T.SphereGeometry(1,12,7);
    hill.scale(12,2.8+3.9*Math.sin(i*1.47)**2,5.1);
    put(layer,hill,hills,(i-6.5)*14,-.32,-83-(i%4)*4.8);
  }
  for(let i=0;i<24;i++){
    const x=(i-12)*4.85, z=-61-(i%4)*3, h=4.8+(i%5)*.83;
    put(layer,new T.CylinderGeometry(.07,.16,h,5),grove,x,h*.5,z);
    for(let j=0;j<5;j++){
      const leaf=new T.SphereGeometry(1,6,4);
      leaf.scale(.17,.22,1.3);
      leaf.rotateY(j*Math.PI*.4);
      put(layer,leaf,grove,x+.56*Math.sin(j*Math.PI*.4),h-.21,z+.56*Math.cos(j*Math.PI*.4));
    }
  }
  for(let i=0;i<5;i++) put(layer,panel(4.2-i*.56,.59,3-i*.39),grove,-10,.9+i*.58,-73);
  batchMeshes(layer);
  const beacon=new T.Group();
  beacon.position.set(.09,.40,-54);
  layer.add(beacon);
  const copper=new T.MeshBasicMaterial({color:0xf0b069,fog:false,transparent:true,opacity:.09,depthWrite:false});
  for(const x of [-.56,.56]) put(beacon,panel(.084,.67,.08),copper,x,.48,0);
  put(beacon,new T.ConeGeometry(.74,.33,4).rotateY(Math.PI/4),copper,0,.95,0);
  const glowMap=texture(64,64,(ctx)=>{
    const g=ctx.createRadialGradient(32,32,1,32,32,31);
    g.addColorStop(0,'#ffd79fdd');g.addColorStop(.34,'#f5b66a57');g.addColorStop(1,'#e5a66000');
    ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  });
  const glow=new T.MeshBasicMaterial({map:glowMap,transparent:true,depthWrite:false,fog:false,opacity:.35});
  put(beacon,new T.PlaneGeometry(4.5,3.4),glow,0,.57,.04);
  const horizonTint=new T.Color(0x697775), canopyTint=new T.Color(0x657369);
  return (eye:T.Vector3,horizon:T.Color,progress:number)=>{
    layer.position.set(eye.x*.45,0,eye.z);
    hills.color.copy(horizon).lerp(horizonTint,.24);
    grove.color.copy(horizon).lerp(canopyTint,.34);
    const reveal=T.MathUtils.smoothstep(progress,.36,.93)*(1-T.MathUtils.smoothstep(progress,1.16,1.66));
    beacon.visible=reveal>.005;
    copper.opacity=reveal*.42;
    glow.opacity=reveal*.88;
  };
}

export function createLane(scene:T.Scene) {
  const group=new T.Group();
  scene.add(group);
  const earthMap=texture(160,160,(ctx)=>{
    ctx.fillStyle='#ad9774';ctx.fillRect(0,0,160,160);
    for(let i=0;i<4300;i++){
      ctx.fillStyle=i%5?'#55412c21':'#e7d1a654';
      ctx.fillRect((i*17.63)%160,(i*i*3.17)%160,1+i%3,1);
    }
  });
  earthMap.wrapS=earthMap.wrapT=T.RepeatWrapping;
  earthMap.repeat.set(10,27);
  const earth=new T.MeshStandardMaterial({color:0xa4a17d,roughness:.96,map:earthMap,bumpMap:earthMap,bumpScale:.076});
  put(group,new T.PlaneGeometry(240,330).rotateX(-Math.PI/2),earth,0,-.115,-125);
  const stoneMap=texture(160,160,(ctx)=>{
    ctx.fillStyle='#c5a686';ctx.fillRect(0,0,160,160);
    for(let i=0;i<1120;i++){
      ctx.fillStyle=i%4?'#76533929':'#f0dcbe65';
      ctx.fillRect((i*81.27)%160,(i*i*11.45)%160,1+i%6,1);
    }
    for(let i=0;i<10;i++){
      ctx.beginPath();
      const y=i*17+4*Math.sin(i);
      ctx.moveTo(0,y);ctx.lineTo(60,y-1.8);ctx.lineTo(124,y+3);ctx.lineTo(160,y+5.2);
      ctx.strokeStyle=i%3?'#7d64494c':'#665d3970';ctx.lineWidth=1.3;ctx.stroke();
    }
  });
  stoneMap.wrapS=stoneMap.wrapT=T.RepeatWrapping;
  stoneMap.repeat.set(2,14);
  const slate=new T.MeshStandardMaterial({map:stoneMap,bumpMap:stoneMap,bumpScale:.087,roughness:.92});
  put(group,new T.PlaneGeometry(5.3,240).rotateX(-Math.PI/2),slate,0,-.048,-101);
  const border=new T.MeshStandardMaterial({color:0x76664b,roughness:.96});
  for(const side of [-1,1]) put(group,new T.PlaneGeometry(.31,240).rotateX(-Math.PI/2),border,side*2.66,-.061,-101);
}

/** Batches sit between landmarks. The near planting moves from sightline to foreground during a glide. */
export function createVerge(scene:T.Scene, kit:Kit) {
  const stretches = [-20,-72,-126,-190].map((center,index)=>{
    const group = new T.Group();
    const leaves:Plant[] = [];
    scene.add(group);
    for(const side of [-1,1]) for(let i=0;i<7;i++){
      const z=center+(i-3)*4.9+side*.96;
      const x=side*(3.12+(i%3)*.54);
      const tall=(i+index+(side>0?1:0))%3===1;
      const height=tall?3.55+(i%3)*.43:.55+(i%4)*.24;
      const tip=V(x-side*.29,height,z-.38);
      if(tall) tube(group,[V(x,0,z),V(x+side*.075,height*.58,z+.14),tip],.077,kit.bark,9);
      for(let j=0;j<(tall?8:9);j++){
        const angle=j*2.399+i*.19;
        leaves.push({position:tip.clone().add(V(Math.cos(angle)*(tall?.13:.25),-.12+j%3*.067,Math.sin(angle)*.27)),
          size:(tall?1.56:.52)+(j%4)*.17,color:greens[(i+j)%4],rotation:new T.Euler(-.66-(j%3)*.18,angle,.20*Math.sin(angle))});
      }
      for(let tuft=0;tuft<7;tuft++) leaves.push({position:V(side*(2.79+(tuft%3)*.09),.014,z+(tuft-3)*.21),
        size:.22+(tuft%3)*.086,color:greens[(tuft+i)%4],rotation:new T.Euler(-.30,tuft*1.67,side*(tuft-3)*.14)});
    }
    group.add(plantBatch(leafGeometry(.51,1.08,.30),kit.leaf,leaves));
    batchMeshes(group);
    return {center,group};
  });
  return (cameraZ:number)=>{
    for(const {center,group} of stretches) group.visible=center<cameraZ+17 && center>cameraZ-76;
  };
}
