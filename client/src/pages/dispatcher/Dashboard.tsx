import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSocket } from "../../context/SocketContext";
import * as api from "../../api";
import {
  SystemSummary,
  ArrivalReceipt,
  EmergencyContact,
  EmergencyContactLog,
} from "../../types";
import {
  formatDate,
  formatDateTime,
  emergencyStatusText,
  emergencyStatusColor,
  emergencyActionText,
  userRoleText,
  tripTypeText,
} from "../../utils/status";
import dayjs from "dayjs";
import StatusBadge from "../../components/StatusBadge";

export default function DispatcherDashboard() {
  const [summary, setSummary] = useState<SystemSummary | null>(null);
  const [selectedDate, setSelectedDate] = useState(
    dayjs().format("YYYY-MM-DD"),
  );
  const [loading, setLoading] = useState(true);
  const [receipts, setReceipts] = useState<ArrivalReceipt[]>([]);
  const [emergencyContacts, setEmergencyContacts] = useState<
    EmergencyContact[]
  >([]);
  const [emergencyFilter, setEmergencyFilter] = useState<
    "all" | "pending" | "acknowledged" | "resolved"
  >("all");
  const [activeTab, setActiveTab] = useState<
    "overview" | "receipts" | "emergency"
  >("overview");
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [selectedEmergency, setSelectedEmergency] =
    useState<EmergencyContact | null>(null);
  const [emergencyLogs, setEmergencyLogs] = useState<EmergencyContactLog[]>([]);
  const [emergencyNote, setEmergencyNote] = useState("");
  const [processingAction, setProcessingAction] = useState(false);
  const navigate = useNavigate();
  const { emergencyContacts: realtimeEmergency } = useSocket();

  useEffect(() => {
    loadData();
  }, [selectedDate]);

  useEffect(() => {
    if (realtimeEmergency.length > 0) {
      loadEmergencyContacts();
    }
  }, [realtimeEmergency]);

  async function loadData() {
    try {
      const [summaryRes, receiptsRes] = await Promise.all([
        api.getSystemSummary(selectedDate),
        api.getDispatcherReceipts(selectedDate),
      ]);
      setSummary(summaryRes.summary);
      setReceipts(receiptsRes.receipts);
      await loadEmergencyContacts();
    } catch (err) {
      console.error("加载数据失败:", err);
    } finally {
      setLoading(false);
    }
  }

  async function loadEmergencyContacts() {
    try {
      const res = await api.getDispatcherEmergencyContacts(
        emergencyFilter === "all" ? undefined : emergencyFilter,
      );
      setEmergencyContacts(res.contacts);
    } catch (err) {
      console.error("加载紧急联系失败:", err);
    }
  }

  async function handleOpenEmergency(contact: EmergencyContact) {
    setSelectedEmergency(contact);
    setEmergencyNote("");
    try {
      const res = await api.getEmergencyContactDetail(contact.id, "dispatcher");
      setEmergencyLogs(res.logs);
    } catch (err) {
      console.error("加载紧急联系详情失败:", err);
    }
    setShowEmergencyModal(true);
  }

  async function handleAcknowledgeEmergency() {
    if (!selectedEmergency) return;
    setProcessingAction(true);
    try {
      await api.acknowledgeEmergencyContactDispatcher(
        selectedEmergency.id,
        emergencyNote || undefined,
      );
      await loadEmergencyContacts();
      await handleOpenEmergency(selectedEmergency);
    } catch (err: any) {
      alert(err.response?.data?.error || "操作失败");
    } finally {
      setProcessingAction(false);
    }
  }

  async function handleResolveEmergency() {
    if (!selectedEmergency) return;
    setProcessingAction(true);
    try {
      await api.resolveEmergencyContactDispatcher(
        selectedEmergency.id,
        emergencyNote || undefined,
      );
      setShowEmergencyModal(false);
      await loadEmergencyContacts();
    } catch (err: any) {
      alert(err.response?.data?.error || "操作失败");
    } finally {
      setProcessingAction(false);
    }
  }

  const pendingEmergencyCount = emergencyContacts.filter(
    (c) => c.status === "pending",
  ).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">数据汇总</h1>
          <p className="text-gray-500 mt-1">{formatDate(selectedDate)}</p>
        </div>
        <div className="flex gap-3">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
          <button
            onClick={() => navigate("/dispatcher/notifications")}
            className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl transition-colors flex items-center gap-2"
          >
            <span>📢</span> 发布通知
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
        <div className="p-4 border-b border-gray-100">
          <div className="flex gap-2 overflow-x-auto">
            {[
              { key: "overview", label: "总体概览", icon: "📊" },
              {
                key: "receipts",
                label: `家长回执 (${receipts.length})`,
                icon: "✅",
              },
              {
                key: "emergency",
                label: `紧急联系`,
                icon: "🚨",
                badge: pendingEmergencyCount,
              },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all flex items-center gap-2 ${
                  activeTab === tab.key
                    ? "bg-primary-500 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                <span>{tab.icon}</span>
                {tab.label}
                {tab.badge && tab.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-xs ${activeTab === tab.key ? "bg-white/20" : "bg-red-500 text-white"}`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {activeTab === "overview" && summary && (
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
              <div className="bg-gradient-to-br from-primary-500 to-primary-600 rounded-2xl p-4 text-white">
                <p className="text-white/80 text-sm">学校</p>
                <p className="text-2xl font-bold mt-1">
                  {summary.overview.totalSchools}
                </p>
                <p className="text-white/60 text-xs mt-1">所学校</p>
              </div>
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-4 text-white">
                <p className="text-white/80 text-sm">线路</p>
                <p className="text-2xl font-bold mt-1">
                  {summary.overview.totalRoutes}
                </p>
                <p className="text-white/60 text-xs mt-1">条线路</p>
              </div>
              <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-4 text-white">
                <p className="text-white/80 text-sm">车辆</p>
                <p className="text-2xl font-bold mt-1">
                  {summary.overview.totalBuses}
                </p>
                <p className="text-white/60 text-xs mt-1">辆运营</p>
              </div>
              <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-4 text-white">
                <p className="text-white/80 text-sm">学生</p>
                <p className="text-2xl font-bold mt-1">
                  {summary.overview.totalChildren}
                </p>
                <p className="text-white/60 text-xs mt-1">名学生</p>
              </div>
              <div className="bg-gradient-to-br from-teal-500 to-teal-600 rounded-2xl p-4 text-white">
                <p className="text-white/80 text-sm">家长回执</p>
                <p className="text-2xl font-bold mt-1">{receipts.length}</p>
                <p className="text-white/60 text-xs mt-1">份已确认</p>
              </div>
              <div
                className={`rounded-2xl p-4 text-white ${pendingEmergencyCount > 0 ? "bg-gradient-to-br from-red-500 to-red-600" : "bg-gradient-to-br from-gray-400 to-gray-500"}`}
              >
                <p className="text-white/80 text-sm">紧急联系</p>
                <p className="text-2xl font-bold mt-1">
                  {pendingEmergencyCount}
                </p>
                <p className="text-white/60 text-xs mt-1">
                  {pendingEmergencyCount > 0 ? "待处理" : "已处理完"}
                </p>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl p-5 border border-gray-100">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <span>🌅</span> 上学通勤
                </h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">已到校</span>
                    <span className="text-xl font-bold text-green-600">
                      {summary.morningCommute.arrived}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">在途中</span>
                    <span className="text-xl font-bold text-blue-600">
                      {summary.morningCommute.onBus}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">缺勤/请假</span>
                    <span className="text-xl font-bold text-red-600">
                      {summary.morningCommute.absent}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">待出发</span>
                    <span className="text-xl font-bold text-yellow-600">
                      {summary.morningCommute.pending}
                    </span>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <div className="h-3 bg-gray-100 rounded-full overflow-hidden flex">
                    <div
                      className="bg-green-500"
                      style={{
                        width: `${(summary.morningCommute.arrived / summary.overview.totalChildren) * 100}%`,
                      }}
                    />
                    <div
                      className="bg-blue-500"
                      style={{
                        width: `${(summary.morningCommute.onBus / summary.overview.totalChildren) * 100}%`,
                      }}
                    />
                    <div
                      className="bg-red-500"
                      style={{
                        width: `${(summary.morningCommute.absent / summary.overview.totalChildren) * 100}%`,
                      }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-2">
                    到校率{" "}
                    {(
                      (summary.morningCommute.arrived /
                        summary.overview.totalChildren) *
                      100
                    ).toFixed(1)}
                    %
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-gray-100">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <span>🌆</span> 放学通勤
                </h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">已离校/返程中</span>
                    <span className="text-xl font-bold text-purple-600">
                      {summary.eveningCommute.leftSchool}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">请假申请</span>
                    <span className="text-xl font-bold text-orange-600">
                      {summary.leaveRequests}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-gray-100">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <span>🏫</span> 学校汇总
                </h3>
                <div className="space-y-3 max-h-48 overflow-auto scrollbar-thin">
                  {summary.schoolSummaries.map((school) => (
                    <div key={school.id} className="p-3 bg-gray-50 rounded-xl">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-gray-900">
                          {school.name}
                        </span>
                        <span className="text-xs text-gray-500">
                          {school.total_students}人
                        </span>
                      </div>
                      <div className="flex gap-3 text-xs">
                        <span className="text-green-600">
                          ✓ 到校 {school.arrived_students}
                        </span>
                        <span className="text-red-600">
                          ✗ 缺勤 {school.absent_students}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500 rounded-full"
                          style={{
                            width: `${(school.arrived_students / school.total_students) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <span>🚌</span> 线路出乘汇总
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr className="text-left text-sm text-gray-500">
                      <th className="px-4 py-3 font-medium">学校</th>
                      <th className="px-4 py-3 font-medium">线路</th>
                      <th className="px-4 py-3 font-medium">车辆</th>
                      <th className="px-4 py-3 font-medium">司机</th>
                      <th className="px-4 py-3 font-medium">学生数</th>
                      <th className="px-4 py-3 font-medium">已上车</th>
                      <th className="px-4 py-3 font-medium">已到校</th>
                      <th className="px-4 py-3 font-medium">完成率</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {summary.routeSummaries.map((route) => (
                      <tr key={route.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-gray-900">
                          {route.school_name}
                        </td>
                        <td className="px-4 py-3 font-medium">{route.name}</td>
                        <td className="px-4 py-3 text-gray-600 font-mono text-sm">
                          {route.plate_no}
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {route.driver_name}
                        </td>
                        <td className="px-4 py-3 text-gray-600 text-center">
                          {route.total_students}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="text-blue-600 font-medium">
                            {route.on_bus_students}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="text-green-600 font-medium">
                            {route.arrived_students}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden max-w-20">
                              <div
                                className="h-full bg-green-500 rounded-full"
                                style={{
                                  width: `${(route.arrived_students / Math.max(route.total_students, 1)) * 100}%`,
                                }}
                              />
                            </div>
                            <span className="text-sm text-gray-600">
                              {(
                                (route.arrived_students /
                                  Math.max(route.total_students, 1)) *
                                100
                              ).toFixed(0)}
                              %
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === "receipts" && (
          <div className="p-6">
            {receipts.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <p className="text-4xl mb-3">📭</p>
                <p>暂无家长回执记录</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr className="text-left text-sm text-gray-500">
                      <th className="px-4 py-3 font-medium">学校</th>
                      <th className="px-4 py-3 font-medium">学生</th>
                      <th className="px-4 py-3 font-medium">学号</th>
                      <th className="px-4 py-3 font-medium">家长</th>
                      <th className="px-4 py-3 font-medium">联系电话</th>
                      <th className="px-4 py-3 font-medium">类型</th>
                      <th className="px-4 py-3 font-medium">确认时间</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {receipts.map((receipt) => (
                      <tr key={receipt.id} className="hover:bg-green-50/50">
                        <td className="px-4 py-3 text-gray-600 text-sm">
                          {receipt.school_name}
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-900">
                          {receipt.child_name}
                        </td>
                        <td className="px-4 py-3 text-gray-600 font-mono text-sm">
                          {receipt.student_no}
                        </td>
                        <td className="px-4 py-3 text-gray-700">
                          {receipt.parent_name}
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {receipt.parent_phone}
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-xs bg-green-200 text-green-800 px-2 py-1 rounded-full">
                            {
                              tripTypeText[
                                receipt.trip_type as
                                  | "morning"
                                  | "evening"
                                  | "all"
                              ]
                            }
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-600 text-sm">
                          {formatDateTime(receipt.confirmed_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === "emergency" && (
          <div className="p-6 space-y-4">
            <div className="flex gap-2 overflow-x-auto">
              {[
                { key: "all", label: "全部" },
                {
                  key: "pending",
                  label: "待处理",
                  count: pendingEmergencyCount,
                },
                { key: "acknowledged", label: "已接收" },
                { key: "resolved", label: "已解决" },
              ].map((btn) => (
                <button
                  key={btn.key}
                  onClick={() => {
                    setEmergencyFilter(btn.key as any);
                    setTimeout(() => loadEmergencyContacts(), 0);
                  }}
                  className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                    emergencyFilter === btn.key
                      ? "bg-red-500 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {btn.label}
                  {btn.count !== undefined && (
                    <span
                      className={`ml-1 ${emergencyFilter === btn.key ? "text-white/80" : "text-gray-400"}`}
                    >
                      ({btn.count})
                    </span>
                  )}
                </button>
              ))}
            </div>

            {emergencyContacts.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <p className="text-4xl mb-3">✅</p>
                <p>暂无紧急联系</p>
              </div>
            ) : (
              <div className="space-y-3">
                {emergencyContacts.map((contact) => (
                  <div
                    key={contact.id}
                    className={`p-4 rounded-xl border ${
                      contact.status === "pending"
                        ? "bg-red-50 border-red-200"
                        : contact.status === "acknowledged"
                          ? "bg-yellow-50 border-yellow-200"
                          : "bg-gray-50 border-gray-200"
                    }`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center text-lg">
                          {contact.gender === "male" ? "👦" : "👧"}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-medium text-gray-900">
                              {contact.child_name}
                            </p>
                            <span className="text-gray-400 text-sm font-mono">
                              {contact.student_no}
                            </span>
                            <span className="text-xs bg-gray-200 text-gray-700 px-2 py-0.5 rounded">
                              {contact.school_name}
                            </span>
                          </div>
                          <p className="text-sm text-gray-500 mt-0.5">
                            家长: {contact.parent_name} · {contact.parent_phone}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full font-medium whitespace-nowrap ${emergencyStatusColor[contact.status]}`}
                      >
                        {emergencyStatusText[contact.status]}
                      </span>
                    </div>
                    <div className="bg-white/60 p-3 rounded-lg mb-3">
                      <p className="text-sm text-gray-700">{contact.reason}</p>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-500">
                        发起时间: {formatDateTime(contact.initiated_at)}
                      </span>
                      <button
                        onClick={() => handleOpenEmergency(contact)}
                        className="text-sm text-primary-600 hover:text-primary-700 font-medium"
                      >
                        查看详情 →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {showEmergencyModal && selectedEmergency && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg fade-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center text-2xl">
                  🚨
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">
                    紧急联系详情
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">
                    {selectedEmergency.child_name} ·{" "}
                    {selectedEmergency.student_no} ·{" "}
                    {selectedEmergency.school_name}
                  </p>
                </div>
              </div>
              <span
                className={`text-xs px-2.5 py-1 rounded-full font-medium ${emergencyStatusColor[selectedEmergency.status]}`}
              >
                {emergencyStatusText[selectedEmergency.status]}
              </span>
            </div>

            <div className="space-y-4 mb-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 p-3 rounded-xl">
                  <p className="text-xs text-gray-500">家长姓名</p>
                  <p className="font-medium text-gray-900 mt-1">
                    {selectedEmergency.parent_name}
                  </p>
                </div>
                <div className="bg-gray-50 p-3 rounded-xl">
                  <p className="text-xs text-gray-500">联系电话</p>
                  <p className="font-medium text-gray-900 mt-1">
                    {selectedEmergency.parent_phone}
                  </p>
                </div>
              </div>
              <div className="bg-red-50 p-4 rounded-xl border border-red-100">
                <p className="text-xs text-gray-500 mb-1">紧急原因</p>
                <p className="text-gray-800">{selectedEmergency.reason}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">
                  处理留痕
                </p>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {emergencyLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-start gap-2 text-sm"
                    >
                      <span className="text-gray-400 text-xs mt-0.5 whitespace-nowrap">
                        {formatDateTime(log.created_at)}
                      </span>
                      <div>
                        <span className="text-gray-900 font-medium">
                          {userRoleText[log.user_role]} {log.user_name}
                        </span>
                        <span className="text-primary-600 ml-1">
                          {emergencyActionText[log.action]}
                        </span>
                        {log.note && (
                          <p className="text-gray-600 mt-0.5">{log.note}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  处理备注
                </label>
                <textarea
                  value={emergencyNote}
                  onChange={(e) => setEmergencyNote(e.target.value)}
                  placeholder="输入处理备注（可选）..."
                  rows={2}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowEmergencyModal(false)}
                className="flex-1 py-2 border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors"
              >
                关闭
              </button>
              {selectedEmergency.status === "pending" && (
                <button
                  onClick={handleAcknowledgeEmergency}
                  disabled={processingAction}
                  className="flex-1 py-2 bg-yellow-500 text-white rounded-xl hover:bg-yellow-600 transition-colors disabled:opacity-50"
                >
                  {processingAction ? "处理中..." : "确认接收"}
                </button>
              )}
              {selectedEmergency.status !== "resolved" && (
                <button
                  onClick={handleResolveEmergency}
                  disabled={processingAction}
                  className="flex-1 py-2 bg-green-500 text-white rounded-xl hover:bg-green-600 transition-colors disabled:opacity-50"
                >
                  {processingAction ? "处理中..." : "处理完成"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
