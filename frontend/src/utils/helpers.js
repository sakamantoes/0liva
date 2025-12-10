// Format bytes to human readable format
export const formatBytes = (bytes, decimals = 2) => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

// Format bits to human readable format
export const formatBits = (bits, decimals = 2) => {
  if (bits === 0) return '0 bps';
  
  const k = 1000;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['bps', 'Kbps', 'Mbps', 'Gbps', 'Tbps'];
  
  const i = Math.floor(Math.log(bits) / Math.log(k));
  
  return parseFloat((bits / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

// Format time in milliseconds to readable format
export const formatTime = (ms) => {
  if (ms < 1000) {
    return `${ms.toFixed(2)} ms`;
  } else if (ms < 60000) {
    return `${(ms / 1000).toFixed(2)} s`;
  } else {
    return `${(ms / 60000).toFixed(2)} min`;
  }
};

// Format date to relative time
export const formatRelativeTime = (date) => {
  const now = new Date();
  const past = new Date(date);
  const diff = now - past;
  
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (seconds < 60) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  
  return past.toLocaleDateString();
};

// Generate a random string of given length
export const generateRandomString = (length) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Generate test data for encryption
export const generateTestData = (size) => {
  return generateRandomString(size);
};

// Calculate percentage
export const calculatePercentage = (value, total) => {
  if (total === 0) return 0;
  return ((value / total) * 100).toFixed(1);
};

// Calculate average
export const calculateAverage = (array) => {
  if (array.length === 0) return 0;
  const sum = array.reduce((a, b) => a + b, 0);
  return sum / array.length;
};

// Calculate standard deviation
export const calculateStandardDeviation = (array) => {
  if (array.length === 0) return 0;
  const avg = calculateAverage(array);
  const squareDiffs = array.map(value => Math.pow(value - avg, 2));
  const avgSquareDiff = calculateAverage(squareDiffs);
  return Math.sqrt(avgSquareDiff);
};

// Get color based on value
export const getValueColor = (value, type = 'success') => {
  const colorSchemes = {
    success: {
      good: 'text-green-700 bg-green-100',
      medium: 'text-yellow-700 bg-yellow-100',
      poor: 'text-red-700 bg-red-100'
    },
    performance: {
      good: 'text-blue-700 bg-blue-100',
      medium: 'text-purple-700 bg-purple-100',
      poor: 'text-red-700 bg-red-100'
    },
    security: {
      good: 'text-green-700 bg-green-100',
      medium: 'text-yellow-700 bg-yellow-100',
      poor: 'text-red-700 bg-red-100'
    }
  };
  
  const scheme = colorSchemes[type] || colorSchemes.success;
  
  if (value >= 80) return scheme.good;
  if (value >= 60) return scheme.medium;
  return scheme.poor;
};

// Format protocol name for display
export const formatProtocolName = (protocol) => {
  const names = {
    'AES-128-CBC': 'AES 128-bit CBC',
    'AES-192-CBC': 'AES 192-bit CBC',
    'AES-256-CBC': 'AES 256-bit CBC',
    'AES-128-GCM': 'AES 128-bit GCM',
    'AES-256-GCM': 'AES 256-bit GCM',
    'DES-CBC': 'DES CBC',
    '3DES-CBC': '3DES CBC',
    'RSA-OAEP': 'RSA OAEP',
    'RSA-PKCS1': 'RSA PKCS#1',
    'ChaCha20-Poly1305': 'ChaCha20-Poly1305'
  };
  
  return names[protocol] || protocol;
};

// Get protocol category
export const getProtocolCategory = (protocol) => {
  if (protocol.includes('AES')) return 'AES';
  if (protocol.includes('DES')) return 'DES';
  if (protocol.includes('RSA')) return 'RSA';
  if (protocol.includes('ChaCha')) return 'ChaCha';
  return 'Other';
};

// Calculate performance score
export const calculatePerformanceScore = (throughput, time, memory) => {
  // Normalize values
  const normalizedThroughput = Math.min(1, throughput / 100000); // Max 100 MB/s
  const normalizedTime = Math.max(0, 1 - (time / 1000)); // Max 1 second
  const normalizedMemory = Math.max(0, 1 - (memory / 104857600)); // Max 100 MB
  
  // Weighted average
  const score = (
    normalizedThroughput * 0.4 +
    normalizedTime * 0.4 +
    normalizedMemory * 0.2
  ) * 100;
  
  return Math.min(100, Math.max(0, Math.round(score)));
};

// Download data as file
export const downloadData = (data, filename, type = 'application/json') => {
  const blob = new Blob([data], { type });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};

// Debounce function
export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

// Throttle function
export const throttle = (func, limit) => {
  let inThrottle;
  return function() {
    const args = arguments;
    const context = this;
    if (!inThrottle) {
      func.apply(context, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
};

// Validate email
export const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

// Validate URL
export const validateURL = (url) => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

// Deep clone object
export const deepClone = (obj) => {
  return JSON.parse(JSON.stringify(obj));
};

// Merge objects deeply
export const deepMerge = (target, source) => {
  const output = { ...target };
  
  if (isObject(target) && isObject(source)) {
    Object.keys(source).forEach(key => {
      if (isObject(source[key])) {
        if (!(key in target)) {
          output[key] = source[key];
        } else {
          output[key] = deepMerge(target[key], source[key]);
        }
      } else {
        output[key] = source[key];
      }
    });
  }
  
  return output;
};

// Check if value is object
export const isObject = (item) => {
  return item && typeof item === 'object' && !Array.isArray(item);
};

// Format currency
export const formatCurrency = (amount, currency = 'USD') => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency
  }).format(amount);
};

// Get browser info
export const getBrowserInfo = () => {
  const ua = navigator.userAgent;
  let browser = 'Unknown';
  
  if (ua.includes('Chrome')) browser = 'Chrome';
  else if (ua.includes('Firefox')) browser = 'Firefox';
  else if (ua.includes('Safari')) browser = 'Safari';
  else if (ua.includes('Edge')) browser = 'Edge';
  else if (ua.includes('Opera')) browser = 'Opera';
  else if (ua.includes('MSIE') || ua.includes('Trident/')) browser = 'Internet Explorer';
  
  return browser;
};

// Get OS info
export const getOSInfo = () => {
  const ua = navigator.userAgent;
  let os = 'Unknown';
  
  if (ua.includes('Windows')) os = 'Windows';
  else if (ua.includes('Mac')) os = 'macOS';
  else if (ua.includes('Linux')) os = 'Linux';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iOS') || ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
  
  return os;
};

// Generate unique ID
export const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
};

// Sleep function
export const sleep = (ms) => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

// Retry function with exponential backoff
export const retryWithBackoff = async (fn, maxRetries = 3, baseDelay = 1000) => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      const delay = baseDelay * Math.pow(2, i);
      await sleep(delay);
    }
  }
};

// Calculate hash of string (simple implementation)
export const calculateHash = (str) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
};

// Group array by key
export const groupBy = (array, key) => {
  return array.reduce((result, item) => {
    const groupKey = item[key];
    if (!result[groupKey]) {
      result[groupKey] = [];
    }
    result[groupKey].push(item);
    return result;
  }, {});
};

// Sort array by key
export const sortBy = (array, key, direction = 'asc') => {
  return array.sort((a, b) => {
    const aValue = a[key];
    const bValue = b[key];
    
    if (aValue < bValue) return direction === 'asc' ? -1 : 1;
    if (aValue > bValue) return direction === 'asc' ? 1 : -1;
    return 0;
  });
};

// Filter array by multiple criteria
export const filterBy = (array, filters) => {
  return array.filter(item => {
    return Object.entries(filters).every(([key, value]) => {
      if (typeof value === 'function') {
        return value(item[key]);
      }
      return item[key] === value;
    });
  });
};

// Paginate array
export const paginate = (array, page = 1, perPage = 10) => {
  const start = (page - 1) * perPage;
  const end = start + perPage;
  return {
    data: array.slice(start, end),
    page,
    perPage,
    total: array.length,
    totalPages: Math.ceil(array.length / perPage)
  };
};

// CSV to JSON converter
export const csvToJson = (csv) => {
  const lines = csv.split('\n');
  const headers = lines[0].split(',').map(h => h.trim());
  
  return lines.slice(1).filter(line => line.trim()).map(line => {
    const values = line.split(',');
    const obj = {};
    headers.forEach((header, index) => {
      obj[header] = values[index] ? values[index].trim() : '';
    });
    return obj;
  });
};

// JSON to CSV converter
export const jsonToCsv = (json) => {
  if (json.length === 0) return '';
  
  const headers = Object.keys(json[0]);
  const csvRows = [
    headers.join(','),
    ...json.map(row => headers.map(header => {
      const value = row[header];
      if (value === null || value === undefined) return '';
      if (typeof value === 'object') return JSON.stringify(value).replace(/"/g, '""');
      return String(value).replace(/"/g, '""');
    }).join(','))
  ];
  
  return csvRows.join('\n');
};

// Color utilities
export const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
};

export const rgbToHex = (r, g, b) => {
  return '#' + [r, g, b].map(x => {
    const hex = x.toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  }).join('');
};

// Local storage utilities
export const localStorage = {
  get: (key, defaultValue = null) => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch {
      return defaultValue;
    }
  },
  
  set: (key, value) => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
  
  remove: (key) => {
    try {
      window.localStorage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  },
  
  clear: () => {
    try {
      window.localStorage.clear();
      return true;
    } catch {
      return false;
    }
  }
};

// Session storage utilities
export const sessionStorage = {
  get: (key, defaultValue = null) => {
    try {
      const item = window.sessionStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch {
      return defaultValue;
    }
  },
  
  set: (key, value) => {
    try {
      window.sessionStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
  
  remove: (key) => {
    try {
      window.sessionStorage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  },
  
  clear: () => {
    try {
      window.sessionStorage.clear();
      return true;
    } catch {
      return false;
    }
  }
};

// Export all utilities
export default {
  formatBytes,
  formatBits,
  formatTime,
  formatRelativeTime,
  generateRandomString,
  generateTestData,
  calculatePercentage,
  calculateAverage,
  calculateStandardDeviation,
  getValueColor,
  formatProtocolName,
  getProtocolCategory,
  calculatePerformanceScore,
  downloadData,
  debounce,
  throttle,
  validateEmail,
  validateURL,
  deepClone,
  deepMerge,
  isObject,
  formatCurrency,
  getBrowserInfo,
  getOSInfo,
  generateId,
  sleep,
  retryWithBackoff,
  calculateHash,
  groupBy,
  sortBy,
  filterBy,
  paginate,
  csvToJson,
  jsonToCsv,
  hexToRgb,
  rgbToHex,
  localStorage,
  sessionStorage
};