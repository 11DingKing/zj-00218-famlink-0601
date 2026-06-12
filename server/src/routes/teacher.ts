import { Router } from "express";
import { requireRole } from "../middleware/auth";
import {
  getTeacherIdByUserId,
  getClassByTeacher,
  getClassStudents,
  confirmArrival,
  markAbsent,
  getDailySummary,
  getClassArrivalReceipts,
  getEmergencyContactsForTeacher,
  acknowledgeEmergencyContact,
  resolveEmergencyContact,
} from "../services/teacherService";
import {
  getEmergencyContactById,
  getEmergencyContactLogs,
} from "../services/parentService";
import { emitEmergencyContactUpdate } from "../socket";

const router = Router();
router.use(requireRole("teacher"));

router.get("/class", async (req, res) => {
  try {
    const teacher = await getTeacherIdByUserId(req.user!.userId);
    if (!teacher) {
      res.status(404).json({ error: "教师信息不存在" });
      return;
    }
    const cls = await getClassByTeacher(teacher.id);
    res.json({ class: cls });
  } catch (err) {
    console.error("获取班级信息错误:", err);
    res.status(500).json({ error: "获取班级信息失败" });
  }
});

router.get("/students", async (req, res) => {
  try {
    const teacher = await getTeacherIdByUserId(req.user!.userId);
    if (!teacher) {
      res.status(404).json({ error: "教师信息不存在" });
      return;
    }
    const cls = await getClassByTeacher(teacher.id);
    if (!cls) {
      res.status(404).json({ error: "班级信息不存在" });
      return;
    }
    const { date } = req.query;
    const students = await getClassStudents(cls.id, date as string);
    res.json({ students, class: cls });
  } catch (err) {
    console.error("获取学生列表错误:", err);
    res.status(500).json({ error: "获取学生列表失败" });
  }
});

router.post("/commute/:recordId/arrive", async (req, res) => {
  try {
    const teacher = await getTeacherIdByUserId(req.user!.userId);
    if (!teacher) {
      res.status(404).json({ error: "教师信息不存在" });
      return;
    }
    const cls = await getClassByTeacher(teacher.id);
    if (!cls) {
      res.status(404).json({ error: "班级信息不存在" });
      return;
    }
    const recordId = parseInt(req.params.recordId);
    const success = await confirmArrival(recordId, teacher.id, cls.id);
    if (!success) {
      res.status(404).json({ error: "记录不存在或无权操作" });
      return;
    }
    res.json({ message: "到校确认成功" });
  } catch (err) {
    console.error("确认到校错误:", err);
    res.status(500).json({ error: "确认到校失败" });
  }
});

router.post("/students/:childId/absent", async (req, res) => {
  try {
    const teacher = await getTeacherIdByUserId(req.user!.userId);
    if (!teacher) {
      res.status(404).json({ error: "教师信息不存在" });
      return;
    }
    const cls = await getClassByTeacher(teacher.id);
    if (!cls) {
      res.status(404).json({ error: "班级信息不存在" });
      return;
    }
    const childId = parseInt(req.params.childId);
    const { date } = req.body;
    const success = await markAbsent(childId, cls.id, date);
    if (!success) {
      res.status(404).json({ error: "学生不存在或无权操作" });
      return;
    }
    res.json({ message: "缺勤登记成功" });
  } catch (err) {
    console.error("登记缺勤错误:", err);
    res.status(500).json({ error: "登记缺勤失败" });
  }
});

router.get("/summary", async (req, res) => {
  try {
    const teacher = await getTeacherIdByUserId(req.user!.userId);
    if (!teacher) {
      res.status(404).json({ error: "教师信息不存在" });
      return;
    }
    const cls = await getClassByTeacher(teacher.id);
    if (!cls) {
      res.status(404).json({ error: "班级信息不存在" });
      return;
    }
    const { date } = req.query;
    const summary = await getDailySummary(cls.id, date as string);
    res.json({ summary });
  } catch (err) {
    console.error("获取汇总错误:", err);
    res.status(500).json({ error: "获取汇总失败" });
  }
});

router.get("/receipts", async (req, res) => {
  try {
    const teacher = await getTeacherIdByUserId(req.user!.userId);
    if (!teacher) {
      res.status(404).json({ error: "教师信息不存在" });
      return;
    }
    const cls = await getClassByTeacher(teacher.id);
    if (!cls) {
      res.status(404).json({ error: "班级信息不存在" });
      return;
    }
    const { date } = req.query;
    const receipts = await getClassArrivalReceipts(cls.id, date as string);
    res.json({ receipts });
  } catch (err) {
    console.error("获取回执错误:", err);
    res.status(500).json({ error: "获取回执失败" });
  }
});

router.get("/emergency", async (req, res) => {
  try {
    const teacher = await getTeacherIdByUserId(req.user!.userId);
    if (!teacher) {
      res.status(404).json({ error: "教师信息不存在" });
      return;
    }
    const cls = await getClassByTeacher(teacher.id);
    if (!cls) {
      res.status(404).json({ error: "班级信息不存在" });
      return;
    }
    const contacts = await getEmergencyContactsForTeacher(cls.id);
    res.json({ contacts });
  } catch (err) {
    console.error("获取紧急联系错误:", err);
    res.status(500).json({ error: "获取紧急联系失败" });
  }
});

router.get("/emergency/:contactId", async (req, res) => {
  try {
    const contactId = parseInt(req.params.contactId);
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

router.post("/emergency/:contactId/acknowledge", async (req, res) => {
  try {
    const contactId = parseInt(req.params.contactId);
    const { note } = req.body;
    const success = await acknowledgeEmergencyContact(
      contactId,
      req.user!.userId,
      note,
    );
    if (!success) {
      res.status(404).json({ error: "紧急联系不存在" });
      return;
    }
    const contact = await getEmergencyContactById(contactId);
    if (contact) {
      emitEmergencyContactUpdate(contact);
    }
    res.json({ message: "已确认接收" });
  } catch (err) {
    console.error("确认紧急联系错误:", err);
    res.status(500).json({ error: "确认失败" });
  }
});

router.post("/emergency/:contactId/resolve", async (req, res) => {
  try {
    const contactId = parseInt(req.params.contactId);
    const { note } = req.body;
    const success = await resolveEmergencyContact(
      contactId,
      req.user!.userId,
      note,
    );
    if (!success) {
      res.status(404).json({ error: "紧急联系不存在" });
      return;
    }
    const contact = await getEmergencyContactById(contactId);
    if (contact) {
      emitEmergencyContactUpdate(contact);
    }
    res.json({ message: "已处理完成" });
  } catch (err) {
    console.error("处理紧急联系错误:", err);
    res.status(500).json({ error: "处理失败" });
  }
});

export default router;
