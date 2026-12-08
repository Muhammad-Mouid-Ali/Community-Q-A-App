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
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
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
      },
    },
    // Endpoints are protected by default; public ones override with `security: []`.
    security: [{ bearerAuth: [] }],
  },
  apis: [path.join(__dirname, '../routes/*.js'), path.join(__dirname, '../index.js')],
});

module.exports = spec;
