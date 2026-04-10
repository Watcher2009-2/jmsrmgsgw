const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const announcements = [
  { id: 1, title: '社团集体活动公告', content: '本周六上午9点将在社团活动中心开展读书会与交流分享会，欢迎全体成员参加。' },
  { id: 2, title: '志愿服务报名', content: '本月组织社区志愿清洁行动，报名截止4月20日，敬请积极参与，共建美好环境。' },
  { id: 3, title: '社员培训安排', content: '即将启动公共事务与团建技能培训课程，第一课将由组织委员主讲。' }
];
const posts = [
  {
    id: 1,
    title: '欢迎加入佳木斯人民公社',
    content: '这里是我们的社团交流平台，大家可以发布活动报名、心得经验和服务建议。',
    author: '社团管理',
    role: '管理员',
    time: '2026-04-11 10:00',
    comments: []
  },
  {
    id: 2,
    title: '下周团建活动通知',
    content: '下周将组织一次红色教育参观活动，具体时间与集合地点请随时关注公告。',
    author: '组织委员',
    role: '管理员',
    time: '2026-04-09 14:20',
    comments: []
  }
];
const users = [
  { username: 'watcher', password: '789jwy221', role: '管理员' },
  { username: 'shaoshuai', password: 'jms002', role: '成员' }
];

app.use(express.static(__dirname));

io.on('connection', (socket) => {
  socket.emit('data', { announcements, posts });

  socket.on('requestData', () => {
    socket.emit('data', { announcements, posts });
  });

  socket.on('login', ({ username, password }, callback) => {
    const user = users.find((u) => u.username === username && u.password === password);
    if (!user) {
      callback({ success: false, error: '账号或密码错误。' });
      return;
    }
    socket.data.user = { username: user.username, role: user.role };
    callback({ success: true, user: socket.data.user });
  });

  socket.on('restoreUser', ({ username, role }, callback) => {
    const user = users.find((u) => u.username === username && u.role === role);
    if (!user) {
      callback({ success: false });
      return;
    }
    socket.data.user = { username: user.username, role: user.role };
    callback({ success: true, user: socket.data.user });
  });

  socket.on('newPost', ({ title, content }, callback) => {
    if (!socket.data.user) {
      callback({ success: false, error: '请先登录再发布帖子。' });
      return;
    }
    if (!title || !content) {
      callback({ success: false, error: '帖子标题和内容不能为空。' });
      return;
    }
    const now = new Date().toLocaleString('zh-CN', { hour12: false });
    const nextId = posts.length ? Math.max(...posts.map((p) => p.id)) + 1 : 1;
    const newPost = {
      id: nextId,
      title,
      content,
      author: socket.data.user.username,
      role: socket.data.user.role,
      time: now,
      comments: []
    };
    posts.push(newPost);
    io.emit('postsUpdated', posts);
    callback({ success: true });
  });

  socket.on('newComment', ({ postId, text }, callback) => {
    if (!socket.data.user) {
      callback({ success: false, error: '请先登录后发表评论。' });
      return;
    }
    const post = posts.find((item) => item.id === postId);
    if (!post) {
      callback({ success: false, error: '帖子不存在。' });
      return;
    }
    if (!text) {
      callback({ success: false, error: '评论内容不能为空。' });
      return;
    }
    const now = new Date().toLocaleString('zh-CN', { hour12: false });
    post.comments.push({ author: socket.data.user.username, role: socket.data.user.role, text, time: now });
    io.emit('postsUpdated', posts);
    callback({ success: true });
  });

  socket.on('editAnnouncement', ({ id, title, content }, callback) => {
    if (!socket.data.user || socket.data.user.role !== '管理员') {
      callback({ success: false, error: '只有管理员可以修改公告。' });
      return;
    }
    const announcement = announcements.find((item) => item.id === id);
    if (!announcement) {
      callback({ success: false, error: '公告不存在。' });
      return;
    }
    if (!title || !content) {
      callback({ success: false, error: '公告标题和内容不能为空。' });
      return;
    }
    announcement.title = title;
    announcement.content = content;
    io.emit('announcementsUpdated', announcements);
    callback({ success: true });
  });
});

const port = process.env.PORT || 3000;
server.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
