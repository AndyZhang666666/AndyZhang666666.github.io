import {sectionRange} from './section-range.mjs';
import {text} from './work-directory.mjs';
import {pokerFilm} from './poker-film.mjs';
export function directoryHome(html, projects){
  const {start,end}=sectionRange(html,'projects');
  const n=projects.filter(p=>p.group==='poker').length;
  const archive=`<a class="table-archive" href="/works/?topic=poker">${text('查看 '+n+' 个德州工具','Explore '+n+' poker tools')} <span aria-hidden="true">→</span></a>`;
  const section=`<section id="projects" class="section project-library home-table" data-exhibit-view="table"><div id="pokerStage">
    <div class="pgroup pgroup-poker" id="poker-table" data-pgroup="poker">
      <div class="pgroup-head"><h2 class="pgroup-title">${text('德州牌桌','At the poker table')}</h2>${archive}</div>
      <div class="pgroup-grid">${pokerFilm(archive)}</div>
    </div>
  </div></section>`;
  html=(html.slice(0,start)+section+html.slice(end)).replaceAll('href="#projects"','href="/works/"')
    .replace(/<script src="projects-split\.js[^"]*" defer><\/script>\n?/,'');
  if(!html.includes('href="#poker-table"'))html=html.replace(/(<a href="\/works\/"><span data-zh="完整作品库"[^]*?<\/a>)/,'$1<a href="#poker-table">'+text('德州牌桌','Poker table')+'<span aria-hidden="true">↗</span></a>');
  const script='<script src="/assets/work-nav.js?v=routes2"></script>';
  const navScript=/<script src="\/assets\/work-nav\.js(?:\?[^"]*)?"><\/script>/;
  html=navScript.test(html)?html.replace(navScript,script):html.replace('</head>',script+'\n</head>');
  if(!html.includes('rel="icon"'))html=html.replace('</head>','<link rel="icon" href="data:,">\n</head>');
  html=html.replace(/(assets\/demo-showcase\.mjs\?v=)[^"]+/g,(_,prefix)=>prefix+'20261227-decisions');
  if(!html.includes('/assets/print-exhibits.css'))html=html.replace('</head>','<link rel="stylesheet" href="/assets/print-exhibits.css">\n</head>');
  if(!html.includes('/assets/decision-studio.css'))html=html.replace('</head>','<link rel="stylesheet" href="/assets/decision-studio.css">\n</head>');
  for(const tag of ['<link rel="stylesheet" href="/assets/poker-film/screen.css">','<script type="module" src="/assets/poker-film/screen.mjs"></script>']){
    if(!html.includes(tag))html=html.replace('</head>',tag+'\n</head>');
  }
  // Only the portfolio entry points changed. Preserve every other stylesheet and script.
  html=html.replace(/((?:src|href)="(?:\/?assets\/(?:print-exhibits\.css|studio-home\.mjs|presentation-mode\.mjs)))(?:\?v=[^"]*)?"/g,'$1?v=20261224-entries"');
  html=html.replace(/((?:src|href)="jd\.(?:css|js))(?:\?v=[^"]*)?"/g,'$1?v=20261220-merged"');
  html=html.replace(/(jd\.js|railnav\.(?:js|css))\?v=[^"]+/g,'$1?v=20261224-paths');
  html=html.replace(/(src="jd\.js|href="\/assets\/print-exhibits\.css)(?:\?v=[^"]*)?"/g,'$1?v=20261224-next2"');
  // These two existing links use the same Studio title as the directory.
  return html.replaceAll('独立作品 · 一道菜，三种拼法','独立作品 · 一道菜，三种搜法')
    .replaceAll('Independent work · One dish, three spellings','Independent work · One dish, three search rules');
}
