const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', (req, res) => {
  const featuredNovels = db.prepare(`
    SELECT n.*, COUNT(c.id) as chapter_count
    FROM novels n
    LEFT JOIN chapters c ON n.id = c.novel_id AND c.status = 'published'
    WHERE n.status = 'published' AND n.featured = 1
    GROUP BY n.id
    ORDER BY n.updated_at DESC
    LIMIT 4
  `).all();

  const recentNovels = db.prepare(`
    SELECT n.*, COUNT(c.id) as chapter_count
    FROM novels n
    LEFT JOIN chapters c ON n.id = c.novel_id AND c.status = 'published'
    WHERE n.status = 'published'
    GROUP BY n.id
    ORDER BY n.updated_at DESC
    LIMIT 5
  `).all();

  const categories = db.prepare('SELECT * FROM categories ORDER BY name').all();

  const stats = {
    novelCount: db.prepare("SELECT COUNT(*) as count FROM novels WHERE status = 'published'").get().count,
    chapterCount: db.prepare("SELECT COUNT(*) as count FROM chapters WHERE status = 'published'").get().count,
    authorCount: db.prepare("SELECT COUNT(DISTINCT author_id) as count FROM novels WHERE status = 'published'").get().count
  };

  res.render('pages/home', {
    title: '橙墨小说 - 首页',
    featuredNovels,
    recentNovels,
    categories,
    stats,
    user: req.session.user
  });
});

router.get('/library', (req, res) => {
  const { q = '', category = '全部', sort = 'updated_at' } = req.query;
  const categories = db.prepare('SELECT * FROM categories ORDER BY name').all();

  let sql = `
    SELECT n.*, COUNT(c.id) as chapter_count
    FROM novels n
    LEFT JOIN chapters c ON n.id = c.novel_id AND c.status = 'published'
    WHERE n.status = 'published'
  `;
  const params = [];

  if (category && category !== '全部') {
    sql += ' AND n.category = ?';
    params.push(category);
  }

  if (q) {
    sql += ` AND (n.title LIKE ? OR n.author_name LIKE ? OR n.summary LIKE ? OR n.tags LIKE ?)`;
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }

  sql += ' GROUP BY n.id';

  if (sort === 'word_count') {
    sql += ' ORDER BY n.word_count DESC';
  } else if (sort === 'title') {
    sql += ' ORDER BY n.title COLLATE NOCASE';
  } else {
    sql += ' ORDER BY n.updated_at DESC';
  }

  const novels = db.prepare(sql).all(...params);

  res.render('pages/library', {
    title: '小说书库',
    novels,
    categories,
    filters: { q, category, sort },
    user: req.session.user
  });
});

router.get('/novel/:id', (req, res) => {
  const novel = db.prepare('SELECT * FROM novels WHERE id = ?').get(req.params.id);
  if (!novel) return res.status(404).render('pages/404', { title: '页面未找到' });

  const chapters = db.prepare(`
    SELECT * FROM chapters
    WHERE novel_id = ? AND status = 'published'
    ORDER BY chapter_order, created_at
  `).all(req.params.id);

  const isBookshelf = req.session.user ? db.prepare(
    'SELECT 1 FROM bookshelves WHERE user_id = ? AND novel_id = ?'
  ).get(req.session.user.id, req.params.id) : null;

  const history = req.session.user ? db.prepare(`
    SELECT h.*, c.title as chapter_title
    FROM reading_history h
    JOIN chapters c ON h.chapter_id = c.id
    WHERE h.user_id = ? AND h.novel_id = ?
  `).get(req.session.user.id, req.params.id) : null;

  res.render('pages/novel-detail', {
    title: novel.title,
    novel,
    chapters,
    isBookshelf: !!isBookshelf,
    history,
    user: req.session.user
  });
});

router.get('/read/:novelId/:chapterId?', (req, res) => {
  const { novelId, chapterId } = req.params;
  const novel = db.prepare('SELECT * FROM novels WHERE id = ? AND status = ?').get(novelId, 'published');
  if (!novel) return res.status(404).render('pages/404', { title: '页面未找到' });

  const chapters = db.prepare(`
    SELECT * FROM chapters
    WHERE novel_id = ? AND status = 'published'
    ORDER BY chapter_order, created_at
  `).all(novelId);

  if (chapters.length === 0) {
    return res.status(404).render('pages/404', { title: '暂无章节' });
  }

  let chapter;
  if (chapterId) {
    chapter = chapters.find(c => c.id === chapterId);
  }
  if (!chapter) {
    chapter = chapters[0];
  }

  if (req.session.user) {
    const existing = db.prepare(
      'SELECT id FROM reading_history WHERE user_id = ? AND novel_id = ?'
    ).get(req.session.user.id, novelId);

    if (existing) {
      db.prepare(`
        UPDATE reading_history SET chapter_id = ?, updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ? AND novel_id = ?
      `).run(chapter.id, req.session.user.id, novelId);
    } else {
      db.prepare(`
        INSERT INTO reading_history (id, user_id, novel_id, chapter_id)
        VALUES (?, ?, ?, ?)
      `).run(`hist-${Date.now()}`, req.session.user.id, novelId, chapter.id);
    }
  }

  const currentIndex = chapters.findIndex(c => c.id === chapter.id);
  const prevChapter = currentIndex > 0 ? chapters[currentIndex - 1] : null;
  const nextChapter = currentIndex < chapters.length - 1 ? chapters[currentIndex + 1] : null;

  res.render('pages/reader', {
    title: `${chapter.title} - ${novel.title}`,
    novel,
    chapters,
    chapter,
    currentIndex,
    prevChapter,
    nextChapter,
    user: req.session.user
  });
});

module.exports = router;
