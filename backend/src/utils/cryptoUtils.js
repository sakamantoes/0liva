const crypto = require('crypto');

class CryptoUtils {
  static generateRandomBytes(size) {
    return crypto.randomBytes(size);
  }

  static generateRandomString(length, encoding = 'base64') {
    const bytes = crypto.randomBytes(length);
    return bytes.toString(encoding).slice(0, length);
  }

  static generateHash(data, algorithm = 'sha256', encoding = 'hex') {
    const hash = crypto.createHash(algorithm);
    hash.update(data);
    return hash.digest(encoding);
  }

  static generateHMAC(data, key, algorithm = 'sha256', encoding = 'hex') {
    const hmac = crypto.createHmac(algorithm, key);
    hmac.update(data);
    return hmac.digest(encoding);
  }

  static generateKeyPair(type = 'rsa', options = {}) {
    const defaultOptions = {
      modulusLength: 2048,
      publicKeyEncoding: {
        type: 'spki',
        format: 'pem'
      },
      privateKeyEncoding: {
        type: 'pkcs8',
        format: 'pem'
      }
    };

    return crypto.generateKeyPairSync(type, { ...defaultOptions, ...options });
  }

  static encryptWithPassword(data, password, algorithm = 'aes-256-gcm') {
    const salt = crypto.randomBytes(16);
    const key = crypto.scryptSync(password, salt, 32);
    const iv = crypto.randomBytes(12);
    
    const cipher = crypto.createCipheriv(algorithm, key, iv);
    const encrypted = Buffer.concat([
      cipher.update(data, 'utf8'),
      cipher.final()
    ]);
    const tag = cipher.getAuthTag();
    
    return {
      encrypted: encrypted.toString('base64'),
      salt: salt.toString('base64'),
      iv: iv.toString('base64'),
      tag: tag.toString('base64'),
      algorithm
    };
  }

  static decryptWithPassword(encryptedData, password) {
    const { encrypted, salt, iv, tag, algorithm } = encryptedData;
    
    const key = crypto.scryptSync(password, Buffer.from(salt, 'base64'), 32);
    const decipher = crypto.createDecipheriv(
      algorithm,
      key,
      Buffer.from(iv, 'base64')
    );
    decipher.setAuthTag(Buffer.from(tag, 'base64'));
    
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encrypted, 'base64')),
      decipher.final()
    ]);
    
    return decrypted.toString('utf8');
  }

  static compareTimingSafe(a, b) {
    return crypto.timingSafeEqual(
      Buffer.from(a),
      Buffer.from(b)
    );
  }

  static generateCertificateFingerprint(certificate, algorithm = 'sha256', encoding = 'hex') {
    const cert = certificate.replace(/-----(BEGIN|END) CERTIFICATE-----/g, '').replace(/\n/g, '');
    const certBuffer = Buffer.from(cert, 'base64');
    const hash = crypto.createHash(algorithm);
    hash.update(certBuffer);
    return hash.digest(encoding);
  }

  static verifySignature(data, signature, publicKey, algorithm = 'sha256') {
    const verify = crypto.createVerify(algorithm);
    verify.update(data);
    verify.end();
    return verify.verify(publicKey, signature, 'base64');
  }

  static createSignature(data, privateKey, algorithm = 'sha256') {
    const sign = crypto.createSign(algorithm);
    sign.update(data);
    sign.end();
    return sign.sign(privateKey, 'base64');
  }

  static encryptSymmetric(data, key, algorithm = 'aes-256-gcm') {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(algorithm, key, iv);
    const encrypted = Buffer.concat([
      cipher.update(Buffer.from(data, 'utf8')),
      cipher.final()
    ]);
    const tag = cipher.getAuthTag();
    
    return {
      encrypted: encrypted.toString('base64'),
      iv: iv.toString('base64'),
      tag: tag.toString('base64')
    };
  }

  static decryptSymmetric(encryptedData, key, algorithm = 'aes-256-gcm') {
    const { encrypted, iv, tag } = encryptedData;
    
    const decipher = crypto.createDecipheriv(
      algorithm,
      key,
      Buffer.from(iv, 'base64')
    );
    decipher.setAuthTag(Buffer.from(tag, 'base64'));
    
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encrypted, 'base64')),
      decipher.final()
    ]);
    
    return decrypted.toString('utf8');
  }

  static generateKeyFromPassword(password, salt, keyLength = 32, iterations = 100000) {
    return crypto.pbkdf2Sync(password, salt, iterations, keyLength, 'sha256');
  }

  static encryptJSON(data, key, algorithm = 'aes-256-gcm') {
    const jsonString = JSON.stringify(data);
    return this.encryptSymmetric(jsonString, key, algorithm);
  }

  static decryptJSON(encryptedData, key, algorithm = 'aes-256-gcm') {
    const decrypted = this.decryptSymmetric(encryptedData, key, algorithm);
    return JSON.parse(decrypted);
  }

  static createDigitalEnvelope(data, publicKey, symmetricAlgorithm = 'aes-256-gcm') {
    // Generate symmetric key
    const symmetricKey = crypto.randomBytes(32);
    
    // Encrypt data with symmetric key
    const encryptedData = this.encryptSymmetric(data, symmetricKey, symmetricAlgorithm);
    
    // Encrypt symmetric key with public key
    const encryptedKey = crypto.publicEncrypt(publicKey, symmetricKey);
    
    return {
      encryptedData,
      encryptedKey: encryptedKey.toString('base64'),
      algorithm: symmetricAlgorithm
    };
  }

  static openDigitalEnvelope(envelope, privateKey) {
    // Decrypt symmetric key
    const symmetricKey = crypto.privateDecrypt(
      privateKey,
      Buffer.from(envelope.encryptedKey, 'base64')
    );
    
    // Decrypt data with symmetric key
    return this.decryptSymmetric(envelope.encryptedData, symmetricKey, envelope.algorithm);
  }

  static calculateEntropy(data) {
    const byteCounts = new Array(256).fill(0);
    const totalBytes = data.length;
    
    for (let i = 0; i < totalBytes; i++) {
      byteCounts[data.charCodeAt(i)]++;
    }
    
    let entropy = 0;
    for (let i = 0; i < 256; i++) {
      if (byteCounts[i] > 0) {
        const probability = byteCounts[i] / totalBytes;
        entropy -= probability * Math.log2(probability);
      }
    }
    
    return entropy;
  }

  static validateKeyStrength(key, minEntropy = 3.0) {
    const entropy = this.calculateEntropy(key);
    return {
      entropy,
      strong: entropy >= minEntropy,
      recommendation: entropy >= minEntropy 
        ? 'Key has sufficient entropy'
        : 'Consider using a more random key'
    };
  }

  static generateNonce(size = 12) {
    return crypto.randomBytes(size);
  }

  static constantTimeCompare(a, b) {
    if (a.length !== b.length) {
      return false;
    }
    
    let result = 0;
    for (let i = 0; i < a.length; i++) {
      result |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    
    return result === 0;
  }

  static sanitizeCryptoInput(input) {
    if (typeof input === 'string') {
      // Remove null bytes and trim
      return input.replace(/\0/g, '').trim();
    }
    return input;
  }

  static getCipherInfo(algorithm) {
    const ciphers = {
      'aes-128-cbc': { keyLength: 16, ivLength: 16, blockSize: 16 },
      'aes-192-cbc': { keyLength: 24, ivLength: 16, blockSize: 16 },
      'aes-256-cbc': { keyLength: 32, ivLength: 16, blockSize: 16 },
      'aes-128-gcm': { keyLength: 16, ivLength: 12, blockSize: 16, authTagLength: 16 },
      'aes-256-gcm': { keyLength: 32, ivLength: 12, blockSize: 16, authTagLength: 16 },
      'des-cbc': { keyLength: 8, ivLength: 8, blockSize: 8 },
      'des-ede3-cbc': { keyLength: 24, ivLength: 8, blockSize: 8 },
      'chacha20-poly1305': { keyLength: 32, ivLength: 12, authTagLength: 16 }
    };

    return ciphers[algorithm.toLowerCase()] || null;
  }

  static padPKCS7(data, blockSize) {
    const padding = blockSize - (data.length % blockSize);
    return Buffer.concat([
      data,
      Buffer.alloc(padding, padding)
    ]);
  }

  static unpadPKCS7(data) {
    const padding = data[data.length - 1];
    return data.slice(0, data.length - padding);
  }
}

module.exports = CryptoUtils;