import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { db, initDatabase } from './database.js';

export function seedData() {
  initDatabase();

  // Clear existing data in reverse foreign key order
  db.exec(`
    DELETE FROM bookmarks;
    DELETE FROM comment_likes;
    DELETE FROM post_likes;
    DELETE FROM comments;
    DELETE FROM posts;
    DELETE FROM users;
  `);

  console.log('Seeding initial data...');

  const passwordHash = bcrypt.hashSync('password123', 10);

  // Insert Demo Users
  const insertUser = db.prepare(`
    INSERT INTO users (username, email, password_hash, name, avatar, bio, role)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  insertUser.run(
    'alexrivera',
    'alex@example.com',
    passwordHash,
    'Alex Rivera',
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    'Principal Frontend Architect & open-source contributor. Passionate about CSS wizardry, micro-interactions, and accessible web standards.',
    'author'
  );

  insertUser.run(
    'sarahchen',
    'sarah@example.com',
    passwordHash,
    'Sarah Chen',
    'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    'Staff AI Engineer & Researcher. Building multi-agent systems and exploring human-AI collaborative workflows.',
    'author'
  );

  insertUser.run(
    'davidmiller',
    'david@example.com',
    passwordHash,
    'David Miller',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    'Backend Engineer & Database enthusiast. Writing about distributed systems, Node.js internals, and SQLite.',
    'author'
  );

  insertUser.run(
    'elenarossi',
    'elena@example.com',
    passwordHash,
    'Elena Rossi',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    'Design Systems Lead & UX strategist. Obsessed with typography, ergonomics, and delightful developer tooling.',
    'author'
  );

  // Get User IDs
  const users = db.prepare('SELECT id, username FROM users').all();
  const userMap = {};
  users.forEach((u) => {
    userMap[u.username] = u.id;
  });

  // Insert Posts
  const insertPost = db.prepare(`
    INSERT INTO posts (slug, title, subtitle, content, category, tags, cover_image, author_id, reading_time, published, views_count)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Post 1
  insertPost.run(
    'mastering-modern-css-subgrid-anchor-positioning-container-queries',
    'Mastering Modern CSS: Subgrid, Anchor Positioning & Container Queries',
    'Explore next-generation layout primitives that eliminate JavaScript-heavy hacks and transform web design.',
    `# The Revolution in Modern CSS

For years, responsive design meant calculating viewport breakpoints (\`@media\`) and relying on complex JavaScript libraries for floating tooltips, dropdowns, and harmonized grids.

With recent CSS standards, the browser handles these layout challenges natively with zero runtime overhead.

## 1. CSS Subgrid: Aligning Nested Layouts Seamlessly

Before subgrid, child elements inside nested grids could not participate in the parent's row or column definitions. Now, it's as straightforward as:

\`\`\`css
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 2rem;
}

.card-item {
  display: grid;
  grid-row: span 4;
  grid-template-rows: subgrid;
}
\`\`\`

With subgrid, header titles, badges, body text, and action footers across sibling cards align horizontally, regardless of text length!

## 2. Anchor Positioning: Popovers and Tooltips Without JavaScript

CSS Anchor Positioning allows tethering an absolute element directly to a target anchor element anywhere in the DOM:

\`\`\`css
.anchor-btn {
  anchor-name: --tooltip-anchor;
}

.tooltip-popup {
  position: absolute;
  position-anchor: --tooltip-anchor;
  top: anchor(bottom);
  left: anchor(center);
  transform: translateX(-50%);
}
\`\`\`

> **Key Takeaway**: Anchor positioning avoids expensive \`getBoundingClientRect\` loops during scroll, ensuring silky 60fps animations.

## 3. Container Queries: True Component-Driven Styling

Viewport media queries style based on the entire screen size. Container queries allow components to adapt according to the available width of their own parent container:

\`\`\`css
.card-wrapper {
  container-type: inline-size;
  container-name: card;
}

@container card (min-width: 500px) {
  .card-inner {
    display: flex;
    flex-direction: row;
    gap: 1.5rem;
  }
}
\`\`\`

### Summary Table

| Feature | Primary Purpose | Legacy Replacement |
| :--- | :--- | :--- |
| **Subgrid** | Nested grid column/row alignment | JS alignment scripts / fixed heights |
| **Anchor Positioning** | Declarative popup tethering | Popper.js, Floating UI |
| **Container Queries** | Component-level responsive layouts | Viewport \`@media\` queries |

Start adopting these primitives in your production design systems today!`,
    'Web Development',
    JSON.stringify(['CSS', 'Frontend', 'Design Systems', 'WebDev']),
    'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=1200&auto=format&fit=crop&q=80',
    userMap['alexrivera'],
    5,
    1,
    428
  );

  // Post 2
  insertPost.run(
    'architecting-autonomous-ai-agents-in-2026',
    'Architecting Autonomous AI Agents in 2026: Tool Calling, Memory & Reflection',
    'A deep dive into building reliable multi-agent systems with structured reasoning loops and self-healing execution.',
    `# The Evolution of Autonomous AI Agents

Building production-grade AI agents has moved beyond single prompt-response LLM calls. Modern agents combine structured tool calling, dynamic context injection, deterministic sandboxes, and reflection loops.

## Core Pillars of an Autonomous Agent

1. **Structured Tool Calling**: Providing typed JSON schemas for API tools so models produce strictly parseable inputs.
2. **State & Memory Management**: Short-term conversational context coupled with long-term semantic knowledge retrieval.
3. **Execution & Feedback Loop**: Letting the agent inspect tool outputs, catch errors, and iteratively refine its plan.
4. **Safety & Guardrails**: Enforcing user approval checkpoints on mutating operations.

\`\`\`javascript
// Simplified Agent Reasoning Loop
async function runAgentLoop(task, tools, maxSteps = 10) {
  let context = [{ role: 'system', content: 'You are a helpful coding assistant.' }];
  context.push({ role: 'user', content: task });

  for (let step = 0; step < maxSteps; step++) {
    const response = await callLLM(context, tools);
    
    if (response.toolCall) {
      const result = await executeTool(response.toolCall);
      context.push({ role: 'tool', content: JSON.stringify(result) });
    } else {
      return response.finalAnswer;
    }
  }
  throw new Error('Maximum steps exceeded');
}
\`\`\`

## Dealing with Hallucinations through Reflection

By feeding intermediate validation checks (e.g. linter errors, unit test outputs) back into the prompt context, the agent self-corrects without requiring human intervention.

> *"The power of modern agentic workflows comes not from a single brilliant response, but from the ability to verify and recover from mistakes."*

Stay tuned for part 2 where we implement multi-agent delegation!`,
    'AI & Machine Learning',
    JSON.stringify(['AI', 'Agents', 'LLM', 'JavaScript', 'Architecture']),
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80',
    userMap['sarahchen'],
    6,
    1,
    652
  );

  // Post 3
  insertPost.run(
    'high-performance-rest-and-database-design-with-sqlite-and-nodejs',
    'High-Performance REST & Database Design with SQLite & Node.js',
    'Why embedded SQLite with WAL mode is the secret weapon for lightning-fast, ultra-reliable full-stack applications.',
    `# Why SQLite is King for Modern Web Applications

Many developers automatically default to heavy external database servers (Postgres, MySQL) even for applications that would run 10x faster and with zero maintenance on embedded SQLite.

## The Power of Write-Ahead Logging (WAL)

By default, SQLite locks the whole database during write transactions. Enabling **WAL Mode** unlocks concurrent readers alongside an active writer:

\`\`\`sql
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA foreign_keys = ON;
\`\`\`

### Performance Comparison

- **Network Latency**: 0ms (In-process C/native calls) vs 2-15ms per round-trip for remote DBs.
- **Transactions / Sec**: 50,000+ reads/sec on a standard laptop.
- **Backup & Portability**: The entire database is a single file on disk, making snapshots and zero-downtime replication trivial.

## Designing Clean Relational Schemas

Ensure you always enforce foreign keys and index your query pathways:

\`\`\`sql
CREATE TABLE comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_comments_post ON comments(post_id);
\`\`\`

Combine this with clean Express route handlers and you have an unbeatable stack.`,
    'Backend',
    JSON.stringify(['Backend', 'Node.js', 'SQLite', 'Database', 'Performance']),
    'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=1200&auto=format&fit=crop&q=80',
    userMap['davidmiller'],
    4,
    1,
    389
  );

  // Post 4
  insertPost.run(
    'the-art-of-micro-interactions-crafting-delightful-user-experiences',
    'The Art of Micro-Interactions: Crafting Delightful User Experiences',
    'From tactile button states to seamless page transitions: the subtle design details that elevate good products into great ones.',
    `# The Magic of Micro-Interactions

Micro-interactions are contained product moments that do one small thing with elegance: liking a post, toggling dark mode, dragging an item into a bookmark list, or seeing a subtle pulse on a notification bell.

## Why Do They Matter?

1. **Immediate Feedback**: Users never wonder if their click registered.
2. **Emotional Connection**: Playful transitions build brand character.
3. **Clarity & Spatial Orientation**: Visual continuity guides the user's eye across view transitions.

## Crafting a Tactile Heart Burst

Instead of an instant icon color change, use a spring keyframe animation:

\`\`\`css
@keyframes heartBurst {
  0% { transform: scale(1); }
  50% { transform: scale(1.35) rotate(-8deg); }
  75% { transform: scale(0.92) rotate(4deg); }
  100% { transform: scale(1) rotate(0deg); }
}

.liked-heart {
  animation: heartBurst 400ms cubic-bezier(0.175, 0.885, 0.32, 1.275);
  color: #ef4444;
}
\`\`\`

## Rules for Great Micro-Interactions

- Keep animations under 300ms–400ms.
- Respect \`prefers-reduced-motion\`.
- Never block user interaction while an animation plays.

Delight your users by sweating the small details!`,
    'Design & UX',
    JSON.stringify(['UI/UX', 'Design', 'CSS', 'Animation', 'Product']),
    'https://images.unsplash.com/photo-1545235617-9465d2a55698?w=1200&auto=format&fit=crop&q=80',
    userMap['elenarossi'],
    4,
    1,
    512
  );

  // Post 5
  insertPost.run(
    'the-senior-engineer-mindset-from-code-to-impact',
    'The Senior Engineer Mindset: From Writing Code to Delivering Impact',
    'Practical lessons on trade-offs, communication, mentoring, and technical decision making in fast-moving engineering teams.',
    `# What Truly Defines Seniority in Software Engineering?

Early in our careers, we measure our value by the number of lines of code shipped, the complexity of the algorithms we write, or how fast we solve a ticket.

As you progress toward Senior, Staff, and Principal levels, the metrics shift fundamentally toward:
- **Clarity over Cleverness**: Writing code that junior teammates can debug at 2 AM.
- **Identifying High-Leverage Problems**: Knowing what *not* to build.
- **Elevating Others**: Mentorship, code reviews, and creating psychological safety.

## 1. The Power of Written Communication

A 1-page Design Document before writing code saves weeks of wasted iterations. Structure your proposals with:
- **Context & Problem Statement**
- **Non-Goals**
- **Proposed Solution & Trade-offs**
- **Alternative Approaches Considered**

## 2. Empathy as an Engineering Superpower

Software is written by humans, for humans. Listen before prescribing architectures. Celebrate teammates' wins and treat incidents as blameless learning opportunities.`,
    'Leadership & Career',
    JSON.stringify(['Career', 'Engineering', 'Leadership', 'Mentorship']),
    'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1200&auto=format&fit=crop&q=80',
    userMap['alexrivera'],
    5,
    1,
    734
  );

  // Get inserted post IDs
  const posts = db.prepare('SELECT id, slug FROM posts').all();
  const postMap = {};
  posts.forEach((p) => {
    postMap[p.slug] = p.id;
  });

  // Insert Comments with nested replies
  const insertComment = db.prepare(`
    INSERT INTO comments (post_id, user_id, parent_id, content, created_at)
    VALUES (?, ?, ?, ?, datetime('now', ?))
  `);

  // Comments for Post 1 (CSS Subgrid)
  const c1 = insertComment.run(
    postMap['mastering-modern-css-subgrid-anchor-positioning-container-queries'],
    userMap['sarahchen'],
    null,
    'Subgrid has completely eliminated all our card alignment headaches in our component library! Great breakdown.',
    '-3 hours'
  );

  insertComment.run(
    postMap['mastering-modern-css-subgrid-anchor-positioning-container-queries'],
    userMap['alexrivera'],
    c1.lastInsertRowid,
    '@sarahchen Exactly! Being able to align subgrid elements across sibling cards without JS is an absolute game-changer.',
    '-2 hours'
  );

  insertComment.run(
    postMap['mastering-modern-css-subgrid-anchor-positioning-container-queries'],
    userMap['davidmiller'],
    null,
    'Anchor positioning looks super promising. Is the browser support ready for mainstream production yet?',
    '-1 hours'
  );

  // Comments for Post 2 (AI Agents)
  const c4 = insertComment.run(
    postMap['architecting-autonomous-ai-agents-in-2026'],
    userMap['davidmiller'],
    null,
    'The reflection loop concept is so critical. Without self-healing linter and test validation checks, agents get stuck easily.',
    '-5 hours'
  );

  insertComment.run(
    postMap['architecting-autonomous-ai-agents-in-2026'],
    userMap['sarahchen'],
    c4.lastInsertRowid,
    '@davidmiller Couldn’t agree more! In our benchmarks, adding a simple verification step increased multi-step task success rates by over 40%.',
    '-4 hours'
  );

  insertComment.run(
    postMap['architecting-autonomous-ai-agents-in-2026'],
    userMap['elenarossi'],
    null,
    'Excited for Part 2! Will you be covering human-in-the-loop approvals and latency optimizations?',
    '-2 hours'
  );

  // Comments for Post 3 (SQLite)
  insertComment.run(
    postMap['high-performance-rest-and-database-design-with-sqlite-and-nodejs'],
    userMap['alexrivera'],
    null,
    'SQLite with WAL mode and node:sqlite is criminally underrated. Clean, zero configuration, and blazing fast.',
    '-6 hours'
  );

  // Insert Likes
  const insertPostLike = db.prepare(`
    INSERT INTO post_likes (post_id, user_id) VALUES (?, ?)
  `);

  insertPostLike.run(postMap['mastering-modern-css-subgrid-anchor-positioning-container-queries'], userMap['sarahchen']);
  insertPostLike.run(postMap['mastering-modern-css-subgrid-anchor-positioning-container-queries'], userMap['davidmiller']);
  insertPostLike.run(postMap['mastering-modern-css-subgrid-anchor-positioning-container-queries'], userMap['elenarossi']);
  insertPostLike.run(postMap['architecting-autonomous-ai-agents-in-2026'], userMap['alexrivera']);
  insertPostLike.run(postMap['architecting-autonomous-ai-agents-in-2026'], userMap['davidmiller']);
  insertPostLike.run(postMap['high-performance-rest-and-database-design-with-sqlite-and-nodejs'], userMap['alexrivera']);
  insertPostLike.run(postMap['the-art-of-micro-interactions-crafting-delightful-user-experiences'], userMap['sarahchen']);
  insertPostLike.run(postMap['the-senior-engineer-mindset-from-code-to-impact'], userMap['davidmiller']);

  // Insert Bookmarks
  const insertBookmark = db.prepare(`
    INSERT INTO bookmarks (post_id, user_id) VALUES (?, ?)
  `);
  insertBookmark.run(postMap['mastering-modern-css-subgrid-anchor-positioning-container-queries'], userMap['alexrivera']);
  insertBookmark.run(postMap['architecting-autonomous-ai-agents-in-2026'], userMap['alexrivera']);
  insertBookmark.run(postMap['high-performance-rest-and-database-design-with-sqlite-and-nodejs'], userMap['sarahchen']);

  console.log('Seed completed successfully!');
}

// If executed directly via CLI
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  seedData();
}
