// Hand-pixelled props for the four games, station signs, tools and post office.
const {min,max,round,abs,sin,cos,sqrt,ceil}=Math
const night='#16233c',dark='#303854',shine='#fff6d9',cream='#ffdb91',amber='#ec8c37',gold='#ffcc39',red='#eb4d3d',berry='#923359',lilac='#c9bffa',leaf='#5cca78',jade='#18706e',teal='#45c8c3',sky='#96edf6',slate='#50628e'
function pen(w,h){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.setAttribute('aria-hidden','true')
 const c=cv.getContext('2d');c.imageSmoothingEnabled=false
 const b=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(round(x),round(y),round(w),round(h))}
 const oval=(x,y,r,s,k)=>{
  for(let i=-s;i<=s;i++){let width=round(r*sqrt(1-(i/(s+.25))**2));b(x-width,y+i,width*2+1,1,k)}
 }
 const line=(x,y,X,Y,k,s=1)=>{
  const n=max(1,ceil(abs(X-x)),ceil(abs(Y-y)))
  for(let i=0;i<=n;i++)b(x+(X-x)*i/n,y+(Y-y)*i/n,s,s,k)
 }
 const box=(x,y,w,h,k,edge=night)=>{b(x+1,y,w-2,h,edge);b(x,y+1,w,h-2,edge);b(x+1,y+1,w-2,h-2,k)}
 const star=(x,y,r,k=shine)=>{b(x-r,y,r*2+1,1,k);b(x,y-r,1,r*2+1,k);b(x-1,y-1,3,3,k);b(x,y,1,1,shine)}
 return {cv,c,b,oval,line,box,star}
}
export function cartridge(i){
 const {cv,c,b,oval,line,box,star}=pen(166,114)
 cv.className='game-object'
 const palettes=[[berry,'#8252ba','#7135ae'],['#175a70','#297d93','#284d70'],['#5d344e','#ab5451','#994c57'],['#7f2f46','#9c4142','#c96032']]
 const [shadow,a,shade]=palettes[i]
 function glint(x,y,k=shine){star(x,y,4,k);b(x+6,y+6,2,2,k)}
 function coin(x,y,r){
  oval(x,y,r,r,night);oval(x,y,r-1,r-1,amber);oval(x,y-1,r-2,r-2,gold);oval(x,y-1,r-4,r-4,amber);oval(x,y,r-4,r-4,'#ffd744')
  b(x-1,y-5,3,9,amber);b(x-3,y-3,2,2,amber);b(x-2,y+3,6,1,amber);line(x-5,y-r+3,x-1,y-r+2,shine)
 }
 oval(85,100,63,5,shade);oval(85,99,49,3,shadow)
 // Background constellations are stepped, not resampled.
 for(let j=1;j<=30;j++){
  const x=j*31%162,y=j*19%88
  if(x<35||x>129)b(x,y,1+j%2,1+j%2,j%3?shade:cream)
 }
 if(i===0){
  // Studio easel, two crops, hand-mixed inks.
  for(const [x,y] of [[46,16],[110,16]]){
   const dx=x===46?-14:12
   line(x-2,y,x+dx-2,99,night,5);line(x-1,y,x+dx-1,99,amber,3);line(x,y,x+dx,99,cream)
  }
  box(73,4,8,91,amber);box(26,18,101,65,'#ffdfa5');box(28,15,101,65,shine)
  box(67,12,20,7,red);b(70,14,11,2,cream)
  b(34,22,41,50,'#f4b349');b(81,22,41,50,'#3553a4')
  oval(54,42,16,16,red);oval(54,42,9,9,'#ffbe41')
  for(let k=0;k<34;k++){b(36+k,68-k,1,k+1,night);if(k>3)b(82+k,63-round(.66*k),1,7,shine)}
  b(41,27,2,37,shine);b(38,30,26,2,shine)
  oval(104,42,14,14,cream);b(90,35,29,7,red)
  for(let k=0;k<5;k++)line(97+k*4,50,92+k*4,66,red,2)
  b(86,26,8,2,shine);b(86,30,17,1,shine)
  box(22,78,109,8,amber);b(23,79,107,2,cream)
  box(115,74,20,25,'#805075');box(113,72,24,6,cream)
  for(let j=0;j<3;j++){
   let x=116+j*12,y=48+j%2*7
   line(120+j*3,72,x,y,night,4);line(121+j*3,72,x+1,y,cream,2)
   oval(x+1,y,4,7,night);oval(x+1,y-1,3,5,[red,teal,gold][j]);b(x,y-4,1,3,shine)
  }
  oval(57,92,17,8,night);oval(57,91,16,7,cream)
  for(let j=0;j<4;j++)oval(46+6*j,90+2*(j%2),2,2,[red,leaf,jade,berry][j])
  glint(21,28);glint(142,17,gold)
 }
 if(i===1){
  // Checked manuscript. The red pencil and lens point at the same line.
  box(34,16,79,83,slate);box(30,12,79,83,cream);box(26,8,79,83,shine)
  b(29,10,5,79,cream);b(38,11,1,78,'#e78d61')
  for(let j=0;j<6;j++)box(23,14+j*13,9,4,teal)
  b(43,15,29,6,dark);b(76,15,17,6,red)
  for(let j=0;j<8;j++){
   b(43,28+j*7,j%3===0?31:55,2,slate)
   if(j===4)b(43,29+j*7,46,2,red)
  }
  line(114,64,140,90,night,11);line(114,65,139,90,red,8);line(117,66,141,90,cream,2)
  oval(97,48,30,30,night);oval(97,47,28,28,amber);oval(97,46,27,27,gold);oval(97,46,24,24,night);oval(97,46,22,22,sky)
  for(let j=0;j<3;j++)line(77+j*4,41,91+j*4,27,shine,2)
  line(84,45,93,54,night,5);line(93,54,108,37,night,5)
  line(84,45,93,54,jade,3);line(93,54,108,37,jade,3)
  b(112,59,2,2,shine);star(118,27,7);glint(14,68,gold);glint(145,49)
 }
 if(i===2){
  // Three six-frame contact sheets and a cursor changing the order.
  for(let j=2;j>=0;j--){
   const x=25+j*14,y=23-j*8
   box(x,y,78,77,j===0?shine:j===1?sky:'#9f84dd')
   b(x+2,y+2,74,8,night)
   for(let u=0;u<3;u++)b(x+5+u*5,y+3,3,3,[red,gold,leaf][u])
   for(let k=0;k<6;k++){
    let x1=x+5+(k%3)*23,y1=y+13+Math.floor(k/3)*30
    const bg=[sky,'#ffd375',lilac,'#f89e79','#719fdb','#9ae3b9'][k]
    box(x1,y1,21,25,bg)
    oval(x1+5+k*2,y1+6,3,3,shine)
    for(let a=1;a<20;a++){
     const h=round(4+8*abs(sin(a*.23+k)))
     b(x1+a,y1+24-h,1,h,k%2?berry:jade)
     b(x1+a,y1+24-round(h/2),1,round(h/2),k%2?red:teal)
    }
    b(x1,y1+26,12,1,night)
   }
  }
  line(107,58,142,58,night,6);line(121,60,137,44,gold,6);line(121,60,137,76,gold,6)
  for(let i=0;i<26;i++){b(83,62+i,i+1,1,night);if(i>4&&i<24)b(85,62+i,i-3,1,shine)}
  line(89,79,99,97,night,7);line(89,78,99,97,shine,5)
  glint(25,10,gold);glint(138,87)
 }
 if(i===3){
  // A meal deal, including the drink and the price of the discount.
  box(23,26,37,61,red);box(21,22,41,7,shine)
  b(26,30,5,47,'#ff9761');b(53,30,6,44,'#b42b43')
  for(let j=0;j<34;j++)b(25+j,55+round(4*cos(j*.17)),1,9,shine)
  line(39,22,41,8,night,4);line(41,8,53,5,night,4);line(40,21,42,9,red,2);line(42,9,53,6,red,2)
  oval(87,75,49,23,night);oval(87,73,47,22,sky);oval(87,69,48,20,night);oval(87,67,46,19,shine)
  oval(89,67,40,15,cream)
  for(let j=0;j<13;j++)oval(60+(j*17)%52,59+j%5*3,11,7,j%3?shine:'#f8e9ae')
  for(let j=0;j<7;j++)oval(104+j%4*5,62+j%3*4,5,6,j%2?leaf:jade)
  for(let j=0;j<3;j++)oval(94+j*5,73+2*sin(j*3),3,3,red)
  line(86,52,114,27,night,8);line(86,53,115,28,shine,5);oval(116,29,5,5,night);oval(116,29,4,4,shine);oval(121,34,5,5,night);oval(121,34,4,4,shine)
  oval(76,50,22,18,night);oval(90,44,14,12,night);oval(89,44,13,11,amber);oval(76,50,21,17,berry)
  oval(76,48,21,15,'#c85926');oval(76,44,18,11,amber);oval(74,40,10,5,'#ffb94d')
  for(let j=0;j<10;j++)b(63+(j*19)%29,43+(j*7)%13,2,2,j%2?cream:berry)
  for(let j=0;j<4;j++){oval(128,96-j*4,17,5,night);oval(128,95-j*4,16,4,amber);oval(128,94-j*4,15,3,gold)}
  coin(143,50,12);coin(36,90,10);glint(70,12);glint(129,69)
 }
 return cv
}

// The chapter marks share the hero's palette, material highlights and dark contour.
export function mark(kind){
 const {cv,b,box,line,oval,star}=pen(34,30)
 cv.className='bit-sign'
 const shineAt=(x,y)=>star(x,y,2,shine)
 switch(kind){
 case 'pass':
  box(3,5,27,20,amber);box(2,3,27,20,shine);box(5,6,9,13,sky);b(16,8,9,2,night);b(16,12,5,1,slate);b(16,16,8,1,slate)
  oval(9,11,2,3,dark);oval(9,15,3,2,berry);break
 case 'play':
  oval(17,24,15,3,slate)
  for(let x of [8,25]){oval(x,15,6,9,night);oval(x,15,5,8,teal)}
  b(8,6,18,13,night);b(7,7,19,11,sky);b(4,11,9,3,night);b(7,8,3,9,night)
  oval(23,14,2,2,berry);oval(27,10,2,2,red);b(15,15,3,1,slate);break
 case 'letter':
  box(2,8,30,18,cream);line(4,24,17,13,amber);line(30,24,17,13,amber)
  for(let j=0;j<12;j++)b(3+j,9+j,28-j*2,1,shine)
  line(3,9,16,20,night);line(30,9,17,20,night);oval(17,19,3,3,berry);oval(17,18,2,2,red)
  star(27,6,4,gold);break
 case 'scope':
  line(17,13,9,27,night,2);line(17,13,25,27,night,2);line(17,13,17,27,night)
  line(3,15,22,4,night,7);line(7,14,22,5,gold,5);line(8,14,23,5,shine)
  for(let i=0;i<3;i++)line(20+i,3,25+i,13,night,2)
  star(9,4,3,sunColour());star(30,19,2,cream);break
 case 'bag':
  box(10,3,14,8,amber);box(12,5,10,5,shine);box(2,8,30,18,berry);box(3,8,28,13,red);b(4,10,25,1,cream)
  for(let j of [7,23]){box(j,8,4,18,amber);box(j,16,4,5,gold)}
  b(15,13,4,3,shine);break
 case 'lab':
  for(let i=0;i<16;i++){b(1+i,9-round(i*.4),2,2*i*.4+1,night);b(32-i,9-round(i*.4),2,2*i*.4+1,night)}
  b(7,14,21,6,night);oval(17,20,10,3,slate);line(17,7,28,12,gold);line(28,12,28,22,gold);b(27,19,3,5,amber);oval(17,8,2,1,gold);break
 case 'gold':
  for(let j of [3,22]){box(j,6,9,9,gold);box(j+2,7,5,6,cream)}
  box(15,15,5,9,amber);box(8,23,19,4,night);box(12,21,11,3,gold);oval(17,13,8,6,night);oval(17,13,7,5,amber)
  box(9,4,17,10,gold);box(7,3,21,4,cream);b(10,9,5,6,gold);b(15,8,10,6,amber);b(13,7,2,7,shine);shineAt(25,3);break
 case 'tools':
  line(6,4,25,23,night,5);line(6,4,25,23,red,3)
  line(6,22,23,5,night,6);line(7,23,23,6,teal,4);oval(25,7,6,6,night);oval(25,7,5,5,sky)
  b(26,1,6,5,night);b(8,22,2,2,shine);break
 case 'search':
  line(18,16,26,24,night,5);line(20,18,26,24,red,3)
  oval(13,12,10,10,night);oval(13,12,9,9,amber);oval(13,12,7,7,night);oval(13,12,6,6,sky);line(9,12,13,8,shine,2);break
 case 'cards':
  box(5,4,15,22,cream);box(12,6,16,22,shine)
  oval(18,13,2,2,red);oval(22,13,2,2,red)
  for(let k=0;k<5;k++)b(16+k,14+k,9-2*k,1,red);b(14,8,2,2,red);b(24,24,2,2,red);shineAt(6,3);break
 default:
  for(let j=0;j<7;j++)b(7+j*3,25-j*3,2,4+j*3,j%2?red:gold)
 }
 return cv
}
function sunColour(){return '#ffce4c'}

export function vignette(place){
 const {cv,c,b,box,line,oval,star}=pen(220,76)
 cv.className='bit-scene'
 const grass=(x,y,k)=>{for(let j=0;j<9;j++){let a=x+j*3-12,d=round(4+3*sin(j*8+x));oval(a,y-d,6,d+1,k);oval(a-2,y-d-1,3,3,j%2?jade:leaf)}}
 if(place==='stars'){
  for(let i=0;i<62;i++){let x=i*71%220,y=i*43%65;if(i%11===0)star(x,y,2,gold);else b(x,y,1,1,shine)}
  oval(55,26,15,15,'#fff6b8');oval(61,21,13,13,'#293057')
  for(let x=0;x<221;x++){
   let h=round(6+8*abs(sin(x*.081))+10*abs(cos(x*.043)))
   b(x,76-h,1,h,'#485381');b(x,76-h*.6,1,h*.6,'#19283f')
  }
  oval(150,56,34,33,night);oval(150,56,32,31,slate);oval(148,55,30,29,'#a29bda')
  for(let x=0;x<20;x++){const y=round(55-sqrt(29*29-x*x));b(140+x,y,1,56-y,night)}
  line(146,39,96,17,night,14);line(144,41,98,19,teal,10);line(144,42,100,22,sky,3)
  for(let j=0;j<3;j++)line(102+j*10,16+j*5,95+j*10,32+j*5,night,4)
  line(101,17,94,33,amber,2);star(89,20,4,gold)
  box(112,53,77,24,dark);box(111,51,79,6,teal);box(116,56,69,25,slate)
  for(let x=119;x<184;x+=9){box(x,60,6,12,gold);b(x+1,66,4,1,amber)}
  b(0,74,220,2,night)
 }
 if(place==='post'){
  for(let j=0;j<6;j++){let x=j*37,y=72-round(4*sin(j));grass(x,y,'#254e57')}
  b(94,23,8,51,night);b(96,23,4,51,amber);oval(96,25,14,15,night);oval(96,25,13,14,'#9b3846')
  box(82,25,27,22,berry);box(98,11,60,36,red);b(95,12,12,33,red);b(91,15,60,2,'#ffaf65')
  oval(146,25,14,15,night);oval(146,25,13,14,red);box(132,24,29,23,red);b(133,22,27,12,red)
  box(137,23,20,6,dark);box(104,25,20,3,amber);box(104,5,4,25,night);box(105,5,15,10,gold)
  box(137,27,20,14,shine);line(137,40,147,33,amber);line(146,33,156,40,amber)
  line(137,28,147,35,berry);line(147,35,156,28,berry)
  b(145,32,4,3,red)
  for(let i=0;i<12;i++){let x=round(22+i*6);b(x,34+5*sin(i*.6),2,1,night)}
  line(22,34,41,28,shine,2);line(22,35,38,41,shine,2)
  grass(101,75,jade);grass(188,75,dark)
  for(let i=0;i<17;i++){let x=2+(i*57)%212;let y=54+(i*13)%14;b(x,y,1,74-y,jade);oval(x,y,2,2,i%2?gold:red);b(x,y,1,1,shine)}
 }
 if(place==='lab'){
  box(72,9,82,55,night);box(74,11,78,49,teal);box(78,15,58,41,dark)
  for(let i=0;i<5;i++)b(80,18+i*8,54,1,slate)
  for(let i=0;i<6;i++)b(84+i*9,17,1,37,slate)
  for(let j=0;j<53;j++){let x=j+80;b(x,35+11*sin(j*.3)*cos(j*.2),1,3,leaf)}
  for(let i=0;i<3;i++){oval(144,21+i*13,5,5,night);oval(143,20+i*13,3,3,[red,cream,gold][i])}
  box(89,63,48,8,slate);box(61,69,111,6,dark)
  for(let i=0;i<3;i++){let x=160+i*14;box(x,10+i*5,11,58-i*5,night);box(x+1,10+i*5,9,53-i*5,[teal,amber,red][i]);b(x+3,49,5,8,cream)}
  for(let i=0;i<3;i++)box(24+i*4,62-i*8,37,8,[red,teal,cream][i])
  oval(45,27,11,11,amber);line(40,25,45,29,night,2);line(45,29,49,18,night,2);box(40,36,11,9,night);star(29,15,3,gold)
 }
 return cv
}
