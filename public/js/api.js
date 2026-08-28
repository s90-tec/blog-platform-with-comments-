/**
 * API Client for NexusBlog Platform
 */

const API_BASE = '/api';

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('nexus_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers
  };

  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body);
  }

  const response = await fetch(`${API_BASE}${endpoint}`, config);

  let data;
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    const errorMsg = data && data.error ? data.error : `Request failed with status ${response.status}`;
    throw new ApiError(errorMsg, response.status, data);
  }

  return data;
}

export const api = {
  // Auth
  auth: {
    register: (userData) => request('/auth/register', { method: 'POST', body: userData }),
    login: (credentials) => request('/auth/login', { method: 'POST', body: credentials }),
    getMe: () => request('/auth/me'),
    updateProfile: (profileData) => request('/auth/profile', { method: 'PUT', body: profileData }),
    getDemoUsers: () => request('/auth/demo-users')
  },

  // Posts
  posts: {
    list: (params = {}) => {
      const query = new URLSearchParams();
      Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') {
          query.append(key, val);
        }
      });
      const queryString = query.toString() ? `?${query.toString()}` : '';
      return request(`/posts${queryString}`);
    },
    get: (idOrSlug) => request(`/posts/${idOrSlug}`),
    create: (postData) => request('/posts', { method: 'POST', body: postData }),
    update: (id, postData) => request(`/posts/${id}`, { method: 'PUT', body: postData }),
    delete: (id) => request(`/posts/${id}`, { method: 'DELETE' }),
    toggleLike: (id) => request(`/posts/${id}/like`, { method: 'POST' }),
    toggleBookmark: (id) => request(`/posts/${id}/bookmark`, { method: 'POST' }),
    getBookmarks: () => request('/posts/bookmarks')
  },

  // Comments
  comments: {
    list: (postId) => request(`/posts/${postId}/comments`),
    create: (postId, commentData) => request(`/posts/${postId}/comments`, { method: 'POST', body: commentData }),
    delete: (commentId) => request(`/comments/${commentId}`, { method: 'DELETE' }),
    toggleLike: (commentId) => request(`/comments/${commentId}/like`, { method: 'POST' })
  },

  // Users & Authors
  users: {
    getProfile: (idOrUsername) => request(`/users/${idOrUsername}`)
  },

  // Metadata & Stats
  meta: {
    getCategories: () => request('/meta/categories'),
    getTags: () => request('/meta/tags'),
    getStats: () => request('/meta/stats')
  }
};
