import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import * as api from '../../api';
import { useSocket } from '../../context/SocketContext';
import { Child, ChildRoute, CommuteRecord, BusLocation } from '../../types';
import StatusBadge from '../../components/StatusBadge';
import { formatTime, formatDate, formatDateShort, tripTypeText } from '../../utils/status';
import dayjs from 'dayjs';

export default function ParentChildDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [child, setChild] = useState<Child | null>(null);
  const [routes, setRoutes] = useState<ChildRoute[]>([]);
  const [todayRecords, setTodayRecords] = useState<CommuteRecord[]>([]);
  const [weekRecords, setWeekRecords] = useState<CommuteRecord[]>([]);
  const [busLocations, setBusLocations] = useState<Record<number, BusLocation>>({});
  const [selectedDate, setSelectedDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    date: dayjs().format('YYYY-MM-DD'),
    reason: '',
    tripType: 'all' as 'morning' | 'evening' | 'all'
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const { busLocations: realtimeLocations, subscribeBus, unsubscribeBus } = useSocket();

  const childId = parseInt(id || '0');

  useEffect(() => {
    loadData();
    return () => {
      routes.forEach(r => unsubscribeBus(r.route_id));
    };
  }, [id, selectedDate]);

  useEffect(() => {
    routes.forEach(r => {
      subscribeBus(r.route_id);
    });
    routes.forEach(r => {
      const bus = routes.find(rt => rt.route_id === r.route_id);
      if (bus && realtimeLocations[r.route_id]) {
        setBusLocations(prev => ({
          ...prev,
          [r.route_id]: realtimeLocations[r.route_id]
        }));
      }
    });
  }, [realtimeLocations, routes]);

  async function loadData() {
    try {
      const [detailRes, todayRes, weekRes] = await Promise.all([
        api.getChildDetail(childId),
        api.getTodayCommute(childId, selectedDate),
        api.getWeekCommute(childId)
      ]);
      setChild(detailRes.child);
      setRoutes(detailRes.routes);
      setTodayRecords(todayRes.records);
      setWeekRecords(weekRes.records);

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
    } catch (err) {
      console.error('加载数据失败:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitLeave() {
    if (!leaveForm.date || !leaveForm.tripType) {
      alert('请填写完整信息');
      return;
    }

    setSubmitting(true);
    try {
      await api.requestLeave(childId, leaveForm.date, leaveForm.reason, leaveForm.tripType);
      setShowLeaveModal(false);
      setLeaveForm({ date: dayjs().format('YYYY-MM-DD'), reason: '', tripType: 'all' });
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.error || '请假失败');
    } finally {
      setSubmitting(false);
    }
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
        <button onClick={() => navigate('/parent')} className="mt-4 text-primary-500 hover:underline">
          返回首页
        </button>
      </div>
    );
  }

  const morningRoute = routes.find(r => r.trip_type === 'morning');
  const eveningRoute = routes.find(r => r.trip_type === 'evening');
  const morningRecord = todayRecords.find(r => r.trip_type === 'morning');
  const eveningRecord = todayRecords.find(r => r.trip_type === 'evening');

  const weekDates = [...new Set(weekRecords.map(r => r.date))].sort().reverse();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/parent')}
          className="flex items-center gap-2 text-gray-500 hover:text-primary-500 transition-colors"
        >
          <span>←</span> 返回
        </button>
        <button
          onClick={() => setShowLeaveModal(true)}
          className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl transition-colors flex items-center gap-2"
        >
          <span>📝</span> 申请请假
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 bg-gradient-to-br from-primary-100 to-primary-200 rounded-2xl flex items-center justify-center text-4xl">
            {child.gender === 'male' ? '👦' : '👧'}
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
                <span className="font-medium font-mono">{morningRoute.plate_no}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <span className="text-gray-500">司机</span>
                <span className="font-medium">{morningRoute.driver_name} ({morningRoute.driver_phone})</span>
              </div>
              <div className="p-3 bg-gray-50 rounded-xl">
                <p className="text-gray-500 text-sm mb-1">线路描述</p>
                <p className="text-gray-700">{morningRoute.route_description}</p>
              </div>

              {morningRecord && (
                <div className="p-4 bg-primary-50 rounded-xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-500">当前状态</span>
                    <StatusBadge status={morningRecord.status} />
                  </div>
                  <div className="text-sm text-gray-600 space-y-1">
                    {morningRecord.board_time && <p>上车时间: {formatTime(morningRecord.board_time)}</p>}
                    {morningRecord.arrive_time && <p>到校时间: {formatTime(morningRecord.arrive_time)}</p>}
                  </div>
                </div>
              )}

              {busLocations[morningRoute.route_id] && (
                <div className="bus-map h-40 flex items-center justify-center">
                  <div className="text-center z-10">
                    <div className="text-4xl mb-2 bus-pulse">🚌</div>
                    <p className="text-sm text-gray-600">
                      {busLocations[morningRoute.route_id].latitude.toFixed(4)},{' '}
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
                <span className="font-medium font-mono">{eveningRoute.plate_no}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <span className="text-gray-500">司机</span>
                <span className="font-medium">{eveningRoute.driver_name} ({eveningRoute.driver_phone})</span>
              </div>
              <div className="p-3 bg-gray-50 rounded-xl">
                <p className="text-gray-500 text-sm mb-1">线路描述</p>
                <p className="text-gray-700">{eveningRoute.route_description}</p>
              </div>

              {eveningRecord && (
                <div className="p-4 bg-purple-50 rounded-xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-500">当前状态</span>
                    <StatusBadge status={eveningRecord.status} />
                  </div>
                  <div className="text-sm text-gray-600 space-y-1">
                    {eveningRecord.leave_time && <p>离校时间: {formatTime(eveningRecord.leave_time)}</p>}
                    {eveningRecord.return_home_time && <p>到家时间: {formatTime(eveningRecord.return_home_time)}</p>}
                  </div>
                </div>
              )}

              {busLocations[eveningRoute.route_id] && (
                <div className="bus-map h-40 flex items-center justify-center">
                  <div className="text-center z-10">
                    <div className="text-4xl mb-2 bus-pulse">🚌</div>
                    <p className="text-sm text-gray-600">
                      {busLocations[eveningRoute.route_id].latitude.toFixed(4)},{' '}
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
              {weekDates.map(date => {
                const dayRecords = weekRecords.filter(r => r.date === date);
                return dayRecords.map((record, idx) => (
                  <tr key={`${date}-${record.trip_type}`} className="border-b border-gray-50 hover:bg-gray-50">
                    {idx === 0 && (
                      <td className="py-3 font-medium" rowSpan={dayRecords.length}>
                        {formatDateShort(date)}
                      </td>
                    )}
                    <td className="py-3">
                      <span className={record.trip_type === 'morning' ? 'text-orange-500' : 'text-purple-500'}>
                        {tripTypeText[record.trip_type]}
                      </span>
                    </td>
                    <td className="py-3 text-gray-600">{record.route_name}</td>
                    <td className="py-3">
                      <StatusBadge status={record.status} size="sm" />
                    </td>
                    <td className="py-3 text-gray-600">
                      {formatTime(record.trip_type === 'morning' ? record.board_time : record.leave_time)}
                    </td>
                    <td className="py-3 text-gray-600">
                      {formatTime(record.trip_type === 'morning' ? record.arrive_time : record.return_home_time)}
                    </td>
                  </tr>
                ));
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showLeaveModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md fade-in">
            <h3 className="text-xl font-bold text-gray-900 mb-4">申请请假</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">请假日期</label>
                <input
                  type="date"
                  value={leaveForm.date}
                  onChange={(e) => setLeaveForm({ ...leaveForm, date: e.target.value })}
                  min={dayjs().format('YYYY-MM-DD')}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">请假时段</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['all', 'morning', 'evening'] as const).map(type => (
                    <button
                      key={type}
                      onClick={() => setLeaveForm({ ...leaveForm, tripType: type })}
                      className={`py-2 rounded-xl transition-all ${
                        leaveForm.tripType === type
                          ? 'bg-primary-500 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {tripTypeText[type]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">请假原因</label>
                <textarea
                  value={leaveForm.reason}
                  onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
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
                {submitting ? '提交中...' : '提交申请'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
