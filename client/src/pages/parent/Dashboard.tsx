import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import * as api from "../../api";
import { useSocket } from "../../context/SocketContext";
import { Child, CommuteRecord, Notification } from "../../types";
import StatusBadge from "../../components/StatusBadge";
import {
  formatTime,
  formatDate,
  formatDateShort,
  notificationTypeText,
  notificationTypeColor,
} from "../../utils/status";
import dayjs from "dayjs";

export default function ParentDashboard() {
  const [children, setChildren] = useState<Child[]>([]);
  const [commuteRecords, setCommuteRecords] = useState<
    Record<number, CommuteRecord[]>
  >({});
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { busLocations } = useSocket();

  const today = dayjs().format("YYYY-MM-DD");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    // #region debug-point H3:loaddata-start
    fetch("http://127.0.0.1:7777/event", {
      method: "POST",
      body: JSON.stringify({
        sessionId: "parent-auth-crash",
        runId: "post-fix",
        hypothesisId: "H3",
        location: "pages/parent/Dashboard.tsx:24",
        msg: "[DEBUG] ParentDashboard loadData started",
        data: { ts: Date.now() },
        ts: Date.now(),
      }),
    }).catch(() => {});
    // #endregion
    const totalStartTime = Date.now();
    try {
      const [childrenRes, notificationsRes] = await Promise.all([
        api.getChildren(),
        api.getParentNotifications(),
      ]);
      setChildren(childrenRes.children);
      setNotifications(notificationsRes.notifications);

      const recordsMap: Record<number, CommuteRecord[]> = {};
      const childCount = childrenRes.children.length;
      // #region debug-point H3:loaddata-before-loop
      fetch("http://127.0.0.1:7777/event", {
        method: "POST",
        body: JSON.stringify({
          sessionId: "parent-auth-crash",
          runId: "post-fix",
          hypothesisId: "H3",
          location: "pages/parent/Dashboard.tsx:34",
          msg: "[DEBUG] ParentDashboard starting parallel requests",
          data: { childCount, note: "Fixed: using Promise.all for parallel requests" },
          ts: Date.now(),
        }),
      }).catch(() => {});
      // #endregion
      const commutePromises = childrenRes.children.map(async (child) => {
        const startTime = Date.now();
        const recordsRes = await api.getTodayCommute(child.id);
        // #region debug-point H3:loaddata-each-request
        fetch("http://127.0.0.1:7777/event", {
          method: "POST",
          body: JSON.stringify({
            sessionId: "parent-auth-crash",
            runId: "post-fix",
            hypothesisId: "H3",
            location: "pages/parent/Dashboard.tsx:36",
            msg: "[DEBUG] ParentDashboard parallel request completed",
            data: {
              childId: child.id,
              duration: Date.now() - startTime,
              recordCount: recordsRes.records.length,
            },
            ts: Date.now(),
          }),
        }).catch(() => {});
        // #endregion
        return { childId: child.id, records: recordsRes.records };
      });
      const results = await Promise.all(commutePromises);
      for (const result of results) {
        recordsMap[result.childId] = result.records;
      }
      setCommuteRecords(recordsMap);
      // #region debug-point H3:loaddata-success
      fetch("http://127.0.0.1:7777/event", {
        method: "POST",
        body: JSON.stringify({
          sessionId: "parent-auth-crash",
          runId: "post-fix",
          hypothesisId: "H3",
          location: "pages/parent/Dashboard.tsx:40",
          msg: "[DEBUG] ParentDashboard loadData success",
          data: { totalDuration: Date.now() - totalStartTime, childCount },
          ts: Date.now(),
        }),
      }).catch(() => {});
      // #endregion
    } catch (err: any) {
      // #region debug-point H3:loaddata-error
      fetch("http://127.0.0.1:7777/event", {
        method: "POST",
        body: JSON.stringify({
          sessionId: "parent-auth-crash",
          runId: "post-fix",
          hypothesisId: "H3",
          location: "pages/parent/Dashboard.tsx:43",
          msg: "[DEBUG] ParentDashboard loadData error",
          data: { error: err?.message, status: err?.response?.status },
          ts: Date.now(),
        }),
      }).catch(() => {});
      // #endregion
      console.error("加载数据失败:", err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">早上好，家长</h1>
        <p className="text-gray-500 mt-1">{formatDate(today)}</p>
      </div>

      {notifications.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <span>📢</span> 最新通知
          </h2>
          <div className="space-y-2 max-h-48 overflow-auto scrollbar-thin">
            {notifications.slice(0, 3).map((n) => (
              <div
                key={n.id}
                className={`p-4 rounded-xl border ${notificationTypeColor[n.type]} fade-in`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium px-2 py-0.5 bg-white/50 rounded-full">
                        {notificationTypeText[n.type]}
                      </span>
                      <span className="text-xs text-gray-500">
                        {formatDateShort(n.created_at)}
                      </span>
                    </div>
                    <p className="font-medium mt-1">{n.title}</p>
                    <p className="text-sm mt-1 opacity-80">{n.content}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <span>👨‍👩‍👧‍👦</span> 我的孩子
        </h2>
        <div className="grid gap-4 lg:grid-cols-2">
          {children.map((child) => {
            const records = commuteRecords[child.id] || [];
            const morningRecord = records.find(
              (r) => r.trip_type === "morning",
            );
            const eveningRecord = records.find(
              (r) => r.trip_type === "evening",
            );

            return (
              <div
                key={child.id}
                onClick={() => navigate(`/parent/child/${child.id}`)}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 cursor-pointer hover:shadow-md transition-all group"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-gradient-to-br from-primary-100 to-primary-200 rounded-2xl flex items-center justify-center text-2xl">
                      {child.gender === "male" ? "👦" : "👧"}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-900 group-hover:text-primary-600 transition-colors">
                        {child.name}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {child.school_name} · {child.class_name}
                      </p>
                    </div>
                  </div>
                  <span className="text-primary-500 group-hover:translate-x-1 transition-transform">
                    →
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-500 mb-2">🌅 上学</p>
                    {morningRecord ? (
                      <div className="space-y-2">
                        <StatusBadge status={morningRecord.status} size="sm" />
                        <div className="text-xs text-gray-600">
                          {morningRecord.board_time && (
                            <p>上车: {formatTime(morningRecord.board_time)}</p>
                          )}
                          {morningRecord.arrive_time && (
                            <p>到校: {formatTime(morningRecord.arrive_time)}</p>
                          )}
                        </div>
                      </div>
                    ) : (
                      <StatusBadge status="pending" size="sm" />
                    )}
                  </div>

                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-500 mb-2">🌆 放学</p>
                    {eveningRecord ? (
                      <div className="space-y-2">
                        <StatusBadge status={eveningRecord.status} size="sm" />
                        <div className="text-xs text-gray-600">
                          {eveningRecord.leave_time && (
                            <p>离校: {formatTime(eveningRecord.leave_time)}</p>
                          )}
                          {eveningRecord.return_home_time && (
                            <p>
                              到家: {formatTime(eveningRecord.return_home_time)}
                            </p>
                          )}
                        </div>
                      </div>
                    ) : (
                      <StatusBadge status="pending" size="sm" />
                    )}
                  </div>
                </div>

                {morningRecord && busLocations[morningRecord.bus_id] && (
                  <div className="mt-4 flex items-center gap-2 text-sm text-primary-600">
                    <span className="w-2 h-2 bg-primary-500 rounded-full bus-pulse"></span>
                    <span>🚌 {morningRecord.plate_no} 位置实时更新中</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
