import express from 'express';
import { db } from '../db/database.js';

const router = express.Router();

// GET /api/meta/categories - All categories with post count
router.get('/categories', (req, res) => {
  try {
    const categories = db.prepare(`
      SELECT category as name, COUNT(*) as post_count
      FROM posts
      WHERE published = 1
      GROUP BY category
      ORDER BY post_count DESC
    `).all();

    return res.json({ categories });
  } catch (err) {
    console.error('Categories error:', err);
    return res.status(500).json({ error: 'Failed to fetch categories.' });
  }
});

// GET /api/meta/tags - All distinct tags with occurrence count
router.get('/tags', (req, res) => {
  try {
    const rows = db.prepare('SELECT tags FROM posts WHERE published = 1').all();
    const tagCountMap = {};

    rows.forEach(r => {
      try {
        const parsed = JSON.parse(r.tags || '[]');
        if (Array.isArray(parsed)) {
          parsed.forEach(tag => {
            const clean = tag.trim();
            if (clean) {
              tagCountMap[clean] = (tagCountMap[clean] || 0) + 1;
            }
          });
        }
      } catch (e) {
        // ignore malformed tags
      }
    });

    const tags = Object.entries(tagCountMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    return res.json({ tags });
  } catch (err) {
    console.error('Tags error:', err);
    return res.status(500).json({ error: 'Failed to fetch tags.' });
  }
});

// GET /api/meta/stats - Platform stats
router.get('/stats', (req, res) => {
  try {
    const totalPosts = db.prepare('SELECT COUNT(*) as c FROM posts WHERE published = 1').get().c;
    const totalAuthors = db.prepare('SELECT COUNT(DISTINCT author_id) as c FROM posts WHERE published = 1').get().c;
    const totalComments = db.prepare('SELECT COUNT(*) as c FROM comments').get().c;
    const totalLikes = db.prepare('SELECT COUNT(*) as c FROM post_likes').get().c;
    const totalViews = db.prepare('SELECT COALESCE(SUM(views_count), 0) as c FROM posts WHERE published = 1').get().c;

    return res.json({
      stats: {
        totalPosts,
        totalAuthors,
        totalComments,
        totalLikes,
        totalViews
      }
    });
  } catch (err) {
    console.error('Stats error:', err);
    return res.status(500).json({ error: 'Failed to fetch platform stats.' });
  }
});

export default router;
