import * as T from 'three';
import {batchMeshes} from '../materials';
import {plantBatch, leafGeometry, type Plant} from '../flowers';
import {type Kit, V, greens, paint, panel, put} from './kit';

export function createCurtain(root:T.Group, kit:Kit) {
  const edge=paint(0xa56747);
  for(const x of [-2.99,2.99]){
    put(root,panel(.65,4.18,.75),kit.limestone,x,2.04,-.2,true);
    put(root,panel(.81,.22,.88),edge,x,.14,-.15);
  }
  put(root,panel(6.48,.27,.47),edge,0,3.98,-.12,true);
  const cloth=new T.MeshPhysicalMaterial({color:0xb47751,sheen:.85,sheenColor:new T.Color(0xf1bc82),roughness:.77,bumpMap:kit.grit,bumpScale:.007,side:T.DoubleSide});
  const drapes = [-1,1].map((side)=>{
    const holder=new T.Group();
    root.add(holder);
    const geometry=new T.PlaneGeometry(2.96,3.86,40,13).translate(-side*1.48,1.97,0);
    const p=geometry.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i);
      const fold=.138*Math.sin(x*15.8+.21*Math.sin(y*2.1))+.046*Math.cos(x*30.2-y*.31);
      p.setZ(i,fold*(.55+.64*(1-y/3.9)));
      p.setY(i,y+.042*Math.cos(x*8)*(1-y/3.9)**3);
    }
    geometry.computeVertexNormals();
    put(holder,geometry,cloth,0,0,.02,true);
    return {holder,side};
  });
  kit.garland(root,5.99,3.89,.32,.21);
  const leaves:Plant[]=[-1,1].flatMap((side)=>Array.from({length:8},(_,i)=>({
    position:V(side*(3.28+i%2*.21),.2+i*.24,1.2-i*.18),size:.6+i%3*.26,
    color:greens[i%4],rotation:new T.Euler(-.32,side*.39,i*1.15),
  })));
  root.add(plantBatch(leafGeometry(.72,1,.22),kit.leaf,leaves));
  batchMeshes(root);
  return (opening:number)=>{
    for (const {holder,side} of drapes){
      holder.position.x=side*(2.94-opening*.12);
      holder.scale.x=1-opening*.75;
      holder.rotation.y=opening*side*.13;
    }
  };
}
