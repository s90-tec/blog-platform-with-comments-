import { renderFeedView } from './views/feedView.js';
import { renderPostDetailView } from './views/postDetailView.js';
import { renderEditorView } from './views/editorView.js';
import { renderDashboardView } from './views/dashboardView.js';
import { renderAuthorView } from './views/authorView.js';
import { api } from './api.js';
import { createPostCard } from './components/postCard.js';
import { state } from './state.js';

export async function handleRouting() {
  const root = document.getElementById('app-root');
  if (!root) return;

  const rawHash = window.location.hash || '#/';
  const cleanHash = rawHash.startsWith('#') ? rawHash.slice(1) : rawHash;

  // Reset reading progress bar
  const progressBar = document.getElementById('reading-progress-bar');
  if (progressBar) progressBar.style.width = '0%';

  // Scroll to top on route change
  window.scrollTo({ top: 0, behavior: 'instant' });

  root.innerHTML = '';

  // 1. Post Detail: #/post/:identifier
  if (cleanHash.startsWith('/post/')) {
    const identifier = cleanHash.replace('/post/', '').split('?')[0].split('#')[0];
    const view = await renderPostDetailView(identifier);
    root.appendChild(view);
    return;
  }

  // 2. New Post Editor: #/new
  if (cleanHash === '/new' || cleanHash === 'new') {
    const view = await renderEditorView();
    root.appendChild(view);
    return;
  }

  // 3. Edit Post Editor: #/edit/:id
  if (cleanHash.startsWith('/edit/')) {
    const id = cleanHash.replace('/edit/', '');
    const view = await renderEditorView(id);
    root.appendChild(view);
    return;
  }

  // 4. User Dashboard: #/dashboard
  if (cleanHash === '/dashboard' || cleanHash === 'dashboard') {
    const view = await renderDashboardView();
    root.appendChild(view);
    return;
  }

  // 5. Author Profile: #/author/:username
  if (cleanHash.startsWith('/author/')) {
    const username = cleanHash.replace('/author/', '');
    const view = await renderAuthorView(username);
    root.appendChild(view);
    return;
  }

  // 6. Bookmarks View: #/bookmarks
  if (cleanHash === '/bookmarks' || cleanHash === 'bookmarks') {
    renderBookmarksPage(root);
    return;
  }

  // 7. About Page: #/about
  if (cleanHash === '/about' || cleanHash === 'about') {
    renderAboutPage(root);
    return;
  }

  // 8. Feed & Filters (e.g. #/?category=... or #/category=... or #/search=...)
  const params = parseHashParams(cleanHash);
  const view = await renderFeedView(params);
  root.appendChild(view);
}

function parseHashParams(hash) {
  const params = {};
  let queryString = hash;

  if (queryString.startsWith('/?')) {
    queryString = queryString.slice(2);
  } else if (queryString.startsWith('/')) {
    queryString = queryString.slice(1);
  }

  const pairs = queryString.split('&');
  pairs.forEach((pair) => {
    const [key, val] = pair.split('=');
    if (key && val) {
      params[decodeURIComponent(key)] = decodeURIComponent(val);
    }
  });

  return params;
}

async function renderBookmarksPage(root) {
  const container = document.createElement('div');
  container.className = 'container';

  if (!state.user) {
    container.innerHTML = `
      <div style="text-align:center; padding:5rem 1rem;">
        <i class="fa-solid fa-bookmark" style="font-size:3rem; color:var(--accent-cyan); margin-bottom:1.5rem;"></i>
        <h2>Sign In to View Bookmarks</h2>
        <p style="color:var(--text-secondary); margin:0.5rem 0 1.5rem;">Save insightful articles and access them anytime across all your devices.</p>
        <button id="bm-signin-btn" class="btn btn-primary">Sign In</button>
      </div>
    `;
    container.querySelector('#bm-signin-btn')?.addEventListener('click', () => {
      import('./components/authModal.js').then((m) => m.openAuthModal('signin'));
    });
    root.appendChild(container);
    return;
  }

  container.innerHTML = `
    <div style="padding:2.5rem 0;">
      <h1 style="font-size:2rem; margin-bottom:0.5rem; display:flex; align-items:center; gap:0.6rem;">
        <i class="fa-solid fa-bookmark" style="color:var(--accent-cyan);"></i>
        <span>Saved Bookmarks</span>
      </h1>
      <p style="color:var(--text-secondary); margin-bottom:2rem;">Your personal collection of saved technical insights and tutorials.</p>
      <div class="posts-grid" id="bm-posts-grid"></div>
    </div>
  `;

  root.appendChild(container);

  try {
    const res = await api.posts.getBookmarks();
    const grid = container.querySelector('#bm-posts-grid');
    if (!res.posts || res.posts.length === 0) {
      grid.innerHTML = `
        <div style="grid-column:1/-1; text-align:center; padding:4rem 1rem; color:var(--text-muted);">
          <i class="fa-regular fa-folder-open" style="font-size:3rem; margin-bottom:1rem; opacity:0.4;"></i>
          <h3>No Bookmarks Saved</h3>
          <p style="margin-top:0.5rem; color:var(--text-secondary);">Click the bookmark icon on any article card to save it here.</p>
          <a href="#/" class="btn btn-secondary" style="margin-top:1.5rem;">Browse Articles</a>
        </div>
      `;
    } else {
      res.posts.forEach((p) => grid.appendChild(createPostCard(p)));
    }
  } catch (err) {
    container.querySelector('#bm-posts-grid').innerHTML = '<p style="color:var(--accent-rose);">Failed to load bookmarks.</p>';
  }
}

function renderAboutPage(root) {
  const container = document.createElement('div');
  container.className = 'container';
  container.innerHTML = `
    <div class="article-reader-container" style="padding:3.5rem 1.5rem;">
      <h1 style="font-size:2.5rem; margin-bottom:1rem;">About <span class="gradient-text">NexusBlog</span></h1>
      <p style="font-size:1.15rem; color:var(--text-secondary); line-height:1.7; margin-bottom:2rem;">
        NexusBlog is a full-stack blogging platform architected for engineering teams, developers, and designers.
      </p>

      <div class="markdown-body">
        <h2>Key Platform Architecture</h2>
        <ul>
          <li><strong>RESTful API Backend</strong>: Powered by Node.js, Express, and high-performance relational SQLite with WAL journaling and foreign key cascading.</li>
          <li><strong>Authentication & Security</strong>: Robust JWT token authentication with bcrypt password hashing and role-based permissions.</li>
          <li><strong>Interactive Community Engine</strong>: Threaded comments with nested reply hierarchy, real-time likes, bookmarks, and author controls.</li>
          <li><strong>Modern Content Management</strong>: Markdown authoring with live split-screen preview, tag indexing, cover presets, word counter, and reading time estimation.</li>
          <li><strong>Aesthetics & UX</strong>: Dark and light responsive themes, glassmorphism headers, smooth micro-animations, and fast page loads.</li>
        </ul>

        <div style="margin-top:2.5rem; display:flex; gap:1rem;">
          <a href="#/" class="btn btn-primary">Start Reading</a>
          <a href="#/new" class="btn btn-secondary">Write an Article</a>
        </div>
      </div>
    </div>
  `;
  root.appendChild(container);
}
