import { Router } from 'express';
import { login } from '../services/authService';

const router = Router();

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      res.status(400).json({ error: '用户名和密码不能为空' });
      return;
    }

    const result = await login(username, password);
    if (!result) {
      res.status(401).json({ error: '用户名或密码错误' });
      return;
    }

    res.json({
      token: result.token,
      user: result.user
    });
  } catch (err) {
    console.error('登录错误:', err);
    res.status(500).json({ error: '登录失败' });
  }
});

router.get('/me', async (req, res) => {
  if (!req.user) {
    res.status(401).json({ error: '未登录' });
    return;
  }
  res.json({ user: req.user });
});

export default router;
