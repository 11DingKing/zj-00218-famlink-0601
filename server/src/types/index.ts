export type UserRole = "parent" | "teacher" | "dispatcher";

export type CommuteStatus =
  | "pending"
  | "on_bus"
  | "arrived"
  | "left_school"
  | "on_return"
  | "returned_home"
  | "absent"
  | "leave";

export type NotificationType =
  | "delay"
  | "suspension"
  | "route_change"
  | "general";

export type TripType = "morning" | "evening";

export interface User {
  id: number;
  username: string;
  password: string;
  role: UserRole;
  name: string;
  phone: string;
  created_at: string;
}

export interface School {
  id: number;
  name: string;
  address: string;
  created_at: string;
}

export interface Parent {
  id: number;
  user_id: number;
  created_at: string;
}

export interface Teacher {
  id: number;
  user_id: number;
  school_id: number;
  created_at: string;
}

export interface Dispatcher {
  id: number;
  user_id: number;
  created_at: string;
}

export interface Class {
  id: number;
  name: string;
  school_id: number;
  teacher_id: number;
  created_at: string;
}

export interface Child {
  id: number;
  name: string;
  gender: "male" | "female";
  birth_date: string;
  parent_id: number;
  school_id: number;
  class_id: number;
  student_no: string;
  created_at: string;
}

export interface Route {
  id: number;
  name: string;
  school_id: number;
  description: string;
  created_at: string;
}

export interface Bus {
  id: number;
  plate_no: string;
  route_id: number;
  driver_name: string;
  driver_phone: string;
  capacity: number;
  created_at: string;
}

export interface ChildRoute {
  id: number;
  child_id: number;
  route_id: number;
  trip_type: TripType;
  created_at: string;
}

export interface CommuteRecord {
  id: number;
  child_id: number;
  route_id: number;
  bus_id: number;
  trip_type: TripType;
  status: CommuteStatus;
  date: string;
  board_time?: string;
  arrive_time?: string;
  leave_time?: string;
  return_home_time?: string;
  created_at: string;
  updated_at: string;
}

export interface LeaveRequest {
  id: number;
  child_id: number;
  parent_id: number;
  date: string;
  reason: string;
  trip_type: "morning" | "evening" | "all";
  status: "pending" | "approved" | "rejected";
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: number;
  title: string;
  content: string;
  type: NotificationType;
  route_ids: number[];
  school_ids: number[];
  target_role: UserRole | "all";
  created_by: number;
  created_at: string;
}

export interface BusLocation {
  id: number;
  bus_id: number;
  latitude: number;
  longitude: number;
  timestamp: string;
}

export interface AuthPayload {
  userId: number;
  role: UserRole;
  name: string;
}

export interface JwtPayload extends AuthPayload {
  iat: number;
  exp: number;
}

export interface ArrivalReceipt {
  id: number;
  commute_record_id: number;
  child_id: number;
  parent_id: number;
  confirmed_at: string;
  created_at: string;
}

export type EmergencyContactStatus = "pending" | "acknowledged" | "resolved";

export interface EmergencyContact {
  id: number;
  child_id: number;
  parent_id: number;
  commute_record_id: number | null;
  reason: string;
  status: EmergencyContactStatus;
  initiated_at: string;
  updated_at: string;
}

export type EmergencyContactLogAction =
  | "initiated"
  | "acknowledged"
  | "resolved"
  | "noted";

export interface EmergencyContactLog {
  id: number;
  emergency_contact_id: number;
  user_id: number;
  user_name: string;
  user_role: UserRole;
  action: EmergencyContactLogAction;
  note?: string;
  created_at: string;
}
