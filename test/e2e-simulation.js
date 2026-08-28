import test from 'node:test';
import assert from 'node:assert/strict';

const BASE_URL = 'http://localhost:3000';

test('Full E2E User Journey Simulation', async (t) => {
  console.log('⚡ Starting Complete E2E Platform Simulation on', BASE_URL);

  // 1. Health check
  const healthRes = await fetch(`${BASE_URL}/api/health`);
  assert.equal(healthRes.status, 200, 'Server health check must return 200');
  const healthData = await healthRes.json();
  assert.equal(healthData.status, 'ok');

  // 2. Fetch demo users
  const demoRes = await fetch(`${BASE_URL}/api/auth/demo-users`);
  assert.equal(demoRes.status, 200);
  const { demoUsers } = await demoRes.json();
  assert.ok(demoUsers.length >= 4, 'Must have at least 4 demo accounts available');

  // 3. Register a new user
  const uniqueId = Date.now();
  const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Jordan Belfort',
      username: `jordan_${uniqueId}`,
      email: `jordan_${uniqueId}@nexus.dev`,
      password: 'securePassword123!',
      bio: 'Full Stack Engineer exploring high-concurrency architectures and design systems.'
    })
  });
  assert.equal(regRes.status, 201, 'Registration should return 201');
  const { token, user } = await regRes.json();
  assert.ok(token, 'JWT token must be issued');
  console.log(`✅ Registered user: ${user.name} (@${user.username})`);

  // 4. Create a new technical blog post
  const newPostPayload = {
    title: `Building Event-Driven Systems with Node.js & SQLite in 2026 (${uniqueId})`,
    subtitle: 'A practical guide to zero-latency caching, WAL journaling, and modular architectures.',
    content: `# Event-Driven Architecture in Modern Web Apps\n\nEvent-driven architectures decouple services and provide immense scalability.\n\n## 1. Relational Integrity with Embedded SQLite\n\n\`\`\`javascript\nconst db = new DatabaseSync('app.db');\ndb.exec('PRAGMA journal_mode = WAL;');\n\`\`\`\n\n> "Simplicity is prerequisite for reliability." — Edsger W. Dijkstra\n\n### Summary\n\n- Zero network latency\n- Full ACID transactions`,
    category: 'Backend',
    tags: ['Node.js', 'Architecture', 'SQLite', 'Events'],
    cover_image: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=1200&auto=format&fit=crop&q=80',
    published: 1
  };

  const createPostRes = await fetch(`${BASE_URL}/api/posts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(newPostPayload)
  });
  assert.equal(createPostRes.status, 201, 'Post creation must return 201');
  const { post: createdPost } = await createPostRes.json();
  assert.ok(createdPost.id, 'Created post must have an ID');
  assert.ok(createdPost.slug, 'Created post must have a slug');
  console.log(`✅ Created blog post: "${createdPost.title}" (slug: ${createdPost.slug})`);

  // 5. Fetch the single post and verify views count & author details
  const getPostRes = await fetch(`${BASE_URL}/api/posts/${createdPost.slug}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(getPostRes.status, 200);
  const { post: fetchedPost, relatedPosts } = await getPostRes.json();
  assert.equal(fetchedPost.title, newPostPayload.title);
  assert.equal(fetchedPost.views_count, 1);
  assert.ok(Array.isArray(relatedPosts));
  console.log(`✅ Retrieved single post with view increment: ${fetchedPost.views_count} view`);

  // 6. Post a top-level comment as Jordan
  const commentRes = await fetch(`${BASE_URL}/api/posts/${createdPost.id}/comments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      content: 'This architecture pattern has saved us thousands in cloud database bills!'
    })
  });
  assert.equal(commentRes.status, 201);
  const { comment: topComment } = await commentRes.json();
  assert.ok(topComment.id);
  console.log(`✅ Posted top-level comment #${topComment.id}`);

  // 7. Login as Alex Rivera and reply to Jordan's comment
  const alexLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      emailOrUsername: 'alexrivera',
      password: 'password123'
    })
  });
  const { token: alexToken } = await alexLoginRes.json();

  const replyRes = await fetch(`${BASE_URL}/api/posts/${createdPost.id}/comments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${alexToken}`
    },
    body: JSON.stringify({
      content: '@jordan Exactly! WAL mode with node:sqlite gives near-memory speeds.',
      parent_id: topComment.id
    })
  });
  assert.equal(replyRes.status, 201);
  const { comment: replyComment } = await replyRes.json();
  assert.equal(replyComment.parent_id, topComment.id);
  console.log(`✅ Alex replied to Jordan's comment: nested reply #${replyComment.id}`);

  // 8. Fetch comments tree
  const treeRes = await fetch(`${BASE_URL}/api/posts/${createdPost.id}/comments`);
  assert.equal(treeRes.status, 200);
  const treeData = await treeRes.json();
  assert.equal(treeData.totalCount, 2);
  assert.equal(treeData.comments.length, 1);
  assert.equal(treeData.comments[0].replies.length, 1);
  assert.equal(treeData.comments[0].replies[0].id, replyComment.id);
  console.log('✅ Comments tree structure verified with nested replies');

  // 9. Like & Bookmark post
  const likeRes = await fetch(`${BASE_URL}/api/posts/${createdPost.id}/like`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(likeRes.status, 200);
  const likeData = await likeRes.json();
  assert.equal(likeData.liked, true);
  assert.equal(likeData.likesCount, 1);

  const bmRes = await fetch(`${BASE_URL}/api/posts/${createdPost.id}/bookmark`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(bmRes.status, 200);
  const bmData = await bmRes.json();
  assert.equal(bmData.bookmarked, true);
  console.log('✅ Post liked and bookmarked successfully');

  // 10. Update blog post
  const updateRes = await fetch(`${BASE_URL}/api/posts/${createdPost.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      title: `${newPostPayload.title} [Updated Ed.]`,
      subtitle: 'Updated with benchmark charts and performance graphs.'
    })
  });
  assert.equal(updateRes.status, 200);
  const updateData = await updateRes.json();
  assert.ok(updateData.post.title.includes('[Updated Ed.]'));
  console.log('✅ Post updated successfully');

  // 11. Fetch Jordan dashboard stats
  const meRes = await fetch(`${BASE_URL}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(meRes.status, 200);
  const meData = await meRes.json();
  assert.equal(meData.stats.totalPosts, 1);
  assert.equal(meData.stats.publishedPosts, 1);
  assert.equal(meData.stats.totalLikesReceived, 1);
  assert.equal(meData.stats.bookmarksCount, 1);
  console.log('✅ Author dashboard metrics verified:', meData.stats);

  // 12. Delete post
  const delRes = await fetch(`${BASE_URL}/api/posts/${createdPost.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(delRes.status, 200);
  console.log('✅ Post deleted successfully');
});
