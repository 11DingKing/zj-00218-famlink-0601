import { get, all, run } from "../db";
import dayjs from "dayjs";
import {
  Child,
  CommuteRecord,
  Route,
  Bus,
  LeaveRequest,
  BusLocation,
  Notification,
  ArrivalReceipt,
  EmergencyContact,
  EmergencyContactLog,
} from "../types";
import { getUserById } from "./authService";

export async function verifyChildOwnership(
  childId: number,
  parentId: number,
): Promise<boolean> {
  const result = await get<{ id: number }>(
    "SELECT id FROM children WHERE id = ? AND parent_id = ?",
    [childId, parentId],
  );
  return !!result;
}

export async function verifyBusAccess(
  busId: number,
  parentId: number,
): Promise<boolean> {
  const result = await get<{ id: number }>(
    `SELECT b.id FROM buses b
     JOIN child_routes cr ON b.route_id = cr.route_id
     JOIN children c ON cr.child_id = c.id
     WHERE b.id = ? AND c.parent_id = ?
     LIMIT 1`,
    [busId, parentId],
  );
  return !!result;
}

export async function verifyEmergencyContactOwnership(
  contactId: number,
  parentId: number,
): Promise<boolean> {
  const result = await get<{ id: number }>(
    "SELECT id FROM emergency_contacts WHERE id = ? AND parent_id = ?",
    [contactId, parentId],
  );
  return !!result;
}

export async function getParentIdByUserId(
  userId: number,
): Promise<number | undefined> {
  const result = await get<{ id: number }>(
    "SELECT id FROM parents WHERE user_id = ?",
    [userId],
  );
  return result?.id;
}

export async function getChildren(parentId: number): Promise<Child[]> {
  return all<Child>(
    "SELECT * FROM children WHERE parent_id = ? ORDER BY name",
    [parentId],
  );
}

export async function getChildWithDetails(
  childId: number,
  parentId: number,
): Promise<any | undefined> {
  return get<any>(
    `SELECT c.*, s.name as school_name, cl.name as class_name
     FROM children c
     JOIN schools s ON c.school_id = s.id
     JOIN classes cl ON c.class_id = cl.id
     WHERE c.id = ? AND c.parent_id = ?`,
    [childId, parentId],
  );
}

export async function getChildRoutes(
  childId: number,
  parentId: number,
): Promise<any[]> {
  const hasAccess = await verifyChildOwnership(childId, parentId);
  if (!hasAccess) return [];

  return all<any>(
    `SELECT cr.*, r.name as route_name, r.description as route_description,
            b.plate_no, b.driver_name, b.driver_phone, s.name as school_name
     FROM child_routes cr
     JOIN routes r ON cr.route_id = r.id
     JOIN buses b ON r.id = b.route_id
     JOIN schools s ON r.school_id = s.id
     WHERE cr.child_id = ?`,
    [childId],
  );
}

export async function getTodayCommuteRecords(
  childId: number,
  parentId: number,
  date?: string,
): Promise<any[]> {
  const hasAccess = await verifyChildOwnership(childId, parentId);
  if (!hasAccess) return [];

  const targetDate = date || dayjs().format("YYYY-MM-DD");
  return all<any>(
    `SELECT cr.*, r.name as route_name, b.plate_no, b.driver_name
     FROM commute_records cr
     JOIN routes r ON cr.route_id = r.id
     JOIN buses b ON cr.bus_id = b.id
     WHERE cr.child_id = ? AND cr.date = ?
     ORDER BY cr.trip_type`,
    [childId, targetDate],
  );
}

export async function getWeekCommuteRecords(
  childId: number,
  parentId: number,
): Promise<any[]> {
  const hasAccess = await verifyChildOwnership(childId, parentId);
  if (!hasAccess) return [];

  const startDate = dayjs().subtract(7, "day").format("YYYY-MM-DD");
  const endDate = dayjs().format("YYYY-MM-DD");
  return all<any>(
    `SELECT cr.*, r.name as route_name
     FROM commute_records cr
     JOIN routes r ON cr.route_id = r.id
     WHERE cr.child_id = ? AND cr.date >= ? AND cr.date <= ?
     ORDER BY cr.date DESC, cr.trip_type`,
    [childId, startDate, endDate],
  );
}

export async function createLeaveRequest(
  childId: number,
  parentId: number,
  date: string,
  reason: string,
  tripType: "morning" | "evening" | "all",
): Promise<number> {
  const hasAccess = await verifyChildOwnership(childId, parentId);
  if (!hasAccess) {
    throw new Error("无权为该孩子请假");
  }

  const id = await run(
    `INSERT INTO leave_requests (child_id, parent_id, date, reason, trip_type, status)
     VALUES (?, ?, ?, ?, ?, 'approved')`,
    [childId, parentId, date, reason, tripType],
  );

  const commuteTripTypes =
    tripType === "all" ? ["morning", "evening"] : [tripType];
  for (const tt of commuteTripTypes) {
    const childRoute = await get<any>(
      "SELECT route_id FROM child_routes WHERE child_id = ? AND trip_type = ?",
      [childId, tt],
    );
    if (childRoute) {
      const bus = await get<any>(
        "SELECT id FROM buses WHERE route_id = ? LIMIT 1",
        [childRoute.route_id],
      );
      if (bus) {
        await run(
          `INSERT OR REPLACE INTO commute_records (child_id, route_id, bus_id, trip_type, status, date, updated_at)
           VALUES (?, ?, ?, ?, 'leave', ?, CURRENT_TIMESTAMP)`,
          [childId, childRoute.route_id, bus.id, tt, date],
        );
      }
    }
  }

  return id;
}

export async function getLeaveRequests(
  parentId: number,
): Promise<LeaveRequest[]> {
  return all<LeaveRequest>(
    `SELECT lr.*, c.name as child_name
     FROM leave_requests lr
     JOIN children c ON lr.child_id = c.id
     WHERE lr.parent_id = ?
     ORDER BY lr.date DESC, lr.created_at DESC`,
    [parentId],
  );
}

export async function getBusLocation(
  busId: number,
  parentId?: number,
): Promise<BusLocation | undefined> {
  if (parentId !== undefined) {
    const hasAccess = await verifyBusAccess(busId, parentId);
    if (!hasAccess) return undefined;
  }

  return get<BusLocation>(
    "SELECT * FROM bus_locations WHERE bus_id = ? ORDER BY timestamp DESC LIMIT 1",
    [busId],
  );
}

export async function getNotificationsForParent(
  parentId: number,
): Promise<Notification[]> {
  const children = await getChildren(parentId);
  if (children.length === 0) return [];

  const childIds = children.map((c) => c.id);
  const placeholders = childIds.map(() => "?").join(",");

  const routes = await all<any>(
    `SELECT DISTINCT r.id FROM routes r
     JOIN child_routes cr ON r.id = cr.route_id
     WHERE cr.child_id IN (${placeholders})`,
    childIds,
  );
  const routeIds = routes.map((r) => r.id);

  const schoolIds = [...new Set(children.map((c) => c.school_id))];

  return all<Notification>(
    `SELECT n.*, u.name as creator_name
     FROM notifications n
     JOIN users u ON n.created_by = u.id
     WHERE (n.target_role = 'parent' OR n.target_role = 'all')
     AND (
       (n.route_ids IS NULL AND n.school_ids IS NULL)
       OR EXISTS (
         SELECT 1 FROM json_each(n.route_ids) WHERE value IN (${routeIds.map(() => "?").join(",")})
       )
       OR EXISTS (
         SELECT 1 FROM json_each(n.school_ids) WHERE value IN (${schoolIds.map(() => "?").join(",")})
       )
     )
     ORDER BY n.created_at DESC
     LIMIT 20`,
    [...routeIds, ...schoolIds],
  );
}

export async function createArrivalReceipt(
  commuteRecordId: number,
  childId: number,
  parentId: number,
): Promise<number> {
  const hasAccess = await verifyChildOwnership(childId, parentId);
  if (!hasAccess) {
    throw new Error("无权为该孩子提交回执");
  }

  return run(
    `INSERT OR IGNORE INTO arrival_receipts (commute_record_id, child_id, parent_id, confirmed_at)
     VALUES (?, ?, ?, CURRENT_TIMESTAMP)`,
    [commuteRecordId, childId, parentId],
  );
}

export async function getArrivalReceiptsByChild(
  childId: number,
  parentId: number,
  date?: string,
): Promise<any[]> {
  const hasAccess = await verifyChildOwnership(childId, parentId);
  if (!hasAccess) return [];

  const targetDate = date || dayjs().format("YYYY-MM-DD");
  return all<any>(
    `SELECT ar.*, c.name as child_name, cr.trip_type, cr.status as commute_status,
            u.name as parent_name, u.phone as parent_phone
     FROM arrival_receipts ar
     JOIN children c ON ar.child_id = c.id
     JOIN commute_records cr ON ar.commute_record_id = cr.id
     JOIN parents p ON ar.parent_id = p.id
     JOIN users u ON p.user_id = u.id
     WHERE ar.child_id = ? AND cr.date = ?
     ORDER BY ar.confirmed_at DESC`,
    [childId, targetDate],
  );
}

export async function getArrivalReceiptByRecord(
  commuteRecordId: number,
  parentId: number,
): Promise<any | undefined> {
  return get<any>(
    `SELECT ar.*, c.name as child_name, cr.trip_type, cr.status as commute_status,
            u.name as parent_name
     FROM arrival_receipts ar
     JOIN children c ON ar.child_id = c.id
     JOIN commute_records cr ON ar.commute_record_id = cr.id
     JOIN parents p ON ar.parent_id = p.id
     JOIN users u ON p.user_id = u.id
     WHERE ar.commute_record_id = ? AND ar.parent_id = ?`,
    [commuteRecordId, parentId],
  );
}

export async function createEmergencyContact(
  childId: number,
  parentId: number,
  commuteRecordId: number | null,
  reason: string,
  userId: number,
): Promise<{ id: number; log: EmergencyContactLog }> {
  const hasAccess = await verifyChildOwnership(childId, parentId);
  if (!hasAccess) {
    throw new Error("无权为该孩子发起紧急联系");
  }

  const id = await run(
    `INSERT INTO emergency_contacts (child_id, parent_id, commute_record_id, reason, status)
     VALUES (?, ?, ?, ?, 'pending')`,
    [childId, parentId, commuteRecordId, reason],
  );

  const user = await getUserById(userId);
  const logId = await run(
    `INSERT INTO emergency_contact_logs (emergency_contact_id, user_id, user_name, user_role, action, note)
     VALUES (?, ?, ?, ?, 'initiated', ?)`,
    [id, userId, user?.name || "家长", "parent", reason],
  );

  const log = await get<EmergencyContactLog>(
    "SELECT * FROM emergency_contact_logs WHERE id = ?",
    [logId],
  );
  return { id, log: log! };
}

export async function getEmergencyContactsByParent(
  parentId: number,
): Promise<any[]> {
  return all<any>(
    `SELECT ec.*, c.name as child_name, c.student_no,
            s.name as school_name, cl.name as class_name,
            u.name as parent_name, u.phone as parent_phone
     FROM emergency_contacts ec
     JOIN children c ON ec.child_id = c.id
     JOIN schools s ON c.school_id = s.id
     JOIN classes cl ON c.class_id = cl.id
     JOIN parents p ON ec.parent_id = p.id
     JOIN users u ON p.user_id = u.id
     WHERE ec.parent_id = ?
     ORDER BY ec.initiated_at DESC
     LIMIT 20`,
    [parentId],
  );
}

export async function getEmergencyContactById(
  contactId: number,
  parentId?: number,
): Promise<any | undefined> {
  if (parentId !== undefined) {
    const hasAccess = await verifyEmergencyContactOwnership(
      contactId,
      parentId,
    );
    if (!hasAccess) return undefined;
  }

  return get<any>(
    `SELECT ec.*, c.name as child_name, c.student_no,
            s.name as school_name, cl.name as class_name,
            p.id as parent_id, u.name as parent_name, u.phone as parent_phone,
            t.id as teacher_id, tu.name as teacher_name, tu.phone as teacher_phone
     FROM emergency_contacts ec
     JOIN children c ON ec.child_id = c.id
     JOIN schools s ON c.school_id = s.id
     JOIN classes cl ON c.class_id = cl.id
     JOIN parents p ON ec.parent_id = p.id
     JOIN users u ON p.user_id = u.id
     LEFT JOIN teachers t ON cl.teacher_id = t.id
     LEFT JOIN users tu ON t.user_id = tu.id
     WHERE ec.id = ?`,
    [contactId],
  );
}

export async function getEmergencyContactLogs(
  contactId: number,
  parentId?: number,
): Promise<EmergencyContactLog[]> {
  if (parentId !== undefined) {
    const hasAccess = await verifyEmergencyContactOwnership(
      contactId,
      parentId,
    );
    if (!hasAccess) return [];
  }

  return all<EmergencyContactLog>(
    "SELECT * FROM emergency_contact_logs WHERE emergency_contact_id = ? ORDER BY created_at ASC",
    [contactId],
  );
}
