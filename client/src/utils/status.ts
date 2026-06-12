import {
  CommuteStatus,
  NotificationType,
  EmergencyContactStatus,
  EmergencyContactLogAction,
} from "../types";

export const statusText: Record<CommuteStatus, string> = {
  pending: "待出发",
  on_bus: "已上车",
  arrived: "已到校",
  left_school: "已离校",
  on_return: "返程中",
  returned_home: "已到家",
  absent: "缺勤",
  leave: "请假",
};

export const statusColor: Record<CommuteStatus, string> = {
  pending: "bg-gray-100 text-gray-700",
  on_bus: "bg-blue-100 text-blue-700",
  arrived: "bg-green-100 text-green-700",
  left_school: "bg-yellow-100 text-yellow-700",
  on_return: "bg-purple-100 text-purple-700",
  returned_home: "bg-emerald-100 text-emerald-700",
  absent: "bg-red-100 text-red-700",
  leave: "bg-orange-100 text-orange-700",
};

export const statusIcon: Record<CommuteStatus, string> = {
  pending: "⏳",
  on_bus: "🚌",
  arrived: "🏫",
  left_school: "🚶",
  on_return: "🚌",
  returned_home: "🏠",
  absent: "❌",
  leave: "📝",
};

export const notificationTypeText: Record<NotificationType, string> = {
  delay: "晚点通知",
  suspension: "停运通知",
  route_change: "线路调整",
  general: "普通通知",
};

export const notificationTypeColor: Record<NotificationType, string> = {
  delay: "bg-yellow-100 text-yellow-800 border-yellow-300",
  suspension: "bg-red-100 text-red-800 border-red-300",
  route_change: "bg-blue-100 text-blue-800 border-blue-300",
  general: "bg-gray-100 text-gray-800 border-gray-300",
};

export const tripTypeText: Record<"morning" | "evening" | "all", string> = {
  morning: "上学",
  evening: "放学",
  all: "全天",
};

export const emergencyStatusText: Record<EmergencyContactStatus, string> = {
  pending: "待处理",
  acknowledged: "已接收",
  resolved: "已处理",
};

export const emergencyStatusColor: Record<EmergencyContactStatus, string> = {
  pending: "bg-red-100 text-red-700",
  acknowledged: "bg-yellow-100 text-yellow-700",
  resolved: "bg-green-100 text-green-700",
};

export const emergencyActionText: Record<EmergencyContactLogAction, string> = {
  initiated: "发起紧急联系",
  acknowledged: "已接收",
  resolved: "处理完成",
  noted: "备注",
};

export const userRoleText: Record<"parent" | "teacher" | "dispatcher", string> =
  {
    parent: "家长",
    teacher: "老师",
    dispatcher: "调度",
  };

export function formatTime(timeStr?: string): string {
  if (!timeStr) return "-";
  const date = new Date(timeStr);
  return date.toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });
}

export function formatDateShort(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" });
}

export function formatDateTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
