import * as T from 'three';
import {batchMeshes} from '../materials';
import {blossomGeometry, leafGeometry, plantBatch, type Plant} from '../flowers';
import {type Kit, V, greens, lathe, paint, panel, put, tube} from './kit';

export function createBanyan(root:T.Group, kit:Kit) {
  const trunk=V(-2.63,0,-9.72);
  const leafBatches:Plant[]=[];
  for(let i=0;i<5;i++){
    const a=i*1.2566;
    const start=trunk.clone().add(V(Math.cos(a)*.48,.04,Math.sin(a)*.45));
    tube(root,[start,trunk.clone().add(V(.18*Math.cos(a+2),1.32,.27*Math.sin(a))),trunk.clone().add(V(.39*Math.cos(a),3.39,.24*Math.sin(a)))],.27-i*.022,kit.bark,15,true);
  }
  for(let i=0;i<8;i++){
    const a=i*2.4;
    const tip=trunk.clone().add(V(Math.cos(a)*3.8+1.8,4.10+i%3*.44,Math.sin(a)*2.67));
    const base=trunk.clone().add(V(.17,2.72+(i%2)*.36,.03));
    tube(root,[base,base.clone().lerp(tip,.55).add(V(0,.47,.12)),tip],.135-i*.007,kit.bark,14,true);
    for(let j=0;j<38;j++){
      const u=j*.618, r=.38+(j%9)*.12;
      const position=tip.clone().add(V(Math.cos(u)*r,(j%5)*.13,Math.sin(u)*r*.72));
      leafBatches.push({position,size:.61+(j%4)*.11,color:greens[(i+j)%4],rotation:new T.Euler(-.44-j%3*.26,u,u*.54)});
    }
    if(i%2===0) tube(root,[tip,tip.clone().add(V(.09,-1.53,.13)),tip.clone().add(V(.04,-3.84,-.02))],.026,kit.bark,11);
  }
  root.add(plantBatch(leafGeometry(.84,1.16,.14),kit.leaf,leafBatches));

  const dirt=paint(0x7f704f);
  const ring=paint(0xb08c60);
  put(root,new T.CylinderGeometry(2.22,2.55,.22,32),dirt,0,.12,-7.3,true);
  put(root,new T.CylinderGeometry(2.05,2.24,.05,32),ring,0,.239,-7.3);
  const waterTime={value:0};
  const water=new T.ShaderMaterial({
    uniforms:{time:waterTime},
    vertexShader:'varying vec2 uvNow; void main(){uvNow=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      varying vec2 uvNow; uniform float time;
      void main(){
        vec2 p=uvNow-.5;
        float wave=sin(p.y*98.+sin(p.x*16.+time)*1.7-time*.93);
        float glint=pow(max(0.,wave),9.)*(.57+.43*sin(p.x*67.+p.y*15.));
        vec3 color=mix(vec3(.052,.12,.20),vec3(.25,.155,.22),smoothstep(-.39,.44,p.y));
        color+=vec3(.31,.24,.21)*glint*.24;
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }
    `
  });
  const pond=new T.CircleGeometry(1,48).scale(17,10,1).rotateX(-Math.PI/2);
  put(root,pond,water,6,.009,-22);
  const lily:Plant[]=[], lotus:Plant[]=[], lamps:T.Vector3[]=[];
  for(let i=0;i<23;i++){
    const x=-4.3+(i*3.712)%15.8, z=-16-(i*1.943)%12.7;
    const position=V(x,.048,z);
    lily.push({position,size:.26+i%4*.082,color:new T.Color(i%2?0x6f8656:0x546e46),rotation:new T.Euler(-Math.PI/2,0,i)});
    if(i%3===0) lotus.push({position:position.clone().add(V(.09,.136,.04)),size:.27+i%4*.039,color:new T.Color(i%2?0xe98d9e:0xfcc2a9),rotation:new T.Euler(-Math.PI*.41,0,i)});
    if(i%4===0) lamps.push(position.clone().add(V(-.28,0,.21)));
  }
  root.add(plantBatch(leafGeometry(1.4,.8,.045),kit.leaf,lily),plantBatch(blossomGeometry(10),kit.flower,lotus));
  kit.diya(root,lamps,.54);
  const flames=kit.diya(root,[V(-2.4,.05,-6.8),V(2.3,.05,-7.19),V(-1.6,.02,-5.2),V(1.6,.03,-5.43)],.84);
  const shrine=new T.MeshStandardMaterial({color:0xc7abaa,map:kit.grit,roughness:.92});
  const shrineRoof=paint(0x8d5570);
  put(root,panel(3.35,.29,1.86),shrine,3.6,.21,-31.2);
  put(root,panel(2.42,1.45,1.41),shrine,3.6,1.02,-31.47);
  for(let i=0;i<4;i++) put(root,panel(2.65-i*.47,.23,1.88-i*.31),shrineRoof,3.6,1.79+i*.22,-31.43);
  put(root,panel(.69,1.1,.05),paint(0x47364b),3.6,.92,-30.70);

  const lanterns:T.Vector3[]=[];
  for(const side of [-1,1]) {
    tube(root,[V(side*4.6,4.57,-9),V(side*2.30,3.5,-10.9),V(0,3.99,-12.3)],.016,kit.bark,18);
    for(let j=0;j<6;j++){
      const t=(j+.5)/6, y=4.57-(.64*Math.sin(t*Math.PI)+.61*t);
      lanterns.push(V(side*4.6*(1-t),y-.31,-9-3.3*t));
    }
  }
  const saffron=new T.MeshStandardMaterial({color:0xeab371,emissive:0xc9602b,emissiveIntensity:1.16,roughness:.79});
  const paper=lathe([[0,0],[.13,0],[.19,.085],[.18,.385],[.12,.432],[0,.432]],9);
  const lanternBatch=plantBatch(paper,saffron,lanterns.map((position)=>({position,size:.9,color:new T.Color(0xffffff),rotation:new T.Euler()})));
  const haze=new T.MeshBasicMaterial({map:kit.glimmer,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.61,toneMapped:false});
  root.add(lanternBatch,plantBatch(new T.PlaneGeometry(1.06,1.06),haze,lanterns.map((position)=>({position:position.clone().add(V(0,.17,.09)),size:.86,color:new T.Color(0xffffff),rotation:new T.Euler()}))));
  const skyLights=new T.Group();
  root.add(skyLights);
  const drifting=[-1,1].map((side)=>put(skyLights,paper,saffron,side*3.3,2.08,-21.3-side*2.1));
  batchMeshes(root);
  return (time:number,motion:boolean,arrival:number)=>{
    waterTime.value=motion?time:0;
    haze.opacity=motion?.57+Math.sin(time*1.9)*.10:.58;
    flames.opacity=motion?.62+Math.sin(time*9.3)*.11:.62;
    saffron.emissiveIntensity=motion?1.16+Math.sin(time*2.75)*.18:1.16;
    drifting.forEach((lantern,i)=>{ lantern.position.y=1.4+arrival*.8+i*.56+(motion?Math.sin(time*.42+i)*.48:0); });
  };
}
