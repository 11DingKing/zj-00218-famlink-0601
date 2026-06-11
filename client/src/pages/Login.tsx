import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, user } = useAuth();
  const navigate = useNavigate();

  const demoAccounts = [
    { role: '家长', username: 'parent1', desc: '有两个孩子在不同线路' },
    { role: '家长', username: 'parent3', desc: '有两个孩子在不同线路' },
    { role: '教师', username: 'teacher1', desc: '阳光小学一年级(1)班' },
    { role: '教师', username: 'teacher3', desc: '彩虹中学七年级(2)班' },
    { role: '调度', username: 'dispatcher', desc: '系统调度员' }
  ];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(username, password);
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        const userData = JSON.parse(savedUser);
        navigate(`/${userData.role}`);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || '登录失败，请检查用户名和密码');
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(username: string) {
    setUsername(username);
    setPassword('123456');
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-primary-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-primary-500 rounded-2xl shadow-lg mb-4">
            <span className="text-4xl">🚌</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">FamLink 通学服务</h1>
          <p className="text-gray-500 mt-2">让家长安心的学生通勤管理平台</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">用户名</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                placeholder="请输入用户名"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">密码</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                placeholder="请输入密码"
                required
              />
            </div>

            {error && (
              <div className="p-3 bg-red-50 text-red-600 text-sm rounded-xl">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-primary-500 hover:bg-primary-600 text-white font-medium rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-primary-500/30"
            >
              {loading ? '登录中...' : '登录'}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-100">
            <p className="text-sm text-gray-500 mb-3">演示账号（密码均为 123456）:</p>
            <div className="grid grid-cols-2 gap-2">
              {demoAccounts.map((acc, idx) => (
                <button
                  key={idx}
                  onClick={() => fillDemo(acc.username)}
                  className="text-left p-2 text-xs bg-gray-50 hover:bg-primary-50 rounded-lg transition-colors group"
                >
                  <span className="font-medium text-gray-700 group-hover:text-primary-600">
                    {acc.role}: {acc.username}
                  </span>
                  <span className="block text-gray-400 truncate">{acc.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-sm text-gray-400 mt-6">
          © 2024 FamLink 通学服务系统
        </p>
      </div>
    </div>
  );
}
