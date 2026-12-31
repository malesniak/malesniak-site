// MALESNIAK site build: turns posts/*.md into blog pages and copies everything into dist/.
// Run with: npm run build   (Netlify runs this automatically on every change)
const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'dist');
const POSTS = path.join(ROOT, 'posts');

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const shortDate = d => `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
const longDate = d => d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

// --- YouTube ----------------------------------------------------------------
// "youtube:" in a post header takes a video ID or any normal YouTube link.
const SITE = 'https://malesniak.com';
function youtubeId(v, file) {
  if (!v) return '';
  const m = v.match(/^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})(?![\w-])/) || v.match(/^([\w-]{11})$/);
  if (!m) throw new Error(`${path.basename(file)}: "youtube: ${v}" is not a YouTube link or video ID`);
  return m[1];
}
const player = p => `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${p.video}" title="${esc(p.title)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>
  <a class="watch label" href="https://www.youtube.com/watch?v=${p.video}" target="_blank" rel="noopener">Watch on YouTube ↗</a>`;
// "video_at: end" puts the player below the text and keeps the cover on top
const videoLast = p => p.video_at === 'end';
// picture for link previews: the cover if there is one, otherwise the video thumbnail
const preview = p => p.cover ? new URL(p.cover, SITE).href : p.video ? `https://i.ytimg.com/vi/${p.video}/hqdefault.jpg` : '';

// --- read posts -----------------------------------------------------------
function parse(file) {
  const raw = fs.readFileSync(file, 'utf8').replace(/^﻿/, '');
  const m = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);
  if (!m) throw new Error(`${path.basename(file)}: missing the --- header block at the top`);
  const meta = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i < 1) continue;
    meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, '');
  }
  if (!meta.title) throw new Error(`${path.basename(file)}: needs a title`);
  if (!meta.date || isNaN(new Date(meta.date))) throw new Error(`${path.basename(file)}: needs a date like 2026-12-13`);
  const slug = meta.slug || path.basename(file, '.md');
  return { ...meta, slug, video: meta.draft === 'true' ? '' : youtubeId(meta.youtube, file), date: new Date(meta.date), html: marked.parse(m[2]), draft: meta.draft === 'true' };
}

const posts = fs.existsSync(POSTS)
  ? fs.readdirSync(POSTS).filter(f => f.endsWith('.md') && !f.startsWith('_')).map(f => parse(path.join(POSTS, f))).filter(p => !p.draft)
  : [];
posts.sort((a, b) => b.date - a.date);

// --- shared page shell ------------------------------------------------------
const shell = (title, desc, body, image = '') => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">${image ? `
<meta property="og:image" content="${esc(image)}">
<meta name="twitter:card" content="summary_large_image">` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,400;1,9..144,300;1,9..144,400&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Noto+Serif+KR:wght@400;600&display=swap" rel="stylesheet">
<style>
:root{--ink:#f6f2ea;--ink-2:#eee8dc;--line:#dcd4c4;--paper:#1a1b1d;--paper-dim:#4d4a45;--paper-faint:#8b8579;--red:#d43c26;
--serif:"Fraunces",Georgia,serif;--sans:"Inter",system-ui,sans-serif;--mono:"JetBrains Mono",ui-monospace,monospace;--kr:"Noto Serif KR",serif}
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--ink);color:var(--paper);font-family:var(--sans);font-size:17px;line-height:1.6;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}
.wrap{max-width:1180px;margin:0 auto;padding:0 32px}
nav{border-bottom:1px solid var(--line);position:sticky;top:0;background:rgba(246,242,234,.88);backdrop-filter:blur(14px);z-index:10}
nav .wrap{display:flex;align-items:center;justify-content:space-between;height:72px}
.mark{font-family:var(--mono);font-weight:500;font-size:16px;letter-spacing:.22em}.mark span{color:var(--red)}
.links{display:flex;gap:30px;font-size:14px;color:var(--paper-dim)}.links a:hover,.links a.on{color:var(--paper)}
.label{font-family:var(--mono);font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--paper-faint)}
.label b{color:var(--red);font-weight:500}
h1.big{font-family:var(--serif);font-weight:300;font-size:clamp(48px,7vw,104px);line-height:.98;letter-spacing:-.035em;margin:28px 0 0}
h1.big em{color:var(--red)}
.head{padding:120px 0 72px}
.posts{border-top:1px solid var(--line)}
.post{display:grid;grid-template-columns:200px 1fr 40px;gap:40px;padding:28px 0;border-bottom:1px solid var(--line);align-items:baseline;transition:padding .25s}
.post:hover{padding-left:12px}.post:hover .arr{color:var(--red)}
.post .date{font-family:var(--mono);font-size:12px;color:var(--paper-faint);letter-spacing:.08em}
.post h3{font-family:var(--serif);font-weight:400;font-size:26px;letter-spacing:-.01em}
.post p{color:var(--paper-dim);font-size:15px;margin-top:6px}
.post .arr{color:var(--paper-faint);text-align:right}
.empty{color:var(--paper-dim);padding:40px 0}
article{max-width:720px;margin:0 auto;padding:110px 32px 40px}
article h1{font-family:var(--serif);font-weight:300;font-size:clamp(40px,5.5vw,68px);line-height:1.04;letter-spacing:-.03em;margin:22px 0 18px}
article .sub{font-size:20px;color:var(--paper-dim);line-height:1.5}
article .meta{margin-top:30px;padding-top:20px;border-top:1px solid var(--line)}
.cover{width:100%;margin:48px 0 0;border:1px solid var(--line)}
.video{position:relative;margin:48px 0 0;aspect-ratio:16/9;background:var(--paper);border:1px solid var(--line)}
.video iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.watch{display:inline-block;margin-top:14px}.watch:hover{color:var(--red)}
.body{margin-top:48px;font-size:18.5px;line-height:1.75;color:#2a2926}
.body>*+*{margin-top:1.15em}
.body h2{font-family:var(--serif);font-weight:400;font-size:32px;letter-spacing:-.015em;line-height:1.2;margin-top:2em;color:var(--paper)}
.body h3{font-family:var(--serif);font-weight:400;font-size:24px;margin-top:1.6em;color:var(--paper)}
.body a{color:var(--paper);border-bottom:1px solid var(--red)}
.body blockquote{border-left:2px solid var(--red);padding-left:22px;font-family:var(--serif);font-style:italic;font-size:22px;color:var(--paper)}
.body ul,.body ol{padding-left:1.3em}.body li+li{margin-top:.4em}
.body img{max-width:100%;height:auto;border:1px solid var(--line)}
.body code{font-family:var(--mono);font-size:.85em;background:var(--ink-2);padding:2px 6px}
.body pre{background:var(--ink-2);border:1px solid var(--line);padding:18px;overflow:auto}.body pre code{background:none;padding:0}
.body hr{border:0;border-top:1px solid var(--line);margin:2.4em 0}
.back{display:inline-block;margin-top:72px;font-family:var(--mono);font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:var(--red);border-bottom:1px solid var(--red);padding-bottom:4px}
.nav-r{display:flex;align-items:center;gap:14px}
.lang{display:flex;border:1px solid var(--line);background:none;cursor:pointer;font-family:var(--mono);font-size:12px;padding:0}
.lang span{padding:8px 10px;color:var(--paper-faint)}.lang span.on{background:var(--paper);color:var(--ink)}
html[lang="ko"] h1.big{font-family:var(--kr);font-weight:600;letter-spacing:-.04em}html[lang="ko"] h1.big em{font-style:normal}
footer{max-width:1180px;margin:120px auto 0;padding:28px 32px 48px;display:flex;justify-content:space-between;border-top:1px solid var(--line)}
@media(max-width:800px){.links{display:none}.post{grid-template-columns:1fr 30px;gap:6px 20px}.post .date{grid-column:1/-1}.head{padding:80px 0 48px}article{padding-top:70px}}
</style>
</head>
<body>
<nav><div class="wrap"><a href="/" class="mark">MALESNIAK<span>.</span></a>
<div class="links"><a href="/#about">About</a><a href="/#projects">Projects</a><a href="/#work">Work</a><a href="/#ecosystems">Building Ecosystems</a><a href="/blog/">Writing</a><a href="/gallery/">Gallery</a></div>
<div class="nav-r"><a href="https://www.linkedin.com/in/malesniak" target="_blank" rel="noopener" class="label" style="color:var(--paper)">LinkedIn ↗</a><a href="https://www.youtube.com/@malesniak" target="_blank" rel="noopener" class="label" style="color:var(--paper)">YouTube ↗</a></div></div></nav>
${body}
<footer class="label"><span>© ${new Date().getFullYear()} MALESNIAK</span><span>Seoul · 서울</span></footer>
</body>
</html>`;

const row = p => `<a class="post" href="/blog/${p.slug}/"><span class="date">${shortDate(p.date)}${p.video ? ' · <b style="color:var(--red);font-weight:500">VIDEO</b>' : ''}</span><div><h3>${esc(p.title)}</h3>${p.summary ? `<p>${esc(p.summary)}</p>` : ''}</div><span class="arr">→</span></a>`;

// --- write output -----------------------------------------------------------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

// copy static files (everything except build tooling and posts source)
const SKIP = new Set(['dist', 'node_modules', 'posts', 'build.js', 'package.json', 'package-lock.json', 'netlify.toml', 'README.md', '.git', '.gitignore']);
for (const f of fs.readdirSync(ROOT)) {
  if (SKIP.has(f)) continue;
  fs.cpSync(path.join(ROOT, f), path.join(OUT, f), { recursive: true });
}
// post images live in posts/images -> /blog/images
if (fs.existsSync(path.join(POSTS, 'images'))) fs.cpSync(path.join(POSTS, 'images'), path.join(OUT, 'blog', 'images'), { recursive: true });

// homepage: latest 4 posts (only once there are posts)
if (posts.length) {
  const home = path.join(OUT, 'index.html');
  let html = fs.readFileSync(home, 'utf8');
  const latest = posts.filter(p => p.home !== 'false').slice(0, 4).map(p => `<a class="post rv" href="/blog/${p.slug}/"><span class="date">${shortDate(p.date)}</span><h3>${esc(p.title)}</h3><span class="arr">→</span></a>`).join('\n      ');
  html = html.replace(/<!--LATEST_POSTS-->[\s\S]*?<!--\/LATEST_POSTS-->/, `<!--LATEST_POSTS-->\n      ${latest}\n      <!--/LATEST_POSTS-->`);
  fs.writeFileSync(home, html);
}

// blog index
fs.mkdirSync(path.join(OUT, 'blog'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'blog', 'index.html'), shell('Writing — MALESNIAK', 'Notes from the field: technology, telecom, AI and Korea.', `
<div class="wrap head"><div class="label"><b>●</b> Writing</div><h1 class="big">Notes from <em>the field.</em></h1></div>
<div class="wrap"><div class="posts">${posts.length ? posts.map(row).join('\n') : '<p class="empty">Posts are on their way.</p>'}</div></div>`));


// gallery page (photos listed in gallery/photos.json; images in gallery/img/)
const GJ = path.join(ROOT, 'gallery', 'photos.json');
const photos = fs.existsSync(GJ) ? JSON.parse(fs.readFileSync(GJ, 'utf8')) : [];
if (photos.length) {
  const tiles = photos.map((p, i) => `<figure class="g" data-i="${i}"><img src="/gallery/img/${p.file}-sm.jpg" width="${p.w}" height="${p.h}" loading="lazy" alt="${esc(p.caption || 'Photo')}">${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ''}</figure>`).join('\n');
  const data = JSON.stringify(photos.map(p => ({ src: `/gallery/img/${p.file}.jpg`, cap: p.caption || '' })));
  fs.mkdirSync(path.join(OUT, 'gallery'), { recursive: true });
  fs.writeFileSync(path.join(OUT, 'gallery', 'index.html'), shell('Gallery — MALESNIAK', 'Moments from twenty years of building between Korea and the world.', `
<style>
.gwrap{columns:3 340px;column-gap:16px}
.g{break-inside:avoid;margin:0 0 16px;position:relative;cursor:zoom-in;overflow:hidden;border:1px solid var(--line);background:var(--ink-2)}
.g img{width:100%;height:auto;display:block;filter:grayscale(.35) contrast(1.02);transition:filter .4s,transform .6s}
.g:hover img{filter:none;transform:scale(1.02)}
.g figcaption{position:absolute;left:0;right:0;bottom:0;padding:24px 14px 12px;font-size:13px;color:var(--paper);background:linear-gradient(transparent,rgba(0,0,0,.75))}
.lb{position:fixed;inset:0;background:rgba(8,9,10,.96);display:none;align-items:center;justify-content:center;z-index:100}
.lb.on{display:flex}
.lb img{max-width:92vw;max-height:84vh;border:1px solid var(--line)}
.lb .cap{position:absolute;bottom:28px;left:0;right:0;text-align:center;color:var(--paper-dim);font-size:14px}
.lb button{position:absolute;background:none;border:0;color:var(--paper);font-family:var(--mono);font-size:28px;cursor:pointer;padding:20px}
.lb .x{top:10px;right:16px;font-size:22px}.lb .pv{left:8px}.lb .nx{right:8px}
.lb button:hover{color:var(--red)}
</style>
<div class="wrap head"><div class="label"><b>●</b> Gallery</div><h1 class="big">Twenty years <em>and running.</em></h1></div>
<div class="wrap"><div class="gwrap">${tiles}</div></div>
<div class="lb" id="lb"><button class="x" aria-label="Close">✕</button><button class="pv" aria-label="Previous">←</button><img alt=""><button class="nx" aria-label="Next">→</button><div class="cap"></div></div>
<script>
const P=${data};let i=0;const lb=document.getElementById('lb'),im=lb.querySelector('img'),cap=lb.querySelector('.cap');
const show=n=>{i=(n+P.length)%P.length;im.src=P[i].src;cap.textContent=P[i].cap;lb.classList.add('on')};
document.querySelectorAll('.g').forEach(f=>f.onclick=()=>show(+f.dataset.i));
lb.querySelector('.x').onclick=()=>lb.classList.remove('on');
lb.querySelector('.pv').onclick=e=>{e.stopPropagation();show(i-1)};
lb.querySelector('.nx').onclick=e=>{e.stopPropagation();show(i+1)};
lb.onclick=e=>{if(e.target===lb)lb.classList.remove('on')};
addEventListener('keydown',e=>{if(!lb.classList.contains('on'))return;if(e.key==='Escape')lb.classList.remove('on');if(e.key==='ArrowLeft')show(i-1);if(e.key==='ArrowRight')show(i+1)});
</script>`));
}

// hide a summary that just repeats the post's opening words
const plain = h => h.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
const dupSummary = p => { const k = plain(p.summary).replace(/…$/, '').slice(0, 50); return k.length > 10 && plain(p.html).includes(k.replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ')); };

// post pages
for (const p of posts) {
  const dir = path.join(OUT, 'blog', p.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), shell(`${p.title} — MALESNIAK`, p.summary || p.title, `
<article>
  <a href="/blog/" class="label"><b>←</b> Writing</a>
  <h1>${esc(p.title)}</h1>
  ${p.summary && !dupSummary(p) ? `<p class="sub">${esc(p.summary)}</p>` : ''}
  <div class="meta label">${longDate(p.date)} · Michael A. Lesniak</div>
  ${p.video && !videoLast(p) ? player(p) : p.cover ? `<img class="cover" src="${esc(p.cover)}" alt="">` : ''}
  <div class="body">${p.html}</div>
  ${p.video && videoLast(p) ? player(p) : ''}
  <a href="/blog/" class="back">← All writing</a>
</article>`, preview(p)));
}

// redirects from old Squarespace post addresses to the new ones
const extra = posts
  .filter(p => p.old_url && p.old_url.replace(/\/$/, '') !== `/blog/${p.slug}`)
  .flatMap(p => [...new Set([p.old_url, p.old_url.replace(/\/\/+/g, '/')])].map(u => `${u}   /blog/${p.slug}/   301`));
if (extra.length) fs.appendFileSync(path.join(OUT, '_redirects'), '\n# Old blog addresses\n' + extra.join('\n') + '\n');

console.log(`Built ${posts.length} post(s) into dist/`);
