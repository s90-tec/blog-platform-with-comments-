import { api } from '../api.js';
import { state } from '../state.js';

let activeTab = 'signin'; // 'signin' | 'signup'

export function openAuthModal(tab = 'signin') {
  activeTab = tab;
  renderModal();
  const modalContainer = document.getElementById('modal-container');
  if (modalContainer) {
    modalContainer.classList.add('show');
    modalContainer.setAttribute('aria-hidden', 'false');
  }
}

export function closeAuthModal() {
  const modalContainer = document.getElementById('modal-container');
  if (modalContainer) {
    modalContainer.classList.remove('show');
    modalContainer.setAttribute('aria-hidden', 'true');
    modalContainer.innerHTML = '';
  }
}

function renderModal() {
  const container = document.getElementById('modal-container');
  if (!container) return;

  container.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
      <!-- Modal Header -->
      <div class="modal-header">
        <div style="display:flex; align-items:center; gap:0.5rem;">
          <span class="logo-icon" style="width:32px; height:32px; font-size:0.9rem;"><i class="fa-solid fa-bolt"></i></span>
          <h3 id="auth-modal-title" style="font-size:1.25rem;">NexusBlog</h3>
        </div>
        <button id="close-modal-btn" class="btn-icon" style="width:32px; height:32px;" aria-label="Close modal">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <!-- Modal Tabs -->
      <div class="modal-tabs">
        <button class="modal-tab ${activeTab === 'signin' ? 'active' : ''}" id="tab-signin-btn">
          Sign In
        </button>
        <button class="modal-tab ${activeTab === 'signup' ? 'active' : ''}" id="tab-signup-btn">
          Create Account
        </button>
      </div>

      <!-- Modal Body -->
      <div class="modal-body">
        <div id="auth-error-banner" style="display:none; background:rgba(244,63,94,0.15); border:1px solid rgba(244,63,94,0.3); color:var(--accent-rose); padding:0.65rem 0.85rem; border-radius:var(--radius-sm); font-size:0.85rem; margin-bottom:1rem;"></div>

        ${
          activeTab === 'signin'
            ? `
          <!-- Sign In Form -->
          <form id="signin-form" style="display:flex; flex-direction:column; gap:1rem;">
            <div class="form-group">
              <label class="form-label" for="signin-identifier">Email or Username</label>
              <input 
                type="text" 
                id="signin-identifier" 
                name="email" 
                class="form-input" 
                placeholder="alex@example.com or alexrivera" 
                autocomplete="username" 
                required 
              />
            </div>

            <div class="form-group">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <label class="form-label" for="signin-password">Password</label>
              </div>
              <div style="position:relative;">
                <input 
                  type="password" 
                  id="signin-password" 
                  name="password" 
                  class="form-input" 
                  placeholder="••••••••" 
                  autocomplete="current-password" 
                  required 
                />
                <button type="button" id="toggle-signin-password" style="position:absolute; right:0.75rem; top:50%; transform:translateY(-50%); color:var(--text-muted);">
                  <i class="fa-regular fa-eye"></i>
                </button>
              </div>
            </div>

            <button type="submit" class="btn btn-primary" style="width:100%; margin-top:0.5rem; height:46px;">
              <span>Sign In</span>
              <i class="fa-solid fa-arrow-right"></i>
            </button>
          </form>
        `
            : `
          <!-- Sign Up Form -->
          <form id="signup-form" style="display:flex; flex-direction:column; gap:0.9rem;">
            <div class="form-group">
              <label class="form-label" for="signup-name">Full Name</label>
              <input 
                type="text" 
                id="signup-name" 
                name="name" 
                class="form-input" 
                placeholder="Alex Rivera" 
                autocomplete="name" 
                required 
              />
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
              <div class="form-group">
                <label class="form-label" for="signup-username">Username</label>
                <input 
                  type="text" 
                  id="signup-username" 
                  name="username" 
                  class="form-input" 
                  placeholder="alexrivera" 
                  autocomplete="username" 
                  required 
                />
              </div>
              <div class="form-group">
                <label class="form-label" for="signup-email">Email</label>
                <input 
                  type="email" 
                  id="signup-email" 
                  name="email" 
                  class="form-input" 
                  placeholder="alex@example.com" 
                  autocomplete="email" 
                  required 
                />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="signup-password">Password</label>
              <div style="position:relative;">
                <input 
                  type="password" 
                  id="signup-password" 
                  name="password" 
                  class="form-input" 
                  placeholder="Min. 6 characters" 
                  autocomplete="new-password" 
                  required 
                  minlength="6"
                />
                <button type="button" id="toggle-signup-password" style="position:absolute; right:0.75rem; top:50%; transform:translateY(-50%); color:var(--text-muted);">
                  <i class="fa-regular fa-eye"></i>
                </button>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="signup-bio">Bio (Optional)</label>
              <input 
                type="text" 
                id="signup-bio" 
                name="bio" 
                class="form-input" 
                placeholder="Frontend Engineer, writer, open-source enthusiast" 
              />
            </div>

            <button type="submit" class="btn btn-primary" style="width:100%; margin-top:0.5rem; height:46px;">
              <span>Create Account</span>
              <i class="fa-solid fa-arrow-right"></i>
            </button>
          </form>
        `
        }

        <!-- 1-Click Quick Demo Accounts -->
        <div class="quick-demo-section">
          <div class="quick-demo-title">
            <i class="fa-solid fa-wand-magic-sparkles" style="color:var(--accent-cyan);"></i> Quick 1-Click Demo Accounts
          </div>
          <div class="quick-demo-grid">
            <button class="demo-login-chip modal-demo-btn" data-username="alexrivera">
              <img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80" style="width:24px; height:24px; border-radius:50%;" alt="Alex" />
              <span>Alex (Frontend)</span>
            </button>
            <button class="demo-login-chip modal-demo-btn" data-username="sarahchen">
              <img src="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&auto=format&fit=crop&q=80" style="width:24px; height:24px; border-radius:50%;" alt="Sarah" />
              <span>Sarah (AI)</span>
            </button>
            <button class="demo-login-chip modal-demo-btn" data-username="davidmiller">
              <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80" style="width:24px; height:24px; border-radius:50%;" alt="David" />
              <span>David (Backend)</span>
            </button>
            <button class="demo-login-chip modal-demo-btn" data-username="elenarossi">
              <img src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80" style="width:24px; height:24px; border-radius:50%;" alt="Elena" />
              <span>Elena (UX Design)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  // Attach Modal Listeners
  document.getElementById('close-modal-btn')?.addEventListener('click', closeAuthModal);
  container.addEventListener('click', (e) => {
    if (e.target === container) closeAuthModal();
  });

  document.getElementById('tab-signin-btn')?.addEventListener('click', () => {
    activeTab = 'signin';
    renderModal();
  });

  document.getElementById('tab-signup-btn')?.addEventListener('click', () => {
    activeTab = 'signup';
    renderModal();
  });

  // Password visibility toggles
  const togglePassBtn = document.getElementById('toggle-signin-password') || document.getElementById('toggle-signup-password');
  if (togglePassBtn) {
    togglePassBtn.addEventListener('click', () => {
      const input = document.getElementById('signin-password') || document.getElementById('signup-password');
      if (input) {
        if (input.type === 'password') {
          input.type = 'text';
          togglePassBtn.innerHTML = '<i class="fa-regular fa-eye-slash"></i>';
        } else {
          input.type = 'password';
          togglePassBtn.innerHTML = '<i class="fa-regular fa-eye"></i>';
        }
      }
    });
  }

  // Handle Demo Quick Logins
  container.querySelectorAll('.modal-demo-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const username = btn.dataset.username;
      try {
        const res = await api.auth.login({
          emailOrUsername: username,
          password: 'password123'
        });
        closeAuthModal();
        state.login(res.user, res.token);
      } catch (err) {
        showError(err.message || 'Demo sign in failed.');
      }
    });
  });

  // Sign In submit
  const signinForm = document.getElementById('signin-form');
  if (signinForm) {
    signinForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const identifier = document.getElementById('signin-identifier').value.trim();
      const password = document.getElementById('signin-password').value;

      try {
        const res = await api.auth.login({
          emailOrUsername: identifier,
          password
        });
        closeAuthModal();
        state.login(res.user, res.token);
      } catch (err) {
        showError(err.message || 'Invalid credentials.');
      }
    });
  }

  // Sign Up submit
  const signupForm = document.getElementById('signup-form');
  if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('signup-name').value.trim();
      const username = document.getElementById('signup-username').value.trim();
      const email = document.getElementById('signup-email').value.trim();
      const password = document.getElementById('signup-password').value;
      const bio = document.getElementById('signup-bio').value.trim();

      try {
        const res = await api.auth.register({
          name,
          username,
          email,
          password,
          bio
        });
        closeAuthModal();
        state.login(res.user, res.token);
      } catch (err) {
        showError(err.message || 'Registration failed.');
      }
    });
  }
}

function showError(msg) {
  const banner = document.getElementById('auth-error-banner');
  if (banner) {
    banner.innerText = msg;
    banner.style.display = 'block';
  }
}

// ESC to close modal
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeAuthModal();
  }
});
