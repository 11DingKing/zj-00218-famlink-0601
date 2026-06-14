import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import * as api from '../../api';
import { Notification, Route, School } from '../../types';
import { formatDateShort, notificationTypeText, notificationTypeColor } from '../../utils/status';

export default function DispatcherNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    content: '',
    type: 'general' as 'delay' | 'suspension' | 'route_change' | 'general',
    routeIds: [] as number[],
    schoolIds: [] as number[],
    targetRole: 'parent' as 'parent' | 'teacher' | 'all'
  });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [notifRes, routesRes, schoolsRes] = await Promise.all([
        api.getDispatcherNotifications(),
        api.getRoutes(),
        api.getSchools()
      ]);
      setNotifications(notifRes.notifications);
      setRoutes(routesRes.routes);
      setSchools(schoolsRes.schools);
    } catch (err) {
      console.error('加载数据失败:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit() {
    if (!form.title.trim() || !form.content.trim()) {
      alert('请填写标题和内容');
      return;
    }

    setSubmitting(true);
    try {
      await api.createNotification(form);
      setShowModal(false);
      setForm({
        title: '',
        content: '',
        type: 'general',
        routeIds: [],
        schoolIds: [],
        targetRole: 'parent'
      });
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.error || '发布失败');
    } finally {
      setSubmitting(false);
    }
  }

  function toggleRoute(id: number) {
    setForm((prev) => ({
      ...prev,
      routeIds: prev.routeIds.includes(id)
        ? prev.routeIds.filter((r) => r !== id)
        : [...prev.routeIds, id]
    }));
  }

  function toggleSchool(id: number) {
    setForm((prev) => ({
      ...prev,
      schoolIds: prev.schoolIds.includes(id)
        ? prev.schoolIds.filter((s) => s !== id)
        : [...prev.schoolIds, id]
    }));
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">通知管理</h1>
          <p className="text-gray-500 mt-1">发布和管理系统通知</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => navigate('/dispatcher')}
            className="px-4 py-2 border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors"
          >
            ← 返回
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl transition-colors flex items-center gap-2"
          >
            <span>➕</span> 发布通知
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {notifications.length === 0 ? (
          <div className="p-12 text-center">
            <div className="text-5xl mb-4">📭</div>
            <p className="text-gray-500">暂无通知记录</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {notifications.map((n) => (
              <div key={n.id} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium border ${notificationTypeColor[n.type]}`}
                    >
                      {notificationTypeText[n.type]}
                    </span>
                    <span className="text-xs text-gray-400">{formatDateShort(n.created_at)}</span>
                    <span className="text-xs text-gray-400">发布人: {n.creator_name}</span>
                  </div>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">{n.title}</h3>
                <p className="text-gray-600 mt-1">{n.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-auto fade-in">
            <h3 className="text-xl font-bold text-gray-900 mb-6">发布新通知</h3>

            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">通知类型</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['delay', 'suspension', 'route_change', 'general'] as const).map((type) => (
                    <button
                      key={type}
                      onClick={() => setForm({ ...form, type })}
                      className={`py-2 px-3 rounded-xl text-sm transition-all ${
                        form.type === type
                          ? 'bg-primary-500 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {notificationTypeText[type]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">通知标题</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="请输入通知标题"
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">通知内容</label>
                <textarea
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  placeholder="请输入通知内容"
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  目标角色
                  <span className="text-gray-400 font-normal ml-2">(可选，不选则默认为家长)</span>
                </label>
                <div className="flex gap-2">
                  {(['parent', 'teacher', 'all'] as const).map((role) => (
                    <button
                      key={role}
                      onClick={() => setForm({ ...form, targetRole: role })}
                      className={`py-2 px-4 rounded-xl text-sm transition-all ${
                        form.targetRole === role
                          ? 'bg-primary-500 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {role === 'parent' ? '家长' : role === 'teacher' ? '教师' : '全部'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  选择线路
                  <span className="text-gray-400 font-normal ml-2">
                    (可选，不选则发送到所有线路)
                  </span>
                </label>
                <div className="space-y-2 max-h-32 overflow-auto scrollbar-thin">
                  {routes.map((route) => (
                    <label
                      key={route.id}
                      className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${
                        form.routeIds.includes(route.id) ? 'bg-primary-50' : 'hover:bg-gray-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={form.routeIds.includes(route.id)}
                        onChange={() => toggleRoute(route.id)}
                        className="w-4 h-4 text-primary-500 rounded focus:ring-primary-500"
                      />
                      <span className="text-sm">
                        <span className="font-medium">{route.name}</span>
                        <span className="text-gray-400 ml-2">
                          {route.school_name} · {route.child_count}名学生
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  选择学校
                  <span className="text-gray-400 font-normal ml-2">
                    (可选，不选则发送到所有学校)
                  </span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {schools.map((school) => (
                    <button
                      key={school.id}
                      onClick={() => toggleSchool(school.id)}
                      className={`py-1.5 px-3 rounded-lg text-sm transition-all ${
                        form.schoolIds.includes(school.id)
                          ? 'bg-primary-500 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {school.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6 pt-4 border-t border-gray-100">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 py-2 border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="flex-1 py-2 bg-primary-500 text-white rounded-xl hover:bg-primary-600 transition-colors disabled:opacity-50"
              >
                {submitting ? '发布中...' : '发布通知'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
