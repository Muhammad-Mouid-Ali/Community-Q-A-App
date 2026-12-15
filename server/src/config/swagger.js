const path = require('path');
const swaggerJsdoc = require('swagger-jsdoc');

// OpenAPI spec built from this base definition plus the @openapi JSDoc blocks
// in src/routes/*.js and src/index.js. Document each new route next to its code.
const spec = swaggerJsdoc({
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Community Q&A API',
      version: '1.0.0',
      description:
        'REST API for the Community Q&A / Knowledge Base app. ' +
        'Protected endpoints need `Authorization: Bearer <token>`; use the **Authorize** button above.',
    },
    servers: [{ url: '/', description: 'This server' }],
    // Sections in the Swagger UI, in this order.
    tags: [
      { name: 'Auth', description: 'Register, log in, and who am I.' },
      { name: 'Users', description: 'Your profile; the user list (admin) and promote/demote (superadmin).' },
      { name: 'Posts', description: 'Questions and articles. Public to read; edit and delete follow the permission table.' },
      { name: 'Comments', description: 'Comments and replies on posts.' },
      { name: 'Votes', description: 'Upvote / downvote posts and comments. The same vote again removes it.' },
      { name: 'Tags', description: 'Tags with their post counts.' },
      { name: 'Notifications', description: 'Your notifications: new comments, replies and role changes.' },
      { name: 'Uploads', description: 'Avatar and post cover images (multipart/form-data, field "image").' },
      { name: 'System', description: 'Health check.' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      // Shared responses for protected routes: use `$ref: '#/components/responses/Unauthorized'`
      // (and Forbidden for admin-only routes).
      responses: {
        Unauthorized: {
          description: 'Missing, invalid or expired token.',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Error' },
              example: { error: { message: 'Authentication required.' } },
            },
          },
        },
        Forbidden: {
          description: 'Logged in, but the role is not allowed to do this.',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Error' },
              example: { error: { message: 'You do not have permission to do this.' } },
            },
          },
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            error: {
              type: 'object',
              properties: {
                message: { type: 'string', example: 'Not found: GET /api/nope' },
              },
            },
          },
        },
        ValidationError: {
          type: 'object',
          properties: {
            error: {
              type: 'object',
              properties: {
                message: { type: 'string', example: 'Validation failed' },
                details: {
                  type: 'object',
                  description: 'One message per invalid field.',
                  additionalProperties: { type: 'string' },
                },
              },
            },
          },
        },
        // Public fields of the person who wrote a post or comment.
        Author: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 3 },
            username: { type: 'string', example: 'alice' },
            avatarUrl: { type: 'string', nullable: true, example: null },
            role: { type: 'string', enum: ['USER', 'ADMIN', 'SUPERADMIN'], example: 'USER' },
          },
        },
        Post: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 12 },
            title: { type: 'string', example: 'How do I paginate with Prisma?' },
            body: { type: 'string', description: 'Markdown', example: 'I tried `skip` and `take`, but...' },
            coverImageUrl: { type: 'string', nullable: true, example: null },
            author: { $ref: '#/components/schemas/Author' },
            tags: { type: 'array', items: { type: 'string' }, example: ['prisma', 'postgresql'] },
            score: { type: 'integer', description: 'Upvotes minus downvotes', example: 4 },
            voteCount: { type: 'integer', description: 'Number of votes cast', example: 6 },
            myVote: { type: 'integer', enum: [1, -1, 0], nullable: true, description: "Your own vote when a valid token is sent (0 = no vote); null for a visitor", example: 1 },
            commentCount: { type: 'integer', example: 2 },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        Comment: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 31 },
            postId: { type: 'integer', example: 12 },
            parentId: { type: 'integer', nullable: true, description: 'Null for a top-level comment', example: null },
            body: { type: 'string', description: 'Markdown', example: 'Use `skip` and `take` with an `orderBy`.' },
            author: { $ref: '#/components/schemas/Author' },
            score: { type: 'integer', description: 'Upvotes minus downvotes', example: 2 },
            myVote: { type: 'integer', enum: [1, -1, 0], nullable: true, description: "Your own vote when a valid token is sent (0 = no vote); null for a visitor", example: 0 },
            replyCount: { type: 'integer', description: 'Number of direct replies', example: 1 },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        VoteRequest: {
          type: 'object',
          required: ['value'],
          properties: {
            value: { type: 'integer', enum: [1, -1], description: '1 = upvote, -1 = downvote', example: 1 },
          },
        },
        VoteResult: {
          type: 'object',
          properties: {
            score: { type: 'integer', description: 'Upvotes minus downvotes, after this vote', example: 5 },
            voteCount: { type: 'integer', description: 'Number of votes cast, after this vote', example: 7 },
            myVote: { type: 'integer', enum: [1, -1, 0], description: 'Your vote now; 0 means you have no vote', example: 1 },
          },
        },
        Notification: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 15 },
            type: { type: 'string', enum: ['post_comment', 'comment_reply', 'role_change'], example: 'comment_reply' },
            isRead: { type: 'boolean', example: false },
            createdAt: { type: 'string', format: 'date-time' },
            actor: {
              type: 'object',
              nullable: true,
              description: 'Who did it; null if that account was deleted',
              properties: {
                id: { type: 'integer', example: 4 },
                username: { type: 'string', example: 'bob' },
                avatarUrl: { type: 'string', nullable: true, example: null },
              },
            },
            post: {
              type: 'object',
              nullable: true,
              description: 'null for role_change',
              properties: {
                id: { type: 'integer', example: 12 },
                title: { type: 'string', example: 'How do I paginate with Prisma?' },
              },
            },
            comment: {
              type: 'object',
              nullable: true,
              description: 'The new comment or reply; null for role_change',
              properties: {
                id: { type: 'integer', example: 31 },
                excerpt: { type: 'string', description: 'First 100 characters', example: 'Use `skip` and `take` with an `orderBy`.' },
              },
            },
          },
        },
        CommentPage: {
          type: 'object',
          properties: {
            data: { type: 'array', items: { $ref: '#/components/schemas/Comment' } },
            page: { type: 'integer', example: 1 },
            limit: { type: 'integer', example: 10 },
            total: { type: 'integer', example: 4 },
            totalPages: { type: 'integer', example: 1 },
          },
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 7 },
            username: { type: 'string', example: 'newuser' },
            email: { type: 'string', format: 'email', example: 'newuser@example.com' },
            role: { type: 'string', enum: ['USER', 'ADMIN', 'SUPERADMIN'], example: 'USER' },
            bio: { type: 'string', nullable: true, example: null },
            avatarUrl: { type: 'string', nullable: true, example: null },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
    // Endpoints are protected by default; public ones override with `security: []`.
    security: [{ bearerAuth: [] }],
  },
  // Glob patterns need forward slashes, even on Windows, or no files match.
  apis: [path.join(__dirname, '../routes/*.js'), path.join(__dirname, '../index.js')].map((p) =>
    p.replace(/\\/g, '/'),
  ),
});

module.exports = spec;
