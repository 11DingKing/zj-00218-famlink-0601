import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import * as api from "../../api";
import { useSocket } from "../../context/SocketContext";
import {
  Child,
  ChildRoute,
  CommuteRecord,
  BusLocation,
  ArrivalReceipt,
  EmergencyContact,
} from "../../types";
import StatusBadge from "../../components/StatusBadge";
import {
  formatTime,
  formatDate,
  formatDateShort,
  formatDateTime,
  tripTypeText,
  emergencyStatusText,
  emergencyStatusColor,
} from "../../utils/status";
import dayjs from "dayjs";

export default function ParentChildDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [child, setChild] = useState<Child | null>(null);
  const [routes, setRoutes] = useState<ChildRoute[]>([]);
  const [todayRecords, setTodayRecords] = useState<CommuteRecord[]>([]);
  const [weekRecords, setWeekRecords] = useState<CommuteRecord[]>([]);
  const [busLocations, setBusLocations] = useState<Record<number, BusLocation>>(
    {},
  );
  const [selectedDate, setSelectedDate] = useState(
    dayjs().format("YYYY-MM-DD"),
  );
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [emergencyReason, setEmergencyReason] = useState("");
  const [emergencyCommuteRecordId, setEmergencyCommuteRecordId] = useState<
    number | null
  >(null);
  const [receipts, setReceipts] = useState<ArrivalReceipt[]>([]);
  const [emergencyContacts, setEmergencyContacts] = useState<
    EmergencyContact[]
  >([]);
  const [submittingReceipt, setSubmittingReceipt] = useState<number | null>(
    null,
  );
  const [submittingEmergency, setSubmittingEmergency] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    date: dayjs().format("YYYY-MM-DD"),
    reason: "",
    tripType: "all" as "morning" | "evening" | "all",
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const {
    busLocations: realtimeLocations,
    subscribeBus,
    unsubscribeBus,
  } = useSocket();

  const childId = parseInt(id || "0");
  const [accessDenied, setAccessDenied] = useState(false);

  useEffect(() => {
    verifyAccess();
  }, [id]);

  async function verifyAccess() {
    try {
      const childrenRes = await api.getChildren();
      const myChildIds = childrenRes.children.map((c) => c.id);
      if (!myChildIds.includes(childId)) {
        setAccessDenied(true);
      }
    } catch {
      setAccessDenied(true);
    }
  }

  useEffect(() => {
    if (accessDenied) return;
    loadData();
    return () => {
      routes.forEach((r) => unsubscribeBus(r.route_id));
    };
  }, [id, selectedDate, accessDenied]);

  useEffect(() => {
    routes.forEach((r) => {
      subscribeBus(r.route_id);
    });
    routes.forEach((r) => {
      const bus = routes.find((rt) => rt.route_id === r.route_id);
      if (bus && realtimeLocations[r.route_id]) {
        setBusLocations((prev) => ({
          ...prev,
          [r.route_id]: realtimeLocations[r.route_id],
        }));
      }
    });
  }, [realtimeLocations, routes]);

  async function loadData() {
    try {
      const [detailRes, todayRes, weekRes, receiptsRes, emergencyRes] =
        await Promise.all([
          api.getChildDetail(childId),
          api.getTodayCommute(childId, selectedDate),
          api.getWeekCommute(childId),
          api.getChildReceipts(childId, selectedDate),
          api.getParentEmergencyContacts(),
        ]);
      setChild(detailRes.child);
      setRoutes(detailRes.routes);
      setTodayRecords(todayRes.records);
      setWeekRecords(weekRes.records);
      setReceipts(receiptsRes.receipts);
      setEmergencyContacts(
        emergencyRes.contacts.filter((c) => c.child_id === childId),
      );

      const locations: Record<number, BusLocation> = {};
      for (const route of detailRes.routes) {
        try {
          const locRes = await api.getBusLocation(route.route_id);
          if (locRes.location) {
            locations[route.route_id] = locRes.location;
          }
        } catch (e) {}
      }
      setBusLocations(locations);
    } catch (err: any) {
      if (err.response?.status === 403) {
        setAccessDenied(true);
        return;
      }
      console.error("加载数据失败:", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitReceipt(record: CommuteRecord) {
    setSubmittingReceipt(record.id);
    try {
      await api.submitArrivalReceipt(record.id, childId);
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.error || "提交回执失败");
    } finally {
      setSubmittingReceipt(null);
    }
  }

  function handleOpenEmergency(recordId?: number) {
    setEmergencyCommuteRecordId(recordId || null);
    setEmergencyReason("");
    setShowEmergencyModal(true);
  }

  async function handleSubmitEmergency() {
    if (!emergencyReason.trim()) {
      alert("请说明紧急联系原因");
      return;
    }
    setSubmittingEmergency(true);
    try {
      await api.initiateEmergencyContact(
        childId,
        emergencyReason.trim(),
        emergencyCommuteRecordId || undefined,
      );
      setShowEmergencyModal(false);
      setEmergencyReason("");
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.error || "发起紧急联系失败");
    } finally {
      setSubmittingEmergency(false);
    }
  }

  async function handleSubmitLeave() {
    if (!leaveForm.date || !leaveForm.tripType) {
      alert("请填写完整信息");
      return;
    }

    setSubmitting(true);
    try {
      await api.requestLeave(
        childId,
        leaveForm.date,
        leaveForm.reason,
        leaveForm.tripType,
      );
      setShowLeaveModal(false);
      setLeaveForm({
        date: dayjs().format("YYYY-MM-DD"),
        reason: "",
        tripType: "all",
      });
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.error || "请假失败");
    } finally {
      setSubmitting(false);
    }
  }

  if (accessDenied) {
    return (
      <div className="text-center py-12">
        <div className="text-5xl mb-4">🚫</div>
        <p className="text-gray-700 font-medium">无权访问该孩子信息</p>
        <p className="text-sm text-gray-500 mt-1">您只能查看自己孩子的信息</p>
        <button
          onClick={() => navigate("/parent")}
          className="mt-4 text-primary-500 hover:underline"
        >
          返回首页
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  if (!child) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">孩子信息不存在</p>
        <button
          onClick={() => navigate("/parent")}
          className="mt-4 text-primary-500 hover:underline"
        >
          返回首页
        </button>
      </div>
    );
  }

  const morningRoute = routes.find((r) => r.trip_type === "morning");
  const eveningRoute = routes.find((r) => r.trip_type === "evening");
  const morningRecord = todayRecords.find((r) => r.trip_type === "morning");
  const eveningRecord = todayRecords.find((r) => r.trip_type === "evening");

  const weekDates = [...new Set(weekRecords.map((r) => r.date))]
    .sort()
    .reverse();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate("/parent")}
          className="flex items-center gap-2 text-gray-500 hover:text-primary-500 transition-colors"
        >
          <span>←</span> 返回
        </button>
        <div className="flex gap-3">
          <button
            onClick={() => handleOpenEmergency()}
            className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-xl transition-colors flex items-center gap-2"
          >
            <span>🚨</span> 紧急联系
          </button>
          <button
            onClick={() => setShowLeaveModal(true)}
            className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl transition-colors flex items-center gap-2"
          >
            <span>📝</span> 申请请假
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 bg-gradient-to-br from-primary-100 to-primary-200 rounded-2xl flex items-center justify-center text-4xl">
            {child.gender === "male" ? "👦" : "👧"}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{child.name}</h1>
            <p className="text-gray-500">
              {child.school_name} · {child.class_name} · 学号 {child.student_no}
            </p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {morningRoute && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <span>🌅</span> 上学线路
            </h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <span className="text-gray-500">线路</span>
                <span className="font-medium">{morningRoute.route_name}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <span className="text-gray-500">车牌号</span>
                <span className="font-medium font-mono">
                  {morningRoute.plate_no}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <span className="text-gray-500">司机</span>
                <span className="font-medium">
                  {morningRoute.driver_name} ({morningRoute.driver_phone})
                </span>
              </div>
              <div className="p-3 bg-gray-50 rounded-xl">
                <p className="text-gray-500 text-sm mb-1">线路描述</p>
                <p className="text-gray-700">
                  {morningRoute.route_description}
                </p>
              </div>

              {morningRecord && (
                <div className="p-4 bg-primary-50 rounded-xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-500">当前状态</span>
                    <StatusBadge status={morningRecord.status} />
                  </div>
                  <div className="text-sm text-gray-600 space-y-1">
                    {morningRecord.board_time && (
                      <p>上车时间: {formatTime(morningRecord.board_time)}</p>
                    )}
                    {morningRecord.arrive_time && (
                      <p>到校时间: {formatTime(morningRecord.arrive_time)}</p>
                    )}
                  </div>
                  {morningRecord.status === "arrived" &&
                    !receipts.find(
                      (r) => r.commute_record_id === morningRecord.id,
                    ) && (
                      <button
                        onClick={() => handleSubmitReceipt(morningRecord)}
                        disabled={submittingReceipt === morningRecord.id}
                        className="mt-3 w-full py-2 bg-green-500 hover:bg-green-600 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
                      >
                        <span>✓</span>
                        {submittingReceipt === morningRecord.id
                          ? "提交中..."
                          : "确认收到通知"}
                      </button>
                    )}
                  {morningRecord.status === "arrived" &&
                    receipts.find(
                      (r) => r.commute_record_id === morningRecord.id,
                    ) && (
                      <div className="mt-3 p-2 bg-green-100 rounded-lg text-center">
                        <span className="text-green-700 text-sm font-medium">
                          ✓ 已确认收到 (
                          {formatDateTime(
                            receipts.find(
                              (r) => r.commute_record_id === morningRecord.id,
                            )!.confirmed_at,
                          )}
                          )
                        </span>
                      </div>
                    )}
                  {(morningRecord.status === "absent" ||
                    morningRecord.status === "pending") && (
                    <button
                      onClick={() => handleOpenEmergency(morningRecord.id)}
                      className="mt-3 w-full py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
                    >
                      <span>🚨</span> 异常缺勤，发起紧急联系
                    </button>
                  )}
                </div>
              )}

              {busLocations[morningRoute.route_id] && (
                <div className="bus-map h-40 flex items-center justify-center">
                  <div className="text-center z-10">
                    <div className="text-4xl mb-2 bus-pulse">🚌</div>
                    <p className="text-sm text-gray-600">
                      {busLocations[morningRoute.route_id].latitude.toFixed(4)},{" "}
                      {busLocations[morningRoute.route_id].longitude.toFixed(4)}
                    </p>
                    <p className="text-xs text-gray-400">位置每30秒更新一次</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {eveningRoute && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <span>🌆</span> 放学线路
            </h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <span className="text-gray-500">线路</span>
                <span className="font-medium">{eveningRoute.route_name}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <span className="text-gray-500">车牌号</span>
                <span className="font-medium font-mono">
                  {eveningRoute.plate_no}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <span className="text-gray-500">司机</span>
                <span className="font-medium">
                  {eveningRoute.driver_name} ({eveningRoute.driver_phone})
                </span>
              </div>
              <div className="p-3 bg-gray-50 rounded-xl">
                <p className="text-gray-500 text-sm mb-1">线路描述</p>
                <p className="text-gray-700">
                  {eveningRoute.route_description}
                </p>
              </div>

              {eveningRecord && (
                <div className="p-4 bg-purple-50 rounded-xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-500">当前状态</span>
                    <StatusBadge status={eveningRecord.status} />
                  </div>
                  <div className="text-sm text-gray-600 space-y-1">
                    {eveningRecord.leave_time && (
                      <p>离校时间: {formatTime(eveningRecord.leave_time)}</p>
                    )}
                    {eveningRecord.return_home_time && (
                      <p>
                        到家时间: {formatTime(eveningRecord.return_home_time)}
                      </p>
                    )}
                  </div>
                  {eveningRecord.status === "returned_home" &&
                    !receipts.find(
                      (r) => r.commute_record_id === eveningRecord.id,
                    ) && (
                      <button
                        onClick={() => handleSubmitReceipt(eveningRecord)}
                        disabled={submittingReceipt === eveningRecord.id}
                        className="mt-3 w-full py-2 bg-green-500 hover:bg-green-600 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
                      >
                        <span>✓</span>
                        {submittingReceipt === eveningRecord.id
                          ? "提交中..."
                          : "确认收到通知"}
                      </button>
                    )}
                  {eveningRecord.status === "returned_home" &&
                    receipts.find(
                      (r) => r.commute_record_id === eveningRecord.id,
                    ) && (
                      <div className="mt-3 p-2 bg-green-100 rounded-lg text-center">
                        <span className="text-green-700 text-sm font-medium">
                          ✓ 已确认收到 (
                          {formatDateTime(
                            receipts.find(
                              (r) => r.commute_record_id === eveningRecord.id,
                            )!.confirmed_at,
                          )}
                          )
                        </span>
                      </div>
                    )}
                  {(eveningRecord.status === "absent" ||
                    eveningRecord.status === "pending") && (
                    <button
                      onClick={() => handleOpenEmergency(eveningRecord.id)}
                      className="mt-3 w-full py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
                    >
                      <span>🚨</span> 异常缺勤，发起紧急联系
                    </button>
                  )}
                </div>
              )}

              {busLocations[eveningRoute.route_id] && (
                <div className="bus-map h-40 flex items-center justify-center">
                  <div className="text-center z-10">
                    <div className="text-4xl mb-2 bus-pulse">🚌</div>
                    <p className="text-sm text-gray-600">
                      {busLocations[eveningRoute.route_id].latitude.toFixed(4)},{" "}
                      {busLocations[eveningRoute.route_id].longitude.toFixed(4)}
                    </p>
                    <p className="text-xs text-gray-400">位置每30秒更新一次</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <span>📅</span> 近一周记录
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-sm text-gray-500 border-b border-gray-100">
                <th className="pb-3 font-medium">日期</th>
                <th className="pb-3 font-medium">时段</th>
                <th className="pb-3 font-medium">线路</th>
                <th className="pb-3 font-medium">状态</th>
                <th className="pb-3 font-medium">上车/离校</th>
                <th className="pb-3 font-medium">到校/到家</th>
              </tr>
            </thead>
            <tbody>
              {weekDates.map((date) => {
                const dayRecords = weekRecords.filter((r) => r.date === date);
                return dayRecords.map((record, idx) => (
                  <tr
                    key={`${date}-${record.trip_type}`}
                    className="border-b border-gray-50 hover:bg-gray-50"
                  >
                    {idx === 0 && (
                      <td
                        className="py-3 font-medium"
                        rowSpan={dayRecords.length}
                      >
                        {formatDateShort(date)}
                      </td>
                    )}
                    <td className="py-3">
                      <span
                        className={
                          record.trip_type === "morning"
                            ? "text-orange-500"
                            : "text-purple-500"
                        }
                      >
                        {tripTypeText[record.trip_type]}
                      </span>
                    </td>
                    <td className="py-3 text-gray-600">{record.route_name}</td>
                    <td className="py-3">
                      <StatusBadge status={record.status} size="sm" />
                    </td>
                    <td className="py-3 text-gray-600">
                      {formatTime(
                        record.trip_type === "morning"
                          ? record.board_time
                          : record.leave_time,
                      )}
                    </td>
                    <td className="py-3 text-gray-600">
                      {formatTime(
                        record.trip_type === "morning"
                          ? record.arrive_time
                          : record.return_home_time,
                      )}
                    </td>
                  </tr>
                ));
              })}
            </tbody>
          </table>
        </div>
      </div>

      {receipts.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <span>✅</span> 确认回执记录
          </h2>
          <div className="space-y-2">
            {receipts.map((receipt) => (
              <div
                key={receipt.id}
                className="flex items-center justify-between p-3 bg-green-50 rounded-xl"
              >
                <div className="flex items-center gap-3">
                  <span className="text-green-600 text-lg">✓</span>
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {tripTypeText[
                        receipt.trip_type as "morning" | "evening" | "all"
                      ] || receipt.trip_type}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatDateTime(receipt.confirmed_at)}
                    </p>
                  </div>
                </div>
                <span className="text-xs text-green-600 bg-green-100 px-2 py-1 rounded-full">
                  已确认
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {emergencyContacts.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <span>🚨</span> 紧急联系记录
          </h2>
          <div className="space-y-3">
            {emergencyContacts.map((contact) => (
              <div
                key={contact.id}
                className="p-4 bg-red-50 rounded-xl border border-red-100"
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {contact.reason}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      发起时间: {formatDateTime(contact.initiated_at)}
                    </p>
                  </div>
                  <span
                    className={`text-xs px-2 py-1 rounded-full ${emergencyStatusColor[contact.status]}`}
                  >
                    {emergencyStatusText[contact.status]}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showLeaveModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md fade-in">
            <h3 className="text-xl font-bold text-gray-900 mb-4">申请请假</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  请假日期
                </label>
                <input
                  type="date"
                  value={leaveForm.date}
                  onChange={(e) =>
                    setLeaveForm({ ...leaveForm, date: e.target.value })
                  }
                  min={dayjs().format("YYYY-MM-DD")}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  请假时段
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["all", "morning", "evening"] as const).map((type) => (
                    <button
                      key={type}
                      onClick={() =>
                        setLeaveForm({ ...leaveForm, tripType: type })
                      }
                      className={`py-2 rounded-xl transition-all ${
                        leaveForm.tripType === type
                          ? "bg-primary-500 text-white"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      {tripTypeText[type]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  请假原因
                </label>
                <textarea
                  value={leaveForm.reason}
                  onChange={(e) =>
                    setLeaveForm({ ...leaveForm, reason: e.target.value })
                  }
                  placeholder="请输入请假原因"
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowLeaveModal(false)}
                className="flex-1 py-2 border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleSubmitLeave}
                disabled={submitting}
                className="flex-1 py-2 bg-orange-500 text-white rounded-xl hover:bg-orange-600 transition-colors disabled:opacity-50"
              >
                {submitting ? "提交中..." : "提交申请"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEmergencyModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md fade-in">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center text-2xl">
                🚨
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900">
                  发起紧急联系
                </h3>
                <p className="text-sm text-gray-500">
                  将同时通知孩子的老师和调度人员
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  紧急原因 <span className="text-red-500">*</span>
                </label>
                <div className="space-y-2 mb-3">
                  {[
                    "孩子未按时到校，情况异常",
                    "联系不上孩子，很担心",
                    "其他紧急情况",
                  ].map((reason) => (
                    <button
                      key={reason}
                      onClick={() => setEmergencyReason(reason)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                        emergencyReason === reason
                          ? "bg-red-50 border border-red-300 text-red-700"
                          : "bg-gray-50 hover:bg-gray-100 text-gray-700"
                      }`}
                    >
                      {reason}
                    </button>
                  ))}
                </div>
                <textarea
                  value={emergencyReason}
                  onChange={(e) => setEmergencyReason(e.target.value)}
                  placeholder="请详细描述紧急情况..."
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none"
                />
              </div>
              <div className="p-3 bg-yellow-50 rounded-xl">
                <p className="text-sm text-yellow-800">
                  ⚠️ 提交后，老师和调度员将立即收到通知，请保持电话畅通。
                </p>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowEmergencyModal(false)}
                className="flex-1 py-2 border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleSubmitEmergency}
                disabled={submittingEmergency || !emergencyReason.trim()}
                className="flex-1 py-2 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-colors disabled:opacity-50"
              >
                {submittingEmergency ? "提交中..." : "确认发起"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
