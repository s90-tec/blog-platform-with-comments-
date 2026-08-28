# NexusBlog — Modern Full-Stack Blog Platform with Comments

A full-stack blogging platform built with **Node.js, Express, SQLite, Vanilla CSS, and Modern JavaScript**. Features user authentication, full post authoring and management (CRUD, tags, categories, cover image presets, live markdown preview), threaded nested comments, like & bookmark systems, author dashboards, search and category filtering, and a modern glassmorphic UI with dark and light themes.

---

## ⚡ Key Features

### 1. User Authentication & Author Profiles
- **JWT Authentication** with password hashing using `bcryptjs`.
- **Registration & Login**: Full validation, password show/hide toggles, avatar assignment, and bio.
- **1-Click Demo Accounts**: Instant 1-click test login for quick exploration (`Alex Rivera`, `Sarah Chen`, `David Miller`, `Elena Rossi`).
- **Author Public Profiles**: Dedicated author pages displaying their bio, metrics, and published articles (`#/author/:username`).

### 2. Rich Content Authoring & Post Management (CRUD)
- **Interactive Markdown Editor**: Toolbar for Bold, Italic, Headings, Quotes, Code Blocks, Tables, Lists, and Links.
- **Live Split-Screen Preview**: Real-time rendering as you type.
- **Tag Management**: Interactive tag chip manager (type and press Enter, click to remove).
- **Curated Cover Image Presets**: Instant selection from Unsplash tech/design backgrounds or custom image URLs.
- **Drafts & Publishing**: Save articles as private drafts or publish immediately.
- **Word Counter & Reading Time**: Live estimation calculated dynamically.
- **Post Edit & Delete**: Authors can edit or delete their own articles with full cascade cleanup.

### 3. Threaded Comments & Community Discussions
- **Nested Replies**: Users can reply directly to any comment to create threaded discussions.
- **Comment Likes**: Animated heart like toggle with live count updates.
- **Comment Deletion**: Comment authors or post owners can delete comments.
- **Relative Timestamps**: Real-time format ("Just now", "5m ago", "2h ago", "3d ago").
- **Mention Support**: Auto-highlights `@username` mentions.

### 4. Reader Experience & Interactions
- **Reading Progress Bar**: Visual indicator at the top of the viewport tracking reading progress.
- **Floating Action Bar**: Quick Like with heart burst animation, Bookmark toggle, Scroll to Comments, and 1-click Share Link to clipboard.
- **Code Block Syntax**: Styled code blocks with 1-click "Copy" button.
- **Search & Filter**: Real-time keyword search, category pills, trending tag cloud, and sorting (Latest, Most Popular, Views, Comments).
- **Dark & Light Mode**: Seamless theme switching with persistent localStorage memory.
- **Author Dashboard**: Overview metrics (Total Posts, Drafts, Likes, Views), article management table, saved bookmarks, and profile settings.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend Runtime** | Node.js (ES Modules) |
| **Server Framework** | Express.js |
| **Database** | SQLite with `node:sqlite` (WAL Mode, foreign key cascade, indexed) |
| **Authentication** | JSON Web Tokens (`jsonwebtoken`) + `bcryptjs` |
| **Frontend** | Vanilla HTML5, Modern Vanilla CSS, ES6+ Modular JavaScript |
| **Typography & Icons** | Google Fonts (*Outfit*, *Plus Jakarta Sans*, *JetBrains Mono*), FontAwesome 6 |

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Seed Sample Database
```bash
npm run seed
```

### 3. Start the Server
```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🧪 Running Automated Tests

Run the built-in API test suite:
```bash
npm test
```

Run the end-to-end integration simulation:
```bash
node test/e2e-simulation.js
```

---

## 👥 Demo Accounts (Pre-seeded)

All demo accounts have password: `password123`

| Name | Username | Email | Specialization |
| :--- | :--- | :--- | :--- |
| **Alex Rivera** | `alexrivera` | `alex@example.com` | Frontend Architect |
| **Sarah Chen** | `sarahchen` | `sarah@example.com` | AI & Machine Learning |
| **David Miller** | `davidmiller` | `david@example.com` | Backend & Systems |
| **Elena Rossi** | `elenarossi` | `elena@example.com` | UI/UX & Design Systems |

---

## 📡 RESTful API Reference

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Authenticate and receive JWT
- `GET /api/auth/me` - Get current user profile and author metrics (Auth required)
- `PUT /api/auth/profile` - Update display name, avatar, bio (Auth required)
- `GET /api/auth/demo-users` - List demo accounts

### Blog Posts
- `GET /api/posts` - List posts (supports `page`, `limit`, `category`, `tag`, `search`, `sort`, `author_id`)
- `GET /api/posts/:id_or_slug` - Get single post with author info and related posts
- `POST /api/posts` - Create post (Auth required)
- `PUT /api/posts/:id` - Update post (Author only)
- `DELETE /api/posts/:id` - Delete post and all associated comments (Author only)
- `POST /api/posts/:id/like` - Toggle like on post (Auth required)
- `POST /api/posts/:id/bookmark` - Toggle bookmark on post (Auth required)
- `GET /api/posts/bookmarks` - List user's bookmarked posts (Auth required)

### Comments
- `GET /api/posts/:postId/comments` - Get threaded comments tree for a post
- `POST /api/posts/:postId/comments` - Add comment or nested reply (Auth required)
- `DELETE /api/comments/:id` - Delete comment (Comment author or post owner)
- `POST /api/comments/:id/like` - Toggle comment like (Auth required)

### Metadata & Authors
- `GET /api/users/:username` - Author public profile with all their published articles
- `GET /api/meta/categories` - Categories with article counts
- `GET /api/meta/tags` - Distinct tags with occurrence counts
- `GET /api/meta/stats` - Platform-wide statistics (total articles, authors, comments, likes)
