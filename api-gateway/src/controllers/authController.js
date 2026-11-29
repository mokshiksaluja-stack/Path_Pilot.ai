const axios = require('axios');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const CORE_SERVICE_URL = process.env.CORE_SERVICE_URL || 'http://localhost:5002';
const INTERNAL_SERVICE_TOKEN = process.env.INTERNAL_SERVICE_TOKEN || 'pathpilot-local-internal-token';
const JWT_SECRET = process.env.JWT_SECRET || 'pathpilot-local-development-secret';
const TOKEN_EXPIRY = process.env.JWT_EXPIRY || '7d';
const internalHeaders = { 'x-internal-service-token': INTERNAL_SERVICE_TOKEN };

function issueToken(user) {
  const tokenPayload = { id: user.id, email: user.email, name: user.name, role: 'USER' };
  return {
    token: jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: TOKEN_EXPIRY }),
    user: {
      ...tokenPayload,
      currentStreak: user.currentStreak || 0,
      longestStreak: user.longestStreak || 0,
    },
  };
}

class AuthController {
  async login(req, res, next) {
    try {
      const email = String(req.body.email || '').trim().toLowerCase();
      const password = String(req.body.password || '');
      if (!email || !password) {
        return res.status(400).json({ status: 'ERROR', message: 'Email and password are required' });
      }
      const response = await axios.post(
        `${CORE_SERVICE_URL}/api/v1/core/internal/users/lookup`, { email },
        { headers: internalHeaders, timeout: 5000, validateStatus: () => true }
      );
      const user = response.data?.data;
      if (response.status !== 200 || !user || !(await bcrypt.compare(password, user.passwordHash))) {
        return res.status(401).json({ status: 'ERROR', message: 'Invalid email or password' });
      }
      return res.status(200).json({ status: 'SUCCESS', message: 'Authentication successful', ...issueToken(user) });
    } catch (error) {
      next(error);
    }
  }

  async register(req, res, next) {
    try {
      const email = String(req.body.email || '').trim().toLowerCase();
      const name = String(req.body.name || '').trim();
      const password = String(req.body.password || '');
      if (!/^\S+@\S+\.\S+$/.test(email) || name.length < 2 || password.length < 10) {
        return res.status(400).json({ status: 'ERROR', message: 'Valid email, name, and a password of at least 10 characters are required' });
      }
      const passwordHash = await bcrypt.hash(password, 12);
      const response = await axios.post(
        `${CORE_SERVICE_URL}/api/v1/core/internal/users`, { email, name, passwordHash },
        { headers: internalHeaders, timeout: 5000, validateStatus: () => true }
      );
      if (response.status !== 201) return res.status(response.status).json(response.data);
      return res.status(201).json({ status: 'SUCCESS', message: 'Registration successful', ...issueToken(response.data.data) });
    } catch (error) {
      next(error);
    }
  }

  async me(req, res) {
    return res.status(200).json({ status: 'SUCCESS', user: req.user });
  }
}

module.exports = new AuthController();
