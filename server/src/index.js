require('dotenv').config();

const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { UPLOAD_ROOT, usesBucket, sendFromBucket } = require('./utils/imageStorage');
const authRoutes = require('./routes/auth.routes');
const usersRoutes = require('./routes/users.routes');
const postsRoutes = require('./routes/posts.routes');
const tagsRoutes = require('./routes/tags.routes');
const commentsRoutes = require('./routes/comments.routes');
const notificationsRoutes = require('./routes/notifications.routes');

const app = express();

// The live server sits behind Railway's proxy, so take the visitor's address from the proxy's header.
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

app.use(cors());
app.use(express.json());

// Uploaded images (avatars, post covers) at /uploads/<folder>/<file>.
// nosniff stops browsers from treating a file as anything other than its declared image type.
app.use('/uploads', (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
});
if (usesBucket) app.get('/uploads/:folder/:name', sendFromBucket);
else app.use('/uploads', express.static(UPLOAD_ROOT));

// API docs: interactive UI at /api-docs, raw OpenAPI JSON at /api-docs.json (importable into Postman)
app.get('/api-docs.json', (req, res) => res.json(swaggerSpec));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { swaggerOptions: { persistAuthorization: true } }));

/**
 * @openapi
 * /health:
 *   get:
 *     summary: Health check
 *     tags: [System]
 *     security: []
 *     responses:
 *       200:
 *         description: The server is up.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status: { type: string, example: ok }
 *                 uptime: { type: number, example: 12.34 }
 *                 timestamp: { type: string, format: date-time }
 */
app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/posts', postsRoutes);
app.use('/api/tags', tagsRoutes);
app.use('/api/comments', commentsRoutes);
app.use('/api/notifications', notificationsRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});

module.exports = app;
