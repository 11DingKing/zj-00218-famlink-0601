import { get, all, run } from "../db";
import dayjs from "dayjs";
import { NotificationType, UserRole } from "../types";
import { getUserById } from "./authService";

export async function getDispatcherIdByUserId(
  userId: number,
): Promise<number | undefined> {
  const result = await get<{ id: number }>(
    "SELECT id FROM dispatchers WHERE user_id = ?",
    [userId],
  );
  return result?.id;
}

export async function createNotification(
  title: string,
  content: string,
  type: NotificationType,
  routeIds: number[],
  schoolIds: number[],
  targetRole: UserRole | "all",
  createdBy: number,
): Promise<number> {
  return run(
    `INSERT INTO notifications (title, content, type, route_ids, school_ids, target_role, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      title,
      content,
      type,
      JSON.stringify(routeIds),
      JSON.stringify(schoolIds),
      targetRole,
      createdBy,
    ],
  );
}

export async function getNotifications(): Promise<any[]> {
  return all<any>(
    `SELECT n.*, u.name as creator_name
     FROM notifications n
     JOIN users u ON n.created_by = u.id
     ORDER BY n.created_at DESC
     LIMIT 50`,
  );
}

export async function getAllRoutes(): Promise<any[]> {
  return all<any>(
    `SELECT r.*, s.name as school_name, COUNT(DISTINCT cr.child_id) as child_count,
            COUNT(DISTINCT b.id) as bus_count
     FROM routes r
     JOIN schools s ON r.school_id = s.id
     LEFT JOIN child_routes cr ON r.id = cr.route_id
     LEFT JOIN buses b ON r.id = b.route_id
     GROUP BY r.id
     ORDER BY s.name, r.name`,
  );
}

export async function getAllSchools(): Promise<any[]> {
  return all<any>(
    `SELECT s.*, 
            COUNT(DISTINCT c.id) as child_count,
            COUNT(DISTINCT t.id) as teacher_count,
            COUNT(DISTINCT r.id) as route_count
     FROM schools s
     LEFT JOIN children c ON s.id = c.school_id
     LEFT JOIN teachers t ON s.id = t.school_id
     LEFT JOIN routes r ON s.id = r.school_id
     GROUP BY s.id
     ORDER BY s.name`,
  );
}

export async function getSystemSummary(date?: string): Promise<any> {
  const targetDate = date || dayjs().format("YYYY-MM-DD");

  const totalChildren = await get<{ count: number }>(
    "SELECT COUNT(*) as count FROM children",
  );
  const totalBuses = await get<{ count: number }>(
    "SELECT COUNT(*) as count FROM buses",
  );
  const totalRoutes = await get<{ count: number }>(
    "SELECT COUNT(*) as count FROM routes",
  );
  const totalSchools = await get<{ count: number }>(
    "SELECT COUNT(*) as count FROM schools",
  );

  const morningArrived = await get<{ count: number }>(
    `SELECT COUNT(DISTINCT child_id) as count FROM commute_records 
     WHERE date = ? AND trip_type = 'morning' AND status = 'arrived'`,
    [targetDate],
  );

  const morningOnBus = await get<{ count: number }>(
    `SELECT COUNT(DISTINCT child_id) as count FROM commute_records 
     WHERE date = ? AND trip_type = 'morning' AND status = 'on_bus'`,
    [targetDate],
  );

  const morningAbsent = await get<{ count: number }>(
    `SELECT COUNT(DISTINCT child_id) as count FROM commute_records 
     WHERE date = ? AND trip_type = 'morning' AND status IN ('absent', 'leave')`,
    [targetDate],
  );

  const eveningLeft = await get<{ count: number }>(
    `SELECT COUNT(DISTINCT child_id) as count FROM commute_records 
     WHERE date = ? AND trip_type = 'evening' AND status IN ('left_school', 'on_return', 'returned_home')`,
    [targetDate],
  );

  const leaveRequests = await get<{ count: number }>(
    `SELECT COUNT(*) as count FROM leave_requests WHERE date = ? AND status = 'approved'`,
    [targetDate],
  );

  const schoolSummaries = await all<any>(
    `SELECT s.id, s.name,
            COUNT(DISTINCT c.id) as total_students,
            COUNT(DISTINCT CASE WHEN cr_m.status = 'arrived' THEN cr_m.child_id END) as arrived_students,
            COUNT(DISTINCT CASE WHEN cr_m.status IN ('absent', 'leave') THEN cr_m.child_id END) as absent_students
     FROM schools s
     LEFT JOIN children c ON s.id = c.school_id
     LEFT JOIN commute_records cr_m ON c.id = cr_m.child_id AND cr_m.date = ? AND cr_m.trip_type = 'morning'
     GROUP BY s.id
     ORDER BY s.name`,
    [targetDate],
  );

  const routeSummaries = await all<any>(
    `SELECT r.id, r.name, s.name as school_name,
            b.plate_no, b.driver_name,
            COUNT(DISTINCT cr.child_id) as total_students,
            COUNT(DISTINCT CASE WHEN cr.status = 'on_bus' THEN cr.child_id END) as on_bus_students,
            COUNT(DISTINCT CASE WHEN cr.status = 'arrived' THEN cr.child_id END) as arrived_students
     FROM routes r
     JOIN schools s ON r.school_id = s.id
     LEFT JOIN buses b ON r.id = b.route_id
     LEFT JOIN child_routes chr ON r.id = chr.route_id AND chr.trip_type = 'morning'
     LEFT JOIN commute_records cr ON chr.child_id = cr.child_id AND cr.date = ? AND cr.trip_type = 'morning' AND cr.route_id = r.id
     GROUP BY r.id
     ORDER BY s.name, r.name`,
    [targetDate],
  );

  return {
    date: targetDate,
    overview: {
      totalSchools: totalSchools?.count || 0,
      totalRoutes: totalRoutes?.count || 0,
      totalBuses: totalBuses?.count || 0,
      totalChildren: totalChildren?.count || 0,
    },
    morningCommute: {
      arrived: morningArrived?.count || 0,
      onBus: morningOnBus?.count || 0,
      absent: morningAbsent?.count || 0,
      pending:
        (totalChildren?.count || 0) -
        (morningArrived?.count || 0) -
        (morningOnBus?.count || 0) -
        (morningAbsent?.count || 0),
    },
    eveningCommute: {
      leftSchool: eveningLeft?.count || 0,
    },
    leaveRequests: leaveRequests?.count || 0,
    schoolSummaries,
    routeSummaries,
  };
}

export async function updateBusLocation(
  busId: number,
  latitude: number,
  longitude: number,
): Promise<number> {
  return run(
    "INSERT INTO bus_locations (bus_id, latitude, longitude) VALUES (?, ?, ?)",
    [busId, latitude, longitude],
  );
}

export async function getAllBuses(): Promise<any[]> {
  return all<any>(
    `SELECT b.*, r.name as route_name, s.name as school_name
     FROM buses b
     JOIN routes r ON b.route_id = r.id
     JOIN schools s ON r.school_id = s.id
     ORDER BY s.name, r.name`,
  );
}

export async function getAllArrivalReceipts(date?: string): Promise<any[]> {
  const targetDate = date || dayjs().format("YYYY-MM-DD");
  return all<any>(
    `SELECT ar.*, c.name as child_name, c.student_no, cr.trip_type, cr.status as commute_status,
            s.name as school_name, cl.name as class_name,
            u.name as parent_name, u.phone as parent_phone
     FROM arrival_receipts ar
     JOIN children c ON ar.child_id = c.id
     JOIN commute_records cr ON ar.commute_record_id = cr.id
     JOIN schools s ON c.school_id = s.id
     JOIN classes cl ON c.class_id = cl.id
     JOIN parents p ON ar.parent_id = p.id
     JOIN users u ON p.user_id = u.id
     WHERE cr.date = ?
     ORDER BY ar.confirmed_at DESC
     LIMIT 100`,
    [targetDate],
  );
}

export async function getAllEmergencyContacts(status?: string): Promise<any[]> {
  let sql = `SELECT ec.*, c.name as child_name, c.student_no, c.gender,
                    s.name as school_name, cl.name as class_name,
                    u.name as parent_name, u.phone as parent_phone
             FROM emergency_contacts ec
             JOIN children c ON ec.child_id = c.id
             JOIN schools s ON c.school_id = s.id
             JOIN classes cl ON c.class_id = cl.id
             JOIN parents p ON ec.parent_id = p.id
             JOIN users u ON p.user_id = u.id`;
  const params: any[] = [];
  if (status) {
    sql += " WHERE ec.status = ?";
    params.push(status);
  }
  sql += " ORDER BY ec.initiated_at DESC LIMIT 100";
  return all<any>(sql, params);
}

export async function dispatcherAcknowledgeEmergencyContact(
  contactId: number,
  userId: number,
  note?: string,
): Promise<boolean> {
  const user = await getUserById(userId);
  if (!user) return false;

  await run(
    `UPDATE emergency_contacts SET status = 'acknowledged', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [contactId],
  );

  await run(
    `INSERT INTO emergency_contact_logs (emergency_contact_id, user_id, user_name, user_role, action, note)
     VALUES (?, ?, ?, ?, 'acknowledged', ?)`,
    [contactId, userId, user.name, user.role, note || null],
  );

  return true;
}

export async function dispatcherResolveEmergencyContact(
  contactId: number,
  userId: number,
  note?: string,
): Promise<boolean> {
  const user = await getUserById(userId);
  if (!user) return false;

  await run(
    `UPDATE emergency_contacts SET status = 'resolved', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [contactId],
  );

  await run(
    `INSERT INTO emergency_contact_logs (emergency_contact_id, user_id, user_name, user_role, action, note)
     VALUES (?, ?, ?, ?, 'resolved', ?)`,
    [contactId, userId, user.name, user.role, note || null],
  );

  return true;
}
