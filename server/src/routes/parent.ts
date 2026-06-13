import { Router } from "express";
import { requireRole } from "../middleware/auth";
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
  getNotificationsForParent,
  createArrivalReceipt,
  getArrivalReceiptsByChild,
  getArrivalReceiptByRecord,
  createEmergencyContact,
  getEmergencyContactsByParent,
  getEmergencyContactById,
  getEmergencyContactLogs,
  verifyChildOwnership,
  verifyEmergencyContactOwnership,
  verifyBusAccess,
} from "../services/parentService";
import {
  emitArrivalReceipt,
  emitEmergencyContactToTeacher,
  emitEmergencyContactToDispatcher,
} from "../socket";

const router = Router();
router.use(requireRole("parent"));

router.get("/children", async (req, res) => {
  try {
    const parentId = await getParentIdByUserId(req.user!.userId);
    if (!parentId) {
      res.status(404).json({ error: "家长信息不存在" });
      return;
    }
    const children = await getChildren(parentId);
    res.json({ children });
  } catch (err) {
    console.error("获取孩子列表错误:", err);
    res.status(500).json({ error: "获取孩子列表失败" });
  }
});

router.get("/children/:childId", async (req, res) => {
  try {
    const parentId = await getParentIdByUserId(req.user!.userId);
    if (!parentId) {
      res.status(404).json({ error: "家长信息不存在" });
      return;
    }
    const childId = parseInt(req.params.childId);
    const hasAccess = await verifyChildOwnership(childId, parentId);
    if (!hasAccess) {
      res.status(403).json({ error: "无权访问该孩子信息" });
      return;
    }
    const child = await getChildWithDetails(childId, parentId);
    if (!child) {
      res.status(404).json({ error: "孩子信息不存在" });
      return;
    }
    const routes = await getChildRoutes(childId, parentId);
    res.json({ child, routes });
  } catch (err) {
    console.error("获取孩子详情错误:", err);
    res.status(500).json({ error: "获取孩子详情失败" });
  }
});

router.get("/children/:childId/commute/today", async (req, res) => {
  try {
    const parentId = await getParentIdByUserId(req.user!.userId);
    if (!parentId) {
      res.status(404).json({ error: "家长信息不存在" });
      return;
    }
    const childId = parseInt(req.params.childId);
    const hasAccess = await verifyChildOwnership(childId, parentId);
    if (!hasAccess) {
      res.status(403).json({ error: "无权访问该孩子的通勤记录" });
      return;
    }
    const { date } = req.query;
    const records = await getTodayCommuteRecords(
      childId,
      parentId,
      date as string,
    );
    res.json({ records });
  } catch (err) {
    console.error("获取今日通勤记录错误:", err);
    res.status(500).json({ error: "获取通勤记录失败" });
  }
});

router.get("/children/:childId/commute/week", async (req, res) => {
  try {
    const parentId = await getParentIdByUserId(req.user!.userId);
    if (!parentId) {
      res.status(404).json({ error: "家长信息不存在" });
      return;
    }
    const childId = parseInt(req.params.childId);
    const hasAccess = await verifyChildOwnership(childId, parentId);
    if (!hasAccess) {
      res.status(403).json({ error: "无权访问该孩子的通勤记录" });
      return;
    }
    const records = await getWeekCommuteRecords(childId, parentId);
    res.json({ records });
  } catch (err) {
    console.error("获取本周通勤记录错误:", err);
    res.status(500).json({ error: "获取通勤记录失败" });
  }
});

router.post("/children/:childId/leave", async (req, res) => {
  try {
    const parentId = await getParentIdByUserId(req.user!.userId);
    if (!parentId) {
      res.status(404).json({ error: "家长信息不存在" });
      return;
    }
    const childId = parseInt(req.params.childId);
    const hasAccess = await verifyChildOwnership(childId, parentId);
    if (!hasAccess) {
      res.status(403).json({ error: "无权为该孩子请假" });
      return;
    }
    const { date, reason, tripType } = req.body;

    if (!date || !tripType) {
      res.status(400).json({ error: "日期和乘车时段不能为空" });
      return;
    }

    const id = await createLeaveRequest(
      childId,
      parentId,
      date,
      reason || "",
      tripType,
    );
    res.json({ id, message: "请假申请已提交" });
  } catch (err) {
    console.error("请假申请错误:", err);
    res.status(500).json({ error: "请假申请失败" });
  }
});

router.get("/leaves", async (req, res) => {
  try {
    const parentId = await getParentIdByUserId(req.user!.userId);
    if (!parentId) {
      res.status(404).json({ error: "家长信息不存在" });
      return;
    }
    const leaves = await getLeaveRequests(parentId);
    res.json({ leaves });
  } catch (err) {
    console.error("获取请假记录错误:", err);
    res.status(500).json({ error: "获取请假记录失败" });
  }
});

router.get("/bus/:busId/location", async (req, res) => {
  try {
    const parentId = await getParentIdByUserId(req.user!.userId);
    if (!parentId) {
      res.status(404).json({ error: "家长信息不存在" });
      return;
    }
    const busId = parseInt(req.params.busId);
    const hasAccess = await verifyBusAccess(busId, parentId);
    if (!hasAccess) {
      res.status(403).json({ error: "无权查看该车辆位置" });
      return;
    }
    const location = await getBusLocation(busId, parentId);
    res.json({ location });
  } catch (err) {
    console.error("获取车辆位置错误:", err);
    res.status(500).json({ error: "获取车辆位置失败" });
  }
});

router.get("/notifications", async (req, res) => {
  try {
    const parentId = await getParentIdByUserId(req.user!.userId);
    if (!parentId) {
      res.status(404).json({ error: "家长信息不存在" });
      return;
    }
    const notifications = await getNotificationsForParent(parentId);
    res.json({ notifications });
  } catch (err) {
    console.error("获取通知错误:", err);
    res.status(500).json({ error: "获取通知失败" });
  }
});

router.post("/commute/:recordId/receipt", async (req, res) => {
  try {
    const parentId = await getParentIdByUserId(req.user!.userId);
    if (!parentId) {
      res.status(404).json({ error: "家长信息不存在" });
      return;
    }
    const recordId = parseInt(req.params.recordId);
    const { childId } = req.body;

    if (!childId) {
      res.status(400).json({ error: "childId 不能为空" });
      return;
    }

    const hasAccess = await verifyChildOwnership(childId, parentId);
    if (!hasAccess) {
      res.status(403).json({ error: "无权为该孩子提交回执" });
      return;
    }

    await createArrivalReceipt(recordId, childId, parentId);
    const receipt = await getArrivalReceiptByRecord(recordId, parentId);

    if (receipt) {
      emitArrivalReceipt(receipt);
    }

    res.json({ id: receipt?.id || 0, receipt, message: "确认回执已提交" });
  } catch (err) {
    console.error("提交回执错误:", err);
    res.status(500).json({ error: "提交回执失败" });
  }
});

router.get("/children/:childId/receipts", async (req, res) => {
  try {
    const parentId = await getParentIdByUserId(req.user!.userId);
    if (!parentId) {
      res.status(404).json({ error: "家长信息不存在" });
      return;
    }
    const childId = parseInt(req.params.childId);
    const hasAccess = await verifyChildOwnership(childId, parentId);
    if (!hasAccess) {
      res.status(403).json({ error: "无权访问该孩子的回执记录" });
      return;
    }
    const { date } = req.query;
    const receipts = await getArrivalReceiptsByChild(
      childId,
      parentId,
      date as string,
    );
    res.json({ receipts });
  } catch (err) {
    console.error("获取回执记录错误:", err);
    res.status(500).json({ error: "获取回执记录失败" });
  }
});

router.post("/children/:childId/emergency", async (req, res) => {
  try {
    const parentId = await getParentIdByUserId(req.user!.userId);
    if (!parentId) {
      res.status(404).json({ error: "家长信息不存在" });
      return;
    }
    const childId = parseInt(req.params.childId);
    const hasAccess = await verifyChildOwnership(childId, parentId);
    if (!hasAccess) {
      res.status(403).json({ error: "无权为该孩子发起紧急联系" });
      return;
    }
    const { reason, commuteRecordId } = req.body;

    if (!reason || !reason.trim()) {
      res.status(400).json({ error: "请说明紧急联系原因" });
      return;
    }

    const { id, log } = await createEmergencyContact(
      childId,
      parentId,
      commuteRecordId || null,
      reason.trim(),
      req.user!.userId,
    );

    const contact = await getEmergencyContactById(id);
    if (contact) {
      emitEmergencyContactToTeacher(contact);
      emitEmergencyContactToDispatcher(contact);
    }

    res.json({ id, log, message: "紧急联系已发起，请保持电话畅通" });
  } catch (err) {
    console.error("发起紧急联系错误:", err);
    res.status(500).json({ error: "发起紧急联系失败" });
  }
});

router.get("/emergency", async (req, res) => {
  try {
    const parentId = await getParentIdByUserId(req.user!.userId);
    if (!parentId) {
      res.status(404).json({ error: "家长信息不存在" });
      return;
    }
    const contacts = await getEmergencyContactsByParent(parentId);
    res.json({ contacts });
  } catch (err) {
    console.error("获取紧急联系记录错误:", err);
    res.status(500).json({ error: "获取紧急联系记录失败" });
  }
});

router.get("/emergency/:contactId", async (req, res) => {
  try {
    const parentId = await getParentIdByUserId(req.user!.userId);
    if (!parentId) {
      res.status(404).json({ error: "家长信息不存在" });
      return;
    }
    const contactId = parseInt(req.params.contactId);
    const hasAccess = await verifyEmergencyContactOwnership(
      contactId,
      parentId,
    );
    if (!hasAccess) {
      res.status(403).json({ error: "无权访问该紧急联系记录" });
      return;
    }
    const contact = await getEmergencyContactById(contactId);
    if (!contact) {
      res.status(404).json({ error: "紧急联系不存在" });
      return;
    }
    const logs = await getEmergencyContactLogs(contactId);
    res.json({ contact, logs });
  } catch (err) {
    console.error("获取紧急联系详情错误:", err);
    res.status(500).json({ error: "获取紧急联系详情失败" });
  }
});

export default router;
