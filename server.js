const express = require('express');
const session = require('express-session');
const ejsLayouts = require('express-ejs-layouts');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

if (NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'src', 'views'));
app.use(ejsLayouts);
app.set('layout', 'layouts/main');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

const uploadsDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

app.use('/uploads', express.static(uploadsDir));

app.use(session({
  secret: process.env.SESSION_SECRET || 'novel-site-secret-' + require('crypto').randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000
  }
}));

app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  const p = req.path;
  if (p === '/') res.locals.currentPath = '/';
  else if (p === '/library') res.locals.currentPath = '/library';
  else if (p === '/bookshelf') res.locals.currentPath = '/bookshelf';
  else if (p === '/novels/studio') res.locals.currentPath = '/novels/studio';
  else res.locals.currentPath = '';
  next();
});

app.use('/', require('./src/routes/index'));
app.use('/auth', require('./src/routes/auth'));
app.use('/novels', require('./src/routes/novels'));
app.use('/chapters', require('./src/routes/chapters'));
app.use('/bookshelf', require('./src/routes/bookshelf'));

app.use((req, res) => {
  res.status(404).render('pages/404', { title: '页面未找到' });
});

app.listen(PORT, () => {
  console.log(`小说网站运行在 http://localhost:${PORT}`);
});
