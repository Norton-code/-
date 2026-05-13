# 橙墨小说 - 全栈小说网站

作者投稿与读者阅读平台，类似番茄小说。

## 技术栈

- **后端**: Node.js + Express
- **数据库**: SQLite (better-sqlite3)
- **模板引擎**: EJS
- **认证**: bcryptjs + express-session
- **上传**: multer

## 功能

- 作者注册/登录、创建作品、上传封面、发布章节
- 读者浏览书库、搜索、分类筛选、加入书架
- 章节阅读器、阅读记录
- 真实数据库持久化、会话认证、文件上传

## 快速开始

1. 安装 Node.js (v18+)
2. 安装依赖:
   ```bash
   npm install
   ```
3. 初始化数据库并插入演示数据:
   ```bash
   npm run seed
   ```
4. 启动服务:
   ```bash
   npm start
   ```
5. 打开浏览器访问 `http://localhost:3000`

## 演示账号

- **作者**: 墨北 / author123
- **读者**: 小满 / reader123

## 文件结构

```
D:/bigbig/day/
  server.js              # Express 入口
  package.json
  src/
    db.js                # SQLite 数据库
    routes/              # 路由
    middleware/          # 中间件
    views/               # EJS 模板
  public/                # 静态资源
    css/style.css
    js/main.js
    uploads/             # 封面上传目录
  data/                  # 数据库文件
  scripts/seed.js        # 演示数据
```
