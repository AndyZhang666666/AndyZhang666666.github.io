import {sheet} from './proof.js?v=6.1';
import {t} from './studies.js?v=6.1';
import {posterPalette,imageSvg,safeImageUrl} from './artwork.js?v=6.1';
import {DIRECTIONS,measure} from './studio-directions.js?v=6.1';
import {printPlate,escapeXml} from './editions.js?v=6.1';
import {rasterize} from './exports.js?v=6.1';

// Coordinates are in the exported pixel space. Variants never write back to a poster.
export const formats={
 record:['唱片封面','Album cover',1200,1200,['唱片名','Album'],['艺人','Artist']],
 issue:['杂志封面','Magazine',1080,1440,['主标题','Headline'],['本期导读','Teaser'],['刊名','Masthead']],
 social:['社交封面','Social post',1080,1350,['主标题','Headline'],['一句话介绍','Caption'],['栏目','Series']],
 invite:['邀请函','Invitation',960,1440,['活动','Event'],['邀请语','Invitation'],['落款','From'],true],
 pass:['入场券','Ticket',1800,720,['活动','Event'],['入场说明','Admission'],['票面名称','Label'],true],
 hero:['横幅','Banner',1920,720,['大标题','Headline'],['简介','Caption'],['署名','Credit']]
};
const plain=s=>String(s||'').replace(/<br\s*\/?>|\n/gi,' ').trim();
export function materialCopy(key,c,a){
 return [c[1],key==='record'?c[3]:key==='pass'?a.details.action||c[3]:c[2],key==='invite'||key==='hero'?c[3]:c[0],a.details.when,a.details.where,key==='pass'?'':a.details.action].map(plain);
}
function typeset(str,w,h,cap,maxLines,weight){
 const units=String(str).match(/[a-zA-Z0-9’'-]+|\S|\s/gu)||[];
 const min=weight===800?42:23;
 for(let size=cap;size>=min;size--){
  const rows=[];
  let row='';
  for(const piece of units){
   if(row&&(measure(row+piece)*size>w-5)){rows.push(row.trim());row='';}
   if(piece.trim()||row)row+=piece;
  }
  if(row.trim())rows.push(row.trim());
  if(rows.length<=maxLines&&size*1.19*rows.length<=h&&rows.every(s=>measure(s)*size<=w-4))return {rows,size};
 }
 return null;
}
export function compose(room,key,copy){
 const [,,w,h]=formats[key];
 const {canvas:c,artwork:art}=room;
 const id=Object.hasOwn(DIRECTIONS,c.artDirection)?c.artDirection:'swiss';
 const colours=posterPalette(DIRECTIONS[id],c,room.posterSettings);
 const [paper,ink,accent]=colours;
 const serif="Georgia,'Songti SC',serif",sans="Arial,'PingFang SC',sans-serif";
 const family=c.typography==='mono_tech'?'monospace':c.typography==='editorial_serif'||['folio','deco','editorial'].includes(id)?serif:sans;
 const problems=[];
 const text=(i,x,y,width,height,cap,lines=1,weight=500,center=false,font=family)=>{
  const v=copy[i].trim();
  if(!v){if(i===0)problems.push(i);return '';}
  const type=typeset(v,width,height,cap,lines,weight);
  if(!type){problems.push(i);return '';}
  return type.rows.map((s,j)=>'<text x="'+(center?x+width/2:x)+'" y="'+(y+type.size*(.96+1.19*j))+'" text-anchor="'+(center?'middle':'start')+'" font-family="'+font+'" font-size="'+type.size+'" font-weight="'+weight+'">'+escapeXml(s)+'</text>').join('');
 };
 const artAt=(x,y,width,height)=>{
  const media={x,y,width,height};
  if(art.image)return imageSvg({media,art});
  if(c.decorElements==='none')return '';
  return printPlate(id,media,colours,copy[0],c.decorElements==='bold_shapes',art.clean===true);
 };
 const line=(x,y,x2,y2,weight=2,stroke=ink)=>'<path d="M'+x+' '+y+'L'+x2+' '+y2+'" stroke="'+stroke+'" stroke-width="'+weight+'"/>';
 const ring=(r,width)=>'<circle cx="600" cy="572" r="'+r+'" stroke-width="'+width+'" fill="none" stroke="'+ink+'"/>';
 const box=(x,y,width,height,paint)=>'<rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+'" fill="'+paint+'"/>';
 let plate='';
 switch(key){
  case 'record':
   plate=box(0,0,1200,1200,ink)+box(16,16,1168,1168,paper)+
    '<g opacity=".47">'+Array.from({length:17},(_,i)=>ring(326+i*6,i%5?1:3)).join('')+'</g>'+
    '<defs><clipPath id="disc"><circle cx="600" cy="572" r="318"/></clipPath></defs><g clip-path="url(#disc)">'+artAt(282,254,636,636)+'</g>'+
    ring(322,2)+text(1,60,55,1080,76,49,1,500,true)+text(0,54,1004,1092,152,117,2,800,true);
   break;
  case 'issue':
   plate=text(2,58,24,964,192,157,1,800,false,serif)+line(58,220,1022,220,8)+line(58,235,1022,235)+
    artAt(58,260,964,686)+line(58,973,1022,973)+text(0,58,1002,964,228,126,2,800)+
    box(58,1268,14,105,accent)+text(1,98,1260,915,122,43,3,400,false,serif);
   break;
  case 'social':
   plate=box(62,65,46,46,accent)+text(2,128,59,887,78,40)+
    text(0,56,170,960,373,186,3,800)+artAt(0,570,1080,531)+
    text(1,62,1157,956,150,57,3,500);
   break;
  case 'invite':
   plate='<rect x="28" y="28" width="904" height="1384" stroke="'+ink+'" fill="none" stroke-width="2"/>'+
    artAt(136,92,688,412)+text(0,86,566,788,222,110,2,800,true)+
    text(1,100,812,760,124,37,3,400,true,serif)+line(426,971,534,971,5,accent)+
    text(3,82,1016,796,84,39,2,500,true)+text(4,82,1114,796,88,40,2,500,true)+
    text(5,82,1230,796,66,32,2,500,true)+text(2,82,1323,796,62,32,1,500,true);
   break;
  case 'pass':
   plate=box(0,0,18,720,accent)+artAt(56,54,474,611)+text(2,580,66,666,72,44)+line(580,165,1246,165)+
    text(0,580,207,666,294,120,3,800)+text(1,580,543,666,122,42,3)+
    '<path d="M1296 0V720" stroke="'+ink+'" stroke-dasharray="10 10" stroke-width="3"/>'+
    text(3,1347,120,402,175,65,3,800)+line(1347,338,1749,338,6,accent)+
    text(4,1347,401,402,177,49,3,500)+line(1347,635,1749,635,2);
   break;
  case 'hero':
   plate=artAt(1116,0,804,720)+line(75,72,135,72,12,accent)+text(2,166,47,888,85,40)+
    text(0,72,163,985,286,151,2,800)+text(1,75,503,985,154,51,3);
   break;
 }
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" fill="'+ink+'">'+box(0,0,w,h,paper)+plate+'</svg>';
 return {svg,w,h,problems,missing:!!art.image&&!safeImageUrl(art.image)};
}
function download(blob,name,area){
 const link=document.createElement('a');
 link.href=URL.createObjectURL(blob);link.download=name;
 link.textContent=t('再次下载 ','Download again ')+name;
 area.replaceChildren(link);link.click();
 setTimeout(()=>{link.remove();URL.revokeObjectURL(link.href);},60000);
}
export function showSet(room,c,dirty){
 const $=sheet('printSet',t('成套物料','Print collection'),
  '<div class="edition-pad"><div class="chooser"><select id="formatChoice" aria-label="'+t('选择物料','Select piece')+'">'+
  Object.entries(formats).map(([key,[zh,en]])=>'<option value="'+key+'">'+t(zh,en)+'</option>').join('')+'</select><span id="pixelSize"></span></div>'+
  '<div class="setGrid"><div id="pieceView"></div><div><p id="pieceHelp">'+
  (dirty?t('尚有编辑未应用，这里使用更新前的画布。','Using the last applied canvas. '):'')+
  t('沿用画布主题与主图。单独改字，切换时保留，关闭后清空。','Uses the current art. Edits stay here until this window closes.')+
  '</p><div id="pieceCopy"></div></div></div><div id="pieceNotice" role="status"></div></div>'+
  '<div class="proof-actions"><button id="saveVector">SVG</button><button id="saveBitmap" class="ink-button">'+t('下载 PNG','Save PNG')+'</button></div>');
 const drafts=new Map();
 let key,data;
 function preview(){
  data=compose(room,key,drafts.get(key));
  $('#pieceView').innerHTML=data.svg;
  const invalid=data.problems.length||data.missing;
  $('#pieceNotice').textContent=data.missing?t('主图尚未恢复，请重新选择图片。','Reselect your missing image.'):invalid?t('标出的文字为空或放不下，请补全或缩短后导出。','Fill or shorten the marked fields to export.'):'';
  for(const field of $('#pieceCopy').querySelectorAll('input'))field.setAttribute('aria-invalid',String(data.problems.includes(Number(field.dataset.field))));
  $('#saveBitmap').hidden=$('#saveVector').hidden=!!invalid;
 }
 function change(){
  key=$('#formatChoice').value;
  const [,,w,h,title,sub,third,details]=formats[key];
  if(!drafts.has(key))drafts.set(key,materialCopy(key,c,room.artwork));
  $('#pixelSize').textContent=w+' × '+h+' px';
  const labels=[title,sub,third];
  if(details)labels.push(['时间','Time'],['地点','Venue'],key==='pass'?null:['行动说明','Action']);
  $('#pieceCopy').innerHTML=labels.map((pair,i)=>pair?'<label>'+t(...pair)+'<input data-field="'+i+'" value="'+escapeXml(drafts.get(key)[i])+'"></label>':'').join('');
  preview();
 }
 $('#pieceCopy').oninput=e=>{drafts.get(key)[Number(e.target.dataset.field)]=e.target.value;preview();};
 $('#formatChoice').onchange=change;
 $('#saveVector').onclick=()=>download(new Blob([data.svg],{type:'image/svg+xml;charset=utf-8'}),'TasteRoom-'+key+'.svg',$('#pieceNotice'));
 $('#saveBitmap').onclick=async()=>{
  const {svg,w,h}=data,name=key;
  const area=$('#pieceNotice'),source=data;
  try{
   const blob=await rasterize(svg,w,h);
   if(data===source&&area.isConnected)download(blob,'TasteRoom-'+name+'.png',area);
  }
  catch{if(data===source&&area.isConnected)area.textContent=t('未能渲染图片，请改用 SVG。','Could not render. Try SVG.');}
 };
 change();
}
