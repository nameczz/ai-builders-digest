// Lesson and number-picker art only. Free play renders the original sprites.
const BlockCast=(()=>{
  'use strict';
  // Face coordinates are percentages of *one* square, in every pose. The
  // transparent margin lets rims, eyebrows and hair project past its edges.
  const portraits={};
  const lenses={
    // centre pair, height, white radii, pupil radii, corner radius, lid
    2:[[25,75],25,17,23,10,13.5,0,'#733361'],
    3:[[27,73],43,15.3,15.5,7.8,8.3,0,'#d78b16'],
    4:[[25,75],34,15,15,6.6,7,8,'#205316'],
    5:[[20,80],36,17,20,10,12,0,'#113665'],
    6:[[6,94],20,14,13,6.3,7,0,'#ce0e2c'],
    7:[[20,80],28,24,12.5,6,6.5,11,'#ccac19'],
    8:[[24,76],29,18,20,10.5,12,0,'#5e1e3e'],
    9:[[21,79],32,16,14,6.5,7,8,'#424c63'],
    10:[[7,93],38,16.5,20.5,9,11.5,0,'#e70e20']
  };
  function tint(c,top,bottom,...colors){
    const g=c.createLinearGradient(0,top,0,bottom);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function oval(c,x,y,rx,ry,color){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    if(color){c.fillStyle=color;c.fill()}
  }
  function rect(c,x,y,w,h,r,color){
    BlockLessons.rounded(c,x,y,w,h,r);c.fillStyle=color;c.fill();
  }
  function path(c,d,color,width=0){
    const shape=new Path2D(d);
    if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke(shape)}
    else {c.fillStyle=color;c.fill(shape)}
  }
  function aperture(c,x,y,rx,ry,corner){
    if(corner)BlockLessons.rounded(c,x-rx,y-ry,rx*2,ry*2,corner);
    else oval(c,x,y,rx,ry);
  }
  function starRim(c,x,y,r,color){
    c.beginPath();
    for(let i=0;i<10;i++){
      const a=Math.PI*i/5,d=i%2?r*.645:r;
      c[i?'lineTo':'moveTo'](x+d*Math.sin(a),y-d*Math.cos(a));
    }
    c.closePath();c.fillStyle=c.strokeStyle=color;c.lineWidth=4;c.fill();c.stroke();
  }
  function frames(c,n){
    const [xs,y]=lenses[n];
    function brows(color){
      for(const x of xs){
        c.save();c.translate(x,-6);c.rotate(x<50?-.23:.23);
        rect(c,-22.5,-10,45,20,n===4?2:4,color);
        if(n===4)rect(c,-.65,-10,1.3,20,.4,'#10340777');
        c.restore();
      }
    }
    switch(n){
      case 2:{
        const purple=tint(c,-7,56,'#a15b94','#824379','#752e68','#60244c');
        rect(c,-8,17,116,15,2,purple);
        for(const x of xs)oval(c,x,y,25,31,purple);
        break;
      }
      case 3:{
        // Three's existing cap has a high middle tip and a curved lower edge.
        const gold=tint(c,22,64,'#ffc229','#f8a412','#db8010');
        for(const x of xs)oval(c,x,y,21,21,gold);
        const cap=tint(c,-26,27,'#ff4350','#ef1a2b','#cd1023');
        path(c,'M7 26C2 16 -5 -10 3 -13Q17 -13 34 9C40 -37 60 -37 66 9Q83 -13 97 -13C105 -10 98 16 93 26Q50 1 7 26Z',cap);
        for(const [x,v] of [[2,-16],[50,-30],[98,-16]])
          oval(c,x,v,6.2,6.2,tint(c,v-6,v+6,'#fff26d','#ffdc17','#dfab05'));
        break;
      }
      case 4:
        for(const x of xs)rect(c,x-21,y-21,42,43,12,tint(c,13,56,'#205516','#103f0b','#266b14'));
        brows(tint(c,-12,10,'#307024','#184d13'));
        break;
      case 5:{
        const blue=tint(c,4,70,'#24619b','#183967','#14284c');
        rect(c,32,29,42,14,4,blue);
        oval(c,80,y,26,28,blue);
        starRim(c,20,y,33,blue);
        break;
      }
      case 6:{
        const red=tint(c,-14,39,'#ff4759','#ec0c29','#b0001f');
        for(const x of xs){
          c.save();c.translate(x,y);c.scale(x<50?1:-1,1);
          path(c,'M-11 -9L-18 -25M-2 -14L-7 -32M7 -12L6 -29',red,7);
          oval(c,0,0,18.5,18,red);c.restore();
        }
        c.save();c.shadowBlur=c.shadowOffsetY=0;
        for(const x of [39,61])for(const v of [11,32,53])oval(c,x,v,8.2,8.2,'#9093ff');
        c.restore();break;
      }
      case 7:{
        for(const [i,color] of BlockLessons.rainbow.entries()){
          const dx=3-i;
          c.save();c.translate(50+dx*11,10);c.rotate(dx*.145);
          rect(c,-9,-[46,58,47,57,44,56,43][i],18,64,1.7,color);c.restore();
        }
        const gold=tint(c,9,47,'#ffee3d','#d2ae0e');
        rect(c,30,14,40,21,5,gold);
        for(const x of xs)rect(c,x-30,9,60,38,16,gold);
        break;
      }
      case 8:{
        const wine=tint(c,-6,59,'#70334e','#59203d','#48132e','#742a51');
        path(c,'M12 4L-17 -6L-5 13L-27 16L-9 28L-27 40L-5 43L-17 60L15 51L50 42L85 51L117 60L105 43L127 40L109 28L127 16L105 13L117 -6L88 4L50 9Z',wine);
        for(const x of xs)oval(c,x,y,30,29,wine);
        break;
      }
      case 9:
        for(const x of xs)rect(c,x-21,y-21,42,43,10,tint(c,11,53,'#526075','#343d52','#252f43'));
        brows(tint(c,-11,11,'#505e77','#313c50'));
        break;
      case 10:{
        const red=tint(c,1,76,'#ff3742','#eb081d','#c90613');
        for(const x of xs)starRim(c,x,y,37.5,red);
        break;
      }
    }
  }
  function smile(c,n){
    const pink=tint(c,64,96,'#ff8590','#fb626a','#bd324a');
    const plum=tint(c,65,96,'#8d3c65','#70224f','#5d1d42');
    // Lip silhouette, inner mouth and top teeth share one set of landmarks.
    function open(outline,lip,inside,teeth,tongue){
      path(c,outline,lip);c.shadowBlur=c.shadowOffsetY=0;
      path(c,inside,'#210f1d');path(c,teeth,'#fffaf3');
      if(tongue)path(c,tongue,'#ef9ba3');
    }
    switch(n){
      case 2:path(c,'M27 68 Q41 79 63 78',pink,12);break;
      case 3:
        open('M21 76Q19 68 29 71Q49 76 71 73Q82 71 78 81C70 101 28 99 21 76Z',
          tint(c,69,95,'#ff4150','#ee182f','#bc1120'),
          'M28 77Q49 83 72 79C65 92 36 91 28 77Z','M33 78Q50 83 67 80L64 85Q52 89 37 84Z');
        break;
      case 4:
        open('M20 64 Q20 56 29 61 Q47 70 62 67 Q72 65 66 77 C56 99 25 97 20 64Z',
          tint(c,60,93,'#347326','#194919','#327329'),
          'M29 69Q42 77 59 74C51 88 35 88 29 69Z','M32 71Q46 78 56 75Q47 83 32 71Z');
        break;
      case 5:
        open('M18 71Q17 61 27 66 Q41 72 56 68Q66 66 61 78C53 104 20 103 18 71Z',pink,
          'M26 73Q41 79 55 75C49 94 29 96 26 73Z','M27 73Q41 78 55 75L52 80Q40 83 28 77Z','M32 85Q40 82 49 85Q40 93 32 85Z');
        break;
      case 6:
        open('M22 72Q20 64 29 67Q48 72 75 64 Q87 61 81 75C73 98 26 98 22 72Z',
          tint(c,63,94,'#fa85b4','#e65a9e','#9e285d'),
          'M31 74Q53 79 74 70C67 87 37 88 31 74Z','M32 74Q55 78 74 70L71 75Q53 81 35 77Z','M42 81Q51 78 62 81Q51 85 42 81Z');
        break;
      case 7:
        open('M29 68 Q27 59 37 63 Q64 68 83 54 Q93 49 91 63 C86 102 32 107 29 68Z',
          tint(c,56,95,'#fcea3e','#dfbc15','#fce138'),
          'M36 69Q62 75 84 61C81 89 42 95 36 69Z','M36 69Q62 75 84 61L81 67Q59 80 38 73Z');
        break;
      case 8:path(c,'M22 75 Q39 90 70 89',plum,15.5);break;
      case 9:path(c,'M30 72 Q54 82 76 66',tint(c,59,84,'#566278','#3c465b','#273246'),14.5);break;
      case 10:
        open('M32 75Q31 68 39 70 Q54 74 67 67 Q76 62 73 73C70 101 38 105 32 75Z',
          tint(c,65,96,'#ffd8d3','#e6afa8','#c68e89'),
          'M39 75Q56 79 67 72 C62 92 45 93 39 75Z','M40 75Q56 79 67 72L65 76 Q53 82 42 78Z','M47 85Q53 82 60 85Q54 89 47 85Z');
    }
  }
  function portrait(n){
    if(portraits[n])return portraits[n];
    const layer=document.createElement('canvas');
    layer.width=layer.height=640;
    const c=layer.getContext('2d');
    c.translate(160,160);c.scale(3.2,3.2);
    c.lineCap=c.lineJoin='round';
    c.shadowBlur=7;c.shadowOffsetY=8;c.shadowColor='#260c285c';
    frames(c,n);smile(c,n);
    c.shadowBlur=c.shadowOffsetY=0;
    const [xs,y,rx,ry,,,corner]=lenses[n];
    for(const x of xs){
      aperture(c,x,y,rx,ry,corner);
      c.fillStyle=tint(c,y-ry,y+ry,'#dbd8e3','#fff','#fff','#fcfbff');c.fill();
      c.strokeStyle=n===9?'#353e52':'#2c142331';c.lineWidth=1.25;c.stroke();
    }
    return portraits[n]={layer,cx:50,cy:50,side:100};
  }
  function face(c,g,x,y,size,t,quiet){
    const n=g.sprite.n,{layer,cx,cy,side}=portrait(n);
    const [xs,v,rx,ry,pw,ph,corner,lid]=lenses[n];
    const k=size/side,look=quiet?0:Math.sin(t*1.9)*.64;
    const blink=quiet?0:Math.max(0,1-Math.abs(t%3.95-2.45)/.1);
    c.save();c.translate(x,y);c.scale(k,k);c.translate(-cx,-cy);
    c.drawImage(layer,-50,-50,200,200);
    for(const u of xs){
      c.save();aperture(c,u,v,rx,ry,corner);c.clip();
      const px=u+look*(rx-pw)*.58,py=v+(n===9?-2:0);
      oval(c,px,py,pw,ph,'#09070c');
      oval(c,px+pw*.35,py-ph*.37,pw*.19,pw*.19,'#fff');
      if(n===9||n===6||n===3){
        c.fillStyle=lid;c.fillRect(u-rx-1,v+(n===9?0:4),rx*2+2,ry+1);
      }
      if(blink>0){c.fillStyle=lid;c.fillRect(u-rx,v-ry,rx*2,ry*2*blink)}
      c.restore();
    }
    c.restore();
  }
  const digits={
    4:'M.19 0 L0 .31 H.34 M.25 .17V.46',
    5:'M.29 0H.03L.02 .2Q.3 .13 .3 .32Q.3 .51 .025 .43',
    6:'M.27 .01Q.02 -.02 .012 .31C.015 .52 .31 .51 .31 .31C.31 .14 .05 .14 .012 .31',
    7:'M0 .01H.32L.115 .455',
    8:'M.16 .215C-.034 .214 -.03 0 .16 0C.35 0 .35 .214 .16 .215C-.05 .216 -.05 .46 .16 .46C.375 .46 .375 .216 .16 .215Z',
    9:'M.04 .45Q.30 .48 .30 .145C.29 -.045 .01 -.045 .01 .145C.01 .338 .30 .318 .30 .145',
    10:'M0 .01V.455 M.20 .23C.20 -.08 .50 -.08 .50 .23C.50 .54 .20 .54 .20 .23Z'
  };
  const numbers=Object.fromEntries(Object.entries(digits).map(([n,d])=>[n,new Path2D(d)]));
  const colorCache=new Map();
  function tile(c,x,y,color,buttons=false){
    const key=buttons?color+':buttons':color;
    let a=colorCache.get(key);
    if(!a){
      a=document.createElement('canvas');a.width=a.height=240;
      const p=a.getContext('2d');
      BlockLessons.rounded(p,0,0,240,240,12);
      p.clip();p.fillStyle=color;p.fillRect(0,0,240,240);
      const shade=p.createLinearGradient(0,0,60,240);
      shade.addColorStop(0,'#ffffff2e');shade.addColorStop(.24,'#ffffff00');
      shade.addColorStop(.77,'#00000000');shade.addColorStop(1,color===BlockLessons.palette[10]?'#32424108':'#42113b13');
      p.fillStyle=shade;p.fillRect(0,0,240,240);
      BlockLessons.rounded(p,3,3,234,234,10);p.strokeStyle=color===BlockLessons.palette[10]?'#5f6b6915':'#00000016';p.lineWidth=6;p.stroke();
      BlockLessons.rounded(p,6,5,228,227,8);p.strokeStyle='#ffffff46';p.lineWidth=3;p.stroke();
      if(buttons){
        // Three buttons remain centred on the same square in every pose.
        p.shadowColor='#ab48174a';p.shadowBlur=5;p.shadowOffsetY=4;
        for(const cy of [50,120,190])
          oval(p,120,cy,26,26,tint(p,cy-26,cy+26,'#ff4553','#f51c30','#c50e1c'));
      }
      colorCache.set(key,a);
    }
    c.drawImage(a,x,y,1.002,1.002);
  }
  // Calibrated sockets for the existing limb textures. They move relative to
  // the outer edge of each row rather than to the original rigid torso.
  const joins={
    4:[.23,.13,.41,1],5:[.10,.18,.38,.79],6:[.43,.43,.52,1],
    7:[.37,.23,.40,.72],8:[.48,.48,.64,.9],9:[.37,.44,.45,.97],10:[.42,.40,.45,.83]
  };
  const soles={6:[953,959],7:[802,804],8:[653,653],9:[799,799],10:[979,979]};
  function limb(c,g,id,x,y,rotation,scale,foot){
    const u=scale/g.sprite.unit;
    c.save();
    if(g.cutout){
      const part=g.cutout.limbs[id],[a,b]=part.pivot;
      if(foot)y-=(soles[g.sprite.n][id%2]-b)*u;
      c.translate(x,y);c.rotate(rotation);
      if(part.layer)c.drawImage(part.layer,-a*u,-b*u,part.layer.width*u,part.layer.height*u);
    }else{
      const [sx,sy,w,h,dx,dy]=g.sprite.parts[id+1], [a,b]=g.sprite.anchors[id];
      if(foot)y-=(dy+h-b)*u;
      c.translate(x,y);c.rotate(rotation);
      c.drawImage(g.image,sx,sy,w,h,(dx-a)*u,(dy-b)*u,w*u,h*u);
    }
    c.restore();
  }
  function draw(c,cells,t,quiet,cheer=0,menu=false){
    const n=cells.length,g=NumberPuppets.geometry(n),box=BlockLessons.bounds(cells);
    const {l,r,t:top,b,rows}=box;
    const row=y=>cells.filter(p=>p[1]===y).map(p=>p[0]).sort((a,b)=>a-b);
    const base=row(b),first=row(top),center=(l+r+1)/2;
    // Anchor to an occupied square. A tie goes to the left cell, even
    // when the player added the right one first. A hollow top stays hollow.
    const head=n===7?first[0]:first.reduce((a,x)=>Math.abs(x+.5-center)<Math.abs(a+.5-center)?x:a);
    const hx=head+.5;
    const [dl,dr,ay,armSize]=joins[n],arms=n===8?Math.min(rows,3):1;
    const ground=b+1+BlockLessons.legHeight[n];
    for(let i=0;i<2;i++){
      const side=i?1:-1;
      const foot=base.length===1?base[0]+.5+side*.18:base[i?base.length-1:0]+.5;
      limb(c,g,n===8?i+6:i+2,foot,ground,0,n===8&&base.length===1 ? .77:1,true);
      const col=i?r:l;
      const ys=cells.filter(p=>p[0]===col).map(p=>p[1]).sort((a,b)=>a-b);
      // Leave room for Eight’s mask above the upper pair of tentacles.
      if(n===8&&ys.length>arms&&ys[0]===top)ys.shift();
      for(let j=0;j<arms;j++){
        const row=ys[Math.min(ys.length-1,Math.floor(ys.length*(j+.5)/arms))];
        const y=row+(n===8&&row===top&&col===head&&rows>1 ? .32:0);
        const wave=quiet?0:Math.sin(t*(cheer?8:3)+j*.85+i)*(.075+cheer*.075);
        const angle=(n===7&&i?-.94:0)-side*(cheer*(n===8 ? .06:.32)+wave);
        const size=armSize*(n===8&&ys.length<arms ? .72:1);
        limb(c,g,i+2*j,col+(i?1-dr:dl),y+ay+(n===8&&ys.length<arms?(j-(arms-1)/2)*.44:0),angle,size,false);
      }
    }
    const ordered=[...cells].sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
    ordered.forEach(([x,y],i)=>tile(c,x,y,BlockLessons.colorAt(n,i)));
    if(n===10)outlineTen(c,ordered);
    face(c,g,hx,top+.5,1,t,quiet);
    if(!menu){
      const clearance=n===7?1.09:(n===4||n===9) ? .82:.74;
      c.save();c.translate(hx-(n===10 ? .25:.16),top-clearance);
      c.strokeStyle='#080808';c.lineWidth=.091;c.lineCap='round';c.lineJoin='round';c.stroke(numbers[n]);c.restore();
    }
  }
  // Ten has a single red rim. Adjacent white cubes share a grey seam.
  function outlineTen(c,cells){
    const has=(x,y)=>cells.some(([a,b])=>a===x&&b===y);
    c.save();c.strokeStyle='#dc2628';c.lineWidth=.075;c.lineCap='round';c.beginPath();
    for(const [x,y] of cells){
      if(!has(x-1,y)){c.moveTo(x+.025,y);c.lineTo(x+.025,y+1)}
      if(!has(x+1,y)){c.moveTo(x+.975,y);c.lineTo(x+.975,y+1)}
      if(!has(x,y-1)){c.moveTo(x,y+.025);c.lineTo(x+1,y+.025)}
      if(!has(x,y+1)){c.moveTo(x,y+.975);c.lineTo(x+1,y+.975)}
    }
    c.stroke();c.restore();
  }
  return {draw,face,tile};
})();
