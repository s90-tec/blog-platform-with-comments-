import { api } from '../api.js';
import { state } from '../state.js';
import { openAuthModal } from '../components/authModal.js';
import { createPostCard } from '../components/postCard.js';

export async function renderDashboardView() {
  const container = document.createElement('div');
  container.className = 'container';

  if (!state.user) {
    container.innerHTML = `
      <div style="text-align:center; padding:5rem 1rem;">
        <i class="fa-solid fa-lock" style="font-size:3rem; color:var(--accent-cyan); margin-bottom:1.5rem;"></i>
        <h2 style="margin-bottom:0.75rem;">Sign In Required</h2>
        <p style="color:var(--text-secondary); max-width:460px; margin:0 auto 1.5rem;">Please sign in to access your author dashboard and manage your publications.</p>
        <button id="dash-auth-btn" class="btn btn-primary">Sign In / Create Account</button>
      </div>
    `;
    container.querySelector('#dash-auth-btn')?.addEventListener('click', () => openAuthModal('signin'));
    return container;
  }

  container.innerHTML = `
    <div class="dashboard-container">
      <div style="text-align:center; padding:3rem 0;">
        <i class="fa-solid fa-circle-notch fa-spin" style="font-size:2rem; color:var(--accent-cyan);"></i>
      </div>
    </div>
  `;

  try {
    const [meData, myPostsData, draftsData, bookmarksData] = await Promise.all([
      api.auth.getMe(),
      api.posts.list({ author_id: state.user.id, status: 'published', limit: 50 }),
      api.posts.list({ status: 'drafts', limit: 50 }),
      api.posts.getBookmarks()
    ]);

    renderDashboardContent(container, meData, myPostsData.posts || [], draftsData.posts || [], bookmarksData.posts || []);
  } catch (err) {
    console.error('Failed to load dashboard', err);
    container.innerHTML = `
      <div style="text-align:center; padding:4rem 1rem;">
        <p style="color:var(--accent-rose);">Failed to load dashboard data.</p>
      </div>
    `;
  }

  return container;
}

function renderDashboardContent(container, meData, publishedPosts, drafts, bookmarks) {
  const { user, stats } = meData;

  container.innerHTML = `
    <div class="dashboard-container">
      <!-- Profile Header Card -->
      <div class="profile-header-card">
        <div class="profile-user-left">
          <img src="${user.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=' + user.username}" alt="${user.name}" class="profile-avatar-large" />
          <div>
            <div style="display:flex; align-items:center; gap:0.6rem; flex-wrap:wrap;">
              <h1 style="font-size:1.75rem;">${user.name}</h1>
              <span class="badge badge-cyan" style="font-size:0.7rem;">${user.role || 'Author'}</span>
            </div>
            <div style="color:var(--text-muted); font-size:0.9rem; margin-top:0.2rem;">@${user.username} • ${user.email}</div>
            <p style="color:var(--text-secondary); margin-top:0.6rem; max-width:600px; font-size:0.95rem;">${user.bio || 'Author on NexusBlog.'}</p>
          </div>
        </div>

        <div>
          <a href="#/new" class="btn btn-primary">
            <i class="fa-solid fa-feather-pointed"></i>
            <span>New Article</span>
          </a>
        </div>
      </div>

      <!-- Stats Grid -->
      <div class="dashboard-stats-grid">
        <div class="stat-card">
          <div class="stat-icon"><i class="fa-solid fa-newspaper"></i></div>
          <div>
            <div class="stat-num">${stats.publishedPosts || 0}</div>
            <div class="stat-label">Published Articles</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon" style="background:rgba(139,92,246,0.15); color:var(--accent-purple);"><i class="fa-solid fa-file-pen"></i></div>
          <div>
            <div class="stat-num">${stats.drafts || 0}</div>
            <div class="stat-label">Drafts in Progress</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon" style="background:rgba(244,63,94,0.15); color:var(--accent-rose);"><i class="fa-solid fa-heart"></i></div>
          <div>
            <div class="stat-num">${stats.totalLikesReceived || 0}</div>
            <div class="stat-label">Total Likes</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon" style="background:rgba(16,185,129,0.15); color:var(--accent-emerald);"><i class="fa-solid fa-chart-line"></i></div>
          <div>
            <div class="stat-num">${stats.totalViews || 0}</div>
            <div class="stat-label">Total Article Views</div>
          </div>
        </div>
      </div>

      <!-- Dashboard Tabs -->
      <div class="category-filter-bar" style="margin-top:2rem;">
        <div class="category-pills" id="dash-tabs">
          <button class="category-pill active" data-tab="published">
            <i class="fa-solid fa-book-open"></i> Published (${publishedPosts.length})
          </button>
          <button class="category-pill" data-tab="drafts">
            <i class="fa-solid fa-file-lines"></i> Drafts (${drafts.length})
          </button>
          <button class="category-pill" data-tab="bookmarks">
            <i class="fa-solid fa-bookmark"></i> Bookmarks (${bookmarks.length})
          </button>
          <button class="category-pill" data-tab="profile">
            <i class="fa-solid fa-user-gear"></i> Profile Settings
          </button>
        </div>
      </div>

      <!-- Tab Contents Container -->
      <div id="dash-tab-content" style="margin-top:1.5rem;"></div>
    </div>
  `;

  const tabContainer = container.querySelector('#dash-tab-content');
  const tabs = container.querySelectorAll('#dash-tabs .category-pill');

  function renderTab(tabName) {
    tabs.forEach((t) => t.classList.toggle('active', t.dataset.tab === tabName));

    if (tabName === 'published') {
      if (publishedPosts.length === 0) {
        tabContainer.innerHTML = `
          <div style="text-align:center; padding:4rem 1rem; color:var(--text-muted);">
            <i class="fa-regular fa-newspaper" style="font-size:3rem; margin-bottom:1rem; opacity:0.4;"></i>
            <h3>No Published Articles Yet</h3>
            <p style="margin:0.5rem 0 1.5rem; color:var(--text-secondary);">Start sharing your thoughts with the community today.</p>
            <a href="#/new" class="btn btn-primary">Write Your First Article</a>
          </div>
        `;
        return;
      }

      tabContainer.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:1rem;">
          ${publishedPosts.map(p => `
            <div class="comment-card" style="display:flex; align-items:center; justify-content:space-between; gap:1.5rem; flex-wrap:wrap;">
              <div style="flex:1; min-width:260px;">
                <span class="badge badge-cyan" style="font-size:0.7rem; margin-bottom:0.4rem;">${p.category}</span>
                <h3 style="font-size:1.15rem; margin-bottom:0.25rem;">
                  <a href="#/post/${p.slug || p.id}">${p.title}</a>
                </h3>
                <div style="font-size:0.82rem; color:var(--text-muted); display:flex; gap:0.75rem;">
                  <span><i class="fa-regular fa-calendar"></i> ${new Date(p.created_at).toLocaleDateString()}</span>
                  <span><i class="fa-regular fa-eye"></i> ${p.views_count} views</span>
                  <span><i class="fa-regular fa-heart"></i> ${p.likes_count} likes</span>
                  <span><i class="fa-regular fa-comment"></i> ${p.comments_count} comments</span>
                </div>
              </div>

              <div style="display:flex; align-items:center; gap:0.5rem;">
                <a href="#/post/${p.slug || p.id}" class="btn btn-secondary" style="padding:0.35rem 0.85rem; font-size:0.82rem;">View</a>
                <a href="#/edit/${p.id}" class="btn btn-secondary" style="padding:0.35rem 0.85rem; font-size:0.82rem;"><i class="fa-solid fa-pen"></i> Edit</a>
                <button class="btn btn-danger delete-article-btn" data-id="${p.id}" style="padding:0.35rem 0.85rem; font-size:0.82rem;">
                  <i class="fa-regular fa-trash-can"></i>
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      `;

      tabContainer.querySelectorAll('.delete-article-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (!confirm('Are you sure you want to delete this article?')) return;
          try {
            await api.posts.delete(btn.dataset.id);
            state.showToast('Article deleted', 'info');
            renderDashboardView().then(newEl => {
              container.replaceWith(newEl);
            });
          } catch (err) {
            state.showToast(err.message || 'Delete failed', 'error');
          }
        });
      });
    } else if (tabName === 'drafts') {
      if (drafts.length === 0) {
        tabContainer.innerHTML = `
          <div style="text-align:center; padding:4rem 1rem; color:var(--text-muted);">
            <i class="fa-regular fa-file" style="font-size:3rem; margin-bottom:1rem; opacity:0.4;"></i>
            <h3>No Drafts in Progress</h3>
            <p style="margin:0.5rem 0 1.5rem; color:var(--text-secondary);">All your thoughts are published and live.</p>
            <a href="#/new" class="btn btn-primary">Start a New Draft</a>
          </div>
        `;
        return;
      }

      tabContainer.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:1rem;">
          ${drafts.map(d => `
            <div class="comment-card" style="display:flex; align-items:center; justify-content:space-between; gap:1.5rem; flex-wrap:wrap;">
              <div style="flex:1;">
                <span class="badge badge-purple" style="font-size:0.7rem; margin-bottom:0.4rem;">Draft</span>
                <h3 style="font-size:1.15rem; margin-bottom:0.25rem;">${d.title}</h3>
                <div style="font-size:0.82rem; color:var(--text-muted);">Last updated ${new Date(d.updated_at || d.created_at).toLocaleDateString()}</div>
              </div>
              <div style="display:flex; gap:0.5rem;">
                <a href="#/edit/${d.id}" class="btn btn-primary" style="padding:0.35rem 0.95rem; font-size:0.82rem;"><i class="fa-solid fa-pen"></i> Continue Writing</a>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    } else if (tabName === 'bookmarks') {
      if (bookmarks.length === 0) {
        tabContainer.innerHTML = `
          <div style="text-align:center; padding:4rem 1rem; color:var(--text-muted);">
            <i class="fa-regular fa-bookmark" style="font-size:3rem; margin-bottom:1rem; opacity:0.4;"></i>
            <h3>No Saved Bookmarks</h3>
            <p style="margin:0.5rem 0 1.5rem; color:var(--text-secondary);">Click the bookmark icon on any article to save it for reading later.</p>
            <a href="#/" class="btn btn-secondary">Browse Articles</a>
          </div>
        `;
        return;
      }

      const grid = document.createElement('div');
      grid.className = 'posts-grid';
      bookmarks.forEach(p => grid.appendChild(createPostCard(p)));
      tabContainer.innerHTML = '';
      tabContainer.appendChild(grid);
    } else if (tabName === 'profile') {
      tabContainer.innerHTML = `
        <div class="comment-card" style="max-width:600px; padding:2rem;">
          <h3 style="margin-bottom:1.5rem;">Profile Settings</h3>
          <form id="profile-edit-form" style="display:flex; flex-direction:column; gap:1.25rem;">
            <div class="form-group">
              <label class="form-label" for="profile-name-input">Display Name</label>
              <input type="text" id="profile-name-input" class="form-input" value="${user.name}" required />
            </div>

            <div class="form-group">
              <label class="form-label" for="profile-avatar-input">Avatar Image URL</label>
              <input type="url" id="profile-avatar-input" class="form-input" value="${user.avatar || ''}" />
            </div>

            <div class="form-group">
              <label class="form-label" for="profile-bio-input">Author Bio</label>
              <textarea id="profile-bio-input" class="form-input" style="min-height:90px; padding:0.75rem;">${user.bio || ''}</textarea>
            </div>

            <button type="submit" class="btn btn-primary" style="align-self:flex-start; margin-top:0.5rem;">
              Save Profile Changes
            </button>
          </form>
        </div>
      `;

      tabContainer.querySelector('#profile-edit-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = tabContainer.querySelector('#profile-name-input').value.trim();
        const avatar = tabContainer.querySelector('#profile-avatar-input').value.trim();
        const bio = tabContainer.querySelector('#profile-bio-input').value.trim();

        try {
          const res = await api.auth.updateProfile({ name, avatar, bio });
          state.user = res.user;
          state.showToast('Profile updated successfully!', 'success');
          state.notify();
          renderDashboardView().then(newEl => container.replaceWith(newEl));
        } catch (err) {
          state.showToast(err.message || 'Failed to update profile.', 'error');
        }
      });
    }
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => renderTab(tab.dataset.tab));
  });

  renderTab('published');
}
