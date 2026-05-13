const express = require('express');
const { requireAuth } = require('../middleware/auth');
const db = require('../db');

const router = express.Router();

function generateId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
}

router.get('/', requireAuth, (req, res) => {
  const bookshelf = db.prepare(`
    SELECT n.*, COUNT(c.id) as chapter_count
    FROM bookshelves b
    JOIN novels n ON b.novel_id = n.id
    LEFT JOIN chapters c ON n.id = c.novel_id AND c.status = 'published'
    WHERE b.user_id = ?
    GROUP BY n.id
    ORDER BY b.created_at DESC
  `).all(req.session.user.id);

  const history = db.prepare(`
    SELECT h.*, n.title as novel_title, n.author_name, n.category, c.title as chapter_title
    FROM reading_history h
    JOIN novels n ON h.novel_id = n.id
    JOIN chapters c ON h.chapter_id = c.id
    WHERE h.user_id = ?
    ORDER BY h.updated_at DESC
    LIMIT 10
  `).all(req.session.user.id);

  res.render('pages/bookshelf', {
    title: '我的书架',
    bookshelf,
    history,
    user: req.session.user
  });
});

router.post('/add/:novelId', requireAuth, (req, res) => {
  const { novelId } = req.params;

  const existing = db.prepare('SELECT id FROM bookshelves WHERE user_id = ? AND novel_id = ?')
    .get(req.session.user.id, novelId);

  if (existing) {
    return res.status(409).json({ error: '已在书架中' });
  }

  db.prepare(`
    INSERT INTO bookshelves (id, user_id, novel_id) VALUES (?, ?, ?)
  `).run(generateId('shelf'), req.session.user.id, novelId);

  res.json({ success: true });
});

router.post('/remove/:novelId', requireAuth, (req, res) => {
  const { novelId } = req.params;
  db.prepare('DELETE FROM bookshelves WHERE user_id = ? AND novel_id = ?')
    .run(req.session.user.id, novelId);
  res.json({ success: true });
});

module.exports = router;
