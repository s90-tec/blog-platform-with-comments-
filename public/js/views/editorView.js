import { api } from '../api.js';
import { state } from '../state.js';
import { renderMarkdown } from '../markdown.js';
import { openAuthModal } from '../components/authModal.js';

const PRESET_COVERS = [
  { name: 'CSS / Frontend', url: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=1200&auto=format&fit=crop&q=80' },
  { name: 'AI / Neural', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80' },
  { name: 'Backend / Server', url: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=1200&auto=format&fit=crop&q=80' },
  { name: 'Design / UX', url: 'https://images.unsplash.com/photo-1545235617-9465d2a55698?w=1200&auto=format&fit=crop&q=80' },
  { name: 'Team / Strategy', url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1200&auto=format&fit=crop&q=80' },
  { name: 'Minimal Dark', url: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1200&auto=format&fit=crop&q=80' }
];

export async function renderEditorView(editPostId = null) {
  const container = document.createElement('div');
  container.className = 'container';

  if (!state.user) {
    container.innerHTML = `
      <div style="text-align:center; padding:5rem 1rem;">
        <i class="fa-solid fa-lock" style="font-size:3rem; color:var(--accent-cyan); margin-bottom:1.5rem;"></i>
        <h2 style="margin-bottom:0.75rem;">Sign In Required</h2>
        <p style="color:var(--text-secondary); max-width:460px; margin:0 auto 1.5rem;">You need to be signed in to create or edit articles on NexusBlog.</p>
        <button id="editor-auth-prompt-btn" class="btn btn-primary">Sign In / Create Account</button>
      </div>
    `;
    container.querySelector('#editor-auth-prompt-btn')?.addEventListener('click', () => openAuthModal('signin'));
    return container;
  }

  let postToEdit = null;
  if (editPostId) {
    try {
      const data = await api.posts.get(editPostId);
      postToEdit = data.post;

      if (postToEdit.author_id !== state.user.id && state.user.role !== 'admin') {
        container.innerHTML = `
          <div style="text-align:center; padding:5rem 1rem;">
            <i class="fa-solid fa-shield-halved" style="font-size:3rem; color:var(--accent-rose); margin-bottom:1rem;"></i>
            <h2>Unauthorized</h2>
            <p style="color:var(--text-secondary); margin-top:0.5rem;">You do not have permission to edit this article.</p>
          </div>
        `;
        return container;
      }
    } catch (err) {
      container.innerHTML = `
        <div style="text-align:center; padding:5rem 1rem;">
          <h2>Article not found</h2>
        </div>
      `;
      return container;
    }
  }

  const initialTitle = postToEdit ? postToEdit.title : '';
  const initialSubtitle = postToEdit ? postToEdit.subtitle : '';
  const initialCategory = postToEdit ? postToEdit.category : 'Web Development';
  const initialTags = postToEdit ? (Array.isArray(postToEdit.tags) ? postToEdit.tags : []) : ['WebDev', 'JavaScript'];
  const initialCover = postToEdit ? postToEdit.cover_image : PRESET_COVERS[0].url;
  const initialContent = postToEdit
    ? postToEdit.content
    : `# Enter Your Article Title Here

Start writing your technical article using **Markdown** formatting.

## Key Features & Architecture

- First major point or architecture concept
- Code sample or benchmark comparison

\`\`\`javascript
// Example code snippet
function calculateMetrics(data) {
  return data.map(item => item * 2);
}
\`\`\`

> Write your concluding thoughts and takeaways here.`;

  container.innerHTML = `
    <div class="editor-container">
      <div class="editor-header">
        <div>
          <h2 style="font-size:1.75rem;">${postToEdit ? 'Edit Article' : 'Write New Article'}</h2>
          <p style="color:var(--text-secondary); font-size:0.9rem;">Share your knowledge, tutorials, or engineering deep-dives.</p>
        </div>
        <div style="display:flex; align-items:center; gap:0.75rem;">
          <button type="button" class="btn btn-secondary" id="save-draft-btn">Save Draft</button>
          <button type="button" class="btn btn-primary" id="publish-post-btn">
            <i class="fa-solid fa-cloud-arrow-up"></i>
            <span>${postToEdit ? 'Update Article' : 'Publish Article'}</span>
          </button>
        </div>
      </div>

      <form id="editor-main-form" class="editor-form">
        <!-- Title Input -->
        <div class="form-group">
          <input 
            type="text" 
            id="editor-title" 
            class="form-input editor-title-input" 
            placeholder="Article Title..." 
            value="${escapeHtmlAttr(initialTitle)}" 
            required 
          />
        </div>

        <!-- Subtitle Input -->
        <div class="form-group">
          <input 
            type="text" 
            id="editor-subtitle" 
            class="form-input" 
            placeholder="Brief subtitle or summary (shown in cards & previews)..." 
            value="${escapeHtmlAttr(initialSubtitle)}" 
          />
        </div>

        <!-- Category & Cover Image Grid -->
        <div style="display:grid; grid-template-columns:1fr 2fr; gap:1.25rem;">
          <!-- Category -->
          <div class="form-group">
            <label class="form-label" for="editor-category">Category</label>
            <select id="editor-category" class="form-input">
              <option value="Web Development" ${initialCategory === 'Web Development' ? 'selected' : ''}>Web Development</option>
              <option value="AI & Machine Learning" ${initialCategory === 'AI & Machine Learning' ? 'selected' : ''}>AI & Machine Learning</option>
              <option value="Backend" ${initialCategory === 'Backend' ? 'selected' : ''}>Backend & Systems</option>
              <option value="Design & UX" ${initialCategory === 'Design & UX' ? 'selected' : ''}>Design & UX</option>
              <option value="Leadership & Career" ${initialCategory === 'Leadership & Career' ? 'selected' : ''}>Leadership & Career</option>
              <option value="Tutorials" ${initialCategory === 'Tutorials' ? 'selected' : ''}>Tutorials & Tips</option>
            </select>
          </div>

          <!-- Cover Image URL -->
          <div class="form-group">
            <label class="form-label" for="editor-cover-url">Cover Image URL</label>
            <input 
              type="url" 
              id="editor-cover-url" 
              class="form-input" 
              placeholder="https://images.unsplash.com/..." 
              value="${escapeHtmlAttr(initialCover)}" 
            />
          </div>
        </div>

        <!-- Preset Cover Selector -->
        <div>
          <div style="font-size:0.8rem; color:var(--text-muted); margin-bottom:0.4rem;">Or choose a curated cover preset:</div>
          <div class="preset-images-grid" id="cover-presets-container">
            ${PRESET_COVERS.map(p => `
              <div class="preset-thumb ${initialCover === p.url ? 'active' : ''}" data-url="${p.url}" title="${p.name}">
                <img src="${p.url}" alt="${p.name}" />
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Tag Chips Input -->
        <div class="form-group">
          <label class="form-label">Tags (Type tag & press Enter)</label>
          <div class="tag-input-container" id="editor-tag-container">
            <input type="text" id="editor-tag-input" class="tag-input-field" placeholder="Add tag (e.g. JavaScript, CSS)..." />
          </div>
        </div>

        <!-- Editor Toolbar & Split View -->
        <div class="form-group" style="margin-top:0.5rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.4rem;">
            <label class="form-label">Article Content (Markdown)</label>
            <div style="font-size:0.82rem; color:var(--text-muted);" id="word-count-badge">0 words • 1 min read</div>
          </div>

          <div class="editor-toolbar" id="editor-toolbar">
            <button type="button" class="toolbar-btn" data-syntax="**" title="Bold"><i class="fa-solid fa-bold"></i></button>
            <button type="button" class="toolbar-btn" data-syntax="*" title="Italic"><i class="fa-solid fa-italic"></i></button>
            <button type="button" class="toolbar-btn" data-syntax="## " title="Heading 2"><i class="fa-solid fa-heading"></i></button>
            <button type="button" class="toolbar-btn" data-syntax="> " title="Quote"><i class="fa-solid fa-quote-left"></i></button>
            <button type="button" class="toolbar-btn" data-syntax="\`\`\`javascript\n" data-syntax-end="\n\`\`\`" title="Code Block"><i class="fa-solid fa-code"></i></button>
            <button type="button" class="toolbar-btn" data-syntax="[Link Title](https://example.com)" title="Link"><i class="fa-solid fa-link"></i></button>
            <button type="button" class="toolbar-btn" data-syntax="- " title="Bullet List"><i class="fa-solid fa-list-ul"></i></button>
            <button type="button" class="toolbar-btn" data-syntax="| Column 1 | Column 2 |\n| :--- | :--- |\n| Value 1 | Value 2 |" title="Table"><i class="fa-solid fa-table"></i></button>
          </div>

          <div class="editor-split-wrapper">
            <textarea id="editor-content-textarea" class="editor-textarea" placeholder="Write article in Markdown...">${escapeHtmlText(initialContent)}</textarea>
            <div id="editor-live-preview" class="editor-preview-box markdown-body"></div>
          </div>
        </div>
      </form>
    </div>
  `;

  // Handle Tags State
  const tagsList = [...initialTags];
  const tagContainer = container.querySelector('#editor-tag-container');
  const tagInput = container.querySelector('#editor-tag-input');

  function renderTagChips() {
    // Remove existing chips
    tagContainer.querySelectorAll('.tag-chip').forEach(c => c.remove());
    tagsList.forEach((tag, idx) => {
      const chip = document.createElement('span');
      chip.className = 'tag-chip';
      chip.innerHTML = `#${tag} <i class="fa-solid fa-xmark" style="font-size:0.7rem; margin-left:0.3rem; cursor:pointer;"></i>`;
      chip.querySelector('i').addEventListener('click', () => {
        tagsList.splice(idx, 1);
        renderTagChips();
      });
      tagContainer.insertBefore(chip, tagInput);
    });
  }

  tagInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const val = tagInput.value.trim().replace(/,/g, '');
      if (val && !tagsList.includes(val)) {
        tagsList.push(val);
        renderTagChips();
      }
      tagInput.value = '';
    }
  });

  renderTagChips();

  // Handle Preset Cover selection
  const coverUrlInput = container.querySelector('#editor-cover-url');
  container.querySelectorAll('.preset-thumb').forEach((thumb) => {
    thumb.addEventListener('click', () => {
      container.querySelectorAll('.preset-thumb').forEach(t => t.classList.remove('active'));
      thumb.classList.add('active');
      coverUrlInput.value = thumb.dataset.url;
    });
  });

  // Handle Content Textarea & Live Preview
  const textarea = container.querySelector('#editor-content-textarea');
  const preview = container.querySelector('#editor-live-preview');
  const wordCountBadge = container.querySelector('#word-count-badge');

  function updateLivePreview() {
    const text = textarea.value;
    preview.innerHTML = renderMarkdown(text);

    const words = text.trim().split(/\s+/).filter(Boolean).length;
    const readTime = Math.max(1, Math.ceil(words / 200));
    wordCountBadge.innerText = `${words} words • ${readTime} min read`;
  }

  textarea.addEventListener('input', updateLivePreview);
  updateLivePreview();

  // Toolbar Formatting helper
  container.querySelectorAll('.toolbar-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const syntax = btn.dataset.syntax || '';
      const syntaxEnd = btn.dataset.syntaxEnd || (syntax === '**' || syntax === '*' ? syntax : '');
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const selected = textarea.value.substring(start, end);

      const replacement = syntax + selected + syntaxEnd;
      textarea.setRangeText(replacement, start, end, 'end');
      textarea.focus();
      updateLivePreview();
    });
  });

  // Submit Handler helper
  async function submitPost(isPublished) {
    const title = container.querySelector('#editor-title').value.trim();
    const subtitle = container.querySelector('#editor-subtitle').value.trim();
    const category = container.querySelector('#editor-category').value;
    const cover_image = coverUrlInput.value.trim();
    const content = textarea.value.trim();

    if (!title) {
      state.showToast('Please enter an article title', 'error');
      container.querySelector('#editor-title').focus();
      return;
    }

    if (!content) {
      state.showToast('Please write some content for the article', 'error');
      textarea.focus();
      return;
    }

    const payload = {
      title,
      subtitle,
      category,
      cover_image,
      content,
      tags: tagsList,
      published: isPublished ? 1 : 0
    };

    try {
      if (postToEdit) {
        const res = await api.posts.update(postToEdit.id, payload);
        state.showToast(isPublished ? 'Article updated and published!' : 'Draft saved!', 'success');
        window.location.hash = `#/post/${res.post.slug || res.post.id}`;
      } else {
        const res = await api.posts.create(payload);
        state.showToast(isPublished ? 'Article published successfully!' : 'Draft saved!', 'success');
        window.location.hash = `#/post/${res.post.slug || res.post.id}`;
      }
    } catch (err) {
      state.showToast(err.message || 'Failed to save article.', 'error');
    }
  }

  container.querySelector('#publish-post-btn').addEventListener('click', () => submitPost(true));
  container.querySelector('#save-draft-btn').addEventListener('click', () => submitPost(false));

  return container;
}

function escapeHtmlAttr(str) {
  if (!str) return '';
  return str.replace(/"/g, '&quot;');
}

function escapeHtmlText(str) {
  if (!str) return '';
  return str;
}
