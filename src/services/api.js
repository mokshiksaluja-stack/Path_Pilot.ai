import axios from 'axios';

// Default API Base URL pointing to the API Gateway
const API_BASE_URL = import.meta.env.VITE_API_GATEWAY_URL || 'http://localhost:5050';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 180000, // full multi-agent generation may need more than one minute
  headers: {
    'Content-Type': 'application/json',
  },
});

// Auto-inject JWT token if available
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('pathpilot_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => Promise.reject(error));

// Global response interceptor for handling auth expiration
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      console.warn('Session expired or unauthorized. Re-authenticating...');
    }
    return Promise.reject(error);
  }
);

// Auth Services
export const authService = {
  login: async (email, password) => {
    const res = await apiClient.post('/api/v1/auth/login', { email, password });
    if (res.data?.token) {
      localStorage.setItem('pathpilot_token', res.data.token);
      localStorage.setItem('pathpilot_user', JSON.stringify(res.data.user));
    }
    return res.data;
  },
  register: async (name, email, password) => {
    const res = await apiClient.post('/api/v1/auth/register', { name, email, password });
    if (res.data?.token) {
      localStorage.setItem('pathpilot_token', res.data.token);
      localStorage.setItem('pathpilot_user', JSON.stringify(res.data.user));
    }
    return res.data;
  },
  getCurrentUser: () => {
    try {
      const userStr = localStorage.getItem('pathpilot_user');
      return userStr ? JSON.parse(userStr) : null;
    } catch {
      return null;
    }
  },
  me: async () => {
    const res = await apiClient.get('/api/v1/auth/me');
    return res.data;
  },
  logout: () => {
    localStorage.removeItem('pathpilot_token');
    localStorage.removeItem('pathpilot_user');
  },
  updateCurrentUser: (updates) => {
    const current = authService.getCurrentUser();
    if (!current) return null;
    const updated = { ...current, ...updates };
    localStorage.setItem('pathpilot_user', JSON.stringify(updated));
    return updated;
  },
};

// AI Services
export const aiService = {
  generateRoadmap: async ({ goalTitle, targetDays = 30, dailyHours = 2.0, skillLevel = 'Beginner', preferredPace = 'Moderate' }) => {
    const res = await apiClient.post('/api/v1/goals/generate', {
      goalTitle,
      targetDays: Number(targetDays),
      dailyHours: Number(dailyHours),
      skillLevel,
      preferredPace,
    });
    return res.data;
  },
  readaptSchedule: async (payload) => {
    const res = await apiClient.post(`/api/v1/goals/${payload.goalId}/re-adapt`, payload);
    return res.data;
  },
  generateMilestoneNotes: async (milestoneId, skillLevel = 'Beginner') => {
    const res = await apiClient.post(`/api/v1/goals/milestones/${milestoneId}/notes`, { skillLevel });
    return res.data;
  },
};

// Core Roadmap Services
export const coreService = {
  getGoal: async (goalId) => {
    const res = await apiClient.get(`/api/v1/core/goals/${goalId}`);
    return res.data;
  },
  completeTask: async (taskId, difficultyRating = 'MEDIUM') => {
    const res = await apiClient.patch(`/api/v1/core/tasks/${taskId}/complete`, {
      feedback: difficultyRating,
    });
    return res.data;
  },
  getUserGoals: async (userId) => {
    const res = await apiClient.get(`/api/v1/core/users/${userId}/goals`);
    return res.data;
  },
};

// Notification Services
export const notificationService = {
  enqueueNudge: async ({ channel = 'EMAIL', recipient, type = 'DAILY_REMINDER', payload = {} }) => {
    const res = await apiClient.post('/api/v1/notifications/enqueue', {
      channel,
      recipient,
      type,
      payload,
    });
    return res.data;
  },
  getQueueStatus: async () => {
    const res = await apiClient.get('/api/v1/notifications/queue-status');
    return res.data;
  },
};

export const systemService = {
  health: async () => {
    const res = await apiClient.get('/health');
    return res.data;
  },
};
