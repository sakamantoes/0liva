import axios from 'axios';

// For development with Vite proxy
const baseURL = import.meta.env.PROD 
  ? 'http://your-production-domain.com/api'
  : '/api';

const api = axios.create({
  baseURL: baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add loading indicator if needed
    console.log(`Request: ${config.method.toUpperCase()} ${config.baseURL}${config.url}`);
    return config;
  },
  (error) => {
    console.error('Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    console.log(`Response: ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    const message = error.response?.data?.error || error.message;
    const status = error.response?.status;
    const url = error.config?.url;
    
    console.error(`API Error [${status}]: ${message} at ${url}`);
    
    // Handle specific errors
    if (status === 404) {
      console.error('Endpoint not found. Check if backend is running and endpoint exists.');
    } else if (status === 500) {
      console.error('Server error. Check backend logs.');
    }
    
    return Promise.reject(error);
  }
);

export default api;