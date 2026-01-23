import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, setDoc, getDocs, deleteDoc, onSnapshot, query, orderBy } from 'firebase/firestore';
import { getAuth, signInAnonymously } from 'firebase/auth';

// Firebase配置
const firebaseConfig = {
  apiKey: "AIzaSyDVgZPll0m8u4mMjyH0gkVRC7q4SJByBBk",
  authDomain: "yuange-63dee.firebaseapp.com",
  projectId: "yuange-63dee",
  storageBucket: "yuange-63dee.firebasestorage.app",
  messagingSenderId: "177459268819",
  appId: "1:177459268819:web:e6fabc2b13e04f770ad826",
  measurementId: "G-HWF7KWPYFC"
};

// 尝试初始化Firebase
let app, db, auth;
try {
  // 只有当API key不是占位符时才初始化Firebase
  if (firebaseConfig.apiKey && firebaseConfig.apiKey !== "your-api-key") {
    app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);
  } else {
    console.log('Firebase API key未配置，将使用本地存储');
  }
} catch (error) {
  console.log('Firebase初始化失败，将使用本地存储:', error.message);
}

class CloudStorage {
  constructor() {
    this.isOnline = false;
    this.isInitialized = false;
    this.initFirebase();
  }

  async initFirebase() {
    try {
      // 检查Firebase是否已初始化
      if (!auth || !app) {
        console.log('Firebase未初始化，重新尝试初始化');
        // 重新初始化Firebase
        if (firebaseConfig.apiKey && firebaseConfig.apiKey !== "your-api-key") {
          app = initializeApp(firebaseConfig);
          db = getFirestore(app);
          auth = getAuth(app);
        } else {
          console.log('Firebase API key未配置，将使用本地存储');
          this.isInitialized = false;
          this.isOnline = false;
          return;
        }
      }
      
      // 匿名登录
      await signInAnonymously(auth);
      this.isInitialized = true;
      this.isOnline = true;
      console.log('Firebase初始化成功');
    } catch (error) {
      console.log('Firebase初始化失败，将使用本地存储:', error.message);
      console.log('详细错误信息:', error);
      this.isInitialized = false;
      this.isOnline = false;
    }
  }

  // 检查是否在线
  isOnlineStatus() {
    // 移动设备上navigator.onLine可能不太可靠，所以放宽检测条件
    // 如果Firebase已经初始化成功，就认为是在线的
    if (this.isInitialized && this.isOnline) {
      return true;
    }
    // 否则结合浏览器的网络状态检测
    return this.isOnline && navigator.onLine;
  }

  // 保存数据到云端
  async saveToCloud(collectionName, data) {
    if (!this.isOnlineStatus()) {
      console.log('离线状态，无法同步到云端');
      return false;
    }

    try {
      const docRef = doc(db, collectionName, data.id.toString());
      await setDoc(docRef, {
        ...data,
        syncedAt: new Date().toISOString(),
        lastModified: data.lastModified || new Date().toISOString()
      });
      console.log(`${collectionName}数据已同步到云端`);
      return true;
    } catch (error) {
      console.error('云端同步失败:', error);
      return false;
    }
  }

  // 从云端加载数据（带重试机制）
  async loadFromCloud(collectionName, retryCount = 3, retryDelay = 1000) {
    if (!this.isOnlineStatus()) {
      console.log('离线状态，尝试重新初始化Firebase...');
      // 尝试重新初始化Firebase
      await this.initFirebase();
      
      // 如果仍然不在线，返回null
      if (!this.isOnlineStatus()) {
        console.log('仍然处于离线状态，从本地加载数据');
        return null;
      }
    }

    try {
      const querySnapshot = await getDocs(collection(db, collectionName));
      const data = [];
      querySnapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() });
      });
      console.log(`从云端加载${collectionName}数据成功，共${data.length}条记录`);
      return data;
    } catch (error) {
      console.error(`云端数据加载失败 (剩余重试次数: ${retryCount - 1}):`, error);
      
      // 如果还有重试次数，等待一段时间后重试
      if (retryCount > 1) {
        console.log(`等待${retryDelay}ms后重试...`);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
        return this.loadFromCloud(collectionName, retryCount - 1, retryDelay * 2); // 指数退避
      }
      
      return null;
    }
  }

  // 监听云端数据变化
  subscribeToCloud(collectionName, callback) {
    if (!this.isOnlineStatus()) {
      console.log('离线状态，无法监听云端数据');
      return () => {};
    }

    const q = query(collection(db, collectionName), orderBy('lastModified', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = [];
      snapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() });
      });
      callback(data);
    }, (error) => {
      console.error('云端数据监听错误:', error);
    });

    return unsubscribe;
  }

  // 删除云端数据
  async deleteFromCloud(collectionName, id) {
    if (!this.isOnlineStatus()) {
      return false;
    }

    try {
      await deleteDoc(doc(db, collectionName, id.toString()));
      console.log(`云端${collectionName}数据删除成功`);
      return true;
    } catch (error) {
      console.error('云端数据删除失败:', error);
      return false;
    }
  }

  // 数据同步方法
  async syncAllData() {
    if (!this.isOnlineStatus()) {
      console.log('离线状态，无法进行数据同步');
      return false;
    }

    const syncResults = {
      orders: false,
      tastes: false,
      specifications: false,
      customers: false
    };

    try {
      // 同步订单数据
      const orders = JSON.parse(localStorage.getItem('orders')) || [];
      for (const order of orders) {
        await this.saveToCloud('orders', order);
      }
      syncResults.orders = true;

      // 同步口味数据
      const tastes = JSON.parse(localStorage.getItem('tastes')) || [];
      for (const taste of tastes) {
        await this.saveToCloud('tastes', taste);
      }
      syncResults.tastes = true;

      // 同步规格数据
      const specifications = JSON.parse(localStorage.getItem('specifications')) || [];
      for (const spec of specifications) {
        await this.saveToCloud('specifications', spec);
      }
      syncResults.specifications = true;

      console.log('所有数据同步完成:', syncResults);
      return syncResults;
    } catch (error) {
      console.error('数据同步失败:', error);
      return syncResults;
    }
  }

  // 从云端恢复数据
  async restoreFromCloud() {
    try {
      // 首先确保Firebase已初始化
      if (!this.isInitialized || !this.isOnline) {
        console.log('Firebase未初始化，尝试初始化...');
        await this.initFirebase();
      }

      // 从云端加载并保存到本地
      const collections = ['orders', 'tastes', 'specifications', 'activities'];
      let restoreSuccess = false;
      
      for (const collectionName of collections) {
        console.log(`开始从云端恢复${collectionName}数据...`);
        const cloudData = await this.loadFromCloud(collectionName);
        if (cloudData) {
          try {
            // 移动设备上localStorage可能有限制，尝试保存数据
            localStorage.setItem(collectionName, JSON.stringify(cloudData));
            console.log(`${collectionName}数据保存到本地成功`);
            restoreSuccess = true;
          } catch (localStorageError) {
            console.error(`保存${collectionName}到本地失败:`, localStorageError);
            // 如果是localStorage空间不足，尝试只保存最新的数据
            if (localStorageError.name === 'QuotaExceededError' && cloudData.length > 0) {
              console.log('localStorage空间不足，尝试只保存最新的100条记录...');
              const latestData = cloudData.slice(0, 100);
              localStorage.setItem(collectionName, JSON.stringify(latestData));
              console.log(`${collectionName}最新数据保存到本地成功`);
              restoreSuccess = true;
            }
          }
        }
      }

      if (restoreSuccess) {
        console.log('从云端恢复数据完成');
        return true;
      } else {
        console.log('从云端恢复数据失败，没有成功恢复任何数据');
        return false;
      }
    } catch (error) {
      console.error('从云端恢复数据失败:', error);
      console.log('详细错误信息:', error);
      return false;
    }
  }
}

// 创建全局实例
export const cloudStorage = new CloudStorage();

// 工具函数
export const syncUtils = {
  // 自动同步开关
  autoSync: true,
  
  // 设置自动同步
  setAutoSync(enabled) {
    this.autoSync = enabled;
    localStorage.setItem('autoSync', enabled.toString());
  },

  // 获取自动同步设置
  getAutoSync() {
    return localStorage.getItem('autoSync') !== 'false';
  },

  // 监听网络状态变化
  setupNetworkListener() {
    window.addEventListener('online', () => {
      console.log('网络连接恢复');
      if (cloudStorage.isOnlineStatus() && this.autoSync) {
        cloudStorage.syncAllData();
      }
    });

    window.addEventListener('offline', () => {
      console.log('网络连接断开');
    });
  }
};

// 初始化网络监听
syncUtils.setupNetworkListener();