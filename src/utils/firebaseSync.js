// firebaseSync.js - Firebase 实时同步服务
import { cloudStorage } from './cloudStorage';
import eventBus from './eventBus';

class FirebaseSyncService {
  constructor() {
    this.isEnabled = true;
    this.syncInProgress = false;
    this.listeners = new Map();
    this.lastSyncTime = {};
    this.initSync();
  }

  // 初始化同步服务
  async initSync() {
    console.log('🔥 初始化 Firebase 实时同步服务...');
    
    // 等待 Firebase 初始化
    await cloudStorage.initFirebase();
    
    if (!cloudStorage.isOnlineStatus()) {
      console.log('⚠️ Firebase 未连接,将使用本地存储');
      return;
    }

    console.log('✅ Firebase 已连接,启用实时同步');
    
    // 订阅本地数据变更事件,自动上传到云端
    this.subscribeToLocalChanges();
    
    // 监听云端数据变化,自动更新本地
    this.subscribeToCloudChanges();
  }

  // 订阅本地数据变更,自动上传到云端
  subscribeToLocalChanges() {
    const collections = ['orders', 'tastes', 'specifications', 'customers', 'recipes', 'materials', 'packaging'];
    
    collections.forEach(collectionName => {
      eventBus.subscribeToDataChange(collectionName, null, async ({ entity, action, data }) => {
        if (!this.isEnabled || !cloudStorage.isOnlineStatus()) {
          return;
        }

        console.log(`📤 本地数据变更: ${entity} - ${action}`, data);

        try {
          switch (action) {
            case 'create':
            case 'update':
              // 上传到云端
              await cloudStorage.saveToCloud(entity, data);
              console.log(`✅ 已同步到云端: ${entity}`, data.id);
              break;
            
            case 'delete':
              // 从云端删除
              await cloudStorage.deleteFromCloud(entity, data.id);
              console.log(`✅ 已从云端删除: ${entity}`, data.id);
              break;
            
            case 'saveAll':
              // 批量上传
              if (Array.isArray(data)) {
                for (const item of data) {
                  await cloudStorage.saveToCloud(entity, item);
                }
                console.log(`✅ 批量同步到云端: ${entity}, 共 ${data.length} 条`);
              }
              break;
          }
        } catch (error) {
          console.error(`❌ 同步到云端失败: ${entity}`, error);
        }
      });
    });

    console.log('✅ 已订阅本地数据变更事件');
  }

  // 监听云端数据变化,自动更新本地
  subscribeToCloudChanges() {
    const collections = ['orders', 'tastes', 'specifications', 'customers', 'recipes', 'materials', 'packaging'];
    
    collections.forEach(collectionName => {
      const unsubscribe = cloudStorage.subscribeToCloud(collectionName, (cloudData) => {
        if (!this.isEnabled || this.syncInProgress) {
          return;
        }

        console.log(`📥 云端数据变更: ${collectionName}, 共 ${cloudData.length} 条`);

        try {
          // 获取本地数据
          const localData = JSON.parse(localStorage.getItem(collectionName) || '[]');
          
          // 比较并合并数据
          const mergedData = this.mergeData(localData, cloudData);
          
          // 更新本地存储
          localStorage.setItem(collectionName, JSON.stringify(mergedData));
          
          // 触发数据变更事件,通知UI更新
          eventBus.emit('dataChange', {
            entity: collectionName,
            action: 'sync',
            data: mergedData
          });
          
          console.log(`✅ 已从云端同步: ${collectionName}`);
        } catch (error) {
          console.error(`❌ 从云端同步失败: ${collectionName}`, error);
        }
      });

      this.listeners.set(collectionName, unsubscribe);
    });

    console.log('✅ 已订阅云端数据变更事件');
  }

  // 合并本地和云端数据
  mergeData(localData, cloudData) {
    const merged = new Map();
    
    // 添加本地数据
    localData.forEach(item => {
      merged.set(item.id, {
        ...item,
        _source: 'local',
        _timestamp: new Date(item.lastModified || item.createdAt || 0).getTime()
      });
    });
    
    // 合并云端数据(云端数据优先)
    cloudData.forEach(item => {
      const localItem = merged.get(item.id);
      const cloudTimestamp = new Date(item.lastModified || item.syncedAt || 0).getTime();
      
      if (!localItem || cloudTimestamp > localItem._timestamp) {
        // 云端数据更新,使用云端数据
        merged.set(item.id, {
          ...item,
          _source: 'cloud',
          _timestamp: cloudTimestamp
        });
      }
    });
    
    // 转换回数组,移除临时字段
    return Array.from(merged.values()).map(item => {
      const { _source, _timestamp, ...cleanItem } = item;
      return cleanItem;
    });
  }

  // 启用/禁用自动同步
  setEnabled(enabled) {
    this.isEnabled = enabled;
    console.log(`🔄 自动同步已${enabled ? '启用' : '禁用'}`);
  }

  // 手动触发全量同步
  async manualSync() {
    if (this.syncInProgress) {
      console.log('⚠️ 同步正在进行中...');
      return false;
    }

    this.syncInProgress = true;
    console.log('🔄 开始手动全量同步...');

    try {
      // 1. 上传本地数据到云端
      await cloudStorage.syncAllData();
      
      // 2. 从云端下载数据到本地
      await cloudStorage.restoreFromCloud();
      
      console.log('✅ 手动同步完成');
      return true;
    } catch (error) {
      console.error('❌ 手动同步失败:', error);
      return false;
    } finally {
      this.syncInProgress = false;
    }
  }

  // 清理监听器
  cleanup() {
    this.listeners.forEach(unsubscribe => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    });
    this.listeners.clear();
    console.log('🧹 已清理所有监听器');
  }
}

// 创建全局实例
export const firebaseSyncService = new FirebaseSyncService();

// 导出便捷方法
export const enableAutoSync = (enabled) => firebaseSyncService.setEnabled(enabled);
export const manualSync = () => firebaseSyncService.manualSync();

export default firebaseSyncService;

