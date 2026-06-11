import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import * as api from '../../api';
import { SystemSummary } from '../../types';
import { formatDate } from '../../utils/status';
import dayjs from 'dayjs';
import StatusBadge from '../../components/StatusBadge';

export default function DispatcherDashboard() {
  const [summary, setSummary] = useState<SystemSummary | null>(null);
  const [selectedDate, setSelectedDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, [selectedDate]);

  async function loadData() {
    try {
      const res = await api.getSystemSummary(selectedDate);
      setSummary(res.summary);
    } catch (err) {
      console.error('加载数据失败:', err);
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
            onClick={() => navigate('/dispatcher/notifications')}
            className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl transition-colors flex items-center gap-2"
          >
            <span>📢</span> 发布通知
          </button>
        </div>
      </div>

      {summary && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-primary-500 to-primary-600 rounded-2xl p-5 text-white">
              <p className="text-white/80 text-sm">学校</p>
              <p className="text-3xl font-bold mt-1">{summary.overview.totalSchools}</p>
              <p className="text-white/60 text-xs mt-2">所学校</p>
            </div>
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-5 text-white">
              <p className="text-white/80 text-sm">线路</p>
              <p className="text-3xl font-bold mt-1">{summary.overview.totalRoutes}</p>
              <p className="text-white/60 text-xs mt-2">条运行线路</p>
            </div>
            <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-5 text-white">
              <p className="text-white/80 text-sm">车辆</p>
              <p className="text-3xl font-bold mt-1">{summary.overview.totalBuses}</p>
              <p className="text-white/60 text-xs mt-2">辆运营车辆</p>
            </div>
            <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-5 text-white">
              <p className="text-white/80 text-sm">学生</p>
              <p className="text-3xl font-bold mt-1">{summary.overview.totalChildren}</p>
              <p className="text-white/60 text-xs mt-2">名学生</p>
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
                  <span className="text-xl font-bold text-green-600">{summary.morningCommute.arrived}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">在途中</span>
                  <span className="text-xl font-bold text-blue-600">{summary.morningCommute.onBus}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">缺勤/请假</span>
                  <span className="text-xl font-bold text-red-600">{summary.morningCommute.absent}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">待出发</span>
                  <span className="text-xl font-bold text-yellow-600">{summary.morningCommute.pending}</span>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-100">
                <div className="h-3 bg-gray-100 rounded-full overflow-hidden flex">
                  <div
                    className="bg-green-500"
                    style={{ width: `${(summary.morningCommute.arrived / summary.overview.totalChildren) * 100}%` }}
                  />
                  <div
                    className="bg-blue-500"
                    style={{ width: `${(summary.morningCommute.onBus / summary.overview.totalChildren) * 100}%` }}
                  />
                  <div
                    className="bg-red-500"
                    style={{ width: `${(summary.morningCommute.absent / summary.overview.totalChildren) * 100}%` }}
                  />
                </div>
                <p className="text-xs text-gray-400 mt-2">
                  到校率 {((summary.morningCommute.arrived / summary.overview.totalChildren) * 100).toFixed(1)}%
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
                  <span className="text-xl font-bold text-purple-600">{summary.eveningCommute.leftSchool}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">请假申请</span>
                  <span className="text-xl font-bold text-orange-600">{summary.leaveRequests}</span>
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
                      <span className="font-medium text-gray-900">{school.name}</span>
                      <span className="text-xs text-gray-500">{school.total_students}人</span>
                    </div>
                    <div className="flex gap-3 text-xs">
                      <span className="text-green-600">✓ 到校 {school.arrived_students}</span>
                      <span className="text-red-600">✗ 缺勤 {school.absent_students}</span>
                    </div>
                    <div className="mt-2 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-green-500 rounded-full"
                        style={{ width: `${(school.arrived_students / school.total_students) * 100}%` }}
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
                      <td className="px-4 py-3 text-gray-900">{route.school_name}</td>
                      <td className="px-4 py-3 font-medium">{route.name}</td>
                      <td className="px-4 py-3 text-gray-600 font-mono text-sm">{route.plate_no}</td>
                      <td className="px-4 py-3 text-gray-600">{route.driver_name}</td>
                      <td className="px-4 py-3 text-gray-600 text-center">{route.total_students}</td>
                      <td className="px-4 py-3 text-center">
                        <span className="text-blue-600 font-medium">{route.on_bus_students}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="text-green-600 font-medium">{route.arrived_students}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden max-w-20">
                            <div
                              className="h-full bg-green-500 rounded-full"
                              style={{ width: `${(route.arrived_students / Math.max(route.total_students, 1)) * 100}%` }}
                            />
                          </div>
                          <span className="text-sm text-gray-600">
                            {((route.arrived_students / Math.max(route.total_students, 1)) * 100).toFixed(0)}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
