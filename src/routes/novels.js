const express = require('express');
const multer = require('multer');
const path = require('path');
const { requireAuthor } = require('../middleware/auth');
const db = require('../db');

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', '..', 'public', 'uploads'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `cover-${Date.now()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('只允许上传图片文件'));
    }
  }
});

function generateId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
}

router.get('/studio', requireAuthor, (req, res) => {
  const novels = db.prepare(`
    SELECT n.*, COUNT(c.id) as chapter_count,
      SUM(CASE WHEN c.status = 'published' THEN 1 ELSE 0 END) as published_count
    FROM novels n
    LEFT JOIN chapters c ON n.id = c.novel_id
    WHERE n.author_id = ?
    GROUP BY n.id
    ORDER BY n.updated_at DESC
  `).all(req.session.user.id);

  res.render('pages/studio', {
    title: '作者中心',
    novels,
    user: req.session.user
  });
});

router.post('/create', requireAuthor, upload.single('cover'), (req, res) => {
  const { title, category, tags, summary, status = 'draft' } = req.body;

  if (!title || !summary) {
    return res.status(400).json({ error: '书名和简介不能为空' });
  }

  const id = generateId('novel');
  const cover = req.file ? `/uploads/${req.file.filename}` : '';

  db.prepare(`
    INSERT INTO novels (id, title, author_id, author_name, category, tags, summary, status, cover)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, title.trim(), req.session.user.id, req.session.user.username,
    category, tags || '', summary.trim(), status, cover
  );

  res.redirect('/novels/studio');
});

router.post('/:id/update', requireAuthor, (req, res) => {
  const { id } = req.params;
  const novel = db.prepare('SELECT * FROM novels WHERE id = ? AND author_id = ?').get(id, req.session.user.id);
  if (!novel) return res.status(403).json({ error: '无权操作' });

  const { status } = req.body;
  db.prepare('UPDATE novels SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, id);
  res.redirect('/novels/studio');
});

module.exports = router;
