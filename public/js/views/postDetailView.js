import { api } from '../api.js';
import { state } from '../state.js';
import { renderMarkdown } from '../markdown.js';
import { openAuthModal } from '../components/authModal.js';
import { renderCommentsSection } from '../components/comments.js';
import { createPostCard } from '../components/postCard.js';

export async function renderPostDetailView(identifier) {
  const container = document.createElement('div');
  container.className = 'container';

  container.innerHTML = `
    <div style="text-align:center; padding:5rem 0;">
      <i class="fa-solid fa-circle-notch fa-spin" style="font-size:2.5rem; color:var(--accent-cyan);"></i>
      <p style="margin-top:1rem; color:var(--text-secondary);">Loading article...</p>
    </div>
  `;

  // Fetch post details and comments concurrently
  try {
    const data = await api.posts.get(identifier);
    const post = data.post;
    const relatedPosts = data.relatedPosts || [];

    const commentsData = await api.comments.list(post.id);

    renderFullPost(container, post, commentsData, relatedPosts);
  } catch (err) {
    console.error('Failed to load post', err);
    container.innerHTML = `
      <div style="text-align:center; padding:5rem 1rem;">
        <i class="fa-solid fa-file-circle-xmark" style="font-size:3rem; color:var(--accent-rose); margin-bottom:1rem;"></i>
        <h2 style="margin-bottom:0.75rem;">Article Not Found</h2>
        <p style="color:var(--text-secondary); margin-bottom:1.5rem;">${err.message || 'The article you are looking for does not exist or has been removed.'}</p>
        <a href="#/" class="btn btn-primary">Back to Home Feed</a>
      </div>
    `;
  }

  return container;
}

function renderFullPost(container, post, commentsData, relatedPosts) {
  const user = state.user;
  const isAuthor = user && user.id === post.author_id;
  const canEdit = isAuthor || (user && user.role === 'admin');

  const dateStr = new Date(post.created_at).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });

  const parsedMarkdown = renderMarkdown(post.content);
  const tags = Array.isArray(post.tags) ? post.tags : [];

  container.innerHTML = `
    <div class="article-reader-container">
      <!-- Article Header -->
      <header class="article-header">
        <div style="display:flex; align-items:center; justify-content:center; gap:0.75rem; margin-bottom:1rem;">
          <span class="badge badge-cyan">${post.category}</span>
          <span style="font-size:0.85rem; color:var(--text-muted);"><i class="fa-regular fa-clock"></i> ${post.reading_time || 3} min read</span>
          <span style="font-size:0.85rem; color:var(--text-muted);"><i class="fa-regular fa-eye"></i> ${post.views_count} views</span>
        </div>

        <h1 class="article-title">${post.title}</h1>
        ${post.subtitle ? `<p class="article-subtitle">${post.subtitle}</p>` : ''}

        <div class="article-author-bar">
          <div class="author-meta">
            <a href="#/author/${post.author_username}">
              <img src="${post.author_avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'}" alt="${post.author_name}" class="avatar-img" style="width:44px; height:44px;" />
            </a>
            <div class="author-meta-info" style="text-align:left;">
              <a href="#/author/${post.author_username}" class="author-meta-name" style="font-size:1rem;">${post.author_name}</a>
              <div class="author-meta-details">
                <span>Published on ${dateStr}</span>
              </div>
            </div>
          </div>

          ${
            canEdit
              ? `
            <div style="display:flex; gap:0.5rem; margin-left:auto;">
              <a href="#/edit/${post.id}" class="btn btn-secondary" style="padding:0.4rem 0.9rem; font-size:0.85rem;">
                <i class="fa-solid fa-pen"></i> Edit
              </a>
              <button id="delete-post-btn" class="btn btn-danger" style="padding:0.4rem 0.9rem; font-size:0.85rem;">
                <i class="fa-regular fa-trash-can"></i> Delete
              </button>
            </div>
          `
              : ''
          }
        </div>
      </header>

      <!-- Cover Image -->
      ${
        post.cover_image
          ? `
        <div class="article-hero-img-wrapper">
          <img src="${post.cover_image}" alt="${post.title}" class="article-hero-img" />
        </div>
      `
          : ''
      }

      <!-- Article Rendered Body -->
      <article class="markdown-body" id="article-markdown-body">
        ${parsedMarkdown}
      </article>

      <!-- Tags Section -->
      ${
        tags.length > 0
          ? `
        <div style="margin:3rem 0 2rem; display:flex; align-items:center; gap:0.6rem; flex-wrap:wrap;">
          <span style="font-weight:600; font-size:0.9rem; color:var(--text-muted);">Tagged:</span>
          ${tags.map((t) => `<a href="#/tag=${encodeURIComponent(t)}" class="tag-chip">#${t}</a>`).join('')}
        </div>
      `
          : ''
      }

      <!-- Author Bio Box -->
      <div class="author-profile-box">
        <a href="#/author/${post.author_username}">
          <img src="${post.author_avatar}" alt="${post.author_name}" class="author-profile-avatar" />
        </a>
        <div style="flex:1;">
          <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.5rem;">
            <div>
              <h3 style="font-size:1.2rem;">Written by <a href="#/author/${post.author_username}" style="color:var(--text-primary);">${post.author_name}</a></h3>
              <span style="font-size:0.82rem; color:var(--accent-cyan);">@${post.author_username}</span>
            </div>
            <a href="#/author/${post.author_username}" class="btn btn-secondary" style="padding:0.4rem 1rem; font-size:0.85rem;">
              View Profile & Articles
            </a>
          </div>
          <p class="author-profile-bio">${post.author_bio || 'Author at NexusBlog.'}</p>
        </div>
      </div>

      <!-- Comments Thread Container -->
      <div id="article-comments-mount"></div>

      <!-- Related Posts Section -->
      ${
        relatedPosts.length > 0
          ? `
        <div style="margin-top:4rem; padding-top:3rem; border-top:1px solid var(--border-color);">
          <h3 style="font-size:1.5rem; margin-bottom:1.5rem;">Related in <span class="gradient-text">${post.category}</span></h3>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:1.5rem;">
            ${relatedPosts.map(rp => `
              <div class="post-card" style="border-radius:var(--radius-md);">
                <a href="#/post/${rp.slug || rp.id}" style="aspect-ratio:16/9; overflow:hidden; display:block;">
                  <img src="${rp.cover_image}" alt="${rp.title}" style="width:100%; height:100%; object-fit:cover;" />
                </a>
                <div style="padding:1rem;">
                  <h4 style="font-size:1rem; margin-bottom:0.4rem;">
                    <a href="#/post/${rp.slug || rp.id}">${rp.title}</a>
                  </h4>
                  <div style="font-size:0.8rem; color:var(--text-muted);">${rp.author_name} • ${rp.reading_time}m read</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `
          : ''
      }
    </div>

    <!-- Floating Action Bar -->
    <div class="floating-action-bar" id="post-action-bar">
      <!-- Like Button -->
      <button class="action-bar-btn ${post.is_liked ? 'liked' : ''}" id="bar-like-btn" title="Like article">
        <i class="${post.is_liked ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
        <span id="bar-like-count">${post.likes_count || 0}</span>
      </button>

      <!-- Bookmark Button -->
      <button class="action-bar-btn ${post.is_bookmarked ? 'bookmarked' : ''}" id="bar-bookmark-btn" title="Save bookmark">
        <i class="${post.is_bookmarked ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i>
      </button>

      <!-- Comments Scroll Button -->
      <button class="action-bar-btn" id="bar-comments-btn" title="Scroll to discussion">
        <i class="fa-regular fa-comment"></i>
        <span id="bar-comments-count">${commentsData.totalCount || 0}</span>
      </button>

      <div style="width:1px; height:20px; background:var(--border-color); margin:0 0.2rem;"></div>

      <!-- Share Button -->
      <button class="action-bar-btn" id="bar-share-btn" title="Copy share link">
        <i class="fa-solid fa-arrow-up-from-bracket"></i>
      </button>

      <!-- Scroll Top Button -->
      <button class="action-bar-btn" id="bar-scroll-top-btn" title="Scroll to top">
        <i class="fa-solid fa-arrow-up"></i>
      </button>
    </div>
  `;

  // Attach Reading Progress Bar listener
  setupReadingProgressBar();

  // Mount Comments Section
  const commentsMount = container.querySelector('#article-comments-mount');
  const refreshComments = async () => {
    try {
      const refreshedData = await api.comments.list(post.id);
      commentsMount.innerHTML = '';
      commentsMount.appendChild(
        renderCommentsSection(post.id, post.author_id, refreshedData, refreshComments)
      );
      const barCommentsCount = container.querySelector('#bar-comments-count');
      if (barCommentsCount) barCommentsCount.innerText = refreshedData.totalCount;
    } catch (e) {
      console.error('Failed to refresh comments', e);
    }
  };

  commentsMount.appendChild(
    renderCommentsSection(post.id, post.author_id, commentsData, refreshComments)
  );

  // Floating Action Bar Interactions
  const likeBtn = container.querySelector('#bar-like-btn');
  likeBtn.addEventListener('click', async () => {
    if (!state.user) {
      openAuthModal('signin');
      return;
    }
    try {
      const res = await api.posts.toggleLike(post.id);
      post.is_liked = res.liked;
      post.likes_count = res.likesCount;
      likeBtn.classList.toggle('liked', res.liked);
      likeBtn.querySelector('i').className = `${res.liked ? 'fa-solid' : 'fa-regular'} fa-heart`;
      container.querySelector('#bar-like-count').innerText = res.likesCount;
      state.showToast(res.message, 'success', 2000);
    } catch (err) {
      state.showToast(err.message || 'Failed to update like.', 'error');
    }
  });

  const bookmarkBtn = container.querySelector('#bar-bookmark-btn');
  bookmarkBtn.addEventListener('click', async () => {
    if (!state.user) {
      openAuthModal('signin');
      return;
    }
    try {
      const res = await api.posts.toggleBookmark(post.id);
      post.is_bookmarked = res.bookmarked;
      bookmarkBtn.classList.toggle('bookmarked', res.bookmarked);
      bookmarkBtn.querySelector('i').className = `${res.bookmarked ? 'fa-solid' : 'fa-regular'} fa-bookmark`;
      state.showToast(res.message, 'success', 2000);
    } catch (err) {
      state.showToast(err.message || 'Failed to update bookmark.', 'error');
    }
  });

  container.querySelector('#bar-comments-btn').addEventListener('click', () => {
    document.getElementById('comments')?.scrollIntoView({ behavior: 'smooth' });
  });

  container.querySelector('#bar-share-btn').addEventListener('click', () => {
    navigator.clipboard.writeText(window.location.href);
    state.showToast('Article URL copied to clipboard!', 'success', 2500);
  });

  container.querySelector('#bar-scroll-top-btn').addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Delete Post Handler
  const deletePostBtn = container.querySelector('#delete-post-btn');
  if (deletePostBtn) {
    deletePostBtn.addEventListener('click', async () => {
      if (!confirm('Are you sure you want to delete this article? This action cannot be undone.')) return;
      try {
        await api.posts.delete(post.id);
        state.showToast('Article deleted successfully.', 'info');
        window.location.hash = '#/';
      } catch (err) {
        state.showToast(err.message || 'Failed to delete article.', 'error');
      }
    });
  }
}

function setupReadingProgressBar() {
  const progressBar = document.getElementById('reading-progress-bar');
  if (!progressBar) return;

  const updateProgress = () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (docHeight > 0) {
      const progress = Math.min(100, Math.max(0, (scrollTop / docHeight) * 100));
      progressBar.style.width = `${progress}%`;
    }
  };

  window.addEventListener('scroll', updateProgress, { passive: true });
}
