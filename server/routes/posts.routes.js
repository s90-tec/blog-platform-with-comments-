import express from 'express';
import { db } from '../db/database.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

// Helper to generate a unique URL slug
function generateSlug(title, currentId = null) {
  let baseSlug = title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!baseSlug) {
    baseSlug = 'post-' + Date.now();
  }

  let slug = baseSlug;
  let counter = 1;

  while (true) {
    let query = 'SELECT id FROM posts WHERE slug = ?';
    let params = [slug];
    if (currentId) {
      query += ' AND id != ?';
      params.push(currentId);
    }
    const existing = db.prepare(query).get(...params);
    if (!existing) {
      return slug;
    }
    slug = `${baseSlug}-${counter}`;
    counter++;
  }
}

// Calculate estimated reading time in minutes
function calculateReadingTime(text) {
  if (!text) return 1;
  const words = text.trim().split(/\s+/).length;
  const time = Math.ceil(words / 200);
  return time < 1 ? 1 : time;
}

// GET /api/posts/bookmarks - Get bookmarked posts for current user
router.get('/bookmarks', requireAuth, (req, res) => {
  try {
    const posts = db.prepare(`
      SELECT 
        p.*,
        u.name as author_name,
        u.username as author_username,
        u.avatar as author_avatar,
        (SELECT COUNT(*) FROM post_likes WHERE post_id = p.id) as likes_count,
        (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comments_count,
        1 as is_bookmarked,
        CASE WHEN (SELECT 1 FROM post_likes WHERE post_id = p.id AND user_id = ?) IS NOT NULL THEN 1 ELSE 0 END as is_liked
      FROM bookmarks b
      JOIN posts p ON b.post_id = p.id
      JOIN users u ON p.author_id = u.id
      WHERE b.user_id = ?
      ORDER BY b.created_at DESC
    `).all(req.user.id, req.user.id);

    const formattedPosts = posts.map(post => ({
      ...post,
      tags: typeof post.tags === 'string' ? JSON.parse(post.tags || '[]') : post.tags,
      is_liked: Boolean(post.is_liked),
      is_bookmarked: true
    }));

    return res.json({ posts: formattedPosts });
  } catch (err) {
    console.error('Bookmarks error:', err);
    return res.status(500).json({ error: 'Failed to fetch bookmarks.' });
  }
});

// GET /api/posts - List posts with filters, search, pagination, sorting
router.get('/', optionalAuth, (req, res) => {
  try {
    const {
      page = 1,
      limit = 9,
      category,
      tag,
      search,
      author_id,
      sort = 'latest',
      status = 'published'
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 9));
    const offset = (pageNum - 1) * limitNum;

    let whereClauses = [];
    let params = [];

    // Filter published vs drafts
    if (status === 'drafts') {
      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required to view drafts.' });
      }
      whereClauses.push('p.published = 0 AND p.author_id = ?');
      params.push(req.user.id);
    } else if (status === 'all') {
      if (req.user && author_id && parseInt(author_id, 10) === req.user.id) {
        // Author viewing their own posts can see all
      } else {
        whereClauses.push('p.published = 1');
      }
    } else {
      whereClauses.push('p.published = 1');
    }

    // Category filter
    if (category && category !== 'All') {
      whereClauses.push('p.category = ?');
      params.push(category);
    }

    // Author filter
    if (author_id) {
      whereClauses.push('p.author_id = ?');
      params.push(parseInt(author_id, 10));
    }

    // Tag filter
    if (tag) {
      whereClauses.push('p.tags LIKE ?');
      params.push(`%"${tag}"%`);
    }

    // Search query filter
    if (search && search.trim()) {
      const q = `%${search.trim()}%`;
      whereClauses.push('(p.title LIKE ? OR p.subtitle LIKE ? OR p.content LIKE ? OR u.name LIKE ?)');
      params.push(q, q, q, q);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    // Sorting
    let orderSql = 'ORDER BY p.created_at DESC';
    if (sort === 'popular') {
      orderSql = 'ORDER BY likes_count DESC, p.created_at DESC';
    } else if (sort === 'views') {
      orderSql = 'ORDER BY p.views_count DESC, p.created_at DESC';
    } else if (sort === 'comments') {
      orderSql = 'ORDER BY comments_count DESC, p.created_at DESC';
    } else if (sort === 'oldest') {
      orderSql = 'ORDER BY p.created_at ASC';
    }

    const currentUserId = req.user ? req.user.id : -1;

    // Count total matching items
    const countSql = `
      SELECT COUNT(*) as total
      FROM posts p
      JOIN users u ON p.author_id = u.id
      ${whereSql}
    `;
    const totalCount = db.prepare(countSql).get(...params).total;

    // Fetch matching posts
    const querySql = `
      SELECT 
        p.*,
        u.name as author_name,
        u.username as author_username,
        u.avatar as author_avatar,
        (SELECT COUNT(*) FROM post_likes WHERE post_id = p.id) as likes_count,
        (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comments_count,
        CASE WHEN (SELECT 1 FROM post_likes WHERE post_id = p.id AND user_id = ?) IS NOT NULL THEN 1 ELSE 0 END as is_liked,
        CASE WHEN (SELECT 1 FROM bookmarks WHERE post_id = p.id AND user_id = ?) IS NOT NULL THEN 1 ELSE 0 END as is_bookmarked
      FROM posts p
      JOIN users u ON p.author_id = u.id
      ${whereSql}
      ${orderSql}
      LIMIT ? OFFSET ?
    `;

    const queryParams = [currentUserId, currentUserId, ...params, limitNum, offset];
    const posts = db.prepare(querySql).all(...queryParams);

    const formattedPosts = posts.map(post => ({
      ...post,
      tags: typeof post.tags === 'string' ? JSON.parse(post.tags || '[]') : post.tags,
      is_liked: Boolean(post.is_liked),
      is_bookmarked: Boolean(post.is_bookmarked)
    }));

    return res.json({
      posts: formattedPosts,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalPosts: totalCount,
        totalPages: Math.ceil(totalCount / limitNum) || 1
      }
    });
  } catch (err) {
    console.error('List posts error:', err);
    return res.status(500).json({ error: 'Failed to fetch posts.' });
  }
});

// GET /api/posts/:identifier - Get post by ID or Slug
router.get('/:identifier', optionalAuth, (req, res) => {
  try {
    const { identifier } = req.params;
    const isNumeric = /^\d+$/.test(identifier);

    const currentUserId = req.user ? req.user.id : -1;

    let post;
    if (isNumeric) {
      post = db.prepare(`
        SELECT 
          p.*,
          u.name as author_name,
          u.username as author_username,
          u.avatar as author_avatar,
          u.bio as author_bio,
          (SELECT COUNT(*) FROM post_likes WHERE post_id = p.id) as likes_count,
          (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comments_count,
          CASE WHEN (SELECT 1 FROM post_likes WHERE post_id = p.id AND user_id = ?) IS NOT NULL THEN 1 ELSE 0 END as is_liked,
          CASE WHEN (SELECT 1 FROM bookmarks WHERE post_id = p.id AND user_id = ?) IS NOT NULL THEN 1 ELSE 0 END as is_bookmarked
        FROM posts p
        JOIN users u ON p.author_id = u.id
        WHERE p.id = ?
      `).get(currentUserId, currentUserId, parseInt(identifier, 10));
    } else {
      post = db.prepare(`
        SELECT 
          p.*,
          u.name as author_name,
          u.username as author_username,
          u.avatar as author_avatar,
          u.bio as author_bio,
          (SELECT COUNT(*) FROM post_likes WHERE post_id = p.id) as likes_count,
          (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comments_count,
          CASE WHEN (SELECT 1 FROM post_likes WHERE post_id = p.id AND user_id = ?) IS NOT NULL THEN 1 ELSE 0 END as is_liked,
          CASE WHEN (SELECT 1 FROM bookmarks WHERE post_id = p.id AND user_id = ?) IS NOT NULL THEN 1 ELSE 0 END as is_bookmarked
        FROM posts p
        JOIN users u ON p.author_id = u.id
        WHERE p.slug = ?
      `).get(currentUserId, currentUserId, identifier);
    }

    if (!post) {
      return res.status(404).json({ error: 'Blog post not found.' });
    }

    // If draft, only author can view
    if (post.published === 0 && (!req.user || req.user.id !== post.author_id)) {
      return res.status(403).json({ error: 'This post is a private draft.' });
    }

    // Increment views count
    db.prepare('UPDATE posts SET views_count = views_count + 1 WHERE id = ?').run(post.id);
    post.views_count += 1;

    // Fetch 3 related posts from same category
    const relatedPosts = db.prepare(`
      SELECT p.id, p.slug, p.title, p.subtitle, p.cover_image, p.category, p.reading_time, p.created_at,
             u.name as author_name, u.avatar as author_avatar
      FROM posts p
      JOIN users u ON p.author_id = u.id
      WHERE p.category = ? AND p.id != ? AND p.published = 1
      ORDER BY p.created_at DESC
      LIMIT 3
    `).all(post.category, post.id);

    return res.json({
      post: {
        ...post,
        tags: typeof post.tags === 'string' ? JSON.parse(post.tags || '[]') : post.tags,
        is_liked: Boolean(post.is_liked),
        is_bookmarked: Boolean(post.is_bookmarked)
      },
      relatedPosts
    });
  } catch (err) {
    console.error('Get single post error:', err);
    return res.status(500).json({ error: 'Failed to retrieve post.' });
  }
});

// POST /api/posts - Create post (Auth required)
router.post('/', requireAuth, (req, res) => {
  try {
    const { title, subtitle, content, category, tags = [], cover_image, published = 1 } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Title is required.' });
    }
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Post content cannot be empty.' });
    }
    if (!category || !category.trim()) {
      return res.status(400).json({ error: 'Category is required.' });
    }

    const slug = generateSlug(title);
    const readingTime = calculateReadingTime(content);
    const tagsJson = JSON.stringify(Array.isArray(tags) ? tags : []);
    const cover = cover_image?.trim() || 'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1200&auto=format&fit=crop&q=80';

    const result = db.prepare(`
      INSERT INTO posts (slug, title, subtitle, content, category, tags, cover_image, author_id, reading_time, published)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      slug,
      title.trim(),
      subtitle ? subtitle.trim() : '',
      content.trim(),
      category.trim(),
      tagsJson,
      cover,
      req.user.id,
      readingTime,
      published ? 1 : 0
    );

    const newPost = db.prepare(`
      SELECT p.*, u.name as author_name, u.username as author_username, u.avatar as author_avatar
      FROM posts p
      JOIN users u ON p.author_id = u.id
      WHERE p.id = ?
    `).get(result.lastInsertRowid);

    return res.status(201).json({
      message: 'Post created successfully!',
      post: {
        ...newPost,
        tags: JSON.parse(newPost.tags || '[]'),
        likes_count: 0,
        comments_count: 0,
        is_liked: false,
        is_bookmarked: false
      }
    });
  } catch (err) {
    console.error('Create post error:', err);
    return res.status(500).json({ error: 'Failed to create post.' });
  }
});

// PUT /api/posts/:id - Update post (Auth & Author check required)
router.put('/:id', requireAuth, (req, res) => {
  try {
    const postId = parseInt(req.params.id, 10);
    const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(postId);

    if (!existing) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    if (existing.author_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'You are not authorized to edit this post.' });
    }

    const { title, subtitle, content, category, tags, cover_image, published } = req.body;

    const newTitle = title ? title.trim() : existing.title;
    const newSlug = title && title.trim() !== existing.title ? generateSlug(newTitle, postId) : existing.slug;
    const newContent = content ? content.trim() : existing.content;
    const newSubtitle = subtitle !== undefined ? subtitle.trim() : existing.subtitle;
    const newCategory = category ? category.trim() : existing.category;
    const newTags = tags !== undefined ? JSON.stringify(Array.isArray(tags) ? tags : []) : existing.tags;
    const newCover = cover_image !== undefined ? cover_image.trim() : existing.cover_image;
    const newPublished = published !== undefined ? (published ? 1 : 0) : existing.published;
    const newReadingTime = calculateReadingTime(newContent);

    db.prepare(`
      UPDATE posts
      SET slug = ?, title = ?, subtitle = ?, content = ?, category = ?, tags = ?,
          cover_image = ?, reading_time = ?, published = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      newSlug,
      newTitle,
      newSubtitle,
      newContent,
      newCategory,
      newTags,
      newCover,
      newReadingTime,
      newPublished,
      postId
    );

    const updated = db.prepare(`
      SELECT p.*, u.name as author_name, u.username as author_username, u.avatar as author_avatar,
             (SELECT COUNT(*) FROM post_likes WHERE post_id = p.id) as likes_count,
             (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comments_count
      FROM posts p
      JOIN users u ON p.author_id = u.id
      WHERE p.id = ?
    `).get(postId);

    return res.json({
      message: 'Post updated successfully!',
      post: {
        ...updated,
        tags: JSON.parse(updated.tags || '[]'),
        is_liked: false,
        is_bookmarked: false
      }
    });
  } catch (err) {
    console.error('Update post error:', err);
    return res.status(500).json({ error: 'Failed to update post.' });
  }
});

// DELETE /api/posts/:id - Delete post (Auth & Author check required)
router.delete('/:id', requireAuth, (req, res) => {
  try {
    const postId = parseInt(req.params.id, 10);
    const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(postId);

    if (!existing) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    if (existing.author_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'You are not authorized to delete this post.' });
    }

    db.prepare('DELETE FROM posts WHERE id = ?').run(postId);

    return res.json({ message: 'Post and all associated comments deleted successfully.' });
  } catch (err) {
    console.error('Delete post error:', err);
    return res.status(500).json({ error: 'Failed to delete post.' });
  }
});

// POST /api/posts/:id/like - Toggle post like
router.post('/:id/like', requireAuth, (req, res) => {
  try {
    const postId = parseInt(req.params.id, 10);
    const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(postId);

    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    const existingLike = db.prepare('SELECT id FROM post_likes WHERE post_id = ? AND user_id = ?').get(postId, req.user.id);

    let liked = false;
    if (existingLike) {
      db.prepare('DELETE FROM post_likes WHERE id = ?').run(existingLike.id);
      liked = false;
    } else {
      db.prepare('INSERT INTO post_likes (post_id, user_id) VALUES (?, ?)').run(postId, req.user.id);
      liked = true;
    }

    const likesCount = db.prepare('SELECT COUNT(*) as count FROM post_likes WHERE post_id = ?').get(postId).count;

    return res.json({
      liked,
      likesCount,
      message: liked ? 'Post liked!' : 'Post unliked.'
    });
  } catch (err) {
    console.error('Like toggle error:', err);
    return res.status(500).json({ error: 'Failed to update like status.' });
  }
});

// POST /api/posts/:id/bookmark - Toggle bookmark
router.post('/:id/bookmark', requireAuth, (req, res) => {
  try {
    const postId = parseInt(req.params.id, 10);
    const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(postId);

    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    const existingBookmark = db.prepare('SELECT id FROM bookmarks WHERE post_id = ? AND user_id = ?').get(postId, req.user.id);

    let bookmarked = false;
    if (existingBookmark) {
      db.prepare('DELETE FROM bookmarks WHERE id = ?').run(existingBookmark.id);
      bookmarked = false;
    } else {
      db.prepare('INSERT INTO bookmarks (post_id, user_id) VALUES (?, ?)').run(postId, req.user.id);
      bookmarked = true;
    }

    return res.json({
      bookmarked,
      message: bookmarked ? 'Saved to bookmarks!' : 'Removed from bookmarks.'
    });
  } catch (err) {
    console.error('Bookmark toggle error:', err);
    return res.status(500).json({ error: 'Failed to update bookmark status.' });
  }
});

export default router;
