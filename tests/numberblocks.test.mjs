import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import vm from 'node:vm';

const root=new URL('../',import.meta.url);
const gameSource=readFileSync(new URL('public/numberblocks/game.js',root),'utf8');
const additions=readFileSync(new URL('public/numberblocks/puppets-6-10.js',root),'utf8');

function fixture(width=1200,height=900,options={}){
  const noop=()=>{},nodes=new Map(),sources=[];
  function canvasContext(){
    let matrix=[1,0,0,1,0,0];const stack=[],draws=[];
    const context={draws,getImageData:()=>({data:new Uint8ClampedArray(4)}),
      save(){stack.push([...matrix])},restore(){matrix=stack.pop()||matrix},
      setTransform(...next){matrix=next},
      transform(a,b,c,d,e,f){
        const [aa,bb,cc,dd,ee,ff]=matrix;
        matrix=[aa*a+cc*b,bb*a+dd*b,aa*c+cc*d,bb*c+dd*d,aa*e+cc*f+ee,bb*e+dd*f+ff];
      },
      translate(x,y){this.transform(1,0,0,1,x,y)},
      scale(x,y){this.transform(x,0,0,y,0,0)},
      rotate(a){this.transform(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0)},
      drawImage(...args){draws.push({args,matrix:[...matrix],smoothing:this.imageSmoothingEnabled})}
    };
    return new Proxy(context,{get:(object,key)=>object[key]??(key.startsWith('create')?()=>({addColorStop:noop}):noop)});
  }
  class Element {
    constructor(tag='div',id=''){
      this.tagName=tag;this.id=id;this.children=[];this.dataset={};this.attrs={};this.listeners={};
      this.style={setProperty:noop};this.hidden=id==='records';this.disabled=false;
      const classes=new Set();this.classList={add:(x)=>classes.add(x),remove:x=>classes.delete(x),
        contains:x=>classes.has(x),toggle:(x,value)=>value?classes.add(x):classes.delete(x)};
    }
    set innerHTML(value){this.html=value;if(value.includes('actor-figure')){
      this.canvas=new Element('canvas');this.grab=new Element('span');this.figure=new Element('span');
    }}
    get clientWidth(){return width} get clientHeight(){return height}
    get firstElementChild(){return this.children[0]}
    getContext(){return this.context??=canvasContext()}
    setAttribute(k,v){this.attrs[k]=String(v)} getAttribute(k){return this.attrs[k]??null}
    hasAttribute(k){return k in this.attrs}
    append(...items){for(const item of items){item.remove();item.parent=this;this.children.push(item)}}
    prepend(item){item.remove();item.parent=this;this.children.unshift(item)}
    remove(){if(this.parent){this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null}}
    replaceChildren(...items){for(const child of [...this.children])child.remove();this.append(...items)}
    addEventListener(name,fn){this.listeners[name]=fn}
    setPointerCapture(){} hasPointerCapture(){return false} releasePointerCapture(){}
    querySelector(selector){
      if(selector==='canvas')return this.canvas;
      if(selector==='.grab-area')return this.grab;
      if(selector==='.actor-figure')return this.figure;
      if(!this[selector])this[selector]=new Element(selector);return this[selector];
    }
    querySelectorAll(selector){
      const selectors=selector.split(',').map(s=>s.trim().slice(1));
      const matches=node=>selectors.some(name=>(node.className||'').split(/\s+/).includes(name)||node.classList.contains(name));
      return this.children.flatMap(child=>[...(matches(child)?[child]:[]),...child.querySelectorAll(selector)]);
    }
    getBoundingClientRect(){
      const key=Math.max(44,width*.0732);
      if(this.id==='board')return {left:width*.0247,top:height*.0324,
        right:width*.0247+(this.classList.contains('is-open')?width*.5:key),
        bottom:height*.0324+(this.classList.contains('is-open')?height*.5:key)};
      if(this.id==='tools')return {left:width*.0247,top:height*.962-key,right:width*.0247+key*2+12,bottom:height*.962};
      if(this.id==='actions')return {left:width*.9722-key,top:height*.962-key*2-12,right:width*.9722,bottom:height*.962};
      return {left:0,top:0,right:width,bottom:height,width,height};
    }
  }
  function get(id){if(!nodes.has(id))nodes.set(id,new Element('div',id));return nodes.get(id)}
  class AudioContext {
    constructor(){this.currentTime=5;this.state='running';this.destination={}}
    async decodeAudioData(data){return {duration:1,url:data.url}}
    createGain(){return {gain:{setValueAtTime:noop,setTargetAtTime:noop,cancelScheduledValues:noop},connect:noop,disconnect:noop}}
    createBufferSource(){const source={connect:noop,disconnect:noop,
      start(...args){this.started=args},stop(){this.stopped=true}};sources.push(source);return source}
    resume(){return Promise.resolve()}
  }
  const doc={hidden:false,hasFocus:()=>true,addEventListener:noop,getElementById:get,
    querySelector:s=>s==='.actions'?get('actions'):get(s.slice(1)),
    createElement:t=>new Element(t),createElementNS:(_,t)=>new Element(t)};
  const sandbox={console,document:doc,performance:{now:()=>0},setTimeout:noop,clearTimeout:noop,
    requestAnimationFrame:()=>1,cancelAnimationFrame:noop,devicePixelRatio:1,
    ResizeObserver:class{observe(){}},matchMedia:()=>({matches:options.reduced??true,addEventListener:noop}),
    Image:class{constructor(){this.complete=true;this.naturalWidth=350;this.naturalHeight=980;this.decoding=''} getAttribute(){return this.src} decode(){return Promise.resolve()}},
    Path2D:class{moveTo(){} lineTo(){} closePath(){} rect(){} addPath(){}},
    AudioContext,OfflineAudioContext:AudioContext,addEventListener:noop,
    fetch:async url=>({ok:true,arrayBuffer:async()=>({url})})};
  sandbox.window=sandbox;vm.createContext(sandbox);
  vm.runInContext(additions,sandbox);
  // Instrument the private closure only in the test runtime. No debug API or
  // alternate game logic is shipped to the browser.
  const source=gameSource.replace('  retry.onclick = start;\n  start();',`  retry.onclick = start;
    globalThis.game={addOne,combine,separate,reset,record,setBoard,unit,body,bounds,groundLayout,cancelHold,
      get pieces(){return pieces},get total(){return total()},
      load(values){pieces=values.map(n=>create(n,.5,0));groundLayout();update()},
      audio:PlaygroundAudio,geometry:NumberPuppets.geometry,ready:start()};`);
  vm.runInContext(source,sandbox);
  return {game:sandbox.game,nodes,sources,sandbox};
}

function assertSharedGround(game){
  const feet=game.pieces.map(p=>game.bounds(p).t+game.geometry(p.n).foot*game.unit()/100);
  assert.ok(Math.max(...feet)-Math.min(...feet)<1e-6,'all character feet share one ground line');
}

test('add up to ten Ones; merging and recursively splitting conserve ten blocks',async()=>{
  const {game,nodes}=fixture();await game.ready;
  for(let i=0;i<20;i++)game.addOne();
  assert.equal(game.total,10);assert.equal(game.pieces.length,10);assert.equal(nodes.get('add').disabled,true);
  for(let n=2;n<=10;n++){
    const a=game.pieces.find(p=>p.n===n-1),b=game.pieces.find(p=>p!==a);
    game.combine(a,b);assert.equal(game.total,10);assert.ok(game.pieces.some(p=>p.n===n));
  }
  for(let i=0;i<9;i++){game.separate();assert.equal(game.total,10);assert.equal(nodes.get('add').disabled,true)}
  assert.equal(game.pieces.length,10);assert.ok(game.pieces.every(p=>p.n===1));
  assert.equal(nodes.get('split').disabled,true);
  game.reset();assert.equal(game.total,1);assert.equal(nodes.get('add').disabled,false);
});

test('all 25 unordered additions through ten split back into their operands',async()=>{
  const {game}=fixture();await game.ready;let cases=0;
  for(let a=1;a<10;a++)for(let b=a;a+b<=10;b++){
    game.load([a,b]);game.combine(...game.pieces);
    assert.deepEqual(Array.from(game.pieces,p=>p.n),[a+b]);
    game.separate();assert.deepEqual(Array.from(game.pieces,p=>p.n).sort((x,y)=>x-y),[a,b]);cases++;
  }
  assert.equal(cases,25);
});

test('self-merges, stale pieces and sums above ten cannot mutate the scene',async()=>{
  const {game}=fixture();await game.ready;
  game.load([5,5]);const [a,b]=game.pieces;
  game.combine(a,a);assert.equal(game.pieces.length,2);
  game.combine(a,b);game.combine(a,b);assert.equal(game.total,10);assert.equal(game.pieces.length,1);
  game.load([6,5]);game.combine(...game.pieces);assert.equal(game.pieces.length,2);
});

test('blackboard keeps every unique equation and shows the page containing each result',async()=>{
  const {game,nodes}=fixture();await game.ready;const records=nodes.get('records');
  for(let b=1;b<10;b++)game.record(1,b);
  assert.equal(records.children.length,4);
  assert.equal(nodes.get('record-page').textContent,'2 / 2');
  assert.equal(records.children.at(-1).attrs['aria-label'],'1加9等于10');
  const equation=records.children.at(-1);
  const hints=equation.children.filter(child=>child.tagName==='span');
  assert.deepEqual(hints.map(hint=>String(hint.textContent)),['1','9','10'],'upper labels contain numbers only');
  assert.ok(hints.every(hint=>hint.className==='chalk-number'&&String(hint.style.gridRow)==='1'));
  assert.deepEqual(hints.map(hint=>String(hint.style.gridColumn)),['1','3','5']);
  const diagrams=equation.children.filter(child=>child.tagName==='svg');
  assert.equal(diagrams.length,5);assert.ok(diagrams.every(svg=>String(svg.style.gridRow)==='2'));
  const operators=diagrams.filter(svg=>svg.getAttribute('class')==='chalk-operator');
  assert.equal(operators.length,2,'lower line keeps the illustrated plus and equals');
  assert.deepEqual(operators.map(svg=>String(svg.style.gridColumn)),['2','4']);
  assert.ok(operators.every(svg=>svg.children[0].children[0].getAttribute('href')==='#chalk-art'));
  const picture=equation.children.at(-1);
  assert.equal(picture.dataset.count,10);assert.equal(picture.children.length,10);
  game.record(9,1);assert.equal(records.children.length,4);
  game.record(1,1);assert.equal(records.children.length,5);assert.equal(records.children[0].dataset.sum,'1+1');
  assert.equal(nodes.get('record-page').textContent,'1 / 2');
  game.reset();assert.equal(records.children.length,0);
});

test('blackboard pages retain all 25 formulas, clamp navigation and reset cleanly',async()=>{
  const {game,nodes}=fixture();await game.ready;
  const records=nodes.get('records'),previous=nodes.get('record-previous'),next=nodes.get('record-next');
  const label=nodes.get('record-page'),pager=nodes.get('record-pager');
  game.setBoard(true);assert.equal(pager.hidden,false);
  const expected=[];
  for(let a=1;a<10;a++)for(let b=a;a+b<=10;b++){expected.push(a+'+'+b);game.record(a,b)}
  assert.equal(label.textContent,'5 / 5');assert.equal(records.children.length,5);
  assert.equal(next.disabled,true);next.listeners.click();assert.equal(label.textContent,'5 / 5');
  for(let i=0;i<6;i++)previous.listeners.click();
  assert.equal(label.textContent,'1 / 5');assert.equal(previous.disabled,true);
  const seen=[];
  for(let page=0;page<5;page++){
    seen.push(...records.children.map(row=>row.dataset.sum));
    for(const row of records.children)for(const svg of row.children.filter(child=>child.tagName==='svg'&&!child.getAttribute('class').includes('chalk-large'))){
      const crop=svg.children[0],box=svg.getAttribute('viewBox');
      assert.equal(crop.tagName,'svg');assert.equal(crop.getAttribute('viewBox'),box);
      assert.equal(['x','y','width','height'].map(key=>crop.getAttribute(key)).join(' '),box);
      assert.equal(crop.getAttribute('overflow'),'hidden','letterboxing must not reveal neighboring atlas marks');
      assert.equal(crop.children[0].getAttribute('href'),'#chalk-art');
    }
    assert.equal(records.children.length,5);next.listeners.click();
  }
  assert.deepEqual(seen,expected);
  game.record(9,1);assert.equal(label.textContent,'2 / 5');
  game.setBoard(false);assert.equal(pager.hidden,true);
  game.setBoard(true);assert.equal(label.textContent,'2 / 5');
  game.reset();assert.equal(label.textContent,'1 / 1');assert.equal(pager.hidden,true);
  assert.equal(previous.disabled,true);assert.equal(next.disabled,true);assert.equal(records.children.length,0);
  game.record(2,2);assert.equal(records.children.length,1);assert.equal(records.children[0].dataset.sum,'2+2');
  assert.equal(label.textContent,'1 / 1');
});

test('recorded speech supports six through ten and mute cancels scheduled audio',async()=>{
  const {game,sources}=fixture();await game.ready;
  for(let n=6;n<=10;n++){
    game.audio.pick(n);game.audio.plus();game.audio.merge(10-n||1,10);
    assert.ok(sources.at(-1).buffer.url.includes('voice-equals10-'));
    assert.ok(sources.at(-1).started[0]>=sources.at(-2).started[0]);
  }
  game.audio.setEnabled(false);const count=sources.length;
  assert.ok(sources.every(s=>s.stopped));
  game.audio.pick(8);assert.equal(sources.length,count);
});

test('all ten geometries and media exist; one row avoids overlap and controls',async()=>{
  for(const [w,h] of [[1200,900],[844,390],[390,844]]){
    const {game,nodes,sandbox}=fixture(w,h);await game.ready;
    if(h>w)vm.runInContext('groundLine=.70',sandbox);
    for(let n=1;n<=10;n++){
      const g=game.geometry(n);assert.ok(g.w>0&&g.h>0);
      assert.ok(existsSync(new URL('public'+g.sprite.src,root)),g.sprite.src);
    }
    game.load(Array(10).fill(1));
    const bodies=game.pieces.map(p=>game.body(p)).sort((a,b)=>a.l-b.l);
    assert.equal(bodies.length,10);assertSharedGround(game);
    for(let i=0;i<bodies.length;i++){
      assert.ok(bodies[i].l>=0&&bodies[i].r<=w);
      if(i)assert.ok(bodies[i].l>bodies[i-1].r,'all ten bodies must fit without overlap');
    }
    for(const values of [[10],[9,1],[8,2],[7,3],[6,4],[5,5],
      [5,1,1,1,1,1],[4,2,1,1,1,1],[3,2,1,1,1,1,1],[2,2,2,1,1,1,1]]){
      game.load(values);game.setBoard(true);game.groundLayout();
      for(const p of game.pieces){
        const box=game.bounds(p),g=game.geometry(p.n),u=game.unit()/100;
        assert.ok(box.t+g.py*u>=-1,'numeral must stay on screen');
        const b=game.body(p),board=nodes.get('board').getBoundingClientRect();
        assert.ok(b.t>=board.bottom||b.l>=board.right||b.r<=board.left,'blackboard must not cover a body');
      }
      const mixed=game.pieces.map(p=>game.body(p)).sort((a,b)=>a.l-b.l);
      assertSharedGround(game);
      for(let i=0;i<mixed.length;i++){
        assert.ok(mixed[i].l>=0&&mixed[i].r<=w,'mixed body remains within stage');
        if(i)assert.ok(mixed[i].l>mixed[i-1].r,'mixed figures cannot overlap in the single row');
      }
      game.setBoard(false);
    }
  }
});

test('rigid limbs have hidden extended roots, visible swing and no mesh renderer',async()=>{
  const {sandbox,game}=fixture();await game.ready;
  const api=vm.runInContext('NumberPuppetAdditions',sandbox);
  const rig={arms:[{v:.8},{v:-.8}],legs:[{v:.8},{v:-.8}]};
  const opts={t:1,lift:1,wave:0,reduced:false};
  for(const g of api.figures){
    const {limbs,spec}=g.cutout,[left,top,right,bottom]=spec.body;
    assert.ok(limbs.some(l=>Math.abs(api.limbAngle(l,rig,opts))>.3));
    for(const limb of limbs){
      assert.equal(api.limbAngle(limb,rig,{...opts,reduced:true}),0);
      assert.ok(limb.layer);
      for(const [,,end] of limb.extensions){
        for(const angle of [-.755,0,.755]){
          const [px,py]=limb.pivot,dx=end[0]-px,dy=end[1]-py;
          const ex=px+dx*Math.cos(angle)-dy*Math.sin(angle),ey=py+dx*Math.sin(angle)+dy*Math.cos(angle);
          assert.ok(ex>left&&ex<right&&ey>top&&ey<bottom,'root stays inside torso '+spec.n);
        }
      }
    }
  }
  const ten=api.figures.at(-1).sprite;
  assert.match(ten.src,/character-10-dad34023187d/);
  assert.ok((ten.body[2]-ten.body[0])/ten.unit<1.2);
  assert.ok((ten.body[3]-ten.body[1])/ten.unit>9.9);
  assert.equal(api.deform,undefined);
});


test('limb cleanup removes connected pixel hairs and isolated fragments',()=>{
  const {sandbox}=fixture();
  const clean=vm.runInContext(additions.replace('return {figures,draw,prepareEyes,limbAngle};','return clean;').replace('const NumberPuppetAdditions =',''),sandbox);
  const w=15,h=15,data=new Uint8ClampedArray(w*h*4);
  function pixel(x,y){data.set([110,45,75,255],(y*w+x)*4)}
  for(let y=4;y<=10;y++)for(let x=4;x<=10;x++)pixel(x,y);
  for(let x=0;x<4;x++)pixel(x,7); // connected hair
  pixel(13,1); // detached fragment
  const canvas={width:w,height:h,getContext:()=>({getImageData:()=>({data}),putImageData(){}})};
  clean(canvas,8);
  assert.equal(data[(7*w+2)*4+3],0);
  assert.equal(data[(1*w+13)*4+3],0);
  assert.equal(data[(7*w+7)*4+3],255);
  assert.equal(data[(4*w+4)*4+3],255);
});


test('root texture keeps the complete cut cross-section aligned during extension',async()=>{
  const {sandbox,game}=fixture();await game.ready;
  const api=vm.runInContext('NumberPuppetAdditions',sandbox);
  const near=(a,b,message)=>assert.ok(Math.abs(a-b)<1e-7,message+`: ${a} vs ${b}`);
  const point=([a,b,c,d,e,f],x,y)=>[a*x+c*y+e,b*x+d*y+f];
  for(const g of api.figures)for(const limb of g.cutout.limbs){
    const draws=limb.layer.getContext('2d').draws.filter(({args})=>args.length===9);
    assert.equal(draws.length,limb.extensions.length);
    for(const [i,{args,matrix}] of draws.entries()){
      const [strip,sx,sy,sw,sh,x,y,w,h]=args;
      const [sample,from,to]=limb.extensions[i],horizontalCut=sample[2]>sample[3];
      const label=`${g.sprite.n} limb ${g.cutout.limbs.indexOf(limb)} root ${i}`;
      assert.equal(strip.tagName,'canvas',label+' must stretch an isolated cross-section');
      assert.equal(strip.width,horizontalCut?sample[2]:1);
      assert.equal(strip.height,horizontalCut?1:sample[3]);
      assert.equal(sx,0);assert.equal(sy,0);
      assert.equal(sw,strip.width);assert.equal(sh,strip.height);
      const transfers=strip.getContext('2d').draws;
      assert.equal(transfers.length,1,label+' cross-section is copied once');
      assert.equal(transfers[0].smoothing,false,label+' copy must not blend transparent neighbors');
      const [cleaned,cutX,cutY,cutW,cutH]=transfers[0].args;
      assert.equal(cleaned.tagName,'canvas',label+' must sample the cleaned limb layer');
      assert.notEqual(cleaned,g.image);
      assert.equal(cutW,horizontalCut?sample[2]:1);
      assert.equal(cutH,horizontalCut?1:sample[3]);
      assert.ok(Math.abs(cutX+cutW/2-from[0])<=2&&Math.abs(cutY+cutH/2-from[1])<=2,label+' sample must meet its own cut');
      // The seam's two ends must remain parallel to the source cross-section,
      // even when the hidden extension travels diagonally behind the body.
      const start=point(matrix,horizontalCut?x:0,horizontalCut?0:y);
      const end=point(matrix,horizontalCut?x+w:0,horizontalCut?0:y+h);
      near(end[0]-start[0],horizontalCut?sw:0,label+' transverse x');
      near(end[1]-start[1],horizontalCut?0:sh,label+' transverse y');
      near((start[0]+end[0])/2,from[0],label+' seam center x');
      near((start[1]+end[1])/2,from[1],label+' seam center y');
      const hidden=point(matrix,horizontalCut?0:x+w,horizontalCut?y+h:0);
      near(hidden[0],to[0],label+' hidden end x');
      near(hidden[1],to[1],label+' hidden end y');
      assert.ok(horizontalCut?y<0:x<0,label+' extension must overlap the original cut');
    }
  }
});

test('Nine preserves neutral highlights and rounds a fingertip touching the image boundary',()=>{
  const {sandbox}=fixture();
  const api=vm.runInContext(additions.replace('return {figures,draw,prepareEyes,limbAngle};','return {clean,smoothLimb9};').replace('const NumberPuppetAdditions =',''),sandbox);
  const w=80,h=80,data=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if((x-20)**2+(y-40)**2<=20**2)data.set([90,96,99,255],(y*w+x)*4);
  const canvas={width:w,height:h,getContext:()=>({getImageData:()=>({data}),putImageData(){}})};
  api.clean(canvas,9);
  assert.equal(data[(40*w+20)*4+3],255,'near-neutral blue highlight is part of the limb');
  for(let y=35;y<38;y++)for(let x=3;x<6;x++)data[(y*w+x)*4+3]=0;
  api.smoothLimb9(canvas,[]);
  assert.ok(data[(40*w+2)*4+3]>220,'padding must not flatten the fingertip at the image edge');
  assert.ok(data[(36*w+5)*4+3]>220,'small pits are filled with limb material');
  assert.equal(data[(40*w+60)*4+3],0,'background stays transparent');
});

test('Seven lifts and waves its hanging right hand outward from the body',async()=>{
  const {sandbox,game}=fixture();await game.ready;
  const api=vm.runInContext('NumberPuppetAdditions',sandbox);
  const g=api.figures.find(g=>g.sprite.n===7);
  const hand=g.cutout.limbs.find(limb=>limb.side===1&&!limb.leg);
  const rig={arms:[{v:0},{v:0}],legs:[{v:0},{v:0}]};
  // A visible point near the hanging hand's tip: its displacement must take it
  // farther right of the torso, rather than tuck it behind the purple block.
  const tip=[255,320],[px,py]=hand.pivot,right=g.sprite.body[2];
  const clearance=angle=>px+(tip[0]-px)*Math.cos(angle)-(tip[1]-py)*Math.sin(angle)-right;
  const options={t:0,lift:1,wave:0,reduced:false};
  const lifted=api.limbAngle(hand,rig,options);
  assert.ok(lifted<0,'lifting must open the hanging hand to the right');
  assert.ok(clearance(lifted)>clearance(0)+10,'lifting visibly increases hand clearance');
  for(let i=0;i<=8;i++){
    const t=i/8*(2*Math.PI/9.6),rest={...options,t,lift:0};
    const idle=api.limbAngle(hand,rig,rest);
    const waving=api.limbAngle(hand,rig,{...rest,wave:1});
    assert.ok(clearance(waving)>clearance(idle),'the whole greeting cycle moves outward');
    assert.equal(api.limbAngle(hand,rig,{...rest,wave:1,reduced:true}),0);
  }
  assert.equal(api.limbAngle(hand,rig,{...options,reduced:true}),0);
});


test('adding through ten keeps one ground line, including the sixth character',async()=>{
  const {game,nodes}=fixture();await game.ready;
  for(let count=2;count<=10;count++){
    game.addOne();assert.equal(game.pieces.length,count);assertSharedGround(game);
    assert.ok(nodes.get('actors').querySelectorAll('.actor').every(el=>el.style.zIndex==='2'));
  }
  game.addOne();assert.equal(game.pieces.length,10);assert.equal(game.total,10);
  assert.equal(nodes.get('add').disabled,true);assertSharedGround(game);
});

test('merging and splitting return to ten aligned characters and dragging restores the resting layer',async()=>{
  const {game,nodes}=fixture();await game.ready;
  for(let i=1;i<10;i++)game.addOne();
  const actor=nodes.get('actors').querySelectorAll('.actor').at(-1);
  assert.equal(actor.style.zIndex,'2');
  actor.listeners.pointerdown({button:0,pointerId:7,clientX:600,clientY:500,timeStamp:1,preventDefault(){}});
  assert.equal(actor.style.zIndex,'3','dragged character draws above its neighbors');
  game.cancelHold();assert.equal(actor.style.zIndex,'2');assertSharedGround(game);
  while(game.pieces.length>1){
    game.combine(game.pieces[0],game.pieces[1]);assert.equal(game.total,10);assertSharedGround(game);
  }
  assert.equal(game.pieces[0].n,10);
  while(game.pieces.length<10){
    game.separate();assert.equal(game.total,10);assertSharedGround(game);
  }
  assert.ok(game.pieces.every(p=>p.n===1));
  const bodies=game.pieces.map(p=>game.body(p)).sort((a,b)=>a.l-b.l);
  for(let i=1;i<bodies.length;i++)assert.ok(bodies[i].l>bodies[i-1].r,'split children settle without overlap');
});

test('refresh resets play and records, gives feedback, and preserves mute',async()=>{
  const {game,nodes,sources,sandbox}=fixture(1200,900,{reduced:false});await game.ready;
  const actors=nodes.get('actors');
  assert.equal(actors.querySelectorAll('.reset-burst').length,0,'initial load has no refresh feedback');
  game.addOne();game.combine(...game.pieces);game.setBoard(true);
  const old=game.pieces[0],pending=sources.filter(source=>!source.loop);
  const cueStart=vm.runInContext('NumberSounds.regions.on[0]/NumberSounds.rate',sandbox);
  const refreshSounds=()=>sources.filter(source=>!source.loop&&source.started?.[1]===cueStart).length;
  const before=refreshSounds();nodes.get('reset').onclick();
  assert.equal(game.total,1);assert.equal(game.pieces.length,1);assert.notEqual(game.pieces[0].id,old.id);
  assert.equal(nodes.get('records').children.length,0);
  assert.equal(nodes.get('records').hidden,true);assert.equal(nodes.get('split').disabled,true);
  assert.equal(nodes.get('add').disabled,false);assert.equal(refreshSounds(),before+1);
  assert.ok(pending.every(source=>source.stopped),'refresh cancels queued speech and cues');
  assert.equal(actors.querySelectorAll('.reset-ghost').length,1,'old character fades out');
  assert.equal(actors.querySelectorAll('.reset-burst').length,1,'new One has an arrival burst');
  const firstBurst=actors.querySelectorAll('.reset-burst')[0];
  nodes.get('audio').onclick();assert.equal(nodes.get('audio').getAttribute('aria-pressed'),'false');
  const mutedCount=sources.length;nodes.get('reset').onclick();
  assert.equal(sources.length,mutedCount,'refresh cannot restart audio while muted');
  assert.equal(nodes.get('audio').getAttribute('aria-pressed'),'false');
  assert.equal(game.total,1);assert.equal(actors.querySelectorAll('.reset-burst').length,1);
  assert.notEqual(actors.querySelectorAll('.reset-burst')[0],firstBurst,'refresh replaces rather than accumulates feedback');
  assert.equal(actors.querySelectorAll('.reset-ghost').length,1);
});
