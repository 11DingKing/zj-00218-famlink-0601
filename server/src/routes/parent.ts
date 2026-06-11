import { Router } from 'express';
import { requireRole } from '../middleware/auth';
import {
  getParentIdByUserId,
  getChildren,
  getChildWithDetails,
  getChildRoutes,
  getTodayCommuteRecords,
  getWeekCommuteRecords,
  createLeaveRequest,
  getLeaveRequests,
  getBusLocation,
  getNotificationsForParent
} from '../services/parentService';

const router = Router();
router.use(requireRole('parent'));

router.get('/children', async (req, res) => {
  try {
    const parentId = await getParentIdByUserId(req.user!.userId);
    if (!parentId) {
      res.status(404).json({ error: '家长信息不存在' });
      return;
    }
    const children = await getChildren(parentId);
    res.json({ children });
  } catch (err) {
    console.error('获取孩子列表错误:', err);
    res.status(500).json({ error: '获取孩子列表失败' });
  }
});

router.get('/children/:childId', async (req, res) => {
  try {
    const parentId = await getParentIdByUserId(req.user!.userId);
    if (!parentId) {
      res.status(404).json({ error: '家长信息不存在' });
      return;
    }
    const childId = parseInt(req.params.childId);
    const child = await getChildWithDetails(childId, parentId);
    if (!child) {
      res.status(404).json({ error: '孩子信息不存在' });
      return;
    }
    const routes = await getChildRoutes(childId);
    res.json({ child, routes });
  } catch (err) {
    console.error('获取孩子详情错误:', err);
    res.status(500).json({ error: '获取孩子详情失败' });
  }
});

router.get('/children/:childId/commute/today', async (req, res) => {
  try {
    const childId = parseInt(req.params.childId);
    const { date } = req.query;
    const records = await getTodayCommuteRecords(childId, date as string);
    res.json({ records });
  } catch (err) {
    console.error('获取今日通勤记录错误:', err);
    res.status(500).json({ error: '获取通勤记录失败' });
  }
});

router.get('/children/:childId/commute/week', async (req, res) => {
  try {
    const childId = parseInt(req.params.childId);
    const records = await getWeekCommuteRecords(childId);
    res.json({ records });
  } catch (err) {
    console.error('获取本周通勤记录错误:', err);
    res.status(500).json({ error: '获取通勤记录失败' });
  }
});

router.post('/children/:childId/leave', async (req, res) => {
  try {
    const parentId = await getParentIdByUserId(req.user!.userId);
    if (!parentId) {
      res.status(404).json({ error: '家长信息不存在' });
      return;
    }
    const childId = parseInt(req.params.childId);
    const { date, reason, tripType } = req.body;

    if (!date || !tripType) {
      res.status(400).json({ error: '日期和乘车时段不能为空' });
      return;
    }

    const id = await createLeaveRequest(childId, parentId, date, reason || '', tripType);
    res.json({ id, message: '请假申请已提交' });
  } catch (err) {
    console.error('请假申请错误:', err);
    res.status(500).json({ error: '请假申请失败' });
  }
});

router.get('/leaves', async (req, res) => {
  try {
    const parentId = await getParentIdByUserId(req.user!.userId);
    if (!parentId) {
      res.status(404).json({ error: '家长信息不存在' });
      return;
    }
    const leaves = await getLeaveRequests(parentId);
    res.json({ leaves });
  } catch (err) {
    console.error('获取请假记录错误:', err);
    res.status(500).json({ error: '获取请假记录失败' });
  }
});

router.get('/bus/:busId/location', async (req, res) => {
  try {
    const busId = parseInt(req.params.busId);
    const location = await getBusLocation(busId);
    res.json({ location });
  } catch (err) {
    console.error('获取车辆位置错误:', err);
    res.status(500).json({ error: '获取车辆位置失败' });
  }
});

router.get('/notifications', async (req, res) => {
  try {
    const parentId = await getParentIdByUserId(req.user!.userId);
    if (!parentId) {
      res.status(404).json({ error: '家长信息不存在' });
      return;
    }
    const notifications = await getNotificationsForParent(parentId);
    res.json({ notifications });
  } catch (err) {
    console.error('获取通知错误:', err);
    res.status(500).json({ error: '获取通知失败' });
  }
});

export default router;
