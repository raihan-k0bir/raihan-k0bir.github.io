import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

const execFileAsync = promisify(execFile);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const CONTENT_DIR = path.join(ROOT, 'src', 'content');
const PROFILE_PATH = path.join(ROOT, 'src', 'data', 'profile.json');
const KATEX_DIR = path.join(ROOT, 'node_modules', 'katex', 'dist');
const HOST = '127.0.0.1';
const PORT = Number(process.env.ADMIN_PORT || 4322);
const MAX_JSON_BYTES = 36 * 1024 * 1024; // allows ~25 MB base64 uploads

const ALLOWED_COLLECTIONS = new Map([
  ['blog', { ext: '.mdx', altExt: '.md' }],
  ['publications', { ext: '.md', altExt: '.mdx' }],
  ['projects', { ext: '.md', altExt: '.mdx' }],
  ['events', { ext: '.md', altExt: '.mdx' }],
  ['milestones', { ext: '.md', altExt: '.mdx' }],
  ['courses', { ext: '.md', altExt: '.mdx' }],
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.tex': 'text/plain; charset=utf-8',
  '.zip': 'application/zip',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.doc': 'application/msword',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

const SLUG_RE = /^[a-z0-9][a-z0-9-]*$/;

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function isInside(parent, target) {
  const rel = path.relative(parent, target);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

async function readJsonBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_JSON_BYTES) {
      throw new Error('Request payload exceeds maximum allowed size (25 MB).');
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function normalizeYamlValue(value) {
  if (value instanceof Date && !Number.isNaN(value.valueOf())) {
    return value.toISOString().slice(0, 10);
  }
  if (Array.isArray(value)) {
    return value.map(normalizeYamlValue);
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = normalizeYamlValue(v);
    }
    return out;
  }
  return value;
}

function parseFrontmatter(raw) {
  const normalized = raw.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { data: {}, body: normalized.trim() };
  }
  const endIdx = normalized.indexOf('\n---\n', 4);
  if (endIdx === -1) {
    if (normalized.endsWith('\n---')) {
      const fm = normalized.slice(4, -4);
      const data = normalizeYamlValue(yaml.load(fm) ?? {});
      return { data, body: '' };
    }
    return { data: {}, body: normalized.trim() };
  }
  const fm = normalized.slice(4, endIdx);
  const body = normalized.slice(endIdx + 5).replace(/^\n+/, '');
  const data = normalizeYamlValue(yaml.load(fm) ?? {});
  return { data, body };
}

function cleanFrontmatterForCollection(collection, inputData) {
  const out = {};
  for (const [key, value] of Object.entries(inputData || {})) {
    if (value === undefined || value === null) continue;
    if (typeof value === 'string') {
      const trimmed = value.trim();
      // Omit empty optional string fields so Astro Zod schemas validate cleanly
      if (trimmed === '') {
        if (
          collection === 'projects' && key === 'summary' ||
          collection === 'events' && key === 'description' ||
          collection === 'milestones' && key === 'summary' ||
          collection === 'publications' && (key === 'abstract' || key === 'bibtex') ||
          collection === 'courses' && (key === 'summary' || key === 'schedule' || key === 'officeHours')
        ) {
          out[key] = '';
        }
        continue;
      }
      out[key] = trimmed;
      continue;
    }
    if (Array.isArray(value)) {
      if (value.length > 0 && typeof value[0] === 'object' && value[0] !== null) {
        const cleanedList = value
          .map((item) => {
            const cleanedItem = {};
            for (const [ik, iv] of Object.entries(item)) {
              if (typeof iv === 'string') {
                const t = iv.trim();
                if (t !== '') cleanedItem[ik] = t;
              } else if (iv !== undefined && iv !== null) {
                cleanedItem[ik] = iv;
              }
            }
            return cleanedItem;
          })
          .filter((item) => Object.keys(item).length > 0);
        out[key] = cleanedList;
      } else {
        out[key] = value.filter((v) => (typeof v === 'string' ? v.trim() !== '' : v !== null && v !== undefined));
      }
      continue;
    }
    out[key] = value;
  }

  if (collection === 'publications' && out.year !== undefined) {
    out.year = Number(out.year);
  }
  if (collection === 'projects' && out.order !== undefined) {
    out.order = Number(out.order);
  }
  return out;
}

function serializeMarkdown(data, body) {
  const fm = yaml.dump(data, {
    lineWidth: -1,
    quotingType: '"',
    noRefs: true,
    sortKeys: false,
  });
  const trimmedBody = (body ?? '').replace(/\r\n/g, '\n').trimEnd();
  return `---\n${fm}---\n${trimmedBody ? trimmedBody + '\n' : ''}`;
}

function sanitizeFilename(name) {
  const ext = path.extname(name).toLowerCase().replace(/[^a-z0-9.]/g, '');
  const base = path
    .basename(name, path.extname(name))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'upload';
  return { base, ext };
}

async function listDirSafe(dir, urlPrefix, group) {
  await fs.mkdir(dir, { recursive: true });
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (!entry.isFile() || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    const stat = await fs.stat(full);
    files.push({
      name: entry.name,
      group,
      url: `${urlPrefix}/${entry.name}`,
      size: stat.size,
      modified: stat.mtime.toISOString(),
    });
  }
  return files.sort((a, b) => b.modified.localeCompare(a.modified));
}

async function getGitStatus() {
  try {
    const [statusRes, branchRes, remoteRes] = await Promise.all([
      execFileAsync('git', ['status', '--porcelain'], { cwd: ROOT }),
      execFileAsync('git', ['branch', '--show-current'], { cwd: ROOT }),
      execFileAsync('git', ['remote', 'get-url', 'origin'], { cwd: ROOT }).catch(() => ({ stdout: '' })),
    ]);
    const files = statusRes.stdout
      .split('\n')
      .map((line) => line.trimEnd())
      .filter(Boolean)
      .map((line) => ({ code: line.slice(0, 2).trim() || 'M', path: line.slice(3) }));
    return {
      ok: true,
      branch: branchRes.stdout.trim() || 'main',
      remote: remoteRes.stdout.trim(),
      changedCount: files.length,
      files,
    };
  } catch (err) {
    return { ok: false, error: err.message, branch: '', remote: '', changedCount: 0, files: [] };
  }
}

async function findEntryFile(collectionDir, slug, extConfig) {
  for (const ext of [extConfig.ext, extConfig.altExt]) {
    const candidate = path.join(collectionDir, `${slug}${ext}`);
    if (!isInside(collectionDir, candidate)) continue;
    try {
      await fs.access(candidate);
      return candidate;
    } catch {
      // keep looking
    }
  }
  return null;
}

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url || '/', `http://${HOST}:${PORT}`);
    const pathname = decodeURIComponent(reqUrl.pathname);
    const method = req.method || 'GET';

    // Static admin UI assets
    if (method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
      const html = await fs.readFile(path.join(__dirname, 'index.html'));
      res.writeHead(200, { 'Content-Type': MIME_TYPES['.html'], 'Cache-Control': 'no-store' });
      res.end(html);
      return;
    }
    if (method === 'GET' && (pathname === '/style.css' || pathname === '/app.js')) {
      const filePath = path.join(__dirname, pathname.slice(1));
      const data = await fs.readFile(filePath);
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(data);
      return;
    }

    // Serve files from public/ for local preview
    if (method === 'GET' && pathname.startsWith('/media/')) {
      const rel = pathname.slice('/media/'.length);
      const target = path.resolve(PUBLIC_DIR, rel);
      if (!isInside(PUBLIC_DIR, target)) {
        sendJson(res, 403, { error: 'Forbidden path.' });
        return;
      }
      try {
        const data = await fs.readFile(target);
        const ext = path.extname(target).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        res.end(data);
      } catch {
        sendJson(res, 404, { error: 'Media file not found.' });
      }
      return;
    }

    // Serve local KaTeX assets for offline math rendering in Admin Studio previews
    if (method === 'GET' && pathname.startsWith('/vendor/katex/')) {
      const rel = pathname.slice('/vendor/katex/'.length);
      const target = path.resolve(KATEX_DIR, rel);
      if (!isInside(KATEX_DIR, target)) {
        sendJson(res, 403, { error: 'Forbidden path.' });
        return;
      }
      try {
        const data = await fs.readFile(target);
        const ext = path.extname(target).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          'Cache-Control': 'public, max-age=86400',
        });
        res.end(data);
      } catch {
        sendJson(res, 404, { error: 'KaTeX asset not found.' });
      }
      return;
    }

    // Profile API
    if (pathname === '/api/profile' && method === 'GET') {
      const raw = await fs.readFile(PROFILE_PATH, 'utf8');
      sendJson(res, 200, JSON.parse(raw));
      return;
    }
    if (pathname === '/api/profile' && method === 'PUT') {
      const body = await readJsonBody(req);
      if (!body || typeof body !== 'object' || !body.name) {
        sendJson(res, 400, { error: 'Profile must include a name.' });
        return;
      }
      await fs.writeFile(PROFILE_PATH, JSON.stringify(body, null, 2) + '\n', 'utf8');
      sendJson(res, 200, { ok: true, profile: body });
      return;
    }

    // Collections API
    const colMatch = pathname.match(/^\/api\/collections\/([a-z]+)(?:\/([a-z0-9-]+))?$/);
    if (colMatch) {
      const collection = colMatch[1];
      const paramSlug = colMatch[2];
      const extConfig = ALLOWED_COLLECTIONS.get(collection);
      if (!extConfig) {
        sendJson(res, 404, { error: `Unknown collection: ${collection}` });
        return;
      }
      const collectionDir = path.join(CONTENT_DIR, collection);
      await fs.mkdir(collectionDir, { recursive: true });

      if (method === 'GET' && !paramSlug) {
        const dirEntries = await fs.readdir(collectionDir, { withFileTypes: true });
        const items = [];
        for (const entry of dirEntries) {
          if (!entry.isFile()) continue;
          if (!entry.name.endsWith('.md') && !entry.name.endsWith('.mdx')) continue;
          const filePath = path.join(collectionDir, entry.name);
          const raw = await fs.readFile(filePath, 'utf8');
          const { data, body } = parseFrontmatter(raw);
          const slug = entry.name.replace(/\.(md|mdx)$/i, '');
          items.push({ slug, ext: path.extname(entry.name), data, body });
        }
        items.sort((a, b) => {
          const da = String(a.data.date || a.data.year || a.slug);
          const db = String(b.data.date || b.data.year || b.slug);
          return db.localeCompare(da);
        });
        sendJson(res, 200, { items });
        return;
      }

      if (method === 'POST' && !paramSlug) {
        const payload = await readJsonBody(req);
        const slug = String(payload.slug || '').trim().toLowerCase();
        const originalSlug = payload.originalSlug ? String(payload.originalSlug).trim().toLowerCase() : null;
        if (!SLUG_RE.test(slug)) {
          sendJson(res, 400, { error: 'Slug must use lowercase letters, numbers, and hyphens only.' });
          return;
        }
        const cleanedData = cleanFrontmatterForCollection(collection, payload.data);
        const existingTarget = await findEntryFile(collectionDir, slug, extConfig);
        const ext = existingTarget ? path.extname(existingTarget) : extConfig.ext;
        const targetPath = path.join(collectionDir, `${slug}${ext}`);
        if (!isInside(collectionDir, targetPath)) {
          sendJson(res, 403, { error: 'Invalid target path.' });
          return;
        }

        const content = serializeMarkdown(cleanedData, payload.body || '');
        await fs.writeFile(targetPath, content, 'utf8');

        if (originalSlug && originalSlug !== slug && SLUG_RE.test(originalSlug)) {
          const oldFile = await findEntryFile(collectionDir, originalSlug, extConfig);
          if (oldFile && oldFile !== targetPath) {
            await fs.unlink(oldFile).catch(() => {});
          }
        }

        sendJson(res, 200, { ok: true, slug, data: cleanedData, body: payload.body || '' });
        return;
      }

      if (method === 'DELETE' && paramSlug) {
        if (!SLUG_RE.test(paramSlug)) {
          sendJson(res, 400, { error: 'Invalid slug.' });
          return;
        }
        const existing = await findEntryFile(collectionDir, paramSlug, extConfig);
        if (!existing) {
          sendJson(res, 404, { error: 'Entry not found.' });
          return;
        }
        await fs.unlink(existing);
        sendJson(res, 200, { ok: true, deleted: paramSlug });
        return;
      }
    }

    // Media library API
    if (pathname === '/api/media' && method === 'GET') {
      const [images, files] = await Promise.all([
        listDirSafe(path.join(PUBLIC_DIR, 'images', 'uploads'), '/images/uploads', 'images'),
        listDirSafe(path.join(PUBLIC_DIR, 'files'), '/files', 'files'),
      ]);
      sendJson(res, 200, { images, files });
      return;
    }

    if (pathname === '/api/upload' && method === 'POST') {
      const payload = await readJsonBody(req);
      const folder = payload.folder === 'files' ? 'files' : 'images';
      const rawName = String(payload.filename || '').trim();
      const base64 = String(payload.dataBase64 || '').replace(/^data:[^;]+;base64,/, '');
      if (!rawName || !base64) {
        sendJson(res, 400, { error: 'Missing filename or file data.' });
        return;
      }
      const { base, ext } = sanitizeFilename(rawName);
      const destDir = folder === 'files' ? path.join(PUBLIC_DIR, 'files') : path.join(PUBLIC_DIR, 'images', 'uploads');
      const urlPrefix = folder === 'files' ? '/files' : '/images/uploads';
      await fs.mkdir(destDir, { recursive: true });

      let filename = `${base}${ext}`;
      let destPath = path.join(destDir, filename);
      try {
        await fs.access(destPath);
        filename = `${base}-${Date.now().toString(36)}${ext}`;
        destPath = path.join(destDir, filename);
      } catch {
        // file does not exist yet
      }

      if (!isInside(destDir, destPath)) {
        sendJson(res, 403, { error: 'Invalid upload destination.' });
        return;
      }

      const buf = Buffer.from(base64, 'base64');
      await fs.writeFile(destPath, buf);
      sendJson(res, 200, { ok: true, filename, url: `${urlPrefix}/${filename}`, size: buf.length });
      return;
    }

    if (pathname === '/api/media' && method === 'DELETE') {
      const payload = await readJsonBody(req);
      const relUrl = String(payload.url || '');
      let allowedRoot = null;
      let fileRel = '';
      if (relUrl.startsWith('/images/uploads/')) {
        allowedRoot = path.join(PUBLIC_DIR, 'images', 'uploads');
        fileRel = relUrl.slice('/images/uploads/'.length);
      } else if (relUrl.startsWith('/files/')) {
        allowedRoot = path.join(PUBLIC_DIR, 'files');
        fileRel = relUrl.slice('/files/'.length);
      } else {
        sendJson(res, 400, { error: 'Only uploaded files in /images/uploads/ or /files/ can be deleted.' });
        return;
      }
      const target = path.resolve(allowedRoot, fileRel);
      if (!isInside(allowedRoot, target) || path.dirname(target) !== allowedRoot) {
        sendJson(res, 403, { error: 'Invalid path.' });
        return;
      }
      await fs.unlink(target);
      sendJson(res, 200, { ok: true, deleted: relUrl });
      return;
    }

    // Git status API
    if (pathname === '/api/git/status' && method === 'GET') {
      const status = await getGitStatus();
      sendJson(res, 200, status);
      return;
    }

    // Build verification API
    if (pathname === '/api/build' && method === 'POST') {
      try {
        const { stdout, stderr } = await execFileAsync('npm', ['run', 'build'], {
          cwd: ROOT,
          env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
          timeout: 120000,
        });
        sendJson(res, 200, { ok: true, output: `${stdout}\n${stderr}`.trim() });
      } catch (err) {
        sendJson(res, 500, {
          ok: false,
          output: `${err.stdout || ''}\n${err.stderr || ''}\n${err.message}`.trim(),
        });
      }
      return;
    }

    // Git commit & push API
    if (pathname === '/api/git/publish' && method === 'POST') {
      const payload = await readJsonBody(req);
      const message =
        String(payload.message || '').trim() ||
        `content: update website (${new Date().toISOString().slice(0, 10)})`;
      const log = [];
      try {
        const addRes = await execFileAsync('git', ['add', '-A'], { cwd: ROOT });
        if (addRes.stdout || addRes.stderr) log.push(`${addRes.stdout}${addRes.stderr}`.trim());

        const statusRes = await execFileAsync('git', ['status', '--porcelain'], { cwd: ROOT });
        if (statusRes.stdout.trim()) {
          const commitRes = await execFileAsync('git', ['commit', '-m', message], { cwd: ROOT });
          log.push(`${commitRes.stdout}${commitRes.stderr}`.trim());
        } else {
          log.push('No uncommitted changes — pushing any existing local commits.');
        }

        const pushRes = await execFileAsync('git', ['push', 'origin', 'HEAD'], { cwd: ROOT, timeout: 120000 });
        log.push(`${pushRes.stdout}${pushRes.stderr}`.trim() || 'Pushed to origin.');

        const status = await getGitStatus();
        sendJson(res, 200, { ok: true, output: log.filter(Boolean).join('\n\n'), status });
      } catch (err) {
        log.push(`${err.stdout || ''}\n${err.stderr || ''}\n${err.message}`.trim());
        sendJson(res, 500, { ok: false, output: log.filter(Boolean).join('\n\n') });
      }
      return;
    }

    sendJson(res, 404, { error: 'Not found.' });
  } catch (err) {
    sendJson(res, 500, { error: err?.message || 'Internal server error.' });
  }
});

let devProc = null;
if (process.argv.includes('--with-dev')) {
  devProc = spawn('npm', ['run', 'dev'], {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
  });
}

function shutdown() {
  if (devProc) {
    devProc.kill('SIGTERM');
    devProc = null;
  }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

server.listen(PORT, HOST, () => {
  console.log(`\n  Admin Studio (localhost-only, never deployed)`);
  console.log(`  → http://${HOST}:${PORT}`);
  if (process.argv.includes('--with-dev')) {
    console.log(`  → Local Astro preview: http://localhost:4321`);
  }
  console.log(`  Press Ctrl+C to stop.\n`);
});
