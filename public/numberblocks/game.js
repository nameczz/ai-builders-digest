const MAX_BLOCKS = 10;
// Paint the approved scenery once per resize. Independent clouds, trees and flowers move with the breeze.
// Measured in the approved 960-pixel-high reference. The walkable row sits
// 63 pixels in front of the far grass edge. Feet, shadows and the tile seam share this row.
let groundLine = 845 / 960, drawMeadow;
(() => {
  const canvas = document.querySelector('#landscape');
  const stage = document.querySelector('#stage');
  function draw() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(2,window.devicePixelRatio || 1);
    canvas.width = w*dpr; canvas.height=h*dpr;
    const c=canvas.getContext('2d');
    c.scale(dpr,dpr);
    const k=Math.min(w/1150,h/560);
    const portrait = h > w;
    groundLine = portrait ? .70 : 845 / 960;
    const home=stage.dataset.page==='home';
    const grassEdge =home?(h>w*1.21?.63:Math.min(.645,.485+236*Math.min(w/1940,h/1090)/h)):(portrait ? .57 : 782 / 960);
    const horizon=h*grassEdge;
    const shift=h*(grassEdge-.646);
    const meadowY=f=>horizon+(h-horizon)*(f-.646)/(1-.646);
    function path(points,fill) {
      c.beginPath(); points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y)); c.closePath(); c.fillStyle=fill; c.fill();
    }
    function ellipse(x,y,rx,ry,color) {
      c.beginPath(); c.ellipse(x,y,rx,ry,0,0,2*Math.PI); c.fillStyle=color; c.fill();
    }
    function cubeFaces(x,y,a,b,d) {
      const lift=d*.58;
      return [
        [[x,y],[x+d,y-lift],[x+a+d,y-lift],[x+a,y]],
        [[x,y],[x+a,y],[x+a,y+b],[x,y+b]],
        [[x+a,y],[x+a+d,y-lift],[x+a+d,y+b-lift],[x+a,y+b]]
      ];
    }
    function cube(x,y,a,b,d,colors) {
      cubeFaces(x,y,a,b,d).forEach((face,index)=>path(face,colors[index]));
    }
    const breeze=document.getElementById('breeze'), details=[];
    breeze.setAttribute('viewBox','0 0 '+w+' '+h);
    function cloud(fx,fy,scale) {
      const shape='M -66 9 Q -76 8 -73 1 Q -70 -8 -54 -8 Q -52 -25 -33 -23 Q -22 -43 -4 -38 Q 10 -36 15 -24 Q 40 -28 44 -9 Q 64 -10 68 1 Q 72 9 59 10 Z';
      details.push(`<g transform="translate(${w*fx} ${h*fy}) scale(${k*scale})"><g class="cloud-drift" style="--period:${14+fx*6}s;--start:-${fy*76}s"><path d="${shape}" transform="translate(1 4)" fill="#aed7ce"/><path d="${shape}" fill="#fffdf0"/></g></g>`);
    }
    function hills(y,bump,color,seed) {
      c.beginPath();c.moveTo(0,h);c.lineTo(0,y);
      for(let i=0;i<=120;i++){const f=i/120;c.lineTo(f*w,y+bump*(Math.sin(f*9+seed)*.6+Math.sin(f*18+.7+seed)*.35));}
      c.lineTo(w,h);c.closePath();c.fillStyle=color;c.fill();
    }
    const sky=c.createLinearGradient(0,0,0,horizon);sky.addColorStop(0,home?'#98e7f2':'#b9e5ea');sky.addColorStop(.78,home?'#ccf2f0':'#dff2de');sky.addColorStop(1,home?'#e8f8de':'#edf3d9');c.fillStyle=sky;c.fillRect(0,0,w,h);
    if(home){cloud(.135,.124,1.04);cloud(.44,.09,.64);cloud(.842,.135,.88)}
    else{cloud(.37,.145,.7);cloud(.68,.225,1.02);cloud(.925,.34,.56);cloud(.13,.375,.53)}
    hills(h*.525+shift,h*.024,'#d3e6c6',2.8);
    const distant=['#d6e8c6','#bfdcba','#b2d3b0'];
    [[-.03,.089,1.6],[.045,.055,1.1],[.227,.065,.9],[.26,.091,1.05],[.305,.042,.65],[.62,.044,.75],[.67,.083,1.19],[.718,.055,.85],[.836,.10,1.2],[.882,.078,1],[.943,.05,.8]].forEach(([f,height,s])=>{
      const ht=height*h;
      cube(w*f,h*.59+shift-ht,34*k*s,ht,14*k*s,distant);
    });
    hills(h*.606+shift,h*.043,'#b4d6a2',.1);
    hills(h*.642+shift,h*.018,'#9ec88c',2.8);
    // Low terraces stay at the far edges to leave the play area open.
    function terrace(x,y,unit,heights,colors){
      heights.forEach((levels,i)=>{for(let j=0;j<levels;j++)cube(x+i*unit,y-(j+1)*unit,unit,unit,unit*.33,colors)});
    }
    const mauve=['#c7dabe','#b5ceb1','#a4c2aa'];
    terrace(-20*k,horizon-7*k,27*k,[2,3,2,1],mauve);
    terrace(w*.86,horizon-5*k,25*k,[1,2,2,3,2,1,2],['#bcdbb3','#a8c99f','#99be95']);
    const ground=c.createLinearGradient(0,horizon,0,h);ground.addColorStop(0,'#cbe3a7');ground.addColorStop(.38,'#d6e9b5');ground.addColorStop(1,'#e3efc1');c.fillStyle=ground;c.fillRect(0,horizon,w,h-horizon);
    c.fillStyle='#b5d497';c.fillRect(0,horizon,w,3*k);
    // A perspective grid hints at a floor made of large square tiles.
    c.lineWidth=Math.max(.7,k*1.2);c.strokeStyle='rgba(135,169,112,.20)';
    for(let i=-12;i<=12;i++){const a=i*w*.076;c.beginPath();c.moveTo(w*.49+a*.54,horizon);c.lineTo(w*.49+a*2.1,h+3);c.stroke()}
    [.045,.13,.49,.83].forEach(p=>{c.beginPath();c.moveTo(0,horizon+(h-horizon)*p);c.lineTo(w,horizon+(h-horizon)*p);c.stroke()});
    // A quiet tile edge locates the actual foreground landing plane.
    const footLine=groundLine*h;
    c.fillStyle='rgba(137,166,103,.35)';c.fillRect(0,footLine,w,Math.max(1,1.5*k));
    c.fillStyle='rgba(246,251,214,.62)';c.fillRect(0,footLine+Math.max(1,1.5*k),w,Math.max(.7,k));
    function tree(fx,y,s){
      const size=k*s;
      ellipse(w*fx+8*size,y+size,42*size,7*size,'#72965e34');
      function timber(x,top,width,height,depth,colors){
        return cubeFaces(x,top,width,height,depth).map((face,i)=>
          '<polygon points="'+face.map(point=>point.join(',')).join(' ')+'" fill="'+colors[i]+'"/>').join('');
      }
      const wood=timber(-5,-43,12,44,4,['#d9b482','#bd986e','#a48160']);
      const leaves=timber(-29,-80,50,37,13,['#afd69a','#8ab77e','#75a771'])
        +timber(-17,-103,34,24,12,['#c8e3ae','#a2c78a','#8cb87b']);
      details.push(`<g transform="translate(${w*fx} ${y}) scale(${size})"><g class="tree-sway"
        style="--period:${5.7+s*.95}s;--start:-${1+fx*4+s}s;--lean:${2.7-s*.47}deg">${wood}${leaves}</g></g>`);
    }
    tree(.033,h*.659+shift,1.2);tree(.098,h*.647+shift,.56);tree(.916,h*.643+shift,.84);tree(.976,h*.665+shift,1.26);
    function shrub(fx,fy,s){c.save();c.translate(w*fx,meadowY(fy));c.scale(k*s,k*s);ellipse(6,0,32,4,'#75985e35');
      cube(-19,-17,22,17,6,['#a6cf8b','#88b779','#72a467']);cube(0,-26,21,26,7,['#b2d897','#8fbd7f','#79aa6e']);c.restore()}
    shrub(.13,.675,.85);shrub(.84,.657,.54);shrub(.995,.79,.97);
    function grass(fx,fy,s){c.save();c.translate(w*fx,meadowY(fy));c.scale(k*s,k*s);c.strokeStyle='#97b97b';c.lineWidth=2.5;c.lineCap='round';c.beginPath();c.moveTo(-5,-1);c.lineTo(-8,-6);c.moveTo(0,0);c.lineTo(2,-9);c.moveTo(4,0);c.lineTo(8,-4);c.stroke();c.restore()}
    [[.06,.88,.85],[.155,.79,.66],[.24,.93,.62],[.31,.69,.36],[.60,.86,.45],[.70,.96,.67],[.76,.70,.45],[.91,.72,.52],[.977,.92,.9]].forEach(p=>grass(...p));
    function daisy(x,y,s){
      const petals=Array.from({length:5},(_,i)=>{const a=i*Math.PI*.4+.15;return `<ellipse cx="${Math.cos(a)*3.6}" cy="${Math.sin(a)*3.6}" rx="3.7" ry="3.3" fill="#fffae3"/>`}).join('');
      details.push(`<g transform="translate(${w*x} ${meadowY(y)}) scale(${k*s})"><g class="flower-sway" style="--period:${2.8+x*2}s;--start:-${y*7}s"><path d="M0 1 Q3 6 1 12" fill="none" stroke="#85a971" stroke-width="2.2"/><ellipse cx="-2" cy="7" rx="4" ry="1.8" fill="#90af75"/>${petals}<ellipse cx=".2" cy=".5" rx="2.6" ry="2.5" fill="#e8ae46"/></g></g>`);
    }
    daisy(.085,.812,.94);daisy(.097,.819,.66);daisy(.178,.70,.54);daisy(.725,.788,.64);daisy(.738,.785,.48);
    breeze.innerHTML=details.join('');
  }
  drawMeadow=draw;new ResizeObserver(draw).observe(stage);
})();

// The original shell carries the numeral and mouth. Each rounded limb extends
// inside its socket. Eyelids and pupils use their own regions of the texture.
const NumberPuppets = (() => {
  'use strict';
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const art = [
    {"n":1,"width":719,"height":919,"unit":464,"body":[157,230,626,697],"parts":[[515,2,505,712,149,0],[2,718,237,156,0,314],[2,878,172,187,547,262],[2,1069,88,272,263,645],[2,1345,88,287,445,630],[2,1636,189,207,335,283],[2,1847,121,130,367,341]],"anchors":[[209,441,"x",-1],[575,421,"x",1],[325,666,"y",1],[477,651,"y",1]],"src":"/numberblocks/media/puppet-1-658f936baff0.webp","eyes":[{"travel":37.92,"clip":[[412,285],[386,292],[373,299],[365,306],[358,313],[353,320],[349,327],[345,334],[343,341],[340,348],[339,355],[338,362],[337,369],[337,376],[338,383],[338,390],[339,397],[341,404],[343,411],[345,418],[348,425],[351,432],[355,439],[359,446],[364,453],[370,460],[378,467],[388,474],[402,481],[427,487],[450,488],[472,482],[485,475],[494,468],[501,461],[506,454],[510,447],[514,440],[516,433],[519,426],[520,419],[522,412],[522,405],[522,398],[522,391],[522,384],[520,377],[519,370],[517,363],[515,356],[512,349],[508,342],[504,335],[500,328],[494,321],[487,314],[479,307],[470,300],[456,293],[430,286]],"lid":5,"pupil":6}],"sole":917,"armPoses":[[[1024,2,284,104,-17,379],[1312,2,285,105,-18,376],[1601,2,285,107,-18,374],[515,718,285,109,-18,372],[804,718,286,111,-19,370],[1094,718,285,114,-18,367],[1383,718,285,116,-18,365],[1672,718,285,119,-18,362],[515,841,285,122,-18,359],[804,841,284,125,-17,356],[1092,841,283,128,-16,353],[1379,841,282,132,-15,349],[1665,841,281,136,-14,345],[515,981,280,140,-13,341],[799,981,279,144,-12,337],[1082,981,278,148,-11,333],[1364,981,276,152,-9,329],[1644,981,274,156,-7,325],[515,1141,273,160,-6,321],[792,1141,271,163,-4,318],[1067,1141,269,167,-2,314],[1340,1141,267,171,0,310],[1611,1141,264,174,3,307],[515,1319,262,178,5,303],[781,1319,259,181,8,300],[1044,1319,257,185,10,296],[1305,1319,254,188,13,293],[1563,1319,251,191,16,290],[515,1514,248,194,19,287],[767,1514,245,197,22,284],[1016,1514,242,200,25,281],[1262,1514,239,203,28,278],[1505,1514,236,206,31,275],[1745,1514,232,208,35,273],[515,1726,229,211,38,270],[748,1726,225,213,42,268],[977,1726,222,215,45,266],[1203,1726,218,217,49,264],[1425,1726,214,219,53,262],[1643,1726,211,221,56,260],[515,1951,207,223,60,258]],[[726,1951,150,224,512,241],[880,1951,151,224,512,241],[1035,1951,153,224,512,241],[1192,1951,156,224,512,241],[1352,1951,158,223,512,242],[1514,1951,161,223,512,242],[1679,1951,165,222,512,243],[1848,1951,168,221,512,244],[2,2179,171,221,512,244],[177,2179,174,220,512,245],[355,2179,177,219,512,246],[536,2179,180,218,512,247],[720,2179,184,217,512,248],[908,2179,187,215,512,250],[1099,2179,190,214,512,251],[1293,2179,193,213,512,252],[1490,2179,196,211,512,254],[1690,2179,198,209,512,256],[2,2404,201,208,512,257],[207,2404,204,206,512,259],[415,2404,207,204,512,261],[626,2404,209,202,512,263],[839,2404,212,200,512,265],[1055,2404,215,198,512,267],[1274,2404,217,196,512,269],[1495,2404,219,193,512,272],[1718,2404,222,191,512,274],[2,2616,224,188,512,277],[230,2616,226,186,512,279],[460,2616,228,183,512,282],[692,2616,230,181,512,284],[926,2616,232,178,512,287],[1162,2616,234,175,512,290],[1400,2616,236,172,512,293],[1640,2616,237,170,512,295],[2,2808,239,167,512,298],[245,2808,240,164,512,301],[489,2808,242,161,512,304],[735,2808,243,158,512,307],[982,2808,244,155,512,310],[1230,2808,245,152,512,313]]],"scale":0.5},
    {"n":2,"width":249,"height":557,"unit":175,"body":[37,119,212,465],"parts":[[2,2,200,467,25,0],[2,473,65,148,0,319],[2,625,65,148,184,319],[2,777,65,124,38,433],[2,905,67,124,146,433],[2,1033,63,84,48,117],[2,1121,63,84,137,117],[2,1209,38,51,62,137],[2,1264,38,51,148,137]],"anchors":[[55,330,"y",1],[194,330,"y",1],[90,451,"y",1],[159,451,"y",1]],"src":"/numberblocks/media/puppet-2-72e7c8d6ec88.webp","eyes":[{"travel":12.09,"clip":[[75,119],[69,121],[66,123],[63,125],[61,127],[59,129],[58,131],[57,133],[56,135],[55,137],[54,139],[53,141],[52,143],[52,145],[51,147],[51,149],[50,151],[50,153],[50,155],[50,157],[50,159],[50,161],[50,163],[50,165],[50,167],[51,169],[51,171],[52,173],[52,175],[53,177],[54,179],[55,181],[56,183],[57,185],[58,187],[60,189],[61,191],[63,193],[66,195],[70,197],[76,199],[83,200],[89,198],[93,196],[96,194],[98,192],[100,190],[101,188],[102,186],[104,184],[105,182],[105,180],[106,178],[107,176],[107,174],[108,172],[108,170],[109,168],[109,166],[109,164],[109,162],[109,160],[109,158],[109,156],[109,154],[109,152],[108,150],[108,148],[107,146],[107,144],[106,142],[106,140],[105,138],[104,136],[102,134],[101,132],[100,130],[98,128],[96,126],[93,124],[91,122],[85,120]],"lid":5,"pupil":7},{"travel":12.09,"clip":[[163,119],[158,121],[155,123],[152,125],[150,127],[149,129],[147,131],[146,133],[145,135],[144,137],[143,139],[142,141],[141,143],[141,145],[140,147],[140,149],[140,151],[139,153],[139,155],[139,157],[139,159],[139,161],[139,163],[140,165],[140,167],[140,169],[141,171],[141,173],[141,175],[142,177],[143,179],[144,181],[145,183],[146,185],[147,187],[149,189],[150,191],[153,193],[155,195],[159,197],[166,199],[173,200],[178,198],[183,196],[185,194],[187,192],[189,190],[190,188],[192,186],[193,184],[194,182],[195,180],[196,178],[196,176],[197,174],[197,172],[198,170],[198,168],[198,166],[198,164],[198,162],[198,160],[198,158],[198,156],[198,154],[198,152],[198,150],[197,148],[197,146],[196,144],[196,142],[195,140],[194,138],[193,136],[192,134],[190,132],[189,130],[187,128],[185,126],[183,124],[180,122],[174,120]],"lid":6,"pupil":8}],"sole":557,"scale":1},
    {"n":3,"width":383,"height":1090,"unit":237,"body":[74,257,311,958],"parts":[[2,2,268,960,57,0],[2,966,106,241,1,518],[2,1211,107,241,275,518],[2,1456,65,165,104,923],[2,1625,64,165,215,923],[2,1794,71,51,101,311],[2,1849,71,51,211,311],[2,1904,35,26,124,334],[2,1934,35,26,225,334]],"anchors":[[93,532,"y",1],[289,532,"y",1],[139,938,"y",1],[243,938,"y",1]],"src":"/numberblocks/media/puppet-3-e1b0de56c0ac.webp","eyes":[{"travel":13.73,"clip":[[130,313],[127,314],[123,315],[121,316],[119,317],[117,318],[116,319],[115,320],[114,321],[112,322],[112,323],[110,324],[110,325],[109,326],[108,327],[108,328],[107,329],[107,330],[106,331],[106,332],[105,333],[105,334],[105,335],[104,336],[104,337],[104,338],[103,339],[103,340],[103,341],[103,342],[103,343],[103,344],[103,345],[103,346],[103,347],[103,348],[103,349],[103,350],[103,351],[103,352],[103,353],[104,354],[104,355],[105,356],[108,357],[111,358],[119,359],[127,360],[164,359],[167,358],[168,357],[169,356],[169,355],[169,354],[170,353],[170,352],[170,351],[170,350],[170,349],[170,348],[170,347],[170,346],[170,345],[170,344],[170,343],[170,342],[170,341],[170,340],[169,339],[169,338],[169,337],[169,336],[168,335],[168,334],[168,333],[167,332],[166,331],[166,330],[165,329],[164,328],[164,327],[163,326],[162,325],[162,324],[161,323],[160,322],[158,321],[156,320],[155,319],[154,318],[152,317],[149,316],[147,315],[143,314]],"lid":5,"pupil":7},{"travel":13.94,"clip":[[246,312],[239,313],[236,314],[233,315],[231,316],[229,317],[228,318],[226,319],[225,320],[224,321],[223,322],[222,323],[221,324],[220,325],[219,326],[219,327],[218,328],[217,329],[217,330],[216,331],[216,332],[215,333],[215,334],[215,335],[214,336],[214,337],[214,338],[213,339],[213,340],[213,341],[213,342],[213,343],[213,344],[213,345],[213,346],[213,347],[213,348],[213,349],[213,350],[213,351],[213,352],[214,353],[214,354],[214,355],[215,356],[217,357],[220,358],[226,359],[269,360],[274,359],[277,358],[279,357],[279,356],[279,355],[280,354],[280,353],[280,352],[280,351],[280,350],[281,349],[281,348],[281,347],[281,346],[281,345],[280,344],[280,343],[280,342],[280,341],[280,340],[280,339],[279,338],[279,337],[278,336],[278,335],[278,334],[278,333],[277,332],[276,331],[276,330],[275,329],[274,328],[274,327],[273,326],[272,325],[272,324],[271,323],[270,322],[268,321],[267,320],[266,319],[264,318],[262,317],[260,316],[257,315],[253,314],[247,313]],"lid":6,"pupil":8}],"sole":1088,"scale":1},
    {"n":4,"width":760,"height":792,"unit":264,"body":[126,120,668,679],"parts":[[2,2,606,694,111,0],[2,700,217,123,0,300],[2,827,140,167,614,447],[2,998,84,180,278,609],[2,1182,108,158,425,634],[2,1344,101,104,262,237],[2,1452,106,107,431,265],[2,1563,43,46,293,273],[2,1613,45,48,464,300],[2,1665,140,99,614,515]],"anchors":[[198,403,"x",-1],[644,464,"x",1],[309,631,"y",1],[448,657,"y",1]],"src":"/numberblocks/media/puppet-4-77bad2be82ea.webp","frontHand":9,"eyes":[{"travel":19.88,"clip":[[292,239],[282,242],[279,245],[277,248],[275,251],[274,254],[273,257],[272,260],[271,263],[270,266],[269,269],[268,272],[268,275],[267,278],[266,281],[266,284],[265,287],[265,290],[264,293],[264,296],[264,299],[264,302],[264,305],[264,308],[264,311],[264,314],[265,317],[265,320],[267,323],[271,326],[277,329],[285,332],[297,335],[320,338],[328,339],[345,336],[347,333],[348,330],[350,327],[351,324],[352,321],[353,318],[354,315],[355,312],[355,309],[356,306],[357,303],[357,300],[358,297],[358,294],[359,291],[359,288],[360,285],[360,282],[361,279],[361,276],[361,273],[361,270],[361,267],[361,264],[361,261],[361,258],[360,255],[357,252],[351,249],[344,246],[334,243],[315,240]],"lid":5,"pupil":7},{"travel":20.91,"clip":[[460,267],[451,270],[448,273],[446,276],[444,279],[443,282],[442,285],[441,288],[440,291],[439,294],[438,297],[437,300],[437,303],[436,306],[435,309],[435,312],[434,315],[434,318],[434,321],[433,324],[433,327],[433,330],[433,333],[433,336],[433,339],[433,342],[433,345],[434,348],[435,351],[437,354],[441,357],[447,360],[455,363],[467,366],[486,369],[508,370],[519,367],[522,364],[523,361],[524,358],[525,355],[526,352],[527,349],[528,346],[529,343],[530,340],[531,337],[531,334],[532,331],[532,328],[533,325],[533,322],[534,319],[534,316],[535,313],[535,310],[535,307],[535,304],[535,301],[535,298],[535,295],[535,292],[535,289],[535,286],[533,283],[530,280],[523,277],[516,274],[505,271],[486,268]],"lid":6,"pupil":8}],"sole":792,"scale":1},
    {"n":5,"width":354,"height":853,"unit":135,"body":[42,98,178,775],"parts":[[2,2,175,778,14,0],[2,784,72,124,0,288],[2,912,219,212,135,143],[2,1128,37,96,61,753],[2,1228,38,96,121,753],[2,1328,53,58,41,135],[2,1390,54,58,127,135],[2,1452,33,36,52,148],[2,1492,33,36,135,148]],"anchors":[[63,298,"y",1],[156,318,"x",1],[83,763,"y",1],[137,763,"y",1]],"src":"/numberblocks/media/puppet-5-8e33e5d726f2.webp","eyes":[{"travel":10.04,"clip":[[64,137],[60,138],[58,139],[56,140],[54,141],[53,142],[52,143],[51,144],[50,145],[49,146],[48,147],[47,148],[47,149],[46,150],[46,151],[45,152],[45,153],[44,154],[44,155],[44,156],[43,157],[43,158],[43,159],[43,160],[43,161],[43,162],[43,163],[43,164],[43,165],[43,166],[43,167],[43,168],[43,169],[43,170],[44,171],[44,172],[44,173],[44,174],[45,175],[45,176],[46,177],[46,178],[47,179],[48,180],[48,181],[49,182],[50,183],[51,184],[52,185],[53,186],[54,187],[56,188],[58,189],[61,190],[73,191],[76,190],[78,189],[80,188],[81,187],[83,186],[84,185],[85,184],[86,183],[86,182],[87,181],[88,180],[88,179],[89,178],[89,177],[90,176],[90,175],[90,174],[91,173],[91,172],[91,171],[91,170],[92,169],[92,168],[92,167],[92,166],[92,165],[92,164],[92,163],[92,162],[92,161],[91,160],[91,159],[91,158],[91,157],[91,156],[90,155],[90,154],[90,153],[89,152],[88,151],[88,150],[87,149],[87,148],[86,147],[85,146],[84,145],[83,144],[82,143],[80,142],[79,141],[77,140],[74,139],[71,138]],"lid":5,"pupil":7},{"travel":10.25,"clip":[[149,137],[145,138],[143,139],[142,140],[140,141],[139,142],[138,143],[137,144],[136,145],[135,146],[134,147],[134,148],[133,149],[132,150],[132,151],[131,152],[131,153],[131,154],[130,155],[130,156],[130,157],[130,158],[130,159],[129,160],[129,161],[129,162],[129,163],[129,164],[129,165],[129,166],[129,167],[130,168],[130,169],[130,170],[130,171],[130,172],[131,173],[131,174],[131,175],[132,176],[132,177],[133,178],[133,179],[134,180],[135,181],[135,182],[136,183],[137,184],[138,185],[139,186],[141,187],[142,188],[144,189],[147,190],[161,191],[164,190],[166,189],[167,188],[169,187],[170,186],[171,185],[172,184],[173,183],[173,182],[174,181],[175,180],[175,179],[176,178],[176,177],[177,176],[177,175],[177,174],[178,173],[178,172],[178,171],[178,170],[178,169],[179,168],[179,167],[179,166],[179,165],[179,164],[179,163],[179,162],[179,161],[178,160],[178,159],[178,158],[178,157],[177,156],[177,155],[177,154],[176,153],[176,152],[175,151],[175,150],[174,149],[174,148],[173,147],[172,146],[171,145],[170,144],[169,143],[168,142],[167,141],[165,140],[163,139],[159,138]],"lid":6,"pupil":8}],"sole":848,"scale":1}
  ];
  const figures=[null,...art.map(sprite=>{
    const k=100/sprite.unit, [l,t,r,b]=sprite.body, px=70,py=24;
    const image=new Image();
    image.decoding="async";
    const eyes=sprite.eyes.map(eye=>{
      const aperture=new Path2D();
      eye.clip.forEach(([x,y],i)=>i?aperture.lineTo(x,y):aperture.moveTo(x,y));
      aperture.closePath();return {...eye,aperture};
    });
    return {sprite,image,eyes,k,px,py,w:2*px+sprite.width*k,h:py+sprite.height*k+13,
      left:px+l*k,top:py+t*k,bw:(r-l)*k,bh:(b-t)*k,foot:py+sprite.sole*k,span:sprite.width*k};
  }),...NumberPuppetAdditions.figures];
  function spring(){return {v:0,speed:0}}
  function advance(s,target,h,stiffness,drag){
    s.speed+=((target-s.v)*stiffness-s.speed*drag)*h;
    s.v+=s.speed*h;
  }
  function make(canvas,n,id){
    return {canvas,ctx:canvas.getContext('2d'),n,age:0,seed:(id*.618034)%1,down:false,
      lift:spring(),tilt:spring(),gaze:spring(),lastLook:0,lookUntil:0,arms:[spring(),spring()],legs:[spring(),spring()],
      driveX:0,driveY:0,land:0,gripX:0,gripY:0};
  }
  function hold(r,x,y){
    const g=figures[r.n];r.gripX=clamp(x,g.left,g.left+g.bw);r.gripY=clamp(y,g.top,g.top+g.bh);
    r.down=true;r.land=0;r.driveX=r.driveY=0;
    r.arms[0].speed=-1.8;r.arms[1].speed=1.8;r.legs[0].speed=-1.25;r.legs[1].speed=1.25;
  }
  function pull(r,vx,vy){
    if(Math.abs(vx)>.6){r.lastLook=clamp(vx*.25,-1,1);r.lookUntil=r.age+.62}
    r.driveX=clamp(r.driveX*.32+vx*.68,-13,13);
    r.driveY=clamp(r.driveY*.32+vy*.68,-12,12);
  }
  function release(r){r.down=false;r.driveX=r.driveY=0}
  function update(r,dt,reduced){
    r.age+=dt;r.land=Math.max(0,r.land-dt*2.8);
    if(reduced){r.lift.v=0;r.tilt.v=0;return}
    const steps=Math.max(1,Math.ceil(dt*100)),h=dt/steps;
    for(let i=0;i<steps;i++){
      r.driveX*=Math.exp(-5*h);r.driveY*=Math.exp(-5*h);
      advance(r.lift,r.down?1:0,h,195,22);
      advance(r.tilt,clamp(r.driveX*.023,-.21,.21),h,120,12);
      for(let j=0;j<2;j++){
        const side=j?1:-1, horizontal=figures[r.n].sprite.anchors[j][2]==='x';
        const acceleration=horizontal ? -r.driveY*.084+side*r.driveX*.037 : -r.driveX*.088+side*r.driveY*.043;
        advance(r.arms[j],clamp(acceleration,-1,1),h,j?102:86,j?8.5:7.6);
        advance(r.legs[j],clamp(-r.driveX*.108+side*r.driveY*.044,-1.10,1.10),h,j?61:53,j?6.4:5.9);
      }
    }
  }
  function beat(x,a,b){const t=(x-a)/b;return t>0&&t<1?Math.sin(t*Math.PI)**2:0}
  function drawPart(c,img,[sx,sy,w,h,x,y],scale=1){
    c.drawImage(img,sx*scale,sy*scale,w*scale,h*scale,x,y,w,h);
  }
  // The original Two sprite ends both top rims at source row 109. Continue their
  // curvature under that edge, sampling the same purple material as the glasses.
  const rimCrown=new Path2D('M 61,112.5 C 72.7,101.2 85.4,101.2 98.6,112.5 L 98.6,114 L 61,114 Z');
  function drawRimCrowns(c,img,body){
    const [sx,sy,,,ox,oy]=body;
    for(const offset of [0,88]){
      c.save();c.translate(offset,0);c.clip(rimCrown);
      c.drawImage(img,sx+61+offset-ox,sy+114-oy,38,1,61,102,38,13);
      c.restore();
    }
  }
  function drawLimb(c,img,part,anchor,rotation,scale){
    c.save();c.translate(anchor[0],anchor[1]);c.rotate(rotation);c.translate(-anchor[0],-anchor[1]);
    drawPart(c,img,part,scale);c.restore();
  }
  function render(r,dt,unit,look,reduced,lit=false){
    const g=figures[r.n],sp=g.sprite,c=r.ctx,img=g.image;
    dt=Math.min(dt,.05);update(r,dt,reduced);
    const target=r.down&&r.age<r.lookUntil?r.lastLook:look;
    if(reduced){r.gaze.v=r.down?target:0;r.gaze.speed=0}
    else {
      const steps=Math.max(1,Math.ceil(dt*100));
      for(let i=0;i<steps;i++)advance(r.gaze,clamp(target,-1,1),dt/steps,136,21);
    }
    const pixelRatio=Math.min(window.devicePixelRatio||1,2);
    const ww=Math.max(1,Math.round(g.w*unit/100*pixelRatio)),hh=Math.max(1,Math.round(g.h*unit/100*pixelRatio));
    if(r.canvas.width!==ww||r.canvas.height!==hh){r.canvas.width=ww;r.canvas.height=hh}
    c.setTransform(ww/g.w,0,0,hh/g.h,0,0);c.clearRect(0,0,g.w,g.h);
    if(!img.complete||!img.naturalWidth)return;
    const t=r.age+r.seed*4.8,lift=reduced?0:clamp(r.lift.v,0,1);
    const wave=reduced?0:beat(t%(5.8+r.seed),.8,2.2)*(1-lift);
    const breath=reduced||lit?0:Math.sin(t*2.05)*.009*(1-lift);
    const impact=reduced?0:Math.sin((1-r.land)*Math.PI*2)*r.land;
    const pivotX=g.w/2+(r.gripX-g.w/2)*lift,pivotY=g.foot+(r.gripY-g.foot)*lift;
    const tiltLimit=Math.min(.20,27/Math.max(100,pivotY,g.foot-pivotY));
    c.save();c.translate(pivotX,pivotY-7*lift);c.rotate(clamp(r.tilt.v,-tiltLimit,tiltLimit));
    c.scale(1-breath*.8+.053*impact,1+breath-.064*impact);
    c.translate(-pivotX+g.px,-pivotY+g.py);c.scale(g.k,g.k);
    if(g.cutout){
      NumberPuppetAdditions.draw(c,g,r,{t,lift,wave,reduced});c.restore();return;
    }
    let frontAngle=0;
    for(let j=0;j<4;j++){
      const side=j%2?1:-1,arm=j<2,a=sp.anchors[j];
      const waveHand=r.n===4?0:1, handWave=j===waveHand?wave*(.37+.23*Math.sin(t*9.6)):0;
      const idle=arm?(.043*Math.sin(t*2+side)+((a[2]==='x'?-1:side)*handWave))*(1-lift)
        :(j===3?.13*wave:0);
      const hanging=arm?(a[2]==='x'?.48:side*.23):side*.20;
      const angle=reduced?0:clamp(idle+hanging*lift+(arm?r.arms[j].v:r.legs[j-2].v),-.98,.98);
      const rotation=(a[2]==='y'?-1:a[3])*angle*(arm?(r.n===5&&j===1?.70:.77):.76);
      const applied=r.stageAngles?.[j]??(r.n===4&&j===1?rotation*.48:rotation);
      if(sp.armPoses&&arm){
        const frames=sp.armPoses[j],index=Math.round(clamp((applied+.8)/.04,0,frames.length-1));
        drawPart(c,img,frames[index],sp.scale);
      }else drawLimb(c,img,sp.parts[j+1],a,applied,sp.scale);
      if(r.n===4&&j===1)frontAngle=applied;
    }
    if(r.n===2)drawRimCrowns(c,img,sp.parts[0]);
    drawPart(c,img,sp.parts[0],sp.scale);
    if(sp.frontHand!==undefined)drawLimb(c,img,sp.parts[sp.frontHand],sp.anchors[1],frontAngle,sp.scale);
    const phase=t%(3.85+r.seed*.84),blink=reduced?0:Math.max(beat(phase,.72,.23),r.seed>.5?.94*beat(phase,1.04,.18):0)*(1-lift*.73);
    for(const eye of g.eyes){
      c.save();c.clip(eye.aperture);c.translate(eye.travel*clamp(r.gaze.v,-1,1),0);
      drawPart(c,img,sp.parts[eye.pupil],sp.scale);c.restore();
      if(blink>.018){
        const [sx,sy,w,h,x,y]=sp.parts[eye.lid],height=h*blink;
        c.drawImage(img,sx*sp.scale,sy*sp.scale,w*sp.scale,height*sp.scale,x,y,w,height);
      }
    }
    c.restore();
  }
  // Reuse a white silhouette of the current pose so the rim follows the digits
  // and moving limbs. The CSS glow sits outside the canvas and cannot clip it.
  const rimOffsets=Array.from({length:12},(_,i)=>[Math.cos(i*Math.PI/6),Math.sin(i*Math.PI/6)]);
  function lightPose(r,unit){
    const c=r.ctx,g=figures[r.n];
    const mask=r.rimMask??=document.createElement('canvas');
    if(mask.width!==r.canvas.width)mask.width=r.canvas.width;
    if(mask.height!==r.canvas.height)mask.height=r.canvas.height;
    const m=mask.getContext('2d');
    m.globalCompositeOperation='copy';
    m.drawImage(r.canvas,0,0);
    m.globalCompositeOperation='source-in';
    m.fillStyle='#fff';
    m.fillRect(0,0,mask.width,mask.height);

    c.save();
    c.globalCompositeOperation='source-atop';
    c.globalAlpha=.22;
    c.fillStyle='#fffbdc';
    c.fillRect(0,0,g.w,g.h);
    c.globalCompositeOperation='destination-over';
    c.globalAlpha=1;
    const radius=clamp(unit*.038,2.5,8)*100/unit;
    for(const [x,y] of rimOffsets)c.drawImage(mask,x*radius,y*radius,g.w,g.h);
    c.restore();
  }
  function prepare(numbers) {
    const requested=numbers?numbers.map(n=>figures[n]):figures.slice(1);
    return Promise.all(requested.map(({image,sprite}) => {
      if (!image.getAttribute('src') || (image.complete && !image.naturalWidth)) image.src = sprite.src;
      return image.decode().then(()=>{const g=figures[sprite.n];if(g.cutout)NumberPuppetAdditions.prepareEyes(g)});
    }));
  }
  return {prepare,geometry:n=>figures[n],make,hold,pull,release,render,lightPose,drawRimCrowns};
})();

const NumberSounds = {
  extra: {
  "equals10": {
    "src": "/numberblocks/media/voice-equals10-1d462204a0e3.mp3",
    "duration": 1.2
  },
  "ten": {
    "src": "/numberblocks/media/voice-ten-0d8e255efe3e.mp3",
    "duration": 0.695
  },
  "equals9": {
    "src": "/numberblocks/media/voice-equals9-d462f14721c7.mp3",
    "duration": 1.23
  },
  "nine": {
    "src": "/numberblocks/media/voice-nine-e27ebb593bfb.mp3",
    "duration": 0.885
  },
  "equals8": {
    "src": "/numberblocks/media/voice-equals8-992abdaff2e5.mp3",
    "duration": 1.268
  },
  "eight": {
    "src": "/numberblocks/media/voice-eight-ebb732005ea1.mp3",
    "duration": 0.65
  },
  "equals7": {
    "src": "/numberblocks/media/voice-equals7-c4ac44164fca.mp3",
    "duration": 1.225
  },
  "seven": {
    "src": "/numberblocks/media/voice-seven-594def41f9ae.mp3",
    "duration": 0.985
  },
  "equals6": {
    "src": "/numberblocks/media/voice-equals6-12b40c2f1996.mp3",
    "duration": 1.335
  },
  "six": {
  "src": "/numberblocks/media/voice-six-7b3e1952e994.wav",
  "duration": 0.877
}
},
  rate:24000,
  regions: {
    one: [0, 10512],
    two: [11832, 16080],
    three: [29232, 14880],
    four: [45432, 17760],
    five: [64512, 15480],
    plus: [81312, 17040],
    oneTarget: [99672, 14880],
    equals2: [115872, 27600],
    equals3: [144792, 24264],
    equals4: [170376, 29760],
    equals5: [201456, 29280],
    merge: [232056, 25920],
    split: [259296, 8520],
    add: [269136, 6120],
    on: [276576, 10248],
    chalk: [288144, 18960],
  },
  cues:"/numberblocks/media/voices-and-cues-2bb130238576.mp3",
  music:"/numberblocks/media/garden-music-421110f23a6c.mp3"
};

// Speech and action cues share one clock. The backing loop has its own source and gain.
const PlaygroundAudio = (() => {
  'use strict';
  const numbers = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const extraSamples = {};
  const playing = new Set();
  const bedLevel = .24, speechBedLevel = .12;
  let context, samples, musicBuffer, musicGain, musicSource, chalkSource;
  let enabled = true, active = false, musicOffset = 0, musicStart = 0;
  let speechEnd = 0, plusEnd = -1;

  let musicRequest;
  let wantsMusic = false;
  async function decode(url, decoder) {
    const response = await fetch(url);
    if (!response.ok) throw Error('Audio unavailable: ' + response.status);
    return decoder.decodeAudioData(await response.arrayBuffer());
  }
  async function prepare(limit=10) {
    const extras=limit>5?Object.entries(NumberSounds.extra):[];
    if (samples && extras.every(([key])=>extraSamples[key])) return;
    const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    // Decode cues without starting playback or consuming the first touch on iOS.
    const decoder = Offline ? new Offline(1, 1, 48000) : (context ||= new Audio());
    await Promise.all([
      samples ? Promise.resolve() : decode(NumberSounds.cues, decoder).then(buffer => {samples = buffer}),
      ...extras.map(async ([key, item]) => {
        if (!extraSamples[key]) extraSamples[key] = await decode(item.src, decoder);
      })
    ]);
  }
  function startMusic() {
    if (musicSource || !wantsMusic || !enabled || document.hidden) return;
    if (!musicBuffer) {
      if (!musicRequest) {
        musicRequest = decode(NumberSounds.music, context)
          .then(buffer => { musicBuffer = buffer; startMusic(); })
          .catch(() => {}).finally(() => { musicRequest = null; });
      }
      return;
    }
    const now = context.currentTime;
    musicGain = context.createGain();
    musicGain.gain.setValueAtTime(0, now);
    musicGain.gain.setTargetAtTime(bedLevel, now, .18);
    musicGain.connect(context.destination);
    musicSource = context.createBufferSource();
    musicSource.buffer = musicBuffer;
    musicSource.loop = true;
    musicSource.connect(musicGain);
    musicSource.start(now, musicOffset);
    musicStart = now;
    if (speechEnd > now) updateBed();
  }
  function stopMusic() {
    if (!musicSource) return;
    musicOffset = (musicOffset + context.currentTime - musicStart) % musicBuffer.duration;
    musicSource.stop(); musicSource.disconnect(); musicGain.disconnect();
    musicSource = musicGain = null;
  }
  function activate() {
    if (!enabled || document.hidden) return false;
    try {
      if (!context) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return false;
        context = new Audio();
      }
      active = true;
      if (context.state !== 'running') context.resume().catch(() => {});
      if (!samples) return false;
      wantsMusic = true;
      startMusic();
      return true;
    } catch { return false; }
  }
  function play(key, when, volume = null) {
    const extra = extraSamples[key];
    if(!extra&&!NumberSounds.regions[key])return null;
    const [offset, length] = extra ? [0, extra.duration * NumberSounds.rate] : NumberSounds.regions[key];
    const source = context.createBufferSource();
    source.buffer = extra || samples;
    source.connect(volume || context.destination);
    playing.add(source);
    source.onended = () => {
      playing.delete(source); source.disconnect();
      if (volume) volume.disconnect();
      if (chalkSource === source) chalkSource = null;
    };
    source.start(when, offset / NumberSounds.rate, length / NumberSounds.rate);
    return source;
  }
  function updateBed() {
    if (!musicGain) return;
    const now = context.currentTime, gain = musicGain.gain;
    gain.cancelScheduledValues(now);
    if (speechEnd > now) {
      gain.setTargetAtTime(speechBedLevel, now, .035);
      gain.setTargetAtTime(bedLevel, speechEnd + .10, .22);
    } else gain.setTargetAtTime(bedLevel, now, .16);
  }
  function say(key, when) {
    if(!play(key, when))return;
    speechEnd = when + (extraSamples[key]?.duration ?? NumberSounds.regions[key][1] / NumberSounds.rate);
    updateBed();
  }
  function stop() {
    for (const source of playing) source.stop();
    playing.clear(); chalkSource = null; speechEnd = 0; plusEnd = -1;
    updateBed();
  }
  function pick(n) {
    if (!activate()) return;
    stop(); say(numbers[n], context.currentTime);
  }
  function plus() {
    if (!activate()) return;
    const now = context.currentTime;
    if (now < plusEnd + .12) return;
    say('plus', Math.max(now, speechEnd + .045));
    plusEnd = speechEnd;
  }
  function merge(target, result) {
    if (!activate()) return;
    const now = context.currentTime, operandTime = Math.max(now + .43, speechEnd + .07);
    const victoryGain = context.createGain();
    victoryGain.connect(context.destination);
    victoryGain.gain.setValueAtTime(speechEnd > now ? .52 : .85, now);
    victoryGain.gain.setTargetAtTime(.34, operandTime - .065, .032);
    play('merge', now, victoryGain);
    say(target === 1 ? 'oneTarget' : numbers[target], operandTime);
    say('equals' + result, speechEnd + .13);
  }
  // Announce the complete expression in visual order, even when the right box was filled first.
  function equation(a,b,sum) {
    if(!activate())return 3450;
    stop();
    const now=context.currentTime, gain=context.createGain();
    gain.connect(context.destination);
    gain.gain.setValueAtTime(.71,now);gain.gain.setTargetAtTime(.26,now+.24,.045);
    play('merge',now,gain);
    say(numbers[a],now+.33);
    say('plus',speechEnd+.06);
    say(b===1?'oneTarget':numbers[b],speechEnd+.065);
    say('equals'+sum,speechEnd+.085);
    return Math.max(3650,(speechEnd-now)*1000+410);
  }
  function count(n, goal) {
    if (!activate()) return;
    stop();
    const now=context.currentTime;
    const gain=context.createGain();
    gain.gain.setValueAtTime(n===goal ? .59 : .9,now);
    // Leave the soft /s/ audible while the victory sound is playing.
    if(n===6)gain.gain.setTargetAtTime(.25,now+(n===goal ? .14 : .04),.028);
    gain.connect(context.destination);
    play(n===goal?'merge':'add',now,gain);
    say(numbers[n],now+(n===goal ? .22 : .09));
  }
  function effect(key) {
    if (!activate()) return;
    if (key === 'split') stop();
    play(key, context.currentTime);
  }
  function board(open) {
    if (chalkSource) { chalkSource.stop(); chalkSource = null; }
    if (open && activate()) chalkSource = play('chalk', context.currentTime);
  }
  function pause() { wantsMusic = false; stop(); stopMusic(); }
  function resume() { if (active && !document.hidden) activate(); }
  function setEnabled(on) {
    enabled = on;
    if (on) effect('on');
    else pause();
  }
  return {prepare, activate, pick, plus, merge, equation, count, effect, board, setEnabled, stop, pause, resume};
})();

(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const stage = get('stage'), layer = get('actors'), add = get('add'), split = get('split');
  const actions=document.querySelector('.actions');
  let sound=true;
  stage.addEventListener('pointerdown',e=>{
    if(!e.target.closest('#audio'))PlaygroundAudio.activate();
  },{capture:true});
  // Consume taps only in the action pad. WebKit can otherwise zoom on the
  // second touch, especially when the first tap just disabled a button.
  let pressedAction=null;
  actions.addEventListener('touchstart',e=>{
    pressedAction=e.touches.length===1?e.target.closest('button:enabled'):null;
  },{passive:true});
  actions.addEventListener('touchcancel',()=>{pressedAction=null});
  actions.addEventListener('touchend',e=>{
    const button=pressedAction;pressedAction=null;
    if(!e.cancelable||e.defaultPrevented)return; // leave native click handling intact
    e.preventDefault();
    if(!button||button.disabled||e.touches.length||e.changedTouches.length!==1)return;
    const {clientX,clientY}=e.changedTouches[0];
    if(document.elementFromPoint(clientX,clientY)?.closest('button')===button)button.click();
  },{passive:false});
  actions.addEventListener('dblclick',e=>e.preventDefault());
  get('audio').onclick=()=>{
    sound=!sound;const el=get('audio');el.querySelector('use').setAttribute('href',sound?'#sound':'#mute');el.setAttribute('aria-pressed',String(sound));el.setAttribute('aria-label',sound?'关闭声音':'开启声音');
    el.title=el.getAttribute('aria-label');PlaygroundAudio.setEnabled(sound);
  };

  let inFree=false;
  const back=get('change-mode'),boardPanel=get('board'), boardToggle=get('board-toggle'), recordList=get('records');
  const recordPager=get('record-pager'), recordPrevious=get('record-previous'), recordNext=get('record-next'), recordPageLabel=get('record-page');
  let snapSource=null, snapTarget=null, keyboardPiece=null;
  const records = new Set(), elById = new Map(), rigs = new Map();
  const recordRows = new Map(), recordsPerPage=5;
  let recordPage=0;
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  let pieces = [], active = null, serial = 0, drag = null;
  let lastW=0, lastH=0, frame=0, lastFrame=0;
  const total = () => pieces.reduce((sum,p)=>sum+p.n,0);
  const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
  function unit(){
    const H=stage.clientHeight,W=stage.clientWidth,figures=pieces.map(p=>NumberPuppets.geometry(p.n));
    const tallest=Math.max(205,...figures.map(g=>g.foot));
    const rowWidth=figures.reduce((sum,g)=>sum+g.span,0);
    const {left,right}=floorEdges();
    const gaps=Math.max(0,pieces.length-1)*.012+.018;
    const available=Math.max(.12,right-left-gaps);
    let scale=Math.min(H*.17,W * (H > W ? .24 : .14),H*(groundLine-.03)*100/tallest,W*available*100/Math.max(rowWidth,1));
    const board=surfaceRect(boardPanel),backKey=surfaceRect(back);
    const height=Math.max(1,...figures.map(g=>g.foot-g.py));
    const underControls=(H*groundLine-Math.max(board.b,backKey.b)-6)*100/height;
    if(scale>underControls){
      // An open board leaves a narrow strip on portrait screens. Prefer
      // placing the row below it when that keeps the characters larger.
      const room=Math.min(right,board.l/W-.012)-Math.max(left,backKey.r/W+.012)-gaps;
      const besideControls=W*room*100/Math.max(rowWidth,1);
      scale=Math.min(scale,Math.max(underControls,besideControls));
    }
    return scale;
  }
  function floorY(p){
    const g=NumberPuppets.geometry(p.n);
    return groundLine+(g.h-g.foot)*unit()/100/stage.clientHeight;
  }
  function size(p){
    const g=NumberPuppets.geometry(p.n),u=unit()/100;
    return {w:g.w*u,h:g.h*u};
  }
  function create(n,x,y,parts=null){return {id:++serial,n,x,y,parts}}
  function bounds(p,x=p.x,y=p.y){
    const {w,h}=size(p),cx=x*stage.clientWidth,by=y*stage.clientHeight;
    return {l:cx-w/2,t:by-h,r:cx+w/2,b:by,w,h};
  }
  function body(p){
    const g=NumberPuppets.geometry(p.n),b=bounds(p),u=b.w/g.w;
    return {l:b.l+g.left*u,r:b.l+(g.left+g.bw)*u,t:b.t+g.top*u,b:b.t+(g.top+g.bh)*u};
  }
  function contain(p,x,y){
    const W=stage.clientWidth,H=stage.clientHeight,g=NumberPuppets.geometry(p.n),u=unit()/100;
    const half=(g.span/2+3)*u/W;
    return {x:clamp(x,half,1-half),y:clamp(y,(g.h-g.py)*u/H+.008,floorY(p))};
  }
  function nearby(p){
    const a=body(p);let best=null,nearest=Infinity;
    for(const other of pieces){
      if(other===p||p.n+other.n>MAX_BLOCKS)continue;
      const b=body(other),dx=Math.max(a.l-b.r,b.l-a.r,0),dy=Math.max(a.t-b.b,b.t-a.b,0);
      if(Math.hypot(dx,dy)>Math.max(17,unit()*.43))continue;
      const d=Math.hypot((a.l+a.r-b.l-b.r)*.5,(a.t+a.b-b.t-b.b)*.3);
      if(d<nearest){best=other;nearest=d}
    }
    return best;
  }
  function surfaceRect(node){
    const r=node.getBoundingClientRect(),s=layer.getBoundingClientRect();
    return {l:r.left-s.left,t:r.top-s.top,r:r.right-s.left,b:r.bottom-s.top};
  }
  function floorEdges(){
    const W=stage.clientWidth,H=stage.clientHeight;
    const tools=surfaceRect(get('tools')),controls=surfaceRect(actions);
    return {left:H*groundLine>tools.t-4?tools.r/W+.012:.015,
      right:H*groundLine>controls.t-4?controls.l/W-.012:.984};
  }
  // Pack figures horizontally on the same ground. Transparent animation padding does not
  // participate in spacing. Only tall figures have to clear the two top corners.
  function groundLayout(){
    const W=stage.clientWidth,H=stage.clientHeight,u=unit()/100;
    const board=surfaceRect(boardPanel),backKey=surfaceRect(back),{left:floorLeft,right:floorRight}=floorEdges();
    const entries=pieces.map(p=>{
      const g=NumberPuppets.geometry(p.n),half=g.span*u/(2*W),top=H*groundLine-(g.foot-g.py)*u;
      const min=(top<backKey.b+5?Math.max(floorLeft,backKey.r/W+.012):floorLeft)+half;
      const max=(top<board.b+5?Math.min(floorRight,board.l/W-.012):floorRight)-half;
      return {p,half,x:p.fall?.toX??p.x,min,max};
    }).sort((a,b)=>a.x-b.x||a.p.id-b.p.id);
    // Project onto the available interval in two passes. A newly added piece can
    // make room by sliding its neighbours, without ever lifting them off the floor.
    let right=-1;
    for(const e of entries){
      e.x=Math.max(e.min,Math.min(e.max,e.x),right+e.half+.012);
      right=e.x+e.half;
    }
    let left=2;
    for(let i=entries.length-1;i>=0;i--){
      const e=entries[i];
      e.x=Math.min(e.x,e.max,left-e.half-.012);
      left=e.x-e.half;
    }
    // At very small viewport sizes the native-size controls can be taller than the
    // foreground. Keep every character on screen and give the button hit area priority.
    for(const e of entries){
      const q=e.p, x=clamp(e.x,e.half,1-e.half),y=floorY(q);
      if(q.fall){q.fall.toX=x;q.fall.toY=y}
      else {q.x=x;q.y=y}
    }
  }
  function drawPosition(p){
    const el=elById.get(p.id);if(!el)return;
    const s=size(p);
    Object.assign(el.style,{left:(p.x*100)+'%',top:(p.y*100)+'%',width:s.w+'px',height:s.h+'px',zIndex:drag?.id===p.id?'3':'2'});
    const g=NumberPuppets.geometry(p.n),u=unit()/100;
    const height=Math.max(0,floorY(p)-p.y), shadow=el.groundShadow;
    shadow.style.left=(p.x*stage.clientWidth+(g.left+g.bw/2-g.w/2)*u)+'px';
    shadow.style.top=(groundLine*100)+'%';
    shadow.style.width=(g.bw*u*(.87-.4*Math.min(1,height*3)))+'px';
    shadow.style.height=Math.max(3,7*u)+'px';shadow.style.opacity=String(.25/(1+height*8));
  }
  function spawnNode(p){
    const el=document.createElement('button');
    el.type='button';el.className='actor';el.dataset.value=p.n;el.setAttribute('aria-label','数字积木 '+p.n+'，可以拖动');
    el.innerHTML='<span class="actor-figure"><canvas aria-hidden="true"></canvas></span><span class="grab-area" aria-hidden="true"></span>';
    const g=NumberPuppets.geometry(p.n);
    const handle=el.querySelector('.grab-area');
    handle.style.inset=((g.py-5)/g.h*100)+'% '+((g.px-5)/g.w*100)+'% '+(6/g.h*100)+'%';
    const shadow=document.createElement('i');shadow.className='ground-shadow';shadow.setAttribute('aria-hidden','true');
    el.groundShadow=shadow;layer.prepend(shadow);
    const rig=NumberPuppets.make(el.querySelector('canvas'),p.n,p.id);
    rigs.set(p.id,rig);NumberPuppets.render(rig,0,unit(),0,reduced.matches);
    el.addEventListener('pointerdown',e=>startDrag(e,p));el.addEventListener('pointermove',e=>moveDrag(e,p));el.addEventListener('pointerup',e=>endDrag(e,p,false));el.addEventListener('pointercancel',e=>endDrag(e,p,true));
    el.addEventListener('lostpointercapture',e=>{if(drag?.id===p.id)endDrag(e,p,true)});
    el.addEventListener('keydown',e=>{
      if(drag)return;
      const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(delta){
        if(keyboardPiece!==p.id){PlaygroundAudio.pick(p.n);keyboardPiece=p.id}
        e.preventDefault();select(p);p.fall=null;Object.assign(p,contain(p,p.x+delta[0]*.035,p.y+delta[1]*.035));drawPosition(p);highlight(p,nearby(p));return}
      if(e.key==='Enter'||e.key===' '){e.preventDefault();select(p);const other=nearby(p);
        if(other){
          if(keyboardPiece!==p.id)PlaygroundAudio.pick(p.n);
          highlight(p,other);combine(p,other);
        }else {highlight();settle(p);update()}
        keyboardPiece=null;}
    });
    el.addEventListener('blur',()=>{
      if(drag)return;
      keyboardPiece=null;highlight();
      if(pieces.includes(p)&&!p.fall&&p.y<floorY(p)-.001){settle(p);drawPosition(p)}
    });
    layer.append(el);elById.set(p.id,el);
  }
  function highlight(source=null,target=null){
    if(!target)source=null;
    if(source===snapSource&&target===snapTarget)return;
    snapSource=source;snapTarget=target;
    for(const [id,el] of elById){
      el.classList.toggle('snap',id===source?.id||id===target?.id);
    }
    if(!drag)wake();
    if(target)PlaygroundAudio.plus();
  }
  function select(p){if(p.parts)active=p.id;updateSelection()}
  function target(){return pieces.find(p=>p.parts&&p.id===active)??pieces.filter(p=>p.parts).sort((a,b)=>b.id-a.id)[0]}
  function updateSelection(){
    const count=pieces.filter(p=>p.parts).length,t=target();
    for(const [id,el] of elById)el.classList.toggle('selected',count>1&&id===t?.id);
  }
  function update(){
    wake();
    if(snapTarget&&(!pieces.includes(snapTarget)||!pieces.includes(snapSource)))highlight();
    const ids=new Set(pieces.map(p=>p.id));
    for(const [id,el] of elById)if(!ids.has(id)){el.groundShadow.remove();el.remove();elById.delete(id);rigs.delete(id)}
    for(const p of pieces){if(!elById.has(p.id))spawnNode(p);drawPosition(p)}
    const count=total();
    add.disabled=count>=MAX_BLOCKS;split.disabled=!target();updateSelection();
    const t=get('tip');
    if(pieces.length===1&&count===1)t.textContent='点一下添积木。';
    else if(pieces.filter(p=>p.parts).length>1)t.textContent='选中积木可以拆开，两块碰在一起可以拼好。';
    else if(pieces.length>1)t.textContent='把两块积木碰一碰，亮起来就松手。';
    else if(count===MAX_BLOCKS)t.textContent='拼出十啦，点一下可以拆开。';
    else t.textContent='可以再添一块，也可以拆开。';
  }
  // Source rectangles include the original chalk grain and each group's arrangement.
  const chalkGroups=[null,[2,2,61,61,1],[2,67,121,62,2],[2,133,181,62,3],
    [2,199,121,121,2],[2,324,301,62,5]];
  const chalkSigns={'+':[2,390,36,37,1],'=':[2,431,36,29,1]};
  function chalkPicture(box,operator){
    const [x,y,w,h,cols]=box, ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg'), use=document.createElementNS(ns,'use');
    svg.setAttribute('viewBox',[x,y,w,h].join(' '));
    svg.setAttribute('class',operator?'chalk-operator':'chalk-picture');
    svg.style.setProperty('--cols',cols);svg.setAttribute('aria-hidden','true');
    // Clip the atlas to its source rectangle before the outer SVG letterboxes.
    // Otherwise narrow columns reveal neighboring chalk marks above/below Five.
    const crop=document.createElementNS(ns,'svg');
    crop.setAttribute('x',x);crop.setAttribute('y',y);crop.setAttribute('width',w);crop.setAttribute('height',h);
    crop.setAttribute('viewBox',[x,y,w,h].join(' '));crop.setAttribute('overflow','hidden');
    use.setAttribute('href','#chalk-art');crop.append(use);svg.append(crop);return svg;
  }
  function chalkNumber(n){
    if(n<=5)return chalkPicture(chalkGroups[n],false);
    // Reuse the approved chalk square without distorting its grain. Two rows of
    // five keep larger quantities readable at the same size as the old records.
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
    const cols=Math.min(n,5),rows=Math.ceil(n/cols);
    svg.setAttribute('viewBox',`0 0 ${cols*65} ${rows*65}`);
    svg.setAttribute('class','chalk-picture chalk-large');svg.setAttribute('aria-hidden','true');
    svg.dataset.count=n;svg.style.setProperty('--cols',cols);
    for(let i=0;i<n;i++){
      const cell=document.createElementNS(ns,'svg'),use=document.createElementNS(ns,'use');
      cell.setAttribute('x',(i%cols)*65);cell.setAttribute('y',Math.floor(i/cols)*65);
      cell.setAttribute('width',61);cell.setAttribute('height',61);cell.setAttribute('viewBox','2 2 61 61');
      use.setAttribute('href','#chalk-art');
      const filters={6:'hue-rotate(260deg) saturate(1.4)',8:'hue-rotate(315deg) saturate(1.6)',9:'grayscale(1) brightness(1.35)',10:'grayscale(1) brightness(2)'};
      use.style.filter=n===7?`hue-rotate(${[0,30,60,110,180,230,270][i]}deg) saturate(1.5)`:filters[n];
      cell.append(use);svg.append(cell);
    }
    return svg;
  }
  function setBoard(open){
    const chalk = get('chalk-art');
    if (open && !chalk.hasAttribute('href')) chalk.setAttribute('href',chalk.dataset.src);
    if(open === recordList.hidden)PlaygroundAudio.board(open);
    boardPanel.classList.toggle('is-open',open);
    boardToggle.setAttribute('aria-expanded',String(open));
    boardToggle.setAttribute('aria-label',open?'收起小黑板':'打开小黑板');
    recordList.hidden=!open;
    recordPager.hidden=!open;
  }
  function toggleBoard(){
    cancelHold();
    setBoard(recordList.hidden);
    groundLayout();pieces.forEach(drawPosition);wake();
  }
  boardToggle.addEventListener('click',toggleBoard);
  function renderRecords(){
    const pages=Math.max(1,Math.ceil(records.size/recordsPerPage));
    recordPage=clamp(recordPage,0,pages-1);
    recordList.replaceChildren(...[...recordRows.values()].slice(recordPage*recordsPerPage,(recordPage+1)*recordsPerPage));
    recordPrevious.disabled=recordPage===0;
    recordNext.disabled=recordPage===pages-1;
    recordPageLabel.textContent=(recordPage+1)+' / '+pages;
    recordPageLabel.setAttribute('aria-label','第 '+(recordPage+1)+' 页，共 '+pages+' 页');
  }
  function turnRecordPage(step){
    const next=clamp(recordPage+step,0,Math.max(0,Math.ceil(records.size/recordsPerPage)-1));
    if(next===recordPage)return;
    recordPage=next;renderRecords();
    if(!recordList.hidden)PlaygroundAudio.board(true);
  }
  recordPrevious.addEventListener('click',()=>turnRecordPage(-1));
  recordNext.addEventListener('click',()=>turnRecordPage(1));
  function clearRecords(){
    records.clear();recordRows.clear();recordPage=0;renderRecords();
  }
  function record(a,b){
    const small=Math.min(a,b),large=Math.max(a,b),key=small+'+'+large;
    if(small<1||small+large>MAX_BLOCKS)return;
    if(records.has(key)){
      recordPage=Math.floor([...records].indexOf(key)/recordsPerPage);
      renderRecords();return;
    }
    records.add(key);
    const row=document.createElement('li'), tokens=[small,'+',large,'=',small+large];
    row.dataset.sum=key;
    row.setAttribute('aria-label',small+'加'+large+'等于'+(small+large));
    for(const [index,token] of tokens.entries()){
      if(typeof token!=='number')continue;
      const hint=document.createElement('span');hint.className='chalk-number';
      hint.style.gridColumn=String(index+1);hint.style.gridRow='1';
      hint.textContent=token;hint.setAttribute('aria-hidden','true');row.append(hint);
    }
    for(const [index,token] of tokens.entries()){
      const sign=typeof token==='string',picture=sign?chalkPicture(chalkSigns[token],true):chalkNumber(token);
      picture.style.gridColumn=String(index+1);picture.style.gridRow='2';row.append(picture);
    }
    recordRows.set(key,row);
    recordPage=Math.floor((records.size-1)/recordsPerPage);renderRecords();
  }
  function animate(now){
    frame=0;if(!inFree)return;
    const dt=lastFrame ? Math.min(.05,(now-lastFrame)/1000) : 1/60;
    // A held puppet follows every display frame; idle drawings need only 30 frames per second.
    if(!drag&&lastFrame&&now-lastFrame<31){frame=requestAnimationFrame(animate);return}
    lastFrame=now;const u=unit();
    let movingTarget=false;
    for(const p of pieces){
      if(p.fall){
        movingTarget=true;
        const t=clamp((now-p.fall.start)/p.fall.duration,0,1);
        const eased=t*t*(3-2*t),end=p.fall;
        p.x=end.fromX+(end.toX-end.fromX)*eased;p.y=end.fromY+(end.toY-end.fromY)*(end.arc===undefined?t*t:eased)
          -(end.arc??0)*4*t*(1-t);
        drawPosition(p);
        if(t===1){p.fall=null;rigs.get(p.id).land=1}
      }
    }
    // A piece may land beside a held one without another pointermove.
    if(movingTarget&&drag?.moved){
      const held=pieces.find(p=>p.id===drag.id);
      if(held)highlight(held,nearby(held));
    }
    for(const p of pieces){
      const item=rigs.get(p.id);if(!item)continue;
      const other=pieces.filter(q=>q!==p).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
      const scan=Math.tanh(2.2*Math.sin(now/2160+p.id*1.91));
      let look=.87*scan;
      if(drag?.id===p.id)look=clamp(item.driveX*.22,-1,1);
      else if(other){
        const towards=Math.sign(other.x-p.x);
        look=drag?.id===other.id?towards:towards*.57+.37*scan;
      }
      const lit=p===snapSource||p===snapTarget;
      NumberPuppets.render(item,dt,u,look,reduced.matches,lit);
      if(lit)NumberPuppets.lightPose(item,u);
    }
    if(!document.hidden && (!reduced.matches || drag || pieces.some(p=>p.fall))) frame=requestAnimationFrame(animate);
  }
  function wake(){
    if(inFree&&!frame&&!document.hidden){lastFrame=0;frame=requestAnimationFrame(animate)}
  }
  reduced.addEventListener('change',wake);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      PlaygroundAudio.pause();keyboardPiece=null;highlight();
      if(frame)cancelAnimationFrame(frame);frame=0;lastFrame=0;
      if(drag)cancelHold();
    }else {if(document.hasFocus())PlaygroundAudio.resume();wake()}
  });
  function dropFrom(p,fromX,fromY,delay=0){
    const height=Math.max(0,p.y-fromY),sideways=Math.abs(p.x-fromX)*stage.clientWidth;
    if(reduced.matches||(height*stage.clientHeight<1&&sideways<2))return;
    p.fall={start:performance.now()+delay,duration:clamp(Math.sqrt(height/1.85)*1000,145,610),
      fromX,fromY,toX:p.x,toY:p.y};
    p.x=fromX;p.y=fromY;
  }
  function settle(p){
    const fromX=p.x,fromY=p.y;p.fall=null;groundLayout();
    dropFrom(p,fromX,Math.min(fromY,p.y));
  }
  // Both transformations use this same star-and-ring burst. The split burst lives
  // on the stage's afterimage, so replacing the parent cannot cut it short.
  function burst(host,x,y,radius,kind){
    const splitBurst=kind==='split', added=kind==='add';
    const fx=document.createElement('span');
    fx.className='fusion-light '+kind+'-burst';
    fx.setAttribute('aria-hidden','true');fx.style.left=x;fx.style.top=y;
    fx.style.setProperty('--radius',radius+'px');
    for(let i=0;i<(added?0:2);i++){
      const ring=document.createElement('i');ring.className='fusion-ring ring-'+i;fx.append(ring);
    }
    const count=added?10:splitBurst?20:14;
    for(let i=0;i<count;i++){
      const ray=document.createElement('i'),angle=i*2*Math.PI/count-.15;
      const far=radius*(i%2?1.23:1.47);
      ray.className=i%2?'fusion-ray':'fusion-star';
      ray.style.setProperty('--x',Math.cos(angle)*far+'px');ray.style.setProperty('--y',Math.sin(angle)*far+'px');
      ray.style.setProperty('--a',angle+'rad');ray.style.setProperty('--wait',((added?12:120)+i%3*26)+'ms');fx.append(ray);
    }
    host.append(fx);setTimeout(()=>fx.remove(),splitBurst?1330:930);
  }
  function arrivalLight(p,kind){
    const el=elById.get(p.id),g=NumberPuppets.geometry(p.n);
    const added=kind==='add';
    const radius=added?unit()*.77:clamp((g.bw*.44+g.bh*.18)*unit()/100,unit()*.92,unit()*2.08);
    burst(el,(g.left+g.bw/2)/g.w*100+'%',(g.top+g.bh*.49)/g.h*100+'%',radius,kind);
    const pose=added?'just-added':'just-merged';
    el.classList.add(pose);setTimeout(()=>el.classList.remove(pose),added?620:740);
  }
  function addOne(){
    if(total()>=MAX_BLOCKS||drag)return;
    const p=create(1,.69,0);pieces.push(p);
    groundLayout();update();arrivalLight(p,'add');PlaygroundAudio.effect('add');
  }
  function combine(a,b){
    if(a===b||!pieces.includes(a)||!pieces.includes(b)||a.n+b.n>MAX_BLOCKS)return;
    const x=(a.x+b.x)/2,n=a.n+b.n;
    const foot=Math.max(a.y-floorY(a)+groundLine,b.y-floorY(b)+groundLine);
    const before=reduced.matches?[]:[a,b].map(p=>{
      const src=rigs.get(p.id).canvas,ghost=document.createElement('canvas');
      ghost.width=src.width;ghost.height=src.height;ghost.getContext('2d').drawImage(src,0,0);
      return {ghost,rect:bounds(p),body:body(p)};
    });
    const merged=create(n,x,0,[a,b]);
    pieces=pieces.filter(p=>p!==a&&p!==b);pieces.push(merged);
    groundLayout();
    const from=contain(merged,merged.x,merged.y+(foot-groundLine));
    dropFrom(merged,merged.x,from.y,185);
    active=merged.id;highlight();update();record(a.n,b.n);
    const dest=body(merged),cx=(dest.l+dest.r)/2,cy=(dest.t+dest.b)/2;
    for(const {ghost,rect,body:source} of before){
      ghost.className='merge-ghost';ghost.dataset.result=merged.id;ghost.setAttribute('aria-hidden','true');
      Object.assign(ghost.style,{left:rect.l+'px',top:rect.t+'px',width:rect.w+'px',height:rect.h+'px'});
      const sx=(source.l+source.r)/2,sy=(source.t+source.b)/2;
      ghost.style.transformOrigin=(sx-rect.l)+'px '+(sy-rect.t)+'px';
      ghost.style.setProperty('--shift','translate('+(cx-sx)+'px,'+(cy-sy)+'px) scale(.46)');
      layer.append(ghost);setTimeout(()=>ghost.remove(),190);
    }
    arrivalLight(merged,'merge');PlaygroundAudio.merge(b.n,n);
  }
  function splitEffect(p){
    for(const ghost of layer.querySelectorAll('.merge-ghost'))if(ghost.dataset.result===String(p.id))ghost.remove();
    const g=NumberPuppets.geometry(p.n),region=bounds(p),torso=body(p);
    const width=torso.r-torso.l,height=torso.b-torso.t;
    const fx=document.createElement('div');
    fx.className='split-effect';fx.setAttribute('aria-hidden','true');
    Object.assign(fx.style,{left:region.l+'px',top:region.t+'px',width:region.w+'px',height:region.h+'px'});
    const src=rigs.get(p.id).canvas;
    if(!reduced.matches){
      const ghost=document.createElement('canvas');
      ghost.width=src.width;ghost.height=src.height;ghost.getContext('2d').drawImage(src,0,0);
      ghost.className='split-parent';fx.append(ghost);
    }
    const sx=torso.l-region.l+width*.5,sy=torso.t-region.t+height*.5;
    const radius=clamp(width*.46+height*.19,unit()*1.05,unit()*2.12);
    burst(fx,sx+'px',sy+'px',radius,'split');
    layer.append(fx);setTimeout(()=>fx.remove(),1360);
    return {x:(torso.l+torso.r)/2,y:region.t+g.foot*unit()/100};
  }
  function splitArrival(p,origin,side,now){
    const el=elById.get(p.id);
    el.classList.add('split-child');setTimeout(()=>el.classList.remove('split-child'),1080);
    const ping=document.createElement('i'),geom=NumberPuppets.geometry(p.n);
    ping.className='split-landing';ping.setAttribute('aria-hidden','true');
    ping.style.left=(geom.left+geom.bw/2)/geom.w*100+'%';
    ping.style.top=geom.foot/geom.h*100+'%';ping.style.width=Math.min(unit()*1.35,geom.bw*unit()/80)+'px';
    el.append(ping);setTimeout(()=>ping.remove(),1300);
    if(reduced.matches)return;
    const g=NumberPuppets.geometry(p.n),W=stage.clientWidth,H=stage.clientHeight,u=unit()/100;
    const destination={x:p.x,y:p.y};
    const startX=(origin.x+(g.w/2-g.left-g.bw/2)*u+side*unit()*.12)/W;
    const startY=origin.y/H+(g.h-g.foot)*u/H;
    const start=contain(p,startX,startY);
    const headroom=(start.y*H-(g.h-g.py)*u-5)/H;
    p.fall={start:now+242,duration:536,fromX:start.x,fromY:start.y,toX:destination.x,toY:destination.y,
      arc:Math.max(0,Math.min(.070,unit()*.49/H,headroom))};
    p.x=start.x;p.y=start.y;drawPosition(p);
  }
  function separate(){
    const p=target();if(!p||drag)return;
    const [a,b]=p.parts,rest=pieces.filter(q=>q!==p);
    const origin=splitEffect(p),now=performance.now();
    a.fall=b.fall=null;
    pieces=[...rest,a,b];
    const W=stage.clientWidth,d=(size(a).w+size(b).w)/4/W+unit()*.55/W;
    a.x=p.x-d;b.x=p.x+d;groundLayout();
    active=(b.parts?b:a.parts?a:null)?.id??null;update();
    splitArrival(a,origin,-1,now);splitArrival(b,origin,1,now);
    PlaygroundAudio.effect('split');
  }
  function startDrag(e,p){
    if(drag||e.button!==0)return;
    e.preventDefault();keyboardPiece=null;highlight();select(p);PlaygroundAudio.pick(p.n);
    wake();
    p.fall=null;
    const el=elById.get(p.id);
    drag={id:p.id,pointer:e.pointerId,startX:e.clientX,startY:e.clientY,x:p.x,y:p.y,moved:false,
      lastX:e.clientX,lastY:e.clientY,lastTime:e.timeStamp};
    const rect=el.getBoundingClientRect(),g=NumberPuppets.geometry(p.n);
    NumberPuppets.hold(rigs.get(p.id),(e.clientX-rect.left)*g.w/rect.width,(e.clientY-rect.top)*g.h/rect.height);
    el.classList.remove('split-child','just-added');el.setPointerCapture(e.pointerId);el.classList.add('dragging');el.style.zIndex='3';
  }
  function moveDrag(e,p){
    if(drag?.id!==p.id||drag.pointer!==e.pointerId)return;
    const d=drag,dx=e.clientX-d.startX,dy=e.clientY-d.startY;
    if(!d.moved&&Math.hypot(dx,dy)<3)return;
    d.moved=true;
    const dt=clamp((e.timeStamp-d.lastTime)/1000,1/180,.12),u=unit();
    if(e.clientX!==d.lastX||e.clientY!==d.lastY)NumberPuppets.pull(rigs.get(p.id),(e.clientX-d.lastX)/dt/u,(e.clientY-d.lastY)/dt/u);
    d.lastX=e.clientX;d.lastY=e.clientY;d.lastTime=e.timeStamp;
    Object.assign(p,contain(p,d.x+dx/stage.clientWidth,d.y+dy/stage.clientHeight));
    drawPosition(p);highlight(p,nearby(p));
  }
  function endDrag(e,p,cancelled){
    if(drag?.id!==p.id||drag.pointer!==e.pointerId)return;
    if(!cancelled&&e.type==='pointerup')moveDrag(e,p);
    const d=drag,other=snapSource===p?snapTarget:null;drag=null;
    NumberPuppets.release(rigs.get(p.id));
    const el=elById.get(p.id);el.classList.remove('dragging');
    if(el.hasPointerCapture(e.pointerId))el.releasePointerCapture(e.pointerId);highlight();
    if(cancelled){PlaygroundAudio.stop();p.x=d.x;p.y=d.y;settle(p);update();return}
    if(other){combine(p,other);return}
    settle(p);
    update();
  }
  function cancelHold(){
    if(!drag)return;
    const p=pieces.find(q=>q.id===drag.id);
    if(p)endDrag({pointerId:drag.pointer},p,true);
  }
  window.addEventListener('blur',()=>{cancelHold();keyboardPiece=null;highlight();PlaygroundAudio.pause()});
  window.addEventListener('focus',PlaygroundAudio.resume);
  window.addEventListener('pagehide',PlaygroundAudio.pause);
  window.addEventListener('pageshow',PlaygroundAudio.resume);
  function reset(feedback=false){
    PlaygroundAudio.stop();keyboardPiece=null;highlight();cancelHold();
    layer.querySelectorAll('.merge-ghost,.split-effect,.reset-ghost,.fusion-light').forEach(e=>e.remove());
    if(feedback&&!reduced.matches){
      for(const p of pieces){
        const src=rigs.get(p.id)?.canvas;if(!src)continue;
        const ghost=document.createElement('canvas'),box=bounds(p);
        ghost.width=src.width;ghost.height=src.height;ghost.getContext('2d').drawImage(src,0,0);
        ghost.className='reset-ghost';ghost.setAttribute('aria-hidden','true');
        Object.assign(ghost.style,{left:box.l+'px',top:box.t+'px',width:box.w+'px',height:box.h+'px'});
        layer.append(ghost);setTimeout(()=>ghost.remove(),380);
      }
    }
    pieces=[create(1,.495,.802)];active=null;clearRecords();setBoard(false);groundLayout();update();wake();
    if(feedback){arrivalLight(pieces[0],'reset');PlaygroundAudio.effect('on')}
  }
  document.addEventListener('keydown',e=>{
    if(inFree&&e.key==='Escape'){cancelHold();if(!recordList.hidden){toggleBoard();boardToggle.focus()}}
  });
  function enterFree(){
    inFree=true;
    add.onclick=addOne;split.onclick=separate;
    get('reset').onclick=()=>{PlaygroundAudio.activate();reset(true)};
    reset();
  }
  function leaveFree(){
    cancelHold();inFree=false;
    if(frame)cancelAnimationFrame(frame);
    frame=lastFrame=0;
  }
  new ResizeObserver(()=>{
    if(!inFree||(stage.clientWidth===lastW&&stage.clientHeight===lastH))return;
    cancelHold();lastW=stage.clientWidth;lastH=stage.clientHeight;
    for(const p of pieces)p.fall=null;groundLayout();update();
  }).observe(stage);
  const loading = get('loading'), retry = loading.querySelector('button'), progress = loading.querySelector('progress');
  async function start() {
    retry.hidden = true;
    progress.hidden = false;
    try {
      await Promise.all([NumberPuppets.prepare(), PlaygroundAudio.prepare().catch(()=>{})]);
    } catch {
      progress.hidden = true;
      retry.hidden = false;
      return;
    }
    PlayScreens.start({enterFree,leaveFree});
    stage.inert = false;
    stage.setAttribute('aria-busy', 'false');
    loading.remove();
  }
  retry.onclick = start;
  start();
})();
