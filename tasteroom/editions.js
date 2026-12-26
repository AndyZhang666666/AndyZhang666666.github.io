// The same edition identifiers are used for links, briefs, prints and trials.
export const editions={
 folio:{name:'中式书刊竖排',en:'Vertical folio',mark:'07 / FOLIO',detail:'竖排题签',use:'展览、诗集',capacity:'四至十字最从容',hint:'Exhibitions · short titles',feel:['让视线沿着书页从右向左移动','Follow the vertical columns from right to left'],paper:'#f4efde',ink:'#1b3f37',accent:'#ac361f'},
 cinema:{name:'电影满版',en:'Cinema',mark:'08 / WIDE SCREEN',detail:'满版光影',use:'电影、旅行',capacity:'适合有氛围的照片',hint:'Film · atmospheric photos',feel:['先走进画面，再读片名','Enter the scene before reading the title'],paper:'#142534',ink:'#fff1d1',accent:'#ff9c68'},
 typewave:{name:'文字造形',en:'Type in motion',mark:'09 / TYPE',detail:'字形与节奏',use:'展演、先锋出版',capacity:'短标题更有节奏',hint:'Live shows · few words',feel:['让标题自己成为图案','Let the headline become the image'],paper:'#d6e6ff',ink:'#16289c',accent:'#3241c7'},
 cutout:{name:'有机剪纸',en:'Paper cut',mark:'10 / PAPER CUT',detail:'自由轮廓',use:'手作、春日市集',capacity:'短句配大块剪影',hint:'Markets · bold silhouettes',feel:['像用一把剪刀拼出春天','Playful shapes cut by hand'],paper:'#fae7bf',ink:'#192f28',accent:'#cc4228'},
 deco:{name:'装饰艺术',en:'Art Deco',mark:'11 / AFTER HOURS',detail:'镜像与拱门',use:'夜场、邀请函',capacity:'两行内更庄重',hint:'Invitations · two lines',feel:['像一张值得收藏的剧院请柬','The ceremony of a theatre invitation'],paper:'#103a38',ink:'#ffe9b6',accent:'#e8ae64'},
 optical:{name:'欧普光学',en:'Op art',mark:'12 / FREQUENCY',detail:'线条与视错觉',use:'音乐、科技',capacity:'大字配连续波纹',hint:'Music · strong headlines',feel:['用静止的线条做出律动','Make a still image pulse with lines'],paper:'#171728',ink:'#eff4d7',accent:'#d2eb62'}
};
export const editionNames=Object.fromEntries(Object.entries(editions).map(([key,x])=>[key,x.name]));
export const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
export const escapeXml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const path=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>';
const line=(d,c,width)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+width+'"/>';
const box=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
// Independent vector plates. No external imagery or references to document-global IDs.
export function printPlate(id,rect,colours,title,bold=true,clean=false){
 const {x,y,width:w,height:h}=rect,[paper,ink,a]=colours;
 if(w<2||h<2)return '';
 // The plate stretches to its slot, but the sun and moon keep a circular profile.
 const disc=(cx,cy,r,color)=>{
  const radius=Math.min(w,h)*r;
  return '<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+radius/w+'" ry="'+radius/h+'" fill="'+color+'"/>';
 };
 const mono=ink===a;
 // A drawing may quote a single initial. Do not squeeze an entire title
 // into an ornamental band. Keep glyphs square at every board aspect.
 const initial=clean?'':escapeXml(title.match(/[\p{Letter}\p{Number}]/u)?.[0]||'');
 const glyph=(cx,cy,space,height,color,font='')=>{
  if(!initial)return '';
  const fs=Math.min(height,space*w/h);
  return '<g transform="translate('+cx+' '+cy+') scale('+(h/w)+' 1)"><text font-size="'+fs+'" y="'+(fs*.33)+'" text-anchor="middle" font-weight="800" fill="'+color+'" '+font+'>'+initial+'</text></g>';
 };
 const b=mono?ink:'#244a9d',green=mono?ink:'#17614a',gold=mono?paper:'#e49c18';
 let art='';
 switch(id){
 case 'folio':
  art=disc(455,280,154,a)+repeat(35,i=>line('M-10 '+(585+12*i)+' Q240 '+(320+i*16)+' 445 '+(514+11*i)+' T1030 '+(400+10*i),ink,i%6===0?4:2))+
   path('M120 551 Q190 585 248 546 L227 573 H148 Z',ink)+path('M187 544V390L222 534Z',ink);
  break;
 case 'cinema':
  art=repeat(95,i=>'<g opacity="'+(i/96)**1.5+'">'+box(0,i*8,1000,9,a)+'</g>')+
    disc(737,355,149,ink)+path('M0 244L188 394 269 350 418 539 582 470 747 557 1000 414 V1000H0Z',paper)+
    repeat(120,i=>'<g opacity="'+(.16+(i%7)*.065)+'">'+box(i*71%980,620+(i*23)%360,8+i%74,2,i%5?paper:a)+'</g>')+
    repeat(28,i=>box(605+i*67%189,628+i*11,18+i%8*6,2.4,ink))+
    path('M115 643H472L427 676H181Z M296 630V261H302V630Z',ink)+path('M313 285L437 606H313Z M281 355L178 606H281Z',ink);
  break;
 case 'typewave':
  art=repeat(7,i=>{
    const offset=58*Math.sin(i*.75),start=76+offset,y=18+i*142;
    const length=790-96*Math.sin(i*.9),color=i===3?ink:a;
    if(!initial)return path('M'+start+' '+y+'h'+length+'l-32 108h-'+length+'Z',color);
    const count=Math.min(20,Math.max(2,Math.round(length*w/(h*145))));
    return repeat(count,k=>glyph(start+(k+.5)*length/count,y+57,length/count*.92,119,color));
  });
  break;
 case 'cutout':
  art=path('M-30 55Q375 -96 325 138T580 390Q584 530 343 550T6 934Z',green)+
    path('M0 994Q175 682 318 790T659 905L1007 615V1002Z',b)+
    path('M526 472Q268 69 556 46Q652 32 662 279Q780 -42 947 124Q1010 263 762 364Q1091 392 946 604Q806 729 706 503Q788 847 555 787Q433 717 547 531Q225 752 250 503Q256 381 526 472Z',a)+
    circle(629,417,95,gold)+path('M92 116L157 267 249 157 162 339Z',paper);
  break;
 case 'deco':
  art=repeat(37,i=>{
    const angle=Math.PI*i/36;
    return line('M500 844L'+(500-485*Math.cos(angle))+' '+(844-808*Math.sin(angle)),a,i%3===0?9:2);
  })+repeat(3,i=>line('M'+(15+i*20)+' 842A'+(485-i*20)+' '+(808-i*33)+' 0 0 1 '+(985-i*20)+' 842',ink,3))+
    path('M286 844A214 350 0 0 1 714 844Z',a)+repeat(6,i=>box(20+i*46,845+i*26,960-i*92,8,ink));
  break;
 case 'optical':
  art=repeat(44,i=>line('M-5 '+(68+i*19)+'C322 '+(-250+i*35)+' 379 '+(970-i*19)+' 600 '+(503+i*10)+'S883 '+(-225+i*22)+' 1010 '+(282+i*16),a,bold?8:3));
  break;
 case 'deconstructed':
  art='<g transform="rotate(-8 500 500)">'+box(56,216,888,569,ink)+
   path('M126 0H248L651 1000H515Z',mono?paper:a)+
   path('M50 715L381 643 448 737 50 759Z',paper)+
   (initial?glyph(714,494,394,390,paper):path('M586 307H862V356H586Z M616 429H916V555H616Z M691 619H814V682H691Z',paper))+'</g>';
  break;
 case 'editorial':
  art=line('M0 12H1000M720 64V997',a,4)+
   (initial?glyph(338,533,650,793,ink,'font-family="Georgia,Songti SC,serif"'):
    path('M0 882V755L317 85H427L112 882Z M214 882L497 281H643L357 882Z',ink))+
   repeat(5,i=>box(760,100+i*55,213-i*18,7,a));
  break;
 case 'bauhaus':
  art=path('M0 0V1000H523Z',mono?a:'#d4a137')+circle(752,466,449*.54,a)+box(430,802,530,194,ink);
  break;
 case 'japanese':
  art=circle(642,411,143,a)+line('M52 746Q380 597 689 746T1260 672',ink,3);break;
 case 'risograph':
  art=circle(351,502,349,ink)+'<g opacity=".83">'+circle(655,512,330,a)+'</g>'+repeat(25,i=>box(0,140+i*29,1000,5,paper));break;
 default:art=box(0,0,483,975,a)+path('M518 975V0A482 975 0 0 1 1000 975Z',a);break;
 }
 return '<svg style="width:'+w+'px;height:'+h+'px;max-height:none;max-width:none;box-shadow:none" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="0 0 1000 1000" preserveAspectRatio="none" overflow="hidden">'+art+'</svg>';
}

// Give the title, drawing and caption a separate reading order in each edition.
export function editionLayout(l,c,scale){
 const {w,h,pad:p,metaY,wide,id,title,subtitle,asym}=l;
 const top=h*.132,end=metaY-37,H=end-top,W=w-2*p;
 const vertical=id==='folio'&&title.every(s=>/^[\u3000-\u9fff\uf900-\ufaff。，！、·｜？：；]+$/u.test(s));
 const center=id==='deco'||c.alignment==='centered';
 const side=wide||id==='folio';
 const titleHeight=H*(vertical?.78:side?.55:id==='optical'?.34:.29);
 let x=p, y=top, width=W,media,subY;
 const region=(X,Y,A,B)=>({x:X,y:Y,width:A,height:B});
 if(id==='folio'){
   x=p+W*.49;width=W*.51;media=region(p,top,W*.415,H*.88);
   y=top+H*.03;
 }else if(wide){
   const right=['deco','cutout','typewave'].includes(id);
   width=W*.46;x=right?w-p-width:p;
   media=region(right?p:p+W*.51,top,W*.49,H);
   y=top+H*.10;
 }else if(id==='optical'){
   media=region(0,top+H*.39,w,H*.47);
 }else if(id==='typewave'){
   media=region(p,top,W,H*.47);y=top+H*.51;
 }else if(id==='cinema'){
   media=region(0,h*.11,w,H*.55);y=top+H*.56;
 }else if(id==='deco'){
   media=region(p+W*.10,top,W*.80,H*.43);y=top+H*.48;
 }else{
   media=region(0,top,w,H*.49);y=top+H*.51;
 }
 width-=asym;
 const widthOf=s=>[...s].reduce((n,v)=>n+(/[a-z0-9 ]/.test(v)?.68:1),0);
 const maxLine=Math.max(1,...title.map(widthOf)), count=title.length;
 const desired=(id==='typewave'?135:id==='deco'?94:112)*scale;
 const size=Math.floor(vertical?Math.min(desired,width/(1.21*count),titleHeight/(maxLine*1.1)):Math.min(desired,(width-10)/maxLine,titleHeight/(1.13*count)));
 const fs=Math.max(size,28);
 const titleY=y+fs*.89;
 const bottom=vertical?y+maxLine*fs*1.1:titleY+(count-1)*fs*1.12+fs*.17;
 const fullCaption=id==='folio';
 const subX=fullCaption?p:x+asym,subW=fullCaption?W:width;
 const subSize=Math.floor(Math.min(27,(subW-10)/Math.max(1,...subtitle.map(widthOf)),H*.15/(subtitle.length*1.48)));
 const ss=Math.max(16,subSize);
 subY=id==='optical'&&!wide?top+H*.92:Math.max(bottom+ss+14,side&&!fullCaption?top+H*.72:end-H*.134+ss);
 const subBottom=subY+Math.max(0,subtitle.length-1)*ss*1.48;
 if(fullCaption)media.height=Math.min(media.height,subY-top-ss-24);
 if(size<28||subSize<16||subBottom+26>metaY||(!wide&&id==='optical'&&bottom>media.y-4))l.issues.push('文字超出当前版面，请减少换行或缩短文案');
 return {...l,ok:!l.issues.length,size:fs,titleY,titleBottom:bottom,titleX:x,usable:width,media,vertical,center,subX,subW,subY,subtitleSize:ss,subBottom};
}
