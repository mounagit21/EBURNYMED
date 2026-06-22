import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("adminToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("adminToken");
      localStorage.removeItem("adminUser");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export const adminApi = {
  // Auth
  login: async (email: string, password: string) => {
    const res = await api.post("/auth/login", { email, password });
    return res.data;
  },

  // Stats
  getStats: async () => {
    const res = await api.get("/admin/stats");
    return res.data;
  },

  // Users
  getUsers: async (params?: { role?: string; status?: string; page?: string; limit?: string }) => {
    const res = await api.get("/admin/users", { params });
    return res.data;
  },

  // Doctor actions
  approveDoctor: async (id: number) => {
    const res = await api.post(`/admin/doctors/${id}/approve`);
    return res.data;
  },

  rejectDoctor: async (id: number, reason: string) => {
    const res = await api.post(`/admin/doctors/${id}/reject`, { reason });
    return res.data;
  },

  // User actions
  freezeUser: async (id: number) => {
    const res = await api.post(`/admin/users/${id}/freeze`);
    return res.data;
  },

  unfreezeUser: async (id: number) => {
    const res = await api.post(`/admin/users/${id}/unfreeze`);
    return res.data;
  },

  deleteUser: async (id: number) => {
    const res = await api.delete(`/admin/users/${id}`);
    return res.data;
  },
};

export default api;
