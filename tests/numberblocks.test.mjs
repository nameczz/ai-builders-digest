import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import vm from 'node:vm';

const root=new URL('../',import.meta.url);
const gameSource=readFileSync(new URL('public/numberblocks/game.js',root),'utf8');
const additions=readFileSync(new URL('public/numberblocks/puppets-6-10.js',root),'utf8');
const learnSource=readFileSync(new URL('public/numberblocks/lessons.js',root),'utf8');

const castSource=readFileSync(new URL('public/numberblocks/block-cast.js',root),'utf8');
const screensSource=readFileSync(new URL('public/numberblocks/screens.js',root),'utf8');

function fixture(width=1200,height=900,options={}){
  const noop=()=>{},nodes=new Map(),sources=[],events={},observers=[];
  const listen=(event,fn)=>(events[event]??=[]).push(fn);
  const emit=event=>events[event]?.forEach(fn=>fn());
  const frames=new Map();
  let scheduled=0,now=0;
  function step(ms=100){
    now+=ms;
    const pending=[...frames.values()];
    frames.clear();
    for(const fn of pending)fn(now);
  }
  function canvasContext(){
    let matrix=[1,0,0,1,0,0];const stack=[],draws=[];
    const context={draws,fills:[],ellipses:[],ellipse(...args){this.ellipses.push(args)},globalCompositeOperation:'source-over',globalAlpha:1,getImageData:()=>({data:new Uint8ClampedArray(4)}),
      fillRect(...args){this.fills.push({mode:this.globalCompositeOperation,alpha:this.globalAlpha,color:this.fillStyle,args})},
      save(){stack.push([matrix,this.globalCompositeOperation,this.globalAlpha])},
      restore(){if(stack.length)[matrix,this.globalCompositeOperation,this.globalAlpha]=stack.pop()},
      setTransform(...next){matrix=next},
      transform(a,b,c,d,e,f){
        const [aa,bb,cc,dd,ee,ff]=matrix;
        matrix=[aa*a+cc*b,bb*a+dd*b,aa*c+cc*d,bb*c+dd*d,aa*e+cc*f+ee,bb*e+dd*f+ff];
      },
      translate(x,y){this.transform(1,0,0,1,x,y)},
      scale(x,y){this.transform(x,0,0,y,0,0)},
      rotate(a){this.transform(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0)},
      drawImage(...args){draws.push({args,matrix:[...matrix],mode:this.globalCompositeOperation,smoothing:this.imageSmoothingEnabled})}
    };
    return new Proxy(context,{get:(object,key)=>object[key]??(key.startsWith('create')?()=>({addColorStop:noop}):noop)});
  }
  class Element {
    constructor(tag='div',id=''){
      this.tagName=tag;this.id=id;this.children=[];this.dataset={};this.attrs={};this.listeners={};
      this.style={setProperty:(k,v)=>{this.style[k]=v}};this.hidden=id==='records';this.disabled=false;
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
    removeAttribute(k){delete this.attrs[k]}
    focus(){}
    hasAttribute(k){return k in this.attrs}
    append(...items){for(const item of items){item.remove();item.parent=this;this.children.push(item)}}
    prepend(item){item.remove();item.parent=this;this.children.unshift(item)}
    remove(){if(this.parent){this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null}}
    replaceChildren(...items){for(const child of [...this.children])child.remove();this.append(...items)}
    addEventListener(name,fn){this.listeners[name]=fn}
    removeEventListener(name,fn){if(this.listeners[name]===fn)delete this.listeners[name]}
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
      const portrait=height>=width;
      const key=portrait?Math.min(70,Math.max(48,width*.13)):Math.max(44,Math.min(width*.0732064,height*.09766));
      const x=portrait?12:width*.0247,top=portrait?14:height*.0324;
      if(this.id==='change-mode')return {left:x,top,right:x+key,bottom:top+key};
      if(this.id==='board'){
        const open=this.classList.contains('is-open');
        const w=portrait?Math.min(width*.8,height*.4,width-2*x-key-8):Math.min(width*.5,height*.667);
        return {left:width-x-(open?w:key),top,right:width-x,bottom:top+(open?(portrait?w*994/920:height*.5):key)};
      }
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
  const doc={hidden:false,hasFocus:()=>true,addEventListener:listen,getElementById:get,
    querySelector:s=>s==='.actions'?get('actions'):get(s.slice(1)),
    createElement:t=>new Element(t),createElementNS:(_,t)=>new Element(t)};
  const sandbox={console,document:doc,performance:{now:()=>now},setTimeout:noop,clearTimeout:noop,
    requestAnimationFrame:fn=>{frames.set(++scheduled,fn);return scheduled},
    cancelAnimationFrame:id=>frames.delete(id),devicePixelRatio:1,
    ResizeObserver:class{constructor(fn){observers.push(fn)}observe(){}},matchMedia:()=>({matches:options.reduced??true,addEventListener:noop}),
    Image:class{constructor(){this.complete=true;this.naturalWidth=350;this.naturalHeight=980;this.decoding=''} getAttribute(){return this.src} decode(){return Promise.resolve()}},
    Path2D:class{moveTo(){} lineTo(){} closePath(){} rect(){} addPath(){}},
    AudioContext,OfflineAudioContext:AudioContext,addEventListener:listen,
    fetch:async url=>({ok:true,arrayBuffer:async()=>({url})})};
  sandbox.window=sandbox;vm.createContext(sandbox);
  vm.runInContext(additions,sandbox);
  // Instrument the private closure only in the test runtime. No debug API or
  // alternate game logic is shipped to the browser.
  sandbox.location={hash:options.hash??'#free',reload:noop,
    replace(hash){this.hash=hash;emit('hashchange')}};
  sandbox.localStorage=options.storage??{getItem:()=>null,setItem:noop};
  vm.runInContext(castSource
    .replace('layer.width=layer.height=640;', 'layer.dataset.portrait=n;layer.width=layer.height=640;')
    .replace('return {draw,face,tile};','return {draw,face,tile,portraits,lenses};'),sandbox);
  vm.runInContext(learnSource.replace('return {draw,resize,cancel,destroy};',
    'return {draw,resize,cancel,destroy,state,get hover(){return hover}};'),sandbox);
  vm.runInContext(screensSource.replace('scene=level.createScene(',
    'scene=globalThis.scene=level.createScene('),sandbox);
  const source=gameSource.replace('  retry.onclick = start;\n  start();',`  retry.onclick = start;
    globalThis.game={addOne,combine,separate,reset,record,setBoard,unit,body,bounds,groundLayout,cancelHold,animate,
      get pieces(){return pieces},get total(){return total()},
      load(values){pieces=values.map(n=>create(n,.5,0));groundLayout();update()},
      audio:PlaygroundAudio,geometry:NumberPuppets.geometry,ready:start()};`);
  vm.runInContext(source,sandbox);
  return {game:sandbox.game,nodes,sources,sandbox,emit,step,frames,get scheduled(){return scheduled},
    resize(w,h){width=w;height=h;observers.forEach(fn=>fn())}};
}

function assertSharedGround(game){
  const feet=game.pieces.map(p=>game.bounds(p).t+game.geometry(p.n).foot*game.unit()/100);
  assert.ok(Math.max(...feet)-Math.min(...feet)<1e-6,'all character feet share one ground line');
}

test('rapid action-pad taps suppress zoom, activate once per tap and stop at disabled controls',async()=>{
  const {game,nodes,sandbox}=fixture();await game.ready;
  const pad=nodes.get('actions'),add=nodes.get('add'),split=nodes.get('split');
  for(const button of [add,split]){
    button.closest=selector=>selector==='button:enabled'&&button.disabled?null:button;
    button.click=()=>{if(!button.disabled)button.onclick()};
  }
  pad.closest=()=>null;
  function tap(button,{end=button,cancel=false,multi=false}={}){
    const finger={clientX:1120,clientY:835};
    const target=button.disabled?pad:button;
    pad.listeners.touchstart({target,touches:multi?[finger,finger]:[finger]});
    if(cancel){pad.listeners.touchcancel();return}
    sandbox.document.elementFromPoint=()=>end;
    const event={target,touches:[],changedTouches:[finger],cancelable:true,
      preventDefault(){this.defaultPrevented=true}};
    pad.listeners.touchend(event);
    assert.equal(event.defaultPrevented,true,'do not synthesize a second click or zoom');
  }
  tap(add,{end:split});tap(add,{cancel:true});tap(add,{multi:true});
  assert.equal(game.total,1);
  for(let i=1;i<=20;i++){tap(add);assert.equal(game.total,Math.min(i+1,10))}
  assert.equal(add.disabled,true);
  while(game.pieces.length>1)game.combine(game.pieces[0],game.pieces[1]);
  for(let i=1;i<=12;i++){tap(split);assert.equal(game.pieces.length,Math.min(i+1,10))}
  assert.equal(split.disabled,true);
  let prevented=false;
  pad.listeners.dblclick({preventDefault(){prevented=true}});
  assert.equal(prevented,true);
  game.reset();add.click();assert.equal(game.total,2,'native click remains usable');
});

test('only the merge pair gets steady highlights and a white outline, cleared on exit or cancellation',async()=>{
  for(const reduced of [false,true]){
    const {game,nodes}=fixture(1200,900,{reduced});await game.ready;
    nodes.get('audio').onclick();
    game.load([1,1,6]);
    const actors=nodes.get('actors').querySelectorAll('.actor');
    const from=game.pieces[0],drag=actors[0].listeners;
    const event={button:0,pointerId:5,timeStamp:1,clientX:from.x*1200,clientY:600,preventDefault(){}};
    drag.pointerdown(event);
    let time=0;
    function check(pair){
      for(const {canvas} of actors){
        canvas.context.fills.length=0;
        canvas.context.draws.length=0;
      }
      game.animate(time+=50);
      actors.forEach((actor,i)=>{
        assert.equal(actor.classList.contains('snap'),pair.includes(i));
        const tint=actor.canvas.context.fills.filter(f=>f.mode==='source-atop');
        assert.equal(tint.length,pair.includes(i)?1:0,'lit actors receive one silhouette tint per frame');
        if(tint.length)assert.equal(tint[0].alpha,.22,'tint must stay constant over time');
        const rim=actor.canvas.context.draws.filter(d=>d.mode==='destination-over');
        assert.equal(rim.length>0,pair.includes(i));
        if(rim.length){
          const mask=rim[0].args[0].context;
          assert.equal(mask.draws.at(-1).args[0],actor.canvas,'rim follows the latest pose');
          assert.equal(mask.fills.at(-1).mode,'source-in');
          assert.equal(mask.fills.at(-1).color,'#fff');
          assert.ok(rim.some(d=>d.args[1]<0)&&rim.some(d=>d.args[1]>0));
          assert.ok(rim.some(d=>d.args[2]<0)&&rim.some(d=>d.args[2]>0));
        }
      });
    }
    const move=(i,dy=0)=>drag.pointermove({...event,clientX:game.pieces[i].x*1200,clientY:600+dy,timeStamp:time+1});
    move(1);check([0,1]);
    time+=350;check([0,1]);
    time+=700;check([0,1]);
    move(2);check([0,2]);
    move(1,-640);check([]);
    move(2);check([0,2]);
    drag.pointercancel(event);check([]);
    assert.equal(game.pieces.length,3);
  }
});

test('a falling target lights up when it reaches a stationary held block',async()=>{
  const {game,nodes}=fixture(1200,900,{reduced:false});await game.ready;
  game.addOne();
  const [a,b]=game.pieces,actors=nodes.get('actors').querySelectorAll('.actor');
  const e={button:0,pointerId:1,timeStamp:1,clientX:a.x*1200,clientY:600,preventDefault(){}};
  actors[0].listeners.pointerdown(e);
  b.fall={start:0,duration:400,fromX:b.x,fromY:.4,toX:b.x,toY:b.y};
  b.y=.4;
  actors[0].listeners.pointermove({...e,clientX:b.x*1200,timeStamp:20});
  assert.ok(actors.every(el=>!el.classList.contains('snap')));
  game.animate(400);
  assert.ok(actors.every(el=>el.classList.contains('snap')));
  game.cancelHold();
  assert.ok(actors.every(el=>!el.classList.contains('snap')));
});

test('releasing the highlighted pair merges that pair, even on a small screen',async()=>{
  for(const [a,b] of [[1,1],[1,9],[2,8],[3,7],[4,6]]){
    const {game,nodes}=fixture(844,390);await game.ready;
    game.load([a,b]);
    const actors=nodes.get('actors').querySelectorAll('.actor'),drag=actors[0].listeners;
    const e={button:0,pointerId:3,clientX:game.pieces[0].x*844,clientY:280,timeStamp:1,preventDefault(){}};
    drag.pointerdown(e);
    const near={...e,clientX:game.pieces[1].x*844,timeStamp:18};
    drag.pointermove(near);
    assert.ok(actors.every(el=>el.classList.contains('snap')));
    drag.pointerup({...near,type:'pointerup',timeStamp:35});
    assert.deepEqual(Array.from(game.pieces,p=>p.n),[a+b]);
    assert.equal(nodes.get('actors').querySelectorAll('.snap').length,0);
  }
});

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
  const clean=vm.runInContext(additions.replace('return {figures,draw,drawEyes,prepareEyes,limbAngle};','return clean;').replace('const NumberPuppetAdditions =',''),sandbox);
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
  const api=vm.runInContext(additions.replace('return {figures,draw,drawEyes,prepareEyes,limbAngle};','return {clean,smoothLimb9};').replace('const NumberPuppetAdditions =',''),sandbox);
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

async function lesson(width=1366,height=1024,options={}){
  const goal=options.goal||3;
  const {sandbox,nodes,sources}=fixture(width,height,{hash:'#learn-'+goal,reduced:false,...options});
  await sandbox.game.ready;
  const scene=sandbox.scene,canvas=nodes.get('lesson');
  assert.ok(scene,'the lesson completes its loading screen');
  const {state,draw}=scene;
  const layout=vm.runInContext('BlockLessons.forNumber('+goal+').layout',sandbox);
  const view=()=>layout(width,height,state.index);
  let time=0;
  function pointer(type,p,id=1){
    canvas.listeners['pointer'+type]({button:0,pointerId:id,pointerType:'touch',clientX:p.x,clientY:p.y,
      timeStamp:time+=40,preventDefault(){}});
  }
  function drag(who,cell){
    const {home,targets}=view();
    pointer('down',home[who]);pointer('move',targets[cell]);draw(16);
    const hover=scene.hover;
    pointer('up',targets[cell]);
    return hover;
  }
  const key=(key,repeat=false)=>canvas.listeners.keydown({key,repeat,preventDefault(){}});
  const tap=p=>{pointer('down',p);pointer('up',p)};
  return {scene,state,view,sources,sandbox,nodes,draw,pointer,drag,tap,key};
}

test('default screen offers free play or all nine numbers, with working back buttons',async()=>{
  const {game,sandbox,nodes}=fixture(1366,1024,{hash:''});
  await game.ready;
  const stage=nodes.get('stage'),options=nodes.get('screen-options'),back=nodes.get('change-mode');
  assert.equal(stage.inert,false);
  assert.equal(stage.dataset.page,'home');
  assert.equal(back.hidden,true);
  assert.deepEqual(options.children.map(b=>b.attrs['aria-label']),['自由模式','分解模式','加法模式']);
  options.children[0].onclick();assert.equal(game.total,1);
  assert.equal(stage.dataset.page,'free');assert.equal(back.hidden,false);
  assert.equal(options.hidden,true);assert.equal(nodes.get('lesson').hidden,true);
  nodes.get('add').onclick();assert.equal(game.total,2);
  back.onclick();assert.equal(stage.dataset.page,'home');
  options.children[1].onclick();assert.equal(stage.dataset.page,'numbers');
  assert.equal(options.children.length,9);
  for(let n=2;n<=10;n++){
    const b=options.children[n-2];
    assert.equal(b.attrs['aria-label'],'数字 '+n);
    b.onclick();assert.equal(stage.dataset.page,'learn-'+n);
    assert.equal(sandbox.scene.state.loose.length,n);
    assert.equal(nodes.get('lesson').hidden,false);
    assert.equal(stage.classList.contains('learning'),true);
    for(const id of ['add','split'])assert.equal(nodes.get(id).disabled,true);
    back.onclick();assert.equal(stage.dataset.page,'numbers');
    assert.equal(nodes.get('lesson').hidden,true);
    assert.deepEqual(Object.keys(nodes.get('lesson').listeners),[]);
  }
  back.onclick();assert.equal(stage.dataset.page,'home');
  options.children[0].onclick();
  nodes.get('add').onclick();assert.ok(game.total>=2);
  assert.equal(nodes.get('add').querySelector('use').getAttribute('href'),'#one-icon');
});

test('lesson 3 plays all six distinct shapes and requests lesson 4 once after the celebration',async()=>{
  const {nodes,view,state,draw,drag,sources,sandbox}=await lesson();
  const seen=new Set();
  const sounds=vm.runInContext('NumberSounds',sandbox);
  const cues=()=>sources.filter(s=>!s.loop).map(s=>Object.keys(sounds.regions)
    .find(k=>sounds.regions[k][0]/sounds.rate===s.started[1]));
  for(let i=0;i<6;i++){
    assert.equal(state.index,i);
    assert.equal(state.win,null);
    assert.ok(state.loose.every(Boolean));
    const v=view();
    seen.add(v.cells.map(x=>x.join(',')).sort().join('|'));
    for(let j=0;j<3;j++){
      assert.equal(drag(j,j),j);
      assert.equal(state.filled.length,j+1);
      assert.equal(state.loose.filter(Boolean).length,2-j);
      if(j<2)draw(640);
    }
    assert.deepEqual(cues().slice(-6),['add','one','add','two','merge','three']);
    assert.equal(state.win,0);
    assert.equal(nodes.get('split').disabled,true);assert.equal(nodes.get('add').disabled,true);
    nodes.get('add').onclick();nodes.get('split').onclick();
    assert.equal(state.filled.length,3);
    draw(800);draw(510);draw(390);draw(600);
    assert.equal(state.index,i);
    draw(500);draw(480);
    assert.equal(draw(320),i===5?4:undefined);
    if(i<5){
      assert.equal(cues().at(-1),'split');
      assert.equal(state.index,i+1);
      assert.equal(state.history.length,0);
      assert.equal(nodes.get('replay').hidden,true);
    }
  }
  assert.equal(seen.size,6);
  assert.equal(draw(10000),undefined);
  assert.equal(state.finished,true);assert.equal(state.index,5);
  assert.equal(nodes.get('replay').hidden,true);
});

test('one continuous run advances from 2 through 10, with replay only after the last number',async()=>{
  const {game,nodes,sandbox,frames,step}=fixture(1024,768,{hash:'#learn-2'});
  await game.ready;
  const stage=nodes.get('stage'),canvas=nodes.get('lesson'),replay=nodes.get('replay');
  for(let n=2;n<=10;n++){
    const count=n===2?2:6;
    assert.equal(sandbox.location.hash,'#learn-'+n);
    assert.equal(stage.dataset.page,'learn-'+n);
    assert.equal(sandbox.scene.state.loose.length,n);
    for(let i=0;i<count;i++){
      assert.equal(sandbox.scene.state.index,i);
      for(let j=0;j<n;j++)canvas.listeners.keydown({key:'Enter',preventDefault(){}});
      assert.equal(sandbox.scene.state.win,0);
      for(let j=0;j<35;j++)step();
      assert.equal(stage.dataset.page,'learn-'+n,'stay for the celebration');
      if(n<10||i<count-1)assert.equal(replay.hidden,true);
      step();
      assert.equal(frames.size,1,'only one active animation loop');
      canvas.getContext('2d').draws.length=0;
    }
  }
  for(let j=0;j<40;j++)step();
  assert.equal(stage.dataset.page,'learn-10');
  assert.equal(replay.hidden,false);
  replay.onclick();
  assert.equal(sandbox.scene.state.index,0);
  assert.equal(sandbox.scene.state.win,null);
  assert.equal(replay.hidden,true);
  nodes.get('change-mode').onclick();
  assert.equal(frames.size,0);
  assert.ok(nodes.get('screen-options').children.every(b=>b.classList.contains('passed')));
});

test('automatic advance respects saved progress, pause, reset and leaving the lesson',async()=>{
  for(const action of ['resume','reset','leave','replay']){
    const storage={getItem:key=>key.endsWith('-3')?'5':action==='replay'?'6':'2',setItem(){}};
    const {game,nodes,sandbox,step,emit,frames}=fixture(844,390,{hash:'#learn-3',storage,reduced:false});
    await game.ready;
    nodes.get('audio').onclick();
    for(let i=0;i<3;i++)nodes.get('lesson').listeners.keydown({key:'Enter',preventDefault(){}});
    for(let i=0;i<34;i++)step();
    sandbox.document.hidden=true;emit('visibilitychange');
    step(5000);
    assert.equal(frames.size,0);
    assert.equal(nodes.get('stage').dataset.page,'learn-3');
    sandbox.document.hidden=false;emit('visibilitychange');
    if(action==='reset')nodes.get('reset').onclick();
    if(action==='leave')nodes.get('change-mode').onclick();
    step();step();step();
    const expected=action==='leave'?'numbers':action==='reset'?'learn-3':'learn-4';
    assert.equal(nodes.get('stage').dataset.page,expected);
    assert.equal(nodes.get('audio').getAttribute('aria-pressed'),'false');
    if(action==='resume')assert.equal(sandbox.scene.state.index,2);
    if(action==='replay')assert.equal(sandbox.scene.state.index,0);
    if(action==='reset')assert.equal(sandbox.scene.state.win,null);
    if(action==='leave')assert.equal(frames.size,0);
  }
});

test('lesson 3 keeps every selected pair in place and reverses undo and supply in order',async()=>{
  const {nodes,drag,draw,state}=await lesson();
  const add=nodes.get('add'),undo=nodes.get('split');
  for(let i=0;i<6;i++){
    for(const a of [0,1,2])for(const b of [0,1,2]){
      if(a===b)continue;
      assert.equal(drag(2,a),a);
      assert.equal(drag(0,b),b);
      assert.deepEqual([...state.filled],[a,b]);
      for(let j=0;j<12;j++)add.onclick();
      assert.deepEqual([...state.loose],[true,true,true]);assert.equal(state.history.length,4);
      assert.equal(add.disabled,true);
      undo.onclick();undo.onclick();assert.deepEqual([...state.loose],[false,true,false]);
      undo.onclick();draw(451);
      assert.deepEqual([...state.loose],[true,true,false]);assert.deepEqual([...state.filled],[a]);
      undo.onclick();draw(451);
      assert.equal(undo.disabled,true);assert.equal(state.filled.length,0);
    }
    drag(0,1);add.onclick();draw(310);drag(0,2);add.onclick();draw(310);drag(0,0);
    assert.equal(state.win,0);draw(1400);draw(1400);draw(800);
  }
  assert.ok(state.finished);
});

test('lesson 3 supports tap, missed drops, re-aiming, cancel, resize and reset during a win',async()=>{
  const {nodes,scene,draw,view,state,tap,pointer,drag}=await lesson(844,390);
  const {home,targets}=view();
  pointer('down',home[0]);pointer('move',targets[0]);
  assert.equal(scene.hover,0);
  pointer('move',targets[2]);assert.equal(scene.hover,2);
  pointer('up',targets[2],9);
  assert.equal(scene.hover,2,'unrelated second finger ignored');
  pointer('cancel',targets[2]);draw(420);
  assert.equal(scene.hover,-1);assert.ok(state.loose.every(Boolean));
  pointer('down',home[0]);pointer('move',targets[0]);scene.resize();pointer('up',targets[0]);
  pointer('down',home[1]);pointer('up',{x:25,y:120});draw(420);
  assert.equal(state.filled.length,0);
  tap(home[1]);tap(targets[1]);assert.deepEqual([...state.filled],[1]);
  assert.equal(drag(2,1),-1);draw(420);
  assert.deepEqual([...state.filled],[1]);
  drag(0,2);drag(2,0);draw(1130);
  nodes.get('reset').onclick();draw(6000);
  assert.equal(state.index,0);assert.equal(state.win,null);assert.ok(state.loose.every(Boolean));
});

test('lesson 3 allows reduced motion, keyboard play, mute and undo without accidental repeats',async()=>{
  const {nodes,key,state,sources,draw}=await lesson(390,844,{reduced:true});
  nodes.get('audio').onclick();
  const count=sources.length;
  key('ArrowRight');key('ArrowDown');key('Enter');key('Enter',true);
  assert.deepEqual([...state.filled],[1]);
  key('Backspace');assert.deepEqual([...state.filled],[]);
  key('Enter');key(' ');key('Enter');draw(1400);draw(1500);draw(700);
  assert.equal(state.index,1);assert.equal(sources.length,count);
});

test('lesson 3 targets and loose blocks fit each display without sharing their hit zones',async()=>{
  for(const [w,h] of [[2732,2048],[1024,768],[844,390],[390,844],[320,568]]){
    const {view,drag,draw}=await lesson(w,h);
    for(let i=0;i<6;i++){
      const {home,targets,s,top,strip}=view();
      assert.ok(top-1.12*s>strip.bottom,"victory numeral clears progress even during pop");
      assert.ok(Math.max(...targets.map(p=>p.y))+.5*s < home[0].y-s);
      assert.ok(home[0].x>.8*s&&home[2].x<w-.8*s);
      assert.ok(home[1].x-home[0].x>=2*Math.max(25,.79*s));
      drag(0,0);drag(1,1);drag(2,2);draw(3600);
    }
  }
});

test('lesson shape strip matches all six targets and colours only completed groups of three',async()=>{
  const {view,nodes,draw,drag}=await lesson();
  const c=nodes.get('lesson').getContext('2d');
  const tiles=[];
  let x,y;
  c.moveTo=(a,b)=>{x=a;y=b};
  c.stroke=()=>{
    if(tiles.length<18)tiles.push({x,y,fill:c.fillStyle,edge:c.strokeStyle});
  };
  function check(completed){
    tiles.length=0;draw(0);
    const {unit}=view().strip;
    assert.equal(tiles.length,18);
    for(let j=0;j<18;j++){
      assert.equal(tiles[j].fill,j<completed*3?'#ffda19':'#ffffff61');
      assert.equal(tiles[j].edge,'#fff');
    }
    const {index,cells}=view();
    const here=tiles.slice(index*3,index*3+3);
    const minX=Math.min(...here.map(p=>p.x)),minY=Math.min(...here.map(p=>p.y));
    const actual=here.map(p=>[Math.round((p.x-minX)/unit),Math.round((p.y-minY)/unit)]);
    assert.deepEqual(actual,Array.from(cells,p=>[...p]));
  }
  for(let i=0;i<6;i++){
    check(i);
    drag(0,0);drag(1,1);check(i);
    drag(2,2);check(i+1);
    draw(3600);
  }
  check(6);
  assert.equal(nodes.get('replay').hidden,true);
});

test('lesson keeps square fronts, numbered heads and four complete limbs in every orientation',async()=>{
  const {view,nodes,sandbox,draw,drag}=await lesson(1366,1024,{reduced:true});
  assert.equal(nodes.get('add').querySelector('use').getAttribute('href'),'#learn-one-icon');
  const c=nodes.get('lesson').getContext('2d'),{draws}=c;
  const geometry=vm.runInContext('NumberPuppets.geometry',sandbox);
  let ones=0;
  c.stroke=()=>{if(c.strokeStyle==='#080808')ones++};
  function checkLimbs(n,count,ground){
    const g=geometry(n);
    for(const [index,part] of g.sprite.parts.slice(1,5).entries()){
      const limbs=draws.filter(({args})=>args[0]===g.image&&part.slice(0,4)
        .every((v,i)=>args[i+1]===v*g.sprite.scale));
      assert.equal(limbs.length,count,'one complete copy of each limb per figure');
      if(index<2||ground===undefined)continue;
      for(const {args,matrix} of limbs){
        const sole=matrix[3]*(args[6]+args[8])+matrix[5];
        assert.ok(Math.abs(sole-ground)<1e-6,'soles on the ground');
      }
    }
  }
  for(let i=0;i<6;i++){
    const {floor,s,strip}=view();
    draws.length=0;ones=0;draw(0);
    checkLimbs(1,3,floor);
    assert.equal(ones,3);
    const fronts=draws.filter(({args})=>args.length===5);
    assert.equal(fronts.length,3);
    for(const {args,matrix} of fronts){
      assert.equal(args[3],args[4]);
      assert.equal(matrix[0],matrix[3]);
      assert.ok(Math.abs(matrix[0]*440-s)<1e-6);
      assert.equal(matrix[1],0);assert.equal(matrix[2],0);
    }
    for(let j=0;j<3;j++){
      drag(j,j);draws.length=0;ones=0;draw(j===2?1900:200);
      if(j===0){assert.equal(ones,3);checkLimbs(1,3);continue}
      const g=geometry(j+1);
      checkLimbs(j+1,1,j===2?floor:undefined);
      const face=draws.find(({args})=>args[0]===g.image&&args[2]===g.sprite.parts[0][1]);
      assert.ok(face,'draw the entire numeral above the face');
      assert.ok(face.matrix[5]>strip.bottom);
      assert.equal(face.matrix[1],0);assert.equal(face.matrix[2],0);
      assert.equal(ones,j===1?1:0);
    }
    draw(1700);
  }
});

test('lesson quick dragging moves limbs while the body stays upright and the feet settle again',async()=>{
  const {view,nodes,sandbox,draw,pointer}=await lesson();
  const {home,s}=view(),g=vm.runInContext('NumberPuppets.geometry(1)',sandbox);
  const {draws}=nodes.get('lesson').getContext('2d');
  function poses(){
    draws.length=0;draw(16);
    return g.sprite.parts.slice(1,5).map(part=>{
      const d=draws.findLast(({args})=>args[0]===g.image&&args[2]===part[1]*g.sprite.scale);
      return Math.atan2(d.matrix[1],d.matrix[0]);
    });
  }
  pointer('down',home[1]);
  pointer('move',{x:home[1].x+2*s,y:home[1].y-2*s});
  const right=poses();
  pointer('move',{x:home[1].x-2*s,y:home[1].y-2*s});
  const left=poses();
  for(let i=0;i<4;i++){
    assert.notEqual(right[i],left[i]);assert.ok(Math.max(Math.abs(right[i]),Math.abs(left[i]))<.82);
  }
  const body=draws.findLast(({args})=>args.length===5);
  assert.equal(body.matrix[1],0);assert.equal(body.matrix[2],0);
  pointer('cancel',home[1]);draw(350);assert.deepEqual([...poses().slice(2)],[0,0]);
});

test('lesson 3 honours all 36 shape and placement orders, including filling the gap last',async()=>{
  for(const order of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]){
    const {view,draw,drag,state,nodes,sandbox}=await lesson();
    const ctx=nodes.get('lesson').getContext('2d');
    const geometry=vm.runInContext('NumberPuppets.geometry',sandbox);
    for(let i=0;i<6;i++){
      assert.equal(state.index,i);
      const {cells,targets}=view();
      for(let step=0;step<3;step++){
        const target=order[step];
        assert.equal(drag(step,target),target,'highlight the exact cell under the finger');
        assert.deepEqual([...state.filled],order.slice(0,step+1),'keep previous drops in place');
        assert.equal(state.win,step<2?null:0);
        ctx.draws.length=0;
        draw(650);
        if(step===1){
          const [a,b]=order.map(j=>cells[j]);
          const touching=Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])===1;
          assert.equal(ctx.draws.some(d=>d.args[0]===geometry(2).image),touching);
          if(!touching){
            const fronts=ctx.draws.filter(d=>d.args.length===5);
            assert.equal(fronts.length,3,'two separate Ones in the grid and one on the ground');
            for(const index of state.filled){
              const p=targets[index];
              assert.ok(fronts.some(({matrix:m})=>m[4]===p.x&&m[5]===p.y));
            }
          }
        }
        if(step===2){
          assert.ok(ctx.draws.some(d=>d.args[0]===geometry(3).image));
          draw(2950);
        }
      }
    }
    assert.ok(state.finished);
  }
});

test('lesson 3 accepts endpoints by tap or keyboard, undoes the last endpoint, and rejects duplicates',async()=>{
  const {nodes,tap,view,key,draw,state}=await lesson(844,390);
  const {home,targets}=view();
  tap(home[0]);tap(targets[2]);tap(home[1]);tap(targets[0]);
  assert.deepEqual([...state.filled],[2,0]);
  tap(home[2]);tap(targets[0]);
  assert.deepEqual([...state.filled],[2,0]);
  nodes.get('split').onclick();draw(460);
  assert.deepEqual([...state.filled],[2]);
  key('Enter');
  assert.deepEqual([...state.filled],[2,0]);
  key('Enter');assert.equal(state.win,0);
});

test('all 50 shapes can be built in arbitrary order and only a full shape triggers victory',async()=>{
  const voices=['','one','two','three','four','five','six','seven','eight','nine','ten'];
  let total=0;
  for(let goal=2;goal<=10;goal++){
    const {nodes,view,draw,drag,sources,state,sandbox}=await lesson(1366,1024,{goal});
    const sound=vm.runInContext('NumberSounds',sandbox);
    const connected=vm.runInContext('BlockLessons.components',sandbox);
    const seen=new Set(),steps=goal===2?2:6;
    for(let i=0;i<steps;i++){
      const v=view(),tag=goal+' / '+i;
      assert.equal(state.index,i,tag);
      assert.equal(v.cells.length,goal);
      const ids=Array.from(v.cells,c=>c.join(',')).sort();
      assert.equal(new Set(ids).size,goal,tag);
      seen.add(ids.join('|'));
      const order=Array.from(v.cells,(_,j)=>j%2?j>>1:goal-1-(j>>1));
      assert.equal(connected(v,order).length,1,tag+' should be connected');
      for(const [j,cell] of order.entries()){
        assert.equal(drag(goal-1-j,cell),cell,tag);
        assert.deepEqual([...state.filled],order.slice(0,j+1));
        const cue=sources.filter(s=>!s.loop).slice(-2);
        assert.equal(cue[0].started[1],sound.regions[j===goal-1?'merge':'add'][0]/sound.rate);
        const size=connected(v,state.filled).find(group=>group.includes(cell)).length;
        const key=voices[size];
        if(size>5)assert.equal(cue[1].buffer.url,sound.extra[key].src);
        else assert.equal(cue[1].started[1],sound.regions[key][0]/sound.rate);
        assert.equal(state.win,j===goal-1?0:null);
        draw(216);
      }
      assert.ok(nodes.get('split').disabled&&nodes.get('add').disabled);
      draw(1100);draw(1060);draw(540);draw(700);
      assert.equal(state.finished,i===steps-1);
      total++;
    }
    assert.equal(seen.size,steps);
    const back=nodes.get('change-mode');
    back.onclick();
    const button=nodes.get('screen-options').children[goal-2];
    assert.equal(button.attrs['aria-label'],'数字 '+goal+'，已通关');
    button.onclick();assert.equal(sandbox.scene.state.index,0);
  }
  assert.equal(total,50);
});

test('each number saves its own next shape, including across reopens and blocked storage',async()=>{
  const saved=new Map();
  const storage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};
  for(const goal of [2,5,10]){
    const {drag,draw,nodes,state}=await lesson(844,390,{goal,storage});
    for(let i=0;i<goal;i++)drag(i,i);
    assert.equal(state.win,0);
    nodes.get('change-mode').onclick();
    assert.equal((await lesson(844,390,{goal,storage})).state.index,1);
    assert.equal((await lesson(844,390,{goal:4,storage})).state.index,0);
    draw(100);
  }
  const denied=()=>{throw Error('blocked')};
  const {nodes,sandbox,drag}=await lesson(1024,768,{goal:2,storage:{getItem:denied,setItem:denied}});
  drag(0,0);drag(1,1);
  nodes.get('change-mode').onclick();nodes.get('screen-options').children[0].onclick();
  assert.equal(sandbox.scene.state.index,1);
});

test('the two menus, the tray and every target fit narrow, landscape and tablet screens',async()=>{
  const {sandbox}=await lesson();
  const boxes=vm.runInContext('PlayScreens.boxes',sandbox);
  const levels=vm.runInContext('BlockLessons',sandbox);
  for(const [w,h] of [[2732,2048],[1024,768],[844,390],[667,375],[568,320],[390,844],[320,568],[768,1024]]){
    for(const page of ['home','numbers']){
      const choices=boxes(w,h,page);
      for(const [i,a] of choices.entries()){
        assert.ok(a.w>44&&a.h>44&&a.x>=0&&a.y>=0&&a.x+a.w<=w&&a.y+a.h<=h);
        for(const b of choices.slice(i+1)){
          assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y);
        }
      }
    }
    for(let n=2;n<=10;n++){
      const level=levels.forNumber(n);
      for(let i=0;i<level.shapes.length;i++){
        const {home,targets,strip,top,u,s}=level.layout(w,h,i);
        const tag=[w,h,n,i].join(' / ');
        assert.equal(home.length,n);
        assert.ok(top-1.1*s>strip.bottom,tag+' clears progress');
        assert.ok(Math.max(...targets.map(p=>p.y))+.5*s<Math.min(...home.map(p=>p.y))-u,tag+' clears tray');
        for(const p of targets)assert.ok(p.x>=s*.5&&p.x<=w-s*.5,tag);
        for(const [j,p] of home.entries()){
          assert.ok(p.x>.8*u&&p.x<w-.8*u&&p.y+u<h,tag);
          for(const q of home.slice(j+1))assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>1.75*u,tag);
        }
        if(w>h){
          const key=Math.max(44,Math.min(.0732064*w,.09766*h));
          assert.ok(home[0].x-.8*u>.0247*w+2*key+.0135*h,tag+' avoids reset');
          assert.ok(home.at(-1).x+.8*u<w*.9722-key,tag+' avoids add');
          assert.equal(new Set(home.map(p=>p.y)).size,1);
        }
      }
    }
  }
});

test('ten accepts separate groups, joins a bridge, then undo restores the groups',async()=>{
  const {state,drag,view,draw,nodes,sandbox}=await lesson(1024,768,{goal:10});
  const groups=vm.runInContext('BlockLessons.components',sandbox);
  const sizes=()=>Array.from(groups(view(),state.filled),g=>g.length);
  // The new Ten opens with a cross. Its middle row spans cells 4–8.
  drag(0,4);drag(1,5);drag(2,8);drag(3,7);
  assert.deepEqual(sizes(),[2,2]);
  drag(4,6);assert.deepEqual(sizes(),[5]);
  const undo=nodes.get('split'),add=nodes.get('add');
  for(let i=0;i<10;i++)add.onclick();
  draw(400);assert.equal(state.loose.filter(Boolean).length,10);
  for(let i=0;i<6;i++)undo.onclick();
  draw(500);
  assert.deepEqual(sizes(),[2,2]);
  assert.equal(state.loose.filter(Boolean).length,6);
});

function portraitDraw(c,g){
  return c.draws.find(({args})=>args[0].dataset?.portrait===g.sprite.n);
}
function assertRigid(m,tag){
  const [a,b,c,d]=m;
  assert.ok(Math.abs(a*a+b*b-c*c-d*d)<1e-7,tag+' uses identical horizontal and vertical scales');
  assert.ok(Math.abs(a*c+b*d)<1e-7&&a*d>b*c,tag+' has no shear or mirror');
}

test('each complete or partial shape holds one undistorted face inside one occupied tile',async()=>{
  const {sandbox,game,nodes}=fixture(1366,1024);
  await game.ready;
  const {portraits}=vm.runInContext('BlockCast',sandbox);
  const api=vm.runInContext('BlockLessons',sandbox);
  const c=nodes.get('lesson').getContext('2d');
  const seen=new Set();
  for(const shapes of Object.values(api.levels))for(const cells of shapes){
    for(let mask=1;mask<2**cells.length;mask++){
      const filled=Array.from(cells.keys()).filter(i=>mask&(1<<i));
      const v={cells,left:25,top:17,s:100};
      for(const group of api.components(v,filled)){
        if(group.length<2)continue;
        const n=group.length,g=game.geometry(n);
        const shape=group.map(i=>cells[i].join(',')).sort().join('|');
        if(seen.has(shape))continue;
        seen.add(shape);
        const centers=[];
        for(const order of [group,[...group].reverse()]){
          c.draws.length=0;
          api.assembled(c,v,order,.4,false,.86);
          const {matrix:m}=portraitDraw(c,g);
          assertRigid(m,shape);
          const frame=portraits[n];
          const x=(m[0]*frame.cx+m[4]-v.left)/v.s;
          const y=(m[3]*frame.cy+m[5]-v.top)/v.s;
          const extent=frame.side*m[0]/(2*v.s);
          assert.ok(extent>.44&&extent<.500001,shape+' face fits the square');
          assert.ok(group.some(i=>Math.abs(x-cells[i][0]-.5)<1e-6&&Math.abs(y-cells[i][1]-.5)<1e-6),shape);
          centers.push([x,y]);
        }
        assert.deepEqual(centers[0],centers[1]);
      }
    }
  }
  assert.ok(seen.size>200);
});

test('pop, falling, landing and cheering never warp the face of a completed shape',async()=>{
  let count=0;
  for(let goal=2;goal<=10;goal++){
    const {nodes,sandbox,drag,draw}=await lesson(1366,1024,{goal});
    const c=nodes.get('lesson').getContext('2d'),g=sandbox.game.geometry(goal);
    for(let round=0;round<(goal===2?2:6);round++){
      for(let j=0;j<goal;j++)drag(j,goal-1-j);
      let now=0;
      for(const t of [0,185,930,1388,1680,2060]){
        c.draws.length=0;draw(t-now);now=t;
        assertRigid(portraitDraw(c,g).matrix,[goal,round,t].join('-'));
      }
      draw(3600-now);count++;
    }
  }
  assert.equal(count,50);
});

test('free play always draws the original 1–10 bodies, even after playing a lesson',async()=>{
  assert.doesNotMatch(gameSource,/\bBlockCast\b/);
  assert.doesNotMatch(additions,/\bBlockCast\b/);
  const {sandbox,game}=fixture(1366,1024,{reduced:false});
  await game.ready;
  const api=vm.runInContext('NumberPuppets',sandbox);
  const {levels,assembled}=vm.runInContext('BlockLessons',sandbox);
  for(let n=1;n<=10;n++){
    const cv=sandbox.document.createElement('canvas'),rig=api.make(cv,n,41);
    if(n>1){
      const cells=levels[n][0];
      assembled(cv.getContext('2d'),{cells,left:0,top:0,s:100},[...cells.keys()],.2,false);
      assert.ok(portraitDraw(cv.getContext('2d'),game.geometry(n)));
    }
    const g=game.geometry(n),c=cv.getContext('2d');
    for(let i=0;i<16;i++){
      if(i===3)api.hold(rig,g.left,g.top);
      if(i>3&&i<10)api.pull(rig,5,1);
      if(i===10){api.release(rig);rig.land=1}
      c.draws.length=0;
      api.render(rig,.043,140,.3,false);
      const body=c.draws.filter(({args})=>g.cutout
        ?args[0]===g.cutout.bodyLayer
        :args[0]===g.image&&g.sprite.parts[0].slice(0,4).every((v,j)=>args[j+1]===v*g.sprite.scale));
      assert.equal(body.length,1,'free '+n+' frame '+i);
      assert.equal(portraitDraw(c,g),undefined,'no lesson face on a free-play character');
      assert.equal(c.draws.some(({args})=>args[3]===1.002),false,'no lesson body tile');
    }
  }
});

test('reference colours match on the actual lesson tiles with or without numerals',async()=>{
  const {sandbox,game,nodes}=fixture();
  await game.ready;
  const {levels,assembled}=vm.runInContext('BlockLessons',sandbox);
  const c=nodes.get('lesson').getContext('2d');
  const tiles=ctx=>ctx.draws.filter(({args})=>args.length===5&&args[3]===1.002)
    .map(({args})=>args[0].getContext('2d').fills[0].color);
  const expected={
    2:'#fe9325',3:'#ffda19',4:'#41d003',5:'#2aacc7',6:'#592bc1',
    7:['#a273ab','#534597','#6fc9ed','#68b42d','#eee52b','#f38e1b','#e51e1c'],
    8:'#d93f9c',9:['#909395','#a9aeae','#c5cac8'].flatMap(col=>Array(3).fill(col)),10:'#eef3f1'
  };
  for(const key of Object.keys(expected)){
    const n=Number(key);
    const colours=Array.isArray(expected[n])?expected[n]:Array(n).fill(expected[n]);
    for(const cells of levels[n])for(const menu of [true,false]){
      c.draws.length=0;
      assembled(c,{cells,menu,left:0,top:0,s:97},Array.from(cells.keys()).reverse(),0,true);
      assert.deepEqual(tiles(c),colours,'assembled '+n);
    }
  }
});

test('single-cell portraits preserve lens positions and Six has two columns of three spots on its head',async()=>{
  const {sandbox,game,nodes}=fixture();
  await game.ready;
  const {face,lenses,portraits}=vm.runInContext('BlockCast',sandbox);
  const c=nodes.get('lesson').getContext('2d');
  const landmarks={2:[25,75,25],3:[27,73,43],4:[25,75,34],5:[20,80,36],6:[6,94,20],7:[20,80,28],8:[24,76,29],9:[21,79,32],10:[7,93,38]};
  for(const key of Object.keys(landmarks)){
    const n=Number(key),g=game.geometry(n),[xs,y]=lenses[n];
    assert.deepEqual([...xs,y],landmarks[n]);
    for(const size of [27,88,213]){
      c.draws.length=0;
      face(c,g,180,150,size,0,true);
      const {args,matrix:[a,b,d,e,x,v]}=portraitDraw(c,g);
      assert.equal(args[0],portraits[n].layer);
      assert.equal(a,e);assert.equal(b,0);assert.equal(d,0);
      assert.ok(Math.abs(a*100-size)<1e-6);
      assert.ok(Math.abs(x+50*a-180)<1e-6&&Math.abs(v+50*e-150)<1e-6);
    }
  }
  const spots=portraits[6].layer.getContext('2d').ellipses.filter(a=>a[2]===8.2);
  assert.deepEqual(spots.map(a=>a.slice(0,2)),[[39,11],[39,32],[39,53],[61,11],[61,32],[61,53]]);
});

test('Three keeps one face and one button square in all six arrangements',async()=>{
  const {sandbox,game,nodes}=fixture();
  await game.ready;
  const {levels,assembled}=vm.runInContext('BlockLessons',sandbox);
  const c=nodes.get('lesson').getContext('2d'),g=game.geometry(3);
  for(const cells of levels[3])for(const order of [[0,1,2],[2,0,1],[1,2,0]]){
    c.draws.length=0;
    assembled(c,{cells,left:0,top:0,s:100},order,0,true);
    const faces=c.draws.filter(({args})=>args[0].dataset?.portrait===3);
    assert.equal(faces.length,1);
    const [,,w,h]=g.sprite.parts[0];
    assert.ok(!c.draws.some(({args})=>args[0]===g.image&&args[3]===w&&args[4]===h),'no vertical atlas body');
    const tiles=c.draws.filter(({args})=>args[3]===1.002);
    assert.equal(tiles.length,3);
    const buttons=tiles.filter(({args})=>args[0].getContext('2d').ellipses.length);
    assert.equal(buttons.length,1);
    assert.deepEqual(buttons[0].args[0].getContext('2d').ellipses.map(a=>a.slice(0,2)),[[120,50],[120,120],[120,190]]);
    const [,bx,by]=buttons[0].args;
    assert.ok(Math.abs(faces[0].matrix[4]-100*bx)+Math.abs(faces[0].matrix[5]-100*by)>=100);
  }
});


test('the animated stage runs only on home, and the nine number cards preserve progress',async()=>{
  const f=fixture(1448,1086,{hash:'',reduced:false,storage:{getItem:k=>k.endsWith('-7')?'6':'0',setItem(){}}});
  const {game,nodes,sandbox,emit,step,frames}=f;await game.ready;
  const art=nodes.get('mode-stage'),choices=nodes.get('screen-options'),back=nodes.get('change-mode');
  assert.equal(art.hidden,false);assert.equal(nodes.get('level-tiles').hidden,true);
  const animated=()=>assert.equal(frames.size,1);
  const paused=()=>assert.equal(frames.size,0);
  animated();
  const counts=new Set();
  for(let i=0;i<115;i++){
    const draws=art.getContext().draws;draws.length=0;step(100);
    counts.add(draws.length);
  }
  assert.ok(counts.size>3,'the three stages assemble and reset');
  sandbox.document.hidden=true;emit('visibilitychange');paused();
  sandbox.document.hidden=false;emit('visibilitychange');animated();
  emit('blur');paused();emit('focus');animated();
  nodes.get('audio').onclick();assert.equal(nodes.get('audio').getAttribute('aria-pressed'),'false');
  choices.children[1].onclick();paused();assert.ok(art.hidden);
  assert.equal(nodes.get('level-tiles').hidden,false);
  assert.equal(choices.children.length,9);
  const seven=choices.children[5],ten=choices.children[8];
  assert.ok(seven.classList.contains('passed'));assert.equal(seven.attrs['aria-label'],'数字 7，已通关');
  assert.ok(!ten.classList.contains('passed'));
  const x=ten.style.left;
  f.resize(390,844);assert.notEqual(ten.style.left,x);
  assert.equal(choices.children[8],ten);paused();
  emit('blur');emit('focus');paused();
  ten.onclick();assert.equal(nodes.get('stage').dataset.page,'learn-10');
  assert.ok(art.hidden);back.onclick();choices.children[5].onclick();
  assert.equal(nodes.get('stage').dataset.page,'learn-7');back.onclick();back.onclick();
  animated();assert.equal(nodes.get('audio').getAttribute('aria-pressed'),'false');
  choices.children[0].onclick();assert.ok(nodes.get('menu-surface').hidden);
  assert.equal(nodes.get('stage').dataset.page,'free');
});

test('reduced motion keeps all three stages available without a running home loop',async()=>{
  const {game,nodes,frames}=fixture(1024,768,{hash:'#home',reduced:true});
  await game.ready;
  for(const [i,route] of ['free','numbers','addition'].entries()){
    assert.equal(frames.size,0);
    assert.ok(nodes.get('mode-stage').getContext().draws.length);
    nodes.get('screen-options').children[i].onclick();
    assert.equal(nodes.get('stage').dataset.page,route);
    nodes.get('change-mode').onclick();
  }
});

test('all addition goals open immediately and only home deals another set',async()=>{
  const data=new Map();
  const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const {game,nodes,resize}=fixture(1024,768,{hash:'',storage});
  await game.ready;
  const deal=()=>nodes.get('screen-options').children[2].onclick();
  const dots=()=>nodes.get('sum-dots').children;
  const select=n=>{
    assert.equal(dots().length,8);
    const b=dots()[n-3];assert.equal(b.disabled,false);b.onclick();
    assert.equal(b.attrs['aria-current'],'step');
    assert.equal(dots().filter(d=>d.attrs['aria-current']).length,1);
    assert.ok(nodes.get('lesson').attrs['aria-label'].includes('等于 '+n+'。'));
    return nodes.get('lesson').attrs['aria-label'].split('地面数字 ')[1].split('。')[0].split('、').map(Number);
  };
  const goals=[3,10,4,9,5,6,7,8];
  deal();const first=goals.map(select);
  resize(390,844);nodes.get('reset').onclick();
  assert.deepEqual(goals.map(select),first);
  nodes.get('change-mode').onclick();assert.ok(nodes.get('sum-dots').hidden);
  deal();const next=goals.map(select);
  assert.deepEqual(next.at(-1),[2,7,4,4]);
  for(const [i,row] of next.entries()){
    assert.notDeepEqual([...row].sort(),[...first[i]].sort());
    assert.equal(row.length,4);
    assert.ok(row.some((x,j)=>row.some((y,k)=>j!==k&&x+y===goals[i])));
  }
});

test('full portraits, play icons and every number map to the correct artwork on rotation',async()=>{
  const {sandbox,game}=fixture();await game.ready;
  const layout=vm.runInContext('PlayScreens.layout',sandbox);
  for(const [w,h] of [[2732,2048],[1448,1086],[1024,768],[1920,1080],[844,390],[568,320],[390,844],[320,568],[768,1024],[1200,1200],[456,344],[528,536],[536,544]]){
    for(const page of ['home','numbers']){
      const m=layout(w,h,page),home=page==='home',k=home?m.k:m.w/1366;
      const hit=(x,y)=>m.items.find(i=>x*k+m.x>=i.x&&x*k+m.x<i.x+i.w&&y*k+m.y>=i.y&&y*k+m.y<i.y+i.h)?.route;
      if(home){
        const routes=['free','numbers','addition'];
        assert.equal(m.items.length,3);
        for(const [i,{cx,floor}] of m.items.entries()){
          for(const offset of [87,-210,-550])assert.equal(hit(cx/k,floor/k+offset),routes[i]);
        }
      }else{
        assert.ok(Math.abs(k-m.h/1024)<1e-6);
        for(let i=0;i<9;i++)for(const dx of [70,232]){
          assert.equal(hit(129.5+i%3*378+dx,61+Math.floor(i/3)*308+140),'learn-'+(i+2));
        }
      }
      for(const y of (home?[h-m.bottom-m.key]:[m.top,h-m.bottom-m.key])){
        for(const a of m.items)assert.ok(m.left+m.key<=a.x||y+m.key<=a.y||y>=a.y+a.h,'control outside '+a.route+' '+w+'x'+h);
      }
    }
  }
});

test('skipping to Ten does not complete other goals and the two Fours can make Eight',async()=>{
  const data=new Map();
  const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const {game,nodes,step}=fixture(1024,768,{hash:'',storage});
  await game.ready;
  const enter=()=>nodes.get('screen-options').children[2].onclick();
  const choose=n=>nodes.get('sum-dots').children[n-3].onclick();
  const key=key=>nodes.get('lesson').listeners.keydown({key,preventDefault(){}});
  function place(row,pos){
    for(let i=0;i<=pos;i++)key('ArrowRight');
    key('Enter');row.splice(pos,1);
  }
  enter();choose(10);
  const row=JSON.parse(data.get('blocks-addition-deck-v1')).rows[7];
  const index=row.findIndex((x,j)=>row.some((y,k)=>j!==k&&x+y===10));
  const other=10-row[index];
  place(row,index);place(row,row.indexOf(other));step(9000);
  assert.equal(data.get('blocks-addition-solved-v1'),'128');
  assert.ok(nodes.get('reset').hidden);
  assert.doesNotMatch(nodes.get('tip').textContent,/全部通过/);
  nodes.get('change-mode').onclick();enter();choose(8);
  const next=JSON.parse(data.get('blocks-addition-deck-v1')).rows[5];
  place(next,next.indexOf(4));place(next,next.indexOf(4));
  assert.match(nodes.get('tip').textContent,/4 加 4 等于 8。答对了/);
  step(9000);
  assert.match(nodes.get('tip').textContent,/空格 加 空格 等于 9/);
});
