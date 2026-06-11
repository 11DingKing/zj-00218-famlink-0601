import axios, { AxiosRequestConfig } from 'axios';
import { AuthPayload, Child, ChildRoute, CommuteRecord, LeaveRequest, Notification, BusLocation, ClassStudent, DailySummary, SystemSummary, Route, School, Bus } from '../types';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export async function login(username: string, password: string): Promise<{ token: string; user: AuthPayload }> {
  const res = await api.post('/auth/login', { username, password });
  return res.data;
}

export async function getCurrentUser(): Promise<{ user: AuthPayload }> {
  const res = await api.get('/auth/me');
  return res.data;
}

export async function getChildren(): Promise<{ children: Child[] }> {
  const res = await api.get('/parent/children');
  return res.data;
}

export async function getChildDetail(childId: number): Promise<{ child: Child; routes: ChildRoute[] }> {
  const res = await api.get(`/parent/children/${childId}`);
  return res.data;
}

export async function getTodayCommute(childId: number, date?: string): Promise<{ records: CommuteRecord[] }> {
  const params = date ? { date } : {};
  const res = await api.get(`/parent/children/${childId}/commute/today`, { params });
  return res.data;
}

export async function getWeekCommute(childId: number): Promise<{ records: CommuteRecord[] }> {
  const res = await api.get(`/parent/children/${childId}/commute/week`);
  return res.data;
}

export async function requestLeave(childId: number, date: string, reason: string, tripType: 'morning' | 'evening' | 'all'): Promise<{ id: number; message: string }> {
  const res = await api.post(`/parent/children/${childId}/leave`, { date, reason, tripType });
  return res.data;
}

export async function getLeaves(): Promise<{ leaves: LeaveRequest[] }> {
  const res = await api.get('/parent/leaves');
  return res.data;
}

export async function getBusLocation(busId: number): Promise<{ location: BusLocation }> {
  const res = await api.get(`/parent/bus/${busId}/location`);
  return res.data;
}

export async function getParentNotifications(): Promise<{ notifications: Notification[] }> {
  const res = await api.get('/parent/notifications');
  return res.data;
}

export async function getTeacherClass(): Promise<{ class: any }> {
  const res = await api.get('/teacher/class');
  return res.data;
}

export async function getClassStudents(date?: string): Promise<{ students: ClassStudent[]; class: any }> {
  const params = date ? { date } : {};
  const res = await api.get('/teacher/students', { params });
  return res.data;
}

export async function confirmArrival(recordId: number): Promise<{ message: string }> {
  const res = await api.post(`/teacher/commute/${recordId}/arrive`);
  return res.data;
}

export async function markAbsent(childId: number, date?: string): Promise<{ message: string }> {
  const res = await api.post(`/teacher/students/${childId}/absent`, { date });
  return res.data;
}

export async function getTeacherSummary(date?: string): Promise<{ summary: DailySummary }> {
  const params = date ? { date } : {};
  const res = await api.get('/teacher/summary', { params });
  return res.data;
}

export async function getSystemSummary(date?: string): Promise<{ summary: SystemSummary }> {
  const params = date ? { date } : {};
  const res = await api.get('/dispatcher/summary', { params });
  return res.data;
}

export async function getRoutes(): Promise<{ routes: Route[] }> {
  const res = await api.get('/dispatcher/routes');
  return res.data;
}

export async function getSchools(): Promise<{ schools: School[] }> {
  const res = await api.get('/dispatcher/schools');
  return res.data;
}

export async function getBuses(): Promise<{ buses: Bus[] }> {
  const res = await api.get('/dispatcher/buses');
  return res.data;
}

export async function createNotification(data: {
  title: string;
  content: string;
  type: string;
  routeIds: number[];
  schoolIds: number[];
  targetRole: string;
}): Promise<{ id: number; message: string }> {
  const res = await api.post('/dispatcher/notifications', data);
  return res.data;
}

export async function getDispatcherNotifications(): Promise<{ notifications: Notification[] }> {
  const res = await api.get('/dispatcher/notifications');
  return res.data;
}

export default api;
