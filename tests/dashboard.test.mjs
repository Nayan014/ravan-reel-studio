import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync, utimesSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { request } from 'node:http';
import { listProjects, mediaPath } from '../scripts/dashboard-library.mjs';
import { createDashboard, fileLocationCommand, getEffectsCatalogue } from '../scripts/dashboard.mjs';
import { captionSections, captionRows, formatCaption, writeCaptionClipboard } from '../dashboard/captions.mjs';

function fixture(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'studio-dashboard-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const put = (name, value = '') => {
    const path = join(root, name); mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, typeof value === 'object' ? JSON.stringify(value) : value);
    return path;
  };
  return { root, put };
}

async function serverFixture(t, root, options = {}) {
  const server = createDashboard({ root, ...options });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  t.after(() => new Promise(r => { server.closeAllConnections(); server.close(r); }));
  return `http://127.0.0.1:${server.address().port}`;
}

test('audio settings stream the listed recordings and persist only valid selections', async t => {
  const {root, put} = fixture(t);
  put('settings.json', {channelName: 'My channel', defaultMusicMood: 'Quiet'});
  const base = await serverFixture(t, root);
  const settings = () => fetch(base + '/api/settings').then(r => r.json());
  const save = data => fetch(base + '/api/settings', {method: 'POST', body: JSON.stringify(data),
    headers: {origin: base, 'content-type': 'application/json', 'x-dashboard-action': 'settings'}});
  assert.equal((await settings()).defaultNarrationVoice, 'af_heart');
  const {music, voices} = await fetch(base + '/api/settings/audio-options').then(r => r.json());
  assert.ok(music.some(row => row.id === 'none' && row.preview === null));
  assert.ok(voices.some(row => row.id === 'am_michael'));
  for (const choice of [...music, ...voices].filter(row => row.preview)) {
    const response = await fetch(base + choice.preview, {headers: {range: 'bytes=0-255'}});
    assert.equal(response.status, 206, choice.name);
    assert.equal(response.headers.get('content-type'), 'audio/mpeg');
    assert.equal((await response.arrayBuffer()).byteLength, 256);
  }
  assert.equal((await fetch(base + '/voice-preview/unknown')).status, 404);
  assert.equal((await save({defaultMusicTrack: 'music-bubbles', defaultNarrationVoice: 'am_michael'})).status, 200);
  for (const data of [{defaultMusicTrack: 'sfx-pop-1'}, {defaultMusicTrack: 'none', defaultNarrationVoice: 'system'}]) {
    assert.equal((await save(data)).status, 400);
  }
  const saved = await settings();
  assert.deepEqual([saved.defaultMusicTrack, saved.defaultNarrationVoice, saved.defaultMusicMood, saved.channelName],
    ['music-bubbles', 'am_michael', 'Quiet', 'My channel']);
  assert.equal((await save({defaultMusicTrack: 'none'})).status, 200);
  assert.equal((await settings()).defaultMusicTrack, 'none');
});

test('discovers reels, Hyperframes, export packages and edits without changing working directory', t => {
  const { root, put } = fixture(t);
  put('outputs/reels/first/plan.json', { title: 'First reel', renderer: 'hyperframes' });
  put('outputs/reels/first/export/old.mp4', 'old');
  put('outputs/reels/first/export/new.mp4', 'new');
  put('outputs/reels/first/export.json', { file: 'export/old.mp4', cover: { png: 'publishing/cover.png' } });
  put('outputs/reels/first/publishing/cover.png', 'cover');
  put('outputs/reels/first/publishing/captions.md', '## Instagram\nMy caption');
  put('outputs/reels/package/Creative_Final.mp4', 'package');
  put('outputs/reels/package/Creative_Cover.jpg', 'cover');
  put('outputs/reels/package/Social_Copy.md', '## Reel caption\nHello');
  put('inputs/take with spaces.MOV', 'original');
  put('outputs/edits/20261113T123000Z_test/session.json', {
    source: 'inputs/take with spaces.MOV', stage: 'rendered',
    render: 'outputs/edits/20261113T123000Z_test/renders/effect.mp4',
    preview: { frames: ['outputs/edits/20261113T123000Z_test/preview-abc/frame.png'] },
    approval: { preview_id: 'old', user_message: 'approved' },
  });
  put('outputs/edits/20261113T123000Z_test/renders/effect.mp4', 'edit');
  put('outputs/edits/20261113T123000Z_test/preview-abc/frame.png', 'frame');
  const all = listProjects(root);
  assert.equal(all.length, 3);
  const first = all.find(p => p.id === 'first');
  assert.equal(first.renderer, 'hyperframes');
  assert.equal(first.primary.name, 'export/old.mp4', 'explicit export wins over newer alternatives');
  assert.equal(first.exports.length, 2);
  assert.equal(first.cover.name, 'publishing/cover.png');
  assert.equal(first.captions[0].text, '## Instagram\nMy caption');
  assert.equal(first.status, 'export available');
  assert.deepEqual(first.warnings, []);
  const edit = all.find(p => p.kind === 'edits');
  assert.equal(edit.title, 'take with spaces');
  assert.equal(edit.primary.name, 'renders/effect.mp4');
  assert.equal(edit.source.path, 'inputs/take with spaces.MOV');
  assert.equal(edit.previews.length, 1);
  assert.equal(edit.records.find(r => r.label === 'Saved approval').data.preview_id, 'old');
  assert.equal(edit.records.some(r => 'current' in r), false);
  assert.equal(all.find(p => p.id === 'package').primary.name, 'Creative_Final.mp4');
});

test('upload checks persist independently by platform and project, and can be cleared', async t => {
  const { root, put } = fixture(t);
  for (const kind of ['reels', 'ai-reels', 'videos', 'edits']) put(`outputs/${kind}/same/export/video.mp4`, 'video');
  const base = await serverFixture(t, root);
  const headers = {origin: base, 'x-dashboard-action': 'track-upload'};
  const set = (path, method = 'PUT', h = headers) => fetch(base + '/api/projects/' + path, {method, headers: h});
  const endpoint = 'ai-reels/same/uploads/';
  const initial = listProjects(root);
  assert.ok(initial.every(p => !Object.values(p.uploads).some(Boolean)));
  const platforms = ['tiktok', 'instagram', 'youtube'];
  const responses = await Promise.all(platforms.map(platform => set(endpoint + platform)));
  assert.ok(responses.every(response => response.status === 204));
  assert.equal((await set(endpoint + 'youtube')).status, 204);
  const projects = await fetch(base + '/api/projects').then(r => r.json());
  assert.deepEqual(projects.find(p => p.kind === 'ai-reels').uploads, {tiktok: true, instagram: true, youtube: true});
  assert.ok(projects.filter(p => p.kind !== 'ai-reels').every(p => !Object.values(p.uploads).some(Boolean)));
  assert.equal((await set(endpoint + 'youtube', 'DELETE', {})).status, 403);
  assert.equal((await set(endpoint + 'youtube', 'DELETE', {...headers, origin: 'https://example.com'})).status, 403);
  assert.equal((await set(endpoint + 'linkedin')).status, 404);
  assert.equal((await set('reels/missing/uploads/tiktok')).status, 404);
  assert.equal((await set(endpoint + 'youtube', 'DELETE')).status, 204);
  assert.equal((await set(endpoint + 'youtube', 'DELETE')).status, 204);
  assert.deepEqual(listProjects(root).find(p => p.kind === 'ai-reels').uploads, {tiktok: true, instagram: true, youtube: false});
});

test('AI labels use whole-video provenance and legacy AI reels have playable media', async t => {
  const { root, put } = fixture(t);
  put('outputs/ai-reels/legacy/export/final.mp4', 'video');
  put('outputs/ai-reels/mixed/export.json', {fully_ai_generated: false});
  put('outputs/videos/generated/Provenance.json', {fully_ai_generated: true});
  put('outputs/edits/generated/export.json', {fully_ai_generated: true});
  put('outputs/reels/planned/plan.json', {fully_ai_generated: true});
  put('outputs/reels/changed/plan.json', {fully_ai_generated: true});
  put('outputs/reels/changed/export.json', {fully_ai_generated: false});
  put('outputs/reels/recording/plan.json', {title: 'AI news', creation_mode: 'faceless_ai_narration'});
  put('outputs/reels/unknown/export.json', {fully_ai_generated: 'true'});
  const base = await serverFixture(t, root);
  const projects = await fetch(base + '/api/projects').then(r => r.json());
  assert.equal(projects.length, 8);
  assert.deepEqual(projects.filter(p => p.fullyAiGenerated).map(p => p.path).sort(), [
    'outputs/ai-reels/legacy', 'outputs/edits/generated', 'outputs/reels/planned', 'outputs/videos/generated',
  ]);
  const legacy = projects.find(p => p.id === 'legacy');
  assert.equal(legacy.projectType, 'reel');
  assert.equal(await fetch(base + legacy.primary.url).then(r => r.text()), 'video');
});

test('uses newest fallback and isolates malformed metadata, missing files and duplicate filenames', t => {
  const { root, put } = fixture(t);
  const old = put('outputs/reels/a/export/final.mp4', 'first');
  utimesSync(old, new Date(1000), new Date(1000));
  put('outputs/reels/a/export/later.mp4', 'later');
  put('outputs/reels/a/plan.json', '{broken');
  put('outputs/reels/a/export.json', { file: 'export/missing.mp4' });
  put('outputs/reels/b/export/final.mp4', 'second');
  const all = listProjects(root);
  assert.equal(all.length, 2);
  const a = all.find(p => p.id === 'a'), b = all.find(p => p.id === 'b');
  assert.equal(a.primary.name, 'export/later.mp4');
  assert.notEqual(a.exports.find(f => f.name === 'export/final.mp4').url, b.primary.url);
  assert.equal(a.cover, null);
  assert.deepEqual(a.captions, []);
  assert.equal(a.warnings.length, 2);
  assert.deepEqual(b.warnings, []);
  put('outputs/reels/a/export.json', { file: '../b/export/final.mp4' });
  assert.equal(listProjects(root).find(p => p.id === 'a').primary.name, 'export/later.mp4');
  rmSync(join(root, 'outputs'), { recursive: true });
  assert.deepEqual(listProjects(root), []);
});

test('rejects traversal, private paths, and symlink files, directories and library roots', t => {
  const { root, put } = fixture(t);
  const secret = put('private/secret.txt', 'secret');
  put('outputs/reels/a/export/final.mp4', 'video');
  put('outputs/reels/a/node_modules/leak.txt', 'private dependency');
  symlinkSync(secret, join(root, 'outputs/reels/a/export/leak.txt'));
  symlinkSync(join(root, 'private'), join(root, 'outputs/reels/a/assets'));
  symlinkSync(join(root, 'outputs/reels/a'), join(root, 'outputs/reels/linked'));
  for (const path of ['../private/secret.txt', '/private/secret.txt', 'outputs/reels/a/../../../private/secret.txt', 'outputs/reels/a/.env', 'outputs/reels/a/export/leak.txt', 'outputs/reels/a/assets/secret.txt', 'outputs/reels/a/node_modules/leak.txt', 'outputs/reels/linked/export/final.mp4', 'private/secret.txt']) {
    assert.throws(() => mediaPath(root, path), path);
  }
  assert.equal(listProjects(root).length, 1);
  assert.equal(listProjects(root)[0].files.length, 1);
  rmSync(join(root, 'outputs'), { recursive: true });
  symlinkSync(join(root, 'private'), join(root, 'outputs'));
  assert.deepEqual(listProjects(root), []);
});

test('effects catalogue and previews come from the effects package mounted from the AI Brain', async t => {
  const { root } = fixture(t);
  assert.deepEqual(getEffectsCatalogue(root), []);
  assert.throws(() => mediaPath(root, 'effects/assets/reference-previews/punch-in.jpg'));
  const brain = realpathSync(mkdtempSync(join(tmpdir(), 'studio-brain-')));
  t.after(() => rmSync(brain, { recursive: true, force: true }));
  const effects = join(brain, 'skills/global/effects');
  const put = (name, value) => { const path = join(effects, name); mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, value); return path; };
  put('SKILL.md', 'effects');
  put('references/catalogue.json', JSON.stringify([
    { id: 'punch-in', name: 'punch-in', group: 'camera', category: 'Camera moves', use: 'Zoom on a word.', preview: 'assets/reference-previews/punch-in.jpg', hidden: false },
    { id: 'map-route', name: 'map-route', group: 'map', category: 'Maps', use: 'A route draws itself.', inputs: [], preview: 'assets/reference-previews/map-route.jpg', hidden: false },
    { id: 'studio-light', name: 'studio-light', group: 'lighting', category: 'Lighting', use: 'Workflow only.', preview: 'assets/reference-previews/studio-light.jpg', hidden: true }]));
  put('assets/reference-previews/punch-in.jpg', 'punch preview');
  put('assets/reference-previews/map-route.jpg', 'map preview');
  const secret = put('secret.jpg', 'outside previews');
  symlinkSync(secret, join(effects, 'assets/reference-previews/leak.jpg'));
  mkdirSync(join(root, '.agents/skills'), { recursive: true });
  symlinkSync(effects, join(root, '.agents/skills/effects'));

  const catalogue = getEffectsCatalogue(root);
  assert.deepEqual(catalogue.map(e => [e.id, e.category]), [['punch-in', 'Camera moves'], ['map-route', 'Maps']]);   // hidden ones are not offered
  assert.equal(catalogue[1].previewUrl, '/media/effects/assets/reference-previews/map-route.jpg');
  assert.equal(mediaPath(root, 'effects/assets/reference-previews/map-route.jpg'), join(effects, 'assets/reference-previews/map-route.jpg'));
  for (const path of ['effects/assets/reference-previews/leak.jpg', 'effects/assets/reference-previews/../../secret.jpg', 'effects/secret.jpg', 'effects/assets/reference-previews/missing.jpg']) {
    assert.throws(() => mediaPath(root, path), path);
  }
  const base = await serverFixture(t, root);
  const response = await fetch(base + catalogue[1].previewUrl);
  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'map preview');
});

test('serves API, byte ranges, Unicode downloads, HEAD, and sandboxed plans with relative assets', async t => {
  const { root, put } = fixture(t);
  put('outputs/reels/test/export/final ü.mp4', '0123456789');
  put('outputs/reels/test/review.html', '<script>parent.alert(1)</script><img src="previews/frame.png">');
  put('outputs/reels/test/previews/frame.png', 'frame');
  const base = await serverFixture(t, root);
  const projects = await (await fetch(`${base}/api/projects`)).json();
  assert.equal(projects[0].id, 'test');
  const video = base + projects[0].primary.url;
  const range = await fetch(video, { headers: { range: 'bytes=2-5' } });
  assert.equal(range.status, 206);
  assert.equal(range.headers.get('content-range'), 'bytes 2-5/10');
  assert.equal(await range.text(), '2345');
  const suffix = await fetch(video, { headers: { range: 'bytes=-3' } });
  assert.equal(await suffix.text(), '789');
  for (const value of ['bytes=11-', 'bytes=5-2', 'bytes=-0', 'bytes=0-1,3-4', 'bytes=9007199254740993-']) {
    assert.equal((await fetch(video, { headers: { range: value } })).status, 416);
  }
  const head = await fetch(video, { method: 'HEAD' });
  assert.equal(head.headers.get('content-length'), '10');
  assert.equal(await head.text(), '');
  const attachment = await fetch(video + '?download=1');
  assert.match(attachment.headers.get('content-disposition'), /filename\*=UTF-8''final%20%C3%BC.mp4/);
  const plan = await fetch(base + '/media/outputs/reels/test/review.html');
  const policy = plan.headers.get('content-security-policy');
  assert.match(policy, /sandbox;/);
  assert.doesNotMatch(policy, /script-src|allow-scripts|allow-same-origin/);
  assert.equal((await fetch(new URL('previews/frame.png', plan.url))).status, 200);
  for (const path of ['/media/private/secret.txt', '/media/outputs/reels/test/%2e%2e/%2e%2e/%2e%2e/private/secret.txt', '/media/outputs/reels/test/%5c..%5csecret.txt', '/media/%E0%A4%A', '/app/unknown.js']) {
    assert.equal((await fetch(base + path)).status, 404);
  }
  assert.equal((await fetch(base + '/')).status, 200);
  assert.equal((await fetch(base + '/app.js')).headers.get('content-type'), 'text/javascript');
});

test('folder opening requires same origin, a custom header and an existing project', async t => {
  const { root, put } = fixture(t);
  put('outputs/reels/a/export/final.mp4', 'video');
  let opened = [];
  const base = await serverFixture(t, root, { revealFolder: (path, done) => { opened.push(path); done(null); } });
  const endpoint = base + '/api/projects/reels/a/open';
  assert.equal((await fetch(endpoint, { method: 'POST' })).status, 403);
  assert.equal((await fetch(endpoint, { method: 'POST', headers: { origin: 'https://evil.example', 'x-dashboard-action': 'open-folder' } })).status, 403);
  assert.equal((await fetch(endpoint, { method: 'POST', headers: { origin: base } })).status, 403);
  const action = { method: 'POST', headers: { origin: base, 'x-dashboard-action': 'open-folder' } };
  assert.equal((await fetch(base + '/api/projects/reels/missing/open', action)).status, 404);
  assert.equal((await fetch(endpoint, action)).status, 204);
  assert.deepEqual(opened, [join(root, 'outputs/reels/a')]);
  assert.equal((await fetch(base + '/api/settings', action)).status, 405);
  assert.equal((await fetch(base + '/api/projects', { headers: { origin: 'null' } })).status, 403);
  const status = await new Promise((resolve, reject) => {
    const req = request(base + '/api/projects', { headers: { host: 'evil.example' } }, res => { res.resume(); resolve(res.statusCode); });
    req.on('error', reject); req.end();
  });
  assert.equal(status, 403);
});

test('file location commands select the file on macOS and open the containing folder elsewhere', () => {
  assert.deepEqual(fileLocationCommand('/work/export/My ü video.mp4', 'darwin'), ['open', ['-R', '/work/export/My ü video.mp4']]);
  assert.deepEqual(fileLocationCommand('C:\\work\\export\\My ü video.mp4', 'win32'), ['explorer.exe', ['C:\\work\\export']]);
  assert.deepEqual(fileLocationCommand('/work/export/My ü video.mp4', 'linux'), ['xdg-open', ['/work/export']]);
});

test('reveals the requested export or cover, including alternate exports and Unicode filenames', async t => {
  const { root, put } = fixture(t);
  const video = 'outputs/edits/example/export/Final ü video.mp4';
  const alternate = 'outputs/edits/example/export/Alternate.mp4';
  const cover = 'outputs/edits/example/publishing/cover ü.png';
  for (const file of [video, alternate, cover]) put(file, 'media');
  put('outputs/edits/example/export.json', { file: 'export/Final ü video.mp4', cover: 'publishing/cover ü.png' });
  const opened = [];
  const base = await serverFixture(t, root, { revealFile: (path, done) => { opened.push(path); done(null); } });
  const endpoint = base + '/api/projects/edits/example/reveal';
  const headers = { origin: base, 'x-dashboard-action': 'reveal-file', 'content-type': 'application/json' };
  for (const path of [video, alternate, cover]) {
    assert.equal((await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify({ path }) })).status, 204);
  }
  assert.deepEqual(opened, [video, alternate, cover].map(path => join(root, path)));
});

test('file reveal rejects cross-origin, invalid bodies and paths outside the project media', async t => {
  const { root, put } = fixture(t);
  const video = 'outputs/reels/a/export/final.mp4';
  put(video, 'video');
  put('outputs/reels/a/assets/notes.txt', 'not an export');
  put('outputs/reels/b/export/other.mp4', 'other project');
  const secret = put('private/secret.mp4', 'private');
  symlinkSync(secret, join(root, 'outputs/reels/a/export/linked.mp4'));
  const opened = [];
  const base = await serverFixture(t, root, { revealFile: (path, done) => { opened.push(path); done(null); } });
  const endpoint = base + '/api/projects/reels/a/reveal';
  const headers = { origin: base, 'x-dashboard-action': 'reveal-file', 'content-type': 'application/json' };
  const send = (body, overrides = {}) => fetch(endpoint, { method: 'POST', headers: { ...headers, ...overrides }, body });
  const body = JSON.stringify({ path: video });
  assert.equal((await fetch(endpoint, { method: 'POST', body })).status, 403);
  assert.equal((await send(body, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await send(body, { 'x-dashboard-action': 'open-folder' })).status, 403);
  assert.equal((await send(body, { 'content-type': 'text/plain' })).status, 403);
  for (const value of ['{broken', 'null', '{}', '{"path":42}']) assert.equal((await send(value)).status, 400);
  assert.equal((await send(' '.repeat(32769))).status, 413);
  for (const path of ['/private/secret.mp4', '../private/secret.mp4', 'outputs/reels/b/export/other.mp4',
                      'outputs/reels/a/assets/notes.txt', 'outputs/reels/a/export/linked.mp4',
                      'outputs/reels/a/export/missing.mp4']) {
    assert.equal((await send(JSON.stringify({ path }))).status, 404, path);
  }
  assert.equal((await fetch(base + '/api/projects/reels/missing/reveal', { method: 'POST', headers, body })).status, 404);
  assert.deepEqual(opened, []);
});

test('file reveal reports a launcher failure without claiming that the folder opened', async t => {
  const { root, put } = fixture(t);
  const path = 'outputs/reels/a/export/final.mp4';
  put(path, 'video');
  const base = await serverFixture(t, root, { revealFile: (_path, done) => done(new Error('Launcher failed')) });
  const response = await fetch(base + '/api/projects/reels/a/reveal', {
    method: 'POST', headers: { origin: base, 'x-dashboard-action': 'reveal-file', 'content-type': 'application/json' },
    body: JSON.stringify({ path }),
  });
  assert.equal(response.status, 500);
  assert.equal(await response.text(), 'Could not show the file in its folder on this device.');
});

test('caption sections support Markdown, either platform order, inline titles and legacy plain text', () => {
  const markdown = captionSections('# Posting copy\n\n## YouTube Shorts\n\nTitle: My title\n\nDescription:\nMy description\n#Shorts\n\n## Instagram\nMy caption\n#Reels\n\n## TikTok\nTikTok copy');
  assert.deepEqual(markdown, [
    { label: 'YouTube title', text: 'My title' },
    { label: 'YouTube description', text: 'My description\n#Shorts' },
    { label: 'Instagram', text: 'My caption\n#Reels' },
    { label: 'TikTok', text: 'TikTok copy' },
  ]);
  assert.deepEqual(captionSections('INSTAGRAM\nHello\n----\nYOUTUBE\nTitle:\nA title\nDescription:\nA description'), [
    { label: 'INSTAGRAM', text: 'Hello' }, { label: 'YouTube title', text: 'A title' }, { label: 'YouTube description', text: 'A description' },
  ]);
  assert.deepEqual(captionSections('Plain text\n#VideoEditing'), [{ label: 'Caption', text: 'Plain text\n#VideoEditing' }]);
  assert.deepEqual(captionSections(''), []);
});

test('LinkedIn is a separate copyable section in Markdown and plain-text platform files', () => {
  for (const heading of ['## LinkedIn', 'LINKEDIN', 'LinkedIn']) {
    assert.deepEqual(captionSections(`## Instagram\nA short caption.\n#BuildInPublic\n\n${heading}\nA longer professional post.\n\nWhat have you tried?\n#SoftwareDevelopment`), [
      { label: 'Instagram', text: 'A short caption.\n#BuildInPublic' },
      { label: heading.replace('## ', ''), text: 'A longer professional post.\n\nWhat have you tried?\n#SoftwareDevelopment' },
    ]);
  }
});

test('description emphasis has a safe preview and matching rich and plain clipboard text', () => {
  const value = formatCaption({ label: 'YouTube description', text: '**Build with AI**\nTry *one idea* and ~~skip testing~~ test it.\n#AI @creator <img src=x onerror=alert(1)>' });
  assert.equal(value.text, 'Build with AI\nTry one idea and skip testing test it.\n#AI @creator <img src=x onerror=alert(1)>');
  assert.match(value.html, /<strong>Build with AI<\/strong>/);
  assert.match(value.html, /<em>one idea<\/em>/);
  assert.match(value.html, /<s>skip testing<\/s>/);
  assert.doesNotMatch(value.html, /<img/);
  assert.match(value.html, /&lt;img/);
  assert.match(value.clipboardHtml, /<br>/);
  assert.match(value.clipboardHtml, /<strong>Build with AI<\/strong>/);
});

test('plain captions and titles retain paragraphs, bullets, hashtags and Unicode', () => {
  for (const label of ['Instagram', 'TikTok', 'YouTube title', 'Caption']) {
    const value = formatCaption({ label, text: '**Hello Nayan**\n\n- Build café apps\n- Learn *something*\n#BuildInPublic @techno_ravan' });
    assert.equal(value.text, 'Hello Nayan\n\n- Build café apps\n- Learn something\n#BuildInPublic @techno_ravan');
    assert.equal(value.clipboardHtml, '');
    assert.doesNotMatch(value.html, /<(strong|em|s)>/);
  }
  assert.equal(formatCaption({ label: 'Instagram', text: '2 * 3 = 6. Keep a *literal marker.' }).text, '2 * 3 = 6. Keep a *literal marker.');
});

test('LinkedIn offers styled text and a matching normal-text clipboard representation', () => {
  const value = formatCaption({ label: 'LinkedIn', text: '**Building apps**\n\n• **Lead point:** description\n\nA *new experiment* with AI.\n#BuildInPublic' });
  assert.match(value.html, /<strong>Building apps<\/strong>/);
  assert.match(value.html, /• <strong>Lead point:<\/strong> description/);
  assert.match(value.html, /<em>new experiment<\/em>/);
  assert.match(value.clipboardHtml, /<strong>Building apps<\/strong>/);
  assert.match(value.clipboardHtml, /<strong>Lead point:<\/strong>/);
  assert.equal(value.text, 'Building apps\n\n• Lead point: description\n\nA new experiment with AI.\n#BuildInPublic');
});

test('caption rows pair Instagram/TikTok, then YouTube fields, then LinkedIn while retaining copy indices', () => {
  const sections = ['LinkedIn', 'YouTube description', 'Notes', 'TikTok', 'YouTube title', 'Instagram'].map(label => ({ label, text: label }));
  const rows = captionRows(sections);
  assert.deepEqual(rows.map(row => row.map(item => item.section.label)), [
    ['Instagram', 'TikTok'], ['YouTube title', 'YouTube description'], ['Notes'], ['LinkedIn'],
  ]);
  for (const item of rows.flat()) assert.equal(item.section, sections[item.index]);
  assert.deepEqual(captionRows([{ label: 'TikTok', text: 'One post' }]).map(row => row.map(item => item.section.label)), [['TikTok']]);
  assert.deepEqual(captionRows([]), []);
});

test('formatted clipboard copies include both safe HTML and the same normal text', async () => {
  const formatted = formatCaption({ label: 'YouTube description', text: '**Hello**\n#Shorts' });
  let written;
  class Item { constructor(parts) { this.parts = parts; } }
  const result = await writeCaptionClipboard(formatted, {
    write: async items => { written = items[0].parts; },
    writeText: async () => assert.fail('rich copy should succeed'),
  }, Item);
  assert.equal(result, 'formatted');
  assert.equal(await written['text/plain'].text(), 'Hello\n#Shorts');
  assert.equal(await written['text/html'].text(), formatted.clipboardHtml);
});

test('unavailable or rejected rich clipboard falls back without leaking formatting markers', async () => {
  const formatted = formatCaption({ label: 'YouTube description', text: '**Hello**\n#Shorts' });
  for (const Item of [undefined, class Item {}]) {
    let written;
    assert.equal(await writeCaptionClipboard(formatted, {
      write: async () => { throw Error('Rich clipboard is unavailable'); },
      writeText: async text => { written = text; },
    }, Item), 'plain');
    assert.equal(written, 'Hello\n#Shorts');
  }
});

test('clipboard failures propagate instead of reporting a successful copy', async () => {
  await assert.rejects(writeCaptionClipboard({ text: 'Hello' }, {
    writeText: async () => { throw Error('Clipboard denied'); },
  }), /Clipboard denied/);
});

test('clean studio moves drafts to a recoverable trash and keeps footage and exports', async t => {
  const { root, put } = fixture(t);
  put('outputs/reels/completed-reel/plan.json', { title: 'Completed reel' });
  put('outputs/reels/completed-reel/export/video.mp4', 'dummy video');
  put('outputs/reels/recorded-reel/plan.json', { title: 'Has raw takes' });
  put('outputs/reels/recorded-reel/raw/take1.mov', 'raw footage');
  put('outputs/reels/draft-reel/plan.json', { title: 'Draft reel' });
  put('outputs/reels/draft-reel/previews/frame1.png', 'dummy preview');
  put('outputs/reels/draft-reel/working/hf-preview/clip.mp4', 'generated scratch');

  const base = await serverFixture(t, root);
  const preview = await (await fetch(base + '/api/studio/clean')).json();
  assert.deepEqual(preview.drafts, ['outputs/reels/draft-reel'], 'GET only previews');
  assert.ok(existsSync(join(root, 'outputs/reels/draft-reel/plan.json')), 'GET changes nothing');

  const res = await fetch(base + '/api/studio/clean', { method: 'POST', headers: { origin: base, 'x-dashboard-action': 'clean' } });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.cleanedProjects, 1);
  assert.equal(data.keptProjects, 2);
  assert.ok(existsSync(join(root, 'outputs/reels/recorded-reel/raw/take1.mov')), 'raw footage is never cleaned');
  assert.ok(existsSync(join(root, data.trash, 'reels/draft-reel/plan.json')), 'draft is recoverable from the trash');
  assert.deepEqual((await (await fetch(base + '/api/projects')).json()).map(p => p.id).sort(), ['completed-reel', 'recorded-reel']);
});

// Raw request: fetch() rewrites the Sec-Fetch-* headers a browser would send.
const rawStatus = (base, path, method = 'GET', headers = {}) => new Promise((resolve, reject) => {
  const req = request(base + path, { method, headers }, res => { res.resume(); resolve(res.statusCode); });
  req.on('error', reject);
  req.end();
});

test('clean studio cannot be triggered from another site', async t => {
  const { root, put } = fixture(t);
  put('outputs/reels/draft-reel/plan.json', { title: 'Draft reel' });
  const base = await serverFixture(t, root);
  const attempts = [
    ['POST', {}],                                                                       // no Origin
    ['POST', { origin: base }],                                                         // no custom header
    ['POST', { origin: 'http://evil.example', 'x-dashboard-action': 'clean' }],
    ['POST', { 'sec-fetch-site': 'cross-site', 'x-dashboard-action': 'clean' }],
    ['GET', { 'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'no-cors' }],           // <img src=...>
  ];
  for (const [method, headers] of attempts) assert.equal(await rawStatus(base, '/api/studio/clean', method, headers), 403, `${method} ${JSON.stringify(headers)}`);
  assert.ok(existsSync(join(root, 'outputs/reels/draft-reel/plan.json')));
});

test('other sites may link to the dashboard but not embed its media', async t => {
  const { root, put } = fixture(t);
  put('outputs/reels/demo/export/video.mp4', 'video');
  const base = await serverFixture(t, root);
  assert.equal(await rawStatus(base, '/', 'GET', { 'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'navigate' }), 200);
  assert.equal(await rawStatus(base, '/media/outputs/reels/demo/export/video.mp4', 'GET', { 'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'no-cors' }), 403);
  assert.equal(await rawStatus(base, '/api/projects', 'GET', { 'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'navigate' }), 403);
});
