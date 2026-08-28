import test from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../server/server.js';
import { db, initDatabase } from '../server/db/database.js';
import { seedData } from '../server/db/seed.js';

let server;
let baseUrl;

test.before(async () => {
  seedData();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const port = server.address().port;
      baseUrl = `http://localhost:${port}`;
      console.log(`Test server running at ${baseUrl}`);
      resolve();
    });
  });
});

test.after(() => {
  if (server) server.close();
});

test('1. Auth API - User registration and login', async () => {
  // Test Registration
  const testUser = {
    username: `testuser_${Date.now()}`,
    email: `test_${Date.now()}@example.com`,
    password: 'password123',
    name: 'Test Developer',
    bio: 'Writing code and unit tests.'
  };

  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(testUser)
  });

  assert.equal(regRes.status, 201, 'Registration should return 201');
  const regData = await regRes.json();
  assert.ok(regData.token, 'Token must be returned upon registration');
  assert.equal(regData.user.username, testUser.username);

  // Test Login
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      emailOrUsername: testUser.email,
      password: 'password123'
    })
  });

  assert.equal(loginRes.status, 200, 'Login should succeed with 200');
  const loginData = await loginRes.json();
  assert.ok(loginData.token, 'Login must return a JWT token');

  // Test /api/auth/me
  const meRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${loginData.token}` }
  });
  assert.equal(meRes.status, 200);
  const meData = await meRes.json();
  assert.equal(meData.user.email, testUser.email);
  assert.ok(meData.stats !== undefined);
});

test('2. Posts API - List, filter, and search posts', async () => {
  const res = await fetch(`${baseUrl}/api/posts?limit=5`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(Array.isArray(data.posts));
  assert.ok(data.posts.length > 0);
  assert.ok(data.pagination);

  // Test search
  const searchRes = await fetch(`${baseUrl}/api/posts?search=CSS`);
  const searchData = await searchRes.json();
  assert.ok(searchData.posts.some(p => p.title.includes('CSS')));

  // Test category filter
  const catRes = await fetch(`${baseUrl}/api/posts?category=Web%20Development`);
  const catData = await catRes.json();
  assert.ok(catData.posts.every(p => p.category === 'Web Development'));
});

test('3. Posts API - Create, edit, and delete post', async () => {
  // Login as demo user
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      emailOrUsername: 'sarahchen',
      password: 'password123'
    })
  });
  const { token, user } = await loginRes.json();

  // Create post
  const newPostData = {
    title: `Unit Test Post ${Date.now()}`,
    subtitle: 'A testing subtitle for validation',
    content: '# Heading 1\n\nThis is a test post body with markdown.',
    category: 'Web Development',
    tags: ['Testing', 'JavaScript'],
    published: 1
  };

  const createRes = await fetch(`${baseUrl}/api/posts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(newPostData)
  });

  assert.equal(createRes.status, 201);
  const createData = await createRes.json();
  const createdPost = createData.post;
  assert.ok(createdPost.id);
  assert.equal(createdPost.title, newPostData.title);

  // Edit post
  const editRes = await fetch(`${baseUrl}/api/posts/${createdPost.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      title: `${newPostData.title} - Updated`,
      content: 'Updated content body'
    })
  });

  assert.equal(editRes.status, 200);
  const editData = await editRes.json();
  assert.equal(editData.post.title, `${newPostData.title} - Updated`);

  // Delete post
  const delRes = await fetch(`${baseUrl}/api/posts/${createdPost.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(delRes.status, 200);

  // Verify post is gone
  const getRes = await fetch(`${baseUrl}/api/posts/${createdPost.id}`);
  assert.equal(getRes.status, 404);
});

test('4. Comments API - Add comment, reply, and like', async () => {
  // Login as alexrivera
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      emailOrUsername: 'alexrivera',
      password: 'password123'
    })
  });
  const { token } = await loginRes.json();

  // Get a post
  const postsRes = await fetch(`${baseUrl}/api/posts`);
  const { posts } = await postsRes.json();
  const targetPost = posts[0];

  // Add comment
  const commentRes = await fetch(`${baseUrl}/api/posts/${targetPost.id}/comments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      content: 'Fascinating article! Thanks for sharing this detailed perspective.'
    })
  });

  assert.equal(commentRes.status, 201);
  const commentData = await commentRes.json();
  const createdComment = commentData.comment;
  assert.ok(createdComment.id);

  // Add nested reply
  const replyRes = await fetch(`${baseUrl}/api/posts/${targetPost.id}/comments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      content: 'Replying to myself to confirm nested reply threading works!',
      parent_id: createdComment.id
    })
  });

  assert.equal(replyRes.status, 201);

  // Fetch comments tree
  const listCommentsRes = await fetch(`${baseUrl}/api/posts/${targetPost.id}/comments`);
  assert.equal(listCommentsRes.status, 200);
  const listCommentsData = await listCommentsRes.json();
  const foundParent = listCommentsData.comments.find(c => c.id === createdComment.id);
  assert.ok(foundParent, 'Created comment must be present in top-level');
  assert.ok(foundParent.replies.length > 0, 'Reply must be nested inside parent replies');

  // Like comment
  const likeCommentRes = await fetch(`${baseUrl}/api/comments/${createdComment.id}/like`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(likeCommentRes.status, 200);
  const likeCommentData = await likeCommentRes.json();
  assert.equal(likeCommentData.liked, true);
  assert.equal(likeCommentData.likesCount, 1);
});

test('5. Likes & Bookmarks API - Toggle interactions', async () => {
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      emailOrUsername: 'davidmiller',
      password: 'password123'
    })
  });
  const { token } = await loginRes.json();

  const postsRes = await fetch(`${baseUrl}/api/posts`);
  const { posts } = await postsRes.json();
  const targetPost = posts[0];

  // Like post
  const likeRes = await fetch(`${baseUrl}/api/posts/${targetPost.id}/like`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(likeRes.status, 200);
  const likeData = await likeRes.json();
  assert.ok(typeof likeData.liked === 'boolean');

  // Bookmark post
  const bmRes = await fetch(`${baseUrl}/api/posts/${targetPost.id}/bookmark`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(bmRes.status, 200);
  const bmData = await bmRes.json();
  assert.ok(typeof bmData.bookmarked === 'boolean');

  // Fetch bookmarks
  const myBmRes = await fetch(`${baseUrl}/api/posts/bookmarks`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(myBmRes.status, 200);
  const myBmData = await myBmRes.json();
  assert.ok(Array.isArray(myBmData.posts));
});

test('6. Meta API - Categories, tags, stats, author profile', async () => {
  const metaCat = await (await fetch(`${baseUrl}/api/meta/categories`)).json();
  assert.ok(Array.isArray(metaCat.categories));
  assert.ok(metaCat.categories.length > 0);

  const metaTags = await (await fetch(`${baseUrl}/api/meta/tags`)).json();
  assert.ok(Array.isArray(metaTags.tags));
  assert.ok(metaTags.tags.length > 0);

  const metaStats = await (await fetch(`${baseUrl}/api/meta/stats`)).json();
  assert.ok(metaStats.stats.totalPosts > 0);
  assert.ok(metaStats.stats.totalAuthors > 0);

  const authorRes = await fetch(`${baseUrl}/api/users/sarahchen`);
  assert.equal(authorRes.status, 200);
  const authorData = await authorRes.json();
  assert.equal(authorData.user.username, 'sarahchen');
  assert.ok(Array.isArray(authorData.posts));
});
