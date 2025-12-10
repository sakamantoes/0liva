class ProtocolConfig {
  constructor() {
    this.configs = {
      'AES-128-CBC': {
        name: 'Advanced Encryption Standard 128-bit CBC',
        keyLength: 128,
        blockSize: 128,
        mode: 'CBC',
        ivRequired: true,
        secure: true,
        recommended: true,
        year: 2001,
        vulnerabilities: ['Padding oracle attacks if not implemented properly'],
        useCases: ['TLS', 'VPN', 'Disk encryption'],
        performance: {
          speed: 'fast',
          memory: 'moderate',
          cpu: 'moderate'
        }
      },
      'AES-192-CBC': {
        name: 'Advanced Encryption Standard 192-bit CBC',
        keyLength: 192,
        blockSize: 128,
        mode: 'CBC',
        ivRequired: true,
        secure: true,
        recommended: true,
        year: 2001,
        vulnerabilities: ['Padding oracle attacks if not implemented properly'],
        useCases: ['High-security communications', 'Government systems'],
        performance: {
          speed: 'fast',
          memory: 'moderate',
          cpu: 'moderate'
        }
      },
      'AES-256-CBC': {
        name: 'Advanced Encryption Standard 256-bit CBC',
        keyLength: 256,
        blockSize: 128,
        mode: 'CBC',
        ivRequired: true,
        secure: true,
        recommended: true,
        year: 2001,
        vulnerabilities: ['Padding oracle attacks if not implemented properly'],
        useCases: ['Top-secret communications', 'Financial transactions'],
        performance: {
          speed: 'fast',
          memory: 'moderate',
          cpu: 'high'
        }
      },
      'AES-128-GCM': {
        name: 'Advanced Encryption Standard 128-bit GCM',
        keyLength: 128,
        blockSize: 128,
        mode: 'GCM',
        ivRequired: true,
        secure: true,
        recommended: true,
        year: 2007,
        vulnerabilities: ['Nonce reuse vulnerability'],
        useCases: ['TLS 1.3', 'Real-time communications'],
        performance: {
          speed: 'very fast',
          memory: 'low',
          cpu: 'low'
        }
      },
      'AES-256-GCM': {
        name: 'Advanced Encryption Standard 256-bit GCM',
        keyLength: 256,
        blockSize: 128,
        mode: 'GCM',
        ivRequired: true,
        secure: true,
        recommended: true,
        year: 2007,
        vulnerabilities: ['Nonce reuse vulnerability'],
        useCases: ['High-security TLS', 'VPN'],
        performance: {
          speed: 'very fast',
          memory: 'low',
          cpu: 'moderate'
        }
      },
      'DES-CBC': {
        name: 'Data Encryption Standard CBC',
        keyLength: 56,
        blockSize: 64,
        mode: 'CBC',
        ivRequired: true,
        secure: false,
        recommended: false,
        year: 1977,
        vulnerabilities: ['Brute-force attacks', 'Weak key schedule'],
        useCases: ['Legacy systems only'],
        performance: {
          speed: 'slow',
          memory: 'high',
          cpu: 'high'
        }
      },
      '3DES-CBC': {
        name: 'Triple Data Encryption Standard CBC',
        keyLength: 168,
        blockSize: 64,
        mode: 'CBC',
        ivRequired: true,
        secure: false,
        recommended: false,
        year: 1998,
        vulnerabilities: ['Meet-in-the-middle attacks', 'Slow'],
        useCases: ['Legacy systems only'],
        performance: {
          speed: 'very slow',
          memory: 'high',
          cpu: 'very high'
        }
      },
      'RSA-OAEP': {
        name: 'RSA with Optimal Asymmetric Encryption Padding',
        keyLength: 2048,
        asymmetric: true,
        secure: true,
        recommended: true,
        year: 1994,
        vulnerabilities: ['Timing attacks if not implemented properly'],
        useCases: ['Key exchange', 'Digital signatures'],
        performance: {
          speed: 'slow',
          memory: 'high',
          cpu: 'high'
        }
      },
      'RSA-PKCS1': {
        name: 'RSA with PKCS#1 v1.5 Padding',
        keyLength: 2048,
        asymmetric: true,
        secure: false,
        recommended: false,
        year: 1993,
        vulnerabilities: ['Padding oracle attacks'],
        useCases: ['Legacy systems only'],
        performance: {
          speed: 'slow',
          memory: 'high',
          cpu: 'high'
        }
      },
      'ChaCha20-Poly1305': {
        name: 'ChaCha20 Stream Cipher with Poly1305 MAC',
        keyLength: 256,
        streamCipher: true,
        ivRequired: true,
        secure: true,
        recommended: true,
        year: 2008,
        vulnerabilities: ['Nonce reuse vulnerability'],
        useCases: ['TLS 1.3', 'Mobile devices', 'High-performance systems'],
        performance: {
          speed: 'extremely fast',
          memory: 'very low',
          cpu: 'very low'
        }
      }
    };
  }

  getAllConfigs() {
    return this.configs;
  }

  getConfig(protocol) {
    return this.configs[protocol] || null;
  }

  getSecureProtocols() {
    return Object.entries(this.configs)
      .filter(([_, config]) => config.secure && config.recommended)
      .map(([protocol, config]) => ({ protocol, ...config }));
  }

  getProtocolsByCategory(category) {
    const categories = {
      symmetric: ['AES-128-CBC', 'AES-192-CBC', 'AES-256-CBC', 'AES-128-GCM', 'AES-256-GCM', 'DES-CBC', '3DES-CBC', 'ChaCha20-Poly1305'],
      asymmetric: ['RSA-OAEP', 'RSA-PKCS1'],
      authenticated: ['AES-128-GCM', 'AES-256-GCM', 'ChaCha20-Poly1305'],
      block: ['AES-128-CBC', 'AES-192-CBC', 'AES-256-CBC', 'AES-128-GCM', 'AES-256-GCM', 'DES-CBC', '3DES-CBC'],
      stream: ['ChaCha20-Poly1305']
    };

    return categories[category] || [];
  }

  compareProtocols(protocols) {
    return protocols.map(protocol => {
      const config = this.getConfig(protocol);
      if (!config) return null;
      
      return {
        protocol,
        ...config,
        securityScore: this.calculateSecurityScore(config),
        performanceScore: this.calculatePerformanceScore(config)
      };
    }).filter(Boolean);
  }

  calculateSecurityScore(config) {
    let score = 100;
    
    // Deduct points for vulnerabilities
    if (config.vulnerabilities && config.vulnerabilities.length > 0) {
      score -= config.vulnerabilities.length * 10;
    }
    
    // Add points for modern protocols
    if (config.year >= 2000) {
      score += 20;
    }
    
    // Add points for recommended status
    if (config.recommended) {
      score += 30;
    }
    
    // Deduct points for insecure protocols
    if (!config.secure) {
      score -= 40;
    }
    
    return Math.max(0, Math.min(100, score));
  }

  calculatePerformanceScore(config) {
    const performanceMap = {
      speed: { 'extremely fast': 100, 'very fast': 90, 'fast': 80, 'moderate': 60, 'slow': 40, 'very slow': 20 },
      memory: { 'very low': 100, 'low': 90, 'moderate': 70, 'high': 40, 'very high': 20 },
      cpu: { 'very low': 100, 'low': 90, 'moderate': 70, 'high': 40, 'very high': 20 }
    };
    
    const scores = Object.entries(config.performance || {}).map(([key, value]) => {
      return performanceMap[key]?.[value] || 50;
    });
    
    return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  }

  getRecommendations(requirements = {}) {
    const { 
      securityLevel = 'high',
      performance = 'balanced',
      environment = 'general'
    } = requirements;

    let recommendations = [];

    if (securityLevel === 'highest') {
      recommendations = ['AES-256-GCM', 'ChaCha20-Poly1305'];
    } else if (securityLevel === 'high') {
      recommendations = ['AES-256-CBC', 'AES-128-GCM', 'RSA-OAEP'];
    } else if (performance === 'high') {
      recommendations = ['ChaCha20-Poly1305', 'AES-128-GCM'];
    } else if (environment === 'mobile') {
      recommendations = ['ChaCha20-Poly1305', 'AES-128-GCM'];
    } else {
      recommendations = ['AES-256-GCM', 'AES-128-GCM', 'ChaCha20-Poly1305'];
    }

    return recommendations.map(protocol => ({
      protocol,
      config: this.getConfig(protocol),
      securityScore: this.calculateSecurityScore(this.getConfig(protocol)),
      performanceScore: this.calculatePerformanceScore(this.getConfig(protocol))
    }));
  }
}

module.exports = new ProtocolConfig();