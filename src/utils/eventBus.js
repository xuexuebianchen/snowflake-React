/**
 * 事件总线工具，实现发布/订阅模式
 * 用于模块间数据变更通知
 */
class EventBus {
  constructor() {
    this.events = {};
  }

  /**
   * 订阅事件
   * @param {string} event - 事件名称
   * @param {Function} callback - 回调函数
   * @returns {Object} - 包含unsubscribe方法的对象
   */
  subscribe(event, callback) {
    if (!this.events[event]) {
      this.events[event] = [];
    }
    
    const index = this.events[event].push(callback) - 1;
    
    return {
      unsubscribe: () => {
        this.events[event].splice(index, 1);
        if (this.events[event].length === 0) {
          delete this.events[event];
        }
      }
    };
  }

  /**
   * 发布事件
   * @param {string} event - 事件名称
   * @param {*} data - 事件数据
   */
  publish(event, data) {
    if (this.events[event]) {
      this.events[event].forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in event handler for ${event}:`, error);
        }
      });
    }
  }

  /**
   * 发布数据变更事件
   * @param {string} entity - 实体名称（如orders, tastes等）
   * @param {string} action - 操作类型（如create, update, delete, saveAll）
   * @param {*} data - 变更的数据
   */
  publishDataChange(entity, action, data) {
    const eventName = `data:${entity}:${action}`;
    const globalEventName = 'data:change';
    
    // 发布特定实体的变更事件
    this.publish(eventName, {
      entity,
      action,
      data
    });
    
    // 发布全局数据变更事件
    this.publish(globalEventName, {
      entity,
      action,
      data
    });
  }

  /**
   * 订阅数据变更事件
   * @param {string} entity - 实体名称（可选，不提供则订阅所有实体）
   * @param {string} action - 操作类型（可选，不提供则订阅所有操作）
   * @param {Function} callback - 回调函数
   * @returns {Object} - 包含unsubscribe方法的对象
   */
  subscribeToDataChange(entity, action, callback) {
    // 根据参数构建事件名称
    if (entity && action) {
      // 订阅特定实体的特定操作
      return this.subscribe(`data:${entity}:${action}`, callback);
    } else if (entity) {
      // 订阅特定实体的所有操作
      const unsubscribeMap = {};
      
      // 监听所有可能的操作
      const actions = ['create', 'update', 'delete', 'saveAll', 'sync'];
      actions.forEach(a => {
        unsubscribeMap[a] = this.subscribe(`data:${entity}:${a}`, callback);
      });
      
      return {
        unsubscribe: () => {
          Object.values(unsubscribeMap).forEach(unsub => unsub.unsubscribe());
        }
      };
    } else {
      // 订阅所有实体的所有操作
      return this.subscribe('data:change', callback);
    }
  }
}

// 创建单例实例
const eventBus = new EventBus();

export default eventBus;