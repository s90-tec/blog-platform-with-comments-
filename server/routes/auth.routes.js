import express from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/database.js';
import { generateToken, requireAuth } from '../middleware/auth.js';

const router = express.Router();

// Register new user
router.post('/register', (req, res) => {
  try {
    const { username, email, password, name, bio, avatar } = req.body;

    if (!username || !email || !password || !name) {
      return res.status(400).json({ error: 'Username, email, password, and name are required.' });
    }

    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanUsername.length < 3 || cleanUsername.length > 30) {
      return res.status(400).json({ error: 'Username must be between 3 and 30 characters.' });
    }

    if (!/^[a-zA-Z0-9_]+$/.test(cleanUsername)) {
      return res.status(400).json({ error: 'Username can only contain letters, numbers, and underscores.' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    // Check existing
    const existing = db.prepare('SELECT id, username, email FROM users WHERE username = ? OR email = ?').get(cleanUsername, cleanEmail);
    if (existing) {
      if (existing.username === cleanUsername) {
        return res.status(409).json({ error: 'Username is already taken.' });
      }
      return res.status(409).json({ error: 'Email is already registered.' });
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const defaultAvatar = avatar?.trim() || `https://api.dicebear.com/7.x/bottts/svg?seed=${cleanUsername}`;
    const cleanBio = bio?.trim() || 'Tech writer and community member.';

    const result = db.prepare(`
      INSERT INTO users (username, email, password_hash, name, avatar, bio, role)
      VALUES (?, ?, ?, ?, ?, ?, 'author')
    `).run(cleanUsername, cleanEmail, passwordHash, name.trim(), defaultAvatar, cleanBio);

    const user = db.prepare('SELECT id, username, email, name, avatar, bio, role, created_at FROM users WHERE id = ?').get(result.lastInsertRowid);
    const token = generateToken(user);

    return res.status(201).json({
      message: 'Account created successfully!',
      user,
      token
    });
  } catch (err) {
    console.error('Registration error:', err);
    return res.status(500).json({ error: 'Failed to create account.' });
  }
});

// Login
router.post('/login', (req, res) => {
  try {
    const { emailOrUsername, password } = req.body;

    if (!emailOrUsername || !password) {
      return res.status(400).json({ error: 'Email or username and password are required.' });
    }

    const identifier = emailOrUsername.trim().toLowerCase();

    const user = db.prepare(`
      SELECT id, username, email, password_hash, name, avatar, bio, role, created_at
      FROM users
      WHERE LOWER(username) = ? OR LOWER(email) = ?
    `).get(identifier, identifier);

    if (!user) {
      return res.status(401).json({ error: 'Invalid email/username or password.' });
    }

    const isValid = bcrypt.compareSync(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid email/username or password.' });
    }

    const { password_hash, ...safeUser } = user;
    const token = generateToken(safeUser);

    return res.json({
      message: 'Logged in successfully!',
      user: safeUser,
      token
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Login failed due to a server error.' });
  }
});

// Get current logged-in user details with stats
router.get('/me', requireAuth, (req, res) => {
  try {
    const postCount = db.prepare('SELECT COUNT(*) as count FROM posts WHERE author_id = ?').get(req.user.id).count;
    const publishedCount = db.prepare('SELECT COUNT(*) as count FROM posts WHERE author_id = ? AND published = 1').get(req.user.id).count;
    const draftsCount = db.prepare('SELECT COUNT(*) as count FROM posts WHERE author_id = ? AND published = 0').get(req.user.id).count;
    const totalViews = db.prepare('SELECT COALESCE(SUM(views_count), 0) as count FROM posts WHERE author_id = ?').get(req.user.id).count;
    const totalLikes = db.prepare(`
      SELECT COUNT(pl.id) as count
      FROM post_likes pl
      JOIN posts p ON pl.post_id = p.id
      WHERE p.author_id = ?
    `).get(req.user.id).count;
    const bookmarksCount = db.prepare('SELECT COUNT(*) as count FROM bookmarks WHERE user_id = ?').get(req.user.id).count;
    const commentsCount = db.prepare('SELECT COUNT(*) as count FROM comments WHERE user_id = ?').get(req.user.id).count;

    return res.json({
      user: req.user,
      stats: {
        totalPosts: postCount,
        publishedPosts: publishedCount,
        drafts: draftsCount,
        totalViews,
        totalLikesReceived: totalLikes,
        bookmarksCount,
        commentsCount
      }
    });
  } catch (err) {
    console.error('Get me error:', err);
    return res.status(500).json({ error: 'Failed to fetch user profile.' });
  }
});

// Update profile
router.put('/profile', requireAuth, (req, res) => {
  try {
    const { name, bio, avatar } = req.body;

    if (!name || name.trim().length === 0) {
      return res.status(400).json({ error: 'Name cannot be empty.' });
    }

    db.prepare(`
      UPDATE users
      SET name = ?, bio = ?, avatar = ?
      WHERE id = ?
    `).run(name.trim(), bio ? bio.trim() : req.user.bio, avatar ? avatar.trim() : req.user.avatar, req.user.id);

    const updatedUser = db.prepare('SELECT id, username, email, name, avatar, bio, role, created_at FROM users WHERE id = ?').get(req.user.id);

    return res.json({
      message: 'Profile updated successfully!',
      user: updatedUser
    });
  } catch (err) {
    console.error('Update profile error:', err);
    return res.status(500).json({ error: 'Failed to update profile.' });
  }
});

// Demo accounts endpoint for 1-click test logins
router.get('/demo-users', (req, res) => {
  try {
    const demoUsers = db.prepare('SELECT id, username, email, name, avatar, bio, role FROM users LIMIT 4').all();
    return res.json({ demoUsers });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch demo users.' });
  }
});

export default router;
