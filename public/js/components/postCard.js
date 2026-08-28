import { api } from '../api.js';
import { state } from '../state.js';
import { openAuthModal } from './authModal.js';

export function createPostCard(post) {
  const card = document.createElement('article');
  card.className = 'post-card';
  card.dataset.id = post.id;

  // Format creation date
  const dateStr = new Date(post.created_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  // Assign category badge color
  let badgeClass = 'badge-cyan';
  if (post.category.includes('AI')) badgeClass = 'badge-purple';
  else if (post.category.includes('Design')) badgeClass = 'badge-pink';
  else if (post.category.includes('Backend')) badgeClass = 'badge-emerald';

  const tags = Array.isArray(post.tags) ? post.tags : [];

  card.innerHTML = `
    <div class="post-card-media">
      <a href="#/post/${post.slug || post.id}">
        <img 
          src="${post.cover_image || 'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=800&auto=format&fit=crop&q=80'}" 
          alt="${post.title}" 
          class="post-card-img" 
          loading="lazy"
        />
      </a>
      <span class="badge ${badgeClass} post-card-category">${post.category}</span>
    </div>

    <div class="post-card-body">
      <h3 class="post-card-title">
        <a href="#/post/${post.slug || post.id}">${post.title}</a>
      </h3>

      <p class="post-card-excerpt">${post.subtitle || ''}</p>

      ${
        tags.length > 0
          ? `
        <div class="post-card-tags">
          ${tags.slice(0, 3).map((t) => `<span class="tag-chip" data-tag="${t}">#${t}</span>`).join('')}
          ${tags.length > 3 ? `<span style="font-size:0.75rem; color:var(--text-muted); align-self:center;">+${tags.length - 3}</span>` : ''}
        </div>
      `
          : ''
      }

      <div class="post-card-footer">
        <div class="author-meta">
          <a href="#/author/${post.author_username}">
            <img src="${post.author_avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'}" alt="${post.author_name}" class="avatar-img" style="width:32px; height:32px;" />
          </a>
          <div class="author-meta-info">
            <a href="#/author/${post.author_username}" class="author-meta-name">${post.author_name}</a>
            <div class="author-meta-details">
              <span>${dateStr}</span>
              <span>•</span>
              <span>${post.reading_time || 3} min read</span>
            </div>
          </div>
        </div>

        <div class="post-interactions">
          <!-- Like Button -->
          <button class="interaction-item card-like-btn ${post.is_liked ? 'liked' : ''}" aria-label="Like post" title="Like">
            <i class="${post.is_liked ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
            <span class="like-counter">${post.likes_count || 0}</span>
          </button>

          <!-- Comments Count -->
          <a href="#/post/${post.slug || post.id}#comments" class="interaction-item" title="Comments">
            <i class="fa-regular fa-comment"></i>
            <span>${post.comments_count || 0}</span>
          </a>

          <!-- Bookmark Button -->
          <button class="interaction-item card-bookmark-btn ${post.is_bookmarked ? 'bookmarked' : ''}" aria-label="Save bookmark" title="Bookmark">
            <i class="${post.is_bookmarked ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i>
          </button>
        </div>
      </div>
    </div>
  `;

  // Attach card interaction listeners
  const likeBtn = card.querySelector('.card-like-btn');
  likeBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!state.user) {
      openAuthModal('signin');
      return;
    }

    try {
      const res = await api.posts.toggleLike(post.id);
      post.is_liked = res.liked;
      post.likes_count = res.likesCount;

      likeBtn.classList.toggle('liked', res.liked);
      const icon = likeBtn.querySelector('i');
      icon.className = `${res.liked ? 'fa-solid' : 'fa-regular'} fa-heart`;
      likeBtn.querySelector('.like-counter').innerText = res.likesCount;

      state.showToast(res.message, 'success', 2000);
    } catch (err) {
      state.showToast(err.message || 'Failed to update like.', 'error');
    }
  });

  const bookmarkBtn = card.querySelector('.card-bookmark-btn');
  bookmarkBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!state.user) {
      openAuthModal('signin');
      return;
    }

    try {
      const res = await api.posts.toggleBookmark(post.id);
      post.is_bookmarked = res.bookmarked;

      bookmarkBtn.classList.toggle('bookmarked', res.bookmarked);
      const icon = bookmarkBtn.querySelector('i');
      icon.className = `${res.bookmarked ? 'fa-solid' : 'fa-regular'} fa-bookmark`;

      state.showToast(res.message, 'success', 2000);
    } catch (err) {
      state.showToast(err.message || 'Failed to update bookmark.', 'error');
    }
  });

  // Tag chip clicks
  card.querySelectorAll('.tag-chip').forEach((chip) => {
    chip.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      window.location.hash = `#/tag=${encodeURIComponent(chip.dataset.tag)}`;
    });
  });

  return card;
}
