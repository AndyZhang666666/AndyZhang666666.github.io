import assert from 'node:assert/strict';
import {once} from 'node:events';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createServer} from 'node:net';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';
import {directoryHome} from '../content/directory-home.mjs';

const file = path => readFileSync(new URL('../' + path, import.meta.url));
const read = path => file(path).toString();
const base = 'assets/poker-film/';
const film = base + 'hold-the-cards.mp4';
const poster = base + 'poster.webp';
const sha256 = data => createHash('sha256').update(data).digest('hex');
const versioned = path => '/' + path + '?v=' + sha256(file(path)).slice(0,12);

test('the poker hand, four real tools and one on-demand film survive regeneration', () => {
  const html = read('index.html');
  const {projects} = JSON.parse(read('data.json'));
  assert.equal(directoryHome(html, projects), html);
  assert.equal(projects.filter(p => p.group === 'poker').length, 4);
  assert.equal(html.split('id="poker-film"').length - 1, 1);
  assert.equal(html.split('id="poker-screen"').length - 1, 1);
  assert.match(html, /id="poker-table"[^]*?class="pgroup-head"[^]*?class="table-archive" href="\/works\/\?topic=poker"[^]*?class="pgroup-grid"[^]*?id="poker-film"/);
  const mediaLink = 'href="' + versioned(film) + '"';
  assert.ok(html.includes('id="poker-film" class="poker-film" ' + mediaLink), 'direct link fallback');
  assert.ok(html.includes(mediaLink + ' class="poker-screen-direct"'));
  assert.equal(html.split(mediaLink).length - 1, 2);
  assert.ok(html.includes('src="' + versioned(poster) + '" loading="lazy"'));
  assert.equal(sha256(file(poster)), 'b1ef4cb44063e84419b398ed67d18db9ea980404af584d0d23a998cca21a5bed');
  const video = html.match(/<dialog id="poker-screen"[^]*?(<video\b[^>]*>[^]*?<\/video>)/)?.[1];
  assert.ok(video);
  assert.match(video, /controls playsinline preload="none"/);
  assert.doesNotMatch(video, /autoplay|src=|<source|<track/);
  assert.doesNotMatch(html, /<link [^>]*href="[^"]+\.mp4"/);
  assert.ok(html.includes('assets/poker-lab-preview.mjs'));
  assert.ok(!html.includes('drive.google.com/drive/folders/'));
});

test('paired subtitles use the same nonoverlapping 29 cues through the closing conversation', () => {
  function cues(lang) {
    const [head, ...items] = read(base + lang + '.vtt').trim().split(/\r?\n\r?\n/);
    assert.equal(head, 'WEBVTT');
    assert.equal(items.length, 29);
    let end = '00:00:00.000';
    return items.map(item => {
      const [range, ...copy] = item.split(/\r?\n/);
      const [from, to] = range.split(' --> ');
      assert.match(range, /^00:\d\d:\d\d\.\d{3} --> 00:\d\d:\d\d\.\d{3}$/);
      assert.ok(from >= end && from < to && to <= '00:01:24.000');
      assert.ok(copy.join('').trim());
      end = to;
      return range;
    });
  }
  assert.deepEqual(cues('zh-CN'), cues('en'));
  assert.ok(read(base + 'zh-CN.vtt').trim().endsWith('你猜。'));
  const bytes = file(film);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),
    'ebcc07336793ffad31c3dc74d668349ca99b3000addd42210093c8cbaa7df5c1');
  const moov = bytes.indexOf('moov');
  assert.ok(moov > 0 && moov < bytes.indexOf('mdat'), 'fast start');
});

test('real preview serves MIME, mobile probes, seeks, suffixes and rejected ranges', {timeout: 12000}, async t => {
  const socket = createServer();
  socket.listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const {port} = socket.address();
  await new Promise(resolve => socket.close(resolve));
  const server = spawn(process.execPath, [fileURLToPath(new URL('./preview.mjs', import.meta.url))], {
    env: {...process.env, PREVIEW_ROOT:'', PREVIEW_PORT:String(port), WITH_ORIGINAL:''},
    cwd: new URL('../', import.meta.url),
    stdio:['ignore','pipe','inherit']
  });
  t.after(() => server.kill());
  await once(server.stdout, 'data');
  const get = (path, opts) => fetch('http://127.0.0.1:' + port + '/' + path, opts);
  const original = file(film);
  // Keep old bookmarks valid and prove the versioned player can also seek.
  const versionedRange = await get(versioned(film).slice(1), {headers:{Range:'bytes=0-63'}});
  assert.equal(versionedRange.status, 206);
  assert.deepEqual(Buffer.from(await versionedRange.arrayBuffer()), original.subarray(0,64));
  const head = await get(film, {method:'HEAD'});
  assert.equal(head.status, 200);
  assert.equal(head.headers.get('accept-ranges'), 'bytes');
  assert.equal(head.headers.get('content-type'), 'video/mp4');
  assert.equal(Number(head.headers.get('content-length')), original.length);
  for (const [range, first, last] of [
    ['0-1',0,1], ['14891-15000',14891,15000],
    ['-80',original.length-80,original.length-1],
    [String(original.length-8)+'-',original.length-8,original.length-1]
  ]) {
    const res = await get(film, {headers:{range:'bytes='+range}});
    assert.equal(res.status, 206);
    assert.equal(res.headers.get('content-range'), 'bytes '+first+'-'+last+'/'+original.length);
    assert.deepEqual(Buffer.from(await res.arrayBuffer()), original.subarray(first,last+1));
  }
  for (const range of ['-0', original.length+'-', '32-5', '-', '0-3,7-9']) {
    const res = await get(film,{headers:{range:'bytes='+range}});
    assert.equal(res.status,416);
    assert.equal(res.headers.get('content-range'),'bytes */'+original.length);
  }
  for(const code of ['zh-CN','en']){
    const res=await get(base+code+'.vtt');
    assert.match(res.headers.get('content-type'),/^text\/vtt/);
    assert.equal(await res.text(),read(base+code+'.vtt'));
  }
  assert.equal((await get('scripts/preview.mjs')).status,404);
});
