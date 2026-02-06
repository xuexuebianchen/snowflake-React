// apiService.js - 后端API服务层，为未来扩展预留接口
// 支持本地存储和后端API的无缝切换



// API配置
const API_CONFIG = {
  // 是否启用后端API（默认启用Firebase云同步）
  enableBackend: true,
  // 使用Firebase作为后端
  useFirebase: true,
  // API基础URL
  baseUrl: process.env.REACT_APP_API_URL || 'http://localhost:3001/api',
  // 请求超时时间（毫秒）
  timeout: 10000,
  // 请求头
  headers: {
    'Content-Type': 'application/json',
    // 可以在这里添加认证信息等
  }
};

// 通用请求方法
const request = async (endpoint, options = {}) => {
  // 如果未启用后端API，直接返回null（由调用方处理降级）
  if (!API_CONFIG.enableBackend) {
    return null;
  }

  const url = `${API_CONFIG.baseUrl}${endpoint}`;
  const config = {
    ...options,
    headers: {
      ...API_CONFIG.headers,
      ...options.headers,
    },
    signal: AbortSignal.timeout(API_CONFIG.timeout),
  };

  try {
    const response = await fetch(url, config);
    
    if (!response.ok) {
      throw new Error(`API请求失败: ${response.status} ${response.statusText}`);
    }
    
    return await response.json();
  } catch (error) {
    if (error.name === 'TimeoutError') {
      console.error('API请求超时:', error);
    } else {
      console.error('API请求错误:', error);
    }
    throw error;
  }
};

// API服务层
const ApiService = {
  // 配置API服务
  configure: (config) => {
    Object.assign(API_CONFIG, config);
  },

  // 获取API配置
  getConfig: () => {
    return { ...API_CONFIG };
  },

  // 订单数据API
  orders: {
    // 获取所有订单
    async getAll() {
      try {
        const data = await request('/orders');
        return data;
      } catch (error) {
        console.error('获取订单列表失败:', error);
        throw error;
      }
    },

    // 根据ID获取订单
    async getById(id) {
      try {
        const data = await request(`/orders/${id}`);
        return data;
      } catch (error) {
        console.error(`获取订单 ${id} 失败:`, error);
        throw error;
      }
    },

    // 创建订单
    async create(orderData) {
      try {
        const data = await request('/orders', {
          method: 'POST',
          body: JSON.stringify(orderData),
        });
        return data;
      } catch (error) {
        console.error('创建订单失败:', error);
        throw error;
      }
    },

    // 更新订单
    async update(id, orderData) {
      try {
        const data = await request(`/orders/${id}`, {
          method: 'PUT',
          body: JSON.stringify(orderData),
        });
        return data;
      } catch (error) {
        console.error(`更新订单 ${id} 失败:`, error);
        throw error;
      }
    },

    // 删除订单
    async delete(id) {
      try {
        await request(`/orders/${id}`, {
          method: 'DELETE',
        });
        return true;
      } catch (error) {
        console.error(`删除订单 ${id} 失败:`, error);
        throw error;
      }
    },

    // 批量获取订单
    async batchGet(ids) {
      try {
        const data = await request('/orders/batch', {
          method: 'POST',
          body: JSON.stringify({ ids }),
        });
        return data;
      } catch (error) {
        console.error('批量获取订单失败:', error);
        throw error;
      }
    },

    // 按日期范围获取订单
    async getByDateRange(startDate, endDate) {
      try {
        const data = await request(`/orders/date-range?start=${startDate}&end=${endDate}`);
        return data;
      } catch (error) {
        console.error('按日期范围获取订单失败:', error);
        throw error;
      }
    },

    // 获取订单统计信息
    async getStatistics(startDate, endDate) {
      try {
        const data = await request(`/orders/statistics?start=${startDate}&end=${endDate}`);
        return data;
      } catch (error) {
        console.error('获取订单统计信息失败:', error);
        throw error;
      }
    }
  },

  // 口味数据API
  tastes: {
    // 获取所有口味
    async getAll() {
      try {
        const data = await request('/tastes');
        return data;
      } catch (error) {
        console.error('获取口味列表失败:', error);
        throw error;
      }
    },

    // 根据ID获取口味
    async getById(id) {
      try {
        const data = await request(`/tastes/${id}`);
        return data;
      } catch (error) {
        console.error(`获取口味 ${id} 失败:`, error);
        throw error;
      }
    },

    // 创建口味
    async create(tasteData) {
      try {
        const data = await request('/tastes', {
          method: 'POST',
          body: JSON.stringify(tasteData),
        });
        return data;
      } catch (error) {
        console.error('创建口味失败:', error);
        throw error;
      }
    },

    // 更新口味
    async update(id, tasteData) {
      try {
        const data = await request(`/tastes/${id}`, {
          method: 'PUT',
          body: JSON.stringify(tasteData),
        });
        return data;
      } catch (error) {
        console.error(`更新口味 ${id} 失败:`, error);
        throw error;
      }
    },

    // 删除口味
    async delete(id) {
      try {
        await request(`/tastes/${id}`, {
          method: 'DELETE',
        });
        return true;
      } catch (error) {
        console.error(`删除口味 ${id} 失败:`, error);
        throw error;
      }
    }
  },

  // 规格数据API
  specifications: {
    // 获取所有规格
    async getAll() {
      try {
        const data = await request('/specifications');
        return data;
      } catch (error) {
        console.error('获取规格列表失败:', error);
        throw error;
      }
    },

    // 根据ID获取规格
    async getById(id) {
      try {
        const data = await request(`/specifications/${id}`);
        return data;
      } catch (error) {
        console.error(`获取规格 ${id} 失败:`, error);
        throw error;
      }
    },

    // 创建规格
    async create(specData) {
      try {
        const data = await request('/specifications', {
          method: 'POST',
          body: JSON.stringify(specData),
        });
        return data;
      } catch (error) {
        console.error('创建规格失败:', error);
        throw error;
      }
    },

    // 更新规格
    async update(id, specData) {
      try {
        const data = await request(`/specifications/${id}`, {
          method: 'PUT',
          body: JSON.stringify(specData),
        });
        return data;
      } catch (error) {
        console.error(`更新规格 ${id} 失败:`, error);
        throw error;
      }
    },

    // 删除规格
    async delete(id) {
      try {
        await request(`/specifications/${id}`, {
          method: 'DELETE',
        });
        return true;
      } catch (error) {
        console.error(`删除规格 ${id} 失败:`, error);
        throw error;
      }
    }
  },

  // 活动数据API
  activities: {
    // 获取所有活动
    async getAll() {
      try {
        const data = await request('/activities');
        return data;
      } catch (error) {
        console.error('获取活动列表失败:', error);
        throw error;
      }
    },

    // 根据ID获取活动
    async getById(id) {
      try {
        const data = await request(`/activities/${id}`);
        return data;
      } catch (error) {
        console.error(`获取活动 ${id} 失败:`, error);
        throw error;
      }
    },

    // 创建活动
    async create(activityData) {
      try {
        const data = await request('/activities', {
          method: 'POST',
          body: JSON.stringify(activityData),
        });
        return data;
      } catch (error) {
        console.error('创建活动失败:', error);
        throw error;
      }
    },

    // 更新活动
    async update(id, activityData) {
      try {
        const data = await request(`/activities/${id}`, {
          method: 'PUT',
          body: JSON.stringify(activityData),
        });
        return data;
      } catch (error) {
        console.error(`更新活动 ${id} 失败:`, error);
        throw error;
      }
    },

    // 删除活动
    async delete(id) {
      try {
        await request(`/activities/${id}`, {
          method: 'DELETE',
        });
        return true;
      } catch (error) {
        console.error(`删除活动 ${id} 失败:`, error);
        throw error;
      }
    },

    // 获取当前生效的活动
    async getActive() {
      try {
        const data = await request('/activities/active');
        return data;
      } catch (error) {
        console.error('获取当前生效活动失败:', error);
        throw error;
      }
    }
  },

  // 配送费用API
  shippingCost: {
    // 获取配送费用设置
    async get() {
      try {
        const data = await request('/shipping-cost');
        return data;
      } catch (error) {
        console.error('获取配送费用设置失败:', error);
        throw error;
      }
    },

    // 更新配送费用设置
    async update(shippingData) {
      try {
        const data = await request('/shipping-cost', {
          method: 'PUT',
          body: JSON.stringify(shippingData),
        });
        return data;
      } catch (error) {
        console.error('更新配送费用设置失败:', error);
        throw error;
      }
    }
  },

  // 客户数据API
  customers: {
    // 获取所有客户
    async getAll() {
      try {
        const data = await request('/customers');
        return data;
      } catch (error) {
        console.error('获取客户列表失败:', error);
        throw error;
      }
    },

    // 根据ID获取客户
    async getById(id) {
      try {
        const data = await request(`/customers/${id}`);
        return data;
      } catch (error) {
        console.error(`获取客户 ${id} 失败:`, error);
        throw error;
      }
    },

    // 创建客户
    async create(customerData) {
      try {
        const data = await request('/customers', {
          method: 'POST',
          body: JSON.stringify(customerData),
        });
        return data;
      } catch (error) {
        console.error('创建客户失败:', error);
        throw error;
      }
    },

    // 更新客户
    async update(id, customerData) {
      try {
        const data = await request(`/customers/${id}`, {
          method: 'PUT',
          body: JSON.stringify(customerData),
        });
        return data;
      } catch (error) {
        console.error(`更新客户 ${id} 失败:`, error);
        throw error;
      }
    },

    // 删除客户
    async delete(id) {
      try {
        await request(`/customers/${id}`, {
          method: 'DELETE',
        });
        return true;
      } catch (error) {
        console.error(`删除客户 ${id} 失败:`, error);
        throw error;
      }
    },

    // 获取客户统计信息
    async getStatistics() {
      try {
        const data = await request('/customers/statistics');
        return data;
      } catch (error) {
        console.error('获取客户统计信息失败:', error);
        throw error;
      }
    }
  },

  // 销售分析API
  analytics: {
    // 获取销售汇总数据
    async getSummary(startDate, endDate) {
      try {
        const data = await request(`/analytics/summary?start=${startDate}&end=${endDate}`);
        return data;
      } catch (error) {
        console.error('获取销售汇总数据失败:', error);
        throw error;
      }
    },

    // 获取每日销售统计
    async getDailyStats(startDate, endDate) {
      try {
        const data = await request(`/analytics/daily?start=${startDate}&end=${endDate}`);
        return data;
      } catch (error) {
        console.error('获取每日销售统计失败:', error);
        throw error;
      }
    },

    // 获取口味销售统计
    async getTasteStats(startDate, endDate) {
      try {
        const data = await request(`/analytics/tastes?start=${startDate}&end=${endDate}`);
        return data;
      } catch (error) {
        console.error('获取口味销售统计失败:', error);
        throw error;
      }
    },

    // 获取规格销售统计
    async getSpecStats(startDate, endDate) {
      try {
        const data = await request(`/analytics/specs?start=${startDate}&end=${endDate}`);
        return data;
      } catch (error) {
        console.error('获取规格销售统计失败:', error);
        throw error;
      }
    }
  },

  // 备份与恢复API
  backup: {
    // 创建备份
    async create() {
      try {
        const data = await request('/backup', {
          method: 'POST',
        });
        return data;
      } catch (error) {
        console.error('创建备份失败:', error);
        throw error;
      }
    },

    // 获取所有备份
    async getAll() {
      try {
        const data = await request('/backup');
        return data;
      } catch (error) {
        console.error('获取备份列表失败:', error);
        throw error;
      }
    },

    // 恢复备份
    async restore(backupId) {
      try {
        const data = await request(`/backup/${backupId}/restore`, {
          method: 'POST',
        });
        return data;
      } catch (error) {
        console.error(`恢复备份 ${backupId} 失败:`, error);
        throw error;
      }
    },

    // 删除备份
    async delete(backupId) {
      try {
        await request(`/backup/${backupId}`, {
          method: 'DELETE',
        });
        return true;
      } catch (error) {
        console.error(`删除备份 ${backupId} 失败:`, error);
        throw error;
      }
    }
  }
};

export default ApiService;