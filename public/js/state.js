import { api } from './api.js';

class StateManager {
  constructor() {
    this.user = null;
    this.theme = localStorage.getItem('nexus_theme') || 'dark';
    this.listeners = new Set();
    this.categories = [];
    this.tags = [];
  }

  async init() {
    // Apply theme
    document.documentElement.setAttribute('data-theme', this.theme);

    // Restore user session if token exists
    const token = localStorage.getItem('nexus_token');
    if (token) {
      try {
        const response = await api.auth.getMe();
        this.user = response.user;
      } catch (err) {
        console.warn('Session expired or invalid, clearing credentials.');
        this.logout(false);
      }
    }

    // Load initial metadata
    try {
      const [catRes, tagRes] = await Promise.all([
        api.meta.getCategories(),
        api.meta.getTags()
      ]);
      this.categories = catRes.categories || [];
      this.tags = tagRes.tags || [];
    } catch (e) {
      console.error('Failed to load initial metadata', e);
    }

    this.notify();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    this.listeners.forEach((listener) => listener(this));
  }

  setTheme(newTheme) {
    this.theme = newTheme;
    localStorage.setItem('nexus_theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    this.notify();
  }

  toggleTheme() {
    this.setTheme(this.theme === 'dark' ? 'light' : 'dark');
  }

  login(user, token) {
    this.user = user;
    localStorage.setItem('nexus_token', token);
    this.notify();
    this.showToast(`Welcome back, ${user.name}!`, 'success');
  }

  logout(showToastMsg = true) {
    this.user = null;
    localStorage.removeItem('nexus_token');
    this.notify();
    if (showToastMsg) {
      this.showToast('Logged out successfully.', 'info');
    }
  }

  showToast(message, type = 'info', duration = 3500) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    let icon = 'fa-circle-info';
    if (type === 'success') icon = 'fa-circle-check';
    if (type === 'error') icon = 'fa-triangle-exclamation';

    toast.innerHTML = `
      <i class="fa-solid ${icon}" style="font-size:1.1rem; color: ${type === 'success' ? 'var(--accent-emerald)' : type === 'error' ? 'var(--accent-rose)' : 'var(--accent-cyan)'}"></i>
      <span style="flex:1;">${message}</span>
      <button class="btn-icon" style="width:24px; height:24px; border:none; background:transparent; font-size:0.8rem;" aria-label="Close Toast"><i class="fa-solid fa-xmark"></i></button>
    `;

    toast.querySelector('button').addEventListener('click', () => {
      toast.remove();
    });

    container.appendChild(toast);

    setTimeout(() => {
      if (toast.parentElement) {
        toast.style.animation = 'slideInRight 250ms ease reverse';
        setTimeout(() => toast.remove(), 250);
      }
    }, duration);
  }
}

export const state = new StateManager();
