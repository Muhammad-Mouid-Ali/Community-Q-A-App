const express = require('express');
const validate = require('../middleware/validate');
const { validateRegister } = require('../utils/authValidators');
const { register } = require('../controllers/auth.controller');

const router = express.Router();

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     summary: Create a new account
 *     description: |
 *       Creates a user with the `user` role. Any `role` (or other unknown field) in the body is ignored.
 *       Username and email are trimmed and lowercased before saving, so they are unique regardless of case.
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [username, email, password]
 *             properties:
 *               username:
 *                 type: string
 *                 description: 3-30 characters, letters, numbers and underscores.
 *                 pattern: '^[A-Za-z0-9_]{3,30}$'
 *                 example: newuser
 *               email:
 *                 type: string
 *                 format: email
 *                 maxLength: 255
 *                 example: newuser@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 description: 8 to 72 bytes, with at least one letter and one number.
 *                 example: change-me-123
 *     responses:
 *       201:
 *         description: Account created. The password hash is never returned.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user: { $ref: '#/components/schemas/User' }
 *       400:
 *         description: Invalid input. `details` lists a message per bad field.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ValidationError' }
 *             example:
 *               error:
 *                 message: Validation failed
 *                 details:
 *                   email: Email must be a valid email address.
 *                   password: Password must be at least 8 characters.
 *       409:
 *         description: The username or email is already in use.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ValidationError' }
 *             example:
 *               error:
 *                 message: An account with that username or email already exists.
 *                 details:
 *                   email: Email is already registered.
 */
router.post('/register', validate(validateRegister), register);

module.exports = router;
