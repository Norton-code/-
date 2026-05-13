const express = require('express');
const { requireAuthor } = require('../middleware/auth');
const db = require('../db');

const router = express.Router();

function generateId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
}

router.post('/create', requireAuthor, (req, res) => {
  const { novelId, title, content, status = 'published' } = req.body;

  const novel = db.prepare('SELECT * FROM novels WHERE id = ? AND author_id = ?')
    .get(novelId, req.session.user.id);
  if (!novel) return res.status(403).json({ error: '无权操作' });

  if (!title || !content) {
    return res.status(400).json({ error: '章节标题和内容不能为空' });
  }

  const maxOrder = db.prepare('SELECT MAX(chapter_order) as max FROM chapters WHERE novel_id = ?').get(novelId);
  const chapterOrder = (maxOrder?.max || 0) + 1;

  const id = generateId('chapter');

  db.prepare(`
    INSERT INTO chapters (id, novel_id, title, content, chapter_order, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, novelId, title.trim(), content.trim(), chapterOrder, status);

  const wordCount = db.prepare(`
    SELECT SUM(LENGTH(content) - LENGTH(REPLACE(content, ' ', '')) + 1) as count
    FROM chapters WHERE novel_id = ? AND status = 'published'
  `).get(novelId).count || 0;

  let novelStatus = novel.status;
  if (novel.status === 'draft' && status === 'published') {
    novelStatus = 'published';
  }

  db.prepare(`
    UPDATE novels SET word_count = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `).run(wordCount, novelStatus, novelId);

  res.redirect('/novels/studio');
});

module.exports = router;
