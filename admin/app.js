const state = {
  section: 'profile',
  profile: null,
  collections: {},
  media: { images: [], files: [] },
  selectedSlug: null,
  isNew: false,
  gitStatus: null,
};

const workspace = document.getElementById('workspace');
const toastEl = document.getElementById('toast');
const gitPill = document.getElementById('git-status-pill');
const repoInfo = document.getElementById('repo-info');

function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'new-item';
}

function previewUrl(publicUrl) {
  if (!publicUrl) return '';
  if (publicUrl.startsWith('http://') || publicUrl.startsWith('https://')) return publicUrl;
  return publicUrl.startsWith('/') ? `/media${publicUrl}` : `/media/${publicUrl}`;
}

function showToast(message, isError = false) {
  toastEl.textContent = message;
  toastEl.classList.toggle('is-error', isError);
  toastEl.hidden = false;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toastEl.hidden = true;
  }, 3200);
}

async function api(url, opts = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    ...opts,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.output || `Request failed (${res.status})`);
  }
  return data;
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function uploadFile(file, folder = 'images') {
  const dataBase64 = await fileToBase64(file);
  const res = await api('/api/upload', {
    method: 'POST',
    body: JSON.stringify({ filename: file.name, folder, dataBase64 }),
  });
  await refreshGitStatus();
  return res.url;
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function refreshGitStatus() {
  try {
    const status = await api('/api/git/status');
    state.gitStatus = status;
    if (status.changedCount > 0) {
      gitPill.textContent = `${status.branch} · ${status.changedCount} uncommitted change${status.changedCount === 1 ? '' : 's'}`;
    } else {
      gitPill.textContent = `${status.branch} · clean`;
    }
    repoInfo.textContent = status.remote || 'No remote configured';
  } catch {
    gitPill.textContent = 'git unavailable';
  }
}

async function loadCollection(name) {
  const res = await api(`/api/collections/${name}`);
  state.collections[name] = res.items;
  return res.items;
}

function setActiveNav(section) {
  document.querySelectorAll('#sidebar-nav .nav__item').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.section === section);
  });
}

async function navigate(section) {
  state.section = section;
  state.isNew = false;
  state.selectedSlug = null;
  setActiveNav(section);
  workspace.innerHTML = '<div class="loading">Loading…</div>';

  try {
    if (section === 'profile') {
      state.profile = await api('/api/profile');
      renderProfile();
    } else if (section === 'media') {
      state.media = await api('/api/media');
      renderMedia();
    } else {
      const items = await loadCollection(section);
      if (items.length > 0) {
        state.selectedSlug = items[0].slug;
      } else {
        state.isNew = true;
      }
      renderCollection(section);
    }
  } catch (err) {
    workspace.innerHTML = `<div class="card"><p style="color:var(--danger)">Failed to load: ${esc(err.message)}</p></div>`;
  }
}

/* ---------- PROFILE & CV ---------- */
function renderProfile() {
  const p = state.profile;
  workspace.innerHTML = `
    <div class="section-head">
      <div>
        <h1>Profile &amp; CV Settings</h1>
        <p>Updates <code>src/data/profile.json</code> powering the homepage, navbar, footer, teaching page, and CV.</p>
      </div>
      <button type="button" class="btn btn-primary" id="save-profile-btn">Save Profile</button>
    </div>

    <div class="card">
      <div class="form-grid">
        <label class="field"><span>Full Name</span><input type="text" id="p-name" value="${esc(p.name)}" /></label>
        <label class="field"><span>Teaching Handle</span><input type="text" id="p-handle" value="${esc(p.shortHandle)}" /></label>
        <label class="field full"><span>Site Title</span><input type="text" id="p-siteTitle" value="${esc(p.siteTitle)}" /></label>
        <label class="field full"><span>Full Designation / Current Position</span><input type="text" id="p-designation" value="${esc(p.designation)}" /></label>
        <label class="field full"><span>Degrees</span><input type="text" id="p-degrees" value="${esc(p.degrees)}" /></label>
        <label class="field"><span>Department</span><input type="text" id="p-department" value="${esc(p.department)}" /></label>
        <label class="field"><span>University Name</span><input type="text" id="p-university" value="${esc(p.university)}" /></label>
        <label class="field full"><span>Short Role Line (optional / subtitle)</span><input type="text" id="p-role" value="${esc(p.role)}" /></label>
        <label class="field"><span>Affiliation</span><input type="text" id="p-affiliation" value="${esc(p.affiliation)}" /></label>
        <label class="field"><span>Location (City, Country)</span><input type="text" id="p-location" value="${esc(p.location)}" /></label>
        <label class="field full"><span>Office / Mailing Address</span><input type="text" id="p-address" value="${esc(p.address)}" /></label>
        <label class="field"><span>Email</span><input type="email" id="p-email" value="${esc(p.email)}" /></label>
        <label class="field"><span>Contact / Phone</span><input type="text" id="p-phone" value="${esc(p.phone)}" /></label>
        <label class="field"><span>Site URL</span><input type="url" id="p-url" value="${esc(p.url)}" /></label>
        <label class="field"><span>GitHub URL</span><input type="url" id="p-github" value="${esc(p.github)}" /></label>
        <label class="field"><span>Google Scholar URL</span><input type="url" id="p-scholar" value="${esc(p.scholar)}" /></label>
        <label class="field"><span>Google Scholar ID (optional)</span><input type="text" id="p-scholarId" value="${esc(p.scholarId)}" placeholder="e.g., AbCdEfGAAAAJ" /></label>
        <label class="field"><span>ResearchGate URL</span><input type="url" id="p-researchGate" value="${esc(p.researchGate)}" /></label>
        <label class="field"><span>ORCID URL</span><input type="url" id="p-orcid" value="${esc(p.orcid)}" /></label>
        <label class="field"><span>LinkedIn URL</span><input type="url" id="p-linkedin" value="${esc(p.linkedin)}" /></label>
        <div class="field full">
          <span>Portrait / Avatar</span>
          <div class="input-with-upload">
            <input type="text" id="p-avatar" value="${esc(p.avatar)}" />
            <label class="btn btn-outline file-btn">Upload Photo<input type="file" accept="image/*" id="p-avatar-file" /></label>
          </div>
          <img class="thumb-preview" id="p-avatar-preview" src="${esc(previewUrl(p.avatar))}" alt="Avatar preview" style="max-width:140px;aspect-ratio:1/1" />
        </div>
        <label class="field full"><span>Site Description (SEO)</span><textarea id="p-description">${esc(p.description)}</textarea></label>
        <label class="field full"><span>Research Interests (one per line)</span><textarea id="p-interests">${esc((p.researchInterests || []).join('\n'))}</textarea></label>
        <label class="field full"><span>Bio Paragraphs (separate paragraphs with a blank line)</span><textarea id="p-bio" style="min-height:140px">${esc((p.bioParagraphs || []).join('\n\n'))}</textarea></label>
      </div>
    </div>

    <div class="card">
      <div class="card__head"><h3>Office Hours &amp; Teaching Philosophy</h3></div>
      <div class="form-grid">
        <label class="field"><span>Office Hours Schedule</span><input type="text" id="p-oh-schedule" value="${esc(p.officeHours?.schedule)}" /></label>
        <label class="field"><span>Office Location</span><input type="text" id="p-oh-location" value="${esc(p.officeHours?.location)}" /></label>
        <label class="field full"><span>Office Hours Note</span><textarea id="p-oh-note">${esc(p.officeHours?.note)}</textarea></label>
        <label class="field full"><span>Teaching Philosophy</span><textarea id="p-philosophy">${esc(p.teachingPhilosophy)}</textarea></label>
      </div>
    </div>

    <div class="card">
      <div class="card__head"><h3>Education</h3><button type="button" class="btn btn-outline btn-sm" data-add-list="education">+ Add</button></div>
      <div class="sublist" id="p-education"></div>
    </div>

    <div class="card">
      <div class="card__head"><h3>Academic Appointments</h3><button type="button" class="btn btn-outline btn-sm" data-add-list="appointments">+ Add</button></div>
      <div class="sublist" id="p-appointments"></div>
    </div>

    <div class="card">
      <div class="card__head"><h3>Technical Skills</h3><button type="button" class="btn btn-outline btn-sm" data-add-list="skills">+ Add</button></div>
      <div class="sublist" id="p-skills"></div>
    </div>
  `;

  const renderProfileLists = () => {
    const eduEl = document.getElementById('p-education');
    eduEl.innerHTML = (p.education || [])
      .map(
        (item, i) => `
      <div class="subitem">
        <div class="subitem__head"><span>Education #${i + 1}</span><button type="button" class="btn btn-danger btn-sm" data-rm-list="education:${i}">Remove</button></div>
        <div class="subitem__row">
          <label class="field"><span>Degree</span><input type="text" data-bind="education.${i}.degree" value="${esc(item.degree)}" /></label>
          <label class="field"><span>Institution</span><input type="text" data-bind="education.${i}.institution" value="${esc(item.institution)}" /></label>
          <label class="field"><span>Period</span><input type="text" data-bind="education.${i}.period" value="${esc(item.period)}" /></label>
        </div>
        <label class="field"><span>Detail</span><input type="text" data-bind="education.${i}.detail" value="${esc(item.detail)}" /></label>
      </div>`
      )
      .join('');

    const appEl = document.getElementById('p-appointments');
    appEl.innerHTML = (p.appointments || [])
      .map(
        (item, i) => `
      <div class="subitem">
        <div class="subitem__head"><span>Appointment #${i + 1}</span><button type="button" class="btn btn-danger btn-sm" data-rm-list="appointments:${i}">Remove</button></div>
        <div class="subitem__row">
          <label class="field"><span>Role</span><input type="text" data-bind="appointments.${i}.role" value="${esc(item.role)}" /></label>
          <label class="field"><span>Institution</span><input type="text" data-bind="appointments.${i}.institution" value="${esc(item.institution)}" /></label>
          <label class="field"><span>Period</span><input type="text" data-bind="appointments.${i}.period" value="${esc(item.period)}" /></label>
        </div>
        <label class="field"><span>Detail</span><input type="text" data-bind="appointments.${i}.detail" value="${esc(item.detail)}" /></label>
      </div>`
      )
      .join('');

    const skEl = document.getElementById('p-skills');
    skEl.innerHTML = (p.skills || [])
      .map(
        (item, i) => `
      <div class="subitem">
        <div class="subitem__head"><span>Skill Group #${i + 1}</span><button type="button" class="btn btn-danger btn-sm" data-rm-list="skills:${i}">Remove</button></div>
        <div class="subitem__row">
          <label class="field"><span>Group</span><input type="text" data-bind="skills.${i}.group" value="${esc(item.group)}" /></label>
          <label class="field"><span>Items</span><input type="text" data-bind="skills.${i}.items" value="${esc(item.items)}" /></label>
        </div>
      </div>`
      )
      .join('');
  };

  renderProfileLists();

  workspace.querySelectorAll('[data-add-list]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.addList;
      p[k] = p[k] || [];
      if (k === 'education') p[k].push({ degree: '', institution: '', period: '', detail: '' });
      if (k === 'appointments') p[k].push({ role: '', institution: '', period: '', detail: '' });
      if (k === 'skills') p[k].push({ group: '', items: '' });
      renderProfileLists();
      bindSublistInputs();
    });
  });

  const bindSublistInputs = () => {
    workspace.querySelectorAll('[data-rm-list]').forEach((btn) => {
      btn.onclick = () => {
        const [k, idx] = btn.dataset.rmList.split(':');
        p[k].splice(Number(idx), 1);
        renderProfileLists();
        bindSublistInputs();
      };
    });
    workspace.querySelectorAll('[data-bind]').forEach((input) => {
      input.oninput = () => {
        const [k, idx, field] = input.dataset.bind.split('.');
        p[k][Number(idx)][field] = input.value;
      };
    });
  };
  bindSublistInputs();

  document.getElementById('p-avatar-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadFile(file, 'images');
      document.getElementById('p-avatar').value = url;
      document.getElementById('p-avatar-preview').src = previewUrl(url);
      showToast('Portrait uploaded! Click Save Profile to apply.');
    } catch (err) {
      showToast(err.message, true);
    }
  });

  document.getElementById('save-profile-btn').addEventListener('click', async () => {
    const updated = {
      ...p,
      name: document.getElementById('p-name').value.trim(),
      shortHandle: document.getElementById('p-handle').value.trim() || '~rkr',
      siteTitle: document.getElementById('p-siteTitle').value.trim(),
      designation: document.getElementById('p-designation').value.trim(),
      degrees: document.getElementById('p-degrees').value.trim(),
      department: document.getElementById('p-department').value.trim(),
      university: document.getElementById('p-university').value.trim(),
      role: document.getElementById('p-role').value.trim(),
      affiliation: document.getElementById('p-affiliation').value.trim(),
      location: document.getElementById('p-location').value.trim(),
      address: document.getElementById('p-address').value.trim(),
      phone: document.getElementById('p-phone').value.trim(),
      email: document.getElementById('p-email').value.trim(),
      url: document.getElementById('p-url').value.trim(),
      github: document.getElementById('p-github').value.trim(),
      scholar: document.getElementById('p-scholar').value.trim(),
      scholarId: document.getElementById('p-scholarId').value.trim(),
      researchGate: document.getElementById('p-researchGate').value.trim(),
      orcid: document.getElementById('p-orcid').value.trim(),
      linkedin: document.getElementById('p-linkedin').value.trim(),
      avatar: document.getElementById('p-avatar').value.trim(),
      description: document.getElementById('p-description').value.trim(),
      researchInterests: document.getElementById('p-interests').value.split('\n').map((s) => s.trim()).filter(Boolean),
      bioParagraphs: document.getElementById('p-bio').value.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean),
      officeHours: {
        schedule: document.getElementById('p-oh-schedule').value.trim(),
        location: document.getElementById('p-oh-location').value.trim(),
        note: document.getElementById('p-oh-note').value.trim(),
      },
      teachingPhilosophy: document.getElementById('p-philosophy').value.trim(),
    };
    try {
      await api('/api/profile', { method: 'PUT', body: JSON.stringify(updated) });
      state.profile = updated;
      await refreshGitStatus();
      showToast('Profile saved to src/data/profile.json');
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

/* ---------- MEDIA LIBRARY ---------- */
function renderMedia() {
  const { images, files } = state.media;
  const renderCard = (item, isImage) => `
    <div class="media-card">
      ${
        isImage
          ? `<img class="media-card__thumb" src="${esc(previewUrl(item.url))}" alt="${esc(item.name)}" />`
          : `<div class="media-card__thumb">${esc(item.name.split('.').pop()?.toUpperCase() || 'FILE')}</div>`
      }
      <div class="media-card__body">
        <div class="media-card__name">${esc(item.name)}</div>
        <div class="media-card__meta">${formatBytes(item.size)} · ${esc(item.url)}</div>
        <div class="media-card__actions">
          <button type="button" class="btn btn-outline btn-sm" data-copy-url="${esc(item.url)}">Copy URL</button>
          <button type="button" class="btn btn-danger btn-sm" data-del-media="${esc(item.url)}">Delete</button>
        </div>
      </div>
    </div>`;

  workspace.innerHTML = `
    <div class="section-head">
      <div>
        <h1>Media Library</h1>
        <p>Upload event photos, blog images (<code>public/images/uploads/</code>), PDFs, and lecture slides (<code>public/files/</code>).</p>
      </div>
      <div class="card__actions">
        <label class="btn btn-primary file-btn">+ Upload Images<input type="file" accept="image/*" multiple id="media-upload-images" /></label>
        <label class="btn btn-outline file-btn">+ Upload PDF / Slides<input type="file" multiple id="media-upload-files" /></label>
      </div>
    </div>

    <div class="card">
      <div class="card__head"><h3>Uploaded Images (${images.length})</h3></div>
      ${images.length ? `<div class="media-grid">${images.map((i) => renderCard(i, true)).join('')}</div>` : '<p class="hint">No uploaded images yet.</p>'}
    </div>

    <div class="card">
      <div class="card__head"><h3>Uploaded Documents &amp; Slides (${files.length})</h3></div>
      ${files.length ? `<div class="media-grid">${files.map((f) => renderCard(f, false)).join('')}</div>` : '<p class="hint">No uploaded documents yet.</p>'}
    </div>
  `;

  const handleUpload = async (inputEl, folder) => {
    const selected = Array.from(inputEl.files || []);
    if (!selected.length) return;
    try {
      for (const file of selected) {
        await uploadFile(file, folder);
      }
      state.media = await api('/api/media');
      renderMedia();
      showToast(`Uploaded ${selected.length} file${selected.length === 1 ? '' : 's'}.`);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  document.getElementById('media-upload-images').addEventListener('change', (e) => handleUpload(e.target, 'images'));
  document.getElementById('media-upload-files').addEventListener('change', (e) => handleUpload(e.target, 'files'));

  workspace.querySelectorAll('[data-copy-url]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigator.clipboard?.writeText(btn.dataset.copyUrl).then(() => showToast('URL copied to clipboard'));
    });
  });

  workspace.querySelectorAll('[data-del-media]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm(`Delete ${btn.dataset.delMedia}?`)) return;
      try {
        await api('/api/media', { method: 'DELETE', body: JSON.stringify({ url: btn.dataset.delMedia }) });
        state.media = await api('/api/media');
        await refreshGitStatus();
        renderMedia();
        showToast('File deleted');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}

/* ---------- COLLECTION EDITORS ---------- */
const COLLECTION_META = {
  blog: {
    label: 'Blog Posts',
    desc: 'Write Distill-style technical essays with KaTeX math, <Sidenote>, and images.',
    itemTitle: (i) => i.data.title || i.slug,
    itemMeta: (i) => `${i.data.date || ''} ${i.data.draft ? '· DRAFT' : ''}`,
    defaultData: () => ({
      title: '',
      description: '',
      date: new Date().toISOString().slice(0, 10),
      tags: [],
      author: state.profile?.name || 'Raihan Kabir',
      affiliation: 'CS & Math Lecturer · MSc Candidate',
      readingTime: '6 min read',
      featured: false,
      draft: false,
      citation: '',
    }),
  },
  publications: {
    label: 'Publications',
    desc: 'Manage published papers, preprints under review, upcoming manuscripts, PDFs, and BibTeX.',
    itemTitle: (i) => i.data.title || i.slug,
    itemMeta: (i) => `${i.data.year || ''} · ${i.data.status || ''}`,
    defaultData: () => ({
      title: '',
      authors: ['Raihan Kabir'],
      venue: '',
      venueShort: '',
      year: new Date().getFullYear(),
      status: 'published',
      selected: false,
      abstract: '',
      bibtex: '',
      pdf: '',
      code: '',
      arxiv: '',
      doi: '',
      slides: '',
      tags: [],
    }),
  },
  courses: {
    label: 'Teaching (~rkr)',
    desc: 'Manage MIT OpenCourseWare-style course pages, lectures, slides, notes, and problem sets.',
    itemTitle: (i) => `${i.data.code || ''} ${i.data.title || i.slug}`.trim(),
    itemMeta: (i) => `${i.data.term || ''} · ${i.data.status || ''}`,
    defaultData: () => ({
      code: '',
      title: '',
      term: 'Fall 2026',
      level: 'Undergraduate',
      status: 'current',
      summary: '',
      schedule: '',
      room: '',
      officeHours: 'Sun & Tue, 2:00 PM – 4:00 PM',
      ta: '',
      prerequisites: '',
      announcements: [],
      grading: [],
      lectures: [],
      assignments: [],
      resources: [],
    }),
  },
  projects: {
    label: 'Projects',
    desc: 'Manage paco.me-style developer projects, tools, and experiments.',
    itemTitle: (i) => i.data.title || i.slug,
    itemMeta: (i) => `${i.data.category || ''} · ${i.data.year || ''}`,
    defaultData: () => ({
      title: '',
      summary: '',
      category: 'project',
      year: String(new Date().getFullYear()),
      stack: [],
      repo: 'https://github.com/raihan-k0bir',
      demo: '',
      status: 'active',
      featured: false,
      order: 10,
    }),
  },
  events: {
    label: 'Events & Gallery',
    desc: 'Post conferences, workshops, seminars, upload multiple photos, and edit captions.',
    itemTitle: (i) => i.data.title || i.slug,
    itemMeta: (i) => `${i.data.date || ''} · ${i.data.category || ''}`,
    defaultData: () => ({
      title: '',
      date: new Date().toISOString().slice(0, 10),
      location: '',
      category: 'Seminar',
      description: '',
      coverImage: '',
      photos: [],
    }),
  },
  milestones: {
    label: 'Milestones & Awards',
    desc: 'Log awards, appointments, talks, achievements, and homepage news.',
    itemTitle: (i) => i.data.title || i.slug,
    itemMeta: (i) => `${i.data.date || ''} · ${i.data.category || ''}`,
    defaultData: () => ({
      title: '',
      date: new Date().toISOString().slice(0, 10),
      category: 'Milestone',
      organization: '',
      summary: '',
      link: '',
      pinned: false,
    }),
  },
};

function renderCollection(name) {
  const meta = COLLECTION_META[name];
  const items = state.collections[name] || [];
  const current = state.isNew
    ? { slug: '', data: meta.defaultData(), body: '' }
    : items.find((i) => i.slug === state.selectedSlug) || { slug: '', data: meta.defaultData(), body: '' };

  workspace.innerHTML = `
    <div class="section-head">
      <div>
        <h1>${esc(meta.label)}</h1>
        <p>${esc(meta.desc)}</p>
      </div>
      <button type="button" class="btn btn-primary" id="btn-new-entry">+ New ${esc(meta.label.replace(/s$/, ''))}</button>
    </div>

    <div class="split">
      <div class="list-panel">
        <div class="list-panel__head">
          <span>${items.length} entr${items.length === 1 ? 'y' : 'ies'}</span>
          <span>src/content/${name}/</span>
        </div>
        <div class="entry-list">
          ${items
            .map(
              (item) => `
            <button type="button" class="entry-item ${!state.isNew && item.slug === current.slug ? 'is-active' : ''}" data-select-slug="${esc(item.slug)}">
              <span class="entry-item__title">${esc(meta.itemTitle(item))}</span>
              <span class="entry-item__meta">${esc(meta.itemMeta(item))}</span>
            </button>`
            )
            .join('') || '<div class="loading">No entries yet.</div>'}
        </div>
      </div>

      <div id="entry-editor-container"></div>
    </div>
  `;

  document.getElementById('btn-new-entry').addEventListener('click', () => {
    state.isNew = true;
    state.selectedSlug = null;
    renderCollection(name);
  });

  workspace.querySelectorAll('[data-select-slug]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.isNew = false;
      state.selectedSlug = btn.dataset.selectSlug;
      renderCollection(name);
    });
  });

  const editorContainer = document.getElementById('entry-editor-container');
  const working = structuredClone(current);
  renderEntryEditor(editorContainer, name, working, current.slug);
}

function renderEntryEditor(container, name, entry, originalSlug) {
  const d = entry.data;
  const headerHtml = `
    <div class="card__head">
      <h3>${state.isNew ? 'Create New Entry' : `Editing: ${esc(originalSlug)}`}</h3>
      <div class="card__actions">
        ${!state.isNew ? `<button type="button" class="btn btn-danger btn-sm" id="btn-delete-entry">Delete</button>` : ''}
        <button type="button" class="btn btn-primary" id="btn-save-entry">Save Entry</button>
      </div>
    </div>
  `;

  let fieldsHtml = '';

  if (name === 'blog') {
    fieldsHtml = `
      <div class="form-grid">
        <label class="field full"><span>Title</span><input type="text" id="f-title" value="${esc(d.title)}" /></label>
        <label class="field"><span>Slug (URL name)</span><input type="text" id="f-slug" value="${esc(entry.slug)}" placeholder="auto-from-title" /></label>
        <label class="field"><span>Date</span><input type="date" id="f-date" value="${esc(d.date)}" /></label>
        <label class="field full"><span>Description</span><textarea id="f-description">${esc(d.description)}</textarea></label>
        <label class="field"><span>Tags (comma-separated)</span><input type="text" id="f-tags" value="${esc((d.tags || []).join(', '))}" /></label>
        <label class="field"><span>Reading Time</span><input type="text" id="f-readingTime" value="${esc(d.readingTime)}" /></label>
        <label class="field"><span>Author</span><input type="text" id="f-author" value="${esc(d.author)}" /></label>
        <label class="field"><span>Affiliation</span><input type="text" id="f-affiliation" value="${esc(d.affiliation)}" /></label>
        <div class="field full" style="flex-direction:row;gap:1.5rem">
          <label class="field-check"><input type="checkbox" id="f-featured" ${d.featured ? 'checked' : ''} /> Featured</label>
          <label class="field-check"><input type="checkbox" id="f-draft" ${d.draft ? 'checked' : ''} /> Draft (hidden on live site)</label>
        </div>
        <label class="field full"><span>Custom BibTeX Citation (optional)</span><textarea id="f-citation" class="code-area" style="min-height:90px">${esc(d.citation)}</textarea></label>
        <div class="field full">
          <span>Article Body (Markdown / MDX with KaTeX math)</span>
          <div class="toolbar">
            <button type="button" class="btn btn-outline btn-sm" id="ins-sidenote">+ Sidenote</button>
            <button type="button" class="btn btn-outline btn-sm" id="ins-math">+ Math Block</button>
            <label class="btn btn-outline btn-sm file-btn">+ Upload &amp; Insert Image<input type="file" accept="image/*" id="ins-image-file" /></label>
          </div>
          <textarea id="f-body" class="code-area" style="min-height:320px">${esc(entry.body)}</textarea>
        </div>
      </div>`;
  } else if (name === 'publications') {
    fieldsHtml = `
      <div class="form-grid">
        <label class="field full"><span>Paper Title</span><input type="text" id="f-title" value="${esc(d.title)}" /></label>
        <label class="field"><span>Slug</span><input type="text" id="f-slug" value="${esc(entry.slug)}" placeholder="2026-my-paper" /></label>
        <label class="field"><span>Year</span><input type="number" id="f-year" value="${esc(d.year)}" /></label>
        <label class="field"><span>Status</span>
          <select id="f-status">
            ${['published', 'under-review', 'preprint', 'in-progress']
              .map((s) => `<option value="${s}" ${d.status === s ? 'selected' : ''}>${s}</option>`)
              .join('')}
          </select>
        </label>
        <label class="field"><span>Short Venue Badge</span><input type="text" id="f-venueShort" value="${esc(d.venueShort)}" placeholder="NeurIPS 2026" /></label>
        <label class="field full"><span>Full Venue</span><input type="text" id="f-venue" value="${esc(d.venue)}" /></label>
        <label class="field full"><span>Authors (comma-separated)</span><input type="text" id="f-authors" value="${esc((d.authors || []).join(', '))}" /></label>
        <label class="field full"><span>Abstract</span><textarea id="f-abstract" style="min-height:110px">${esc(d.abstract)}</textarea></label>
        <label class="field full"><span>BibTeX</span><textarea id="f-bibtex" class="code-area" style="min-height:120px">${esc(d.bibtex)}</textarea></label>
        <div class="field">
          <span>PDF URL / File</span>
          <div class="input-with-upload">
            <input type="text" id="f-pdf" value="${esc(d.pdf)}" />
            <label class="btn btn-outline btn-sm file-btn">Upload PDF<input type="file" accept=".pdf" id="up-pub-pdf" /></label>
          </div>
        </div>
        <div class="field">
          <span>Slides URL / File</span>
          <div class="input-with-upload">
            <input type="text" id="f-slides" value="${esc(d.slides)}" />
            <label class="btn btn-outline btn-sm file-btn">Upload<input type="file" id="up-pub-slides" /></label>
          </div>
        </div>
        <label class="field"><span>Code URL</span><input type="text" id="f-code" value="${esc(d.code)}" /></label>
        <label class="field"><span>arXiv URL</span><input type="text" id="f-arxiv" value="${esc(d.arxiv)}" /></label>
        <label class="field"><span>DOI URL</span><input type="text" id="f-doi" value="${esc(d.doi)}" /></label>
        <label class="field"><span>Tags (comma-separated)</span><input type="text" id="f-tags" value="${esc((d.tags || []).join(', '))}" /></label>
        <div class="field full"><label class="field-check"><input type="checkbox" id="f-selected" ${d.selected ? 'checked' : ''} /> Show in Selected Publications on homepage</label></div>
        <label class="field full"><span>Extra Notes (Markdown)</span><textarea id="f-body" class="code-area" style="min-height:90px">${esc(entry.body)}</textarea></label>
      </div>`;
  } else if (name === 'projects') {
    fieldsHtml = `
      <div class="form-grid">
        <label class="field"><span>Title</span><input type="text" id="f-title" value="${esc(d.title)}" /></label>
        <label class="field"><span>Slug</span><input type="text" id="f-slug" value="${esc(entry.slug)}" /></label>
        <label class="field full"><span>One-line Summary</span><input type="text" id="f-summary" value="${esc(d.summary)}" /></label>
        <label class="field"><span>Category</span>
          <select id="f-category">
            ${['building', 'project', 'experiment']
              .map((c) => `<option value="${c}" ${d.category === c ? 'selected' : ''}>${c}</option>`)
              .join('')}
          </select>
        </label>
        <label class="field"><span>Status</span>
          <select id="f-status">
            ${['active', 'maintained', 'archived']
              .map((s) => `<option value="${s}" ${d.status === s ? 'selected' : ''}>${s}</option>`)
              .join('')}
          </select>
        </label>
        <label class="field"><span>Year</span><input type="text" id="f-year" value="${esc(d.year)}" /></label>
        <label class="field"><span>Sort Order (lower = first)</span><input type="number" id="f-order" value="${esc(d.order)}" /></label>
        <label class="field"><span>Repository URL</span><input type="text" id="f-repo" value="${esc(d.repo)}" /></label>
        <label class="field"><span>Demo / Live URL</span><input type="text" id="f-demo" value="${esc(d.demo)}" /></label>
        <label class="field full"><span>Tech Stack (comma-separated)</span><input type="text" id="f-stack" value="${esc((d.stack || []).join(', '))}" /></label>
        <div class="field full"><label class="field-check"><input type="checkbox" id="f-featured" ${d.featured ? 'checked' : ''} /> Feature on homepage</label></div>
        <label class="field full"><span>Notes (Markdown)</span><textarea id="f-body" class="code-area" style="min-height:100px">${esc(entry.body)}</textarea></label>
      </div>`;
  } else if (name === 'milestones') {
    fieldsHtml = `
      <div class="form-grid">
        <label class="field full"><span>Title</span><input type="text" id="f-title" value="${esc(d.title)}" /></label>
        <label class="field"><span>Slug</span><input type="text" id="f-slug" value="${esc(entry.slug)}" /></label>
        <label class="field"><span>Date</span><input type="date" id="f-date" value="${esc(d.date)}" /></label>
        <label class="field"><span>Category</span>
          <select id="f-category">
            ${['Milestone', 'Award', 'Achievement', 'Appointment', 'Talk']
              .map((c) => `<option value="${c}" ${d.category === c ? 'selected' : ''}>${c}</option>`)
              .join('')}
          </select>
        </label>
        <label class="field"><span>Organization</span><input type="text" id="f-organization" value="${esc(d.organization)}" /></label>
        <label class="field full"><span>Summary</span><textarea id="f-summary">${esc(d.summary)}</textarea></label>
        <label class="field full"><span>Link (optional, e.g. /research or https://...)</span><input type="text" id="f-link" value="${esc(d.link)}" /></label>
        <div class="field full"><label class="field-check"><input type="checkbox" id="f-pinned" ${d.pinned ? 'checked' : ''} /> Pin to Homepage News feed</label></div>
        <label class="field full"><span>Extra Details</span><textarea id="f-body" class="code-area" style="min-height:100px">${esc(entry.body)}</textarea></label>
      </div>`;
  } else if (name === 'events') {
    fieldsHtml = `
      <div class="form-grid">
        <label class="field full"><span>Event Title</span><input type="text" id="f-title" value="${esc(d.title)}" /></label>
        <label class="field"><span>Slug</span><input type="text" id="f-slug" value="${esc(entry.slug)}" /></label>
        <label class="field"><span>Date</span><input type="date" id="f-date" value="${esc(d.date)}" /></label>
        <label class="field"><span>Location</span><input type="text" id="f-location" value="${esc(d.location)}" /></label>
        <label class="field"><span>Category</span>
          <select id="f-category">
            ${['Conference', 'Workshop', 'Seminar', 'Teaching', 'Award', 'Community']
              .map((c) => `<option value="${c}" ${d.category === c ? 'selected' : ''}>${c}</option>`)
              .join('')}
          </select>
        </label>
        <label class="field full"><span>Description</span><textarea id="f-description">${esc(d.description)}</textarea></label>
        <div class="field full">
          <span>Cover Image</span>
          <div class="input-with-upload">
            <input type="text" id="f-coverImage" value="${esc(d.coverImage)}" />
            <label class="btn btn-outline btn-sm file-btn">Upload Cover<input type="file" accept="image/*" id="up-ev-cover" /></label>
          </div>
          ${d.coverImage ? `<img class="thumb-preview" id="ev-cover-preview" src="${esc(previewUrl(d.coverImage))}" alt="Cover preview" />` : `<img class="thumb-preview" id="ev-cover-preview" style="display:none" alt="Cover preview" />`}
        </div>
        <div class="field full">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <span>Event Photos &amp; Captions</span>
            <label class="btn btn-primary btn-sm file-btn">+ Upload Multiple Photos<input type="file" accept="image/*" multiple id="up-ev-photos" /></label>
          </div>
          <div class="photo-grid" id="ev-photos-grid"></div>
        </div>
        <label class="field full"><span>Extended Notes</span><textarea id="f-body" class="code-area" style="min-height:100px">${esc(entry.body)}</textarea></label>
      </div>`;
  } else if (name === 'courses') {
    fieldsHtml = `
      <div class="form-grid">
        <label class="field"><span>Course Code</span><input type="text" id="f-code" value="${esc(d.code)}" placeholder="CSE 310" /></label>
        <label class="field"><span>Slug (URL: /~rkr/&lt;slug&gt;)</span><input type="text" id="f-slug" value="${esc(entry.slug)}" placeholder="cse-310" /></label>
        <label class="field full"><span>Course Title</span><input type="text" id="f-title" value="${esc(d.title)}" /></label>
        <label class="field"><span>Term</span><input type="text" id="f-term" value="${esc(d.term)}" placeholder="Fall 2026" /></label>
        <label class="field"><span>Level</span>
          <select id="f-level">
            ${['Undergraduate', 'Graduate', 'Lab'].map((l) => `<option value="${l}" ${d.level === l ? 'selected' : ''}>${l}</option>`).join('')}
          </select>
        </label>
        <label class="field"><span>Status</span>
          <select id="f-status">
            ${['current', 'upcoming', 'past'].map((s) => `<option value="${s}" ${d.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </label>
        <label class="field"><span>Room</span><input type="text" id="f-room" value="${esc(d.room)}" /></label>
        <label class="field full"><span>Summary</span><textarea id="f-summary">${esc(d.summary)}</textarea></label>
        <label class="field"><span>Class Schedule</span><input type="text" id="f-schedule" value="${esc(d.schedule)}" /></label>
        <label class="field"><span>Office Hours</span><input type="text" id="f-officeHours" value="${esc(d.officeHours)}" /></label>
        <label class="field"><span>TA / Grader</span><input type="text" id="f-ta" value="${esc(d.ta)}" /></label>
        <label class="field"><span>Prerequisites</span><input type="text" id="f-prerequisites" value="${esc(d.prerequisites)}" /></label>
        <label class="field full"><span>Syllabus &amp; Policies (Markdown)</span><textarea id="f-body" class="code-area" style="min-height:150px">${esc(entry.body)}</textarea></label>
      </div>
      <div class="card" style="margin-top:1rem">
        <div class="card__head"><h3>Announcements</h3><button type="button" class="btn btn-outline btn-sm" data-c-add="announcements">+ Add</button></div>
        <div class="sublist" id="c-announcements"></div>
      </div>
      <div class="card">
        <div class="card__head"><h3>Grading Breakdown</h3><button type="button" class="btn btn-outline btn-sm" data-c-add="grading">+ Add</button></div>
        <div class="sublist" id="c-grading"></div>
      </div>
      <div class="card">
        <div class="card__head"><h3>Lecture Schedule (Upload Slides / Notes per Week)</h3><button type="button" class="btn btn-outline btn-sm" data-c-add="lectures">+ Add Lecture</button></div>
        <div class="sublist" id="c-lectures"></div>
      </div>
      <div class="card">
        <div class="card__head"><h3>Assignments &amp; Problem Sets</h3><button type="button" class="btn btn-outline btn-sm" data-c-add="assignments">+ Add Assignment</button></div>
        <div class="sublist" id="c-assignments"></div>
      </div>
      <div class="card">
        <div class="card__head"><h3>Textbooks &amp; Resources</h3><button type="button" class="btn btn-outline btn-sm" data-c-add="resources">+ Add Resource</button></div>
        <div class="sublist" id="c-resources"></div>
      </div>`;
  }

  container.innerHTML = `<div class="card">${headerHtml}${fieldsHtml}</div>`;

  // Wire blog quick inserts
  if (name === 'blog') {
    const bodyEl = document.getElementById('f-body');
    const insertText = (snippet) => {
      const start = bodyEl.selectionStart ?? bodyEl.value.length;
      const end = bodyEl.selectionEnd ?? start;
      bodyEl.value = bodyEl.value.slice(0, start) + snippet + bodyEl.value.slice(end);
      bodyEl.focus();
    };
    document.getElementById('ins-sidenote').onclick = () => {
      if (!bodyEl.value.includes("import Sidenote from '../../components/Sidenote.astro'")) {
        bodyEl.value = `import Sidenote from '../../components/Sidenote.astro';\n\n` + bodyEl.value;
      }
      insertText(`\n<Sidenote label="Note">\n  Write your margin note here.\n</Sidenote>\n`);
    };
    document.getElementById('ins-math').onclick = () => insertText(`\n$$\nE = mc^2\n$$\n`);
    document.getElementById('ins-image-file').onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const url = await uploadFile(file, 'images');
        insertText(`\n![${file.name.replace(/\.[^.]+$/, '')}](${url})\n`);
        showToast('Image uploaded and inserted!');
      } catch (err) {
        showToast(err.message, true);
      }
    };
  }

  // Wire publication PDF/slides uploads
  if (name === 'publications') {
    document.getElementById('up-pub-pdf').onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        document.getElementById('f-pdf').value = await uploadFile(file, 'files');
        showToast('Paper PDF uploaded!');
      } catch (err) {
        showToast(err.message, true);
      }
    };
    document.getElementById('up-pub-slides').onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        document.getElementById('f-slides').value = await uploadFile(file, 'files');
        showToast('Slides uploaded!');
      } catch (err) {
        showToast(err.message, true);
      }
    };
  }

  // Wire event gallery uploads
  if (name === 'events') {
    d.photos = d.photos || [];
    const renderPhotos = () => {
      const grid = document.getElementById('ev-photos-grid');
      grid.innerHTML = d.photos
        .map(
          (ph, i) => `
        <div class="photo-card">
          <img src="${esc(previewUrl(ph.src))}" alt="${esc(ph.caption)}" />
          <div class="photo-card__body">
            <input type="text" placeholder="Caption…" value="${esc(ph.caption)}" data-ev-cap="${i}" />
            <div style="display:flex;justify-content:space-between;gap:0.4rem">
              <button type="button" class="btn btn-outline btn-sm" data-ev-cover="${i}">Set Cover</button>
              <button type="button" class="btn btn-danger btn-sm" data-ev-rm="${i}">Remove</button>
            </div>
          </div>
        </div>`
        )
        .join('') || '<p class="hint">No photos yet — upload one or more images above.</p>';

      grid.querySelectorAll('[data-ev-cap]').forEach((inp) => {
        inp.oninput = () => (d.photos[Number(inp.dataset.evCap)].caption = inp.value);
      });
      grid.querySelectorAll('[data-ev-cover]').forEach((btn) => {
        btn.onclick = () => {
          const src = d.photos[Number(btn.dataset.evCover)].src;
          document.getElementById('f-coverImage').value = src;
          const prev = document.getElementById('ev-cover-preview');
          prev.src = previewUrl(src);
          prev.style.display = 'block';
          showToast('Cover image updated');
        };
      });
      grid.querySelectorAll('[data-ev-rm]').forEach((btn) => {
        btn.onclick = () => {
          d.photos.splice(Number(btn.dataset.evRm), 1);
          renderPhotos();
        };
      });
    };
    renderPhotos();

    document.getElementById('up-ev-cover').onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const url = await uploadFile(file, 'images');
        document.getElementById('f-coverImage').value = url;
        const prev = document.getElementById('ev-cover-preview');
        prev.src = previewUrl(url);
        prev.style.display = 'block';
        showToast('Cover image uploaded!');
      } catch (err) {
        showToast(err.message, true);
      }
    };

    document.getElementById('up-ev-photos').onchange = async (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      try {
        for (const file of files) {
          const url = await uploadFile(file, 'images');
          d.photos.push({ src: url, caption: '' });
          if (!document.getElementById('f-coverImage').value) {
            document.getElementById('f-coverImage').value = url;
            const prev = document.getElementById('ev-cover-preview');
            prev.src = previewUrl(url);
            prev.style.display = 'block';
          }
        }
        renderPhotos();
        showToast(`Added ${files.length} photo${files.length === 1 ? '' : 's'}!`);
      } catch (err) {
        showToast(err.message, true);
      }
    };
  }

  // Wire course dynamic sublists
  if (name === 'courses') {
    for (const k of ['announcements', 'grading', 'lectures', 'assignments', 'resources']) {
      d[k] = d[k] || [];
    }
    const renderCourseLists = () => {
      document.getElementById('c-announcements').innerHTML = d.announcements
        .map(
          (a, i) => `
        <div class="subitem">
          <div class="subitem__head"><span>Announcement #${i + 1}</span><button type="button" class="btn btn-danger btn-sm" data-c-rm="announcements:${i}">Remove</button></div>
          <div class="subitem__row">
            <label class="field"><span>Date</span><input type="text" data-c-bind="announcements.${i}.date" value="${esc(a.date)}" /></label>
            <label class="field"><span>Text</span><input type="text" data-c-bind="announcements.${i}.text" value="${esc(a.text)}" /></label>
          </div>
        </div>`
        )
        .join('');

      document.getElementById('c-grading').innerHTML = d.grading
        .map(
          (g, i) => `
        <div class="subitem">
          <div class="subitem__head"><span>Component #${i + 1}</span><button type="button" class="btn btn-danger btn-sm" data-c-rm="grading:${i}">Remove</button></div>
          <div class="subitem__row">
            <label class="field"><span>Component</span><input type="text" data-c-bind="grading.${i}.component" value="${esc(g.component)}" /></label>
            <label class="field"><span>Weight</span><input type="text" data-c-bind="grading.${i}.weight" value="${esc(g.weight)}" /></label>
            <label class="field"><span>Notes</span><input type="text" data-c-bind="grading.${i}.notes" value="${esc(g.notes)}" /></label>
          </div>
        </div>`
        )
        .join('');

      document.getElementById('c-lectures').innerHTML = d.lectures
        .map(
          (l, i) => `
        <div class="subitem">
          <div class="subitem__head"><span>Lecture #${i + 1}</span><button type="button" class="btn btn-danger btn-sm" data-c-rm="lectures:${i}">Remove</button></div>
          <div class="subitem__row">
            <label class="field"><span>Week</span><input type="text" data-c-bind="lectures.${i}.week" value="${esc(l.week)}" /></label>
            <label class="field"><span>Date</span><input type="text" data-c-bind="lectures.${i}.date" value="${esc(l.date)}" /></label>
            <label class="field"><span>Reading</span><input type="text" data-c-bind="lectures.${i}.reading" value="${esc(l.reading)}" /></label>
          </div>
          <label class="field"><span>Topic</span><input type="text" data-c-bind="lectures.${i}.topic" value="${esc(l.topic)}" /></label>
          <div class="subitem__row">
            <div class="field">
              <span>Slides</span>
              <div class="input-with-upload">
                <input type="text" data-c-bind="lectures.${i}.slides" value="${esc(l.slides)}" />
                <label class="btn btn-outline btn-sm file-btn">Upload<input type="file" data-c-upload="lectures.${i}.slides" /></label>
              </div>
            </div>
            <div class="field">
              <span>Notes</span>
              <div class="input-with-upload">
                <input type="text" data-c-bind="lectures.${i}.notes" value="${esc(l.notes)}" />
                <label class="btn btn-outline btn-sm file-btn">Upload<input type="file" data-c-upload="lectures.${i}.notes" /></label>
              </div>
            </div>
            <label class="field"><span>Code URL</span><input type="text" data-c-bind="lectures.${i}.code" value="${esc(l.code)}" /></label>
          </div>
        </div>`
        )
        .join('');

      document.getElementById('c-assignments').innerHTML = d.assignments
        .map(
          (a, i) => `
        <div class="subitem">
          <div class="subitem__head"><span>Assignment #${i + 1}</span><button type="button" class="btn btn-danger btn-sm" data-c-rm="assignments:${i}">Remove</button></div>
          <div class="subitem__row">
            <label class="field"><span>Title</span><input type="text" data-c-bind="assignments.${i}.title" value="${esc(a.title)}" /></label>
            <label class="field"><span>Released</span><input type="text" data-c-bind="assignments.${i}.released" value="${esc(a.released)}" /></label>
            <label class="field"><span>Due</span><input type="text" data-c-bind="assignments.${i}.due" value="${esc(a.due)}" /></label>
          </div>
          <div class="subitem__row">
            <div class="field">
              <span>Handout</span>
              <div class="input-with-upload">
                <input type="text" data-c-bind="assignments.${i}.link" value="${esc(a.link)}" />
                <label class="btn btn-outline btn-sm file-btn">Upload<input type="file" data-c-upload="assignments.${i}.link" /></label>
              </div>
            </div>
            <div class="field">
              <span>Solutions</span>
              <div class="input-with-upload">
                <input type="text" data-c-bind="assignments.${i}.solutions" value="${esc(a.solutions)}" />
                <label class="btn btn-outline btn-sm file-btn">Upload<input type="file" data-c-upload="assignments.${i}.solutions" /></label>
              </div>
            </div>
          </div>
        </div>`
        )
        .join('');

      document.getElementById('c-resources').innerHTML = d.resources
        .map(
          (r, i) => `
        <div class="subitem">
          <div class="subitem__head"><span>Resource #${i + 1}</span><button type="button" class="btn btn-danger btn-sm" data-c-rm="resources:${i}">Remove</button></div>
          <div class="subitem__row">
            <label class="field"><span>Type</span><input type="text" data-c-bind="resources.${i}.type" value="${esc(r.type)}" placeholder="Textbook" /></label>
            <label class="field"><span>Title</span><input type="text" data-c-bind="resources.${i}.title" value="${esc(r.title)}" /></label>
            <label class="field"><span>URL</span><input type="text" data-c-bind="resources.${i}.url" value="${esc(r.url)}" /></label>
          </div>
          <label class="field"><span>Description</span><input type="text" data-c-bind="resources.${i}.description" value="${esc(r.description)}" /></label>
        </div>`
        )
        .join('');

      container.querySelectorAll('[data-c-bind]').forEach((inp) => {
        inp.oninput = () => {
          const [k, idx, f] = inp.dataset.cBind.split('.');
          d[k][Number(idx)][f] = inp.value;
        };
      });
      container.querySelectorAll('[data-c-rm]').forEach((btn) => {
        btn.onclick = () => {
          const [k, idx] = btn.dataset.cRm.split(':');
          d[k].splice(Number(idx), 1);
          renderCourseLists();
        };
      });
      container.querySelectorAll('[data-c-upload]').forEach((inp) => {
        inp.onchange = async () => {
          const file = inp.files?.[0];
          if (!file) return;
          try {
            const url = await uploadFile(file, 'files');
            const [k, idx, f] = inp.dataset.cUpload.split('.');
            d[k][Number(idx)][f] = url;
            renderCourseLists();
            showToast('Course file uploaded!');
          } catch (err) {
            showToast(err.message, true);
          }
        };
      });
    };

    renderCourseLists();

    container.querySelectorAll('[data-c-add]').forEach((btn) => {
      btn.onclick = () => {
        const k = btn.dataset.cAdd;
        if (k === 'announcements') d.announcements.push({ date: '', text: '' });
        if (k === 'grading') d.grading.push({ component: '', weight: '', notes: '' });
        if (k === 'lectures') d.lectures.push({ week: `Week ${d.lectures.length + 1}`, date: '', topic: '', reading: '', slides: '', notes: '', code: '' });
        if (k === 'assignments') d.assignments.push({ title: '', released: '', due: '', link: '', solutions: '' });
        if (k === 'resources') d.resources.push({ type: 'Textbook', title: '', description: '', url: '' });
        renderCourseLists();
      };
    });
  }

  // Delete entry
  const delBtn = document.getElementById('btn-delete-entry');
  if (delBtn) {
    delBtn.onclick = async () => {
      if (!confirm(`Permanently delete ${originalSlug}?`)) return;
      try {
        await api(`/api/collections/${name}/${originalSlug}`, { method: 'DELETE' });
        await refreshGitStatus();
        showToast(`Deleted ${originalSlug}`);
        navigate(name);
      } catch (err) {
        showToast(err.message, true);
      }
    };
  }

  // Save entry
  document.getElementById('btn-save-entry').onclick = async () => {
    const val = (id) => document.getElementById(id)?.value ?? '';
    const checked = (id) => Boolean(document.getElementById(id)?.checked);
    const csv = (id) => val(id).split(',').map((s) => s.trim()).filter(Boolean);

    let outData = {};
    if (name === 'blog') {
      outData = {
        title: val('f-title'),
        description: val('f-description'),
        date: val('f-date'),
        tags: csv('f-tags'),
        author: val('f-author'),
        affiliation: val('f-affiliation'),
        readingTime: val('f-readingTime'),
        featured: checked('f-featured'),
        draft: checked('f-draft'),
        citation: val('f-citation'),
      };
    } else if (name === 'publications') {
      outData = {
        title: val('f-title'),
        authors: csv('f-authors'),
        venue: val('f-venue'),
        venueShort: val('f-venueShort'),
        year: Number(val('f-year')),
        status: val('f-status'),
        selected: checked('f-selected'),
        abstract: val('f-abstract'),
        bibtex: val('f-bibtex'),
        pdf: val('f-pdf'),
        code: val('f-code'),
        arxiv: val('f-arxiv'),
        doi: val('f-doi'),
        slides: val('f-slides'),
        tags: csv('f-tags'),
      };
    } else if (name === 'projects') {
      outData = {
        title: val('f-title'),
        summary: val('f-summary'),
        category: val('f-category'),
        year: val('f-year'),
        stack: csv('f-stack'),
        repo: val('f-repo'),
        demo: val('f-demo'),
        status: val('f-status'),
        featured: checked('f-featured'),
        order: Number(val('f-order') || 100),
      };
    } else if (name === 'milestones') {
      outData = {
        title: val('f-title'),
        date: val('f-date'),
        category: val('f-category'),
        organization: val('f-organization'),
        summary: val('f-summary'),
        link: val('f-link'),
        pinned: checked('f-pinned'),
      };
    } else if (name === 'events') {
      outData = {
        title: val('f-title'),
        date: val('f-date'),
        location: val('f-location'),
        category: val('f-category'),
        description: val('f-description'),
        coverImage: val('f-coverImage') || d.photos?.[0]?.src || '',
        photos: d.photos || [],
      };
    } else if (name === 'courses') {
      outData = {
        code: val('f-code'),
        title: val('f-title'),
        term: val('f-term'),
        level: val('f-level'),
        status: val('f-status'),
        summary: val('f-summary'),
        schedule: val('f-schedule'),
        room: val('f-room'),
        officeHours: val('f-officeHours'),
        ta: val('f-ta'),
        prerequisites: val('f-prerequisites'),
        announcements: d.announcements || [],
        grading: d.grading || [],
        lectures: d.lectures || [],
        assignments: d.assignments || [],
        resources: d.resources || [],
      };
    }

    const rawSlug = val('f-slug').trim() || slugify(name === 'courses' ? outData.code : outData.title);
    const bodyText = val('f-body');

    try {
      const saved = await api(`/api/collections/${name}`, {
        method: 'POST',
        body: JSON.stringify({
          slug: rawSlug,
          originalSlug: state.isNew ? null : originalSlug,
          data: outData,
          body: bodyText,
        }),
      });
      state.isNew = false;
      state.selectedSlug = saved.slug;
      await loadCollection(name);
      await refreshGitStatus();
      renderCollection(name);
      showToast(`Saved ${saved.slug}!`);
    } catch (err) {
      showToast(err.message, true);
    }
  };
}

/* ---------- PUBLISH & BUILD MODALS ---------- */
const publishModal = document.getElementById('publish-modal');
const publishOutput = document.getElementById('publish-output');
const buildModal = document.getElementById('build-modal');
const buildOutput = document.getElementById('build-output');

document.getElementById('btn-open-publish').addEventListener('click', async () => {
  await refreshGitStatus();
  const s = state.gitStatus;
  document.getElementById('modal-remote').textContent = s?.remote || 'origin';
  const filesEl = document.getElementById('modal-changed-files');
  if (s?.files?.length) {
    filesEl.innerHTML = s.files.map((f) => `<div><strong>${esc(f.code)}</strong> ${esc(f.path)}</div>`).join('');
  } else {
    filesEl.innerHTML = '<div>No uncommitted changes detected.</div>';
  }
  publishOutput.hidden = true;
  publishOutput.textContent = '';
  document.getElementById('commit-message-input').value = `content: update website (${new Date().toISOString().slice(0, 10)})`;
  publishModal.hidden = false;
});

document.querySelectorAll('[data-close-modal]').forEach((el) => {
  el.addEventListener('click', () => (publishModal.hidden = true));
});

document.querySelectorAll('[data-close-build]').forEach((el) => {
  el.addEventListener('click', () => (buildModal.hidden = true));
});

document.getElementById('btn-run-publish').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  btn.textContent = 'Pushing…';
  publishOutput.hidden = false;
  publishOutput.textContent = 'Running git add, commit, and push…';
  try {
    const res = await api('/api/git/publish', {
      method: 'POST',
      body: JSON.stringify({ message: document.getElementById('commit-message-input').value }),
    });
    publishOutput.textContent = res.output;
    await refreshGitStatus();
    showToast('Committed and pushed to GitHub!');
  } catch (err) {
    publishOutput.textContent = err.message;
    showToast('Publish failed — check output', true);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Commit & Push Now';
  }
});

document.getElementById('btn-verify-build').addEventListener('click', async () => {
  buildModal.hidden = false;
  buildOutput.textContent = 'Running npm run build…';
  document.getElementById('build-modal-title').textContent = 'Build Verification';
  try {
    const res = await api('/api/build', { method: 'POST' });
    document.getElementById('build-modal-title').textContent = 'Build Succeeded';
    buildOutput.textContent = res.output;
    showToast('Astro build succeeded!');
  } catch (err) {
    document.getElementById('build-modal-title').textContent = 'Build Failed';
    buildOutput.textContent = err.message;
    showToast('Build failed', true);
  }
});

// Sidebar navigation
document.querySelectorAll('#sidebar-nav .nav__item').forEach((btn) => {
  btn.addEventListener('click', () => navigate(btn.dataset.section));
});

// Boot
refreshGitStatus();
navigate('profile');
