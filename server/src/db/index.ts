import sqlite3 from "sqlite3";
import { config } from "../config";
import fs from "fs";
import path from "path";

const dbDir = path.dirname(config.dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = new sqlite3.Database(config.dbPath, (err) => {
  if (err) {
    console.error("数据库连接失败:", err.message);
  } else {
    console.log("已连接到 SQLite 数据库");
  }
});

export function run(sql: string, params: any[] = []): Promise<number> {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this.lastID || 0);
    });
  });
}

export function get<T>(
  sql: string,
  params: any[] = [],
): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row as T | undefined);
    });
  });
}

export function all<T>(sql: string, params: any[] = []): Promise<T[]> {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows as T[]);
    });
  });
}

export async function initTables(): Promise<void> {
  const statements = [
    `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('parent','teacher','dispatcher')),
      name TEXT NOT NULL,
      phone TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS schools (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS parents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )`,
    `CREATE TABLE IF NOT EXISTS teachers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL,
      school_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (school_id) REFERENCES schools(id)
    )`,
    `CREATE TABLE IF NOT EXISTS dispatchers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )`,
    `CREATE TABLE IF NOT EXISTS classes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      school_id INTEGER NOT NULL,
      teacher_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (school_id) REFERENCES schools(id),
      FOREIGN KEY (teacher_id) REFERENCES teachers(id)
    )`,
    `CREATE TABLE IF NOT EXISTS children (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      gender TEXT CHECK(gender IN ('male','female')),
      birth_date TEXT,
      parent_id INTEGER NOT NULL,
      school_id INTEGER NOT NULL,
      class_id INTEGER NOT NULL,
      student_no TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (parent_id) REFERENCES parents(id),
      FOREIGN KEY (school_id) REFERENCES schools(id),
      FOREIGN KEY (class_id) REFERENCES classes(id)
    )`,
    `CREATE TABLE IF NOT EXISTS routes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      school_id INTEGER NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (school_id) REFERENCES schools(id)
    )`,
    `CREATE TABLE IF NOT EXISTS buses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      plate_no TEXT NOT NULL,
      route_id INTEGER NOT NULL,
      driver_name TEXT,
      driver_phone TEXT,
      capacity INTEGER DEFAULT 40,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (route_id) REFERENCES routes(id)
    )`,
    `CREATE TABLE IF NOT EXISTS child_routes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      child_id INTEGER NOT NULL,
      route_id INTEGER NOT NULL,
      trip_type TEXT NOT NULL CHECK(trip_type IN ('morning','evening')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (child_id) REFERENCES children(id),
      FOREIGN KEY (route_id) REFERENCES routes(id),
      UNIQUE(child_id, route_id, trip_type)
    )`,
    `CREATE TABLE IF NOT EXISTS commute_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      child_id INTEGER NOT NULL,
      route_id INTEGER NOT NULL,
      bus_id INTEGER NOT NULL,
      trip_type TEXT NOT NULL CHECK(trip_type IN ('morning','evening')),
      status TEXT NOT NULL DEFAULT 'pending',
      date TEXT NOT NULL,
      board_time DATETIME,
      arrive_time DATETIME,
      leave_time DATETIME,
      return_home_time DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (child_id) REFERENCES children(id),
      FOREIGN KEY (route_id) REFERENCES routes(id),
      FOREIGN KEY (bus_id) REFERENCES buses(id),
      UNIQUE(child_id, date, trip_type)
    )`,
    `CREATE TABLE IF NOT EXISTS leave_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      child_id INTEGER NOT NULL,
      parent_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      reason TEXT,
      trip_type TEXT NOT NULL CHECK(trip_type IN ('morning','evening','all')),
      status TEXT NOT NULL DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (child_id) REFERENCES children(id),
      FOREIGN KEY (parent_id) REFERENCES parents(id)
    )`,
    `CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('delay','suspension','route_change','general')),
      route_ids TEXT,
      school_ids TEXT,
      target_role TEXT DEFAULT 'parent',
      created_by INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    )`,
    `CREATE TABLE IF NOT EXISTS bus_locations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bus_id INTEGER NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (bus_id) REFERENCES buses(id)
    )`,
    `CREATE INDEX IF NOT EXISTS idx_commute_date ON commute_records(date)`,
    `CREATE INDEX IF NOT EXISTS idx_commute_child ON commute_records(child_id, date)`,
    `CREATE INDEX IF NOT EXISTS idx_notification_date ON notifications(created_at)`,
    `CREATE TABLE IF NOT EXISTS arrival_receipts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      commute_record_id INTEGER NOT NULL,
      child_id INTEGER NOT NULL,
      parent_id INTEGER NOT NULL,
      confirmed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (commute_record_id) REFERENCES commute_records(id),
      FOREIGN KEY (child_id) REFERENCES children(id),
      FOREIGN KEY (parent_id) REFERENCES parents(id),
      UNIQUE(commute_record_id, parent_id)
    )`,
    `CREATE TABLE IF NOT EXISTS emergency_contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      child_id INTEGER NOT NULL,
      parent_id INTEGER NOT NULL,
      commute_record_id INTEGER,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','acknowledged','resolved')),
      initiated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (child_id) REFERENCES children(id),
      FOREIGN KEY (parent_id) REFERENCES parents(id),
      FOREIGN KEY (commute_record_id) REFERENCES commute_records(id)
    )`,
    `CREATE TABLE IF NOT EXISTS emergency_contact_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      emergency_contact_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      user_name TEXT NOT NULL,
      user_role TEXT NOT NULL CHECK(user_role IN ('parent','teacher','dispatcher')),
      action TEXT NOT NULL CHECK(action IN ('initiated','acknowledged','resolved','noted')),
      note TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (emergency_contact_id) REFERENCES emergency_contacts(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )`,
    `CREATE INDEX IF NOT EXISTS idx_emergency_status ON emergency_contacts(status)`,
    `CREATE INDEX IF NOT EXISTS idx_emergency_child ON emergency_contacts(child_id, initiated_at)`,
  ];

  for (const sql of statements) {
    await run(sql);
  }
  console.log("数据库表初始化完成");
}
