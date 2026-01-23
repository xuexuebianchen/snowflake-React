/**
 * 数据加密工具
 * 使用浏览器内置的Crypto API实现数据加密和解密
 */

const encryptionUtils = {
  // 加密密钥生成和管理
  key: null,
  
  // 初始化加密密钥
  async init() {
    try {
      // 从localStorage获取密钥或生成新密钥
      const storedKey = localStorage.getItem('encryption_key');
      if (storedKey) {
        this.key = await crypto.subtle.importKey(
          'jwk',
          JSON.parse(storedKey),
          { name: 'AES-GCM', length: 256 },
          true,
          ['encrypt', 'decrypt']
        );
      } else {
        // 生成新的AES-GCM密钥
        this.key = await crypto.subtle.generateKey(
          { name: 'AES-GCM', length: 256 },
          true,
          ['encrypt', 'decrypt']
        );
        
        // 导出密钥并存储到localStorage
        const exportedKey = await crypto.subtle.exportKey('jwk', this.key);
        localStorage.setItem('encryption_key', JSON.stringify(exportedKey));
      }
      return true;
    } catch (error) {
      console.error('Encryption key initialization error:', error);
      return false;
    }
  },
  
  // 加密数据
  async encrypt(data) {
    try {
      if (!this.key) {
        await this.init();
      }
      
      // 将数据转换为JSON字符串
      const jsonString = JSON.stringify(data);
      // 将字符串转换为ArrayBuffer
      const dataBuffer = new TextEncoder().encode(jsonString);
      // 生成随机初始化向量
      const iv = crypto.getRandomValues(new Uint8Array(16));
      
      // 加密数据
      const encryptedBuffer = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: iv },
        this.key,
        dataBuffer
      );
      
      // 将加密后的数据和初始化向量转换为Base64字符串
      const encryptedData = this.arrayBufferToBase64(encryptedBuffer);
      const ivString = this.arrayBufferToBase64(iv);
      
      // 返回组合后的加密数据
      return `${encryptedData}:${ivString}`;
    } catch (error) {
      console.error('Encryption error:', error);
      // 加密失败时返回原始数据
      return JSON.stringify(data);
    }
  },
  
  // 解密数据
  async decrypt(encryptedData) {
    try {
      if (!this.key) {
        await this.init();
      }
      
      // 如果数据不是加密格式，直接返回解析后的JSON
      if (!encryptedData.includes(':')) {
        return JSON.parse(encryptedData);
      }
      
      // 分离加密数据和初始化向量
      const [encryptedPart, ivPart] = encryptedData.split(':');
      
      // 将Base64字符串转换为ArrayBuffer
      const encryptedBuffer = this.base64ToArrayBuffer(encryptedPart);
      const ivBuffer = this.base64ToArrayBuffer(ivPart);
      
      // 解密数据
      const decryptedBuffer = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: ivBuffer },
        this.key,
        encryptedBuffer
      );
      
      // 将ArrayBuffer转换为字符串并解析为JSON
      const decryptedString = new TextDecoder().decode(decryptedBuffer);
      return JSON.parse(decryptedString);
    } catch (error) {
      console.error('Decryption error:', error);
      // 解密失败时尝试直接解析原始数据
      try {
        return JSON.parse(encryptedData);
      } catch (parseError) {
        console.error('Failed to parse decrypted data:', parseError);
        return null;
      }
    }
  },
  
  // ArrayBuffer转换为Base64字符串
  arrayBufferToBase64(buffer) {
    const binary = new Uint8Array(buffer);
    let string = '';
    binary.forEach(byte => {
      string += String.fromCharCode(byte);
    });
    return btoa(string);
  },
  
  // Base64字符串转换为ArrayBuffer
  base64ToArrayBuffer(base64) {
    const string = atob(base64);
    const buffer = new ArrayBuffer(string.length);
    const binary = new Uint8Array(buffer);
    for (let i = 0; i < string.length; i++) {
      binary[i] = string.charCodeAt(i);
    }
    return buffer;
  },
  
  // 检查浏览器是否支持加密API
  isSupported() {
    return typeof crypto !== 'undefined' && typeof crypto.subtle !== 'undefined';
  }
};

export default encryptionUtils;