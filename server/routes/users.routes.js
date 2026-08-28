import express from 'express';
import { db } from '../db/database.js';
import { optionalAuth } from '../middleware/auth.js';

const router = express.Router();

// GET /api/users/:identifier - Public author profile
router.get('/:identifier', optionalAuth, (req, res) => {
  try {
    const { identifier } = req.params;
    const isNumeric = /^\d+$/.test(identifier);

    let user;
    if (isNumeric) {
      user = db.prepare('SELECT id, username, email, name, avatar, bio, role, created_at FROM users WHERE id = ?').get(parseInt(identifier, 10));
    } else {
      user = db.prepare('SELECT id, username, email, name, avatar, bio, role, created_at FROM users WHERE LOWER(username) = ?').get(identifier.toLowerCase());
    }

    if (!user) {
      return res.status(404).json({ error: 'Author profile not found.' });
    }

    const currentUserId = req.user ? req.user.id : -1;

    // Fetch author's published posts
    const posts = db.prepare(`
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
      WHERE p.author_id = ? AND p.published = 1
      ORDER BY p.created_at DESC
    `).all(currentUserId, currentUserId, user.id);

    const formattedPosts = posts.map(post => ({
      ...post,
      tags: typeof post.tags === 'string' ? JSON.parse(post.tags || '[]') : post.tags,
      is_liked: Boolean(post.is_liked),
      is_bookmarked: Boolean(post.is_bookmarked)
    }));

    // Calculate stats
    const totalViews = posts.reduce((sum, p) => sum + (p.views_count || 0), 0);
    const totalLikes = posts.reduce((sum, p) => sum + (p.likes_count || 0), 0);

    return res.json({
      user,
      stats: {
        totalPosts: posts.length,
        totalViews,
        totalLikes
      },
      posts: formattedPosts
    });
  } catch (err) {
    console.error('Author profile error:', err);
    return res.status(500).json({ error: 'Failed to retrieve author profile.' });
  }
});

export default router;
