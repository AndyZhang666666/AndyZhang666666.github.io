/* A hand-drawn pair of postmarks. No tracking, external calls or address book. */
const root=document.documentElement;
const english=()=>root.lang.startsWith('en');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const reduce=()=>root.dataset.motion==='reduce'||reduced.matches;
const signature='<path d="M5 68 Q47 0 52 8 C55 11 38 71 49 62 C63 50 77 24 68 40 L56 63 Q88 20 80 44 Q74 58 84 56 Q115 29 96 37 C87 39 83 60 91 55 Q115 34 119 5 Q93 65 108 52 L125 33 C110 64 127 48 140 31 Q123 86 103 81 C94 79 124 58 159 38 M14 45Q31 40 60 38 M150 18Q186 6 210 7 L144 53 Q171 45 216 52 M26 79Q70 60 232 63" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.9" pathLength="1"/>';
document.querySelector('.cover-autograph')?.insertAdjacentHTML('beforeend','<svg viewBox="0 0 240 90" fill="none">'+signature+'</svg>')
const london=`<circle cx="105" cy="55" r="31" fill="#fdc115"/>
<path d="M0 83L28 73 L42 81L67 75L109 87L137 81L160 76V126H0" fill="#2971ad"/>
<g fill="none" stroke="#faf0cf">
<circle cx="52" cy="71" r="34" stroke-width="3"/><circle cx="52" cy="71" r="38" stroke-width="4" stroke-dasharray="3 9"/>
${Array.from({length:12},(_,i)=>'<path d="M52 37V105" transform="rotate('+i*15+' 52 71)" stroke-width=".72"/>').join('')}
<path d="M32 109L52 70L65 109" stroke-width="4"/></g>
<path fill="#131e48" d="M0 112L0 102H71L74 84 L77 99H84V91H90V102H95V62H92L98 47H101L106 19L111 47H114L119 62H117V101H123L127 76L130 101H136L140 78L144 98H152L155 73L160 98V117H0"/>
<circle cx="106" cy="70" r="7" fill="#fff4d7"/><path stroke="#121f57" stroke-width="1.4" d="M106 65V71L111 72"/>
<path stroke="#fac833" stroke-width="1.8" d="M99 81H113 M101 84V110 M106 84V101 M111 84V110 M106 110V105 M134 105H160 M135 109H160"/>
<path d="M0 117H160V136H0Z" fill="#4787bd"/><path stroke="#fff1c6" stroke-width="2" d="M2 122H70M86 125H139 M20 130H81 M127 130H159 M96 121H120"/>`;
const bristol=`<circle fill="#ffd454" cx="91" cy="62" r="36"/>
<path fill="#e9995b" d="M0 77Q41 58 73 81T160 67V139H0"/>
<path fill="#853530" d="M0 106Q31 92 57 102T122 88L160 86V140H0"/>
<path fill="#291b36" d="M0 117L25 79L47 85L65 135H0ZM160 69L117 80L100 136H160"/>
<path fill="none" stroke="#291b36" d="M0 65L27 45 Q78 86 121 40L160 61M0 85L160 78" stroke-width="3.2"/>
<g stroke="#291b36" stroke-width="1.25">${Array.from({length:26},(_,i)=>{let t=i/25,x=27+94*t,y=(1-t)**2*45+172*t*(1-t)+40*t*t;return '<path d="M'+x.toFixed(1)+' '+y.toFixed(1)+'V'+(84-5*t).toFixed(1)+'"/>'}).join('')}</g>
<path fill="#291b36" d="M20 42H37V48H35V83H22V48H20ZM114 38H130V44H128V81H116V44H114Z"/>
<path fill="#ffe6bf" d="M26 83V56Q29 51 31 56V83ZM120 79V52Q123 47 124 52V79ZM66 135L80 111H92L96 117H84L95 135"/>
<path fill="none" stroke="#eaad6b" stroke-width="1.7" d="M29 93L14 116M37 93L25 113M41 104L31 123M119 97L128 106M127 92L137 105M132 88L144 98"/>`;
const places=['LONDON','BRISTOL'];
function art(place){
  return `<rect width="160" height="160" fill="${place?'#c9381d':'#142d86'}"/>${place?bristol:london}
 <g fill="#fff4d7"><path d="M20 17q8-1 13 5q5-7 14-6q-9 2-14 10q-6-6-13-9M56 29q5-1 8 2q4-4 9-3q-7 3-9 6q-2-3-8-5"/>
 <text x="80" y="154" text-anchor="middle" font-family="Georgia,serif" font-size="16" font-weight="bold" letter-spacing="3">${places[place]}</text></g>`;
}
function postmark(place){
 const code=place?'BRS':'LON';
 return `<g transform="rotate(-14 51 51)" fill="none" stroke="currentColor" stroke-width="2.1">
 <circle cx="51" cy="51" r="47"/><circle cx="51" cy="51" r="43" stroke-width="1.1"/><path d="M10 39H92M10 64H92"/>
 <g style="font-family:Georgia,serif;text-anchor:middle;letter-spacing:1.5px" stroke="none" fill="currentColor"><text x="51" y="31" font-size="12">✧ ${code} ✧</text><text x="51" y="59" font-size="20" font-weight="bold">Q · Y</text><text x="51" y="81" font-size="11">ANDY</text></g>
 ${[30,41,52,63,74].map(y=>'<path d="M101 '+y+'q12-9 24 0t25 0t17 0" opacity=".8" stroke-width="1.6"/>').join('')}</g>`;
}
function keepsake(place){
 const en=english(), accent=place?'#9f3325':'#1d3888';
 const title=en?'See you soon.':'下次见。';
 const sub=en?'May the next question be a good one.':'愿你总能遇到有意思的问题。';
 const glyph='font-family="Georgia, Songti SC, STSong, serif"';
 const stripe='<rect width="1280" height="18" fill="url(#trim)"/>';
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800">
 <title>${places[place]} · ${title}</title>
 <defs><pattern id="trim" patternUnits="userSpaceOnUse" width="80" height="18">
  <path fill="#ce412b" d="M2 18L16 0H38L24 18Z"/><path fill="#28497a" d="M42 18L56 0H78L64 18Z"/>
 </pattern><pattern id="dots" patternUnits="userSpaceOnUse" width="18" height="18"><circle r="1.2" cx="8" cy="8" fill="#705746" opacity=".21"/></pattern></defs>
 <rect width="1280" height="800" fill="#f6f0e1"/>${stripe}<g transform="translate(0 782)">${stripe}</g>
 <g font-family="Menlo,monospace" font-size="19" letter-spacing="3" fill="${accent}">
  <text x="59" y="86">QY   /   CORRESPONDENCE</text><text x="1220" y="86" text-anchor="end">POSTCARD   № 0${place+1}</text>
 </g>
 <path stroke="#a29982" d="M59 112H1221M59 685H1221"/>
 <rect x="60" y="131" width="718" height="530" fill="url(#dots)"/>
 <g transform="translate(78 146) rotate(-4 257 257)">
  <rect x="-5" y="5" width="518" height="518" fill="#8f765e" opacity=".2"/>
  <rect x="0" y="0" width="518" height="518" fill="#fff7e7"/>
  <rect width="518" height="518" fill="none" stroke="#f6f0e1" stroke-width="15" stroke-dasharray=".01 18.5" stroke-linecap="round"/>
  <rect x="25" y="25" width="468" height="468" stroke="#a69477" fill="none"/>
  <svg x="35" y="35" width="448" height="448" viewBox="0 0 160 160" overflow="hidden" font-family="Georgia,serif">${art(place)}</svg>
 </g>
 <g transform="translate(560 157) scale(1.35)" color="#a12d1f" opacity=".82">${postmark(place)}</g>
 <g ${glyph} fill="#25242d">
   <text x="678" y="429" font-size="${en?83:111}" font-weight="bold" letter-spacing="-3">${title}</text>
   <text x="686" y="504" font-size="29">${sub}</text>
 </g>
 <g color="${accent}" transform="translate(919 554) rotate(-5) scale(1.18)">${signature}</g>
 <g fill="#28283a" ${glyph} font-size="26"><text x="59" y="741">张千羽　Andy Zhang</text>
  <text x="1220" y="741" text-anchor="end">andyzhang666666.github.io</text>
 </g></svg>`;
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}

function postcard(){
 const grid=document.querySelector('#contactGrid'),title=document.querySelector('#contact .contact-title'),sub=document.querySelector('#contact .contact-sub');
 if(!grid||!title||!sub||document.querySelector('.qy-post'))return;
 const desk=document.createElement('div');
 desk.className='qy-post';
 desk.innerHTML=`<div class="qy-hi"></div>
 <div class="qy-autograph" aria-hidden="true"><svg viewBox="0 0 240 90">${signature}</svg></div>
 <div class="qy-station"><button class="qy-letter" type="button">
 <span class="qy-stamp"><span class="qy-print"><svg aria-hidden="true" viewBox="0 0 160 160">${art(0)}</svg></span></span>
 <svg class="qy-mark" aria-hidden="true" viewBox="0 0 202 102">${postmark(0)}</svg>
 <span class="qy-invite"></span>
 </button><a class="qy-keep" hidden></a></div>`;
 grid.before(desk);
 desk.querySelector('.qy-hi').append(title,sub);
 const save=desk.querySelector('.qy-keep'),btn=desk.querySelector('.qy-letter'),stamp=btn.querySelector('.qy-stamp'),mark=btn.querySelector('.qy-mark'),invite=btn.querySelector('.qy-invite');
 let place=0,stamped=false;
 function update(){
   if(stamped){
     save.textContent=english()?'Keep postcard ↓':'收下明信片 ↓';
     save.download='Andy-Zhang-'+places[place]+'.svg';
     save.href=keepsake(place);save.hidden=false;
     save.setAttribute('aria-label',(english()?'Save postcard as SVG, ':'保存明信片 SVG，')+places[place]);
   }
   invite.textContent=english()?(stamped?'Swap ↻':'Stamp ↓'):(stamped?'换一枚 ↻':'盖个邮戳 ↓');
   btn.setAttribute('aria-label',english()?(stamped?'Show '+places[1-place]+' stamp':'Add a London postmark'):(stamped?'换成'+(place?'伦敦':'布里斯托')+'邮票':'给伦敦邮票盖上邮戳'));
 }
 update();
 new MutationObserver(update).observe(root,{attributes:true,attributeFilter:['lang']});
 btn.addEventListener('click',()=>{
   if(stamped)place=1-place;
   btn.querySelector('.qy-print svg').innerHTML=art(place);
   mark.innerHTML=postmark(place);
   desk.classList.add('qy-sealed');
   if(!reduce() && stamp.animate){
     for(const item of [stamp,mark,desk.querySelector('.qy-autograph path')])item.getAnimations().forEach(a=>a.cancel());
     stamp.animate(stamped?[{transform:'translate(0,-9%) rotate(-9deg) scale(.91)',opacity:.6},{transform:'translate(0,0) rotate(9deg)',opacity:1}]:[{scale:1},{scale:.94,offset:.45},{scale:1}],{duration:300,easing:'cubic-bezier(.25,.72,.21,1)'});
     mark.animate([{opacity:0,scale:1.7},{opacity:.93,scale:.96,offset:.48},{opacity:.87,scale:1}],{duration:280,delay:stamped?190:35,fill:'backwards',easing:'ease-out'});
     desk.querySelector('.qy-autograph path').animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:955,delay:130,fill:'backwards',easing:'cubic-bezier(.36,.06,.4,1)'});
   }
   stamped=true;update();
 });
}
if(root.dataset.cut==='folio')postcard();

/* Follow an inspector's pointer without shifting the drawing or consuming its input. */
const academic=document.getElementById('education');
if(academic){
 let scheduled=0,left=0,top=0,last;
 academic.addEventListener('pointermove',e=>{
   const pane=e.target.closest('.rp-illustration');
   if(!pane||reduce()||e.pointerType!=='mouse')return;
   left=e.clientX;top=e.clientY;last=pane;
   if(!scheduled)scheduled=requestAnimationFrame(()=>{
     scheduled=0;
     if(!last?.isConnected||reduce())return;
     const pos=last.getBoundingClientRect();
     last.style.setProperty('--qx',(left-pos.left)+'px');
     last.style.setProperty('--qy',(top-pos.top)+'px');
   });
 },{passive:true});
}
