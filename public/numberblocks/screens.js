// Only the home screen plays a loop. Both menus map the illustrated targets
// to native buttons in the same coordinate system as the artwork.
const PlayScreens=(()=>{
  'use strict';
  function layout(w,h,page){
    const home=page==='home',width=home?1448:1366,height=home?1086:1024;
    let k=Math.min(w/width,h/height);
    const rail=Math.max(44,84*k);
    // In portrait, let the cards use the empty side gutters and put the
    // controls above and below the grid. Keep each character undistorted.
    if(!home){
      if(h>w)k=Math.min((w-32)/1107,(h-2*(rail+Math.max(14,w*.056)))/902);
      else k=Math.min(k,(w-2*(rail+20))/1107);
    }
    const x=(w-width*k)/2,y=(h-height*k)/2;
    const box=(a,b,c,d)=>({x:x+a*k,y:y+b*k,w:c*k,h:d*k});
    // Leave enough room for the 44px sound target even on a narrow phone.
    const key=home?Math.max(44,112*k):rail;
    const speaker=Math.max(3,x+87*k-key/2);
    const inset=Math.max(152,(speaker+key+3-x)/k);
    const items=home
      ?['free','numbers'].map((route,i)=>({
        ...box(inset+623*i,122,2*(412-inset),844),route,label:i?'分解模式':'自由模式'
      }))
      :Array.from({length:9},(_,i)=>({
        ...box(129.5+(i%3)*378,61+Math.floor(i/3)*308,351,280),
        n:i+2,route:'learn-'+(i+2),label:'数字 '+(i+2)
      }));
    const left=home?speaker:Math.max(10,Math.min(24*k,items[0].x-key-8));
    const bottom=home?Math.max(3,y+91*k-key/2):Math.max(10,57*k);
    return {x,y,w:width*k,h:height*k,items,key,left,bottom,top:Math.max(10,50*k)};
  }
  const boxes=(w,h,page)=>layout(w,h,page).items;
  function menu(stage,surface,options,go,progress){
    const video=document.getElementById('mode-loop');
    const still=document.getElementById('mode-still');
    const tiles=document.getElementById('level-tiles');
    let page=null,buttons=[],generation=0;
    video.muted=true;
    video.addEventListener('playing',()=>{
      if(page==='home'&&!video.hidden&&!video.paused)video.style.opacity='1';
    });
    video.addEventListener('error',()=>{video.style.opacity='0'});
    function pause(){
      generation++;
      if(!video.paused)video.pause();
    }
    function playback(reduce){
      if(page!=='home')return;
      if(reduce||document.hidden){
        pause();
        if(reduce){video.hidden=true;video.style.opacity='0'}
        return;
      }
      if(!video.paused&&!video.hidden)return;
      video.hidden=false;
      const id=++generation;
      // Keep the still and both touch targets usable in low power mode or
      // when inline playback is blocked. A stale failure cannot hide a retry.
      video.play()?.catch(()=>{
        if(generation===id)video.style.opacity='0';
      });
    }
    function hide(){
      page=null;pause();
      video.hidden=true;video.style.opacity='0';
      if(video.readyState>0)video.currentTime=0;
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
      m.items.forEach((item,i)=>position(buttons[i],item));
      for(const key of ['key','left','top','bottom'])stage.style.setProperty('--menu-'+key,m[key]+'px');
    }
    function show(route){
      page=route;
      const home=route==='home';
      surface.hidden=options.hidden=false;
      still.hidden=!home;tiles.hidden=home;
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
      const next=n||hash==='free'||hash==='numbers'?hash:'home';
      if(page===next)return;
      if(frame)cancelAnimationFrame(frame);
      frame=0;last=null;
      if(scene){scene.destroy();scene=null}
      if(page==='free')free.leaveFree();
      if(page==='home'||page==='numbers')choice.hide();
      const before=page;page=next;
      const isFree=page==='free',isHome=page==='home',isMenu=isHome||page==='numbers';
      const label=isHome?'数字积木':isFree?'自由模式':n?'分解模式 · 数字 '+n:'分解模式';
      document.title=label+' · 三又木';stage.setAttribute('aria-label',label);
      stage.classList.toggle('learning',!isFree);
      stage.classList.toggle('choosing',isMenu);
      stage.dataset.page=page;
      back.hidden=isHome;back.title=n?'返回数字选择':'返回首页';
      back.setAttribute('aria-label',back.title);
      back.onclick=()=>go(n?'numbers':'home');
      canvas.hidden=!n;surface.hidden=options.hidden=!isMenu;
      get('replay').hidden=true;
      get('add').querySelector('use').setAttribute('href',n?'#learn-one-icon':'#one-icon');
      get('split').setAttribute('aria-label',n?'撤回上一步':'拆开积木');
      get('reset').setAttribute('aria-label',n?'重玩本轮':'重新开始');
      get('reset').title=n?'重玩本轮':'重新开始';
      PlaygroundAudio.stop();
      if(isFree)free.enterFree();
      else if(isMenu){
        choice.show(page);
        get('tip').textContent=isHome?'选择自由模式或分解模式':'选择数字 2 到 10';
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
      const delta=last===null?0:Math.min(100,now-last);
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
