const express = require('express');
const {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  createSessionToken,
  safeEqual,
  requireAuth,
  loginRateLimiter,
} = require('../middleware/auth');
const logger = require('../utils/logger');

function createAuthRouter(config) {
  const router = express.Router();

  router.post('/login', loginRateLimiter, (req, res) => {
    const { username, password } = req.body || {};
    if (!username || !password || typeof username !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    const validUser = safeEqual(username.trim(), config.auth.user);
    const validPass = safeEqual(password, config.auth.secret);

    if (!validUser || !validPass) {
      logger.warn('Failed login attempt', { username: username.trim(), ip: req.ip });
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const token = createSessionToken(config.auth.user, config.auth.sessionSecret);
    res.cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: config.auth.cookieSecure,
      sameSite: 'lax',
      maxAge: SESSION_TTL_MS,
      path: '/',
    });

    logger.info('User authenticated', { username: config.auth.user });
    return res.json({ authenticated: true, username: config.auth.user });
  });

  router.post('/logout', (_req, res) => {
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    return res.json({ authenticated: false });
  });

  router.get('/me', requireAuth(config), (req, res) => {
    return res.json({ authenticated: true, username: req.user.username });
  });

  return router;
}

module.exports = { createAuthRouter };
