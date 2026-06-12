# 调试会话：parent-auth-crash

**状态**: [OPEN]
**创建时间**: 2026-06-12
**问题描述**: 
1. 家长端页面加载卡顿、打不开
2. 刷新页面后登录状态丢失，被踢回登录页

---

## 可证伪假设

| ID | 假设描述 | 验证点 |
|----|---------|--------|
| H1 | **后端 `/api/auth/me` 路由缺少 `authenticateToken` 中间件**，导致 `req.user` 永远为 undefined，返回 401 | 检查 `GET /api/auth/me` 是否返回 401，即使请求头有正确 token |
| H2 | **前端 `AuthContext` 存在竞态条件**：`validateToken()` 异步执行，但 `setLoading(false)` 同步调用，导致页面先渲染后被登出 | 检查页面加载时序：是否先显示 Dashboard，然后突然跳转到 Login |
| H3 | **`ParentDashboard` 存在 N+1 查询问题**：串行调用 `getTodayCommute` 导致加载缓慢 | 检查网络请求时序：是否每个孩子的通勤记录是串行请求 |
| H4 | **前端响应拦截器处理 401 过于激进**：只要收到 401 就清除登录态，不区分是 token 无效还是接口本身问题 | 检查 `/api/auth/me` 返回 401 时是否触发了登出逻辑 |

---

## 运行时证据收集

### 插桩点
1. 后端 `/api/auth/me` 路由：记录 `req.user`、`req.headers.authorization`
2. 后端 `authenticateToken` 中间件：记录是否被调用、token 解析结果
3. 前端 `AuthContext.validateToken()`：记录调用时机、返回结果、错误信息
4. 前端 `AuthContext.useEffect`：记录 localStorage 读取结果、状态变更时序
5. 前端 axios 响应拦截器：记录 401 拦截触发情况
6. 前端 `ParentDashboard.loadData()`：记录请求开始/结束时间

---

## 证据分析

### 预分析（基于代码审查）
从静态代码分析已发现严重问题：

**问题1（后端）**:
- [server/src/index.ts](file:///Users/huangding/Documents/SOLOCODE%203/0610/mbp/zj-00218-famlink-3/server/src/index.ts#L20-L23) 中：
  - `/api/parent`, `/api/teacher`, `/api/dispatcher` 都经过 `authenticateToken` 中间件
  - 但 `/api/auth` **没有**经过 `authenticateToken` 中间件！
- [server/src/routes/auth.ts](file:///Users/huangding/Documents/SOLOCODE%203/0610/mbp/zj-00218-famlink-3/server/src/routes/auth.ts#L30-L36) 中 `/me` 路由依赖 `req.user`，但 `req.user` 只有经过 `authenticateToken` 才会被设置
- **结论**：`/api/auth/me` 永远返回 401，因为 `req.user` 永远是 undefined

**问题2（前端竞态）**:
- [client/src/context/AuthContext.tsx](file:///Users/huangding/Documents/SOLOCODE%203/0610/mbp/zj-00218-famlink-3/client/src/context/AuthContext.tsx#L20-L30):
  ```javascript
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
      validateToken(); // 异步调用，不等待
    }
    setLoading(false); // 同步执行，validateToken 还没完成！
  }, []);
  ```
- 页面先渲染（loading=false，有 token），然后 `validateToken` 失败（因为后端bug），调用 `logout()`，用户被踢

**问题3（N+1 查询）**:
- [client/src/pages/parent/Dashboard.tsx](file:///Users/huangding/Documents/SOLOCODE%203/0610/mbp/zj-00218-famlink-3/client/src/pages/parent/Dashboard.tsx#L34-L37):
  ```javascript
  for (const child of childrenRes.children) {
    const recordsRes = await api.getTodayCommute(child.id); // 串行！
    recordsMap[child.id] = recordsRes.records;
  }
  ```

---

## 修复记录

| 步骤 | 修复内容 | 状态 |
|------|---------|------|
| 1 | 给 `/api/auth/me` 路由添加 `authenticateToken` 中间件 | 待执行 |
| 2 | 修复前端 `AuthContext` 竞态条件，等待 `validateToken` 完成后再设置 loading=false | 待执行 |
| 3 | 修复 `ParentDashboard` N+1 查询，改为并行请求 | 待执行 |
| 4 | 优化前端 401 处理逻辑，避免误登出 | 待执行 |

---

## 验证结果

（待填写）
