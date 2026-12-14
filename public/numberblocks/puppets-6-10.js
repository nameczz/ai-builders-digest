// Original transparent character artwork, articulated at runtime. Source URLs and
// voice provenance are recorded in docs/numberblocks/assets.md.
const NumberPuppetAdditions = (() => {
  const shape = points => {
    const p = new Path2D();
    points.forEach(([x,y],i) => i ? p.lineTo(x,y) : p.moveTo(x,y));
    p.closePath(); return p;
  };
  const rect = (x,y,w,h) => [[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
  // Each limb has a source-space mask and a socket. The original image is never
  // stretched into a new block arrangement; body dimensions set the unit scale.
  const specs = [
    {n:6, src:'character-6-1174d140c695.png', crop:[0,658], height:974, unit:238,
      body:[64,135,594,871], foot:960, color:'#9c2455',
      limbs:[
        {mask:rect(0,452,71,190), at:[91,485], side:-1},
        {mask:rect(560,500,98,195), at:[553,523], side:1},
        {mask:rect(170,870,100,104),at:[208,856],side:-1,leg:true},
        {mask:rect(380,880,100,94),at:[418,866],side:1,leg:true}
      ],
      eyes:[[102,355,50,33,24,'#d61629',.10],[545,402,54,34,25,'#d61629',.10]]},
    {n:7, src:'character-7-f1a85883bba6.webp', crop:[45,267], height:806, unit:94,
      body:[130,116,242,760], foot:802, color:'#7426a9',
      limbs:[
        {mask:[[56,156],[141,156],[141,216],[56,211]],at:[147,202],side:-1,sourceOffsetX:12},
        {mask:rect(234,277,36,57),at:[239,217],side:1,motionDirection:-1},
        {mask:rect(144,768,49,38),at:[163,760],side:-1,leg:true},
        {mask:rect(194,768,52,38),at:[209,760],side:1,leg:true}
      ], eyes:[[156,136,21,10,5.8,'#e8cf24'],[215,136,21,10,5.8,'#e8cf24']]},
    {n:8, src:'character-8-cd741bdc7560.png', crop:[0,439], height:654, unit:126,
      body:[93,86,346,593], foot:653, color:'#843853',
      limbs:[
        {mask:rect(0,181,91,122),at:[94,277],side:-1,sourceOffsetY:-124},
        {mask:rect(349,181,90,122),at:[346,277],side:1,sourceOffsetY:-124},
        {mask:rect(0,305,91,122),at:[94,399],side:-1,phase:1},
        {mask:rect(349,305,90,122),at:[346,399],side:1,phase:1},
        {mask:rect(0,430,91,124),at:[94,528],side:-1,phase:2},
        {mask:rect(349,430,90,124),at:[346,528],side:1,phase:2},
        {mask:rect(0,600,220,54),at:[159,593],side:-1,leg:true},
        {mask:rect(220,600,219,54),at:[279,593],side:1,leg:true}
      ], eyes:[[169,165,36,8,16,'#713449'],[274,165,36,9,17,'#713449']]},
    {n:9, src:'character-9-97d1840820f1.png', crop:[0,785], height:800, unit:181,
      body:[142,135,704,723], foot:799, color:'#475a73',
      limbs:[
        {mask:[[0,245],[143,245],[143,355],[0,355]],at:[160,333],side:-1},
        {mask:rect(699,438,86,191),at:[696,459],side:1},
        {mask:rect(271,735,90,65),at:[306,714],side:-1,leg:true},
        {mask:rect(496,745,90,55),at:[531,730],side:1,leg:true}
      ], eyes:[[306,262,54,58,25,'#475a73',.10],[530,290,57,58,26,'#475a73',.10]]},
    {n:10, src:'character-10-dad34023187d.webp', crop:[0,273], height:980, unit:87,
      body:[110,73,211,948], foot:979, color:'#c22436',
      limbs:[
        {mask:[[0,110],[77,110],[84,153],[103,162],[103,201],[0,216]],at:[110,179],side:-1},
        {mask:[[213,188],[275,188],[275,278],[209,278],[210,250],[212,219],[213,212]],at:[211,206],side:1},
        {mask:rect(125,956,47,24),at:[146,948],side:-1,leg:true},
        {mask:rect(175,956,47,24),at:[195,948],side:1,leg:true}
      ], eyes:[[118,119,13,17,6.5,'#c52b3d'],[189,119,13,17,6.5,'#c52b3d']]}

  ];
  // Full torso silhouettes: unlike subtracting limb rectangles, these never
  // remove a strip from the body's edge. Only pixels outside them enter a limb.
  const outlines={
    6:[[0,0],[658,0],[658,500],[560,500],[543,680],[527,871],[289,857],[63,843],[81,600],[94,450],[0,450]],
    7:[[0,0],[350,0],[350,155],[242,155],[240,210],[237,216],[233,299],[231,760],[133,763],[127,665],[126,386],[132,292],[137,215],[137,155],[0,155]],
    8:[[0,0],[439,0],[439,176],[351,176],[333,181],[333,203],[346,214],[359,240],[346,236],[347,594],[92,594],[92,236],[80,240],[93,214],[106,203],[106,181],[88,176],[0,176]],
    9:[[0,0],[785,0],[785,235],[726,235],[707,361],[698,438],[694,483],[691,532],[686,540],[691,548],[686,618],[684,629],[679,735],[475,721],[286,713],[124,701],[138,506],[158,313],[164,235],[0,235]],
    10:[[0,0],[350,0],[350,72],[220,72],[218,156],[211,181],[210,220],[208,270],[207,300],[210,500],[215,944],[116,952],[103,670],[102,300],[110,156],[110,72],[0,72]]
  };
  const figures = specs.map(spec => {
    const k=100/spec.unit,px=95,py=30,[l,t,r,b]=spec.body;
    const width=spec.crop[1]-spec.crop[0],image=new Image();image.decoding='async';
    const sprite={...spec,width,src:'/numberblocks/media/'+spec.src,
      anchors:[[0,0,'x',-1],[0,0,'x',1],[0,0,'y',1],[0,0,'y',1]]};
    const bodyPath=shape(outlines[spec.n]);
    if(spec.n===10){
      bodyPath.addPath(shape([[118,79],[132,100],[154,108],[137,124],[140,151],[117,138],[95,151],[100,125],[83,108],[106,101]]));
      bodyPath.addPath(shape([[189,79],[204,101],[226,109],[209,126],[211,151],[190,139],[168,152],[171,125],[153,109],[176,102]]));
    }
    const limbs=spec.limbs.map(limb=>({...limb,path:shape(limb.mask),pivot:limb.at}));
    return {sprite,image,k,px,py,w:2*px+width*k,h:py+(spec.height+(spec.n===8?120:35))*k+35,
      left:px+(l-spec.crop[0])*k,top:py+t*k,bw:(r-l)*k,bh:(b-t)*k,
      foot:py+spec.foot*k,span:width*k,eyes:[],cutout:{spec,limbs,bodyPath}};
  });
  function prepareEyes(g){
    prepareLayers(g);
    // Trace the original white apertures from the texture so moving pupils never
    // leave a second fixed pupil behind (especially Eight's narrow eyelids).
    const canvas=document.createElement('canvas');canvas.width=g.image.naturalWidth;canvas.height=g.image.naturalHeight;
    const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(g.image,0,0);
    const {data}=context.getImageData(0,0,canvas.width,canvas.height),width=canvas.width;
    const search=g.sprite.n===8?[[128,151,211,180],[233,149,318,182]]:null;
    g.cutout.apertures=g.cutout.spec.eyes.map(([x,y,rx,ry],i)=>{
      const [l,t,r,b]=search?.[i]||[Math.floor(x-rx-3),Math.floor(y-ry-3),Math.ceil(x+rx+3),Math.ceil(y+ry+3)];
      const rows=[];
      for(let yy=t;yy<=b;yy++){
        let first=Infinity,last=-1;
        for(let xx=l;xx<=r;xx++){
          const k=(yy*width+xx)*4;
          if(data[k+3]>200&&data[k]>205&&data[k+1]>205&&data[k+2]>205){first=Math.min(first,xx);last=xx}
        }
        if(last>=first)rows.push([yy,first,last]);
      }
      if(rows.length<3)return null;
      if(g.sprite.n===6){
        // Six's original pupils touch the sloping lower eyelids and hide some
        // white pixels. The convex eye opening bridges that occlusion instead
        // of preserving a black crescent outside the moving pupil's mask.
        const points=rows.flatMap(([yy,l,r])=>[[l-.5,yy-.5],[r+.5,yy-.5],[l-.5,yy+.5],[r+.5,yy+.5]])
          .sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
        const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
        const half=ordered=>{
          const edge=[];
          for(const point of ordered){
            while(edge.length>1&&cross(edge[edge.length-2],edge[edge.length-1],point)<=0)edge.pop();
            edge.push(point);
          }
          return edge.slice(0,-1);
        };
        return shape([...half(points),...half([...points].reverse())]);
      }
      return shape([...rows.map(([yy,l])=>[l-.5,yy]),...rows.reverse().map(([yy,,r])=>[r+.5,yy])]);
    });
  }
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  function limbAngle(limb,r,{t,lift,wave,reduced}){
    if(reduced)return 0;
    const j=limb.side<0?0:1,phase=limb.phase||0;
    const spring=limb.leg?r.legs[j].v:r.arms[j].v;
    const idle=(limb.leg?0:.043*Math.sin(t*2+limb.side+phase))*(1-lift);
    const greeting=limb.leg?0:wave*(.37+.23*Math.sin(t*9.6+phase))*(j?1:-1);
    return clamp(idle+greeting+limb.side*lift*(limb.leg?.20:.30)+spring,-.98,.98)*(limb.leg?.76:.77)*(limb.motionDirection||1);
  }
  // Sample the entire cut cross-section at its actual location. Two-pixel
  // source strips sit just inside the limb masks; transparent end padding is
  // retained so the extension matches the original outline without hard steps.
  const joins={
    6:[[[[69,464,2,43],[70,485.5],[180,485.5]],[[69,557,2,75],[70,594.5],[175,594.5]]],
       [[[560,506,2,34],[561,523],[470,523]],[[560,618,2,68],[561,652],[465,652]]],
       [[[183,870,55,2],[210.5,871],[216,790]]],[[[393,880,58,2],[422,881],[414,805]]]],
    7:[[[[139,189,2,24],[140,201],[191,211]]],[[[233,277,23,2],[244.5,278],[215,210]]],
       [[[152,768,24,2],[164,769],[160,725]]],[[[198,768,28,2],[212,769],[202,725]]]],
    8:[[[[89,265,2,25],[90,277.5],[151,277.5]]],
       [[[349,265,2,26],[350,278],[289,278]]],
       [[[89,389,2,25],[90,401.5],[151,401.5]]],[[[349,389,2,26],[350,402],[289,402]]],
       [[[89,511,2,26],[90,524],[151,524]]],[[[349,510,2,25],[350,522.5],[289,522.5]]],
       [[[107,600,71,2],[142.5,601],[169,550]]],[[[266,600,87,2],[309.5,601],[268,550]]]],
    9:[[[[141,299,2,47],[142,322.5],[233,350]]],
       [[[699,438,2,52],[700,464],[599,458]],[[699,548,2,73],[700,584.5],[595,584.5]]],
       [[[285,735,46,2],[308,736],[298,675]]],[[[505,745,48,2],[529,746],[519,687]]]],
    10:[[[[101,176,2,25],[102,188.5],[149,181]]],
        [[[213,189,2,22],[214,200],[166,200]]],
        [[[139,956,27,2],[152.5,957],[147,915]]],[[[177,956,27,2],[190.5,957],[191,915]]]]
  };
  function surface(w,h){const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;return canvas}
  function clean(canvas,n,body=false,leg=false){
    const c=canvas.getContext('2d',{willReadFrequently:true}),im=c.getImageData(0,0,canvas.width,canvas.height),d=im.data;
    if(d.length!==canvas.width*canvas.height*4)return; // Canvas test doubles have no raster data.
    for(let i=0;i<d.length;i+=4){
      const x=(i/4)%canvas.width,y=Math.floor(i/4/canvas.width),r=d[i],g=d[i+1],b=d[i+2];
      let discard=d[i+3]<20;
      if(!body){
        if(n===6)discard ||= b>r*1.12; // purple torso cannot enter pink arms
        if(n===8)discard ||= r>145&&b>90&&g<60; // hot-pink torso edge
        // Nine's glossy limb highlights can be nearly neutral. Only remove
        // torso grey at the actual shoulder cut, never across the whole limb.
        if(n===9&&x>=699&&x<710&&y<490)discard ||= b-r<12;
      }else{
        if(n===6&&(x<110||x>535||y>820)&&y>500)discard ||= b<r*1.18;
        if(n===7&&y>744)discard ||= b>r;
        if(n===8&&y>240&&(x<101||x>339||y>584))discard ||= r<150||r<b*1.07;
        if(n===9&&(x<200||x>655||y>680)&&y>235)discard ||= b-r>12;
      }
      if(discard)d[i+3]=0;
    }
    // A one-pixel strand can still touch a valid limb. Open the alpha mask
    // with a 3x3 kernel before connected-component cleanup to remove those hairs.
    if(!body){
      const w=canvas.width,h=canvas.height,solid=new Uint8Array(w*h),keep=new Uint8Array(w*h);
      for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
        const p=y*w+x;let full=true;
        for(let dy=-1;dy<=1&&full;dy++)for(let dx=-1;dx<=1;dx++)if(d[(p+dy*w+dx)*4+3]<80){full=false;break}
        if(full)solid[p]=1;
      }
      for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(solid[y*w+x]){
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)keep[(y+dy)*w+x+dx]=1;
      }
      for(let p=0;p<w*h;p++)if(!keep[p])d[p*4+3]=0;
    }
    // Drop isolated slivers left by source antialiasing. Keep the main limb only;
    // a body also contains the detached numeral, so it bypasses component cleanup.
    if(!body){
      const w=canvas.width,h=canvas.height,seen=new Uint8Array(w*h);let largest=[];
      for(let k=0;k<w*h;k++){
        if(seen[k]||d[k*4+3]<32)continue;
        const component=[k];seen[k]=1;
        for(let j=0;j<component.length;j++){
          const p=component[j],x=p%w;
          for(const q of [x>0?p-1:-1,x<w-1?p+1:-1,p-w,p+w]){
            if(q>=0&&q<w*h&&!seen[q]&&d[q*4+3]>=32){seen[q]=1;component.push(q)}
          }
        }
        if(component.length>largest.length)largest=component;
      }
      const keep=new Uint8Array(w*h);largest.forEach(k=>{keep[k]=1});
      for(let k=0;k<w*h;k++)if(!keep[k])d[k*4+3]=0;
    }
    c.putImageData(im,0,0);
  }
  // Six's arm used to cover the bevel of the violet blocks. The replacement
  // uses an intact cross-section of that same bevel (front, dark crease and
  // lit side), rather than stretching a single flat-colored front pixel.
  function repairBody6(body,img,bodyPath){
    const c=body.getContext('2d');c.save();c.clip(bodyPath);
    const bevel=(y,edge,sy,sourceEdge)=>{
      c.drawImage(img,sourceEdge-15,sy,18,1,edge-15,y,18,1);
    };
    for(let y=506;y<546;y++){
      const sy=550+(y-506)%16;
      bevel(y,559-.093*(y-500),sy,554-.093*(sy-550));
    }
    // The lower root crosses a block joint. Keep the original joint pixels
    // while completing the rounded end above and the next block below it.
    for(let y=620;y<639;y++){
      const edge=559-.094*(y-500);
      bevel(y,edge,615,548);
    }
    for(let y=639;y<648;y++){
      // This nearby original strip contains the same sloping block joint.
      const edge=559-.094*(y-500);
      c.drawImage(img,513,y-2,20,1,edge-20,y,20,1);
    }
    for(let y=648;y<680;y++){
      const edge=559-.094*(y-500);
      bevel(y,edge,690,541);
    }
    c.restore();
  }

  // The old top-arm connectors share dark pixels with Eight's goggles. Keep
  // the existing goggle/spike cutout and put the complete pink block edges
  // behind it. These are original rounded edge strips, not new arm stubs.
  function repairBody8(body,img){
    const c=body.getContext('2d');c.save();
    c.globalCompositeOperation='destination-over';
    for(let y=174;y<242;y++){
      const sy=245+(y-174)%18;
      c.drawImage(img,93,sy,16,1,93,y,16,1);
      c.drawImage(img,331,sy,17,1,331,y,17,1);
    }
    c.restore();
  }

  // The source photograph hides small pieces of Nine's grey side panels
  // behind the bent arm. Reconstruct those panels from adjacent rows of the
  // same original grey material, before the independent arm is drawn over them.
  function repairBody9(body,img,bodyPath){
    const c=body.getContext('2d');c.save();c.clip(bodyPath);
    // Replace the old arm's dark contact shadow as well as removed blue pixels.
    // One source row per destination row preserves the panel's vertical shading.
    for(let y=441;y<483;y++)c.drawImage(img,676,y,2,1,682,y,24,1);
    for(let y=553;y<619;y++)c.drawImage(img,670,y,2,1,674,y,26,1);
    for(let y=316;y<351;y++)c.drawImage(img,162,y,2,1,145,y,17,1);
    c.restore();
  }
  // Smooth Nine's photographed cutout contour once, before its rigid animation.
  // Closing fills the tiny bites in the source alpha; opening removes spikes.
  // A soft contour threshold restores a one-pixel antialiased edge, not a halo.
  function smoothLimb9(canvas,extensions){
    const context=canvas.getContext('2d',{willReadFrequently:true});
    const image=context.getImageData(0,0,canvas.width,canvas.height),data=image.data;
    if(data.length!==canvas.width*canvas.height*4)return;
    const W=canvas.width,H=canvas.height,pad=14;
    let left=W,top=H,right=-1,bottom=-1;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(data[(y*W+x)*4+3]>=80){
      left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
    }
    if(right<left)return;
    // Keep transparent working padding even where a fingertip touches the
    // source image edge. Clamping here erodes it into a flat vertical cut.
    left-=pad;top-=pad;right+=pad;bottom+=pad;
    const w=right-left+1,h=bottom-top+1,size=w*h;
    const mask=new Uint8Array(size),owners=new Int32Array(size);owners.fill(-1);
    const queue=new Int32Array(size);let head=0,tail=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const p=y*w+x,k=((y+top)*W+x+left)*4;
      if(x+left<0||x+left>=W||y+top<0||y+top>=H)continue;
      mask[p]=data[k+3]>=80?1:0;
      if(data[k+3]>=160){owners[p]=k;queue[tail++]=p}
    }
    // Filled edge pixels borrow the nearest opaque blue limb material. The
    // removed grey background RGB must never bleed into the new rounded alpha.
    while(head<tail){
      const p=queue[head++],x=p%w;
      for(const q of [x?p-1:-1,x<w-1?p+1:-1,p-w,p+w])if(q>=0&&q<size&&owners[q]<0){
        owners[q]=owners[p];queue[tail++]=q;
      }
    }
    function morph(input,radius,dilate){
      const result=new Uint8Array(size),offsets=[];
      for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++)
        if(dx*dx+dy*dy<=radius*radius)offsets.push([dx,dy]);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        let value=dilate?0:1;
        for(const [dx,dy] of offsets){
          const xx=x+dx,yy=y+dy,v=xx>=0&&xx<w&&yy>=0&&yy<h?input[yy*w+xx]:0;
          if(dilate?v:!v){value=dilate?1:0;break}
        }
        result[y*w+x]=value;
      }
      return result;
    }
    const closed=morph(morph(mask,6,true),6,false);
    const radius=extensions.every(([sample])=>sample[2]>sample[3])?8:5;
    const rounded=morph(morph(closed,radius,false),radius,true);
    const kernel=[.05449,.2442,.40262,.2442,.05449],horizontal=new Float32Array(size),blur=new Float32Array(size);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let d=-2;d<=2;d++){
      const xx=x+d;if(xx>=0&&xx<w)horizontal[y*w+x]+=rounded[y*w+xx]*kernel[d+2];
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let d=-2;d<=2;d++){
      const yy=y+d;if(yy>=0&&yy<h)blur[y*w+x]+=horizontal[yy*w+x]*kernel[d+2];
    }
    const old=new Uint8ClampedArray(data);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const xx=x+left,yy=y+top,p=y*w+x,k=(yy*W+xx)*4;
      if(xx<0||xx>=W||yy<0||yy>=H)continue;
      // Preserve the already measured complete cut cross-section. Its corners
      // are hidden behind the body and must continue matching the extension.
      const protectedCut=extensions.some(([sample,from])=>sample[2]>sample[3]
        ?Math.abs(yy-from[1])<=2&&xx>=sample[0]-1&&xx<=sample[0]+sample[2]+1
        :Math.abs(xx-from[0])<=2&&yy>=sample[1]-1&&yy<=sample[1]+sample[3]+1);
      if(protectedCut)continue;
      const t=Math.max(0,Math.min(1,(blur[p]-.30)/.40));
      const alpha=Math.round(255*t*t*(3-2*t));
      data[k+3]=alpha;
      if(alpha&&old[k+3]<160&&owners[p]>=0){
        const source=owners[p];data[k]=old[source];data[k+1]=old[source+1];data[k+2]=old[source+2];
      }
    }
    context.putImageData(image,0,0);
  }

function decorateTenBody(body,img,bodyPath){
  const c=body.getContext('2d');
  // Inner front-panel edges follow the original bowed red frame, rather than a
  // new rectangular silhouette. The front face stays white and the side red.
  const left=[[75,116],[160,115],[250,111],[420,107],[510,107],[600,108],[685,110],[770,114],[860,118],[940,123]];
  const right=[[78,199],[160,192],[250,189],[420,185],[510,185],[600,186],[685,188],[770,191],[860,195],[940,199]];
  const at=(points,y)=>{
    let i=1;while(i<points.length-1&&points[i][0]<y)i++;
    const [ya,xa]=points[i-1],[yb,xb]=points[i];
    return xa+(xb-xa)*(y-ya)/(yb-ya);
  };
  c.save();c.clip(bodyPath);c.lineCap='butt';
  for(let i=1;i<10;i++){
    const t=i/10,y=74+870*t,yr=y+4-10*t,l=at(left,y)-3.5,r=at(right,yr)+3.5;
    // Nine fine red joins make ten cells. A small lower highlight gives the
    // same softly bevelled toy-block impression as the existing frame.
    c.beginPath();c.moveTo(l,y+1.5);c.lineTo(r,yr+1.5);
    c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=1.3;c.stroke();
    c.beginPath();c.moveTo(l,y);c.lineTo(r,yr);
    c.strokeStyle='#c45760';c.lineWidth=1.7;c.stroke();
    c.beginPath();c.moveTo(r,yr);c.lineTo(r+10,yr-3.5);
    c.strokeStyle='#8c2732';c.lineWidth=1.4;c.stroke();
  }
  c.restore();
  // Trace only the mouth, including its shadow, rather than restoring a
  // generous rectangle of white body that erases the line beside the lips.
  const mouth=surface(54,42),mc=mouth.getContext('2d',{willReadFrequently:true});
  mc.drawImage(img,134,154,54,42,0,0,54,42);
  const pixels=mc.getImageData(0,0,54,42).data,rows=[];
  for(let y=0;y<42;y++){
    let l=54,r=-1;
    for(let x=4;x<53;x++){
      const k=(y*54+x)*4,R=pixels[k],G=pixels[k+1],B=pixels[k+2];
      if(pixels[k+3]>128&&(R-G>12||Math.max(R,G,B)<220)){l=Math.min(l,x);r=x}
    }
    if(r>=l)rows.push([y+154,l+134,r+135]);
  }
  if(rows.length){
    const mask=shape([...rows.map(([y,l])=>[l,y]),...rows.reverse().map(([y,,r])=>[r,y])]);
    c.save();c.clip(mask);c.drawImage(img,0,0);c.restore();
  }
}

  function prepareLayers(g){
    if(g.cutout.bodyLayer)return;
    const {spec,limbs,bodyPath}=g.cutout,img=g.image,w=img.naturalWidth,h=Math.max(img.naturalHeight,spec.height);
    const body=surface(w,h),b=body.getContext('2d');b.save();b.clip(bodyPath);b.drawImage(img,0,0);b.restore();clean(body,spec.n,true);
    if(spec.n===6)repairBody6(body,img,bodyPath);
    if(spec.n===8)repairBody8(body,img);
    if(spec.n===7){
      b.save();b.clip(bodyPath);
      // Seven's side is a narrow receding plane, not a stretched front face.
      // Its front edge (228,210)->(224,292) and rear edge (237,216)->(233,298)
      // continue the perspective of the cyan block immediately underneath.
      const side=surface(8,1),sc=side.getContext('2d');
      sc.drawImage(img,222,283,8,1,0,0,8,1);
      b.transform(9,6,-4,82,228,210);
      b.drawImage(side,0,0,8,1,0,0,1,1);
      b.restore();
    }
    if(spec.n===9)repairBody9(body,img,bodyPath);
    if(spec.n===10)decorateTenBody(body,img,bodyPath);
    g.cutout.bodyLayer=body;
    for(const [index,limb] of limbs.entries()){
      const endpoints=joins[spec.n][index].map(j=>j[2]);
      limb.extensions=joins[spec.n][index];
      limb.pivot=[endpoints.reduce((sum,p)=>sum+p[0],0)/endpoints.length,endpoints.reduce((sum,p)=>sum+p[1],0)/endpoints.length];
      const original=surface(w,h),o=original.getContext('2d');o.save();o.clip(limb.path);o.drawImage(img,limb.sourceOffsetX||0,limb.sourceOffsetY||0);o.restore();clean(original,spec.n,false,limb.leg);
      if(spec.n===9)smoothLimb9(original,limb.extensions);
      const layer=surface(w,h),c=layer.getContext('2d');
      for(const [sample,from,to] of limb.extensions){
        const [sx,sy,sw,sh]=sample,dx=to[0]-from[0],dy=to[1]-from[1];
        // Isolate a single complete cross-section before stretching. Sampling a
        // narrow rectangle from the large transparent limb canvas lets filtering
        // bleed its empty neighbor pixels into the entire extended root.
        const horizontal=sw>sh,strip=surface(horizontal?sw:1,horizontal?1:sh);
        const sc=strip.getContext('2d');sc.imageSmoothingEnabled=false;
        const cutX=horizontal?sx:Math.floor(sx+(dx>0?0:sw-1));
        const cutY=horizontal?Math.floor(sy+(dy>0?0:sh-1)):sy;
        sc.drawImage(original,cutX,cutY,strip.width,strip.height,0,0,strip.width,strip.height);
        c.save();
        // Keep the cut's cross-section vertical/horizontal. Rotating the sampled
        // strip here creates a slanted, narrower seam before the limb even moves.
        if(sw>sh){
          c.transform(1,0,dx,dy,from[0],from[1]);
          c.drawImage(strip,0,0,sw,1,-sw/2,-.04,sw,1.04);
        }else{
          c.transform(dx,dy,0,1,from[0],from[1]);
          c.drawImage(strip,0,0,1,sh,-.04,-sh/2,1.04,sh);
        }
        c.restore();
      }
      c.drawImage(original,0,0);limb.layer=layer;
    }
    if(spec.feet){
      g.cutout.feet=spec.feet.map(([x,y,ex,ey],i)=>{
        const layer=surface(w,h),c=layer.getContext('2d'),left=i?198:92;
        c.beginPath();c.roundRect(x-12,y-40,24,101,[0,0,12,12]);c.clip();
        c.drawImage(img,left,431,24,7,x-12,y-40,24,101);
        return {layer,pivot:[x,y-22],side:i?1:-1};
      });
    }
  }
  function draw(c,g,r,options){
    const {t,lift,wave,reduced}=options,{spec,limbs,bodyPath}=g.cutout,img=g.image;
    c.translate(-spec.crop[0],0);
    for(const limb of limbs){
      const [x,y]=limb.pivot;c.save();c.translate(x,y);c.rotate(limbAngle(limb,r,options));c.translate(-x,-y);
      if(limb.layer)c.drawImage(limb.layer,0,0);c.restore();
    }
    for(const foot of g.cutout.feet||[]){
      const [x,y]=foot.pivot;c.save();c.translate(x,y);c.rotate(limbAngle({leg:true,side:foot.side},r,options));c.translate(-x,-y);
      c.drawImage(foot.layer,0,0);c.restore();
    }
    if(g.cutout.bodyLayer)c.drawImage(g.cutout.bodyLayer,0,0);
    drawEyes(c,g,r,options);
  }
  function drawEyes(c,g,r,{t,lift,reduced}){
    const {spec}=g.cutout;
    const phase=t%(3.85+r.seed*.84);
    const blink=reduced?0:Math.max(0,Math.sin((phase-.72)/.23*Math.PI))*(phase>.72&&phase<.95?1:0)*(1-lift*.73);
    for(const [i,[x,y,rx,ry,pr,lid,angle=0]] of spec.eyes.entries()){
      c.save();
      const aperture=g.cutout.apertures?.[i];
      if(aperture)c.clip(aperture);
      c.translate(x,y);c.rotate(angle);
      if(!aperture){
        c.beginPath();
        if(spec.n===9)c.roundRect(-rx,-ry,rx*2,ry*2,rx*.25);
        else c.ellipse(0,0,rx,ry,0,0,Math.PI*2);
        c.clip();
      }
      c.fillStyle='#fffefa';c.fillRect(-rx-12,-ry-12,rx*2+24,ry*2+24);
      const gaze=Math.max(-1,Math.min(1,r.gaze.v))*rx*.19;
      c.beginPath();c.arc(gaze,ry*.13,pr,0,Math.PI*2);c.fillStyle='#050607';c.fill();
      c.beginPath();c.arc(gaze-pr*.28,-pr*.25,Math.max(1.5,pr*.17),0,Math.PI*2);c.fillStyle='#fff';c.fill();
      if(blink>.01){c.fillStyle=lid;c.fillRect(-rx-12,-ry-12,rx*2+24,(ry*2+24)*blink)}
      c.restore();
    }
  }
  return {figures,draw,drawEyes,prepareEyes,limbAngle};
})();
