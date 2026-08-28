import { state } from './state.js';
import { renderNavbar } from './components/navbar.js';
import { handleRouting } from './router.js';

async function bootstrap() {
  // Initialize state (user session, theme, metadata)
  await state.init();

  // Render navigation bar
  renderNavbar();

  // Re-render navbar whenever user state or theme changes
  state.subscribe(() => {
    renderNavbar();
  });

  // Handle hash changes
  window.addEventListener('hashchange', () => {
    handleRouting();
  });

  // Initial route execution
  handleRouting();

  console.log('⚡ NexusBlog Platform initialized successfully.');
}

// Start application when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
