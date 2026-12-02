import * as T from 'three';
import {batchMeshes} from '../materials';
import {plantBatch, leafGeometry, type Plant} from '../flowers';
import {type Kit, V, greens, paint, panel, put, tube} from './kit';

export function createGate(root:T.Group, kit:Kit) {
  const masonry=new T.MeshStandardMaterial({color:0xb69472,map:kit.grit,bumpMap:kit.grit,bumpScale:.07,roughness:.96});
  const bronze=paint(0x9e6c45);
  for(const side of [-1,1]){
    const x=side*2.18;
    put(root,panel(.46,2.65,.65),masonry,x,1.37,-8.6,true);
    for(const [s,y] of [[.78,.15],[.63,.43],[.71,2.64],[.82,2.82]]) put(root,panel(s,.19,.88),kit.limestone,x,y,-8.59,true);
    put(root,panel(2.35,1.02,.67),masonry,x+side*1.51,.48,-8.95,true);
    for(let i=0;i<3;i++) put(root,panel(.08,2.05,.068),bronze,x+(i-1)*.11,1.36,-8.238);
  }
  const shape=new T.Shape();
  shape.moveTo(-2.55,2.66);
  shape.bezierCurveTo(-2.49,3.42,-1.4,3.94,0,4.65);
  shape.bezierCurveTo(1.4,3.94,2.49,3.42,2.55,2.66);
  shape.lineTo(1.93,2.66);
  shape.bezierCurveTo(1.85,3.26,.93,3.63,0,4.09);
  shape.bezierCurveTo(-.93,3.63,-1.85,3.26,-1.93,2.66);
  shape.closePath();
  put(root,new T.ExtrudeGeometry(shape,{depth:.48,bevelSize:.067,bevelThickness:.05,curveSegments:10,bevelSegments:2}),masonry,0,0,-8.84,true);
  const ivy=new T.Group();
  root.add(ivy);
  kit.garland(ivy,4.15,2.85,-8.22,.29);
  kit.rangoli(root,0,-6.74,2.25);
  const foliage:Plant[]=[];
  for (const side of [-1,1]) {
    for (const z of [-3.8,-10.7,-16,-23,-30,-36]) {
      const x=side*(2.95+Math.sin(z)*.42);
      const tall=z===-16||z===-30;
      const h=tall?5.5:1.66;
      tube(root,[V(x,0,z),V(x+side*.23,h*.53,z+.35),V(x+side*.33,h,z)],tall?.124:.071,kit.bark,11,tall);
      for(let i=0;i<(tall?11:7);i++) foliage.push({
        position:V(x+side*.33,h-(i%3)*.20,z),size:(tall?1.8:1.12)+(i%4)*.20,color:greens[i%4],
        rotation:new T.Euler(-.81-(i%3)*.29,i*2.4,Math.sin(i)*.48)
      });
    }
  }
  root.add(plantBatch(leafGeometry(.62,1.24,.32),kit.leaf,foliage));
  batchMeshes(root);
  return (time:number,arrival:number)=>{ ivy.rotation.x=Math.sin(time*.87)*.016; ivy.position.y=(1-arrival)*.17; };
}
