import { useState, useEffect } from 'react';
import * as api from '../../api';
import { ClassStudent, DailySummary } from '../../types';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, formatTime } from '../../utils/status';
import dayjs from 'dayjs';

export default function TeacherDashboard() {
  const [students, setStudents] = useState<ClassStudent[]>([]);
  const [classInfo, setClassInfo] = useState<any>(null);
  const [summary, setSummary] = useState<DailySummary | null>(null);
  const [selectedDate, setSelectedDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'on_bus' | 'arrived' | 'absent'>('all');

  useEffect(() => {
    loadData();
  }, [selectedDate]);

  async function loadData() {
    try {
      const [studentsRes, summaryRes] = await Promise.all([
        api.getClassStudents(selectedDate),
        api.getTeacherSummary(selectedDate)
      ]);
      setStudents(studentsRes.students);
      setClassInfo(studentsRes.class);
      setSummary(summaryRes.summary);
    } catch (err) {
      console.error('加载数据失败:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmArrival(student: ClassStudent) {
    if (!student.morning_record_id) return;
    try {
      await api.confirmArrival(student.morning_record_id);
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.error || '确认失败');
    }
  }

  async function handleMarkAbsent(student: ClassStudent) {
    if (!confirm(`确认将 ${student.name} 登记为缺勤吗？`)) return;
    try {
      await api.markAbsent(student.id, selectedDate);
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.error || '登记失败');
    }
  }

  const filteredStudents = students.filter(s => {
    if (filter === 'all') return true;
    if (filter === 'absent') return s.morning_status === 'absent' || s.morning_status === 'leave';
    return s.morning_status === filter;
  });

  const filterButtons = [
    { key: 'all', label: '全部', count: summary?.total || 0 },
    { key: 'pending', label: '待确认', count: summary?.pending || 0 },
    { key: 'on_bus', label: '已上车', count: summary?.onBus || 0 },
    { key: 'arrived', label: '已到校', count: summary?.arrived || 0 },
    { key: 'absent', label: '缺勤/请假', count: summary?.absent || 0 }
  ];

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
            {classInfo?.name || '班级管理'}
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
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-white rounded-2xl p-4 border border-gray-100">
            <p className="text-sm text-gray-500">总人数</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{summary.total}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-gray-100">
            <p className="text-sm text-gray-500">已到校</p>
            <p className="text-2xl font-bold text-green-600 mt-1">{summary.arrived}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-gray-100">
            <p className="text-sm text-gray-500">已上车</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">{summary.onBus}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-gray-100">
            <p className="text-sm text-gray-500">缺勤/请假</p>
            <p className="text-2xl font-bold text-red-600 mt-1">{summary.absent}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-gray-100">
            <p className="text-sm text-gray-500">待确认</p>
            <p className="text-2xl font-bold text-yellow-600 mt-1">{summary.pending + summary.notOnRecord}</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
        <div className="p-4 border-b border-gray-100">
          <div className="flex gap-2 overflow-x-auto">
            {filterButtons.map((btn) => (
              <button
                key={btn.key}
                onClick={() => setFilter(btn.key as any)}
                className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                  filter === btn.key
                    ? 'bg-primary-500 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {btn.label}
                <span className={`ml-1 ${filter === btn.key ? 'text-white/80' : 'text-gray-400'}`}>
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
                <tr key={student.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                        {student.gender === 'male' ? '👦' : '👧'}
                      </div>
                      <span className="font-medium text-gray-900">{student.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-600 font-mono text-sm">{student.student_no}</td>
                  <td className="px-6 py-4">
                    {student.morning_status ? (
                      <StatusBadge status={student.morning_status} size="sm" />
                    ) : (
                      <span className="text-gray-400 text-sm">暂无记录</span>
                    )}
                    {student.leave_status === 'approved' && (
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
                      <StatusBadge status={student.evening_status} size="sm" />
                    ) : (
                      <span className="text-gray-400 text-sm">暂无记录</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      {student.morning_status === 'on_bus' && (
                        <button
                          onClick={() => handleConfirmArrival(student)}
                          className="px-3 py-1.5 bg-green-500 hover:bg-green-600 text-white text-sm rounded-lg transition-colors"
                        >
                          确认到校
                        </button>
                      )}
                      {!student.morning_status || student.morning_status === 'pending' ? (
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
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    暂无学生数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
