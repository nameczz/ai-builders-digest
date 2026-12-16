// Addition and the home page use the original, articulated free-play puppets.
// All positions below are in the reference coordinate system, not backing pixels.
const SumGarden=(()=>{
  'use strict';
  const B=BlockLessons, A=()=>NumberPuppets;
  const unitCanvas=()=>document.createElement('canvas');
  const limit=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),mix=(a,b,p)=>a+(b-a)*p;
  function ease(x){const t=limit(x);return t*t*(3-2*t)}
  function rig(n,id=n){return A().make(unitCanvas(),n,id)}
  function actor(c,r,x,y,u,k,dt,look,quiet,lit=false){
    const P=A(),g=P.geometry(r.n);
    P.render(r,dt/1000,u*k,look,quiet,lit);
    if(lit){
      P.lightPose(r,u*k);
      c.save();c.shadowColor='#ffdf4b';c.shadowBlur=Math.max(5,38*k*(window.devicePixelRatio||1));
    }
    c.drawImage(r.canvas,x-(g.left+g.bw/2)*u/100,y-g.foot*u/100,g.w*u/100,g.h*u/100);
    if(lit)c.restore();
  }
  function grad(c,y0,y1,a,b){
    const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,a);g.addColorStop(1,b);return g;
  }
  const colors={1:['#ff5551','#ed1e29'],2:['#ffb22d','#ff821b'],3:['#ffdc12','#ffb10b'],
    4:['#6ed301','#2eb907'],5:['#2bd3e2','#069ec6'],6:['#9968ee','#692fc2'],7:['#a86ccb','#6641b2'],
    8:['#fa64ae','#d42e93'],9:['#9ca6b2','#58657c'],10:['#ff535a','#de1632'],op:['#17c3b7','#009d9c']};
  const outlines={
    1:'M-18 -32L5 -49V49',
    2:'M-29 -25 C-28 -62 30 -61 30 -27 C30 -10 18 0 1 15 L-32 47 L34 47',
    3:'M-30 -40 C-11 -56 28 -53 28 -25 C28 -11 16 -2 -3 -2 M-3 -2 C18 -2 33 5 33 23 C33 55 -15 58 -32 39',
    4:'M14 50V-50L-36 17H34',
    5:'M28 -48 H-22 L-26 -5 C-7 -15 33 -14 33 19 C33 53 -9 60 -32 39',
    6:'M25 -43 C-4 -61 -33 -42 -33 6 C-33 38 -18 51 2 51 C43 51 44 -10 4 -10 C-18 -10 -31 5 -31 21',
    7:'M-34 -48H34L-15 49',
    8:'M0 -2C-37 -2 -38 -49 0 -49 C38 -49 37 -2 0 -2 C-44 -2 -40 50 0 50 C40 50 44 -2 0 -2Z',
    9:'M-24 43 C5 61 33 42 33 -6 C33 -38 18 -51 -2 -51 C-43 -51 -44 10 -4 10 C18 10 31 -5 31 -21',
    10:'M-71 -32L-48 -49V49 M22 -49C-19 -49 -19 49 22 49C63 49 63 -49 22 -49Z',
    '+':'M-38 0H38 M0 -38V38','=':'M-39 -20H39M-39 20H39'
  };
  const paths=Object.fromEntries(Object.entries(outlines).map(([id,path])=>[id,new Path2D(path)]));
  function glyph(c,key,x,y,s){
    const path=paths[key],op=key==='+'||key==='=',line=op?26:22.5;
    c.save();c.translate(x,y);c.scale(s,s);c.lineJoin=c.lineCap='round';
    const [a,b]=colors[key]||colors.op;
    c.shadowColor='#00878a45';c.shadowBlur=6;c.shadowOffsetY=3;
    c.lineWidth=line+(op?11:10);c.strokeStyle='#fff';c.stroke(path);
    c.shadowColor='transparent';c.stroke(path);
    c.strokeStyle=grad(c,-57,59,a,b);
    if(key===7){
      const rainbow=c.createLinearGradient(0,-60,0,60);
      B.rainbow.forEach((color,i)=>rainbow.addColorStop(i/6,color));c.strokeStyle=rainbow;
    }
    c.lineWidth=line;c.stroke(path);c.restore();
  }
  function slot(c,x,y,mode,k){
    const hot=mode==='hot',done=mode==='done',wrong=mode==='wrong';
    c.save();B.rounded(c,x-239,y-239,478,478,69);
    c.fillStyle=hot?'#fffbd4bc':wrong?'#ffe4d7aa':done?'#f8ffffaa':'#ffffff61';
    c.shadowColor=hot?'#ffd337ce':'#378da031';c.shadowBlur=k*(hot?53:19);c.shadowOffsetY=hot?0:12*k;
    c.fill();c.lineWidth=hot?22:16;c.strokeStyle='#fff';c.stroke();c.shadowColor='transparent';
    if(hot||wrong){c.strokeStyle=hot?'#ffd354':'#ff9464';c.lineWidth=10;c.stroke()}
    c.restore();
  }
  function levelButtons(bar,choose){
    const buttons=levels.map((_,i)=>{
      const button=document.createElement('button'),n=i+3;
      button.type='button';
      button.setAttribute('aria-label','加法目标 '+n);
      button.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">'+
        '<circle class="shell" cx="50" cy="50" r="44"/>'+
        '<path class="number" transform="translate('+(n===10?'53 50':'50 50')+') scale('+(n===10 ? .376 : .443)+')" d="'+outlines[n]+'"/></svg>';
      button.onclick=()=>choose(i);
      return button;
    });
    bar.replaceChildren(...buttons);
    bar.hidden=false;
    return buttons;
  }
  function placeDots(w,h,k,equationTop){
    // Below the back button on slim screens. Otherwise reserve space on both sides.
    const portrait=h>=w;
    const keySize=portrait?limit(w*.13,48,70):Math.max(44,200*k);
    const inset=portrait?Math.max(12,w*.0247):w*.0247;
    const clear=keySize+inset+7;
    const side=Math.max(44,211*k);
    const below=w-2*clear<8*side && equationTop>keySize+77;
    const stride=Math.min(below?(w-16)/8:(w-2*clear)/8,below?Math.max(46,side):side);
    const center=below?Math.max(keySize+22+stride/2,h*.106):
      Math.min(equationTop-stride/2-4,Math.max(153*k,stride/2+6,portrait?h*.082:0));
    return {width:stride*8,height:stride,left:w/2-stride*4,top:center-stride/2};
  }

  // Roll the entire visit once, on home -> addition. The deck is immutable
  // for the rest of the visit, including replays, resizes and level changes.
  const levels=[3,4,5,6,7,8,9,10];
  const deckKey='blocks-addition-deck-v1';
  let memoryDeck=null;
  const chooseOne=list=>list[Math.floor(Math.random()*list.length)];
  const signature=row=>[...row].sort((a,b)=>a-b).join(',');
  function shuffled(row){
    const copy=row.slice();
    for(let i=copy.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [copy[i],copy[j]]=[copy[j],copy[i]];
    }
    return copy;
  }
  function makeRow(goal,visit,previous){
    // Rotate through the distinct unordered sums before repeating a pair.
    // Only the round for Three may use One. Repeated addends are two actors.
    const lo=goal===3?1:2, count=Math.floor(goal/2)-lo+1;
    const first=lo+(visit-1+(goal===8?1:0))%count,second=goal-first;
    if(goal===8&&visit===2)return [2,7,4,4];
    const options=[],max=Math.max(5,goal===5?6:goal);
    const old=previous?signature(previous):'';
    for(let c=2;c<max;c++)for(let d=c+1;d<=max;d++){
      if(c===first||c===second||d===first||d===second||c+d===goal)continue;
      const row=[first,second,c,d];
      if(signature(row)!==old)options.push(row);
    }
    // Vary the answer's location too, even for 1+2, 2+2 and 2+3.
    const row=shuffled(chooseOne(options));
    if(previous&&count===1){
      const correct=n=>n===first||n===second;
      if(row.every((n,i)=>correct(n)===correct(previous[i])))row.push(row.shift());
    }
    return row;
  }
  function validDeck(deck){
    return Number.isSafeInteger(deck?.visit)&&deck.visit>0&&Array.isArray(deck.rows)&&
      deck.rows.length===levels.length&&levels.every((n,i)=>{
        const row=deck.rows[i];
        return Array.isArray(row)&&row.length===4&&
          row.every(x=>Number.isInteger(x)&&x>=(n===3?1:2)&&x<=10)&&
          row.some((x,j)=>row.some((y,k)=>j!==k&&x+y===n));
      });
  }
  function deal(fromHome){
    let prior=memoryDeck;
    if(!prior)try{
      const saved=JSON.parse(localStorage.getItem(deckKey));
      if(validDeck(saved))prior=saved;
    }catch{}
    if(fromHome||!prior){
      const visit=(prior?.visit||0)+1;
      const rows=levels.map((n,i)=>makeRow(n,visit,prior?.rows[i]));
      prior={visit,rows};
      try{localStorage.setItem(deckKey,JSON.stringify(prior))}catch{}
    }
    memoryDeck=prior;
    return prior.rows;
  }
  const key='blocks-addition-completed-v1',positionKey='blocks-addition-selected-v1';
  const solvedKey='blocks-addition-solved-v1',allSolved=(1<<levels.length)-1;
  function layout(w,h,index,rounds){
    const portrait=h>w,k=Math.min(w/2732,h/2048),W=w/k,H=h/k,mid=W/2;
    const floor=H*(portrait?.70:845/960);
    const y=portrait?Math.min(.30*H,Math.max(830,.27*H)):580;
    const dots=placeDots(w,h,k,(y-239)*k);
    const slots=[mid-766,mid+26],result=mid+(index===7?881:778);
    const gap=floor-y-300,choices=rounds[index],P=A();
    // Cards can now get wide neighbours on either side. Pack the visible
    // art (including Five's glove) with a uniform gap, leaving the keys clear.
    const keySize=Math.max(44/k,200);
    const start=portrait?W*.036:Math.max(mid-965,.0247*W+2*keySize+.0135*H-45);
    const end=portrait?W*.964:Math.min(mid+1090,W*.9753-keySize+15);
    const metrics=choices.map(n=>{
      const g=P.geometry(n);
      const u=Math.min(portrait?175:144,gap*100/(g.foot-g.py+18));
      return {n,g,u,span:g.span*u/100};
    });
    const width=metrics.reduce((w,m)=>w+m.span,0);
    const fit=Math.min(1,(end-start-4*88)/width);
    const space=(end-start-width*fit)/4;
    let pen=start+space/2;
    const pieces=metrics.map(({n,g,u:unit,span})=>{
      const u=unit*fit,x=pen+(g.left+g.bw*.5-g.px)*u/100;
      pen+=span*fit+space;
      return {x,u,y:floor,n,body:(g.foot-g.top-g.bh*.5)*u/100,
        wide:Math.max(Math.min(25/k,206),u*(g.bw/200+.31)),height:u*(g.foot-g.py)/100};
    });
    const final=A().geometry(index+3);
    const size=Math.min(portrait?202:172,gap*100/(final.foot-final.py+13));
    return {k,W,H,mid,floor,dots,y,slots,result,pieces,size};
  }
  function createScene(canvas,fromHome=false){
    const rounds=deal(fromHome);
    const c=canvas.getContext('2d'),get=s=>document.getElementById(s),sound=PlaygroundAudio;
    const reset=get('reset'),undo=get('sum-undo'),replay=get('replay'),tip=get('tip');
    const motion=matchMedia('(prefers-reduced-motion:reduce)');
    let v,t=0,index=0,goal,placed,history,actors,result,sel=-1,drag=null,aim=-1;
    let win=null,wrong=null,burst=null,flights=new Map(),finished=false,winTime=0;
    const sheet=unitCanvas(),events=[];
    let lastKey='',solved=0;
    try{
      // In older versions every goal below the high-water mark was solved.
      // With free navigation we must remember the actual set of solved goals.
      const mask=localStorage.getItem(solvedKey);
      const old=Number(localStorage.getItem(key));
      if(mask!=null&&Number.isInteger(+mask)&&+mask>=0&&+mask<=allSolved)solved=+mask;
      else if(Number.isInteger(old)&&old>=0&&old<=rounds.length)solved=(1<<old)-1;
      const chosen=localStorage.getItem(positionKey);
      if(chosen!=null&&Number.isInteger(+chosen)&&+chosen>=0&&+chosen<rounds.length)index=+chosen;
      else if(solved!==allSolved)index=rounds.findIndex((_,i)=>!(solved&(1<<i)));
    }catch{}
    const bar=get('sum-dots'),buttons=levelButtons(bar,selectRound);
    function remember(next){
      try{
        localStorage.setItem(solvedKey,String(solved));
        localStorage.setItem(positionKey,String(next));
      }catch{}
    }
    function selectRound(i){
      if(drag||(i===index&&!finished))return;
      sound.stop();start(i);remember(i);sound.pick(goal);
    }
    function syncDots(){
      buttons.forEach((button,i)=>{
        if(i===index)button.setAttribute('aria-current','step');
        else button.removeAttribute('aria-current');
      });
    }
    function sync(){
      const busy=win!==null||wrong!==null;
      undo.hidden=busy||!history.length;
      undo.disabled=!!drag;
      replay.hidden=true;
      reset.disabled=busy;
      reset.hidden=index===rounds.length-1&&win!==null;
      syncDots();
      const text=placed.map(i=>i<0?'空格':actors[i].n).join(' 加 ');
      const status=finished?(solved===allSolved?'全部通过！':'答对了！')+'点圆点可以再玩任意一关。'
        :wrong!==null?'再试一次。':win!==null?'答对了！':'';
      tip.textContent='第 '+(index+1)+' 关，共 8 关，'+text+(wrong!==null?' 不等于 ':' 等于 ')+goal+'。'+status;
      canvas.setAttribute('aria-label',tip.textContent+(busy?'':' 地面数字 '+rounds[index].filter((n,i)=>!placed.includes(i)).join('、')+'。拖进方框，或用左右方向键选数字，回车放置，退格撤销。'));
      canvas.style.cursor=drag?'grabbing':'default';
    }
    function resize(){
      cancel();
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      v=layout(w,h,index,rounds);
      for(const [prop,value] of Object.entries(v.dots))bar.style[prop]=value+'px';
      const d=Math.min(2,window.devicePixelRatio||1);
      canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
      c.setTransform(canvas.width/v.W,0,0,canvas.height/v.H,0,0);
      sheet.width=canvas.width;sheet.height=Math.ceil((v.y+325)*canvas.height/v.H);
      lastKey='';flights.clear();burst=null;
    }
    function start(i){
      index=i;goal=i+3;
      placed=[-1,-1];history=[];win=wrong=burst=null;sel=aim=-1;finished=false;
      actors=rounds[i].map((n,j)=>rig(n,n+j*10));result=rig(goal);
      resize();sync();lastKey='';
    }
    function restart(){
      cancel();sound.stop();
      start(index);sound.effect('on');
    }
    function sendHome(id,slotIndex,from){
      if(motion.matches)return;
      const g=A().geometry(actors[id].n);
      flights.set(id,{start:t,x:from?.x??v.slots[slotIndex],y:from?.y??v.y+175,
        u:from?.u??Math.min(109,35500/(g.foot-g.py))});
    }
    function take(slotIndex){
      if(drag||win!==null||wrong!==null||!(placed[slotIndex]>=0))return;
      sendHome(placed[slotIndex],slotIndex);
      placed[slotIndex]=-1;history=history.filter(a=>a!==slotIndex);
      sel=-1;burst=null;sound.effect('split');sync();
    }
    function put(id,s){
      if(s<0||s>1||placed[s]!==-1||placed.includes(id)||win!==null||wrong!==null)return;
      sel=-1;aim=-1;flights.delete(id);
      placed[s]=id;history.push(s);burst={s,t};
      if(placed.includes(-1))sound.effect('add');
      else{
        const [a,b]=placed.map(j=>actors[j].n);
        if(a+b===goal){
          win=0;winTime=sound.equation(a,b,goal);
          solved|=1<<index;
          remember((index+1)%rounds.length);
        }else{
          wrong=0;burst=null;sound.effect('add');
        }
      }
      sync();
    }
    function blocked(){return wrong!==null||win!==null}
    function point(e){
      const r=canvas.getBoundingClientRect();
      return {x:(e.clientX-r.left)*v.W/r.width,y:(e.clientY-r.top)*v.H/r.height};
    }
    function slotAt(p,pad=0){
      if(Math.abs(p.y-v.y)>239+pad)return -1;
      return v.slots.findIndex(x=>Math.abs(p.x-x)<=239+pad);
    }
    function hit(p){
      let best=-1,d=Infinity;
      v.pieces.forEach(({x,y,wide,n,height,u},i)=>{
        if(placed.includes(i))return;
        const delta=p.x-x;
        if(Math.abs(delta)>wide&&(n!==5||delta<0||delta>u*1.85))return;
        if(p.y>=y-height-42&&p.y<=y+45&&Math.abs(delta)<d){best=i;d=Math.abs(delta)}
      });
      return best;
    }
    function down(e){
      if(!v||drag||blocked()||e.button!==0||!e.isPrimary)return;
      const p=point(e),s=slotAt(p);
      if(s!==-1){
        if(placed[s]!==-1)take(s);
        else if(sel!==-1)put(sel,s);
        return;
      }
      const id=hit(p);if(id===-1){sel=-1;return}
      e.preventDefault();canvas.focus({preventScroll:true});
      const b=v.pieces[id],r=actors[id],g=A().geometry(r.n);
      drag={id,ptr:e.pointerId,origin:p,p,dx:b.x-p.x,dy:b.y-p.y,stamp:e.timeStamp,moved:false,prev:sel};
      flights.delete(id);sel=-1;
      canvas.setPointerCapture(e.pointerId);
      A().hold(r,(p.x-b.x)*100/b.u+g.left+g.bw/2,g.foot+(p.y-b.y)*100/b.u);
      sound.pick(r.n);sync();
    }
    function held(){
      const {id,p,dx,dy}=drag,b=v.pieces[id];
      const q=ease((drag.origin.y-p.y)/Math.max(240,drag.origin.y-v.y));
      const u=mix(b.u,Math.min(b.u*.925,600*b.u/b.height),q);
      const x=p.x+dx*(1-q*.7),y=p.y+mix(dy,b.body*u/b.u,q*.88);
      return {x,y,u};
    }
    function move(e){
      if(!drag||drag.ptr!==e.pointerId)return;
      const p=point(e),d=drag;
      if(Math.hypot(p.x-d.origin.x,p.y-d.origin.y)>Math.max(12,6/v.k))d.moved=true;
      const dt=Math.max(e.timeStamp-d.stamp,10);
      A().pull(actors[d.id],(p.x-d.p.x)*10/dt,(p.y-d.p.y)*10/dt);
      d.p=p;d.stamp=e.timeStamp;
      const h=held(),b=v.pieces[d.id];
      const s=slotAt(p,88),a=s>=0?s:slotAt({x:h.x,y:h.y-b.body*h.u/b.u},56);
      aim=a>=0&&placed[a]===-1?a:-1;
    }
    function detach(){
      const d=drag;drag=null;aim=-1;
      if(!d)return;
      A().release(actors[d.id]);
      if(canvas.hasPointerCapture(d.ptr))canvas.releasePointerCapture(d.ptr);
    }
    function release(e){
      if(!drag||drag.ptr!==e.pointerId)return;
      move(e);
      const d=drag,s=aim,h=held();
      detach();
      if(s!==-1)put(d.id,s);
      else if(d.moved)sendHome(d.id,-1,h);
      else sel=d.prev===d.id?-1:d.id;
      sync();
    }
    function cancel(){
      if(drag){detach();sound.stop();sync()}
      sel=-1;
    }
    function keyDown(e){
      if(e.key==='Escape'&&drag){cancel();e.preventDefault();return}
      if(drag||blocked()||e.repeat)return;
      const list=actors.map((a,i)=>i).filter(i=>!placed.includes(i));
      const j=list.indexOf(sel);
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
        const dir=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
        sel=list[(j===-1?(dir===1?0:list.length-1):(j+dir+list.length)%list.length)];
        sound.pick(actors[sel].n);
      }else if(e.key===' '||e.key==='Enter')put(sel<0?list[0]:sel,placed.indexOf(-1));
      else if(e.key==='Backspace'||e.key==='Delete')take(history.at(-1));
      else if(e.key==='Escape')cancel();
      else return;
      e.preventDefault();
    }
    // Only redraw the cards and digits when the equation changes.
    function equation(){
      const err=wrong!==null,f=win!==null;
      const key=[index,...placed,aim,err,f].join('|');
      if(lastKey!==key){
        lastKey=key;
        const g=sheet.getContext('2d'),d=canvas.width/v.W;
        g.setTransform(d,0,0,canvas.height/v.H,0,0);
        g.clearRect(0,0,v.W,v.H);
        for(let i=0;i<2;i++){
          const a=placed[i],x=v.slots[i];
          slot(g,x,v.y,err?'wrong':aim===i?'hot':a!==-1?'done':'ready',d);
          if(a!==-1)glyph(g,actors[a].n,x,v.y,2.8);
        }
        glyph(g,'+',v.mid-370,v.y,1.92);glyph(g,'=',v.mid+428,v.y,1.92);
        glyph(g,goal,v.result,v.y,goal===10?3.25:3.46);
      }
      const shake=err&&!motion.matches?Math.sin(wrong/450*Math.PI*5)*18*(1-limit(wrong/450)):0;
      c.save();c.resetTransform();c.drawImage(sheet,Math.round(shake*canvas.width/v.W),0);c.restore();
    }
    function drawPiece(id,p,dt,quiet,lit=false){
      const r=actors[id];
      let {x,y,u}=p;
      if(id!==drag?.id){
        const flight=flights.get(id);
        if(flight){
          const q=limit((t-flight.start)/370);
          x=mix(flight.x,x,ease(q));y=mix(flight.y,y,q*q)-60*Math.sin(q*Math.PI);u=mix(flight.u,u,q);
          if(q>=1){flights.delete(id);r.land=1}
        }
        B.shadow(c,x,v.floor+3,u*A().geometry(r.n).bw*.0135,flight?.5:1);
      }
      const look=drag?limit((drag.p.x-x)/450,-1,1):Math.sin(t*.00098+r.seed*7)*.74;
      actor(c,r,x,y,u,v.k,dt,look,quiet,lit);
    }
    function play(dt,quiet){
      if(burst&&!quiet){
        const p=(t-burst.t)/490;
        if(p>=1)burst=null;
        else B.rays(c,v.slots[burst.s],v.y,200,p,12);
      }
      v.pieces.forEach((p,i)=>{
        if(i!==drag?.id&&!placed.includes(i))drawPiece(i,p,dt,quiet,i===sel);
      });
      if(drag){
        drawPiece(drag.id,held(),dt,quiet,aim>=0);
        if(aim>=0&&!quiet){
          const x=v.slots[aim];
          for(const [a,b,r] of [[205,230,28],[-265,96,27],[-196,-194,19],[254,-127,13]]){
            B.star(c,x+a,v.y+b,r*(.86+.14*Math.sin(t*.009+b)));
          }
        }
      }
    }
    function celebrate(dt,quiet){
      const g=A().geometry(goal),u=v.size;
      const p=quiet?1:limit((win-410)/810),landing=win-1220;
      const x=mix(v.result,v.mid,ease(p));
      const y=mix(v.y+102,v.floor,p*p)-(quiet?0:Math.max(0,Math.sin(Math.PI*limit(landing/315)))*61);
      const s=quiet?1:.17+.83*ease((win-405)/620);
      const center=y-(g.foot-g.py)*u*s/200;
      if(win<550&&!quiet){
        c.save();c.globalAlpha=1-ease((win-80)/320);
        v.pieces.forEach((b,i)=>{if(!placed.includes(i))drawPiece(i,b,dt,quiet)});
        c.restore();B.rays(c,v.result,v.y,170,win/550,18,true);
        B.rays(c,v.slots[history[1]],v.y,194,win/550,11);
      }
      if(!quiet&&win<410)return;
      if(p<1){
        for(let i=1;i<8;i++){
          const q=limit(p-.045*i);
          if(q===0)continue;
          B.star(c,mix(v.result,v.mid,ease(q))+Math.sin(i*2)*68,mix(v.y+111,v.floor,q*q)-s*118,
              (26-2*i)*Math.min(1,(1-p)*5),i%2===1);
        }
      }
      B.shadow(c,v.mid,v.floor+3,u*g.bw*.014,.21+.79*p);
      c.save();c.translate(x,center);
      const magnitude=quiet?.6:limit((win-420)/370)*(1-.74*ease((landing-1000)/1150));
      c.globalAlpha*=magnitude;
      const glow=c.createRadialGradient(0,0,20,0,0,554);
      glow.addColorStop(0,'#fffbb8ea');glow.addColorStop(.55,'#fffcb36b');glow.addColorStop(1,'#fcef9c00');
      c.fillStyle=glow;c.fillRect(-555,-555,1110,1110);c.restore();
      if(!quiet){
        B.rays(c,x,center,235,landing/1520,30,true);
        B.rays(c,x,center,171,(landing-150)/1280,20,true);
        if(landing>950&&landing<3150)B.rays(c,x,center,193,(landing-950)/2200,19,true);
      }
      if(p===1&&result.down){A().release(result);result.land=1}
      if(p<1&&!result.down){A().hold(result,g.left+g.bw/2,g.top+g.bh/2);A().pull(result,-7,6)}
      actor(c,result,x,y,u*s,v.k,dt,Math.sin(t*.001)*.52,quiet,p<1);
    }
    function draw(dt){
      if(!v)return;
      t+=dt;
      if(wrong!==null&&(wrong+=dt)>=530){
        placed.forEach((id,i)=>sendHome(id,i));wrong=null;history=[];placed=[-1,-1];
        sound.effect('split');sync();
      }
      if(win!==null&&!finished){
        win+=dt;
        if(win>=winTime){
          if(index===rounds.length-1){finished=true;sync()}
          else start(index+1);
        }
      }
      c.clearRect(0,0,v.W,v.H);equation();
      if(win===null)play(dt,motion.matches);else celebrate(dt,motion.matches);
    }
    function on(name,fn){canvas.addEventListener(name,fn);events.push([name,fn])}
    on('pointerdown',down);on('pointermove',e=>{
      if(!drag&&!blocked()&&v&&e.pointerType==='mouse'){
        const p=point(e),s=slotAt(p);
        canvas.style.cursor=hit(p)>=0?'grab':s>=0&&(placed[s]>=0||sel!==-1)?'pointer':'default';
      }
      move(e);
    });
    on('pointerup',release);
    for(const type of ['pointercancel','lostpointercapture'])on(type,e=>{if(drag?.ptr===e.pointerId)cancel()});
    on('keydown',keyDown);
    replay.onclick=null;reset.onclick=restart;undo.onclick=()=>take(history.at(-1));
    start(index);
    function destroy(){
      cancel();for(const pair of events)canvas.removeEventListener(...pair);
      canvas.style.cursor='';undo.hidden=true;reset.disabled=false;reset.hidden=false;replay.hidden=true;
      bar.hidden=true;bar.replaceChildren();
      undo.onclick=reset.onclick=replay.onclick=null;
      sheet.width=sheet.height=0;
    }
    return {draw,resize,cancel,destroy};
  }
  // Three matching stages. The entire illustration, including its play symbol, is a button.
  function homeLayout(w,h){
    const stack=h>w*1.21;
    const k=stack?Math.min(w/1330,h/2050):Math.min(w/1940,h/1090);
    const left=Math.max(12,.0247*w),bottom=Math.max(12,.038*h);
    const key=stack?limit(w*.13,48,70):Math.max(44,Math.min(.0732064*w,.09766*h));
    const items=['free','numbers','addition'].map((route,i)=>{
      const cx=stack?(i===2?.5:i===0?.263:.737)*w:w/2+(i-1)*Math.min(683*k,w*.321);
      const floor=stack?(i===2?h*.72+190*k:h*.25+224*k):h*.5+274*k;
      // Clip only the invisible hit box. Keep the speaker independent of the stage.
      const y=Math.max(0,floor-744*k),end=Math.min(h,floor+182*k);
      const x=Math.max(cx-297*k,end>h-bottom-key?left+key+1:0);
      return {x,y,w:cx+297*k-x,h:end-y,cx,floor,route,label:['自由模式','分解模式','加法模式'][i]};
    });
    return {x:0,y:0,w,h,items,k,left,bottom,key,top:16};
  }
  const stages=[
    ['#6df4e2','#83eddf','#e0f6f3','#00e5d1','#00bfae','#048e8b'],
    ['#ddb3ff','#e0b4fb','#ecd8f8','#cc7aff','#aa3efe','#852ed5'],
    ['#ffe684','#ffcc54','#fff1c8','#ffbd32','#ff8c17','#e57310']
  ];
  function pedestal(c,i){
    const [top,rim,side,light,dark,shade]=stages[i];
    function oval(x,y,w,h,paint){
      c.fillStyle=paint;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
    }
    B.shadow(c,0,110,662,.85);
    c.save();c.scale(1,.22);oval(0,415,286,319,'#739a6736');c.restore();
    const face=c.createLinearGradient(-270,0,270,0);
    face.addColorStop(0,'#e5e5e0');face.addColorStop(.23,side);face.addColorStop(.55,'#fff');
    face.addColorStop(.78,side);face.addColorStop(1,'#e5e5e0');
    c.beginPath();c.moveTo(-272,10);c.lineTo(272,10);c.lineTo(272,68);
    c.bezierCurveTo(272,166,-272,166,-272,68);c.closePath();c.fillStyle=face;c.fill();
    oval(0,10,272,69,grad(c,-52,76,'#fff','#fffdfc'));
    oval(0,4,253,58,grad(c,-48,62,top,rim));
    B.shadow(c,0,2,281,.77);
    oval(0,98,84,81,'#356b702d');oval(0,93,80,80,side);oval(0,87,80,80,'#fff');
    oval(0,87,71,71,shade);oval(0,84,70,69,grad(c,16,147,light,dark));
    c.save();c.lineWidth=12;c.strokeStyle=c.fillStyle='#fff';c.lineJoin='round';
    c.beginPath();c.moveTo(-15,61);c.lineTo(24,84);c.lineTo(-15,108);c.closePath();c.fill();c.stroke();c.restore();
  }
  // v031's two cues land at 2.04 s and 5.55 s. The additional 5-stack
  // lands on the next beat. All coordinates are relative to a podium.
  const phaseAt=(time,start,end)=>ease((time-start)/(end-start));
  function jump(p){
    p=limit(p);return 4*p*(1-p);
  }
  function glitter(c,x,y,size,age,small=false){
    if(age<0||age>.93)return;
    c.save();c.translate(x,y);
    const p=limit(age/.93),a=1-(1-p)**3;
    const shine=1-phaseAt(age,.03,.32);
    if(shine>0){
      c.save();c.globalAlpha*=shine;
      const r=size*(.95+.4*a);
      const fog=c.createRadialGradient(0,0,0,0,0,r);
      fog.addColorStop(0,'#fff');fog.addColorStop(.2,'#fffcecfa');
      fog.addColorStop(.48,'#ffec82c4');fog.addColorStop(1,'#ffc23b00');
      c.fillStyle=fog;c.fillRect(-r,-r,2*r,2*r);
      B.star(c,0,0,r*.83);c.restore();
    }
    const count=small?9:17;
    for(let j=0;j<count;j++){
      const alpha=1-phaseAt(p,.38+(j%3)*.09,.83+(j%3)*.08);
      if(alpha<=0)continue;
      const angle=j*2.4+.15,rad=size*(.17+(.86+.66*Math.sin(j*7.8)**2)*a);
      c.save();c.globalAlpha*=alpha;
      c.translate(rad*Math.cos(angle),rad*Math.sin(angle)*.86+.58*size*p*p);
      c.rotate(j*.54+p*(j%2?2:-2));
      B.star(c,0,0,(.055+.054*(j%3===0))*size*(.95+.25*a),j%2===0);
      c.restore();
    }
    c.restore();
  }
  function homes(canvas){
    const c=canvas.getContext('2d'),base=unitCanvas();
    const sprite=[rig(1,2),rig(1,3),rig(2),rig(1,6),rig(5),rig(4)];
    const marks=[[[-202,-209,28],[176,-270,21],[231,-113,15],[-225,-334,11]],
      [[-215,-510,23],[208,-272,18],[214,-522,12],[-183,-385,11]],
      [[-163,-367,29],[150,-162,25],[-117,-114,15],[205,-402,11]]];
    const three={left:-146,top:-365,s:146,cells:[[0,0],[0,1],[1,1]]};
    const cards=[[[0,-34],[0,34]],[[-34,-34],[-34,34],[34,34]]];
    let v,frame=0,then=0,t=0,quiet=false;
    function resize(m){
      v=m;
      const d=Math.min(2,window.devicePixelRatio||1);
      base.width=canvas.width=Math.round(v.w*d);base.height=canvas.height=Math.round(v.h*d);
      const g=base.getContext('2d');
      g.setTransform(d,0,0,d,0,0);
      v.items.forEach(({cx,floor},i)=>{
        g.save();g.translate(cx,floor);g.scale(v.k,v.k);pedestal(g,i);g.restore();
      });
      paint(0);
    }
    function paint(dt){
      if(!v)return;
      const d=canvas.width/v.w;
      c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height);c.drawImage(base,0,0);
      c.scale(d,d);
      const time=quiet?0:t/1000,clock=time%11,theta=clock*2*Math.PI/11;
      const sway=Math.sin(theta*4),bob=Math.sin(theta*5);
      // Scale in scene space. The same small pose canvas can be reused on
      // every frame of a jump instead of resizing and clearing its backing store.
      function pose(id,x,y,unit,angle,gaze,alpha=1,scale=1,limbs=null){
        if(alpha<.001)return;
        c.save();c.globalAlpha*=alpha;c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
        sprite[id].stageAngles=limbs;
        actor(c,sprite[id],0,0,unit,v.k,dt,gaze,quiet);c.restore();
      }
      function freeStage(age){
        const hide=phaseAt(age,-.83,-.47);
        const rise=phaseAt(age,-.03,.20);
        const coming=phaseAt(age,-.64,-.016);
        const bounce=jump((age-.02)/.66)+.2*jump((age-.68)/.31);
        const cheer=rise*(1-phaseAt(age,.56,1.18));
        const step=.54+.27*sway;
        const scale=1-.57*hide*(1-rise)+.055*bounce;
        // Two raises both arms and skips on one foot, as in the original loop.
        pose(2,0,-85*hide*(1-rise)-115*bounce,115,-.048+.037*bob-.09*bounce,sway*.7,
          1-hide+rise,scale,[1.77+.14*sway+.42*cheer,-2.08+.19*bob-.21*cheer,.28*cheer,-step-.45*cheer]);
        const returning=phaseAt(age,1.06,1.38);
        const fade=1-phaseAt(age,.015,.16);
        const plus=1-phaseAt(age,-.72,-.32)+phaseAt(age,1.15,1.52);
        if(plus>.001){
          c.save();c.globalAlpha*=plus;glyph(c,'+',0,-508,.84*(.55+.45*plus));c.restore();
        }
        for(const side of [-1,1]){
          const back=phaseAt(age,side<0?1.06:1.19,side<0?1.41:1.54);
          const q=coming*(1-returning);
          const travel=1-q;
          const floating=Math.sin(theta*5+side*.99);
          const x=side*(mix(153,51,q)+31*jump(q));
          const y=mix(-391+floating*21,-92,q)-55*jump(q)+40*(1-back)*(1-fade);
          const tilt=side*(.167*travel-.1*q)+.055*floating;
          pose(side<0?0:1,x,y,120,tilt,-side*.69,fade+back,
            mix(1,.89,q)*(.54+.46*(fade+back)),[null,null,.13+q*.32,-.12-q*.34]);
        }
        glitter(c,0,-211,141,age+.035);
      }
      function shapeStage(age){
        const falling=phaseAt(age,-.59,0),out=phaseAt(age,2.05,2.64);
        const ready=phaseAt(age,.02,.065),back=phaseAt(age,2.01,2.055);
        const green=ready-back;
        const jump4=jump((age-.048)/.69)+.18*jump((age-.738)/.28);
        const contact=falling-out;
        if(green<.999){
          c.save();c.globalAlpha*=1-green;
          B.assembled(c,three,[0,1,2],time,quiet,0);
          c.save();B.rounded(c,6,three.top+4,136,137,20);
          c.fillStyle='#ffffff66';c.fill();c.setLineDash([19,13]);c.strokeStyle='#fff';c.lineWidth=8;c.stroke();c.restore();
          const hint=1-phaseAt(contact,0,.34);
          if(hint>0){
            c.save();c.globalAlpha*=hint;c.translate(76,three.top+46-bob*10);
            c.strokeStyle=c.fillStyle='#913afb';c.lineWidth=11;c.lineCap=c.lineJoin='round';
            c.beginPath();c.moveTo(-19,15);c.lineTo(0,34);c.lineTo(19,15);c.stroke();
            for(let j=0;j<4;j++){c.beginPath();c.arc(j*j*2,-j*15,5.2,0,2*Math.PI);c.fill()}
            c.restore();
          }
          const arc=jump(contact);
          pose(3,mix(123,74,contact)+42*arc,mix(-398-22*bob,-209,contact)-50*arc,121,
            mix(.14-.065*bob,-.03,contact),-.79,1,1-.27*contact);
          c.restore();
        }
        if(green>.001){
          pose(5,0,-94*jump4,143,-.035*bob-.083*jump4,-.5*sway,green,
            1+.064*jump4,[.12+bob*.16+.34*jump4,.055*bob,.08+.2*jump4,-.12-.63*jump4]);
        }
        glitter(c,76,-295,116,age+.046);
        glitter(c,2,-221,161,age-.085);
        glitter(c,76,-295,111,age-1.96,true);
      }
      function additionStage(age){
        // Countable cubes travel out of their two cards. The orange pair
        // forms the base, then the L unfolds and lands one cube at a time.
        const hide=phaseAt(age,-1.20,-.86),pop=phaseAt(age,.016,.19);
        const lift=jump((age-.05)/.63)+.19*jump((age-.68)/.30);
        const reveal=phaseAt(age,.93,1.35),fade=1-phaseAt(age,-.01,.14);
        const glass=1-phaseAt(age,-.92,-.56)+phaseAt(age,.85,1.20);
        const emphasis=jump((age+1.28)/.40);
        const spot=-18;
        pose(4,spot,-66*lift-67*hide*(1-pop),74,.041*sway-.093*lift,.65*Math.sin(theta*3),
          1-hide+pop,1-.53*hide*(1-pop)+.045*lift,
          [-.07+.09*bob+.78*lift,-.09+.14*bob-.22*lift+.14*Math.sin(theta*19)*lift,.24*lift,-.51*lift]);
        if(glass>0){
          c.save();c.globalAlpha*=glass;c.translate(0,-596-6*sway);c.rotate(-.07+.06*sway+.18*emphasis);
          glyph(c,'+',0,0,glass*(1.01+.14*emphasis));c.restore();
        }
        if(fade+reveal>0)cards.forEach((cells,group)=>{
          const side=group?1:-1;
          const wobble=Math.sin(theta*4+side*.75);
          const cx=side*(163-12*emphasis),cy=-595+10*wobble-21*emphasis;
          const angle=side*(.128+.04*wobble-.07*emphasis);
          if(glass>0){
            c.save();c.globalAlpha*=glass;c.translate(cx,cy);c.rotate(angle);
            B.rounded(c,-88,-88,176,176,35);
            c.fillStyle=grad(c,-88,88,'#ffffffb8','#ffffff62');
            c.shadowColor='#1e9fa338';c.shadowBlur=9;c.shadowOffsetY=6;c.fill();
            c.shadowColor='transparent';c.lineWidth=9;c.strokeStyle='#fff';c.stroke();c.restore();
          }
          cells.forEach(([dx,dy],i)=>{
            const row=group?[4,2,3][i]:1-i;
            // Keep the stack together under the burst until all five cubes fade.
            const q=phaseAt(age,-1.04+.085*row,-.47+.09*row)*(1-phaseAt(age,.19,.70));
            const back=phaseAt(age,.93+.047*row,1.22+.047*row);
            const alpha=fade+back;
            if(alpha<=.001)return;
            const x=cx+dx*Math.cos(angle)-dy*Math.sin(angle),y=cy+dy*Math.cos(angle)+dx*Math.sin(angle);
            const arc=jump(q),scale=mix(66,74,q)*(fade>0?1:.6+.4*alpha);
            c.save();c.globalAlpha*=alpha;
            c.translate(mix(x,spot,q)+side*(39+row*7)*arc,mix(y,-77-74*row,q*q)-arc*24+20*(1-alpha)*(1-q));
            c.rotate(angle*(1-q)+side*.20*arc);c.scale(scale,scale);
            c.fillStyle=group?'#ebac16':'#e47712';
            B.rounded(c,-.50,-.445,1,1,.12);c.fill();
            BlockCast.tile(c,-.5,-.525,group?'#ffda18':'#ff9524');c.restore();
          });
        });
        glitter(c,spot,-207,162,age);
        if(age>0&&age<.55){
          for(let j=0;j<5;j++){
            const q=(age-.045*j)/.34;if(q<0||q>=1)continue;
            c.save();c.globalAlpha*=Math.sin(q*Math.PI);
            B.star(c,spot+(j%2?-1:1)*(39+40*q),-76-j*74-68*lift,22*(1-.7*q));c.restore();
          }
        }
      }
      v.items.forEach(({cx,floor},i)=>{
        c.save();c.translate(cx,floor);c.scale(v.k,v.k);
        if(i===0)freeStage(clock-2.04);
        else if(i===1)shapeStage(clock-5.55);
        else additionStage(clock-9.04);
        marks[i].forEach(([x,y,r],j)=>{
          const m=quiet?1:1+.13*Math.sin(theta*5+j*2+i);
          B.star(c,x,y,m*r,j<2);
          if(j<2){c.lineWidth=3;c.strokeStyle='#fff';c.stroke()}
        });
        c.restore();
      });
    }
    function loop(now){
      frame=0;
      if(!quiet&&!document.hidden){
        if(!then||now-then>=30){const dt=then?Math.min(now-then,100):0;then=now;t+=dt;paint(dt)}
        frame=requestAnimationFrame(loop);
      }
    }
    function stop(){cancelAnimationFrame(frame);frame=0;then=0}
    function play(reduced){stop();quiet=reduced;if(quiet)paint(0);else loop(performance.now())}
    return {resize,play,stop,rewind(){t=0}};
  }
  return {createScene,homeLayout,homes};
})();


// Only the home screen plays a loop. Both menus map the illustrated targets
// to native buttons in the same coordinate system as the artwork.
const PlayScreens=(()=>{
  'use strict';
  function layout(w,h,page){
    if(page==='home')return SumGarden.homeLayout(w,h);
    const width=1366,height=1024;
    let k=Math.min(w/width,h/height);
    const key=h>=w?Math.max(48,Math.min(70,w*.13)):Math.max(44,100*k);
    if(h>w)k=Math.min((w-32)/1107,(h-2*(key+Math.max(14,w*.056)))/902);
    else k=Math.min(k,(w-2*(key+20))/1107);
    const x=(w-width*k)/2,y=(h-height*k)/2;
    const box=(a,b,c,d)=>({x:x+a*k,y:y+b*k,w:c*k,h:d*k});
    const items=Array.from({length:9},(_,i)=>({
      ...box(129.5+(i%3)*378,61+Math.floor(i/3)*308,351,280),
      n:i+2,route:'learn-'+(i+2),label:'数字 '+(i+2)
    }));
    const left=Math.max(10,Math.min(24*k,items[0].x-key-8));
    const bottom=Math.max(10,57*k);
    return {x,y,w:width*k,h:height*k,items,key,left,bottom,top:Math.max(10,50*k)};
  }
  const boxes=(w,h,page)=>layout(w,h,page).items;
  function menu(stage,surface,options,go,progress){
    const art=document.getElementById('mode-stage');
    const gallery=SumGarden.homes(art);
    const tiles=document.getElementById('level-tiles');
    let page=null,buttons=[];
    function pause(){gallery.stop()}
    function playback(reduce){if(page==='home')gallery.play(reduce)}
    function hide(){
      page=null;pause();
      options.replaceChildren();buttons=[];
      surface.hidden=options.hidden=true;
    }
    function resize(){
      if(!page||!stage.clientWidth||!stage.clientHeight)return;
      const m=layout(stage.clientWidth,stage.clientHeight,page);
      const position=(el,b)=>Object.assign(el.style,{
        left:b.x+'px',top:b.y+'px',width:b.w+'px',height:b.h+'px'
      });
      position(surface,m);
      if(page==='home')gallery.resize(m);
      m.items.forEach((item,i)=>position(buttons[i],item));
      for(const key of ['key','left','top','bottom'])stage.style.setProperty('--menu-'+key,m[key]+'px');
    }
    function show(route){
      page=route;
      const home=route==='home';
      surface.hidden=options.hidden=false;
      if(home)gallery.rewind();
      art.hidden=!home;tiles.hidden=home;
      options.setAttribute('aria-label',home?'选择玩法':'选择数字');
      const items=boxes(stage.clientWidth||1366,stage.clientHeight||1024,route);
      buttons=items.map(item=>{
        const button=document.createElement('button');
        const complete=item.n&&progress(item.n)>=BlockLessons.levels[item.n].length;
        button.type='button';button.dataset.page=item.route;
        button.setAttribute('aria-label',item.label+(complete?'，已通关':''));
        if(complete)button.classList.add('passed');
        button.onclick=()=>go(item.route);
        return button;
      });
      options.replaceChildren(...buttons);
      resize();
    }
    return {show,hide,resize,pause,playback};
  }
  function start(free){
    const get=id=>document.getElementById(id),stage=get('stage'),back=get('change-mode');
    const canvas=get('lesson'),surface=get('menu-surface'),options=get('screen-options');
    const lessonLabel=canvas.getAttribute('aria-label');
    const reduced=matchMedia('(prefers-reduced-motion:reduce)');
    let page,scene,frame=0,last=null,suspended=false;
    const passed={};
    function progress(n){
      if(passed[n]===undefined){
        let count=0;
        try{count=Number(localStorage.getItem('blocks-lesson-'+n))}catch{}
        passed[n]=Number.isInteger(count)&&count>=0&&count<=BlockLessons.levels[n].length?count:0;
      }
      return passed[n];
    }
    function save(n,i){
      passed[n]=Math.max(i,progress(n));
      try{localStorage.setItem('blocks-lesson-'+n,String(passed[n]))}catch{}
    }
    function go(to){
      if(to===page)return;
      location.hash=to;
      renderRoute();
    }
    const choice=menu(stage,surface,options,go,progress);
    function renderRoute(){
      const hash=location.hash.replace(/^#/,'');
      const n=Number(/^learn-([2-9]|10)$/.exec(hash)?.[1]);
      const next=n||hash==='free'||hash==='numbers'||hash==='addition'?hash:'home';
      if(page===next)return;
      if(frame)cancelAnimationFrame(frame);
      frame=0;last=null;
      if(scene){scene.destroy();scene=null}
      if(page==='free')free.leaveFree();
      if(page==='home'||page==='numbers')choice.hide();
      const before=page;page=next;
      const isFree=page==='free',isHome=page==='home',isMenu=isHome||page==='numbers';
      const isSum=next==='addition';
      const label=isSum?'加法模式':isHome?'数字积木':isFree?'自由模式':n?'分解模式 · 数字 '+n:'分解模式';
      document.title=label+' · 三又木';stage.setAttribute('aria-label',label);
      stage.classList.toggle('learning',!isFree);
      stage.classList.toggle('choosing',isMenu);
      stage.dataset.page=page;
      if(isHome||before==='home')drawMeadow();
      back.hidden=isHome;back.title=n?'返回数字选择':'返回首页';
      back.setAttribute('aria-label',back.title);
      back.onclick=()=>go(n?'numbers':'home');
      canvas.hidden=!n&&!isSum;
      if(!isSum)canvas.setAttribute('aria-label',lessonLabel);
      get('reset').disabled=false;surface.hidden=options.hidden=!isMenu;
      get('replay').hidden=true;
      get('add').querySelector('use').setAttribute('href',n?'#learn-one-icon':'#one-icon');
      get('split').setAttribute('aria-label',n?'撤回上一步':'拆开积木');
      get('reset').setAttribute('aria-label',n||isSum?'重玩本轮':'重新开始');
      get('reset').title=n||isSum?'重玩本轮':'重新开始';
      PlaygroundAudio.stop();
      if(isFree)free.enterFree();
      else if(isMenu){
        choice.show(page);
        get('tip').textContent=isHome?'选择自由模式、分解模式或加法模式':'选择数字 2 到 10';
        if(before)PlaygroundAudio.effect('on');
      }else if(isSum){
        scene=SumGarden.createScene(canvas,before==='home');
        if(before)PlaygroundAudio.effect('on');
      }else{
        const level=BlockLessons.forNumber(n);
        const i=progress(n);
        scene=level.createScene(canvas,i===level.shapes.length?0:i,index=>save(n,index));
        if(before)PlaygroundAudio.pick(n);
      }
      if(!isFree)refresh();
    }
    function tick(now){
      frame=0;
      if(!scene||document.hidden||suspended)return;
      const delta=last===null?0:page==='addition'?Math.max(0,now-last):Math.min(100,now-last);
      last=now;
      const nextNumber=scene.draw(delta);
      if(nextNumber){
        // Let hashchange retire this scene and start exactly one new frame loop.
        location.replace('#learn-'+nextNumber);
        return;
      }
      frame=requestAnimationFrame(tick);
    }
    function refresh(){
      if(frame)cancelAnimationFrame(frame);
      frame=0;last=null;
      if(suspended||document.hidden)return;
      if(scene)tick(performance.now());
      else choice.playback(reduced.matches);
    }
    function suspend(){
      suspended=true;choice.pause();
      scene?.cancel();
      if(frame)cancelAnimationFrame(frame);
      frame=0;last=null;
    }
    function resume(){suspended=false;refresh()}
    new ResizeObserver(()=>{
      if(!page||page==='free')return;
      if(scene){scene.resize();refresh()}
      else choice.resize();
    }).observe(stage);
    window.addEventListener('blur',suspend);
    window.addEventListener('focus',resume);
    window.addEventListener('pagehide',suspend);
    window.addEventListener('pageshow',resume);
    document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume());
    window.addEventListener('hashchange',renderRoute);
    reduced.addEventListener('change',refresh);
    renderRoute();
  }
  return {start,boxes,layout};
})();
