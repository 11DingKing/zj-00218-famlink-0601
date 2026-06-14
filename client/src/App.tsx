import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth, hasRole } from './context/AuthContext';
import Login from './pages/Login';
import ParentDashboard from './pages/parent/Dashboard';
import ParentChildDetail from './pages/parent/ChildDetail';
import ParentLeaves from './pages/parent/Leaves';
import TeacherDashboard from './pages/teacher/Dashboard';
import DispatcherDashboard from './pages/dispatcher/Dashboard';
import DispatcherNotifications from './pages/dispatcher/Notifications';
import Layout from './components/Layout';

function PrivateRoute({
  children,
  allowedRoles
}: {
  children: JSX.Element;
  allowedRoles: string[];
}) {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (!hasRole(user.role, allowedRoles as any)) {
    return <Navigate to={`/${user.role}`} replace />;
  }

  return <>{children}</>;
}

function App() {
  const { user, isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to={`/${user?.role}`} replace /> : <Login />}
      />

      <Route
        path="/"
        element={
          isAuthenticated ? (
            <Navigate to={`/${user?.role}`} replace />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      <Route element={<Layout />}>
        <Route
          path="/parent"
          element={
            <PrivateRoute allowedRoles={['parent']}>
              <ParentDashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/parent/child/:id"
          element={
            <PrivateRoute allowedRoles={['parent']}>
              <ParentChildDetail />
            </PrivateRoute>
          }
        />
        <Route
          path="/parent/leaves"
          element={
            <PrivateRoute allowedRoles={['parent']}>
              <ParentLeaves />
            </PrivateRoute>
          }
        />

        <Route
          path="/teacher"
          element={
            <PrivateRoute allowedRoles={['teacher']}>
              <TeacherDashboard />
            </PrivateRoute>
          }
        />

        <Route
          path="/dispatcher"
          element={
            <PrivateRoute allowedRoles={['dispatcher']}>
              <DispatcherDashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/dispatcher/notifications"
          element={
            <PrivateRoute allowedRoles={['dispatcher']}>
              <DispatcherNotifications />
            </PrivateRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
