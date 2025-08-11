import axios from 'axios';
import { CreateInfraRequest } from '../types';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config.url?.includes('/aws/')) {
      localStorage.removeItem('token');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

export const authService = {
  login: (username: string, password: string) =>
    api.post('/auth/login', { username, password }),
};

export const infrastructureService = {
  getAll: () => api.get('/infrastructure'),
  create: (data: CreateInfraRequest) => api.post('/infrastructure', data),
  delete: (id: number) => api.delete(`/infrastructure/${id}`),
  getAWSData: () => api.get('/infrastructure/aws-data'),
  estimateCost: (instanceType: string) => 
    api.post('/infrastructure/estimate-cost', { instanceType }),
};

export { api };
export default api;