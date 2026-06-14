import { useState, useEffect } from 'react';
import * as api from '../../api';
import { LeaveRequest } from '../../types';
import { formatDateShort, tripTypeText } from '../../utils/status';

export default function ParentLeaves() {
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const res = await api.getLeaves();
      setLeaves(res.leaves);
    } catch (err) {
      console.error('加载请假记录失败:', err);
    } finally {
      setLoading(false);
    }
  }

  const statusText: Record<string, { text: string; color: string }> = {
    pending: { text: '待审批', color: 'bg-yellow-100 text-yellow-700' },
    approved: { text: '已通过', color: 'bg-green-100 text-green-700' },
    rejected: { text: '已拒绝', color: 'bg-red-100 text-red-700' }
  };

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
        <h1 className="text-2xl font-bold text-gray-900">请假记录</h1>
        <p className="text-gray-500 mt-1">查看所有请假申请记录</p>
      </div>

      {leaves.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center">
          <div className="text-5xl mb-4">📝</div>
          <p className="text-gray-500">暂无请假记录</p>
          <p className="text-sm text-gray-400 mt-1">点击孩子详情页的"申请请假"按钮来创建请假</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr className="text-left text-sm text-gray-500">
                  <th className="px-6 py-4 font-medium">孩子姓名</th>
                  <th className="px-6 py-4 font-medium">请假日期</th>
                  <th className="px-6 py-4 font-medium">请假时段</th>
                  <th className="px-6 py-4 font-medium">请假原因</th>
                  <th className="px-6 py-4 font-medium">状态</th>
                  <th className="px-6 py-4 font-medium">申请时间</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {leaves.map((leave) => (
                  <tr key={leave.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 font-medium text-gray-900">{leave.child_name}</td>
                    <td className="px-6 py-4 text-gray-600">{formatDateShort(leave.date)}</td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                        {tripTypeText[leave.trip_type]}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-600 max-w-xs truncate" title={leave.reason}>
                      {leave.reason || '-'}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-3 py-1 rounded-full text-sm font-medium ${statusText[leave.status].color}`}
                      >
                        {statusText[leave.status].text}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-500 text-sm">
                      {formatDateShort(leave.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
