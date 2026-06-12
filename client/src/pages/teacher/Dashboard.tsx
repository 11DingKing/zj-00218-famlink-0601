import { useState, useEffect } from "react";
import * as api from "../../api";
import { useSocket } from "../../context/SocketContext";
import {
  ClassStudent,
  DailySummary,
  ArrivalReceipt,
  EmergencyContact,
  EmergencyContactLog,
} from "../../types";
import StatusBadge from "../../components/StatusBadge";
import {
  formatDate,
  formatTime,
  formatDateTime,
  tripTypeText,
  emergencyStatusText,
  emergencyStatusColor,
  emergencyActionText,
  userRoleText,
} from "../../utils/status";
import dayjs from "dayjs";

export default function TeacherDashboard() {
  const [students, setStudents] = useState<ClassStudent[]>([]);
  const [classInfo, setClassInfo] = useState<any>(null);
  const [summary, setSummary] = useState<DailySummary | null>(null);
  const [receipts, setReceipts] = useState<ArrivalReceipt[]>([]);
  const [emergencyContacts, setEmergencyContacts] = useState<
    EmergencyContact[]
  >([]);
  const [selectedDate, setSelectedDate] = useState(
    dayjs().format("YYYY-MM-DD"),
  );
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<
    "all" | "pending" | "on_bus" | "arrived" | "absent"
  >("all");
  const [activeTab, setActiveTab] = useState<
    "students" | "receipts" | "emergency"
  >("students");
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [selectedEmergency, setSelectedEmergency] =
    useState<EmergencyContact | null>(null);
  const [emergencyLogs, setEmergencyLogs] = useState<EmergencyContactLog[]>([]);
  const [emergencyNote, setEmergencyNote] = useState("");
  const [processingAction, setProcessingAction] = useState(false);
  const { emergencyContacts: realtimeEmergency } = useSocket();

  useEffect(() => {
    loadData();
  }, [selectedDate]);

  useEffect(() => {
    if (realtimeEmergency.length > 0 && classInfo) {
      loadEmergencyContacts();
    }
  }, [realtimeEmergency]);

  async function loadData() {
    try {
      const [studentsRes, summaryRes, receiptsRes] = await Promise.all([
        api.getClassStudents(selectedDate),
        api.getTeacherSummary(selectedDate),
        api.getTeacherReceipts(selectedDate),
      ]);
      setStudents(studentsRes.students);
      setClassInfo(studentsRes.class);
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
      const res = await api.getTeacherEmergencyContacts();
      setEmergencyContacts(res.contacts);
    } catch (err) {
      console.error("加载紧急联系失败:", err);
    }
  }

  async function handleConfirmArrival(student: ClassStudent) {
    if (!student.morning_record_id) return;
    try {
      await api.confirmArrival(student.morning_record_id);
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.error || "确认失败");
    }
  }

  async function handleMarkAbsent(student: ClassStudent) {
    if (!confirm(`确认将 ${student.name} 登记为缺勤吗？`)) return;
    try {
      await api.markAbsent(student.id, selectedDate);
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.error || "登记失败");
    }
  }

  async function handleOpenEmergency(contact: EmergencyContact) {
    setSelectedEmergency(contact);
    setEmergencyNote("");
    try {
      const res = await api.getEmergencyContactDetail(contact.id, "teacher");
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
      await api.acknowledgeEmergencyContactTeacher(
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
      await api.resolveEmergencyContactTeacher(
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

  const filteredStudents = students.filter((s) => {
    if (filter === "all") return true;
    if (filter === "absent")
      return s.morning_status === "absent" || s.morning_status === "leave";
    return s.morning_status === filter;
  });

  const filterButtons = [
    { key: "all", label: "全部", count: summary?.total || 0 },
    { key: "pending", label: "待确认", count: summary?.pending || 0 },
    { key: "on_bus", label: "已上车", count: summary?.onBus || 0 },
    { key: "arrived", label: "已到校", count: summary?.arrived || 0 },
    { key: "absent", label: "缺勤/请假", count: summary?.absent || 0 },
  ];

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
          <h1 className="text-2xl font-bold text-gray-900">
            {classInfo?.name || "班级管理"}
          </h1>
          <p className="text-gray-500 mt-1">
            {classInfo?.school_name} · {formatDate(selectedDate)}
          </p>
        </div>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />
      </div>

      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          <div className="bg-white rounded-2xl p-4 border border-gray-100">
            <p className="text-sm text-gray-500">总人数</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">
              {summary.total}
            </p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-gray-100">
            <p className="text-sm text-gray-500">已到校</p>
            <p className="text-2xl font-bold text-green-600 mt-1">
              {summary.arrived}
            </p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-gray-100">
            <p className="text-sm text-gray-500">已上车</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">
              {summary.onBus}
            </p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-gray-100">
            <p className="text-sm text-gray-500">缺勤/请假</p>
            <p className="text-2xl font-bold text-red-600 mt-1">
              {summary.absent}
            </p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-gray-100">
            <p className="text-sm text-gray-500">家长回执</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">
              {receipts.length}
            </p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-gray-100">
            <p className="text-sm text-gray-500">紧急联系</p>
            <p
              className={`text-2xl font-bold mt-1 ${pendingEmergencyCount > 0 ? "text-red-600" : "text-gray-900"}`}
            >
              {pendingEmergencyCount > 0 && (
                <span className="inline-block w-2 h-2 bg-red-500 rounded-full mr-2 animate-pulse"></span>
              )}
              {pendingEmergencyCount}
            </p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
        <div className="p-4 border-b border-gray-100">
          <div className="flex gap-2 overflow-x-auto">
            {[
              { key: "students", label: "学生管理", icon: "👨‍🎓" },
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

        {activeTab === "students" && (
          <>
            <div className="p-4 border-b border-gray-100">
              <div className="flex gap-2 overflow-x-auto">
                {filterButtons.map((btn) => (
                  <button
                    key={btn.key}
                    onClick={() => setFilter(btn.key as any)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                      filter === btn.key
                        ? "bg-primary-500 text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {btn.label}
                    <span
                      className={`ml-1 ${filter === btn.key ? "text-white/80" : "text-gray-400"}`}
                    >
                      ({btn.count})
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr className="text-left text-sm text-gray-500">
                    <th className="px-6 py-4 font-medium">学生</th>
                    <th className="px-6 py-4 font-medium">学号</th>
                    <th className="px-6 py-4 font-medium">上学状态</th>
                    <th className="px-6 py-4 font-medium">上车时间</th>
                    <th className="px-6 py-4 font-medium">到校时间</th>
                    <th className="px-6 py-4 font-medium">放学状态</th>
                    <th className="px-6 py-4 font-medium">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredStudents.map((student) => (
                    <tr
                      key={student.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                            {student.gender === "male" ? "👦" : "👧"}
                          </div>
                          <span className="font-medium text-gray-900">
                            {student.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-600 font-mono text-sm">
                        {student.student_no}
                      </td>
                      <td className="px-6 py-4">
                        {student.morning_status ? (
                          <StatusBadge
                            status={student.morning_status}
                            size="sm"
                          />
                        ) : (
                          <span className="text-gray-400 text-sm">
                            暂无记录
                          </span>
                        )}
                        {student.leave_status === "approved" && (
                          <div className="text-xs text-orange-600 mt-1">
                            请假: {student.leave_reason}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {formatTime(student.morning_board_time)}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {formatTime(student.morning_arrive_time)}
                      </td>
                      <td className="px-6 py-4">
                        {student.evening_status ? (
                          <StatusBadge
                            status={student.evening_status}
                            size="sm"
                          />
                        ) : (
                          <span className="text-gray-400 text-sm">
                            暂无记录
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          {student.morning_status === "on_bus" && (
                            <button
                              onClick={() => handleConfirmArrival(student)}
                              className="px-3 py-1.5 bg-green-500 hover:bg-green-600 text-white text-sm rounded-lg transition-colors"
                            >
                              确认到校
                            </button>
                          )}
                          {!student.morning_status ||
                          student.morning_status === "pending" ? (
                            <button
                              onClick={() => handleMarkAbsent(student)}
                              className="px-3 py-1.5 bg-red-100 hover:bg-red-200 text-red-600 text-sm rounded-lg transition-colors"
                            >
                              登记缺勤
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredStudents.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-6 py-12 text-center text-gray-500"
                      >
                        暂无学生数据
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeTab === "receipts" && (
          <div className="p-6">
            {receipts.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <p className="text-4xl mb-3">📭</p>
                <p>暂无家长回执记录</p>
              </div>
            ) : (
              <div className="space-y-3">
                {receipts.map((receipt) => (
                  <div
                    key={receipt.id}
                    className="flex items-center justify-between p-4 bg-green-50 rounded-xl border border-green-100"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center text-lg">
                        ✓
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {receipt.child_name}
                          <span className="text-gray-400 text-sm ml-2 font-mono">
                            {receipt.student_no}
                          </span>
                        </p>
                        <p className="text-sm text-gray-500 mt-0.5">
                          家长: {receipt.parent_name} · {receipt.parent_phone}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xs bg-green-200 text-green-800 px-2 py-1 rounded-full">
                        {
                          tripTypeText[
                            receipt.trip_type as "morning" | "evening" | "all"
                          ]
                        }
                      </span>
                      <p className="text-sm text-gray-500 mt-1">
                        {formatDateTime(receipt.confirmed_at)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "emergency" && (
          <div className="p-6">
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
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-gray-900">
                              {contact.child_name}
                            </p>
                            <span className="text-gray-400 text-sm font-mono">
                              {contact.student_no}
                            </span>
                          </div>
                          <p className="text-sm text-gray-500 mt-0.5">
                            家长: {contact.parent_name} · {contact.parent_phone}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full font-medium ${emergencyStatusColor[contact.status]}`}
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
                    {selectedEmergency.student_no}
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
