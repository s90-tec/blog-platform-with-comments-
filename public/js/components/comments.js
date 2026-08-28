import { api } from '../api.js';
import { state } from '../state.js';
import { openAuthModal } from './authModal.js';

function formatRelativeTime(dateStr) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) return 'Just now';
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 30) return `${diffInDays}d ago`;

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function renderCommentsSection(postId, postAuthorId, commentsData, onCommentChange) {
  const container = document.createElement('div');
  container.className = 'comments-section';
  container.id = 'comments';

  const user = state.user;
  const totalCount = commentsData.totalCount || 0;
  const commentsList = commentsData.comments || [];

  container.innerHTML = `
    <div class="comments-header">
      <h3 style="display:flex; align-items:center; gap:0.6rem; font-size:1.4rem;">
        <span>Discussion</span>
        <span class="comments-count-badge" id="comments-badge">${totalCount}</span>
      </h3>
    </div>

    <!-- Add Comment Box -->
    <div class="comment-form-wrapper">
      ${
        user
          ? `
        <div style="display:flex; align-items:center; gap:0.75rem; margin-bottom:0.75rem;">
          <img src="${user.avatar}" alt="${user.name}" class="avatar-img" style="width:28px; height:28px;" />
          <span style="font-size:0.9rem; font-weight:600;">Commenting as ${user.name}</span>
        </div>
        <form id="main-comment-form">
          <textarea 
            id="main-comment-textarea" 
            class="comment-textarea" 
            placeholder="Share your thoughts, feedback, or ask a question..." 
            required
          ></textarea>
          <div class="comment-form-footer">
            <div style="font-size:0.8rem; color:var(--text-muted);">Supports markdown formatting</div>
            <button type="submit" class="btn btn-primary" style="padding:0.45rem 1.1rem; font-size:0.88rem;">
              <span>Post Comment</span>
              <i class="fa-solid fa-paper-plane"></i>
            </button>
          </div>
        </form>
      `
          : `
        <div style="text-align:center; padding:1rem 0;">
          <p style="color:var(--text-secondary); margin-bottom:0.75rem; font-size:0.95rem;">Join the conversation and share your perspectives.</p>
          <button id="comment-signin-btn" class="btn btn-secondary" style="padding:0.45rem 1.25rem; font-size:0.88rem;">
            <i class="fa-solid fa-arrow-right-to-bracket"></i>
            <span>Sign in to Comment</span>
          </button>
        </div>
      `
      }
    </div>

    <!-- Comments List -->
    <div class="comments-list" id="comments-list-container">
      ${
        commentsList.length === 0
          ? `
        <div style="text-align:center; padding:2.5rem 1rem; color:var(--text-muted);">
          <i class="fa-regular fa-comments" style="font-size:2.5rem; margin-bottom:0.75rem; opacity:0.5;"></i>
          <p>No comments yet. Be the first to start the discussion!</p>
        </div>
      `
          : ''
      }
    </div>
  `;

  // Attach Sign in to comment listener
  container.querySelector('#comment-signin-btn')?.addEventListener('click', () => {
    openAuthModal('signin');
  });

  // Attach Main Comment Form Submit
  const mainForm = container.querySelector('#main-comment-form');
  if (mainForm) {
    mainForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const textarea = container.querySelector('#main-comment-textarea');
      const content = textarea.value.trim();
      if (!content) return;

      try {
        await api.comments.create(postId, { content });
        textarea.value = '';
        state.showToast('Comment posted successfully!', 'success', 2500);
        if (onCommentChange) onCommentChange();
      } catch (err) {
        state.showToast(err.message || 'Failed to post comment.', 'error');
      }
    });
  }

  // Render individual comment items with replies
  const listContainer = container.querySelector('#comments-list-container');
  if (commentsList.length > 0) {
    commentsList.forEach((comment) => {
      const commentEl = renderSingleComment(comment, postId, postAuthorId, onCommentChange);
      listContainer.appendChild(commentEl);
    });
  }

  return container;
}

function renderSingleComment(comment, postId, postAuthorId, onCommentChange) {
  const el = document.createElement('div');
  el.className = 'comment-card';
  el.id = `comment-${comment.id}`;

  const user = state.user;
  const isAuthor = user && user.id === comment.user.id;
  const isPostOwner = user && user.id === postAuthorId;
  const canDelete = isAuthor || isPostOwner || (user && user.role === 'admin');

  el.innerHTML = `
    <div class="comment-header">
      <div class="comment-author-info">
        <a href="#/author/${comment.user.username}">
          <img src="${comment.user.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'}" alt="${comment.user.name}" class="avatar-img" style="width:32px; height:32px;" />
        </a>
        <div>
          <a href="#/author/${comment.user.username}" class="comment-author-name">${comment.user.name}</a>
          <span class="comment-time">• ${formatRelativeTime(comment.created_at)}</span>
        </div>
      </div>

      ${
        canDelete
          ? `
        <button class="btn-icon delete-comment-btn" style="width:28px; height:28px; font-size:0.75rem; color:var(--text-muted);" title="Delete comment">
          <i class="fa-regular fa-trash-can"></i>
        </button>
      `
          : ''
      }
    </div>

    <div class="comment-content">${escapeAndFormatComment(comment.content)}</div>

    <div class="comment-actions">
      <!-- Like Comment -->
      <button class="comment-action-btn like-comment-btn ${comment.is_liked ? 'liked' : ''}">
        <i class="${comment.is_liked ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
        <span class="comment-like-num">${comment.likes_count || 0}</span>
      </button>

      <!-- Reply Trigger -->
      <button class="comment-action-btn reply-trigger-btn">
        <i class="fa-solid fa-reply"></i>
        <span>Reply</span>
      </button>
    </div>

    <!-- Reply Form Container (Hidden initially) -->
    <div class="reply-form-container" style="display:none;"></div>

    <!-- Nested Replies -->
    ${
      comment.replies && comment.replies.length > 0
        ? `
      <div class="comment-replies">
        ${comment.replies.map((r) => renderReplyHtml(r, postAuthorId)).join('')}
      </div>
    `
        : '<div class="comment-replies" style="display:none;"></div>'
    }
  `;

  // Like comment listener
  const likeBtn = el.querySelector('.like-comment-btn');
  likeBtn.addEventListener('click', async () => {
    if (!state.user) {
      openAuthModal('signin');
      return;
    }
    try {
      const res = await api.comments.toggleLike(comment.id);
      comment.is_liked = res.liked;
      comment.likes_count = res.likesCount;
      likeBtn.classList.toggle('liked', res.liked);
      likeBtn.querySelector('i').className = `${res.liked ? 'fa-solid' : 'fa-regular'} fa-heart`;
      likeBtn.querySelector('.comment-like-num').innerText = res.likesCount;
    } catch (err) {
      state.showToast(err.message || 'Failed to like comment', 'error');
    }
  });

  // Delete comment listener
  const deleteBtn = el.querySelector('.delete-comment-btn');
  if (deleteBtn) {
    deleteBtn.addEventListener('click', async () => {
      if (!confirm('Are you sure you want to delete this comment?')) return;
      try {
        await api.comments.delete(comment.id);
        state.showToast('Comment deleted', 'info', 2000);
        if (onCommentChange) onCommentChange();
      } catch (err) {
        state.showToast(err.message || 'Failed to delete comment', 'error');
      }
    });
  }

  // Reply trigger listener
  const replyTrigger = el.querySelector('.reply-trigger-btn');
  const replyContainer = el.querySelector('.reply-form-container');

  replyTrigger.addEventListener('click', () => {
    if (!state.user) {
      openAuthModal('signin');
      return;
    }

    if (replyContainer.style.display === 'block') {
      replyContainer.style.display = 'none';
      replyContainer.innerHTML = '';
      return;
    }

    replyContainer.style.display = 'block';
    replyContainer.innerHTML = `
      <form class="nested-reply-form" style="margin-top:0.75rem;">
        <textarea class="comment-textarea" style="min-height:65px; font-size:0.88rem;" placeholder="Write a reply to ${comment.user.name}..." required></textarea>
        <div style="display:flex; justify-content:flex-end; gap:0.5rem;">
          <button type="button" class="btn btn-secondary cancel-reply-btn" style="padding:0.3rem 0.8rem; font-size:0.8rem;">Cancel</button>
          <button type="submit" class="btn btn-primary" style="padding:0.3rem 0.9rem; font-size:0.8rem;">Reply</button>
        </div>
      </form>
    `;

    replyContainer.querySelector('.cancel-reply-btn').addEventListener('click', () => {
      replyContainer.style.display = 'none';
      replyContainer.innerHTML = '';
    });

    replyContainer.querySelector('.nested-reply-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = replyContainer.querySelector('textarea').value.trim();
      if (!text) return;

      try {
        await api.comments.create(postId, {
          content: text,
          parent_id: comment.id
        });
        state.showToast('Reply posted!', 'success', 2000);
        if (onCommentChange) onCommentChange();
      } catch (err) {
        state.showToast(err.message || 'Failed to post reply', 'error');
      }
    });
  });

  // Attach event handlers to already-rendered nested replies
  attachNestedReplyHandlers(el, onCommentChange);

  return el;
}

function renderReplyHtml(reply, postAuthorId) {
  const user = state.user;
  const isAuthor = user && user.id === reply.user.id;
  const isPostOwner = user && user.id === postAuthorId;
  const canDelete = isAuthor || isPostOwner || (user && user.role === 'admin');

  return `
    <div class="comment-card nested-reply-item" data-reply-id="${reply.id}" style="background:rgba(255,255,255,0.02); border-color:rgba(255,255,255,0.05); padding:0.9rem;">
      <div class="comment-header">
        <div class="comment-author-info">
          <a href="#/author/${reply.user.username}">
            <img src="${reply.user.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'}" alt="${reply.user.name}" class="avatar-img" style="width:26px; height:26px;" />
          </a>
          <div>
            <a href="#/author/${reply.user.username}" class="comment-author-name" style="font-size:0.88rem;">${reply.user.name}</a>
            <span class="comment-time">• ${formatRelativeTime(reply.created_at)}</span>
          </div>
        </div>

        ${
          canDelete
            ? `
          <button class="btn-icon delete-nested-reply-btn" data-id="${reply.id}" style="width:24px; height:24px; font-size:0.7rem; color:var(--text-muted);" title="Delete reply">
            <i class="fa-regular fa-trash-can"></i>
          </button>
        `
            : ''
        }
      </div>

      <div class="comment-content" style="font-size:0.9rem;">${escapeAndFormatComment(reply.content)}</div>

      <div class="comment-actions">
        <button class="comment-action-btn like-nested-reply-btn ${reply.is_liked ? 'liked' : ''}" data-id="${reply.id}">
          <i class="${reply.is_liked ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
          <span class="reply-like-count">${reply.likes_count || 0}</span>
        </button>
      </div>
    </div>
  `;
}

function attachNestedReplyHandlers(parentEl, onCommentChange) {
  // Delete nested reply
  parentEl.querySelectorAll('.delete-nested-reply-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.id;
      if (!confirm('Delete this reply?')) return;
      try {
        await api.comments.delete(id);
        state.showToast('Reply deleted', 'info', 2000);
        if (onCommentChange) onCommentChange();
      } catch (err) {
        state.showToast(err.message || 'Failed to delete reply', 'error');
      }
    });
  });

  // Like nested reply
  parentEl.querySelectorAll('.like-nested-reply-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!state.user) {
        openAuthModal('signin');
        return;
      }
      const id = btn.dataset.id;
      try {
        const res = await api.comments.toggleLike(id);
        btn.classList.toggle('liked', res.liked);
        btn.querySelector('i').className = `${res.liked ? 'fa-solid' : 'fa-regular'} fa-heart`;
        btn.querySelector('.reply-like-count').innerText = res.likesCount;
      } catch (err) {
        state.showToast(err.message || 'Failed to like reply', 'error');
      }
    });
  });
}

function escapeAndFormatComment(text) {
  if (!text) return '';
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  // Highlight @mentions
  return escaped.replace(/@([a-zA-Z0-9_]+)/g, '<span style="color:var(--accent-cyan); font-weight:600;">@$1</span>');
}
