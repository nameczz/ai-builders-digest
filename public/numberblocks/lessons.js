// Columns in a row share an edge, dots leave a cell empty. The order of
// each mask is only a keyboard path. Every empty square accepts a drop.
const BlockLessons = (() => {
  'use strict';
  // Mid-tone samples from the single-column reference artwork. Positions
  // are read from top to bottom, left to right, regardless of drop order.
  const rainbow=['#a273ab','#534597','#6fc9ed','#68b42d','#eee52b','#f38e1b','#e51e1c'];
  const grays=['#909395','#a9aeae','#c5cac8'];
  const palette=['','#ec2228','#fe9325','#ffda19','#41d003','#2aacc7','#592bc1',rainbow[0],'#d93f9c',grays[0],'#eef3f1'];
  function colorAt(n,i){
    if(n===7)return rainbow[i];
    if(n===9)return grays[Math.floor(i/3)];
    return palette[n];
  }
  const masks={
    2:['1/1','11'],
    4:['11/11','1111','1/1/1/1','1./1./11','111/.1.','.11/11.'],
    5:['11111','11./111','1../1../111','111/.1./.1.','1.1/111','.1./111/.1.'],
    6:['.1./111/.1./.1.','11/11/11','111111','1../11./111','.11./1111','1..1/1111'],
    7:['111/1.1/1.1','111./1111','.1./111/111','.11/111/11.','1.../1.../1.../1111','11./11./111'],
    8:['1..1/1111/1..1','1.1/1.1/111/.1.','.11/111/111','.11./.11./1111','1111./.1111','111/1.1/111'],
    9:['111/111/111','1111./11111','11../111./1111','..1../.111./11111','1111/.1../1111','..1../..1../11111/..1../..1..'],
    10:['..1../.111./11111/..1..','11/11/11/11/11','1.1.1/11111/1...1','111./1111/.111','1111/.11./1111','1.../11../111./1111']
  };
  const levels={
    3:[
      [[0,0],[0,1],[0,2]], [[0,0],[1,0],[2,0]],
      [[0,0],[0,1],[1,1]], [[1,0],[1,1],[0,1]],
      [[0,1],[0,0],[1,0]], [[1,1],[1,0],[0,0]]
    ]
  };
  for(const [n,list] of Object.entries(masks)){
    levels[n]=list.map(mask=>mask.split('/').flatMap((row,y)=>
      [...row].flatMap((v,x)=>v==='1'?[[x,y]]:[])));
  }
  const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v));
  const mix=(a,b,p)=>a+(b-a)*p;
  const smooth=v=>clamp(v)**2*(3-2*clamp(v));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const times={fall:800,land:1310,next:2300,split:2800,play:3600};
  const glass='#ffffff61';
  const legHeight=[0,.44,.46,.50,.41,.43,.41,.40,.40,.38,.38];
  function bounds(cells){
    const xs=cells.map(c=>c[0]),ys=cells.map(c=>c[1]);
    const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
    return {l,r,t,b,cols:r-l+1,rows:b-t+1};
  }
  // Recompute components on both drop and undo. Reaching the same set of
  // cells via a different order always gives the same characters.
  function components(view,filled){
    const pending=new Set([...filled].sort((a,b)=>a-b)),result=[];
    for(const start of pending){
      const group=[start];pending.delete(start);
      for(const i of group){
        const [x,y]=view.cells[i];
        for(const j of pending){
          const [a,b]=view.cells[j];
          if(Math.abs(x-a)+Math.abs(y-b)===1){pending.delete(j);group.push(j)}
        }
      }
      result.push(group);
    }
    return result;
  }
  function rounded(c,x,y,w,h,r){
    r=Math.min(r,w/2,h/2);
    c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);
    c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
  }
  function grid(c,v,filled,hover,fade=1){
    const s=v.s,line=Math.max(3,s*.052);
    c.save();c.globalAlpha*=fade;
    v.targets.forEach(({x,y},i)=>{
      const hot=i===hover,placed=filled.includes(i);
      const side=placed?s+line:s;
      rounded(c,x-side/2,y-side/2,side,side,s*.094);
      c.fillStyle=hot?'#ffed988f':glass;
      c.shadowColor=hot?'#ffb50d':'#448a992b';c.shadowBlur=hot?line*2:line;c.shadowOffsetY=hot?0:line*.45;
      c.fill();c.strokeStyle='#fff';c.lineWidth=line;c.stroke();c.shadowColor='transparent';
      if(hot){
        c.lineWidth=line*.52;c.strokeStyle='#ffd359';c.stroke();
      }
    });
    c.restore();
  }
  function shadow(c,x,y,width,opacity=1){
    c.save();c.globalAlpha*=opacity;c.translate(x,y);c.scale(width,width*.125);
    const shade=c.createRadialGradient(0,0,0,0,0,.5);
    shade.addColorStop(0,'#3d702b60');shade.addColorStop(.72,'#466d3435');shade.addColorStop(1,'#466d3400');
    c.fillStyle=shade;c.fillRect(-.5,-.5,1,1);c.restore();
  }
  function star(c,x,y,r,five=false){
    c.save();c.translate(x,y);c.beginPath();
    const count=five?5:4;
    for(let i=0;i<count*2;i++){
      const a=i*Math.PI/count-Math.PI/2,d=i%2?r*(five ? .52 : .3):r;
      c.lineTo(Math.cos(a)*d,Math.sin(a)*d);
    }
    c.closePath();c.lineJoin='round';
    if(five){
      const color=c.createLinearGradient(0,-r,0,r);
      color.addColorStop(0,'#fff59a');color.addColorStop(.5,'#ffdc37');color.addColorStop(1,'#ffaf15');
      c.fillStyle=color;c.strokeStyle='#ffbe28';c.lineWidth=r*.13;c.stroke();
    }else c.fillStyle='#fff';
    c.fill();c.restore();
  }
  // Particle coordinates follow the character, in units of a single cube.
  function rays(c,x,y,s,p,amount=12,big=false){
    if(p<0||p>=1)return;
    const palette=['#f9629f','#33d3f3','#ffb527','#ab7cff','#48d5aa'];
    c.save();c.globalAlpha*=clamp(p*10)*clamp((1-p)*3);
    for(let i=0;i<amount;i++){
      const a=i*2.39996-.5;
      const far=(big?1.08:.34)+(big?1.8:.95)*(1-(1-p)**3)*(.6+.45*Math.abs(Math.sin(i*24)));
      const xx=x+s*far*Math.cos(a),yy=y+s*(far*Math.sin(a)*.8+(big ? .77 : .34)*p*p);
      c.save();c.translate(xx,yy);c.rotate(a+p*3);
      if(i%3===0)star(c,0,0,s*(big ? .16 : .105),true);
      else if(i%3===1)star(c,0,0,s*(big ? .105 : .077));
      else {c.fillStyle=palette[i%palette.length];rounded(c,-s*.034,-s*.08,s*.068,s*.16,s*.023);c.fill()}
      c.restore();
    }
    c.restore();
  }

  // Keep only the numeral from the original atlas. All lesson faces and
  // body squares use the same coordinate system, including Two and Three.
  function face(c,g,t,reduced,menu){
    const n=g.sprite.n;
    BlockCast.tile(c,0,0,palette[n]);
    if(!menu){
      const [sx,sy,w,,dx]=g.sprite.parts[0];
      const [left,top,side,height]=n===2?[37,119,175,99]:[72,240,239,142];
      c.save();c.scale(1/side,1/side);
      c.drawImage(g.image,sx,sy,w,height,dx-left,-top,w,height);
      c.restore();
    }
    BlockCast.face(c,g,.5,.5,1,t,reduced);
  }
  // Paint complete limbs behind the front squares. Only the source rectangle
  // uses the atlas resolution factor (One's atlas is stored at half size).
  function limb(c,g,id,x,y,angle,scale=1){
    const {parts,anchors,scale:k,unit}=g.sprite;
    const [sx,sy,w,h,dx,dy]=parts[id+1],[px,py]=anchors[id],u=scale/unit;
    c.save();c.translate(x,y);c.rotate(angle);
    c.drawImage(g.image,sx*k,sy*k,w*k,h*k,(dx-px)*u,(dy-py)*u,w*u,h*u);
    c.restore();
  }
  function leg(c,g,i,x,bottom,angle=0){
    const {parts,anchors,n,unit}=g.sprite;
    const part=parts[i+3],ankle=(part[5]+part[3]-anchors[i+2][1])/unit;
    limb(c,g,i+2,x,bottom+legHeight[n]-ankle,angle);
  }
  function assembled(c,v,indices,t,reduced,cheer=0){
    const n=indices.length,g=NumberPuppets.geometry(n);
    const cells=indices.map(i=>v.cells[i]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
    const box=bounds(cells);
    if(n>=4){
      c.save();c.translate(v.left,v.top);c.scale(v.s,v.s);
      BlockCast.draw(c,cells,t,reduced,cheer);
      c.restore();return;
    }
    let head=cells[0];
    // Keep the glasses clear of the open slot and the crown on the tall column.
    if(n===2&&cells[0][1]===cells[1][1]&&v.cells.some(([x,y])=>x===head[0]&&y<head[1]))head=cells[1];
    if(n===3&&box.cols===3)head=cells[1];
    if(n===3&&box.rows===2&&cells[1][1]===0)head=cells.find(([x])=>x===cells[2][0]);
    const torso=cells.filter(p=>p!==head).sort((a,b)=>Math.abs(a[0]-head[0])-Math.abs(b[0]-head[0]));
    c.save();c.translate(v.left,v.top);c.scale(v.s,v.s);
    const bottom=cells.at(-1)[1],base=cells.filter(p=>p[1]===bottom);
    const cols=cells.map(p=>p[0]);
    for(let i=0;i<2;i++){
      const sign=i?1:-1,col=i?Math.max(...cols):Math.min(...cols);
      const row=n===3&&box.rows===3?1:Math.max(...cells.filter(p=>p[0]===col).map(p=>p[1]));
      // Raise the arm over an unfilled neighbouring square rather than
      // covering the next landing spot.
      const beside=n===2&&v.cells.some(([x,y],j)=>!indices.includes(j)&&x===col+sign&&y===row);
      const raise=beside?1.86:.10+cheer*1.68;
      const swing=reduced?0:Math.sin(t*(cheer?9:3)+i)*(.062+.06*cheer);
      limb(c,g,i,col+(i ? .95 : .05),row+.22,-sign*raise+swing,.91);
      const foot=base.length===1?base[0][0]+.5+sign*.19:base[i?base.length-1:0][0]+.5;
      leg(c,g,i,foot,bottom+1);
    }
    torso.forEach(([x,y],i)=>BlockCast.tile(c,x,y,palette[n],n===3&&i===0));
    c.translate(...head);face(c,g,t,reduced,v.menu);
    c.restore();
  }
  // One is angled in the free-play atlas. Give the lesson a square front
  // with a centred eye, using the existing smile and moving pupil textures.
  function frontOfOne(){
    const g=NumberPuppets.geometry(1),k=g.sprite.scale;
    const tile=document.createElement('canvas');
    tile.width=tile.height=440;
    const c=tile.getContext('2d');
    function gradient(height,stops){
      const fill=c.createLinearGradient(0,0,0,height);
      for(const [offset,color] of stops)fill.addColorStop(offset,color);
      return fill;
    }
    rounded(c,0,0,440,440,23);
    c.fillStyle=gradient(440,[[0,'#ff6463'],[.05,'#f42c32'],[.93,'#cf0f19'],[1,'#a70e15']]);
    c.fill();
    rounded(c,7,7,426,423,19);
    c.fillStyle=gradient(440,[[0,'#ff262e'],[.66,'#ec111d'],[1,'#de101b']]);
    c.fill();

    // Mask the smile in sprite coordinates, then level the two corners.
    const [sx,sy,,,x,y]=g.sprite.parts[0];
    c.save();c.translate(220,348);c.rotate(-.17);c.scale(.95,.95);c.translate(-399,-599);
    c.clip(new Path2D('M299 539 Q299 505 333 516 Q391 553 474 550 Q510 549 496 587 C482 645 449 690 378 673 Q299 660 299 539Z'));
    c.drawImage(g.image,(sx+288-x)*k,(sy+505-y)*k,224*k,186*k,288,505,224,186);c.restore();

    const rim=c.createRadialGradient(204,129,70,220,155,136);
    rim.addColorStop(0,'#80151e');rim.addColorStop(.53,'#aa2428');rim.addColorStop(.90,'#94181d');rim.addColorStop(1,'#7f151a');
    c.beginPath();c.arc(220,155,135,0,Math.PI*2);
    c.shadowColor='#79020c99';c.shadowBlur=10;c.shadowOffsetY=7;c.fillStyle=rim;c.fill();
    c.shadowColor='transparent';
    const shine=c.createRadialGradient(142,82,1,142,82,72);
    shine.addColorStop(0,'#ffffff43');shine.addColorStop(1,'#ffffff00');
    c.fillStyle=shine;c.fill();
    return tile;
  }
  function one(c,tile,center,s,t,look,reduced,{hot=false,scale=1,held=null,peer=null}={}){
    const g=NumberPuppets.geometry(1),k=g.sprite.scale;
    const [sx,sy,w,h]=g.sprite.parts[g.eyes[0].pupil];
    const size=s*scale;
    c.save();c.translate(center.x,center.y);c.scale(size,size);
    const swing=reduced?0:Math.sin(3.15*t)*.10;
    const wave=reduced||held?0:.42*Math.max(0,Math.sin(1.21*t))**5;
    const lift=held&&!reduced ? .34 : 0;
    const sway=lift*(held?.speed||0);
    // Limit the arm swing at high drag speeds so both hands stay visible.
    let left=clamp(swing+lift-sway,-.32,.62);
    let right=clamp(.46+swing-wave-lift+sway,-.20,.76);
    // With two separate Ones, keep the remaining slot clear. The upper
    // One tucks its feet in and the lower One keeps its inner arm low.
    const above=peer&&center.y<peer.y;
    if(peer&&peer.x<center.x)left=(above ? .55 : -1.50)+swing*.4;
    if(peer&&peer.x>center.x)right=(above ? -.14 : 2.02)+swing*.4;
    limb(c,g,0,-.413,-.065,left);
    limb(c,g,1,.423,-.065,right,1.12);
    const bottom=above ? .36 : .5;
    const kick=above ? .22 : lift*(.52+Math.sin(t*9)*.33);
    leg(c,g,0,-.17,bottom,sway+kick);
    leg(c,g,1,.17,bottom,sway-kick);
    const underGap=peer&&center.y>peer.y&&center.x===peer.x;
    c.beginPath();c.moveTo(0,underGap ? -.84 : -.97);c.lineTo(0,-.615);
    c.lineWidth=.083;c.lineCap='round';c.strokeStyle='#080808';c.stroke();
    c.scale(1/440,1/440);
    if(hot){
      rounded(c,-229,-229,458,458,32);
      c.shadowColor='#ffb31c';c.shadowBlur=Math.max(8,s*.11);
      c.fillStyle='#fff';c.fill();c.shadowColor='transparent';
    }
    c.drawImage(tile,-220,-220,440,440);
    if(hot){
      rounded(c,-220,-220,440,440,23);c.fillStyle='#fff3ce38';c.fill();
    }
    const gaze=reduced?0:clamp(.64*look+.33*Math.sin(1.9*t),-1,1);
    const blink=reduced?0:clamp(1-Math.abs(t%4.4-2.72)/.115);
    // Close the aperture around the pupil without flattening the pupil itself.
    c.translate(0,-65);c.beginPath();c.ellipse(0,0,98,98*(1-blink*.988),0,0,Math.PI*2);
    c.fillStyle='#fff';c.fill();c.clip();
    const pupilScale=122/h;
    c.drawImage(g.image,sx*k,sy*k,w*k,h*k,32*gaze-w*pupilScale/2,-50,w*pupilScale,h*pupilScale);
    c.restore();
  }
  function forNumber(goal){
    const nextNumber=levels[goal+1]?goal+1:null;
    const shapes=levels[goal],sizes=shapes.map(bounds);
    const slots=Array.from({length:goal},(_,i)=>i);
    function stripLayout(w,h){
      const sum=sizes.reduce((a,p)=>a+p.cols,0),rows=Math.max(...sizes.map(p=>p.rows));
      const per=sum+1.42*(shapes.length-1);
      const unit=Math.min(w*.64/per,h*.106/rows,h*.034,Math.max(13,h*.026));
      const gap=unit*1.42;
      const y=Math.max(h*.079,unit*(rows/2+.62));
      let left=(w-unit*per)/2;
      const tiles=sizes.map(({cols,rows})=>{
        const origin={left,top:y-rows*unit/2};
        left+=cols*unit+gap;
        return origin;
      });
      return {tiles,unit,bottom:y+.5*rows*unit};
    }
    function layout(w,h,index){
      const cells=shapes[index],{cols,rows}=sizes[index],strip=stripLayout(w,h);
      const portrait=h>=w,stack=portrait&&goal>=6&&w/goal<57;
      const floor=h*(portrait ? .70 : 845/960);
      const perRow=stack?Math.ceil(goal/2):goal;
      // Clear both tools on the left and the single column on the right.
      const key=Math.max(44,Math.min(.0732064*w,.09766*h));
      const padL=portrait?w*.035:.031*w+2*key+.0135*h;
      const padR=portrait?w*.035:.035*w+key;
      const available=w-padL-padR;
      const maxWidth=portrait?w*.798:Math.min(w*.798,w-2*padR);
      // Wide flat figures land at the same height as the buttons. Keep
      // space for their raised hands as well as the outermost feet.
      const span=portrait?maxWidth/cols:Math.min(maxWidth/(cols+1.76),(w-2*padL)/(cols-.46));
      const s=Math.min(w*.14,h*.142,span,(floor-strip.bottom)/(rows+3.72+(stack?2.08:0)));
      // The tray can use smaller Ones than the template. This keeps ten
      // individually draggable on a single landscape row without tiny targets.
      const u=Math.min(s,available/(perRow*1.91));
      const step=Math.min(w*(portrait ? .27 : .226),1.99*u,(available-1.82*u)/(perRow-1));
      const left=(w-cols*s)/2;
      const top=clamp(floor*.467-rows*s/2,strip.bottom+s*1.18,floor-rows*s-2.06*u-.48*s-(stack?2.08*u:0));
      const home=slots.map(i=>{
        const row=stack&&i>=perRow?1:0,len=row?goal-perRow:perRow;
        const half=(len-1)*step/2+.91*u;
        const cx=clamp(w/2,padL+half,w-padR-half);
        return {x:cx+(i-row*perRow-(len-1)/2)*step,y:floor-(.5+legHeight[1]+row*2.08)*u};
      });
      const targets=cells.map(([x,y])=>({x:left+(x+.5)*s,y:top+(y+.5)*s}));
      return {goal,w,h,index,s,u,floor,top,left,cols,rows,home,targets,cells,strip};
    }
    // Placement is independent of the character shown in the occupied cells.
    function empty(filled,i){
      return Number.isInteger(i)&&i>=0&&i<goal&&!filled.includes(i);
    }
    function targetAt(view,filled,point){
      const d=view.targets.map(p=>dist(p,point));
      const i=d.indexOf(Math.min(...d));
      return empty(filled,i)&&d[i]<=Math.max(Math.min(29,view.s*.9),view.s*.77)?i:-1;
    }
    function round(index=0){
      return {index,filled:[],loose:slots.map(()=>true),history:[],win:null,finished:false};
    }
    function place(state,who,cell){
      if(state.win!==null||!state.loose[who]||!empty(state.filled,cell))return false;
      state.history.push({who,cell});
      state.loose[who]=false;
      state.filled.push(cell);
      if(state.filled.length===goal)state.win=0;
      return true;
    }
    function replenish(state){
      if(state.win!==null)return -1;
      const who=state.loose.indexOf(false);
      if(who!==-1){state.history.push({who,cell:-1});state.loose[who]=true}
      return who;
    }
    function undo(state){
      if(state.win!==null||!state.history.length)return null;
      const action=state.history.pop();
      state.loose[action.who]=action.cell!==-1;
      if(action.cell!==-1)state.filled.pop();
      return action;
    }
    function advance(state,dt){
      if(state.win===null||state.finished)return;
      const before=state.win;
      state.win+=dt;
      if(state.index===shapes.length-1){
        const end=nextNumber?times.play:times.next+450;
        if(state.win>=end){state.finished=true;return 'finish'}
      }else{
        if(state.win>=times.play){Object.assign(state,round(state.index+1));return 'ready'}
        if(before<times.split&&state.win>=times.split)return 'split';
      }
      if(before<times.land&&state.win>=times.land)return 'land';
    }

    function progress(c,v,state){
      const {tiles,unit}=v.strip;
      const complete=state.index+Number(state.win!==null);
      c.save();
      c.lineWidth=clamp(unit*.095,Math.min(1.45,unit*.20),3.6);
      c.strokeStyle='#fff';
      for(const [i,{left,top}] of tiles.entries()){
        c.strokeStyle=i<complete&&goal===10?'#ee3542':'#fff';
        for(const [j,[x,y]] of shapes[i].entries()){
          c.fillStyle=i<complete?colorAt(goal,j):glass;
          rounded(c,left+x*unit,top+y*unit,unit,unit,unit*.135);
          c.fill();c.stroke();
        }
      }
      c.restore();
    }
    function createScene(canvas,index=0,onComplete=()=>{}){
      const c=canvas.getContext('2d');
      const state=round(index),reduced=matchMedia('(prefers-reduced-motion:reduce)');
      const get=id=>document.getElementById(id);
      const add=get('add'),split=get('split'),replay=get('replay');
      const tile=frontOfOne();
      const flights=new Map();
      let v,drag=null,hover=-1,selected=-1,clock=0,flash=null,keys=-1;
      function controls(){
        const busy=state.win!==null||!!drag;
        add.disabled=busy||state.loose.every(Boolean);
        split.disabled=busy||!state.history.length;
        replay.hidden=!state.finished;
        get('tip').textContent=state.finished?'拼好了！点中间的箭头再玩一次。':
          '第 '+(state.index+1)+' 种，共 '+shapes.length+' 种。已放 '+state.filled.length+' 块。';
      }
      function resize(){
        cancel();
        const w=canvas.clientWidth,h=canvas.clientHeight;
        if(!w||!h)return;
        const dpr=Math.min(window.devicePixelRatio||1,2);
        canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
        c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
        v=layout(w,h,state.index);flights.clear();flash=null;
      }
      function reset(){
        cancel();PlaygroundAudio.stop();
        Object.assign(state,round(state.finished?0:state.index));
        flights.clear();flash=null;keys=-1;selected=-1;
        v=layout(v.w,v.h,state.index);controls();PlaygroundAudio.effect('on');
      }
      function fly(who,from,kind){
        if(!reduced.matches)flights.set(who,{from,kind,start:clock});
      }
      function position(i){
        const f=flights.get(i),end=v.home[i];
        if(!f)return end;
        const p=clamp((clock-f.start)/(f.kind==='undo'?450:300));
        if(p>=1){flights.delete(i);return end}
        return {x:mix(f.from.x,end.x,smooth(p)),y:mix(f.from.y,end.y,p*p)-v.s*.24*Math.sin(p*Math.PI)};
      }
      function put(i,cell){
        if(!place(state,i,cell))return;
        flights.delete(i);keys=-1;selected=-1;
        flash={cell,start:clock};
        controls();
        const group=components(v,state.filled).find(indices=>indices.includes(cell));
        PlaygroundAudio.count(group.length,goal);
        if(state.win!==null)onComplete(state.index+1);
      }
      function takeBack(){
        if(drag)return;
        const step=undo(state);if(!step)return;
        flash=null;keys=-1;selected=-1;flights.delete(step.who);
        if(step.cell!==-1)fly(step.who,v.targets[step.cell],'undo');
        controls();PlaygroundAudio.effect('split');
      }
      function supply(){
        if(drag)return;
        const who=replenish(state);if(who<0)return;
        selected=-1;keys=-1;fly(who,{x:v.w*.93,y:v.floor},'add');
        flash={who,start:clock};controls();PlaygroundAudio.effect('add');
      }
      function pointer(e){
        const r=canvas.getBoundingClientRect();
        return {x:(e.clientX-r.left)*v.w/r.width,y:(e.clientY-r.top)*v.h/r.height};
      }
      function hit(p){
        let id=-1,near=Infinity;
        v.home.forEach((_,i)=>{
          if(!state.loose[i])return;
          const q=position(i),d=dist(p,q);
          if(Math.abs(q.x-p.x)<=Math.max(25,v.u*.79)&&Math.abs(q.y-p.y)<=Math.max(25,v.u*1.02)&&d<near){
            id=i;near=d;
          }
        });
        return id;
      }
      function down(e){
        if(!v||drag||state.win!==null||e.button!==0)return;
        e.preventDefault();
        const p=pointer(e),i=hit(p);
        keys=-1;
        if(i===-1){
          if(selected!==-1){
            const slot=targetAt(v,state.filled,p);
            if(slot!==-1)put(selected,slot);
            else selected=-1;
          }
          return;
        }
        selected=-1;
        const q=position(i);
        flights.delete(i);
        drag={id:e.pointerId,i,start:p,origin:q,at:q,moved:false,speed:0,last:e.timeStamp};
        canvas.setPointerCapture(e.pointerId);
        controls();
      }
      function move(e){
        if(!drag||drag.id!==e.pointerId)return;
        const d=drag,p=pointer(e);
        if(!d.moved&&dist(p,d.start)<4)return;
        d.moved=true;
        const at={x:clamp(d.origin.x+p.x-d.start.x,.99*v.s,v.w-.99*v.s),
          y:clamp(d.origin.y+p.y-d.start.y,v.s*1.06,v.h-v.s)};
        const elapsed=clamp(e.timeStamp-d.last,6,80);
        d.speed=mix(d.speed,clamp((at.x-d.at.x)*140/(elapsed*v.s),-1.3,1.3),.55);
        d.last=e.timeStamp;
        d.at=at;
        // Accept either the finger position or the centre of the square.
        const under=targetAt(v,state.filled,p),body=targetAt(v,state.filled,at);
        const slot=v.targets[under];
        const inside=slot&&Math.max(Math.abs(p.x-slot.x),Math.abs(p.y-slot.y))<=v.s*.5;
        hover=inside||body<0?under:body;
      }
      function release(e,aborted=false){
        if(!drag||drag.id!==e.pointerId)return;
        if(!aborted)move(e);
        const d=drag,slot=hover;
        drag=null;hover=-1;
        if(canvas.hasPointerCapture(d.id))canvas.releasePointerCapture(d.id);
        if(!aborted&&d.moved&&slot!==-1)put(d.i,slot);
        else if(!aborted&&!d.moved)selected=d.i;
        else fly(d.i,d.at,'miss');
        controls();
      }
      function cancel(){
        if(drag)release({pointerId:drag.id},true);
        keys=-1;selected=-1;hover=-1;
      }
      function key(e){
        if(e.key==='Escape'){cancel();return}
        if(drag||state.win!==null)return;
        if(e.key==='Backspace'){e.preventDefault();takeBack();return}
        const allowed=slots.filter(i=>empty(state.filled,i));
        if(e.key.startsWith('Arrow')){
          e.preventDefault();
          const step=e.key==='ArrowUp'||e.key==='ArrowLeft'?-1:1;
          keys=keys<0?allowed[0]:allowed[(allowed.indexOf(keys)+step+allowed.length)%allowed.length];
        }else if(e.key==='Enter'||e.key===' '){
          e.preventDefault();if(!e.repeat)put(selected>=0?selected:state.loose.indexOf(true),keys<0?allowed[0]:keys);
        }
      }

      function playFrame(t,quiet,elapsed){
        const {filled}=state,s=v.s;
        const mark=drag?hover:keys;
        grid(c,v,filled,mark);
        for(const group of components(v,filled)){
          if(group.length>1)assembled(c,v,group,t,quiet);
          else{
            const i=group[0],p=v.targets[i];
            const others=filled.filter(j=>j!==i).map(j=>v.targets[j]);
            const peer=others.sort((a,b)=>dist(p,a)-dist(p,b))[0];
            one(c,tile,p,s,t+i*.83,.15,quiet,{peer});
          }
        }
        if(mark>=0){
          const {x,y}=v.targets[mark];
          star(c,x-s*.48,y-s*.49,s*.14);
          star(c,x+s*.48,y+s*.46,s*.11);
        }
        if(flash&&!quiet){
          const q=flash.cell!==undefined?v.targets[flash.cell]:v.home[flash.who];
          rays(c,q.x,q.y,s,(clock-flash.start)/580);
        }
        for(let i=0;i<goal;i++){
          if(!state.loose[i])continue;
          const point=drag?.i===i?drag.at:position(i);
          const lift=clamp((v.home[i].y-point.y)/(s*2));
          shadow(c,point.x,v.home[i].y+.94*v.u,v.u*1.02,1-lift*.83);
          if(drag?.i!==i)one(c,tile,point,v.u,t+1.27*i,((goal-1)/2-i)*1.36/(goal-1),quiet,{hot:selected===i});
        }
        if(drag){
          const at={...drag.at};
          if(hover>=0){
            const q=v.targets[hover];
            at.x=mix(at.x,q.x,.36);at.y=mix(at.y,q.y,.36);
          }
          one(c,tile,at,mix(v.u,s,hover>=0?1:smooth((v.home[drag.i].y-at.y)/s)),t+1.27*drag.i,0,quiet,{hot:hover>=0,scale:1.015,held:drag});
          drag.speed*=Math.exp(-elapsed/145);
        }
      }
      function winFrame(t,quiet){
        const ms=state.win,final=state.index===shapes.length-1,s=v.s;
        const height=(v.rows+legHeight[goal])*s;
        const landed=v.floor-height;
        const fall=quiet?Number(ms>=times.land):clamp((ms-times.fall)/(times.land-times.fall));
        const hop=quiet?0:Math.sin(Math.PI*clamp((ms-times.land)/480));
        const top=mix(v.top,landed,fall*fall)-s*.30*hop;
        if(!final&&ms>=times.next){
          const next=layout(v.w,v.h,state.index+1);
          // Preview the next puzzle above the crown. Settle it into position
          // only once the old shape starts separating back into Ones.
          const lift=Math.max(0,next.top+next.rows*next.s-(landed-s*1.12));
          const settle=quiet?Number(ms>=times.split):smooth((ms-times.split)/640);
          c.save();c.translate(0,-Math.min(lift,next.top-next.strip.bottom-.035*v.h)*(1-settle));
          const reveal=next.top-lift<next.strip.bottom+.035*v.h;
          if(!reveal||ms>=times.split)grid(c,next,[],-1,quiet?1:smooth((ms-(reveal?times.split:times.next))/400));
          c.restore();
        }
        if(ms<times.split||final){
          if(ms<320){
            c.save();c.globalAlpha=1-ms/320;
            for(let i=0;i<goal;i++)if(state.loose[i])one(c,tile,v.home[i],v.u,t+1.27*i,0,quiet);
            c.restore();
          }
          const impact=quiet?0:Math.sin(Math.PI*clamp((ms-times.land)/155));
          const pop=quiet?0:Math.sin(Math.PI*clamp(ms/375));
          if(ms<400)grid(c,v,state.filled,-1,1-smooth(ms/400));
          const base=v.cells.filter(cell=>cell[1]===v.rows-1);
          const x=v.left+(base.reduce((a,p)=>a+p[0],0)/base.length+.5)*s;
          shadow(c,x,v.floor,s*(base.length+.23),(fall*.87+.12)*(1-hop*.32));
          c.save();
          const pivot=top+height;
          c.translate(v.w/2,pivot);
          const zoom=1+pop*.04-impact*.026;
          c.scale(zoom,zoom);
          c.translate(-v.w/2,-pivot);
          assembled(c,{...v,top},state.filled,t,quiet,quiet?1:smooth(ms/340));
          c.restore();
          if(!quiet){
            rays(c,v.w/2,v.top+s*v.rows*.5,s,ms/850,29,true);
            rays(c,v.w/2,top+s*v.rows*.52,s,(ms-times.land)/1050,final?54:28,true);
            if(final)rays(c,v.w/2,top+s*v.rows*.45,s,(ms-times.land-550)/1230,34,true);
          }
          if(fall===1){
            const spread=(v.cols*.5+.50)*s;
            for(const sign of [-1,1]){
              const y=top+s*(.32+sign*.10);
              star(c,v.w/2+sign*spread,y,s*.174,true);
              star(c,v.w/2+sign*(spread+s*.19),y+s*.27,s*.083);
            }
          }
        }else{
          const next=layout(v.w,v.h,state.index+1);
          const p=quiet?1:clamp((ms-times.split)/(times.play-times.split));
          const u=mix(s,next.u,smooth(p));
          const starts=v.targets.slice().sort((a,b)=>a.x-b.x||a.y-b.y);
          for(let i=0;i<goal;i++){
            const a=starts[i],b=next.home[i];
            const x=mix(a.x,b.x,smooth(p));
            const y=mix(a.y+landed-v.top,b.y,p*p)-s*(.88+.23*(i%3))*Math.sin(p*Math.PI);
            shadow(c,x,b.y+.94*next.u,u,1-.65*Math.sin(p*Math.PI));
            one(c,tile,{x,y},u,t+1.27*i,((goal-1)/2-i)*1.2/(goal-1),quiet,{scale:.64+.36*smooth(p*2.5)});
          }
          if(!quiet)rays(c,v.w/2,landed+v.rows*s*.55,s,p,21,true);
        }
      }
      function draw(elapsed){
        if(!v)return;
        clock+=elapsed;
        const phase=advance(state,elapsed);
        if(phase==='split')PlaygroundAudio.effect('split');
        if(phase==='ready'){
          v=layout(v.w,v.h,state.index);
          flash=null;flights.clear();controls();
        }
        if(phase==='finish'){
          if(nextNumber)return nextNumber;
          controls();PlaygroundAudio.effect('on');
        }
        const t=clock/1000,quiet=reduced.matches;
        c.clearRect(0,0,v.w,v.h);
        progress(c,v,state);
        if(state.win===null)playFrame(t,quiet,elapsed);
        else winFrame(t,quiet);
      }
      add.onclick=supply;split.onclick=takeBack;
      get('reset').onclick=replay.onclick=reset;
      const listeners=[];
      function listen(event,fn){canvas.addEventListener(event,fn);listeners.push([event,fn])}
      function destroy(){
        cancel();
        for(const [name,fn] of listeners)canvas.removeEventListener(name,fn);
        canvas.style.cursor='';
      }
      listen('pointerdown',down);
      listen('pointermove',e=>{
        if(!drag&&v&&e.pointerType==='mouse')canvas.style.cursor=state.win===null&&hit(pointer(e))!==-1?'grab':'default';
        move(e);
      });
      listen('pointerup',e=>release(e));
      for(const type of ['pointercancel','lostpointercapture'])listen(type,e=>release(e,true));
      listen('keydown',key);
      resize();controls();
      return {draw,resize,cancel,destroy};
    }
    return {layout,createScene,shapes};
  }
  return {rays,forNumber,components,levels,palette,colorAt,legHeight,rainbow,one,frontOfOne,assembled,rounded,star,shadow,bounds};
})();
