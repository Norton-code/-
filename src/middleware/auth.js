function requireAuth(req, res, next) {
  if (!req.session.user) {
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.status(401).json({ error: '请先登录' });
    }
    return res.redirect('/auth/login');
  }
  next();
}

function requireAuthor(req, res, next) {
  if (!req.session.user) {
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.status(401).json({ error: '请先登录' });
    }
    return res.redirect('/auth/login');
  }
  if (req.session.user.role !== 'author') {
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.status(403).json({ error: '需要作者权限' });
    }
    return res.redirect('/');
  }
  next();
}

module.exports = { requireAuth, requireAuthor };
