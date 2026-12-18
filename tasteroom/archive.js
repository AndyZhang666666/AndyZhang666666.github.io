import {DIRECTIONS} from './directions.js?v=20261218-v3';
import {t} from './studies.js?v=20261218-4';
import {label,sceneName} from './transfer.js?v=3';
import {validChoice} from './engine.js?v=20261218-v3';
import {sheet} from './proof.js?v=3';

const fields={
  typography:['字体','Type'],artDirection:['构图','Direction'],colorMood:['色彩','Colour'],
  layoutDensity:['留白','Space'],alignment:['对齐','Alignment'],decorElements:['装饰','Ornament']
};
const field=d=>t(...fields[d]);
export const confirmedRules=room=>room.memories.filter(m=>m.type==='explicit'&&m.status==='active'&&!m.id.startsWith('once_')&&validChoice(m.dimension,m.preference));

function evidence(m){
  const d=m.dimension,e=m.evidence;
  const option=e?.method==='scene-check'?e.options:e?.variants?.map?.(v=>v?.[d]);
  if(!Array.isArray(option)||option.length!==2||!option.every(v=>validChoice(d,v))||!option.includes(m.preference)||option[0]===option[1])return t('直接授权','Explicit rule');
  const scenes=e.method==='scene-check'&&Array.isArray(e.scenes)?e.scenes.filter(s=>['personal','work','event'].includes(s)).map(sceneName).join(' + '):'';
  return (scenes||t('两张对照','Comparison'))+' · '+option.map(v=>label(d,v)).join(' / ');
}

// Public proof cards draw only allowlisted labels. No prompts, artwork, uploaded
// images, filenames, free text, IDs or timestamps are serialized into the PNG.
export function proofCard(rules){
  const canvas=document.createElement('canvas');
  canvas.width=1080;canvas.height=Math.max(1100,460+rules.length*150);
  const c=canvas.getContext('2d'),ink='#173e32',accent='#b14224';
  function text(value,x,y,size,face='system-ui',colour=ink,max=900){
    c.fillStyle=colour;c.font='500 '+size+'px '+face;c.fillText(value,x,y,max);
  }
  function line(y){c.fillStyle='#a7b3a8';c.fillRect(72,y,936,2);}
  c.fillStyle='#f5f2e8';c.fillRect(0,0,1080,canvas.height);
  c.fillStyle=ink;c.fillRect(72,72,46,46);
  c.fillStyle=accent;c.beginPath();c.arc(147,95,23,0,Math.PI*2);c.fill();
  text('TasteRoom    /    EDITIONS',192,106,28,'monospace');
  text(String(rules.length).padStart(2,'0'),909,116,60,'Georgia',accent);
  text(t('我的审美档案','My taste notes'),72,245,86,'Georgia,"Songti SC",serif');
  text(t('只记录我亲自确认的选择','Only choices I confirmed'),76,305,30);
  // A specimen for each confirmed value, drawn from fixed glyphs and swatches.
  function specimen(r,y){
    const v=r.preference,d=r.dimension;
    c.save();c.translate(75,y+94);c.fillStyle=ink;
    if(d==='typography'){
      const face={editorial_serif:'Georgia,"Songti SC",serif',mono_tech:'monospace',rational_sans:'Arial,sans-serif'}[v];
      text('Aa 12',0,27,41,face,ink,230);
    }else if(d==='artDirection'||d==='colorMood'){
      const dir=DIRECTIONS[v];
      const colours=dir?[dir.paper,dir.ink,dir.accent]:v==='monochrome'?['#d5d4cc','#797874','#21221e']:v==='muted_warm'?['#ebd9c0','#966740','#5e3722']:['#fff',ink,accent];
      colours.forEach((colour,i)=>{c.fillStyle=colour;c.fillRect(i*58,0,54,26);});
    }else if(d==='decorElements'){
      if(v==='none')text('—',0,25,30);
      else{c.fillRect(0,0,56,v==='bold_shapes'?24:2);c.fillStyle=accent;c.fillRect(65,0,80,v==='bold_shapes'?24:2);}
    }else{
      const gap={compact:5,balanced:10,airy:16}[v]||10;
      [150,90,120].forEach((w,i)=>c.fillRect(v==='centered'?(150-w)/2:v==='asymmetric'?18*i:0,i*gap,w,3));
    }
    c.restore();
  }
  rules.forEach((r,i)=>{
    const y=360+150*i;
    line(y);
    text(sceneName(r.context),74,y+54,28,'system-ui',accent,240);
    text(field(r.dimension),344,y+54,29,'system-ui',ink,210);
    text(label(r.dimension,r.preference),590,y+58,38,'Georgia,"Songti SC",serif',ink,415);
    specimen(r,y);
    text(evidence(r),344,y+111,24,'system-ui',ink,665);
  });
  if(rules.length<4){
    const y=canvas.height-135;
    c.fillStyle=ink;c.fillRect(72,y-92,93,92);
    c.fillStyle=accent;c.beginPath();c.moveTo(181,y);c.arc(181,y,92,-Math.PI/2,0);c.fill();
    c.fillStyle=ink;c.fillRect(290,y-92,4,92);
  }
  line(canvas.height-92);
  text('T / R     ·     PERSONAL SELECTION',72,canvas.height-38,22,'monospace');
  return canvas;
}

export function openArchive(room,revoke,undo,canUndo){
  const $=sheet('archive',t('审美档案','Taste notes'),`
    <div class="archive-body"><div id="cardSheet"></div>
      <div class="archive-info">
        <p>${t('只列出你确认过的选择。撤回规则会保留当前海报。','Only confirmed choices appear here. Removing a rule keeps the poster intact.')}</p>
        <div id="records"></div>
        <div class="proof-actions"><button id="undoArchive">${t('撤回上次更改','Undo last change')}</button><button class="ink-button" id="archivePNG">${t('下载档案 PNG','Save PNG')}</button></div>
        <small id="archiveState" role="status"></small>
      </div>
    </div>`);
  function refresh(){
    const rules=confirmedRules(room);
    const sheet=$('#cardSheet');
    sheet.replaceChildren();
    $('#records').replaceChildren();
    $('#archivePNG').hidden=!rules.length;
    $('#undoArchive').hidden=!canUndo();
    if(!rules.length){
      sheet.textContent=t('还没有保存的规则。对比两张海报后，选一个愿意沿用的场合。','No saved rules. Compare two posters and choose a scene to remember.');
    }else{
      const card=proofCard(rules);
      card.setAttribute('aria-hidden','true');sheet.append(card);
      $('#archivePNG').onclick=()=>{
        const link=document.createElement('a');
        link.download='TasteRoom-choices.png';link.href=card.toDataURL('image/png');link.click();
        $('#archiveState').textContent=t('已生成档案，不含海报、私人反馈或原文。','Image ready. No poster, feedback or private copy included.');
      };
    }
    for(const r of rules){
      const row=document.createElement('div');
      const title=sceneName(r.context)+' · '+field(r.dimension)+' / '+label(r.dimension,r.preference);
      const description=document.createElement('div');description.textContent=title;
      const detail=document.createElement('small');detail.textContent=evidence(r);description.append(detail);
      const b=document.createElement('button');
      b.textContent=t('撤回','Remove');b.setAttribute('aria-label',b.textContent+' '+title);
      b.onclick=()=>{
        revoke(r.id);refresh();$('#undoArchive').focus();
        $('#archiveState').textContent=t('已撤回 ','Removed ')+title;
      };
      row.append(description,b);$('#records').append(row);
    }
  }
  $('#undoArchive').onclick=()=>{
    undo();refresh();$('#archiveState').textContent=t('已还原上一步规则变动。','Last rule change undone.');
    ($('#records button')||$('#archive [data-dismiss]')||$('[data-dismiss]')).focus();
  };
  refresh();
}
