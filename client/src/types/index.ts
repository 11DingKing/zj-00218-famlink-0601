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

export interface AuthPayload {
  userId: number;
  role: UserRole;
  name: string;
}

export interface Child {
  id: number;
  name: string;
  gender: "male" | "female";
  school_name: string;
  class_name: string;
  student_no: string;
}

export interface ChildRoute {
  id: number;
  child_id: number;
  route_id: number;
  trip_type: TripType;
  route_name: string;
  route_description: string;
  plate_no: string;
  driver_name: string;
  driver_phone: string;
  school_name: string;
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
  route_name: string;
  plate_no: string;
  driver_name: string;
}

export interface LeaveRequest {
  id: number;
  child_id: number;
  child_name: string;
  parent_id: number;
  date: string;
  reason: string;
  trip_type: "morning" | "evening" | "all";
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

export interface Notification {
  id: number;
  title: string;
  content: string;
  type: NotificationType;
  target_role: UserRole | "all";
  creator_name: string;
  created_at: string;
}

export interface BusLocation {
  id: number;
  bus_id: number;
  latitude: number;
  longitude: number;
  timestamp: string;
}

export interface ClassStudent {
  id: number;
  name: string;
  gender: "male" | "female";
  student_no: string;
  morning_status?: CommuteStatus;
  morning_record_id?: number;
  morning_board_time?: string;
  morning_arrive_time?: string;
  evening_status?: CommuteStatus;
  evening_record_id?: number;
  leave_status?: string;
  leave_reason?: string;
  leave_trip_type?: string;
}

export interface Route {
  id: number;
  name: string;
  school_id: number;
  school_name: string;
  description: string;
  child_count: number;
  bus_count: number;
}

export interface School {
  id: number;
  name: string;
  address: string;
  child_count: number;
  teacher_count: number;
  route_count: number;
}

export interface Bus {
  id: number;
  plate_no: string;
  route_id: number;
  route_name: string;
  school_name: string;
  driver_name: string;
  driver_phone: string;
  capacity: number;
}

export interface SystemSummary {
  date: string;
  overview: {
    totalSchools: number;
    totalRoutes: number;
    totalBuses: number;
    totalChildren: number;
  };
  morningCommute: {
    arrived: number;
    onBus: number;
    absent: number;
    pending: number;
  };
  eveningCommute: {
    leftSchool: number;
  };
  leaveRequests: number;
  schoolSummaries: Array<{
    id: number;
    name: string;
    total_students: number;
    arrived_students: number;
    absent_students: number;
  }>;
  routeSummaries: Array<{
    id: number;
    name: string;
    school_name: string;
    plate_no: string;
    driver_name: string;
    total_students: number;
    on_bus_students: number;
    arrived_students: number;
  }>;
}

export interface DailySummary {
  total: number;
  arrived: number;
  onBus: number;
  absent: number;
  pending: number;
  notOnRecord: number;
  date: string;
}

export interface ArrivalReceipt {
  id: number;
  commute_record_id: number;
  child_id: number;
  parent_id: number;
  confirmed_at: string;
  created_at: string;
  child_name?: string;
  student_no?: string;
  trip_type?: "morning" | "evening";
  commute_status?: string;
  parent_name?: string;
  parent_phone?: string;
  school_name?: string;
  class_name?: string;
}

export type EmergencyContactStatus = "pending" | "acknowledged" | "resolved";

export type EmergencyContactLogAction =
  | "initiated"
  | "acknowledged"
  | "resolved"
  | "noted";

export interface EmergencyContact {
  id: number;
  child_id: number;
  parent_id: number;
  commute_record_id: number | null;
  reason: string;
  status: EmergencyContactStatus;
  initiated_at: string;
  updated_at: string;
  child_name?: string;
  student_no?: string;
  gender?: "male" | "female";
  school_name?: string;
  class_name?: string;
  parent_name?: string;
  parent_phone?: string;
  teacher_id?: number;
  teacher_name?: string;
  teacher_phone?: string;
}

export interface EmergencyContactLog {
  id: number;
  emergency_contact_id: number;
  user_id: number;
  user_name: string;
  user_role: "parent" | "teacher" | "dispatcher";
  action: EmergencyContactLogAction;
  note?: string;
  created_at: string;
}
