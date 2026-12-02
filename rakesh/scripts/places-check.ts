import assert from 'node:assert/strict';
import {copyFile, mkdir, writeFile} from 'node:fs/promises';
import type {Browser, Page} from 'playwright';
import type {GardenWorld} from '../src/three/world.ts';
import {renderedPixels} from './pixels.ts';

const labels = ['cover', 'welcome', 'family', 'event', 'closing'];
const folder = 'qa/places';
const viewport = {width:390,height:844};
const crop = Array.from({length:54}, (_,i) => ({x:28+i%6*65,y:392+Math.floor(i/6)*51}));

async function paint(page: Page) {
  await page.locator('.scene-still').waitFor({state:'detached'});
  await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
}

export async function checkPlaces(browser: Browser, url: string) {
  await mkdir(folder,{recursive:true});
  for (const name of labels) {
    const filename=name==='welcome'?'390-3d.png':`390-${name}-3d.png`;
    await copyFile(`qa/${filename}`,`${folder}/390-${name}.png`);
  }
  const scene=await browser.newPage({viewport,hasTouch:true,isMobile:true});
  const errors:string[]=[];
  scene.on('pageerror',(error)=>errors.push(error.message));
  try {
    await scene.goto(`${url}?q=mid&test#welcome`);
    await scene.waitForFunction(()=>'__world' in window && document.body.classList.contains('world-ready'));
    const controls=await scene.locator('.invite-nav a,.chapter-nav,.music:not([hidden])').evaluateAll((nodes)=>nodes.map((node)=>node.getBoundingClientRect().bottom));
    assert.ok(controls.every((bottom)=>bottom<viewport.height*.45),'Controls entered the scenery area');
    await scene.addStyleTag({content:'.chapters,.cover,.music,.invite-nav,.chapter-nav,#__autotest-btn,#app::before {visibility:hidden!important}'});
    await scene.evaluate(() => {
      const world=(window as unknown as {__world:GardenWorld}).__world;
      world.setClock(()=>17500,true);
    });

    const frame=async(progress:number,path?:string)=>{
      const metrics=await scene.evaluate((progress)=>{
        const world=(window as unknown as {__world:GardenWorld}).__world;
        if (progress === 0) world.close();
        else if (progress < 1) world.open(true,17500-645-progress*1130);
        else world.open(false);
        world.follow(progress,true,0);
        return world.info();
      },progress);
      assert.ok(metrics.calls<80 && metrics.triangles<150_000,JSON.stringify(metrics));
      await paint(scene);
      return {metrics,png:await scene.screenshot(path?{path}:undefined)};
    };
    const stations: (ReturnType<GardenWorld['info']> & {name:string; pixels:number[]})[]=[];
    for (let phase=0;phase<labels.length;phase++) {
      const {metrics,png}=await frame(phase,`${folder}/scene-${labels[phase]}.png`);
      assert.equal(metrics.place,labels[phase]);
      assert.equal(metrics.position,phase);
      stations.push({name:labels[phase],...metrics,pixels:(await renderedPixels(scene,png,crop)).flat()});
    }
    assert.ok(stations.slice(1).every((station,i)=>stations[i].eyeZ-station.eyeZ>40),'Stations must move forward along the route');
    const differences=[];
    for (let left=1;left<stations.length;left++) for (let right=left+1;right<stations.length;right++) {
      const a=stations[left], b=stations[right];
      const difference=a.pixels.reduce((sum,value,i)=>sum+Math.abs(value-b.pixels[i]),0)/a.pixels.length;
      differences.push({pair:`${a.name}-${b.name}`,difference:Number(difference.toFixed(2))});
      assert.ok(difference>=15,`${a.name} and ${b.name} look too similar (${difference.toFixed(2)})`);
    }
    const transitions=[];
    for (const [from,to] of [[0,1],[1,2],[2,3],[3,4],[4,3],[3,2],[2,1]]) {
      let previous=stations[from].eyeZ;
      for (const percent of [25,50,75]) {
        const file=`${labels[from]}-to-${labels[to]}-${percent}.png`;
        const {metrics}=await frame(from+(to-from)*percent/100,`${folder}/${file}`);
        assert.ok((previous-metrics.eyeZ)*Math.sign(to-from)>3,`No forward or reverse motion for ${file}`);
        previous=metrics.eyeZ;
        transitions.push({file,percent,...metrics});
      }
    }
    assert.deepEqual(errors,[]);
    await writeFile(`${folder}/journey-report.json`,JSON.stringify({stations:stations.map(({pixels,...metrics})=>({...metrics,samples:pixels.length})),differences,transitions},null,2));
    console.log('Passed four distinct places, control clearance, and forward/reverse camera frames under budget.');
  } finally {await scene.close();}

  for (const [width,height] of [[360,640],[430,932]]) {
    const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    try {
      for(const chapter of ['welcome','family','event']){
        await page.goto(`${url}?q=mid#${chapter}`);
        await page.locator(`body.world-ready #app[data-place=${chapter}]`).waitFor();
        await page.evaluate(()=>document.fonts.ready.then(()=>undefined));
        await paint(page);
        await page.screenshot({path:`${folder}/${width}-${chapter}.png`});
      }
    } finally {await page.close();}
  }
}
