import express from 'express';
import http from 'http';
import cors from 'cors';
import { config } from './config';
import { initTables } from './db';
import { authenticateToken } from './middleware/auth';
import { initSocket } from './socket';
import authRoutes from './routes/auth';
import parentRoutes from './routes/parent';
import teacherRoutes from './routes/teacher';
import dispatcherRoutes from './routes/dispatcher';

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authRoutes);
app.use('/api/parent', authenticateToken, parentRoutes);
app.use('/api/teacher', authenticateToken, teacherRoutes);
app.use('/api/dispatcher', authenticateToken, dispatcherRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('服务器错误:', err);
  res.status(500).json({ error: '服务器内部错误' });
});

app.use((_req, res) => {
  res.status(404).json({ error: '接口不存在' });
});

async function start() {
  await initTables();
  initSocket(server);

  server.listen(config.port, () => {
    console.log(`🚀 服务器已启动: http://localhost:${config.port}`);
    console.log(`📡 Socket.io 服务已启用`);
  });
}

start().catch((err) => {
  console.error('启动失败:', err);
  process.exit(1);
});
