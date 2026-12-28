// Seeds the superadmin (always) and sample data (once).
// Run with: npx prisma db seed
// Safe to re-run: the superadmin is upserted, and sample data is skipped if posts exist.

const bcrypt = require('bcrypt');
const prisma = require('../src/config/db');

const SALT_ROUNDS = 12;

function requireEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be set in .env to run the seed.`);
  return value;
}

async function seedSuperadmin() {
  const email = requireEnv('SUPERADMIN_EMAIL').trim().toLowerCase();
  const username = requireEnv('SUPERADMIN_USERNAME').trim().toLowerCase();
  const password = requireEnv('SUPERADMIN_PASSWORD');
  if (password.length < 12) throw new Error('SUPERADMIN_PASSWORD must be at least 12 characters.');

  const superadmin = await prisma.user.upsert({
    where: { email },
    // Existing account: only make sure it is still the superadmin; never reset its password.
    update: { role: 'SUPERADMIN' },
    create: {
      email,
      username,
      passwordHash: await bcrypt.hash(password, SALT_ROUNDS),
      role: 'SUPERADMIN',
      bio: 'Site owner.',
    },
  });
  console.log(`Superadmin ready: ${superadmin.username} <${superadmin.email}>`);
  return superadmin;
}

async function seedSampleData() {
  // On the live server the sample data is optional: it is added only if its password is set there.
  if (process.env.NODE_ENV === 'production' && !process.env.SEED_SAMPLE_PASSWORD) {
    console.log('SEED_SAMPLE_PASSWORD is not set: skipping sample data.');
    return;
  }
  if ((await prisma.post.count()) > 0) {
    console.log('Posts already exist: skipping sample data.');
    return;
  }

  const samplePassword = requireEnv('SEED_SAMPLE_PASSWORD');
  const passwordHash = await bcrypt.hash(samplePassword, SALT_ROUNDS);

  await prisma.$transaction(async (tx) => {
    const makeUser = (username, role = 'USER', bio = null) =>
      tx.user.upsert({
        where: { email: `${username}@example.com` },
        update: {},
        create: { username, email: `${username}@example.com`, passwordHash, role, bio },
      });

    const alice = await makeUser('alice', 'USER', 'Frontend dev, React fan.');
    const bob = await makeUser('bob', 'USER', 'Backend and databases.');
    const carol = await makeUser('carol');
    const dave = await makeUser('dave', 'ADMIN', 'Community moderator.');

    const tagNames = ['javascript', 'react', 'node.js', 'express', 'postgresql', 'prisma'];
    const tags = {};
    for (const name of tagNames) {
      tags[name] = await tx.tag.upsert({ where: { name }, update: {}, create: { name } });
    }

    const createPost = (author, title, content, tagList) =>
      tx.post.create({
        data: {
          authorId: author.id,
          title,
          content,
          tags: { create: tagList.map((t) => ({ tagId: tags[t].id })) },
        },
      });

    const p1 = await createPost(
      alice,
      'How do I stop useEffect from running twice?',
      'In development my `useEffect` fires **twice** on mount.\n\n```jsx\nuseEffect(() => {\n  fetchData();\n}, []);\n```\n\nIs this a bug?',
      ['react', 'javascript'],
    );
    const p2 = await createPost(
      bob,
      'Express error handling with async routes',
      'What is the cleanest way to catch errors thrown in `async` route handlers in **Express 5**?',
      ['express', 'node.js'],
    );
    const p3 = await createPost(
      carol,
      'Prisma: one vote per user per post?',
      'How do I make sure a user can only vote once on a post, *at the database level*?',
      ['prisma', 'postgresql'],
    );

    const c1 = await tx.comment.create({
      data: {
        postId: p1.id,
        authorId: bob.id,
        content: "That's React StrictMode. It mounts, unmounts and remounts in dev to surface bugs. Production runs it once.",
      },
    });
    const c1reply = await tx.comment.create({
      data: { postId: p1.id, authorId: alice.id, parentId: c1.id, content: 'That explains it, thanks!' },
    });
    const c2 = await tx.comment.create({
      data: {
        postId: p2.id,
        authorId: alice.id,
        content: 'Express 5 forwards rejected promises to `next(err)` for you, so a central error handler is enough.',
      },
    });
    const c3 = await tx.comment.create({
      data: {
        postId: p3.id,
        authorId: dave.id,
        content: 'Add a composite unique constraint: `@@unique([userId, postId])`.',
      },
    });
    const c3reply = await tx.comment.create({
      data: { postId: p3.id, authorId: carol.id, parentId: c3.id, content: 'Perfect, that is exactly what I needed.' },
    });

    await tx.vote.createMany({
      data: [
        { userId: bob.id, postId: p1.id, value: 1 },
        { userId: carol.id, postId: p1.id, value: 1 },
        { userId: alice.id, postId: p2.id, value: 1 },
        { userId: carol.id, postId: p2.id, value: -1 },
        { userId: alice.id, postId: p3.id, value: 1 },
        { userId: alice.id, commentId: c1.id, value: 1 },
        { userId: carol.id, commentId: c1.id, value: 1 },
        { userId: bob.id, commentId: c2.id, value: 1 },
        { userId: carol.id, commentId: c3.id, value: 1 },
      ],
    });

    await tx.notification.createMany({
      data: [
        { recipientId: alice.id, actorId: bob.id, type: 'POST_COMMENT', postId: p1.id, commentId: c1.id },
        { recipientId: bob.id, actorId: alice.id, type: 'COMMENT_REPLY', postId: p1.id, commentId: c1reply.id },
        { recipientId: bob.id, actorId: alice.id, type: 'POST_COMMENT', postId: p2.id, commentId: c2.id, isRead: true },
        { recipientId: carol.id, actorId: dave.id, type: 'POST_COMMENT', postId: p3.id, commentId: c3.id },
        { recipientId: dave.id, actorId: carol.id, type: 'COMMENT_REPLY', postId: p3.id, commentId: c3reply.id },
      ],
    });
  });

  console.log('Sample data created: 4 users (alice, bob, carol, admin dave), 6 tags, 3 posts, 5 comments, 9 votes, 5 notifications.');
}

async function main() {
  await seedSuperadmin();
  await seedSampleData();
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
