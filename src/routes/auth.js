const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const db = require('../db');

function generateId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
}

router.get('/login', (req, res) => {
  if (req.session.user) return res.redirect('/');
  res.render('pages/login', { title: '登录', mode: 'login', error: null });
});

router.get('/register', (req, res) => {
  if (req.session.user) return res.redirect('/');
  res.render('pages/login', { title: '注册', mode: 'register', error: null });
});

router.post('/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);

  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.render('pages/login', {
      title: '登录',
      mode: 'login',
      error: '用户名或密码不正确'
    });
  }

  req.session.user = {
    id: user.id,
    username: user.username,
    role: user.role
  };

  res.redirect('/');
});

router.post('/register', (req, res) => {
  const { username, password, role = 'reader' } = req.body;

  if (!username || username.length < 2 || username.length > 16) {
    return res.render('pages/login', {
      title: '注册',
      mode: 'register',
      error: '用户名长度需在 2-16 个字符之间'
    });
  }

  if (!password || password.length < 6) {
    return res.render('pages/login', {
      title: '注册',
      mode: 'register',
      error: '密码长度至少 6 位'
    });
  }

  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existing) {
    return res.render('pages/login', {
      title: '注册',
      mode: 'register',
      error: '用户名已存在'
    });
  }

  const id = generateId('user');
  const passwordHash = bcrypt.hashSync(password, 10);

  db.prepare(`
    INSERT INTO users (id, username, password_hash, role)
    VALUES (?, ?, ?, ?)
  `).run(id, username, passwordHash, role);

  req.session.user = { id, username, role };
  res.redirect('/');
});

router.post('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

module.exports = router;
