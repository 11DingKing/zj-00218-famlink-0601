import { Router } from 'express';
import { requireRole } from '../middleware/auth';
import {
  getDispatcherIdByUserId,
  createNotification,
  getNotifications,
  getAllRoutes,
  getAllSchools,
  getSystemSummary,
  getAllBuses,
  updateBusLocation
} from '../services/dispatcherService';

const router = Router();
router.use(requireRole('dispatcher'));

router.get('/summary', async (req, res) => {
  try {
    const { date } = req.query;
    const summary = await getSystemSummary(date as string);
    res.json({ summary });
  } catch (err) {
    console.error('获取系统汇总错误:', err);
    res.status(500).json({ error: '获取系统汇总失败' });
  }
});

router.get('/routes', async (req, res) => {
  try {
    const routes = await getAllRoutes();
    res.json({ routes });
  } catch (err) {
    console.error('获取线路列表错误:', err);
    res.status(500).json({ error: '获取线路列表失败' });
  }
});

router.get('/schools', async (req, res) => {
  try {
    const schools = await getAllSchools();
    res.json({ schools });
  } catch (err) {
    console.error('获取学校列表错误:', err);
    res.status(500).json({ error: '获取学校列表失败' });
  }
});

router.get('/buses', async (req, res) => {
  try {
    const buses = await getAllBuses();
    res.json({ buses });
  } catch (err) {
    console.error('获取车辆列表错误:', err);
    res.status(500).json({ error: '获取车辆列表失败' });
  }
});

router.post('/notifications', async (req, res) => {
  try {
    const dispatcherId = await getDispatcherIdByUserId(req.user!.userId);
    if (!dispatcherId) {
      res.status(404).json({ error: '调度员信息不存在' });
      return;
    }
    const { title, content, type, routeIds, schoolIds, targetRole } = req.body;

    if (!title || !content || !type) {
      res.status(400).json({ error: '标题、内容和类型不能为空' });
      return;
    }

    const id = await createNotification(
      title,
      content,
      type,
      routeIds || [],
      schoolIds || [],
      targetRole || 'parent',
      req.user!.userId
    );
    res.json({ id, message: '通知发布成功' });
  } catch (err) {
    console.error('发布通知错误:', err);
    res.status(500).json({ error: '发布通知失败' });
  }
});

router.get('/notifications', async (req, res) => {
  try {
    const notifications = await getNotifications();
    res.json({ notifications });
  } catch (err) {
    console.error('获取通知列表错误:', err);
    res.status(500).json({ error: '获取通知列表失败' });
  }
});

router.post('/bus/:busId/location', async (req, res) => {
  try {
    const busId = parseInt(req.params.busId);
    const { latitude, longitude } = req.body;

    if (latitude === undefined || longitude === undefined) {
      res.status(400).json({ error: '经纬度不能为空' });
      return;
    }

    const id = await updateBusLocation(busId, latitude, longitude);
    res.json({ id, message: '位置更新成功' });
  } catch (err) {
    console.error('更新车辆位置错误:', err);
    res.status(500).json({ error: '更新车辆位置失败' });
  }
});

export default router;
