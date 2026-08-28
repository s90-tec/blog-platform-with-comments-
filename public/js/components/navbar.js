import { state } from '../state.js';
import { openAuthModal } from './authModal.js';
import { api } from '../api.js';

export function renderNavbar() {
  const header = document.getElementById('main-header');
  if (!header) return;

  const user = state.user;
  const isDark = state.theme === 'dark';

  header.innerHTML = `
    <div class="container navbar">
      <!-- Brand Logo -->
      <a href="#/" class="brand-logo" id="nav-brand-logo">
        <span class="logo-icon"><i class="fa-solid fa-bolt"></i></span>
        <span class="logo-text">Nexus<span class="gradient-text">Blog</span></span>
      </a>

      <!-- Search Bar -->
      <div class="nav-search">
        <i class="fa-solid fa-magnifying-glass nav-search-icon"></i>
        <input 
          type="search" 
          id="global-search-input" 
          class="nav-search-input" 
          placeholder="Search articles, tags, authors..." 
          aria-label="Search articles"
        />
      </div>

      <!-- Navigation Actions -->
      <div class="nav-actions">
        <!-- Write Button -->
        <button id="nav-write-btn" class="btn btn-primary" style="padding: 0.5rem 1rem; font-size: 0.88rem;">
          <i class="fa-solid fa-pen-nib"></i>
          <span>Write</span>
        </button>

        <!-- Theme Toggle -->
        <button id="nav-theme-btn" class="btn-icon" aria-label="Toggle theme" title="Toggle theme">
          <i class="fa-solid ${isDark ? 'fa-sun' : 'fa-moon'}"></i>
        </button>

        ${
          user
            ? `
          <!-- Logged In User Avatar Dropdown -->
          <div class="user-menu-wrapper">
            <button id="nav-user-btn" class="user-avatar-btn" aria-label="User menu">
              <img src="${user.avatar}" alt="${user.name}" class="avatar-img" />
              <i class="fa-solid fa-chevron-down" style="font-size: 0.75rem; color: var(--text-muted);"></i>
            </button>

            <div id="user-dropdown-menu" class="user-dropdown">
              <div class="dropdown-header">
                <div class="dropdown-name">${user.name}</div>
                <div class="dropdown-email">@${user.username}</div>
              </div>
              <a href="#/dashboard" class="dropdown-item">
                <i class="fa-solid fa-gauge-high"></i> Dashboard
              </a>
              <a href="#/new" class="dropdown-item">
                <i class="fa-solid fa-feather-pointed"></i> New Article
              </a>
              <a href="#/bookmarks" class="dropdown-item">
                <i class="fa-solid fa-bookmark"></i> Bookmarks
              </a>
              <a href="#/author/${user.username}" class="dropdown-item">
                <i class="fa-solid fa-user"></i> Public Profile
              </a>
              <div class="dropdown-divider"></div>
              <button id="nav-logout-btn" class="dropdown-item" style="color: var(--accent-rose);">
                <i class="fa-solid fa-arrow-right-from-bracket"></i> Sign Out
              </button>
            </div>
          </div>
        `
            : `
          <!-- Quick Demo Login Dropdown -->
          <div class="user-menu-wrapper">
            <button id="nav-demo-btn" class="btn btn-secondary" style="padding: 0.5rem 0.9rem; font-size: 0.85rem;" title="1-Click Demo Accounts">
              <i class="fa-solid fa-wand-magic-sparkles" style="color: var(--accent-cyan);"></i>
              <span>Demo</span>
            </button>

            <div id="demo-dropdown-menu" class="demo-dropdown">
              <div style="font-size: 0.8rem; font-weight: 700; text-transform: uppercase; color: var(--text-muted); margin-bottom: 0.5rem; padding: 0 0.25rem;">
                Select Demo Account
              </div>
              <div class="demo-user-card" data-username="alexrivera">
                <img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80" class="avatar-img" alt="Alex" />
                <div style="flex:1;">
                  <div style="font-weight:600; font-size:0.88rem;">Alex Rivera</div>
                  <div style="font-size:0.75rem; color:var(--text-muted);">Frontend Architect</div>
                </div>
              </div>
              <div class="demo-user-card" data-username="sarahchen">
                <img src="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80" class="avatar-img" alt="Sarah" />
                <div style="flex:1;">
                  <div style="font-weight:600; font-size:0.88rem;">Sarah Chen</div>
                  <div style="font-size:0.75rem; color:var(--text-muted);">AI Engineer</div>
                </div>
              </div>
              <div class="demo-user-card" data-username="davidmiller">
                <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80" class="avatar-img" alt="David" />
                <div style="flex:1;">
                  <div style="font-weight:600; font-size:0.88rem;">David Miller</div>
                  <div style="font-size:0.75rem; color:var(--text-muted);">Backend Systems</div>
                </div>
              </div>
            </div>
          </div>

          <!-- Sign In Button -->
          <button id="nav-signin-btn" class="btn btn-secondary" style="padding: 0.5rem 1rem; font-size: 0.88rem;">
            <span>Sign In</span>
          </button>
        `
        }
      </div>
    </div>
  `;

  // Attach Event Listeners
  const themeBtn = document.getElementById('nav-theme-btn');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => state.toggleTheme());
  }

  const writeBtn = document.getElementById('nav-write-btn');
  if (writeBtn) {
    writeBtn.addEventListener('click', () => {
      if (!state.user) {
        openAuthModal('signin');
      } else {
        window.location.hash = '#/new';
      }
    });
  }

  const signinBtn = document.getElementById('nav-signin-btn');
  if (signinBtn) {
    signinBtn.addEventListener('click', () => openAuthModal('signin'));
  }

  const userBtn = document.getElementById('nav-user-btn');
  const userDropdown = document.getElementById('user-dropdown-menu');
  if (userBtn && userDropdown) {
    userBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      userDropdown.classList.toggle('show');
    });
  }

  const demoBtn = document.getElementById('nav-demo-btn');
  const demoDropdown = document.getElementById('demo-dropdown-menu');
  if (demoBtn && demoDropdown) {
    demoBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      demoDropdown.classList.toggle('show');
    });

    demoDropdown.querySelectorAll('.demo-user-card').forEach((card) => {
      card.addEventListener('click', async () => {
        const username = card.dataset.username;
        try {
          const res = await api.auth.login({
            emailOrUsername: username,
            password: 'password123'
          });
          demoDropdown.classList.remove('show');
          state.login(res.user, res.token);
        } catch (err) {
          state.showToast(err.message || 'Demo login failed', 'error');
        }
      });
    });
  }

  const logoutBtn = document.getElementById('nav-logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      state.logout();
      window.location.hash = '#/';
    });
  }

  // Global search input handling
  const searchInput = document.getElementById('global-search-input');
  if (searchInput) {
    let timeout;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        const query = e.target.value.trim();
        if (query) {
          window.location.hash = `#/search=${encodeURIComponent(query)}`;
        } else if (window.location.hash.startsWith('#/search=')) {
          window.location.hash = '#/';
        }
      }, 350);
    });

    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const query = e.target.value.trim();
        if (query) {
          window.location.hash = `#/search=${encodeURIComponent(query)}`;
        }
      }
    });
  }

  // Close dropdowns on outside click
  document.addEventListener('click', () => {
    if (userDropdown) userDropdown.classList.remove('show');
    if (demoDropdown) demoDropdown.classList.remove('show');
  });
}
