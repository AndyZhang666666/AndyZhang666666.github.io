import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {test} from 'node:test';
import {rasterSize} from '../content/raster-size.mjs';
import {presentationCases} from '../content/presentation-mode.mjs';

test('the four presentation targets reserve the published images at their true dimensions',()=>{
 const expected={trust:2,taste:2,bundles:2,rag:2};
 const covers=JSON.parse(fs.readFileSync('docs/verification/public-covers-20261113.json','utf8'));
 assert.equal(covers.passed,true);
 assert.deepEqual(Object.keys(presentationCases).sort(),Object.keys(expected).sort());
 for(const [id,href] of Object.entries(presentationCases)){
  const url=new URL(href,'https://example.test');
  assert.equal(url.hash,'#mechanism');
  const html=fs.readFileSync('.'+url.pathname+'index.html','utf8');
  assert.equal(html.split('id="mechanism" class="section case-highlight-target"').length,2,href);
  const images=[...html.matchAll(/<img src="([^"]+)" width="(\d+)" height="(\d+)"/g)];
  assert.equal(images.length,expected[id],href);
  assert.equal((html.match(/<img\b/g)||[]).length,images.length,href);
  for(const [,src,w,h] of images){
   const size={width:Number(w),height:Number(h)};
   if(src.startsWith('/')){
    assert.deepEqual(size,rasterSize(fs.readFileSync('.'+src)),src);
    continue;
   }
   // The Eval screenshot is pinned to a commit in the standalone repo.
   // Its recorded intrinsic size remains verifiable during an offline run.
   assert.equal(id,'trust');
   const capture=covers.checks.find(row=>row.route===url.pathname && row.selector==='.case-figure img');
   assert.match(src,/^https:\/\/raw\.githubusercontent\.com\/AndyZhang666666\/llm-output-eval\/[0-9a-f]{40}\//);
   assert.equal(src,capture.src);
   assert.deepEqual(size,{width:capture.width,height:capture.height});
   if(process.env.EVAL_COVER)assert.deepEqual(size,rasterSize(fs.readFileSync(process.env.EVAL_COVER)),src);
  }
 }
});
test('all published case pages keep their reviewed content and navigation',()=>{
 const before='ca02397ccadc57a307f25fdcd93567e537a142d2';
 const files=execFileSync('git',['ls-tree','-r','--name-only',before,'--','cases'],{encoding:'utf8'}).trim().split('\n').filter(file=>file.endsWith('/index.html'));
 assert.equal(files.length,12);
 for(const file of files){
  const old=execFileSync('git',['show',`${before}:${file}`],{encoding:'utf8'});
  assert.equal(fs.readFileSync(file,'utf8'),old,file);
 }
});
test('invalid images fail rather than reintroducing a made-up aspect ratio',()=>{
 for(const invalid of [Buffer.alloc(0),Buffer.from([0xff,0xd8,0xff,0xc0,0,12]),Buffer.from('not an image')])assert.throws(()=>rasterSize(invalid),/valid PNG\/JPEG/);
});
