import {readFileSync,writeFileSync} from 'node:fs'
const file=path=>new URL('../'+path,import.meta.url)
const read=path=>readFileSync(file(path),'utf8')
const mark=(name,body)=>'<!--edition-'+name+'-->'+body+'<!--/edition-'+name+'-->'
const names={folio:['纸上展厅','Gallery'],arcade:['像素专列','Express']}
function tabs(cut,library){
 const base=library?'/works/':'/'
 function tab(name,cn,en,path,icon){
  const active=cut===name
  return (active?'<span aria-current="page">':'<a href="'+base+path+'">')+
   '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="'+icon+'"/></svg>'+
   '<span data-zh="'+cn+'" data-en="'+en+'">'+cn+'</span>'+(active?'</span>':'</a>')
 }
 return '<div class="edition-tabs" role="group" aria-label="网站版本 / Edition">'+
  tab('folio',...names.folio,'','M8 3h8v3h6v14H2V6h6zM10 5v1h4V5zM4 10v2h7v2h2v-2h7v-2z')+
  tab('arcade',...names.arcade,'pixel.html','M5 5h14v2h2v3h2v10h-5v-2h-2v-2H8v2H6v2H1V10h2V7h2zM6 8v2H4v2h2v2h2v-2h2v-2H8V8zM14 11v2h2v-2zM17 8v2h2V8z')+'</div>'
}
export function edition(source,cut='folio',library=false){
 const pixel=cut==='arcade'
 const items=[...(library?['featured','catalog']:['shell',cut,'featured','details']),'edition',pixel?'journey':'pressbook']
 const styles=[...items,...(pixel&&!library?['dispatch']:[])].map(x=>'<link rel="stylesheet" href="/ink/'+x+'.css">').join('')
 const scripts=items.map(x=>'<script type="module" src="/ink/'+x+'.mjs"></script>').join('')
 const target='<button id="'+(library?'workLanguage':'directoryToggle')+'"'
 if(!source.includes(target))throw Error('Missing navigation')
 let html=source.replace(/<!--edition-(tabs|css|js)-->[^]*?<!--\/edition-\1-->/g,'')
  .replace(/<link [^>]*href="https:\/\/fonts\.[^>]*>/g,'')
  .replace(/<html (?:data-cut="\w+" )?/,'<html data-cut="'+cut+'" ')
  .replace(target,()=>mark('tabs',tabs(cut,library))+target)
  .replace('</head>',mark('css',styles)+'</head>').replace('</body>',mark('js',scripts)+'</body>')
 html=html.replace(/<title>(.*?)<\/title>/,(_,title)=>{
  const base=title.replace(/^像素版 · /,'').split(' · ').filter(part=>!Object.values(names).some(([zh])=>zh===part)).join(' · ')
  return '<title>'+base+' · '+names[cut][0]+'</title>'
 })
 if(library)return html
 const from=html.indexOf('<section id="top"'),to=html.indexOf('<!-- ============ ABOUT')
 if(from<0||to<from)throw Error('Missing cover')
 const old=html.slice(from,to)
 const papers=old.match(/<!--studio-desk-->[^]*?<!--\/studio-desk-->/)[0]
 const cv=old.match(/<details class="resume-picker"[^]*?<\/details>/)[0]
 const cover=read('content/editions/'+cut+'.html').trim().replace('<!--RESUME-->',()=>cv).replace('<!--PAPERS-->',()=>papers)
 html=html.slice(0,from)+cover+'\n\n'+html.slice(to)
 if(pixel){
  const desk='<section id="sketchbook" class="section print-cover"><h2 data-zh="工作台上的三张纸" data-en="Three notes from my desk">工作台上的三张纸</h2>'+papers+'</section>\n'
  html=html.replace('<!-- ============ AI VIEWS',m=>desk+m)
 }
 return html
}
export function writeEditions(){
 for(const dir of ['', 'works/']){
  const home=edition(read(dir+'index.html'),'folio',!!dir)
  writeFileSync(file(dir+'index.html'),home)
  writeFileSync(file(dir+'pixel.html'),edition(home,'arcade',!!dir))
 }
}
