import { get, all, run } from '../db';
import dayjs from 'dayjs';

export async function getTeacherIdByUserId(userId: number): Promise<{ id: number; school_id: number } | undefined> {
  return get<{ id: number; school_id: number }>('SELECT id, school_id FROM teachers WHERE user_id = ?', [userId]);
}

export async function getClassByTeacher(teacherId: number): Promise<any | undefined> {
  return get<any>(
    `SELECT cl.*, s.name as school_name
     FROM classes cl
     JOIN schools s ON cl.school_id = s.id
     WHERE cl.teacher_id = ?`,
    [teacherId]
  );
}

export async function getClassStudents(classId: number, date?: string): Promise<any[]> {
  const targetDate = date || dayjs().format('YYYY-MM-DD');
  return all<any>(
    `SELECT c.*, 
            cr_m.status as morning_status, cr_m.id as morning_record_id, cr_m.board_time as morning_board_time, cr_m.arrive_time as morning_arrive_time,
            cr_e.status as evening_status, cr_e.id as evening_record_id,
            lr.status as leave_status, lr.reason as leave_reason, lr.trip_type as leave_trip_type
     FROM children c
     LEFT JOIN commute_records cr_m ON c.id = cr_m.child_id AND cr_m.date = ? AND cr_m.trip_type = 'morning'
     LEFT JOIN commute_records cr_e ON c.id = cr_e.child_id AND cr_e.date = ? AND cr_e.trip_type = 'evening'
     LEFT JOIN leave_requests lr ON c.id = lr.child_id AND lr.date = ? AND lr.status = 'approved'
     WHERE c.class_id = ?
     ORDER BY c.name`,
    [targetDate, targetDate, targetDate, classId]
  );
}

export async function confirmArrival(commuteRecordId: number, teacherId: number, classId: number): Promise<boolean> {
  const record = await get<any>(
    `SELECT cr.* FROM commute_records cr
     JOIN children c ON cr.child_id = c.id
     WHERE cr.id = ? AND c.class_id = ? AND cr.trip_type = 'morning'`,
    [commuteRecordId, classId]
  );

  if (!record) return false;

  await run(
    `UPDATE commute_records SET status = 'arrived', arrive_time = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [commuteRecordId]
  );
  return true;
}

export async function markAbsent(childId: number, classId: number, date?: string): Promise<boolean> {
  const targetDate = date || dayjs().format('YYYY-MM-DD');

  const child = await get<any>('SELECT * FROM children WHERE id = ? AND class_id = ?', [childId, classId]);
  if (!child) return false;

  const childRoutes = await all<any>(
    'SELECT route_id, trip_type FROM child_routes WHERE child_id = ?',
    [childId]
  );

  for (const cr of childRoutes) {
    const bus = await get<any>('SELECT id FROM buses WHERE route_id = ? LIMIT 1', [cr.route_id]);
    if (bus) {
      await run(
        `INSERT OR REPLACE INTO commute_records (child_id, route_id, bus_id, trip_type, status, date, updated_at)
         VALUES (?, ?, ?, ?, 'absent', ?, CURRENT_TIMESTAMP)`,
        [childId, cr.route_id, bus.id, cr.trip_type, targetDate]
      );
    }
  }

  return true;
}

export async function getDailySummary(classId: number, date?: string): Promise<any> {
  const targetDate = date || dayjs().format('YYYY-MM-DD');

  const total = await get<{ count: number }>(
    'SELECT COUNT(*) as count FROM children WHERE class_id = ?',
    [classId]
  );

  const arrived = await get<{ count: number }>(
    `SELECT COUNT(DISTINCT cr.child_id) as count
     FROM commute_records cr
     JOIN children c ON cr.child_id = c.id
     WHERE c.class_id = ? AND cr.date = ? AND cr.trip_type = 'morning' AND cr.status = 'arrived'`,
    [classId, targetDate]
  );

  const onBus = await get<{ count: number }>(
    `SELECT COUNT(DISTINCT cr.child_id) as count
     FROM commute_records cr
     JOIN children c ON cr.child_id = c.id
     WHERE c.class_id = ? AND cr.date = ? AND cr.trip_type = 'morning' AND cr.status = 'on_bus'`,
    [classId, targetDate]
  );

  const absent = await get<{ count: number }>(
    `SELECT COUNT(DISTINCT cr.child_id) as count
     FROM commute_records cr
     JOIN children c ON cr.child_id = c.id
     WHERE c.class_id = ? AND cr.date = ? AND cr.trip_type = 'morning' AND cr.status IN ('absent', 'leave')`,
    [classId, targetDate]
  );

  const pending = await get<{ count: number }>(
    `SELECT COUNT(DISTINCT cr.child_id) as count
     FROM commute_records cr
     JOIN children c ON cr.child_id = c.id
     WHERE c.class_id = ? AND cr.date = ? AND cr.trip_type = 'morning' AND cr.status = 'pending'`,
    [classId, targetDate]
  );

  const notOnRecord = (total?.count || 0) - (arrived?.count || 0) - (onBus?.count || 0) - (absent?.count || 0) - (pending?.count || 0);

  return {
    total: total?.count || 0,
    arrived: arrived?.count || 0,
    onBus: onBus?.count || 0,
    absent: absent?.count || 0,
    pending: pending?.count || 0,
    notOnRecord: Math.max(0, notOnRecord),
    date: targetDate
  };
}
