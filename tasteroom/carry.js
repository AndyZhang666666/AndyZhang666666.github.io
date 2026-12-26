import {BASE,OPTIONS} from './engine.js?v=6.1';
import {withBrief} from './studio-state.js?v=5';
import {t,valueName} from './studies.js?v=6.1';

export const fields={
 artDirection:['构图','Layout'], typography:['字体','Type'], layoutDensity:['留白','Spacing'],
 colorMood:['颜色','Colour'], alignment:['对齐','Alignment'], decorElements:['装饰','Shapes']
};
export const axes=Object.keys(fields);
export const scopeName=scope=>t(...({work:['工作','Work'],personal:['个人','Personal'],global:['全局','All scenes']})[scope]);
export const caption=(key,v)=>valueName(v,OPTIONS[key][v]);

// A new composition is an editorial starting point. Never apply inferred taste,
// local-only rules from a different scene, or update the user's saved rules here.
export function carryProof(room,starter,scope,mode,kept){
 const neutral=scope==='work'
  ? {...BASE,artDirection:'swiss',layoutDensity:'balanced',decorElements:'minimal_lines',colorMood:'monochrome'}
  : {...BASE,artDirection:'editorial',typography:'editorial_serif',layoutDensity:'airy',alignment:'asymmetric'};
 const canvas={...room.canvas},sources={},exceptions=[],outside=[];
 const signed=room.memories.filter(m=>m.type==='explicit'&&m.status==='active'&&!m.id.startsWith('once_'));
 for(const key of axes){
  const rules=signed.filter(m=>m.dimension===key);
  const rule=rules.find(m=>m.context===scope)||rules.find(m=>m.context==='global');
  const other=rules.find(m=>m.context!==scope&&m.context!=='global');
  const inherit=mode==='all'||(mode==='some'&&kept.has(key));
  if(other)outside.push({key,scope:other.context});
  const origin=inherit?'original':mode==='some'&&rule?rule.context:'baseline';
  canvas[key]=inherit?room.canvas[key]:origin==='baseline'?neutral[key]:rule.preference;
  sources[key]=origin;
  if(rule&&rule.preference!==canvas[key])exceptions.push({key,scope:rule.context,value:rule.preference});
 }
 const view=withBrief(room,starter);
 // Preserve the photo, crop, output format and choice of clean print across trials.
 const posterSettings=mode==='all'?{...room.posterSettings}:{titleScale:1,lineBreaks:'auto'};
 return {view:{...view,context:scope,canvas,posterSettings},sources,exceptions,outside,mode};
}
export function describeProof(result){
 const field=k=>t(...fields[k]);
 const sources=result.sources;
 const groups=['original','work','personal','global','baseline'].map(key=>{
  const keys=axes.filter(k=>sources[k]===key);
  if(!keys.length)return '';
  const name=key==='original'?t('沿用原稿','From original'):key==='baseline'?t('新稿默认','New layout'):scopeName(key)+t('规则',' rules');
  return name+' · '+keys.map(field).join(t('、',', '));
 }).filter(Boolean);
 if(result.outside.length)groups.push(scopeName(result.outside[0].scope)+t('规则不跨场景生效',' rules stay in their own scene'));
 if(result.exceptions.length)groups.unshift(t('仅此稿例外','Only on this version')+' · '+result.exceptions.map(({key,scope,value})=>scopeName(scope)+' '+field(key)+' '+caption(key,value)+' → '+caption(key,result.view.canvas[key])).join(' / '));
 return groups;
}
