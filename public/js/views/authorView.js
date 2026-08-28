import { api } from '../api.js';
import { createPostCard } from '../components/postCard.js';

export async function renderAuthorView(username) {
  const container = document.createElement('div');
  container.className = 'container';

  container.innerHTML = `
    <div style="text-align:center; padding:4rem 0;">
      <i class="fa-solid fa-circle-notch fa-spin" style="font-size:2rem; color:var(--accent-cyan);"></i>
    </div>
  `;

  try {
    const data = await api.users.getProfile(username);
    const { user, stats, posts } = data;

    container.innerHTML = `
      <div class="dashboard-container">
        <!-- Author Profile Banner -->
        <div class="profile-header-card">
          <div class="profile-user-left">
            <img src="${user.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=' + user.username}" alt="${user.name}" class="profile-avatar-large" />
            <div>
              <h1 style="font-size:1.85rem;">${user.name}</h1>
              <div style="color:var(--accent-cyan); font-size:0.95rem; margin-top:0.2rem;">@${user.username}</div>
              <p style="color:var(--text-secondary); margin-top:0.6rem; max-width:600px; font-size:1rem; line-height:1.6;">${user.bio || 'Author on NexusBlog.'}</p>
            </div>
          </div>

          <div style="display:flex; gap:1rem;">
            <div class="stat-card" style="padding:0.75rem 1.25rem;">
              <div>
                <div class="stat-num" style="font-size:1.3rem;">${stats.totalPosts || 0}</div>
                <div class="stat-label">Articles</div>
              </div>
            </div>
            <div class="stat-card" style="padding:0.75rem 1.25rem;">
              <div>
                <div class="stat-num" style="font-size:1.3rem;">${stats.totalLikes || 0}</div>
                <div class="stat-label">Total Likes</div>
              </div>
            </div>
          </div>
        </div>

        <h2 style="font-size:1.4rem; margin:2.5rem 0 1.5rem; display:flex; align-items:center; gap:0.5rem;">
          <i class="fa-solid fa-newspaper" style="color:var(--accent-cyan);"></i>
          <span>Articles by ${user.name}</span>
        </h2>

        <div class="posts-grid" id="author-posts-grid"></div>
      </div>
    `;

    const grid = container.querySelector('#author-posts-grid');
    if (posts.length === 0) {
      grid.innerHTML = `
        <div style="grid-column:1/-1; text-align:center; padding:3rem; color:var(--text-muted);">
          <p>No articles published yet by this author.</p>
        </div>
      `;
    } else {
      posts.forEach(p => grid.appendChild(createPostCard(p)));
    }
  } catch (err) {
    console.error('Failed to load author profile', err);
    container.innerHTML = `
      <div style="text-align:center; padding:5rem 1rem;">
        <i class="fa-solid fa-user-xmark" style="font-size:3rem; color:var(--accent-rose); margin-bottom:1rem;"></i>
        <h2>Author Not Found</h2>
        <p style="color:var(--text-secondary); margin:0.5rem 0 1.5rem;">The author profile you requested does not exist.</p>
        <a href="#/" class="btn btn-primary">Back to Feed</a>
      </div>
    `;
  }

  return container;
}
