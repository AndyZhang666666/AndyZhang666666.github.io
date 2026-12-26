import {strict as assert} from 'node:assert';
import {ARTBOARDS,artworkDefault,artworkLayout,artworkSvg} from '../artwork.js';
import {DIRECTIONS} from '../studio-directions.js';
import {BASE} from '../engine.js';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const b=await chromium.launch({channel:'chrome',headless:true});
const fixtures=[
 ['产品分享会','下一屏｜如何让推荐更懂你？','每一次停留，都是一种兴趣吗？','本周五 19:30'],
 ['Product talk','The Next Six | What Should You See Next?','When does a view signal genuine interest?','Friday, 7:30 pm'],
 ['Product talk','How could a feed really understand you?','A short experiment about discovery and taste.','Friday, 7:30 pm'],
 ['用户体验','The Next Six · 如何让推荐更懂你？','Swipe once. 看一看这次发生了什么。','第四期']
];
const failures=[];
let count=0;
try{
 const page=await b.newPage({viewport:{width:1640,height:1240}});
 await page.setContent('<style>body{margin:0}#print{width:max-content}</style><div id="print"></div>');
 for(const copy of fixtures)for(const [id,d] of Object.entries(DIRECTIONS))for(const format of Object.keys(ARTBOARDS))for(const clean of [true,false]){
  const artwork={...artworkDefault(),clean,format,details:{when:'Fri 12:00',where:'书店二楼',action:'预约留座'}};
  const room={canvas:{...BASE,artDirection:id,decorElements:'bold_shapes'},artwork};
  const l=artworkLayout(room,copy);
  const problems=await page.evaluate(({svg,l})=>{
   document.querySelector('#print').innerHTML=svg;
   const bounds=el=>el.getBoundingClientRect();
   const poster=document.querySelector('#print > svg');
   const headline=bounds(poster.querySelector('[data-print=headline]'));
   const caption=bounds(poster.querySelector('[data-print=caption]'));
   const image=new DOMRect(l.media.x,l.media.y,l.media.width,l.media.height);
   const overlaps=(a,b)=>a.right>b.left&&b.right>a.left&&a.top<b.bottom&&b.top<a.bottom;
   const issues=[...l.issues];
   if(overlaps(headline,caption))issues.push('title over caption');
   if(overlaps(headline,image))issues.push('title over art');
   if(overlaps(caption,image))issues.push('caption over art');
   if(caption.bottom>l.metaY-20)issues.push('caption over details');
   for(const el of poster.querySelectorAll('text')){
    const r=bounds(el);
    if(r.left<0||r.right>l.w||r.top<0||r.bottom>l.h)issues.push('clipped '+el.textContent);
    if(el.closest('svg')!==poster&&(r.left<image.left-1||r.right>image.right+1||r.top<image.top-1||r.bottom>image.bottom+1))issues.push('clipped plate '+el.textContent);
   }
   return issues;
  },{svg:artworkSvg(room,copy,d),l});
  count++;
  if(problems.length)failures.push([copy[1],id,format,clean,problems]);
 }
 assert.deepEqual(failures,[]);
 console.log('PASS',count,'prints, actual browser text bounds, headline, caption, artwork and event separation');
}finally{await b.close()}
