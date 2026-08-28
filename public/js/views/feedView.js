import { api } from '../api.js';
import { createPostCard } from '../components/postCard.js';
import { state } from '../state.js';

export async function renderFeedView(params = {}) {
  const container = document.createElement('div');
  container.className = 'container';

  // Extract query parameters
  const activeCategory = params.category || 'All';
  const activeTag = params.tag || '';
  const activeSearch = params.search || '';
  const activeSort = params.sort || 'latest';
  const currentPage = parseInt(params.page, 10) || 1;

  container.innerHTML = `
    <!-- Hero Section (Show when no search/tag filter is active and on page 1) -->
    ${
      !activeSearch && !activeTag && activeCategory === 'All' && currentPage === 1
        ? `
      <section class="hero-section" id="hero-featured-section">
        <div style="text-align:center; padding:3rem 1rem; color:var(--text-muted);">
          <i class="fa-solid fa-circle-notch fa-spin" style="font-size:2rem; color:var(--accent-cyan);"></i>
        </div>
      </section>
    `
        : ''
    }

    <!-- Search/Tag Indicator Banner -->
    ${
      activeSearch || activeTag
        ? `
      <div style="display:flex; align-items:center; justify-content:space-between; background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:1rem 1.5rem; margin:2rem 0 1rem;">
        <div style="display:flex; align-items:center; gap:0.6rem;">
          <i class="fa-solid ${activeSearch ? 'fa-magnifying-glass' : 'fa-tag'}" style="color:var(--accent-cyan);"></i>
          <span>Filtering by ${activeSearch ? `keyword: <strong>"${activeSearch}"</strong>` : `tag: <strong>#${activeTag}</strong>`}</span>
        </div>
        <a href="#/" class="btn btn-secondary" style="padding:0.35rem 0.85rem; font-size:0.8rem;">
          <i class="fa-solid fa-xmark"></i> Clear Filter
        </a>
      </div>
    `
        : ''
    }

    <!-- Category Filter Bar -->
    <div class="category-filter-bar">
      <div class="category-pills" id="feed-category-pills">
        <button class="category-pill ${activeCategory === 'All' ? 'active' : ''}" data-category="All">All Topics</button>
        <button class="category-pill ${activeCategory === 'Web Development' ? 'active' : ''}" data-category="Web Development">Web Development</button>
        <button class="category-pill ${activeCategory === 'AI & Machine Learning' ? 'active' : ''}" data-category="AI & Machine Learning">AI & Machine Learning</button>
        <button class="category-pill ${activeCategory === 'Backend' ? 'active' : ''}" data-category="Backend">Backend & Systems</button>
        <button class="category-pill ${activeCategory === 'Design & UX' ? 'active' : ''}" data-category="Design & UX">Design & UX</button>
        <button class="category-pill ${activeCategory === 'Leadership & Career' ? 'active' : ''}" data-category="Leadership & Career">Leadership</button>
      </div>

      <div class="feed-controls">
        <select class="select-dropdown" id="feed-sort-select" aria-label="Sort articles">
          <option value="latest" ${activeSort === 'latest' ? 'selected' : ''}>Latest Articles</option>
          <option value="popular" ${activeSort === 'popular' ? 'selected' : ''}>Most Popular (Likes)</option>
          <option value="views" ${activeSort === 'views' ? 'selected' : ''}>Most Viewed</option>
          <option value="comments" ${activeSort === 'comments' ? 'selected' : ''}>Most Discussed</option>
        </select>
      </div>
    </div>

    <!-- Tag Cloud -->
    <div class="tag-cloud-wrapper" id="feed-tag-cloud">
      <span class="tag-cloud-label"><i class="fa-solid fa-fire" style="color:var(--accent-amber);"></i> Trending:</span>
      <div id="tag-cloud-items" style="display:flex; gap:0.4rem; flex-wrap:wrap;"></div>
    </div>

    <!-- Posts Grid Container -->
    <div class="posts-grid" id="posts-grid-container">
      <div style="grid-column: 1 / -1; text-align:center; padding:4rem 0;">
        <i class="fa-solid fa-circle-notch fa-spin" style="font-size:2rem; color:var(--accent-cyan);"></i>
      </div>
    </div>

    <!-- Pagination Controls -->
    <div id="feed-pagination-container" style="display:flex; justify-content:center; align-items:center; gap:1rem; margin-top:3.5rem;"></div>
  `;

  // Attach Category Filter Listeners
  container.querySelectorAll('#feed-category-pills .category-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      const cat = pill.dataset.category;
      if (cat === 'All') {
        window.location.hash = '#/';
      } else {
        window.location.hash = `#/category=${encodeURIComponent(cat)}`;
      }
    });
  });

  // Attach Sort Listener
  const sortSelect = container.querySelector('#feed-sort-select');
  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      const sort = e.target.value;
      const currentHash = window.location.hash || '#/';
      const url = new URL(window.location.href);
      const hashParts = currentHash.replace('#/', '').split('&').filter(p => !p.startsWith('sort=') && p !== '');
      hashParts.push(`sort=${sort}`);
      window.location.hash = `#/${hashParts.join('&')}`;
    });
  }

  // Load Feed Data
  loadFeedContent(container, {
    category: activeCategory !== 'All' ? activeCategory : undefined,
    tag: activeTag || undefined,
    search: activeSearch || undefined,
    sort: activeSort,
    page: currentPage
  });

  return container;
}

async function loadFeedContent(container, queryParams) {
  try {
    const [postsRes, tagsRes] = await Promise.all([
      api.posts.list(queryParams),
      api.meta.getTags()
    ]);

    const { posts, pagination } = postsRes;
    const gridContainer = container.querySelector('#posts-grid-container');
    const heroSection = container.querySelector('#hero-featured-section');
    const tagCloud = container.querySelector('#tag-cloud-items');

    // Populate Tag Cloud
    if (tagCloud && tagsRes.tags) {
      tagCloud.innerHTML = tagsRes.tags.slice(0, 8).map(t => `
        <span class="tag-chip ${queryParams.tag === t.name ? 'active' : ''}" data-tag="${t.name}">#${t.name}</span>
      `).join('');

      tagCloud.querySelectorAll('.tag-chip').forEach(chip => {
        chip.addEventListener('click', () => {
          window.location.hash = `#/tag=${encodeURIComponent(chip.dataset.tag)}`;
        });
      });
    }

    // Populate Hero Section with the top featured post
    if (heroSection && posts.length > 0) {
      const featured = posts[0];
      heroSection.innerHTML = `
        <div class="hero-banner">
          <div class="hero-media">
            <a href="#/post/${featured.slug || featured.id}">
              <img src="${featured.cover_image}" alt="${featured.title}" class="hero-img" />
            </a>
          </div>
          <div class="hero-content">
            <div style="display:flex; align-items:center; gap:0.75rem; margin-bottom:0.75rem;">
              <span class="badge badge-cyan">${featured.category}</span>
              <span style="font-size:0.8rem; color:var(--text-muted);"><i class="fa-solid fa-bolt" style="color:var(--accent-amber);"></i> Featured Insight</span>
            </div>

            <h1 class="hero-title">
              <a href="#/post/${featured.slug || featured.id}">${featured.title}</a>
            </h1>

            <p class="hero-excerpt">${featured.subtitle || ''}</p>

            <div style="display:flex; align-items:center; justify-content:space-between; margin-top:1.5rem;">
              <div class="author-meta">
                <a href="#/author/${featured.author_username}">
                  <img src="${featured.author_avatar}" alt="${featured.author_name}" class="avatar-img" />
                </a>
                <div class="author-meta-info">
                  <a href="#/author/${featured.author_username}" class="author-meta-name">${featured.author_name}</a>
                  <div class="author-meta-details">
                    <span>${new Date(featured.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                    <span>•</span>
                    <span>${featured.reading_time} min read</span>
                  </div>
                </div>
              </div>

              <a href="#/post/${featured.slug || featured.id}" class="btn btn-primary" style="padding:0.5rem 1.25rem; font-size:0.88rem;">
                <span>Read Story</span>
                <i class="fa-solid fa-arrow-right"></i>
              </a>
            </div>
          </div>
        </div>
      `;
    }

    // Populate Post Cards Grid
    gridContainer.innerHTML = '';
    if (posts.length === 0) {
      gridContainer.innerHTML = `
        <div style="grid-column: 1 / -1; text-align:center; padding:4rem 1rem; color:var(--text-muted);">
          <i class="fa-regular fa-folder-open" style="font-size:3rem; margin-bottom:1rem; opacity:0.4;"></i>
          <h3 style="margin-bottom:0.5rem;">No Articles Found</h3>
          <p style="color:var(--text-secondary); max-width:400px; margin:0 auto 1.5rem;">We couldn't find any articles matching your selected criteria.</p>
          <a href="#/" class="btn btn-secondary">Explore All Articles</a>
        </div>
      `;
      return;
    }

    // If hero rendered the first post, render the rest in grid (or all if filtered)
    const postsToRender = heroSection ? posts.slice(1) : posts;

    if (postsToRender.length === 0 && heroSection) {
      // If only 1 post existed, render it in grid too
      posts.forEach(p => gridContainer.appendChild(createPostCard(p)));
    } else {
      postsToRender.forEach(p => gridContainer.appendChild(createPostCard(p)));
    }

    // Populate Pagination
    const paginationContainer = container.querySelector('#feed-pagination-container');
    if (pagination && pagination.totalPages > 1) {
      paginationContainer.innerHTML = `
        <button class="btn btn-secondary" id="page-prev-btn" ${pagination.page <= 1 ? 'disabled style="opacity:0.5; cursor:not-allowed;"' : ''}>
          <i class="fa-solid fa-arrow-left"></i> Previous
        </button>
        <span style="font-size:0.9rem; color:var(--text-secondary); font-weight:600;">
          Page ${pagination.page} of ${pagination.totalPages}
        </span>
        <button class="btn btn-secondary" id="page-next-btn" ${pagination.page >= pagination.totalPages ? 'disabled style="opacity:0.5; cursor:not-allowed;"' : ''}>
          Next <i class="fa-solid fa-arrow-right"></i>
        </button>
      `;

      paginationContainer.querySelector('#page-prev-btn')?.addEventListener('click', () => {
        if (pagination.page > 1) {
          updatePageQuery(pagination.page - 1);
        }
      });

      paginationContainer.querySelector('#page-next-btn')?.addEventListener('click', () => {
        if (pagination.page < pagination.totalPages) {
          updatePageQuery(pagination.page + 1);
        }
      });
    }

  } catch (err) {
    console.error('Failed to load feed content', err);
    container.querySelector('#posts-grid-container').innerHTML = `
      <div style="grid-column: 1 / -1; text-align:center; padding:3rem; color:var(--accent-rose);">
        <i class="fa-solid fa-triangle-exclamation" style="font-size:2.5rem; margin-bottom:0.75rem;"></i>
        <p>Failed to load articles. Please check your connection and try again.</p>
      </div>
    `;
  }
}

function updatePageQuery(newPage) {
  const currentHash = window.location.hash || '#/';
  const parts = currentHash.replace('#/', '').split('&').filter(p => !p.startsWith('page=') && p !== '');
  parts.push(`page=${newPage}`);
  window.location.hash = `#/${parts.join('&')}`;
}
