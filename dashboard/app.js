// Adapted from Techno Reel by Nayan V. See LICENSE in this directory.
import { captionSections, captionRows, formatCaption, writeCaptionClipboard } from './captions.mjs';
import { initTheme, initSettingsModal, refreshLater } from './settings.mjs';
import { PLATFORMS, getSafeArea, renderSafeAreaToolbar, renderSimulatedUI, renderSafeAreaGuides } from './safe-area.mjs';

initTheme();
initSettingsModal();

const cleanBtn = document.querySelector('#clean-studio-btn');
if (cleanBtn) {
  cleanBtn.addEventListener('click', async () => {
    let preview;
    try {
      preview = await (await fetch('/api/studio/clean')).json();
    } catch {
      alert('Could not check which projects would be cleaned.');
      return;
    }
    if (!preview.drafts?.length) { alert(preview.message || 'Nothing to clean.'); return; }
    const names = preview.drafts.map(p => `• ${p.replace(/^outputs\//, '')}`).join('\n');
    if (!confirm(`Move these ${preview.drafts.length} draft project(s) to the studio trash (outputs/.workflow/trash)?\n\n${names}\n\nProjects with recordings or exports are kept. Nothing is deleted.`)) return;
    const origHtml = cleanBtn.innerHTML;
    cleanBtn.disabled = true;
    cleanBtn.innerHTML = '<span>⏳</span><span>Cleaning…</span>';
    try {
      const res = await fetch('/api/studio/clean', {
        method: 'POST',
        headers: { 'X-Dashboard-Action': 'clean' }
      });
      const data = await res.json();
      if (data.ok) {
        alert(data.message || 'Studio cleaned successfully!');
        const projRes = await fetch('/api/projects');
        projects = await projRes.json();
        renderCards();
      } else {
        alert(data.error || 'Failed to clean studio.');
      }
    } catch (err) {
      console.error('Clean error:', err);
      alert('Error connecting to clean API: ' + err.message);
    } finally {
      cleanBtn.disabled = false;
      cleanBtn.innerHTML = origHtml;
    }
  });
}

let appSafePlatform = 'universal';
try { appSafePlatform = localStorage.getItem('studio_safe_platform') || 'universal'; } catch {}
let appShowGuides = true;
try { appShowGuides = localStorage.getItem('studio_safe_guides') !== 'false'; } catch {}
let appShowSimUi = true;
try { appShowSimUi = localStorage.getItem('studio_safe_ui') !== 'false'; } catch {}
let appShowProfileGrid = false;
try { appShowProfileGrid = localStorage.getItem('studio_safe_grid') === 'true'; } catch {}

const app = document.querySelector('#app');
const connection = document.querySelector('#connection');
const tabs = ['overview', 'plan', 'previews', 'exports', 'files'];
let projects = [], search = '', filter = 'reels', routeKey = '', signature = '', loaded = false;
const uploadLabels = { tiktok: 'TikTok', instagram: 'Instagram', youtube: 'YouTube' };
let uploadRevision = 0;
const savingUploads = new Map();
const postedCount = p => Object.keys(uploadLabels).filter(platform => p.uploads?.[platform]).length;
const platformMarks = {
  tiktok: '<path fill="currentColor" d="M15.5 3c.4 2.3 1.8 3.8 4.5 4.2v3.1a9 9 0 0 1-4.5-1.5v6.4a6 6 0 1 1-6.8-6v3.2a2.8 2.8 0 1 0 3.5 2.8V3z"/>',
  instagram: '<g fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/></g><circle cx="17.4" cy="6.7" r="1" fill="currentColor"/>',
  youtube: '<path fill="currentColor" d="M22 8s-.2-2-1.1-2.8c-.8-.9-2.1-.9-2.6-1C14.8 4 12 4 12 4s-2.8 0-6.3.2c-.5.1-1.8.1-2.6 1C2.2 6 2 8 2 8s-.2 1.8-.2 4 .2 4 .2 4 .2 2 1.1 2.8c.8.9 2.1.9 2.6 1 3.5.2 6.3.2 6.3.2s2.8 0 6.3-.2c.5-.1 1.8-.1 2.6-1C21.8 18 22 16 22 16s.2-1.8.2-4S22 8 22 8Zm-12.2 7.5v-7l6 3.5z"/>',
};
const selectedVideos = new Map();
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const date = value => value ? new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';
const bytes = n => n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / (1024 * 1024)).toFixed(1)} MB`;
const href = (p, tab = 'overview') => `#${p.kind}/${encodeURIComponent(p.id)}/${tab}`;
const download = f => `${f.url}?download=1`;
const badge = text => `<span class="badge">${escape(text)}</span>`;
const aiBadge = p => p.fullyAiGenerated ? '<span class="badge ai-badge" title="Fully AI-generated video" aria-label="Fully AI-generated video">AI</span>' : '';
const libraryKind = p => p.kind === 'ai-reels' ? 'reels' : p.kind;
const empty = text => `<p class="empty-state">${escape(text)}</p>`;
const fileLink = f => `<a href="${escape(f.url)}" target="_blank" rel="noreferrer">${escape(f.name)}</a>`;

function revealButton(file, label = 'Show in folder', { id = '', className = '' } = {}) {
  return `<button class="button secondary ${escape(className)}"${id ? ` id="${escape(id)}"` : ''} data-reveal-file="${escape(file.path)}" title="Show ${escape(file.name)} in its folder">${escape(label)} ↗</button>`;
}

function fileList(files, reveal = false) {
  return files.length ? `<ul class="files">${files.map(f => `<li><div>${fileLink(f)}<small>${bytes(f.size)} · ${date(f.modified)}</small></div>${reveal ? revealButton(f) : `<a class="button secondary" href="${escape(download(f))}" download aria-label="Download ${escape(f.name)}">↓ Download</a>`}</li>`).join('')}</ul>` : empty('No files here yet.');
}

function renderCards() {
  const matchesFilter = p => {
    if (filter === 'needs-upload') return Object.keys(uploadLabels).some(platform => !p.uploads?.[platform]);
    return filter === 'ai' ? p.fullyAiGenerated : libraryKind(p) === filter;
  };
  const filtered = projects.filter(p => matchesFilter(p) && `${p.title} ${p.id}`.toLowerCase().includes(search.toLowerCase()));
  document.querySelector('#project-count').textContent = `${filtered.length} of ${projects.length} project${projects.length === 1 ? '' : 's'}`;
  const emptyState = document.querySelector('#library-empty');
  emptyState.hidden = filtered.length > 0;
  if (!filtered.length) {
    const messages = {
      reels: 'No reels yet', videos: 'No videos yet', edits: 'No edits yet',
      ai: 'No AI-generated projects yet', 'needs-upload': 'All uploads are checked off',
    };
    const title = !projects.length ? 'No projects yet' : search ? 'No matching projects' : messages[filter];
    const heading = emptyState.querySelector('h2');
    if (heading.textContent !== title) heading.textContent = title;
    emptyState.querySelector('a').hidden = projects.length > 0 && (Boolean(search) || !['reels', 'videos', 'edits'].includes(filter));
  }
  document.querySelector('#cards').innerHTML = filtered.map(p => {
    const poster = p.cover || p.previews[0];
    const statusBadge = (p.status && p.status !== 'export available') ? badge(p.status) : '';
    const warnBadge = p.warnings.length ? '<span class="badge warn">Missing files</span>' : '';
    const tags = statusBadge + warnBadge;
    const tagsHtml = tags ? `<div class="tag-list">${tags}</div>` : '';
    return `<a class="card" href="${href(p)}" data-kind="${libraryKind(p)}"><div class="poster">${poster ? `<img loading="lazy" src="${escape(poster.url)}" alt="${escape(p.title)}${p.cover ? ' cover' : ' preview'}">` : `<span class="placeholder">${escape(p.title.slice(0, 2).toLowerCase())}.</span>`}${aiBadge(p)}<span class="poster-kind">${libraryKind(p) === 'reels' ? 'REEL' : p.kind === 'videos' ? 'YOUTUBE VIDEO' : 'SINGLE-VIDEO EDIT'}</span></div><div class="card-body">${tagsHtml}<h2>${escape(p.title)}</h2><div class="card-meta"><span class="meta-exports"><svg class="meta-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 8-6 4 6 4V8Z"/><rect width="14" height="12" x="2" y="6" rx="2" ry="2"/></svg> ${p.exports.length ? `${p.exports.length} export${p.exports.length === 1 ? '' : 's'}` : 'In progress'}</span><span class="card-posted" title="Uploads recorded">${postedCount(p)}/3 posted</span></div></div></a>`;
  }).join('');
}

function renderHome() {
  if (routeKey !== 'home') {
    app.innerHTML = `
      <div class="library-heading"><h1>Project library</h1><span class="count" id="project-count"></span></div>
      <div class="toolbar"><div class="library-controls">
        <div class="filters" role="group" aria-label="Project filters">${[['reels', 'Reels'], ['videos', 'Videos'], ['edits', 'Edits'], ['ai', 'AI'], ['needs-upload', 'Needs upload']].map(([value, label]) => `<button class="filter" data-filter="${value}"${value === 'ai' ? ' aria-label="Fully AI-generated videos" title="Fully AI-generated videos"' : ''} aria-pressed="${filter === value}">${label}</button>`).join('')}</div>
        <div class="search-box"><svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg><input id="search" type="search" placeholder="Search projects…" aria-label="Search projects" value="${escape(search)}"></div>
      </div></div>
      <div id="cards" class="grid"></div>
      <section id="library-empty" class="library-empty" hidden>
        <h2></h2>
        <a href="#guide">How to start a project</a>
      </section>`;
    document.querySelector('#search').addEventListener('input', e => { search = e.target.value; renderCards(); });
    document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
      filter = button.dataset.filter;
      document.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
      renderCards();
    }));
  }
  routeKey = 'home';
  renderCards();
}

function uploadChecklist(p) {
  const rows = Object.entries(uploadLabels).map(([platform, label]) => {
    const pending = savingUploads.get(`${p.path}/${platform}`);
    const checked = (pending ?? p.uploads?.[platform]) ? ' checked' : '';
    const disabled = pending !== undefined ? ' disabled' : '';
    return `<label class="upload-row">
      <span class="platform-mark ${platform}" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24">${platformMarks[platform]}</svg></span>
      <span class="platform-name">${label}</span>
      <input type="checkbox" role="switch" data-upload="${platform}" aria-label="${label} uploaded"${checked}${disabled}>
    </label>`;
  });
  return `<section class="panel upload-panel" aria-labelledby="upload-title">
    <div class="panel-title"><h2 id="upload-title">Upload checklist</h2>
      <span class="upload-count">${postedCount(p)}/3 posted</span>
    </div>
    <div class="upload-progress" aria-hidden="true">${Object.keys(uploadLabels).map((_, i) => `<i class="${i < postedCount(p) ? 'done' : ''}"></i>`).join('')}</div>
    ${rows.join('')}
    <p class="upload-message" role="status"></p>
  </section>`;
}

async function saveUpload(p, input) {
  const platform = input.dataset.upload;
  const checked = input.checked;
  const marker = `${p.path}/${platform}`;
  const panel = input.closest('.upload-panel');
  let errorMessage = '';
  savingUploads.set(marker, checked);
  uploadRevision++;
  input.disabled = true;
  panel.querySelector('.upload-message').textContent = '';
  try {
    const response = await fetch(`/api/projects/${p.kind}/${encodeURIComponent(p.id)}/uploads/${platform}`, {
      method: checked ? 'PUT' : 'DELETE', headers: { 'X-Dashboard-Action': 'track-upload' },
    });
    if (!response.ok) throw Error();
    const current = projects.find(project => project.path === p.path);
    if (current) current.uploads = { ...current.uploads, [platform]: checked };
  } catch {
    errorMessage = `Couldn’t save ${uploadLabels[platform]}. Try again.`;
  } finally {
    savingUploads.delete(marker);
    uploadRevision++;
    render();
    if (routeKey === `${p.kind}/${p.id}/overview`) {
      const checkbox = document.querySelector(`[data-upload="${platform}"]`);
      checkbox.disabled = false;
      checkbox.checked = errorMessage ? !checked : checked;
      if (errorMessage) document.querySelector('.upload-message').textContent = errorMessage;
    }
  }
}

function mediaPanel(p) {
  const isPortrait = libraryKind(p) === 'reels' || p.projectType === 'reel';
  const key = `${p.kind}/${p.id}`, selected = selectedVideos.get(key);
  const current = p.exports.find(f => f.path === selected) || p.primary;
  const preview = current?.path === p.primary?.path ? p.creativePlan?.sliceFrames?.[0]?.url : null;
  const picker = p.exports.length > 1 ? `
    <label class="export-picker" for="video-select">Video version
      <select id="video-select">${p.exports.map(f => `<option value="${escape(f.path)}"${f.path === current?.path ? ' selected' : ''}>${escape(f.name)}</option>`).join('')}</select>
    </label>` : '';
  const safeToolbar = isPortrait ? renderSafeAreaToolbar(appSafePlatform, {
    showGuides: appShowGuides,
    showSimUi: appShowSimUi,
    showProfileGrid: appShowProfileGrid,
    isVideo: true
  }) : '';
  const overlays = isPortrait && current ? `
    ${renderSafeAreaGuides(appSafePlatform, appShowGuides, appShowProfileGrid)}
    ${renderSimulatedUI(appSafePlatform, p.channel || 'Techno Ravan')}
  ` : '';
  return `<section class="panel media-panel">
    <div class="panel-title"><h2>${libraryKind(p) === 'reels' ? 'Reel preview' : 'Video preview'}</h2></div>
    ${safeToolbar}
    ${current ? `<div class="video-wrap" data-safe-container="video">
      <video id="reel-video" aria-label="${escape(p.title)}" controls playsinline preload="metadata"${preview ? ` poster="${escape(preview)}"` : ''} src="${escape(current.url)}"></video>
      ${overlays}
    </div>
      <div class="media-footer"><span class="media-specs" id="video-specs"></span>${picker || `<span class="media-filename">${escape(current.name.split('/').pop())}</span>`}
        ${revealButton(current, 'Show in folder', {id: 'video-reveal'})}</div>` : empty('No exported video yet.')}
  </section>`;
}

function coverPanel(p) {
  const cover = p.cover;
  return `<section class="panel cover-panel">
    <div class="panel-title"><h2>Cover image</h2></div>
    ${cover ? `<a class="cover-link" href="${escape(cover.url)}" target="_blank" rel="noreferrer" aria-label="View full cover for ${escape(p.title)}">
      <img src="${escape(cover.url)}" alt="${escape(p.title)} cover"></a>
      <div class="media-footer"><span class="asset-info">${escape(cover.name.split('/').pop())} · ${bytes(cover.size)}</span>
        ${revealButton(cover, 'Show in folder')}</div>` : empty('No cover image yet.')}
    </section>`;
}

function captionsPanel(p) {
  const sources = p.captions.map((f, fileIndex) => {
    const sections = captionRows(captionSections(f.text)).map(row => `<div class="caption-row">${row.map(({ section, index: sectionIndex }) => {
      const formatted = formatCaption(section);
      return `<details class="caption-item" data-caption-section="${escape(JSON.stringify([f.path, section.label]))}"><summary>${escape(section.label)}</summary><p class="caption-text">${formatted.html}</p>${formatted.hint ? `<p class="caption-format-note">${escape(formatted.hint)}</p>` : ''}<button class="secondary copy-part" data-caption="${fileIndex}:${sectionIndex}" aria-label="Copy ${escape(section.label)}">${formatted.clipboardHtml ? 'Copy formatted' : 'Copy'}</button></details>`;
    }).join('')}</div>`).join('');
    return `<div class="caption-source"><p class="muted">${fileLink(f)}</p>${sections}</div>`;
  }).join('');
  return `<section class="panel caption-panel"><div class="panel-title"><h2>Social captions</h2></div>${sources || empty('No social captions yet. Add caption.txt, captions.md, or Social_Copy.md to this project when your copy is ready.')}</section>`;
}

function planPanel(p) {
  const cp = p.creativePlan || {};
  const hasStage1 = cp.planConfirmed || Boolean(cp.speech) || Boolean(cp.plannedEffects && cp.plannedEffects.length);
  const hasStage2 = cp.approved || Boolean(cp.sliceFrames && cp.sliceFrames.length) || Boolean(p.previews && p.previews.length);

  return `<section class="panel plan-panel">
    <div class="panel-title">
      <h2>Creative plan</h2>
      ${p.kind === 'ai-reels' ? '' : '<button class="button primary" data-review="plan">Review plan in full ↗</button>'}
    </div>
    <p class="muted">
      ${p.renderer === 'nafay'
        ? 'Nafay motion graphics review includes script breakdown, scene feedback, and approval gates.'
        : 'Track your video through its two distinct verification gates: the initial creative direction confirmation and the final slice frame approval before rendering.'}
    </p>

    <div class="confirmations-stack">
      <!-- 1. Initial Plan Confirmation -->
      <div class="confirmation-card ${hasStage1 ? 'confirmed' : 'pending'}">
        <div class="confirmation-header">
          <div class="confirmation-title-wrap">
            <span class="step-num">1</span>
            <div>
              <h3>Initial Plan Confirmation</h3>
              <p class="confirmation-subtitle">Creative direction, speech analysis & visual selection</p>
            </div>
          </div>
          <span class="badge ${cp.planConfirmed ? 'success' : 'pending'}">${cp.planConfirmed ? '✓ Plan Confirmed' : 'Planning in progress'}</span>
        </div>

        ${cp.speech ? `
          <div class="plan-speech-card">
            <div class="micro-label">SPOKEN HOOK / SCRIPT</div>
            <blockquote class="plan-speech-quote">“${escape(cp.speech)}”</blockquote>
          </div>
        ` : ''}

        ${cp.planRationale ? `
          <div class="plan-rationale-box">
            <div class="micro-label">CREATIVE RATIONALE</div>
            <p class="plan-rationale-text">${escape(cp.planRationale)}</p>
          </div>
        ` : ''}

        ${cp.plannedEffects && cp.plannedEffects.length ? `
          <div class="planned-effects-section">
            <div class="micro-label">PLANNED VISUAL SCENES & EFFECTS</div>
            <div class="planned-effects-grid">
              ${cp.plannedEffects.map(fx => `
                <div class="planned-effect-card">
                  <div class="planned-effect-top">
                    <span class="planned-effect-name">${escape(fx.name)}</span>
                    ${fx.timing ? `<span class="planned-effect-time">${escape(fx.timing)}</span>` : ''}
                  </div>
                  ${fx.text ? `<div class="planned-effect-overlay">Overlay text: <strong>“${escape(fx.text)}”</strong></div>` : ''}
                  ${fx.say ? `<div class="planned-effect-say">“${escape(fx.say)}”</div>` : ''}
                  ${fx.reason ? `<p class="planned-effect-reason">${escape(fx.reason)}</p>` : ''}
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        ${cp.initialSelection ? `
          <div class="confirmation-footer">
            <span class="meta-label">CREATOR SELECTION / INSTRUCTION:</span>
            <span class="meta-value">${escape(cp.initialSelection)}</span>
          </div>
        ` : ''}
      </div>

      <!-- 2. Final Slice Frame Confirmation -->
      <div class="confirmation-card ${hasStage2 ? 'confirmed' : 'pending'}">
        <div class="confirmation-header">
          <div class="confirmation-title-wrap">
            <span class="step-num">2</span>
            <div>
              <h3>Final Slice Frame Confirmation</h3>
              <p class="confirmation-subtitle">Actual rendered video frame slices & verification</p>
            </div>
          </div>
          <span class="badge ${cp.approved ? 'success' : 'pending'}">${cp.approved ? '✓ Frames Approved & Verified' : 'Approval pending'}</span>
        </div>

        ${(cp.sliceFrames && cp.sliceFrames.length) ? `
          <div class="slice-frames-section">
            <div class="micro-label">VERIFIED SLICE FRAMES AT EXACT TIMESTAMPS</div>
            <div class="slice-frames-grid">
              ${cp.sliceFrames.map(f => `
                <div class="slice-frame-card">
                  <a href="${escape(f.url)}" target="_blank" rel="noreferrer" class="slice-frame-thumb" title="View full frame">
                    <img loading="lazy" src="${escape(f.url)}" alt="${escape(f.name)}" class="slice-frame-img">
                    ${f.time ? `<span class="slice-frame-tag">${escape(f.time)}</span>` : ''}
                  </a>
                  <div class="slice-frame-meta">
                    <span class="slice-frame-name">${escape(f.name.split('/').pop())}</span>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : (p.previews && p.previews.length) ? `
          <div class="slice-frames-section">
            <div class="micro-label">PREVIEW FRAMES</div>
            <div class="slice-frames-grid">
              ${p.previews.map(f => `
                <div class="slice-frame-card">
                  <a href="${escape(f.url)}" target="_blank" rel="noreferrer" class="slice-frame-thumb" title="View full frame">
                    <img loading="lazy" src="${escape(f.url)}" alt="${escape(f.name)}" class="slice-frame-img">
                  </a>
                  <div class="slice-frame-meta">
                    <span class="slice-frame-name">${escape(f.name.split('/').pop())}</span>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : empty('No preview slice frames generated yet. Generate preview frames in your AI chat before approval.')}

        ${cp.approval ? `
          <div class="approval-card-details">
            <div class="approval-detail-item">
              <span class="detail-label">APPROVAL DECISION</span>
              <strong class="detail-text">“${escape(cp.approval.user_message || cp.approval.message || 'Approved')}”</strong>
            </div>
            <div class="approval-detail-item">
              <span class="detail-label">PREVIEW FINGERPRINT</span>
              <code class="detail-code" title="${escape(cp.previewId || '')}">${escape((cp.previewId || '').slice(0, 16))}…</code>
            </div>
            <div class="approval-detail-item">
              <span class="detail-label">VERIFIED AT</span>
              <span class="detail-date">${date(cp.approval.at)} ${cp.approval.at ? new Date(cp.approval.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</span>
            </div>
          </div>
        ` : ''}
      </div>

      <!-- Feedback History if present -->
      ${cp.feedbackSubmissions && cp.feedbackSubmissions.length ? `
        <div class="feedback-card">
          <div class="micro-label">REVISION & FEEDBACK HISTORY</div>
          <ul class="feedback-list">
            ${cp.feedbackSubmissions.map(sub => `
              <li class="feedback-item">
                <div class="feedback-item-header">
                  <span class="badge ${sub.status === 'handled' ? 'success' : 'warn'}">${escape(sub.status || 'submitted')}</span>
                  <span class="feedback-date">${date(sub.at)}</span>
                </div>
                <p class="feedback-text">“${escape(sub.text)}”</p>
                ${sub.result ? `<div class="feedback-result">↳ ${escape(sub.result)}</div>` : ''}
              </li>
            `).join('')}
          </ul>
        </div>
      ` : ''}

      <!-- Interactive Storyboard iframe if document exists -->
      ${p.plans && p.plans.length ? `
        <details class="storyboard-details">
          <summary class="storyboard-summary">
            <span>Interactive Storyboard Document</span>
            <span class="badge">${escape(p.plans[0].name)}</span>
          </summary>
          <iframe class="preview-frame" title="Interactive Storyboard" sandbox="" loading="lazy" src="${escape(p.plans[0].url)}"></iframe>
        </details>
      ` : ''}
    </div>
  </section>`;
}

function content(p, tab) {
  if (tab === 'overview') return `<div class="overview-layout" data-format="${libraryKind(p) === 'reels' || p.projectType === 'reel' ? 'portrait' : 'landscape'}">
    ${mediaPanel(p)}${coverPanel(p)}<div class="project-sidebar">${uploadChecklist(p)}${captionsPanel(p)}</div></div>`;
  if (tab === 'plan') return planPanel(p);
  if (tab === 'previews') {
    const isPortrait = libraryKind(p) === 'reels' || p.projectType === 'reel';
    const safeToolbar = isPortrait ? renderSafeAreaToolbar(appSafePlatform, {
      showGuides: appShowGuides,
      showSimUi: appShowSimUi,
      showProfileGrid: appShowProfileGrid
    }) : '';
    return `<section class="panel">
      <div class="panel-title">
        <div><h2>Previews</h2></div>
        ${p.kind === 'ai-reels' ? '' : '<button data-review="frames">Review & approve frames ↗</button>'}
      </div>
      ${safeToolbar}
      ${p.previews.length ? `<div class="frame-grid">${p.previews.map(f => `
        <figure>
          <div class="${isPortrait ? 'preview-stage-wrap' : ''}">
            <a href="${escape(f.url)}" target="_blank" rel="noreferrer">
              <img loading="lazy" class="${isPortrait ? 'preview-img' : ''}" src="${escape(f.url)}" alt="${escape(f.name)}">
            </a>
            ${isPortrait ? renderSafeAreaGuides(appSafePlatform, appShowGuides, appShowProfileGrid) : ''}
            ${isPortrait ? renderSimulatedUI(appSafePlatform, p.channel || 'Techno Ravan') : ''}
          </div>
          <figcaption>${escape(f.name)} <a href="${escape(download(f))}" download aria-label="Download ${escape(f.name)}">↓</a></figcaption>
        </figure>`).join('')}</div>` : empty('No preview frames yet. Generate them in your AI chat before approving an export.')}
    </section>`;
  }
  if (tab === 'exports') return `<section class="panel"><h2>Videos</h2>${fileList(p.exports, true)}</section><section class="panel"><h2>Covers</h2>${fileList(p.covers, true)}</section>${captionsPanel(p)}`;
  const originals = p.files.filter(f => f.name.startsWith('raw/') || f.path === p.source?.path);
  const supporting = p.files.filter(f => !originals.includes(f));
  return `<section class="panel"><h2>Original footage</h2>${fileList(originals)}</section><section class="panel"><h2>Supporting files</h2><p class="muted">Plans, assets, saved checks, and exports. Runtime caches and composition source folders are omitted.</p>${fileList(supporting)}</section>`;
}

async function copy(button, text, html = '') {
  try {
    const richCopied = await writeCaptionClipboard({ text, clipboardHtml: html }) === 'formatted';
    const old = button.textContent; button.textContent = richCopied ? 'Copied formatted' : html ? 'Copied plain text' : 'Copied';
    setTimeout(() => { if (button.isConnected) button.textContent = old; }, 1800);
  } catch { document.querySelector('#folder-status').textContent = 'Copy unavailable. Select and copy the text directly.'; }
}

function renderProject(p, tab) {
  const key = `${p.kind}/${p.id}/${tab}`;
  const nextSignature = JSON.stringify(p);
  if (key === routeKey && signature === nextSignature) return;
  const focusedUpload = key === routeKey && document.activeElement?.dataset.upload;
  const oldVideo = key === routeKey ? document.querySelector('#reel-video') : null;
  const wasPlaying = oldVideo && !oldVideo.paused;
  const oldTime = oldVideo?.currentTime;
  const openCaptions = new Set(key === routeKey ? [...document.querySelectorAll('details[data-caption-section][open]')].map(item => item.dataset.captionSection) : []);
  const kindLabel = libraryKind(p) === 'reels' ? 'Reel' : p.kind === 'videos' ? 'YouTube video' : 'Single-video edit';
  app.innerHTML = `<div class="project-detail">
    <div class="project-topline"><a class="back" href="#">← All projects</a>
      <div class="heading-actions"><button class="secondary button-icon" id="open-folder" title="Open project folder"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg><span>Open folder</span></button><button class="secondary button-icon" id="copy-path" title="${escape(p.path)}/"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg><span>Copy folder path</span></button></div></div>
    <div class="project-heading"><div class="project-meta">
      <span>${kindLabel}</span>${aiBadge(p)}${p.updated ? `<span class="project-date">Updated ${date(p.updated)}</span>` : ''}
    </div><h1>${escape(p.title)}</h1></div>
    <p id="folder-status" role="status"></p>
    <nav class="tabs" aria-label="Project sections">${tabs.map(t => `<a class="${tab === t ? 'active' : ''}"${tab === t ? ' aria-current="page"' : ''} href="${href(p, t)}">${t[0].toUpperCase() + t.slice(1)}</a>`).join('')}</nav>
    <div id="content">${content(p, tab)}</div></div>`;
  const newVideo = document.querySelector('#reel-video');
  if (oldVideo && newVideo && oldVideo.getAttribute('src') === newVideo.getAttribute('src')) {
    newVideo.replaceWith(oldVideo);
    if (Number.isFinite(oldTime)) oldVideo.currentTime = oldTime;
    if (wasPlaying) oldVideo.play().catch(() => {});
  }
  const player = document.querySelector('#reel-video');
  if (player) {
    const showSpecs = () => {
      const parts = [];
      if (player.videoWidth && player.videoHeight) {
        const layout = player.closest('.overview-layout');
        layout.dataset.format = player.videoHeight > player.videoWidth ? 'portrait' : 'landscape';
        player.style.aspectRatio = `${player.videoWidth} / ${player.videoHeight}`;
        parts.push(`${player.videoWidth} × ${player.videoHeight}`);
      }
      if (Number.isFinite(player.duration)) {
        const seconds = Math.floor(player.duration);
        parts.push(`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`);
      }
      document.querySelector('#video-specs').textContent = parts.join(' · ');
    };
    player.onloadedmetadata = player.onemptied = () => { if (player.isConnected) showSpecs(); };
    showSpecs();
  }
  document.querySelectorAll('details[data-caption-section]').forEach(item => { item.open = openCaptions.has(item.dataset.captionSection); });
  routeKey = key; signature = nextSignature;
  document.querySelectorAll('[data-upload]').forEach(input => {
    input.addEventListener('change', () => saveUpload(p, input));
    if (input.dataset.upload === focusedUpload) input.focus({ preventScroll: true });
  });
  document.querySelectorAll('[data-review]').forEach(button=>button.addEventListener('click',async()=>{
    button.disabled=true;
    try {
      const response=await fetch(`/api/reviews/${p.kind}/${encodeURIComponent(p.id)}/prepare`,{method:'POST',headers:{'Content-Type':'application/json','X-Dashboard-Action':'review'},body:JSON.stringify({stage:button.dataset.review})});
      const data=await response.json();if(!response.ok)throw Error(data.error);
      location.href=`/review/${p.kind}/${encodeURIComponent(p.id)}`;
    }catch(error){document.querySelector('#folder-status').textContent=error.message;button.disabled=false;}
  }));
  document.querySelector('#copy-path').addEventListener('click', e => copy(e.currentTarget, `${p.path}/`));
  document.querySelector('#open-folder').addEventListener('click', async () => {
    const status = document.querySelector('#folder-status');
    try {
      const response = await fetch(`/api/projects/${p.kind}/${encodeURIComponent(p.id)}/open`, { method: 'POST', headers: { 'X-Dashboard-Action': 'open-folder' } });
      status.textContent = response.ok ? 'Opened on this device.' : 'Could not open the folder on this device.';
    } catch { status.textContent = 'Dashboard disconnected. Check the terminal.'; }
  });
  document.querySelectorAll('[data-reveal-file]').forEach(button => button.addEventListener('click', async () => {
    const status = document.querySelector('#folder-status');
    button.disabled = true;
    status.textContent = 'Opening file location…';
    try {
      const response = await fetch(`/api/projects/${p.kind}/${encodeURIComponent(p.id)}/reveal`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Dashboard-Action': 'reveal-file' },
        body: JSON.stringify({ path: button.dataset.revealFile }),
      });
      status.textContent = response.ok ? 'File shown in its folder.' : 'Could not show the file in its folder on this device.';
    } catch { status.textContent = 'Dashboard disconnected. Check the terminal.'; }
    finally { button.disabled = false; }
  }));
  document.querySelector('#video-select')?.addEventListener('change', e => {
    selectedVideos.set(`${p.kind}/${p.id}`, e.target.value);
    const f = p.exports.find(f => f.path === e.target.value);
    const preview = f.path === p.primary?.path && p.creativePlan?.sliceFrames?.[0]?.url;
    if (preview) player.poster = preview;
    else player.removeAttribute('poster');
    player.src = f.url;
    document.querySelector('#video-reveal').dataset.revealFile = f.path;
  });
  document.querySelectorAll('[data-caption]').forEach(button => button.addEventListener('click', () => {
    const [file, section] = button.dataset.caption.split(':').map(Number);
    const formatted = formatCaption(captionSections(p.captions[file].text)[section]);
    copy(button, formatted.text, formatted.clipboardHtml);
  }));
  document.querySelectorAll('.safe-platform-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      const plat = e.currentTarget.dataset.platform;
      if (!plat) return;
      appSafePlatform = plat;
      try { localStorage.setItem('studio_safe_platform', plat); } catch {}
      signature = '';
      render();
    });
  });
  document.querySelectorAll('#safe-toggle-guides').forEach(input => {
    input.addEventListener('change', e => {
      appShowGuides = e.target.checked;
      try { localStorage.setItem('studio_safe_guides', String(appShowGuides)); } catch {}
      signature = '';
      render();
    });
  });
  document.querySelectorAll('#safe-toggle-ui').forEach(input => {
    input.addEventListener('change', e => {
      appShowSimUi = e.target.checked;
      try { localStorage.setItem('studio_safe_ui', String(appShowSimUi)); } catch {}
      signature = '';
      render();
    });
  });
  document.querySelectorAll('#safe-toggle-grid').forEach(input => {
    input.addEventListener('change', e => {
      appShowProfileGrid = e.target.checked;
      try { localStorage.setItem('studio_safe_grid', String(appShowProfileGrid)); } catch {}
      signature = '';
      render();
    });
  });
}

function render() {
  if (location.hash === '#guide') {
    if (routeKey !== 'guide') {
      app.replaceChildren(document.querySelector('#studio-guide').content.cloneNode(true));
      routeKey = 'guide';
      app.querySelector('h1').focus();
    }
    return;
  }
  let kind, id, tab;
  try { [kind, id, tab = 'overview'] = decodeURIComponent(location.hash.slice(1)).split('/'); }
  catch { kind = 'invalid'; }
  if (!kind) return renderHome();
  const p = projects.find(p => p.kind === kind && p.id === id);
  if (p) renderProject(p, tabs.includes(tab) ? tab : 'overview');
  else { app.innerHTML = '<div class="empty">Project not found. <a href="#">Back to your library</a></div>'; routeKey = 'missing'; }
}

async function refresh() {
  const revision = uploadRevision;
  try {
    const response = await fetch('/api/projects');
    if (!response.ok) throw Error('Unavailable');
    const latest = await response.json();
    if (revision !== uploadRevision || savingUploads.size) return;
    projects = latest; loaded = true;
    connection.hidden = true;
    connection.textContent = '';
    render();
  } catch {
    connection.hidden = false;
    connection.textContent = 'Disconnected · retrying'; connection.className = 'error';
    if (!loaded && location.hash !== '#guide') app.innerHTML = '<div class="empty">Cannot read projects. Check the dashboard terminal. Retrying automatically…</div>';
  } finally { refreshLater(refresh); }
}
window.addEventListener('hashchange', render);
if (location.hash === '#guide') render();
refresh();
