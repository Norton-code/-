const bcrypt = require('bcryptjs');
const db = require('../src/db');

function generateId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
}

const authorId = 'user-author-demo';
const readerId = 'user-reader-demo';

const authorExists = db.prepare('SELECT id FROM users WHERE id = ?').get(authorId);
if (!authorExists) {
  db.prepare(`INSERT INTO users (id, username, password_hash, role) VALUES (?, ?, ?, ?)`)
    .run(authorId, '墨北', bcrypt.hashSync('author123', 10), 'author');
  console.log('Created demo author: 墨北 / author123');
}

const readerExists = db.prepare('SELECT id FROM users WHERE id = ?').get(readerId);
if (!readerExists) {
  db.prepare(`INSERT INTO users (id, username, password_hash, role) VALUES (?, ?, ?, ?)`)
    .run(readerId, '小满', bcrypt.hashSync('reader123', 10), 'reader');
  console.log('Created demo reader: 小满 / reader123');
}

const demoNovels = [
  {
    id: 'novel-starlight-city',
    title: '星港夜行录',
    category: '科幻',
    tags: '未来都市,群像,成长',
    summary: '在巨型环海都市星港，少年修理师偶然卷入一场关于记忆、能源与旧时代真相的追踪。',
    status: 'published',
    featured: 1,
    chapters: [
      {
        id: 'chapter-starlight-1',
        title: '第1章 雨落在星港外环',
        content: `凌晨三点，海雾从外环堤岸漫上来，旧维修区的警示灯像疲惫的眼睛。\n\n陆执把最后一块电路板按进机箱时，整条街只剩下风声和远处轨道列车的震响。那封没有署名的委托单被雨水打湿了一角，委托内容只有一句话：修好这台机器，然后别告诉任何人。`,
        status: 'published',
        order: 1
      },
      {
        id: 'chapter-starlight-2',
        title: '第2章 被删除的记忆仓',
        content: `机器重新启动时，屏幕上跳出的不是系统界面，而是一张十年前就该失效的身份识别图标。\n\n陆执盯着那串权限编号，第一次意识到，这台机器真正需要修复的不是电路，而是某个人故意切断的过去。`,
        status: 'published',
        order: 2
      }
    ]
  },
  {
    id: 'novel-fog-lantern',
    title: '雾灯旧巷',
    category: '悬疑',
    tags: '推理,旧城,反转',
    summary: '一盏每到深夜就会亮起的旧雾灯，把停业多年的照相馆和三起失踪案重新牵到了一起。',
    status: 'published',
    featured: 1,
    chapters: [
      {
        id: 'chapter-fog-1',
        title: '第1章 会亮的空店面',
        content: `整条旧巷都知道，那间照相馆已经封了七年。\n\n可在周四凌晨一点，街角卖粥的老人又看见它亮起了灯，像是有人站在玻璃后面，正在给谁拍照。`,
        status: 'published',
        order: 1
      }
    ]
  },
  {
    id: 'novel-crimson-empire',
    title: '赤霄长歌',
    category: '历史',
    tags: '权谋,战争,群雄',
    summary: '边关失守、京师震动，出身寒门的军司主簿被迫卷进皇权与军权交错的风暴中心。',
    status: 'published',
    featured: 0,
    chapters: [
      {
        id: 'chapter-crimson-1',
        title: '第1章 霜夜急报',
        content: `北风压城，关隘上最后一骑冲进军营时，马已经吐不出白气。\n\n顾行川接过军报，只看了第一行，便知道从今夜起，天下再没有人能安稳睡去。`,
        status: 'published',
        order: 1
      }
    ]
  }
];

for (const novel of demoNovels) {
  const exists = db.prepare('SELECT id FROM novels WHERE id = ?').get(novel.id);
  if (exists) continue;

  let wordCount = 0;
  for (const ch of novel.chapters) {
    wordCount += ch.content.replace(/\s/g, '').length;
  }

  db.prepare(`
    INSERT INTO novels (id, title, author_id, author_name, category, tags, summary, status, featured, word_count)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    novel.id, novel.title, authorId, '墨北', novel.category,
    novel.tags, novel.summary, novel.status, novel.featured, wordCount
  );

  for (const ch of novel.chapters) {
    db.prepare(`
      INSERT INTO chapters (id, novel_id, title, content, chapter_order, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(ch.id, novel.id, ch.title, ch.content, ch.order, ch.status);
  }

  console.log(`Created novel: ${novel.title} with ${novel.chapters.length} chapters`);
}

console.log('Seed complete!');
