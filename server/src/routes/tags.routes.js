const express = require('express');
const { listTags } = require('../controllers/tags.controller');

const router = express.Router();

/**
 * @openapi
 * /api/tags:
 *   get:
 *     summary: All tags with their post counts
 *     description: Most-used first, then alphabetical. Not paginated, since it feeds the tag filter.
 *     tags: [Tags]
 *     security: []
 *     responses:
 *       200:
 *         description: Every tag.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 tags:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id: { type: integer, example: 2 }
 *                       name: { type: string, example: react }
 *                       postCount: { type: integer, example: 14 }
 */
router.get('/', listTags);

module.exports = router;
