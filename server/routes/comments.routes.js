import express from 'express';
import { db } from '../db/database.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';

const router = express.Router({ mergeParams: true });

// GET /api/posts/:postId/comments - Get all comments for a post organized in tree structure
router.get('/', optionalAuth, (req, res) => {
  try {
    const postId = parseInt(req.params.postId, 10);
    const currentUserId = req.user ? req.user.id : -1;

    const rawComments = db.prepare(`
      SELECT 
        c.*,
        u.name as user_name,
        u.username as user_username,
        u.avatar as user_avatar,
        (SELECT COUNT(*) FROM comment_likes WHERE comment_id = c.id) as likes_count,
        CASE WHEN (SELECT 1 FROM comment_likes WHERE comment_id = c.id AND user_id = ?) IS NOT NULL THEN 1 ELSE 0 END as is_liked
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.post_id = ?
      ORDER BY c.created_at ASC
    `).all(currentUserId, postId);

    // Build nested tree structure
    const commentMap = {};
    const topLevelComments = [];

    rawComments.forEach(comment => {
      commentMap[comment.id] = {
        id: comment.id,
        post_id: comment.post_id,
        user_id: comment.user_id,
        parent_id: comment.parent_id,
        content: comment.content,
        created_at: comment.created_at,
        likes_count: comment.likes_count,
        is_liked: Boolean(comment.is_liked),
        user: {
          id: comment.user_id,
          name: comment.user_name,
          username: comment.user_username,
          avatar: comment.user_avatar
        },
        replies: []
      };
    });

    rawComments.forEach(comment => {
      if (comment.parent_id && commentMap[comment.parent_id]) {
        commentMap[comment.parent_id].replies.push(commentMap[comment.id]);
      } else {
        topLevelComments.push(commentMap[comment.id]);
      }
    });

    return res.json({
      totalCount: rawComments.length,
      comments: topLevelComments
    });
  } catch (err) {
    console.error('Fetch comments error:', err);
    return res.status(500).json({ error: 'Failed to fetch comments.' });
  }
});

// POST /api/posts/:postId/comments - Add new comment or reply (Auth required)
router.post('/', requireAuth, (req, res) => {
  try {
    const postId = parseInt(req.params.postId, 10);
    const { content, parent_id } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Comment text cannot be empty.' });
    }

    const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(postId);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    let validParentId = null;
    if (parent_id) {
      const parentComment = db.prepare('SELECT id, post_id FROM comments WHERE id = ?').get(parseInt(parent_id, 10));
      if (parentComment && parentComment.post_id === postId) {
        validParentId = parentComment.id;
      }
    }

    const result = db.prepare(`
      INSERT INTO comments (post_id, user_id, parent_id, content)
      VALUES (?, ?, ?, ?)
    `).run(postId, req.user.id, validParentId, content.trim());

    const created = db.prepare(`
      SELECT 
        c.*,
        u.name as user_name,
        u.username as user_username,
        u.avatar as user_avatar
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.id = ?
    `).get(result.lastInsertRowid);

    return res.status(201).json({
      message: 'Comment posted successfully!',
      comment: {
        id: created.id,
        post_id: created.post_id,
        user_id: created.user_id,
        parent_id: created.parent_id,
        content: created.content,
        created_at: created.created_at,
        likes_count: 0,
        is_liked: false,
        user: {
          id: created.user_id,
          name: created.user_name,
          username: created.user_username,
          avatar: created.user_avatar
        },
        replies: []
      }
    });
  } catch (err) {
    console.error('Create comment error:', err);
    return res.status(500).json({ error: 'Failed to post comment.' });
  }
});

// DELETE /api/comments/:id (or /api/posts/:postId/comments/:id) - Delete comment
router.delete('/:id', requireAuth, (req, res) => {
  try {
    const commentId = parseInt(req.params.id, 10);
    const comment = db.prepare(`
      SELECT c.*, p.author_id as post_author_id
      FROM comments c
      JOIN posts p ON c.post_id = p.id
      WHERE c.id = ?
    `).get(commentId);

    if (!comment) {
      return res.status(404).json({ error: 'Comment not found.' });
    }

    const isCommentAuthor = comment.user_id === req.user.id;
    const isPostAuthor = comment.post_author_id === req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!isCommentAuthor && !isPostAuthor && !isAdmin) {
      return res.status(403).json({ error: 'You are not authorized to delete this comment.' });
    }

    db.prepare('DELETE FROM comments WHERE id = ?').run(commentId);

    return res.json({ message: 'Comment deleted successfully.' });
  } catch (err) {
    console.error('Delete comment error:', err);
    return res.status(500).json({ error: 'Failed to delete comment.' });
  }
});

// POST /api/comments/:id/like - Toggle comment like
router.post('/:id/like', requireAuth, (req, res) => {
  try {
    const commentId = parseInt(req.params.id, 10);
    const comment = db.prepare('SELECT id FROM comments WHERE id = ?').get(commentId);

    if (!comment) {
      return res.status(404).json({ error: 'Comment not found.' });
    }

    const existingLike = db.prepare('SELECT id FROM comment_likes WHERE comment_id = ? AND user_id = ?').get(commentId, req.user.id);

    let liked = false;
    if (existingLike) {
      db.prepare('DELETE FROM comment_likes WHERE id = ?').run(existingLike.id);
      liked = false;
    } else {
      db.prepare('INSERT INTO comment_likes (comment_id, user_id) VALUES (?, ?)').run(commentId, req.user.id);
      liked = true;
    }

    const likesCount = db.prepare('SELECT COUNT(*) as count FROM comment_likes WHERE comment_id = ?').get(commentId).count;

    return res.json({
      liked,
      likesCount,
      message: liked ? 'Comment liked!' : 'Comment unliked.'
    });
  } catch (err) {
    console.error('Comment like error:', err);
    return res.status(500).json({ error: 'Failed to update like status.' });
  }
});

export default router;
