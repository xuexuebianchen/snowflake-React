// DataService.js - 统一的数据访问服务层
import validationUtils from './validationUtils';
import eventBus from './eventBus';

import ApiService from './apiService';

// 口味名称映射常量
const TASTE_NAME_MAP = {
  '全口味': '全家福',
  '纯奥利奥奶芙(无小料)': '纯奥利奥奶芙',
  '抹茶双响炮': '五十铃抹茶双响炮',
  '巧克力草莓': '加浓巧克力草莓'
};

// 初始化默认配方
function initializeDefaultRecipes() {
  const defaultRecipes = [
    {
      name: '蔓越莓坚果',
      ingredients: [
        { material: '黄油', amount: 20 },
        { material: '椰子油', amount: 10 },
        { material: '棉花糖', amount: 100 },
        { material: '奶粉', amount: 20 },
        { material: '饼干', amount: 50 },
        { material: '巴旦木', amount: 15 },
        { material: '蓝瓜子', amount: 15 },
        { material: '蔓越莓', amount: 25 }
      ]
    },
    {
      name: '厚乳草莓巴旦木',
      ingredients: [
        { material: '黄油', amount: 20 },
        { material: '椰子油', amount: 10 },
        { material: '棉花糖', amount: 100 },
        { material: '奶粉', amount: 20 },
        { material: '饼干', amount: 50 },
        { material: '巴旦木', amount: 15 },
        { material: '蓝瓜子', amount: 15 },
        { material: '草莓干', amount: 20 },
        { material: '草莓粉', amount: 4 }
      ]
    },
    {
      name: '奥利奥草莓',
      ingredients: [
        { material: '黄油', amount: 20 },
        { material: '椰子油', amount: 10 },
        { material: '棉花糖', amount: 100 },
        { material: '奶粉', amount: 20 },
        { material: '奥利奥', amount: 70 },
        { material: '草莓干', amount: 25 }
      ]
    },
    {
      name: '加浓巧克力草莓',
      ingredients: [
        { material: '黄油', amount: 20 },
        { material: '椰子油', amount: 10 },
        { material: '棉花糖', amount: 100 },
        { material: '奶粉', amount: 20 },
        { material: '饼干', amount: 50 },
        { material: '巴旦木', amount: 15 },
        { material: '蓝瓜子', amount: 15 },
        { material: '巧克力', amount: 15 },
        { material: '巧克力粉', amount: 4 },
        { material: '草莓干', amount: 20 }
      ]
    },
    {
      name: '厚乳芒果坚果',
      ingredients: [
        { material: '黄油', amount: 20 },
        { material: '椰子油', amount: 10 },
        { material: '棉花糖', amount: 100 },
        { material: '奶粉', amount: 20 },
        { material: '饼干', amount: 50 },
        { material: '巴旦木', amount: 15 },
        { material: '蓝瓜子', amount: 15 },
        { material: '芒果', amount: 25 }
      ]
    },
    {
      name: '纯奥利奥奶芙',
      ingredients: [
        { material: '黄油', amount: 20 },
        { material: '椰子油', amount: 10 },
        { material: '棉花糖', amount: 100 },
        { material: '奶粉', amount: 20 },
        { material: '奥利奥', amount: 80 }
      ]
    },
    {
      name: '薄荷双重奥利奥',
      ingredients: [
        { material: '黄油', amount: 20 },
        { material: '椰子油', amount: 10 },
        { material: '棉花糖', amount: 100 },
        { material: '奶粉', amount: 20 },
        { material: '奥利奥', amount: 70 },
        { material: '薄荷糖浆', amount: 5 }
      ]
    },
    {
      name: '薄荷巧克力奥利奥',
      ingredients: [
        { material: '黄油', amount: 20 },
        { material: '椰子油', amount: 10 },
        { material: '棉花糖', amount: 100 },
        { material: '奶粉', amount: 20 },
        { material: '奥利奥', amount: 70 },
        { material: '巧克力', amount: 15 },
        { material: '薄荷糖浆', amount: 5 }
      ]
    },
    {
      name: '五十铃抹茶草莓',
      ingredients: [
        { material: '黄油', amount: 20 },
        { material: '椰子油', amount: 10 },
        { material: '棉花糖', amount: 100 },
        { material: '奶粉', amount: 20 },
        { material: '饼干', amount: 50 },
        { material: '抹茶粉', amount: 5 },
        { material: '草莓干', amount: 25 }
      ]
    },
    {
      name: '五十铃抹茶奥利奥草莓',
      ingredients: [
        { material: '黄油', amount: 20 },
        { material: '椰子油', amount: 10 },
        { material: '棉花糖', amount: 100 },
        { material: '奶粉', amount: 20 },
        { material: '奥利奥', amount: 60 },
        { material: '抹茶粉', amount: 5 },
        { material: '草莓干', amount: 25 }
      ]
    },
    {
      name: '五十铃抹茶奥利奥蔓越莓',
      ingredients: [
        { material: '黄油', amount: 20 },
        { material: '椰子油', amount: 10 },
        { material: '棉花糖', amount: 100 },
        { material: '奶粉', amount: 20 },
        { material: '奥利奥', amount: 60 },
        { material: '抹茶粉', amount: 5 },
        { material: '蔓越莓', amount: 25 }
      ]
    },
    {
      name: '生椰拿铁',
      ingredients: [
        { material: '黄油', amount: 20 },
        { material: '椰子油', amount: 10 },
        { material: '棉花糖', amount: 100 },
        { material: '奶粉', amount: 20 },
        { material: '饼干', amount: 50 },
        { material: '椰子粉', amount: 10 },
        { material: '咖啡粉', amount: 5 }
      ]
    },
    {
      name: '芒果生椰厚乳',
      ingredients: [
        { material: '黄油', amount: 20 },
        { material: '椰子油', amount: 10 },
        { material: '棉花糖', amount: 100 },
        { material: '奶粉', amount: 20 },
        { material: '饼干', amount: 50 },
        { material: '椰子粉', amount: 10 },
        { material: '芒果', amount: 25 }
      ]
    },
    {
      name: '4倍巧克力布朗尼',
      ingredients: [
        { material: '黄油', amount: 20 },
        { material: '椰子油', amount: 10 },
        { material: '棉花糖', amount: 100 },
        { material: '奶粉', amount: 20 },
        { material: '饼干', amount: 50 },
        { material: '巧克力', amount: 30 },
        { material: '巧克力粉', amount: 8 }
      ]
    },
    {
      name: '海苔咸蛋黄肉松',
      ingredients: [
        { material: '黄油', amount: 20 },
        { material: '椰子油', amount: 10 },
        { material: '棉花糖', amount: 100 },
        { material: '奶粉', amount: 20 },
        { material: '饼干', amount: 50 },
        { material: '海苔', amount: 10 },
        { material: '咸蛋黄', amount: 15 },
        { material: '肉松', amount: 20 }
      ]
    },
    {
      name: '全家福',
      ingredients: [
        { material: '黄油', amount: 20 },
        { material: '椰子油', amount: 10 },
        { material: '棉花糖', amount: 100 },
        { material: '奶粉', amount: 20 },
        { material: '饼干', amount: 40 },
        { material: '奥利奥', amount: 30 },
        { material: '草莓干', amount: 15 },
        { material: '蔓越莓', amount: 15 },
        { material: '巴旦木', amount: 10 },
        { material: '蓝瓜子', amount: 10 }
      ]
    },
    {
      name: '五十铃抹茶双响炮',
      ingredients: [
        { material: '黄油', amount: 20 },
        { material: '椰子油', amount: 10 },
        { material: '棉花糖', amount: 100 },
        { material: '奶粉', amount: 20 },
        { material: '饼干', amount: 50 },
        { material: '抹茶粉', amount: 5 },
        { material: '草莓干', amount: 15 },
        { material: '蔓越莓', amount: 15 }
      ]
    },
    {
      name: '香芋紫薯酸奶',
      ingredients: [
        { material: '黄油', amount: 20 },
        { material: '椰子油', amount: 10 },
        { material: '棉花糖', amount: 100 },
        { material: '奶粉', amount: 20 },
        { material: '饼干', amount: 50 },
        { material: '香芋粉', amount: 10 },
        { material: '紫薯粉', amount: 10 },
        { material: '酸奶粉', amount: 5 }
      ]
    },
    {
      name: '五十铃抹茶无花果',
      ingredients: [
        { material: '黄油', amount: 20 },
        { material: '椰子油', amount: 10 },
        { material: '棉花糖', amount: 100 },
        { material: '奶粉', amount: 20 },
        { material: '饼干', amount: 50 },
        { material: '抹茶粉', amount: 5 },
        { material: '无花果', amount: 25 }
      ]
    },
    {
      name: '中奖',
      ingredients: [
        { material: '黄油', amount: 20 },
        { material: '椰子油', amount: 10 },
        { material: '棉花糖', amount: 100 },
        { material: '奶粉', amount: 20 },
        { material: '饼干', amount: 50 },
        { material: '草莓干', amount: 15 },
        { material: '蔓越莓', amount: 15 }
      ]
    },
    {
      name: '纯奥利奥蛋糕',
      ingredients: [
        { material: '黄油', amount: 20 },
        { material: '椰子油', amount: 10 },
        { material: '棉花糖', amount: 100 },
        { material: '奶粉', amount: 20 },
        { material: '奥利奥', amount: 90 }
      ]
    }
  ];

  // 为每个配方添加ID和计算总重量
  return defaultRecipes.map(recipe => {
    const totalWeight = recipe.ingredients.reduce((sum, ing) => sum + ing.amount, 0);
    return {
      ...recipe,
      id: `recipe_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      totalWeight,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  });
}

// 基础localStorage操作封装
const storage = {
  // 获取数据
  get: (key, defaultValue = null) => {
    try {
      const value = localStorage.getItem(key);
      if (value) {
        // 如果value已经是对象（例如，由localStorageMock返回），直接返回
        if (typeof value === 'object') {
          return value;
        }
        // 否则尝试解析为JSON
        return JSON.parse(value);
      }
      return defaultValue;
    } catch (error) {
      console.error(`Error getting data for key '${key}':`, error);
      return defaultValue;
    }
  },

  // 设置数据
  set: (key, value) => {
    try {
      // 保持同步接口，不进行加密
      // 加密功能将在单独的异步API中提供
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`Error setting data for key '${key}':`, error);
      return false;
    }
  },

  // 删除数据
  remove: (key) => {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error(`Error removing data for key '${key}':`, error);
      return false;
    }
  },

  // 清空所有数据
  clear: () => {
    try {
      localStorage.clear();
      return true;
    } catch (error) {
      console.error('Error clearing localStorage:', error);
      return false;
    }
  },

  // 获取所有键
  keys: () => {
    try {
      return Object.keys(localStorage);
    } catch (error) {
      console.error('Error getting localStorage keys:', error);
      return [];
    }
  }
};

// DataService - 业务数据访问层
const DataService = {
  // 配置服务
  configure: (config) => {
    if (config.api) {
      ApiService.configure(config.api);
    }
  },
  
  // 获取API配置
  getApiConfig: () => {
    return ApiService.getConfig();
  },
  // 订单数据操作
  orders: {
    // 同步方法 - 本地存储
    getAll: () => {
      try {
        let orders = storage.get('orders', []);
        
        // 打印订单数据结构
        console.log('Raw orders from localStorage:', orders);
        
        // 自动转换全口味为全家福
        orders = orders.map(order => {
          // 打印每个订单的结构
          console.log('Order structure:', {
            id: order.id,
            customerName: order.customerName,
            orderDate: order.orderDate,
            packageSize: order.packageSize,
            actualPrice: order.actualPrice,
            totalCost: order.totalCost,
            materialCost: order.materialCost,
            packagingCost: order.packagingCost,
            profit: order.profit,
            selectedTastes: order.selectedTastes,
            createdAt: order.createdAt
          });
          
          // 检查订单是否有制作清单
          if (order.productionList && Array.isArray(order.productionList)) {
            // 更新制作清单中的口味名称
            const updatedProductionList = order.productionList.map(item => {
              const newTaste = TASTE_NAME_MAP[item.taste] || item.taste;
              if (newTaste !== item.taste) {
                return { ...item, taste: newTaste };
              }
              return item;
            });
            
            // 更新订单
            return {
              ...order,
              productionList: updatedProductionList,
              // 如果订单是全口味，标记为全家福订单
              isFamilyBox: order.isFamilyBox || order.productionList.some(item => item.taste === '全口味')
            };
          }
          
          // 检查订单是否直接有taste字段
          if (order.taste) {
            const newTaste = TASTE_NAME_MAP[order.taste] || order.taste;
            if (newTaste !== order.taste) {
              return {
                ...order,
                taste: newTaste,
                isFamilyBox: order.isFamilyBox || order.taste === '全口味'
              };
            }
          }
          
          // 检查订单是否有selectedTastes字段
          if (order.selectedTastes && Array.isArray(order.selectedTastes)) {
            const updatedSelectedTastes = order.selectedTastes.map(taste => {
              if (taste.name) {
                const newName = TASTE_NAME_MAP[taste.name] || taste.name;
                if (newName !== taste.name) {
                  return { ...taste, name: newName };
                }
              }
              return taste;
            });
            
            return {
              ...order,
              selectedTastes: updatedSelectedTastes,
              isFamilyBox: order.isFamilyBox || order.selectedTastes.some(taste => taste.name === '全口味')
            };
          }
          
          return order;
        });
        
        return orders;
      } catch (error) {
        console.error('Error getting all orders:', error);
        return [];
      }
    },
    getById: (id) => {
      try {
        const orders = storage.get('orders', []);
        let order = orders.find(order => order.id === id) || null;
        
        // 自动转换全口味为全家福
        if (order) {
          // 检查订单是否有制作清单
          if (order.productionList && Array.isArray(order.productionList)) {
            // 更新制作清单中的口味名称
            const updatedProductionList = order.productionList.map(item => {
              const newTaste = TASTE_NAME_MAP[item.taste] || item.taste;
              if (newTaste !== item.taste) {
                return { ...item, taste: newTaste };
              }
              return item;
            });
            
            // 更新订单
            order = {
              ...order,
              productionList: updatedProductionList,
              // 如果订单是全口味，标记为全家福订单
              isFamilyBox: order.isFamilyBox || order.productionList.some(item => item.taste === '全口味')
            };
          }
          
          // 检查订单是否直接有taste字段
          if (order.taste) {
            const newTaste = TASTE_NAME_MAP[order.taste] || order.taste;
            if (newTaste !== order.taste) {
              order = {
                ...order,
                taste: newTaste,
                isFamilyBox: order.isFamilyBox || order.taste === '全口味'
              };
            }
          }
          
          // 检查订单是否有selectedTastes字段
          if (order.selectedTastes && Array.isArray(order.selectedTastes)) {
            const updatedSelectedTastes = order.selectedTastes.map(taste => {
              if (taste.name) {
                const newName = TASTE_NAME_MAP[taste.name] || taste.name;
                if (newName !== taste.name) {
                  return { ...taste, name: newName };
                }
              }
              return taste;
            });
            
            order = {
              ...order,
              selectedTastes: updatedSelectedTastes,
              isFamilyBox: order.isFamilyBox || order.selectedTastes.some(taste => taste.name === '全口味')
            };
          }
        }
        
        return order;
      } catch (error) {
        console.error(`Error getting order by id ${id}:`, error);
        return null;
      }
    },
    // 异步方法 - 支持后端API和本地存储
    getAllAsync: async () => {
      try {
        // 尝试从后端API获取
        const apiData = await ApiService.orders.getAll();
        if (apiData) {
          // 自动转换全口味为全家福
        const updatedApiData = apiData.map(order => {
          // 检查订单是否有制作清单
          if (order.productionList && Array.isArray(order.productionList)) {
            // 更新制作清单中的口味名称
            const updatedProductionList = order.productionList.map(item => {
              const newTaste = TASTE_NAME_MAP[item.taste] || item.taste;
              if (newTaste !== item.taste) {
                return { ...item, taste: newTaste };
              }
              return item;
            });
            
            // 更新订单
            return {
              ...order,
              productionList: updatedProductionList,
              // 如果订单是全口味，标记为全家福订单
              isFamilyBox: order.isFamilyBox || order.productionList.some(item => item.taste === '全口味')
            };
          }
          
          // 检查订单是否直接有taste字段
          if (order.taste) {
            const newTaste = TASTE_NAME_MAP[order.taste] || order.taste;
            if (newTaste !== order.taste) {
              return {
                ...order,
                taste: newTaste,
                isFamilyBox: order.isFamilyBox || order.taste === '全口味'
              };
            }
          }
          
          // 检查订单是否有selectedTastes字段
          if (order.selectedTastes && Array.isArray(order.selectedTastes)) {
            const updatedSelectedTastes = order.selectedTastes.map(taste => {
              if (taste.name) {
                const newName = TASTE_NAME_MAP[taste.name] || taste.name;
                if (newName !== taste.name) {
                  return { ...taste, name: newName };
                }
              }
              return taste;
            });
            
            return {
              ...order,
              selectedTastes: updatedSelectedTastes,
              isFamilyBox: order.isFamilyBox || order.selectedTastes.some(taste => taste.name === '全口味')
            };
          }
          
          return order;
        });
          
          // 将API数据同步到本地存储
          storage.set('orders', updatedApiData);
          return updatedApiData;
        }
        // 回退到本地存储
        let orders = storage.get('orders', []);
        
        // 自动转换全口味为全家福
        orders = orders.map(order => {
          // 检查订单是否有制作清单
          if (order.productionList && Array.isArray(order.productionList)) {
            // 更新制作清单中的口味名称
            const updatedProductionList = order.productionList.map(item => {
              const newTaste = TASTE_NAME_MAP[item.taste] || item.taste;
              if (newTaste !== item.taste) {
                return { ...item, taste: newTaste };
              }
              return item;
            });
            
            // 更新订单
            return {
              ...order,
              productionList: updatedProductionList,
              // 如果订单是全口味，标记为全家福订单
              isFamilyBox: order.isFamilyBox || order.productionList.some(item => item.taste === '全口味')
            };
          }
          
          // 检查订单是否直接有taste字段
          if (order.taste) {
            const newTaste = TASTE_NAME_MAP[order.taste] || order.taste;
            if (newTaste !== order.taste) {
              return {
                ...order,
                taste: newTaste,
                isFamilyBox: order.isFamilyBox || order.taste === '全口味'
              };
            }
          }
          
          // 检查订单是否有selectedTastes字段
          if (order.selectedTastes && Array.isArray(order.selectedTastes)) {
            const updatedSelectedTastes = order.selectedTastes.map(taste => {
              if (taste.name) {
                const newName = TASTE_NAME_MAP[taste.name] || taste.name;
                if (newName !== taste.name) {
                  return { ...taste, name: newName };
                }
              }
              return taste;
            });
            
            return {
              ...order,
              selectedTastes: updatedSelectedTastes,
              isFamilyBox: order.isFamilyBox || order.selectedTastes.some(taste => taste.name === '全口味')
            };
          }
          
          return order;
        });
        
        return orders;
      } catch (error) {
        console.error('Error getting all orders (async):', error);
        // 错误时回退到本地存储
        let orders = storage.get('orders', []);
        
        // 自动转换全口味为全家福
        orders = orders.map(order => {
          // 检查订单是否有制作清单
          if (order.productionList && Array.isArray(order.productionList)) {
            // 更新制作清单中的口味名称
            const updatedProductionList = order.productionList.map(item => {
              const newTaste = TASTE_NAME_MAP[item.taste] || item.taste;
              if (newTaste !== item.taste) {
                return { ...item, taste: newTaste };
              }
              return item;
            });
            
            // 更新订单
            return {
              ...order,
              productionList: updatedProductionList,
              // 如果订单是全口味，标记为全家福订单
              isFamilyBox: order.isFamilyBox || order.productionList.some(item => item.taste === '全口味')
            };
          }
          
          // 检查订单是否直接有taste字段
          if (order.taste) {
            const newTaste = TASTE_NAME_MAP[order.taste] || order.taste;
            if (newTaste !== order.taste) {
              return {
                ...order,
                taste: newTaste,
                isFamilyBox: order.isFamilyBox || order.taste === '全口味'
              };
            }
          }
          
          // 检查订单是否有selectedTastes字段
          if (order.selectedTastes && Array.isArray(order.selectedTastes)) {
            const updatedSelectedTastes = order.selectedTastes.map(taste => {
              if (taste.name) {
                const newName = TASTE_NAME_MAP[taste.name] || taste.name;
                if (newName !== taste.name) {
                  return { ...taste, name: newName };
                }
              }
              return taste;
            });
            
            return {
              ...order,
              selectedTastes: updatedSelectedTastes,
              isFamilyBox: order.isFamilyBox || order.selectedTastes.some(taste => taste.name === '全口味')
            };
          }
          
          return order;
        });
        
        return orders;
      }
    },
    getByIdAsync: async (id) => {
      try {
        // 尝试从后端API获取
        const apiData = await ApiService.orders.getById(id);
        if (apiData) {
          // 自动转换全口味为全家福
        let order = apiData;
        
        // 检查订单是否有制作清单
        if (order.productionList && Array.isArray(order.productionList)) {
          // 更新制作清单中的口味名称
          const updatedProductionList = order.productionList.map(item => {
            const newTaste = TASTE_NAME_MAP[item.taste] || item.taste;
            if (newTaste !== item.taste) {
              return { ...item, taste: newTaste };
            }
            return item;
          });
          
          // 更新订单
          order = {
            ...order,
            productionList: updatedProductionList,
            // 如果订单是全口味，标记为全家福订单
            isFamilyBox: order.isFamilyBox || order.productionList.some(item => item.taste === '全口味')
          };
        }
        
        // 检查订单是否直接有taste字段
        if (order.taste) {
          const newTaste = TASTE_NAME_MAP[order.taste] || order.taste;
          if (newTaste !== order.taste) {
            order = {
              ...order,
              taste: newTaste,
              isFamilyBox: order.isFamilyBox || order.taste === '全口味'
            };
          }
        }
        
        // 检查订单是否有selectedTastes字段
        if (order.selectedTastes && Array.isArray(order.selectedTastes)) {
          const updatedSelectedTastes = order.selectedTastes.map(taste => {
            if (taste.name) {
              const newName = TASTE_NAME_MAP[taste.name] || taste.name;
              if (newName !== taste.name) {
                return { ...taste, name: newName };
              }
            }
            return taste;
          });
          
          order = {
            ...order,
            selectedTastes: updatedSelectedTastes,
            isFamilyBox: order.isFamilyBox || order.selectedTastes.some(taste => taste.name === '全口味')
          };
        }
          
          return order;
        }
        // 回退到本地存储
        const orders = storage.get('orders', []);
        let order = orders.find(order => order.id === id) || null;
        
        // 自动转换全口味为全家福
        if (order) {
          // 检查订单是否有制作清单
          if (order.productionList && Array.isArray(order.productionList)) {
            // 更新制作清单中的口味名称
            const updatedProductionList = order.productionList.map(item => {
              const newTaste = TASTE_NAME_MAP[item.taste] || item.taste;
              if (newTaste !== item.taste) {
                return { ...item, taste: newTaste };
              }
              return item;
            });
            
            // 更新订单
            order = {
              ...order,
              productionList: updatedProductionList,
              // 如果订单是全口味，标记为全家福订单
              isFamilyBox: order.isFamilyBox || order.productionList.some(item => item.taste === '全口味')
            };
          }
          
          // 检查订单是否直接有taste字段
          if (order.taste) {
            const newTaste = TASTE_NAME_MAP[order.taste] || order.taste;
            if (newTaste !== order.taste) {
              order = {
                ...order,
                taste: newTaste,
                isFamilyBox: order.isFamilyBox || order.taste === '全口味'
              };
            }
          }
          
          // 检查订单是否有selectedTastes字段
          if (order.selectedTastes && Array.isArray(order.selectedTastes)) {
            const updatedSelectedTastes = order.selectedTastes.map(taste => {
              if (taste.name) {
                const newName = TASTE_NAME_MAP[taste.name] || taste.name;
                if (newName !== taste.name) {
                  return { ...taste, name: newName };
                }
              }
              return taste;
            });
            
            order = {
              ...order,
              selectedTastes: updatedSelectedTastes,
              isFamilyBox: order.isFamilyBox || order.selectedTastes.some(taste => taste.name === '全口味')
            };
          }
        }
        
        return order;
      } catch (error) {
        console.error(`Error getting order by id ${id} (async):`, error);
        const orders = storage.get('orders', []);
        let order = orders.find(order => order.id === id) || null;
        
        // 自动转换全口味为全家福
        if (order) {
          // 检查订单是否有制作清单
          if (order.productionList && Array.isArray(order.productionList)) {
            // 更新制作清单中的口味名称
            const updatedProductionList = order.productionList.map(item => {
              const newTaste = TASTE_NAME_MAP[item.taste] || item.taste;
              if (newTaste !== item.taste) {
                return { ...item, taste: newTaste };
              }
              return item;
            });
            
            // 更新订单
            order = {
              ...order,
              productionList: updatedProductionList,
              // 如果订单是全口味，标记为全家福订单
              isFamilyBox: order.isFamilyBox || order.productionList.some(item => item.taste === '全口味')
            };
          }
          
          // 检查订单是否直接有taste字段
          if (order.taste) {
            const newTaste = TASTE_NAME_MAP[order.taste] || order.taste;
            if (newTaste !== order.taste) {
              order = {
                ...order,
                taste: newTaste,
                isFamilyBox: order.isFamilyBox || order.taste === '全口味'
              };
            }
          }
          
          // 检查订单是否有selectedTastes字段
          if (order.selectedTastes && Array.isArray(order.selectedTastes)) {
            const updatedSelectedTastes = order.selectedTastes.map(taste => {
              if (taste.name) {
                const newName = TASTE_NAME_MAP[taste.name] || taste.name;
                if (newName !== taste.name) {
                  return { ...taste, name: newName };
                }
              }
              return taste;
            });
            
            order = {
              ...order,
              selectedTastes: updatedSelectedTastes,
              isFamilyBox: order.isFamilyBox || order.selectedTastes.some(taste => taste.name === '全口味')
            };
          }
        }
        
        return order;
      }
    },
    create: (order) => {
      try {
        // 修复订单数据，确保必要字段存在且有效
        const fixedOrder = {
          ...order,
          // 确保totalWeight是正数
          totalWeight: Math.max(1, parseFloat(order.totalWeight) || 0),
          // 确保totalCost是数字
          totalCost: parseFloat(order.totalCost) || 0,
          // 确保materialCost是数字
          materialCost: parseFloat(order.materialCost) || 0,
          // 确保packagingCost是数字
          packagingCost: parseFloat(order.packagingCost) || 0,
          // 确保profit是数字
          profit: parseFloat(order.profit) || 0,
          // 确保createdAt是有效日期
          createdAt: order.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        
        const validation = validationUtils.validateOrder(fixedOrder);
        if (!validation.isValid) {
          throw new Error(`Invalid order data: ${validation.errors.join(', ')}`);
        }
        const orders = storage.get('orders', []);
        orders.push(fixedOrder);
        const success = storage.set('orders', orders);
        if (success) {
          eventBus.publishDataChange('orders', 'create', fixedOrder);
          
          // 创建新订单通知，使用packageSize作为规格
          const notificationData = {
            title: '新订单创建',
            content: `客户 ${fixedOrder.customerName} 提交了新订单，规格为 ${fixedOrder.packageSize}G，口味为 ${fixedOrder.selectedTastes?.map(taste => taste.name).join(', ') || ''}，请及时处理。`,
            type: 'info',
            category: 'order',
            relatedId: fixedOrder.id
          };
          DataService.notifications.create(notificationData);
        }
        return success;
      } catch (error) {
        console.error('Error creating order:', error);
        return false;
      }
    },
    createAsync: async (order) => {
      try {
        // 修复订单数据，确保必要字段存在且有效
        const fixedOrder = {
          ...order,
          // 确保totalWeight是正数
          totalWeight: Math.max(1, parseFloat(order.totalWeight) || 0),
          // 确保totalCost是数字
          totalCost: parseFloat(order.totalCost) || 0,
          // 确保materialCost是数字
          materialCost: parseFloat(order.materialCost) || 0,
          // 确保packagingCost是数字
          packagingCost: parseFloat(order.packagingCost) || 0,
          // 确保profit是数字
          profit: parseFloat(order.profit) || 0,
          // 确保createdAt是有效日期
          createdAt: order.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        
        const validation = validationUtils.validateOrder(fixedOrder);
        if (!validation.isValid) {
          throw new Error(`Invalid order data: ${validation.errors.join(', ')}`);
        }
        
        // 尝试通过API创建
        const apiData = await ApiService.orders.create(fixedOrder);
        if (apiData) {
          // 同步到本地存储
          const orders = storage.get('orders', []);
          orders.push(apiData);
          storage.set('orders', orders);
          eventBus.publishDataChange('orders', 'create', apiData);
          
          // 创建新订单通知，使用packageSize作为规格
          const notificationData = {
            title: '新订单创建',
            content: `客户 ${apiData.customerName} 提交了新订单，规格为 ${apiData.packageSize}G，口味为 ${apiData.selectedTastes?.map(taste => taste.name).join(', ') || ''}，请及时处理。`,
            type: 'info',
            category: 'order',
            relatedId: apiData.id
          };
          DataService.notifications.create(notificationData);
          
          return apiData;
        }
        
        // 回退到本地存储
        const orders = storage.get('orders', []);
        orders.push(fixedOrder);
        const success = storage.set('orders', orders);
        if (success) {
          eventBus.publishDataChange('orders', 'create', fixedOrder);
          
          // 创建新订单通知，使用packageSize作为规格
          const notificationData = {
            title: '新订单创建',
            content: `客户 ${fixedOrder.customerName} 提交了新订单，规格为 ${fixedOrder.packageSize}G，口味为 ${fixedOrder.selectedTastes?.map(taste => taste.name).join(', ') || ''}，请及时处理。`,
            type: 'info',
            category: 'order',
            relatedId: fixedOrder.id
          };
          DataService.notifications.create(notificationData);
        }
        return success ? fixedOrder : null;
      } catch (error) {
        console.error('Error creating order (async):', error);
        // 错误时回退到本地存储
        // 修复订单数据，确保必要字段存在且有效
        const fixedOrder = {
          ...order,
          // 确保totalWeight是正数
          totalWeight: Math.max(1, parseFloat(order.totalWeight) || 0),
          // 确保totalCost是数字
          totalCost: parseFloat(order.totalCost) || 0,
          // 确保materialCost是数字
          materialCost: parseFloat(order.materialCost) || 0,
          // 确保packagingCost是数字
          packagingCost: parseFloat(order.packagingCost) || 0,
          // 确保profit是数字
          profit: parseFloat(order.profit) || 0,
          // 确保createdAt是有效日期
          createdAt: order.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        const orders = storage.get('orders', []);
        orders.push(fixedOrder);
        const success = storage.set('orders', orders);
        if (success) {
          eventBus.publishDataChange('orders', 'create', fixedOrder);
        }
        return success ? fixedOrder : null;
      }
    },
    update: (id, updatedOrder) => {
      try {
        if (!updatedOrder || typeof updatedOrder !== 'object') {
          throw new Error('Invalid update data');
        }
        const orders = storage.get('orders', []);
        const index = orders.findIndex(order => order.id === id);
        if (index === -1) return false;
        
        // 验证更新后的数据
        const updatedOrderData = { ...orders[index], ...updatedOrder, updatedAt: new Date().toISOString() };
        const validation = validationUtils.validateOrder(updatedOrderData);
        if (!validation.isValid) {
          throw new Error(`Invalid updated order data: ${validation.errors.join(', ')}`);
        }
        
        orders[index] = updatedOrderData;
        const success = storage.set('orders', orders);
        if (success) {
          eventBus.publishDataChange('orders', 'update', { id, data: updatedOrderData });
        }
        return success;
      } catch (error) {
        console.error(`Error updating order ${id}:`, error);
        return false;
      }
    },
    updateAsync: async (id, updatedOrder) => {
      try {
        if (!updatedOrder || typeof updatedOrder !== 'object') {
          throw new Error('Invalid update data');
        }
        
        // 验证更新后的数据
        const existingOrder = storage.get('orders', []).find(order => order.id === id);
        if (!existingOrder) return null;
        
        const updatedOrderData = { ...existingOrder, ...updatedOrder, updatedAt: new Date().toISOString() };
        const validation = validationUtils.validateOrder(updatedOrderData);
        if (!validation.isValid) {
          throw new Error(`Invalid updated order data: ${validation.errors.join(', ')}`);
        }
        
        // 尝试通过API更新
        const apiData = await ApiService.orders.update(id, updatedOrderData);
        if (apiData) {
          // 同步到本地存储
          const orders = storage.get('orders', []);
          const index = orders.findIndex(order => order.id === id);
          if (index !== -1) {
            orders[index] = apiData;
            storage.set('orders', orders);
            eventBus.publishDataChange('orders', 'update', { id, data: apiData });
          }
          return apiData;
        }
        
        // 回退到本地存储
        const orders = storage.get('orders', []);
        const index = orders.findIndex(order => order.id === id);
        if (index === -1) return null;
        
        orders[index] = updatedOrderData;
        const success = storage.set('orders', orders);
        if (success) {
          eventBus.publishDataChange('orders', 'update', { id, data: updatedOrderData });
        }
        return success ? updatedOrderData : null;
      } catch (error) {
        console.error('Error updating order (async):', error);
        // 错误时回退到本地存储
        const orders = storage.get('orders', []);
        const index = orders.findIndex(order => order.id === id);
        if (index === -1) return null;
        
        const updatedOrderData = { ...orders[index], ...updatedOrder, updatedAt: new Date().toISOString() };
        orders[index] = updatedOrderData;
        const success = storage.set('orders', orders);
        if (success) {
          eventBus.publishDataChange('orders', 'update', { id, data: updatedOrderData });
        }
        return success ? updatedOrderData : null;
      }
    },
    delete: (id) => {
      try {
        const orders = storage.get('orders', []);
        const filteredOrders = orders.filter(order => order.id !== id);
        const success = storage.set('orders', filteredOrders);
        if (success) {
          eventBus.publishDataChange('orders', 'delete', { id });
        }
        return success;
      } catch (error) {
        console.error(`Error deleting order ${id}:`, error);
        return false;
      }
    },
    deleteAsync: async (id) => {
      try {
        // 尝试通过API删除
        const success = await ApiService.orders.delete(id);
        if (success) {
          // 同步到本地存储
          const orders = storage.get('orders', []);
          const filteredOrders = orders.filter(order => order.id !== id);
          storage.set('orders', filteredOrders);
          eventBus.publishDataChange('orders', 'delete', { id });
          return true;
        }
        
        // 回退到本地存储
        const orders = storage.get('orders', []);
        const filteredOrders = orders.filter(order => order.id !== id);
        const localSuccess = storage.set('orders', filteredOrders);
        if (localSuccess) {
          eventBus.publishDataChange('orders', 'delete', { id });
        }
        return localSuccess;
      } catch (error) {
        console.error(`Error deleting order ${id} (async):`, error);
        // 错误时回退到本地存储
        const orders = storage.get('orders', []);
        const filteredOrders = orders.filter(order => order.id !== id);
        const localSuccess = storage.set('orders', filteredOrders);
        if (localSuccess) {
          eventBus.publishDataChange('orders', 'delete', { id });
        }
        return localSuccess;
      }
    },
    // 标记订单为已发货
    markAsShipped: (id) => {
      try {
        const orders = storage.get('orders', []);
        const index = orders.findIndex(order => order.id === id);
        if (index === -1) return false;
        
        const order = orders[index];
        
        // 减少包装库存
        if (order.independentPackagingCount > 0) {
          const independentPackaging = storage.get('packaging', []).find(p => p.name === '独立包装');
          if (independentPackaging) {
            independentPackaging.currentStock -= order.independentPackagingCount;
            if (independentPackaging.currentStock < 0) independentPackaging.currentStock = 0;
          }
        }
        
        if (order.outerPackagingCount > 0 && order.outerPackagingType) {
          const outerPackaging = storage.get('packaging', []).find(p => p.name === order.outerPackagingType);
          if (outerPackaging) {
            outerPackaging.currentStock -= order.outerPackagingCount;
            if (outerPackaging.currentStock < 0) outerPackaging.currentStock = 0;
          }
        }
        
        if (order.cartonCount > 0 && order.cartonPackagingType) {
          const cartonPackaging = storage.get('packaging', []).find(p => p.name === order.cartonPackagingType);
          if (cartonPackaging) {
            cartonPackaging.currentStock -= order.cartonCount;
            if (cartonPackaging.currentStock < 0) cartonPackaging.currentStock = 0;
          }
        }
        
        // 减少口味库存
        if (order.selectedTastes && Array.isArray(order.selectedTastes)) {
          // 获取当前口味库存
          let tasteStock = storage.get('tasteStock', {});
          
          order.selectedTastes.forEach(taste => {
            if (taste.name && taste.weight) {
              // 减少对应口味的库存
              if (tasteStock[taste.name]) {
                tasteStock[taste.name] -= taste.weight;
                if (tasteStock[taste.name] < 0) tasteStock[taste.name] = 0;
              }
            }
          });
          
          // 保存口味库存更新
          storage.set('tasteStock', tasteStock);
          eventBus.publishDataChange('tasteStock', 'update', {});
        }
        
        // 保存包装库存更新
        storage.set('packaging', storage.get('packaging', []));
        
        // 更新订单状态
        orders[index].shipped = true;
        orders[index].shippedAt = new Date().toISOString();
        orders[index].updatedAt = new Date().toISOString();
        
        const success = storage.set('orders', orders);
        if (success) {
          eventBus.publishDataChange('orders', 'update', { id, data: orders[index] });
          eventBus.publishDataChange('packaging', 'update', {});
        }
        return success;
      } catch (error) {
        console.error(`Error marking order ${id} as shipped:`, error);
        return false;
      }
    },
    // 取消标记订单为已发货
    unmarkAsShipped: (id) => {
      try {
        const orders = storage.get('orders', []);
        const index = orders.findIndex(order => order.id === id);
        if (index === -1) return false;
        
        const order = orders[index];
        
        // 恢复包装库存
        if (order.independentPackagingCount > 0) {
          const independentPackaging = storage.get('packaging', []).find(p => p.name === '独立包装');
          if (independentPackaging) {
            independentPackaging.currentStock += order.independentPackagingCount;
          }
        }
        
        if (order.outerPackagingCount > 0 && order.outerPackagingType) {
          const outerPackaging = storage.get('packaging', []).find(p => p.name === order.outerPackagingType);
          if (outerPackaging) {
            outerPackaging.currentStock += order.outerPackagingCount;
          }
        }
        
        if (order.cartonCount > 0 && order.cartonPackagingType) {
          const cartonPackaging = storage.get('packaging', []).find(p => p.name === order.cartonPackagingType);
          if (cartonPackaging) {
            cartonPackaging.currentStock += order.cartonCount;
          }
        }
        
        // 恢复口味库存
        if (order.selectedTastes && Array.isArray(order.selectedTastes)) {
          // 获取当前口味库存
          let tasteStock = storage.get('tasteStock', {});
          
          order.selectedTastes.forEach(taste => {
            if (taste.name && taste.weight) {
              // 恢复对应口味的库存
              if (tasteStock[taste.name]) {
                tasteStock[taste.name] += taste.weight;
              } else {
                tasteStock[taste.name] = taste.weight;
              }
            }
          });
          
          // 保存口味库存更新
          storage.set('tasteStock', tasteStock);
          eventBus.publishDataChange('tasteStock', 'update', {});
        }
        
        // 保存包装库存更新
        storage.set('packaging', storage.get('packaging', []));
        
        // 更新订单状态
        orders[index].shipped = false;
        delete orders[index].shippedAt;
        orders[index].updatedAt = new Date().toISOString();
        
        const success = storage.set('orders', orders);
        if (success) {
          eventBus.publishDataChange('orders', 'update', { id, data: orders[index] });
          eventBus.publishDataChange('packaging', 'update', {});
        }
        return success;
      } catch (error) {
        console.error(`Error unmarking order ${id} as shipped:`, error);
        return false;
      }
    },
    // 保存所有订单
    saveAll: (orders) => {
      try {
        if (!Array.isArray(orders)) {
          throw new Error('Invalid orders data');
        }
        const success = storage.set('orders', orders);
        if (success) {
          eventBus.publishDataChange('orders', 'saveAll', orders);
        }
        return success;
      } catch (error) {
        console.error('Error saving orders:', error);
        return false;
      }
    }
  },
  // 口味数据操作
  tastes: {
    getAll: () => {
      try {
        let tastes = storage.get('tastes', []);
        // 确保所有口味都有unitPrice字段，而不是cost字段
        tastes = tastes.map(taste => {
          if (taste.cost !== undefined && taste.unitPrice === undefined) {
            return {
              ...taste,
              unitPrice: taste.cost,
              cost: undefined
            };
          }
          return taste;
        });
        // 保存更新后的口味数据
        storage.set('tastes', tastes);
        return tastes;
      } catch (error) {
        console.error('Error getting all tastes:', error);
        return [];
      }
    },
    getById: (id) => {
      try {
        const tastes = storage.get('tastes', []);
        let taste = tastes.find(taste => taste.id === id) || null;
        // 确保口味有unitPrice字段，而不是cost字段
        if (taste && taste.cost !== undefined && taste.unitPrice === undefined) {
          taste = {
            ...taste,
            unitPrice: taste.cost,
            cost: undefined
          };
          // 保存更新后的口味数据
          const updatedTastes = tastes.map(t => t.id === id ? taste : t);
          storage.set('tastes', updatedTastes);
        }
        return taste;
      } catch (error) {
        console.error(`Error getting taste by id ${id}:`, error);
        return null;
      }
    },
    create: (taste) => {
      try {
        if (!taste || typeof taste !== 'object' || !taste.name) {
          throw new Error('Invalid taste data');
        }
        // 确保使用unitPrice字段，而不是cost字段
        if (taste.cost !== undefined) {
          taste.unitPrice = taste.cost;
          delete taste.cost;
        }
        const tastes = storage.get('tastes', []);
        tastes.push(taste);
        const success = storage.set('tastes', tastes);
        if (success) {
          eventBus.publishDataChange('tastes', 'create', taste);
        }
        return success;
      } catch (error) {
        console.error('Error creating taste:', error);
        return false;
      }
    },
    update: (id, updates) => {
      try {
        if (!updates || typeof updates !== 'object') {
          throw new Error('Invalid update data');
        }
        // 确保使用unitPrice字段，而不是cost字段
        if (updates.cost !== undefined) {
          updates.unitPrice = updates.cost;
          delete updates.cost;
        }
        const tastes = storage.get('tastes', []);
        const index = tastes.findIndex(taste => taste.id === id);
        if (index === -1) return false;
        
        const oldTaste = tastes[index];
        const newTaste = { ...oldTaste, ...updates, updatedAt: new Date().toISOString() };
        // 确保新口味使用unitPrice字段，而不是cost字段
        if (newTaste.cost !== undefined) {
          newTaste.unitPrice = newTaste.cost;
          delete newTaste.cost;
        }
        tastes[index] = newTaste;
        
        // 同步更新所有相关数据
        if (updates.name && updates.name !== oldTaste.name) {
          // 更新订单中的口味名称
          const orders = storage.get('orders', []);
          const updatedOrders = orders.map(order => {
            // 更新单一口味
            if (order.taste === oldTaste.name) {
              return { ...order, taste: updates.name };
            }
            // 更新选择的口味列表
            if (order.selectedTastes && Array.isArray(order.selectedTastes)) {
              const updatedSelectedTastes = order.selectedTastes.map(tasteItem => {
                if (tasteItem.name === oldTaste.name) {
                  return { ...tasteItem, name: updates.name };
                }
                return tasteItem;
              });
              return { ...order, selectedTastes: updatedSelectedTastes };
            }
            // 更新制作清单中的口味名称
            if (order.productionList && Array.isArray(order.productionList)) {
              const updatedProductionList = order.productionList.map(item => {
                if (item.taste === oldTaste.name) {
                  return { ...item, taste: updates.name };
                }
                return item;
              });
              return { ...order, productionList: updatedProductionList };
            }
            return order;
          });
          storage.set('orders', updatedOrders);
          eventBus.publishDataChange('orders', 'update', { id: 'multiple', data: updatedOrders });
          
          // 更新生产记录中的口味名称
          const productionRecords = storage.get('productionRecords', []);
          const updatedProductionRecords = productionRecords.map(record => {
            if (record.taste === oldTaste.name) {
              return { ...record, taste: updates.name };
            }
            if (record.tasteName === oldTaste.name) {
              return { ...record, tasteName: updates.name };
            }
            return record;
          });
          storage.set('productionRecords', updatedProductionRecords);
          eventBus.publishDataChange('productionRecords', 'update', { id: 'multiple', data: updatedProductionRecords });
          
          // 更新配方中的口味名称
          const recipes = storage.get('recipes', []);
          const updatedRecipes = recipes.map(recipe => {
            if (recipe.name === oldTaste.name) {
              return { ...recipe, name: updates.name };
            }
            return recipe;
          });
          storage.set('recipes', updatedRecipes);
          eventBus.publishDataChange('recipes', 'update', { id: 'multiple', data: updatedRecipes });
        }
        
        // 保存口味更新
        const success = storage.set('tastes', tastes);
        if (success) {
          eventBus.publishDataChange('tastes', 'update', { id, data: newTaste });
        }
        return success;
      } catch (error) {
        console.error(`Error updating taste ${id}:`, error);
        return false;
      }
    },
    delete: (id) => {
      try {
        const tastes = storage.get('tastes', []);
        const filteredTastes = tastes.filter(taste => taste.id !== id);
        const success = storage.set('tastes', filteredTastes);
        if (success) {
          eventBus.publishDataChange('tastes', 'delete', { id });
        }
        return success;
      } catch (error) {
        console.error(`Error deleting taste ${id}:`, error);
        return false;
      }
    },
    saveAll: (tastes) => {
      try {
        if (!Array.isArray(tastes)) {
          throw new Error('Invalid tastes data');
        }
        // 确保所有口味都有unitPrice字段，而不是cost字段
        const updatedTastes = tastes.map(taste => {
          if (taste.cost !== undefined) {
            return {
              ...taste,
              unitPrice: taste.cost,
              cost: undefined
            };
          }
          return taste;
        });
        const success = storage.set('tastes', updatedTastes);
        if (success) {
          eventBus.publishDataChange('tastes', 'saveAll', updatedTastes);
        }
        return success;
      } catch (error) {
        console.error('Error saving tastes:', error);
        return false;
      }
    }
  },
  // 规格数据操作
  specifications: {
    getAll: () => {
      try {
        return storage.get('specifications', []);
      } catch (error) {
        console.error('Error getting all specifications:', error);
        return [];
      }
    },
    getById: (id) => {
      try {
        const specifications = storage.get('specifications', []);
        return specifications.find(spec => spec.id === id) || null;
      } catch (error) {
        console.error(`Error getting specification by id ${id}:`, error);
        return null;
      }
    },
    create: (spec) => {
      try {
        if (!spec || typeof spec !== 'object' || !spec.name) {
          throw new Error('Invalid specification data');
        }
        // 确保使用unitPrice字段，而不是cost字段
        if (spec.cost !== undefined) {
          spec.unitPrice = spec.cost;
          delete spec.cost;
        }
        const specifications = storage.get('specifications', []);
        specifications.push(spec);
        const success = storage.set('specifications', specifications);
        if (success) {
          eventBus.publishDataChange('specifications', 'create', spec);
        }
        return success;
      } catch (error) {
        console.error('Error creating specification:', error);
        return false;
      }
    },
    update: (id, updates) => {
      try {
        if (!updates || typeof updates !== 'object') {
          throw new Error('Invalid update data');
        }
        // 确保使用unitPrice字段，而不是cost字段
        if (updates.cost !== undefined) {
          updates.unitPrice = updates.cost;
          delete updates.cost;
        }
        const specifications = storage.get('specifications', []);
        const index = specifications.findIndex(spec => spec.id === id);
        if (index === -1) return false;
        
        const oldSpec = specifications[index];
        const newSpec = { ...oldSpec, ...updates, updatedAt: new Date().toISOString() };
        // 确保新规格使用unitPrice字段，而不是cost字段
        if (newSpec.cost !== undefined) {
          newSpec.unitPrice = newSpec.cost;
          delete newSpec.cost;
        }
        specifications[index] = newSpec;
        
        // 同步更新所有相关数据
        if (updates.name && updates.name !== oldSpec.name) {
          // 更新订单中的规格名称
          const orders = storage.get('orders', []);
          const updatedOrders = orders.map(order => {
            if (order.specification === oldSpec.name) {
              return { ...order, specification: updates.name };
            }
            return order;
          });
          storage.set('orders', updatedOrders);
          eventBus.publishDataChange('orders', 'update', { id: 'multiple', data: updatedOrders });
          
          // 更新生产记录中的规格名称
          const productionRecords = storage.get('productionRecords', []);
          const updatedProductionRecords = productionRecords.map(record => {
            if (record.specification === oldSpec.name) {
              return { ...record, specification: updates.name };
            }
            return record;
          });
          storage.set('productionRecords', updatedProductionRecords);
          eventBus.publishDataChange('productionRecords', 'update', { id: 'multiple', data: updatedProductionRecords });
        }
        
        const success = storage.set('specifications', specifications);
        if (success) {
          eventBus.publishDataChange('specifications', 'update', { id, data: newSpec });
        }
        return success;
      } catch (error) {
        console.error(`Error updating specification ${id}:`, error);
        return false;
      }
    },
    delete: (id) => {
      try {
        const specifications = storage.get('specifications', []);
        const filteredSpecifications = specifications.filter(spec => spec.id !== id);
        const success = storage.set('specifications', filteredSpecifications);
        if (success) {
          eventBus.publishDataChange('specifications', 'delete', { id });
        }
        return success;
      } catch (error) {
        console.error(`Error deleting specification ${id}:`, error);
        return false;
      }
    },
    saveAll: (specifications) => {
      try {
        if (!Array.isArray(specifications)) {
          throw new Error('Invalid specifications data');
        }
        // 确保所有规格都有unitPrice字段，而不是cost字段
        const updatedSpecifications = specifications.map(spec => {
          if (spec.cost !== undefined) {
            return {
              ...spec,
              unitPrice: spec.cost,
              cost: undefined
            };
          }
          return spec;
        });
        const success = storage.set('specifications', updatedSpecifications);
        if (success) {
          eventBus.publishDataChange('specifications', 'saveAll', updatedSpecifications);
        }
        return success;
      } catch (error) {
        console.error('Error saving specifications:', error);
        return false;
      }
    }
  },
  // 原材料数据操作
  materials: {
    getAll: () => {
      try {
        return storage.get('materials', []);
      } catch (error) {
        console.error('Error getting all materials:', error);
        return [];
      }
    },
    getById: (id) => {
      try {
        const materials = storage.get('materials', []);
        return materials.find(material => material.id === id) || null;
      } catch (error) {
        console.error(`Error getting material by id ${id}:`, error);
        return null;
      }
    },
    getByName: (name) => {
      try {
        const materials = storage.get('materials', []);
        return materials.find(material => material.name === name) || null;
      } catch (error) {
        console.error(`Error getting material by name ${name}:`, error);
        return null;
      }
    },
    create: (material) => {
      try {
        if (!material || typeof material !== 'object') {
          throw new Error('Invalid material data');
        }
        if (!material.name) {
          throw new Error('Material name is required');
        }
        const materials = storage.get('materials', []);
        // 检查是否已存在同名原材料
        if (materials.some(m => m.name === material.name)) {
          throw new Error('Material with the same name already exists');
        }
        // 初始化必要字段
        const newMaterial = {
          ...material,
          unitPrice: material.unitPrice || material.cost || 0,
          cost: undefined, // 移除旧的cost字段
          currentStock: material.currentStock || 0,
          safetyStock: material.safetyStock || 100,
          isActive: material.isActive !== false,
          createdAt: material.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        materials.push(newMaterial);
        const success = storage.set('materials', materials);
        if (success) {
          eventBus.publishDataChange('materials', 'create', newMaterial);
        }
        return success;
      } catch (error) {
        console.error('Error creating material:', error);
        return false;
      }
    },
    update: (id, updatedMaterial) => {
      try {
        if (!updatedMaterial || typeof updatedMaterial !== 'object') {
          throw new Error('Invalid update data');
        }
        const materials = storage.get('materials', []);
        const index = materials.findIndex(m => m.id === id);
        if (index === -1) return false;
        
        const oldMaterial = materials[index];
        const newMaterial = { ...oldMaterial, ...updatedMaterial, updatedAt: new Date().toISOString() };
        materials[index] = newMaterial;
        
        // 同步更新所有相关数据
        if (updatedMaterial.name && updatedMaterial.name !== oldMaterial.name) {
          // 更新配方中的原材料名称
          const recipes = storage.get('recipes', []);
          const updatedRecipes = recipes.map(recipe => {
            if (recipe.ingredients && Array.isArray(recipe.ingredients)) {
              const updatedIngredients = recipe.ingredients.map(ingredient => {
                if (ingredient.material === oldMaterial.name) {
                  return { ...ingredient, material: updatedMaterial.name };
                }
                return ingredient;
              });
              return { ...recipe, ingredients: updatedIngredients, updatedAt: new Date().toISOString() };
            }
            return recipe;
          });
          storage.set('recipes', updatedRecipes);
          eventBus.publishDataChange('recipes', 'update', { id: 'multiple', data: updatedRecipes });
          
          // 更新生产记录中的原材料名称
          const productionRecords = storage.get('productionRecords', []);
          const updatedProductionRecords = productionRecords.map(record => {
            if (record.materialsUsed && Array.isArray(record.materialsUsed)) {
              const updatedMaterialsUsed = record.materialsUsed.map(materialUsed => {
                if (materialUsed.materialName === oldMaterial.name) {
                  return { ...materialUsed, materialName: updatedMaterial.name };
                }
                return materialUsed;
              });
              return { ...record, materialsUsed: updatedMaterialsUsed };
            }
            return record;
          });
          storage.set('productionRecords', updatedProductionRecords);
          eventBus.publishDataChange('productionRecords', 'update', { id: 'multiple', data: updatedProductionRecords });
        }
        
        const success = storage.set('materials', materials);
        if (success) {
          eventBus.publishDataChange('materials', 'update', { id, data: newMaterial });
        }
        return success;
      } catch (error) {
        console.error(`Error updating material ${id}:`, error);
        return false;
      }
    },
    delete: (id) => {
      try {
        const materials = storage.get('materials', []);
        const filteredMaterials = materials.filter(m => m.id !== id);
        return storage.set('materials', filteredMaterials);
      } catch (error) {
        console.error(`Error deleting material ${id}:`, error);
        return false;
      }
    },
    // 获取库存预警列表
    getStockAlerts: () => {
      try {
        const materials = storage.get('materials', []);
        return materials.filter(m => m.currentStock <= m.safetyStock);
      } catch (error) {
        console.error('Error getting stock alerts:', error);
        return [];
      }
    },
    // 入库操作
    stockIn: (materialId, quantity, referenceId = '', note = '', createdBy = '系统', amount = 0) => {
      try {
        if (!materialId || typeof quantity !== 'number' || quantity <= 0) {
          throw new Error('Invalid stock in parameters');
        }
        
        const materials = storage.get('materials', []);
        const materialIndex = materials.findIndex(m => m.id === materialId);
        
        if (materialIndex === -1) {
          throw new Error('Material not found');
        }
        
        // 更新库存
        const beforeQuantity = materials[materialIndex].currentStock;
        const afterQuantity = beforeQuantity + quantity;
        materials[materialIndex].currentStock = afterQuantity;
        materials[materialIndex].updatedAt = new Date().toISOString();
        
        // 如果提供了金额，计算并更新加权平均单价
        if (amount > 0) {
          // 计算加权平均单价
          const totalCost = (materials[materialIndex].unitPrice || 0) * beforeQuantity + amount;
          const totalQuantity = afterQuantity;
          materials[materialIndex].unitPrice = totalCost / totalQuantity;
        }
        
        // 保存库存更新
        if (!storage.set('materials', materials)) {
          throw new Error('Failed to update material stock');
        }
        
        // 发布原材料数据变更事件
        eventBus.publishDataChange('materials', 'update', { id: materialId, data: materials[materialIndex] });
        
        // 记录库存变动
        const stockChange = {
          id: `stock_change_${Date.now()}`,
          materialId,
          type: 'purchase',
          quantity,
          beforeQuantity,
          afterQuantity,
          referenceId,
          note,
          amount, // 保存金额信息
          createdAt: new Date().toISOString(),
          createdBy
        };
        
        return DataService.materialStockChanges.create(stockChange);
      } catch (error) {
        console.error('Error performing stock in:', error);
        return false;
      }
    },
    // 出库操作
    stockOut: (materialId, quantity, referenceId = '', note = '', createdBy = '系统') => {
      try {
        if (!materialId || typeof quantity !== 'number' || quantity <= 0) {
          throw new Error('Invalid stock out parameters');
        }
        
        const materials = storage.get('materials', []);
        const materialIndex = materials.findIndex(m => m.id === materialId);
        
        if (materialIndex === -1) {
          throw new Error('Material not found');
        }
        
        // 不检查库存是否足够，允许库存变为负数
        const beforeQuantity = materials[materialIndex].currentStock;
        
        // 更新库存
        const afterQuantity = beforeQuantity - quantity;
        materials[materialIndex].currentStock = afterQuantity;
        materials[materialIndex].updatedAt = new Date().toISOString();
        
        // 保存库存更新
        if (!storage.set('materials', materials)) {
          throw new Error('Failed to update material stock');
        }
        
        // 记录库存变动
        const stockChange = {
          id: `stock_change_${Date.now()}`,
          materialId,
          type: 'production_consumption',
          quantity: -quantity,
          beforeQuantity,
          afterQuantity,
          referenceId,
          note,
          createdAt: new Date().toISOString(),
          createdBy
        };
        
        return DataService.materialStockChanges.create(stockChange);
      } catch (error) {
        console.error('Error performing stock out:', error);
        return false;
      }
    },
    // 手动调整库存
    adjustStock: (materialId, quantity, reason = '手动调整', referenceId = '', note = '', createdBy = '系统') => {
      try {
        if (!materialId || typeof quantity !== 'number') {
          throw new Error('Invalid stock adjustment parameters');
        }
        
        const materials = storage.get('materials', []);
        const materialIndex = materials.findIndex(m => m.id === materialId);
        
        if (materialIndex === -1) {
          throw new Error('Material not found');
        }
        
        // 更新库存
        const beforeQuantity = materials[materialIndex].currentStock;
        const afterQuantity = beforeQuantity + quantity;
        
        if (afterQuantity < 0) {
          throw new Error('Stock cannot be negative');
        }
        
        materials[materialIndex].currentStock = afterQuantity;
        materials[materialIndex].updatedAt = new Date().toISOString();
        
        // 保存库存更新
        if (!storage.set('materials', materials)) {
          throw new Error('Failed to update material stock');
        }
        
        // 确定变动类型
        let changeType = 'manual_adjustment';
        if (reason === '盘点增加') {
          changeType = 'stocktake_increase';
        } else if (reason === '盘点减少') {
          changeType = 'stocktake_decrease';
        } else if (reason === '变质损耗') {
          changeType = 'spoiled';
        }
        
        // 记录库存变动
        const stockChange = {
          id: `stock_change_${Date.now()}`,
          materialId,
          type: changeType,
          quantity,
          beforeQuantity,
          afterQuantity,
          referenceId,
          note,
          createdAt: new Date().toISOString(),
          createdBy
        };
        
        return DataService.materialStockChanges.create(stockChange);
      } catch (error) {
        console.error('Error adjusting stock:', error);
        return false;
      }
    }
  },
  // 原材料库存变动记录
  materialStockChanges: {
    getAll: () => {
      try {
        return storage.get('materialStockChanges', []);
      } catch (error) {
        console.error('Error getting all material stock changes:', error);
        return [];
      }
    },
    getByMaterialId: (materialId) => {
      try {
        const changes = storage.get('materialStockChanges', []);
        return changes.filter(change => change.materialId === materialId);
      } catch (error) {
        console.error(`Error getting material stock changes by material id ${materialId}:`, error);
        return [];
      }
    },
    create: (change) => {
      try {
        if (!change || typeof change !== 'object') {
          throw new Error('Invalid stock change data');
        }
        const changes = storage.get('materialStockChanges', []);
        changes.push(change);
        const success = storage.set('materialStockChanges', changes);
        if (success) {
          eventBus.publishDataChange('materialStockChanges', 'create', change);
        }
        return success;
      } catch (error) {
        console.error('Error creating material stock change:', error);
        return false;
      }
    },
    delete: (id) => {
      try {
        if (!id) {
          throw new Error('Invalid change id');
        }
        const changes = storage.get('materialStockChanges', []);
        const changeToDelete = changes.find(change => change.id === id);
        const filteredChanges = changes.filter(change => change.id !== id);
        const success = storage.set('materialStockChanges', filteredChanges);
        if (success) {
          // 如果删除的是购买记录，重新计算对应材料的加权平均单价
          if (changeToDelete && changeToDelete.type === 'purchase') {
            const materials = storage.get('materials', []);
            const materialIndex = materials.findIndex(m => m.id === changeToDelete.materialId);
            if (materialIndex !== -1) {
              // 重新计算加权平均单价
              const purchaseChanges = filteredChanges.filter(c => c.materialId === changeToDelete.materialId && c.type === 'purchase');
              const totalCost = purchaseChanges.reduce((sum, change) => sum + (change.amount || 0), 0);
              const totalQuantity = purchaseChanges.reduce((sum, change) => sum + change.quantity, 0);
              materials[materialIndex].unitPrice = totalQuantity > 0 ? totalCost / totalQuantity : 0;
              materials[materialIndex].updatedAt = new Date().toISOString();
              storage.set('materials', materials);
            }
          }
          eventBus.publishDataChange('materialStockChanges', 'delete', { id });
        }
        return success;
      } catch (error) {
        console.error(`Error deleting material stock change ${id}:`, error);
        return false;
      }
    }
  },
  // 包装材料数据操作
  packaging: {
    getAll: () => {
      try {
        return storage.get('packaging', []);
      } catch (error) {
        console.error('Error getting all packaging materials:', error);
        return [];
      }
    },
    // 获取所有包装采购记录
    getAllPurchases: () => {
      try {
        return storage.get('packagingPurchases', []);
      } catch (error) {
        console.error('Error getting all packaging purchases:', error);
        return [];
      }
    },
    getById: (id) => {
      try {
        const packaging = storage.get('packaging', []);
        return packaging.find(item => item.id === id) || null;
      } catch (error) {
        console.error(`Error getting packaging material by id ${id}:`, error);
        return null;
      }
    },
    getByName: (name) => {
      try {
        const packaging = storage.get('packaging', []);
        return packaging.find(item => item.name === name) || null;
      } catch (error) {
        console.error(`Error getting packaging material by name ${name}:`, error);
        return null;
      }
    },
    getStockAlerts: () => {
      try {
        const packaging = storage.get('packaging', []);
        return packaging.filter(item => item.currentStock <= item.safetyStock && item.isActive);
      } catch (error) {
        console.error('Error getting packaging stock alerts:', error);
        return [];
      }
    },
    create: (packagingItem) => {
      try {
        if (!packagingItem || typeof packagingItem !== 'object') {
          throw new Error('Invalid packaging material data');
        }
        if (!packagingItem.name) {
          throw new Error('Packaging material name is required');
        }
        if (!packagingItem.unit) {
          throw new Error('Unit is required');
        }
        
        const packaging = storage.get('packaging', []);
        // 检查是否已存在同名包装材料
        if (packaging.some(item => item.name === packagingItem.name)) {
          throw new Error('Packaging material with this name already exists');
        }
        
        packaging.push(packagingItem);
        return storage.set('packaging', packaging);
      } catch (error) {
        console.error('Error creating packaging material:', error);
        return false;
      }
    },
    update: (id, updates) => {
      try {
        if (!id || !updates || typeof updates !== 'object') {
          throw new Error('Invalid update parameters');
        }
        
        const packaging = storage.get('packaging', []);
        const itemIndex = packaging.findIndex(item => item.id === id);
        
        if (itemIndex === -1) {
          throw new Error('Packaging material not found');
        }
        
        // 更新包装材料
        const updatedItem = { 
          ...packaging[itemIndex], 
          ...updates, 
          updatedAt: new Date().toISOString() 
        };
        
        packaging[itemIndex] = updatedItem;
        return storage.set('packaging', packaging);
      } catch (error) {
        console.error('Error updating packaging material:', error);
        return false;
      }
    },
    delete: (id) => {
      try {
        if (!id) {
          throw new Error('Item ID is required');
        }
        
        const packaging = storage.get('packaging', []);
        const filteredPackaging = packaging.filter(item => item.id !== id);
        
        return storage.set('packaging', filteredPackaging);
      } catch (error) {
        console.error('Error deleting packaging material:', error);
        return false;
      }
    },
    // 入库操作
    stockIn: (id, quantity, referenceId = '', note = '', createdBy = '系统', amount = 0) => {
      try {
        if (!id || typeof quantity !== 'number' || quantity <= 0) {
          throw new Error('Invalid packaging stock in parameters');
        }
        
        const packaging = storage.get('packaging', []);
        const itemIndex = packaging.findIndex(item => item.id === id);
        
        if (itemIndex === -1) {
          throw new Error('Packaging material not found');
        }
        
        // 更新库存
        const beforeQuantity = packaging[itemIndex].currentStock;
        const afterQuantity = beforeQuantity + quantity;
        packaging[itemIndex].currentStock = afterQuantity;
        packaging[itemIndex].updatedAt = new Date().toISOString();
        
        // 如果提供了金额，计算并更新加权平均单价
        if (amount > 0) {
          // 计算加权平均单价
          const totalCost = (packaging[itemIndex].unitPrice || 0) * beforeQuantity + amount;
          const totalQuantity = afterQuantity;
          packaging[itemIndex].unitPrice = totalCost / totalQuantity;
        }
        
        // 创建库存变动记录
        const stockChange = {
          id: `packaging_stock_change_${Date.now()}`,
          packagingId: id,
          type: 'purchase',
          quantity: quantity,
          amount: amount,
          beforeQuantity: beforeQuantity,
          afterQuantity: afterQuantity,
          referenceId: referenceId,
          note: note,
          createdAt: new Date().toISOString(),
          createdBy: createdBy
        };
        
        const changes = storage.get('packagingStockChanges', []);
        changes.push(stockChange);
        storage.set('packagingStockChanges', changes);
        
        return storage.set('packaging', packaging);
      } catch (error) {
        console.error('Error performing packaging stock in:', error);
        return false;
      }
    },
    
    // 出库操作
    stockOut: (id, quantity, referenceId = '', note = '', createdBy = '系统') => {
      try {
        if (!id || typeof quantity !== 'number' || quantity <= 0) {
          throw new Error('Invalid packaging stock out parameters');
        }
        
        const packaging = storage.get('packaging', []);
        const itemIndex = packaging.findIndex(item => item.id === id);
        
        if (itemIndex === -1) {
          throw new Error('Packaging material not found');
        }
        
        // 检查库存是否足够
        const beforeQuantity = packaging[itemIndex].currentStock;
        if (beforeQuantity < quantity) {
          throw new Error('Insufficient packaging stock');
        }
        
        // 更新库存
        const afterQuantity = beforeQuantity - quantity;
        packaging[itemIndex].currentStock = afterQuantity;
        packaging[itemIndex].updatedAt = new Date().toISOString();
        
        // 创建库存变动记录
        const stockChange = {
          id: `packaging_stock_change_${Date.now()}`,
          packagingId: id,
          type: 'production_consumption',
          quantity: -quantity,
          beforeQuantity: beforeQuantity,
          afterQuantity: afterQuantity,
          referenceId: referenceId,
          note: note,
          createdAt: new Date().toISOString(),
          createdBy: createdBy
        };
        
        const changes = storage.get('packagingStockChanges', []);
        changes.push(stockChange);
        storage.set('packagingStockChanges', changes);
        
        // 检查出库后是否触发库存预警
        const updatedPackaging = packaging[itemIndex];
        const shouldAlert = updatedPackaging.currentStock <= updatedPackaging.safetyStock;
        const wasAboveSafety = beforeQuantity > updatedPackaging.safetyStock;
        
        // 如果出库前库存高于安全库存，出库后低于或等于安全库存，则触发通知
        if (shouldAlert && wasAboveSafety) {
          const notificationData = {
            title: '包装材料库存预警',
            content: `包装材料 "${updatedPackaging.name}" 库存不足 ${updatedPackaging.currentStock} ${updatedPackaging.unit}，低于安全库存 ${updatedPackaging.safetyStock} ${updatedPackaging.unit}，请及时补货。`,
            type: 'warning',
            category: 'inventory',
            relatedId: updatedPackaging.id
          };
          DataService.notifications.create(notificationData);
        }
        
        return storage.set('packaging', packaging);
      } catch (error) {
        console.error('Error performing packaging stock out:', error);
        return false;
      }
    }
  },
  // 包装材料库存变动记录
  packagingStockChanges: {
    getAll: () => {
      try {
        return storage.get('packagingStockChanges', []);
      } catch (error) {
        console.error('Error getting all packaging stock changes:', error);
        return [];
      }
    },
    create: (stockChange) => {
      try {
        if (!stockChange || typeof stockChange !== 'object') {
          throw new Error('Invalid packaging stock change data');
        }
        
        const changes = storage.get('packagingStockChanges', []);
        changes.push(stockChange);
        return storage.set('packagingStockChanges', changes);
      } catch (error) {
        console.error('Error creating packaging stock change:', error);
        return false;
      }
    },
    update: (id, updates) => {
      try {
        if (!id || !updates || typeof updates !== 'object') {
          throw new Error('Invalid update parameters');
        }
        
        const changes = storage.get('packagingStockChanges', []);
        const changeIndex = changes.findIndex(change => change.id === id);
        
        if (changeIndex === -1) {
          throw new Error('Packaging stock change not found');
        }
        
        changes[changeIndex] = { ...changes[changeIndex], ...updates };
        return storage.set('packagingStockChanges', changes);
      } catch (error) {
        console.error('Error updating packaging stock change:', error);
        return false;
      }
    },
    delete: (id) => {
      try {
        if (!id) {
          throw new Error('Change ID is required');
        }
        
        const changes = storage.get('packagingStockChanges', []);
        const changeToDelete = changes.find(change => change.id === id);
        const filteredChanges = changes.filter(change => change.id !== id);
        const success = storage.set('packagingStockChanges', filteredChanges);
        
        if (success) {
          // 如果删除的是购买记录，重新计算对应包装材料的加权平均单价
          if (changeToDelete && changeToDelete.type === 'purchase') {
            const packagingMaterials = storage.get('packaging', []);
            const packagingIndex = packagingMaterials.findIndex(p => p.id === changeToDelete.packagingId);
            if (packagingIndex !== -1) {
              // 重新计算加权平均单价
              const purchaseChanges = filteredChanges.filter(c => c.packagingId === changeToDelete.packagingId && c.type === 'purchase');
              const totalCost = purchaseChanges.reduce((sum, change) => {
                // 首先尝试使用change.amount
                if (change.amount && change.amount > 0) {
                  return sum + change.amount;
                }
                // 如果change.amount为undefined或0，尝试从change.note中提取金额
                if (change.note) {
                  const amountMatch = change.note.match(/金额: (\d+\.?\d*)元/);
                  if (amountMatch) {
                    return sum + parseFloat(amountMatch[1]);
                  }
                }
                return sum;
              }, 0);
              const totalQuantity = purchaseChanges.reduce((sum, change) => sum + change.quantity, 0);
              packagingMaterials[packagingIndex].unitPrice = totalQuantity > 0 ? totalCost / totalQuantity : 0;
              packagingMaterials[packagingIndex].updatedAt = new Date().toISOString();
              storage.set('packaging', packagingMaterials);
            }
          }
          eventBus.publishDataChange('packagingStockChanges', 'delete', { id });
        }
        
        return success;
      } catch (error) {
        console.error('Error deleting packaging stock change:', error);
        return false;
      }
    },
    getByPackagingId: (packagingId) => {
      try {
        const changes = storage.get('packagingStockChanges', []);
        return changes.filter(change => change.packagingId === packagingId);
      } catch (error) {
        console.error(`Error getting packaging stock changes for packaging ${packagingId}:`, error);
        return [];
      }
    }
  },
  // 生产记录数据操作
  productionRecords: {
    getAll: () => {
      try {
        return storage.get('productionRecords', []);
      } catch (error) {
        console.error('Error getting all production records:', error);
        return [];
      }
    },
    create: (record) => {
      try {
        if (!record || typeof record !== 'object') {
          throw new Error('Invalid production record data');
        }
        const records = storage.get('productionRecords', []);
        records.push(record);
        const success = storage.set('productionRecords', records);
        if (success) {
          // 创建生产记录通知
          const notificationData = {
            title: '生产记录创建',
            content: `成功创建生产记录，订单ID：${record.orderId || '无'}，生产时间：${record.productionDate || new Date().toLocaleDateString()}，数量：${record.quantity || 1}。`,
            type: 'info',
            category: 'production',
            relatedId: record.id
          };
          DataService.notifications.create(notificationData);
        }
        return success;
      } catch (error) {
        console.error('Error creating production record:', error);
        return false;
      }
    },
    // 删除生产记录
    delete: (id) => {
      try {
        const records = storage.get('productionRecords', []);
        const filteredRecords = records.filter(record => record.id !== id);
        const success = storage.set('productionRecords', filteredRecords);
        if (success) {
          eventBus.publishDataChange('productionRecords', 'delete', { id });
        }
        return success;
      } catch (error) {
        console.error(`Error deleting production record ${id}:`, error);
        return false;
      }
    },
    // 保存所有生产记录
    saveAll: (records) => {
      try {
        if (!Array.isArray(records)) {
          throw new Error('Invalid production records data');
        }
        const success = storage.set('productionRecords', records);
        if (success) {
          eventBus.publishDataChange('productionRecords', 'saveAll', records);
        }
        return success;
      } catch (error) {
        console.error('Error saving production records:', error);
        return false;
      }
    }
  },
  // 客户数据操作
  customers: {
    getAll: () => {
      try {
        return storage.get('customers', []);
      } catch (error) {
        console.error('Error getting all customers:', error);
        return [];
      }
    },
    getById: (id) => {
      try {
        const customers = storage.get('customers', []);
        return customers.find(customer => customer.id === id) || null;
      } catch (error) {
        console.error(`Error getting customer by id ${id}:`, error);
        return null;
      }
    },
    create: (customer) => {
      try {
        if (!customer || typeof customer !== 'object') {
          throw new Error('Invalid customer data');
        }
        const customers = storage.get('customers', []);
        customers.push(customer);
        return storage.set('customers', customers);
      } catch (error) {
        console.error('Error creating customer:', error);
        return false;
      }
    },
    update: (id, updates) => {
      try {
        if (!updates || typeof updates !== 'object') {
          throw new Error('Invalid update data');
        }
        const customers = storage.get('customers', []);
        const index = customers.findIndex(customer => customer.id === id);
        if (index === -1) return false;
        
        customers[index] = { ...customers[index], ...updates, updatedAt: new Date().toISOString() };
        return storage.set('customers', customers);
      } catch (error) {
        console.error(`Error updating customer ${id}:`, error);
        return false;
      }
    },
    delete: (id) => {
      try {
        const customers = storage.get('customers', []);
        const filteredCustomers = customers.filter(customer => customer.id !== id);
        return storage.set('customers', filteredCustomers);
      } catch (error) {
        console.error(`Error deleting customer ${id}:`, error);
        return false;
      }
    }
  },
  // 生产计划数据操作
  productionPlans: {
    getAll: () => {
      try {
        return storage.get('productionPlans', []);
      } catch (error) {
        console.error('Error getting all production plans:', error);
        return [];
      }
    },
    getById: (id) => {
      try {
        const plans = storage.get('productionPlans', []);
        return plans.find(plan => plan.id === id) || null;
      } catch (error) {
        console.error(`Error getting production plan by id ${id}:`, error);
        return null;
      }
    },
    create: (plan) => {
      try {
        if (!plan || typeof plan !== 'object') {
          throw new Error('Invalid production plan data');
        }
        const plans = storage.get('productionPlans', []);
        plans.push(plan);
        const success = storage.set('productionPlans', plans);
        if (success) {
          // 创建生产计划通知
          const notificationData = {
            title: '生产计划创建',
            content: `成功创建生产计划，计划日期：${plan.planDate || new Date().toLocaleDateString()}，预计产量：${plan.estimatedQuantity || 0}。`,
            type: 'info',
            category: 'production',
            relatedId: plan.id
          };
          DataService.notifications.create(notificationData);
        }
        return success;
      } catch (error) {
        console.error('Error creating production plan:', error);
        return false;
      }
    },
    update: (id, updates) => {
      try {
        if (!updates || typeof updates !== 'object') {
          throw new Error('Invalid update data');
        }
        const plans = storage.get('productionPlans', []);
        const index = plans.findIndex(plan => plan.id === id);
        if (index === -1) return false;
        
        plans[index] = { ...plans[index], ...updates, updatedAt: new Date().toISOString() };
        return storage.set('productionPlans', plans);
      } catch (error) {
        console.error(`Error updating production plan ${id}:`, error);
        return false;
      }
    },
    delete: (id) => {
      try {
        const plans = storage.get('productionPlans', []);
        const filteredPlans = plans.filter(plan => plan.id !== id);
        return storage.set('productionPlans', filteredPlans);
      } catch (error) {
        console.error(`Error deleting production plan ${id}:`, error);
        return false;
      }
    }
  },
  // 配方数据操作
  recipes: {
    getAll: () => {
      try {
        let recipes = storage.get('recipes', []);
        
        // 从基础设置中获取所有口味
        const tastes = storage.get('tastes', []);
        
        // 创建一个配方名称到配方的映射，用于快速查找
        const recipeMap = new Map();
        recipes.forEach(recipe => {
          recipeMap.set(recipe.name, recipe);
        });
        
        // 为每个口味创建对应的配方（如果不存在）
        tastes.forEach(taste => {
          if (!recipeMap.has(taste.name)) {
            // 创建新配方
            const newRecipe = {
              id: `recipe_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
              name: taste.name,
              ingredients: [],
              totalWeight: 0,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            };
            recipes.push(newRecipe);
            recipeMap.set(taste.name, newRecipe);
          }
        });
        
        // 移除不在基础设置中的配方
        recipes = recipes.filter(recipe => {
          return tastes.some(taste => taste.name === recipe.name);
        });
        
        // 如果没有配方，初始化默认配方
        if (recipes.length === 0) {
          recipes = initializeDefaultRecipes();
        }
        
        // 保存更新后的配方列表
        storage.set('recipes', recipes);
        
        return recipes;
      } catch (error) {
        console.error('Error getting all recipes:', error);
        return [];
      }
    },
    getById: (id) => {
      try {
        const recipes = storage.get('recipes', []);
        return recipes.find(recipe => recipe.id === id) || null;
      } catch (error) {
        console.error(`Error getting recipe by id ${id}:`, error);
        return null;
      }
    },
    getByName: (name) => {
      try {
        const recipes = storage.get('recipes', []);
        return recipes.find(recipe => recipe.name === name) || null;
      } catch (error) {
        console.error(`Error getting recipe by name ${name}:`, error);
        return null;
      }
    },
    create: (recipe) => {
      try {
        if (!recipe || typeof recipe !== 'object') {
          throw new Error('Invalid recipe data');
        }
        if (!recipe.name) {
          throw new Error('Recipe name is required');
        }
        if (!Array.isArray(recipe.ingredients) || recipe.ingredients.length === 0) {
          throw new Error('Recipe must have at least one ingredient');
        }
        
        // 计算配方总重量
        const totalWeight = recipe.ingredients.reduce((sum, ing) => sum + ing.amount, 0);
        
        // 为配方生成ID和添加总重量
        const newRecipe = {
          ...recipe,
          id: recipe.id || `recipe_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          totalWeight,
          createdAt: recipe.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        
        const recipes = storage.get('recipes', []);
        recipes.push(newRecipe);
        
        storage.set('recipes', recipes);
        return newRecipe;
      } catch (error) {
        console.error('Error creating recipe:', error);
        return null;
      }
    },
    update: (id, updates) => {
      try {
        if (!id || !updates || typeof updates !== 'object') {
          throw new Error('Invalid update parameters');
        }
        
        const recipes = storage.get('recipes', []);
        const index = recipes.findIndex(recipe => recipe.id === id);
        
        if (index === -1) {
          throw new Error('Recipe not found');
        }
        
        // 更新配方
        const updatedRecipe = { ...recipes[index], ...updates, updatedAt: new Date().toISOString() };
        
        // 如果更新了配料，重新计算总重量
        if (updates.ingredients) {
          updatedRecipe.totalWeight = updates.ingredients.reduce((sum, ing) => sum + ing.amount, 0);
        }
        
        recipes[index] = updatedRecipe;
        const success = storage.set('recipes', recipes);
        if (success) {
          eventBus.publishDataChange('recipes', 'update', { id, data: updatedRecipe });
        }
        
        return updatedRecipe;
      } catch (error) {
        console.error(`Error updating recipe ${id}:`, error);
        return null;
      }
    },
    delete: (id) => {
      try {
        if (!id) {
          throw new Error('Recipe ID is required');
        }
        
        const recipes = storage.get('recipes', []);
        const filteredRecipes = recipes.filter(recipe => recipe.id !== id);
        
        // 如果删除后没有配方，初始化默认配方
        if (filteredRecipes.length === 0) {
          const defaultRecipes = initializeDefaultRecipes();
          storage.set('recipes', defaultRecipes);
        } else {
          storage.set('recipes', filteredRecipes);
        }
        
        return true;
      } catch (error) {
        console.error(`Error deleting recipe ${id}:`, error);
        return false;
      }
    },
    // 保存所有配方
    saveAll: (recipes) => {
      try {
        if (!Array.isArray(recipes)) {
          throw new Error('Invalid recipes data');
        }
        const success = storage.set('recipes', recipes);
        if (success) {
          eventBus.publishDataChange('recipes', 'saveAll', recipes);
        }
        return success;
      } catch (error) {
        console.error('Error saving recipes:', error);
        return false;
      }
    }
  },
  // 运费设置数据操作
  shipping: {
    getDefaultCost: () => {
      try {
        const shippingSettings = storage.get('shippingSettings', {});
        return shippingSettings.defaultCost || 3;
      } catch (error) {
        console.error('Error getting default shipping cost:', error);
        return 3;
      }
    },
    getRemoteCost: () => {
      try {
        const shippingSettings = storage.get('shippingSettings', {});
        return shippingSettings.remoteCost || 13;
      } catch (error) {
        console.error('Error getting remote shipping cost:', error);
        return 13;
      }
    },
    setDefaultCost: (cost) => {
      try {
        const shippingSettings = storage.get('shippingSettings', {});
        shippingSettings.defaultCost = cost;
        return storage.set('shippingSettings', shippingSettings);
      } catch (error) {
        console.error('Error setting default shipping cost:', error);
        return false;
      }
    },
    setRemoteCost: (cost) => {
      try {
        const shippingSettings = storage.get('shippingSettings', {});
        shippingSettings.remoteCost = cost;
        return storage.set('shippingSettings', shippingSettings);
      } catch (error) {
        console.error('Error setting remote shipping cost:', error);
        return false;
      }
    },
    getAllSettings: () => {
      try {
        return storage.get('shippingSettings', {});
      } catch (error) {
        console.error('Error getting all shipping settings:', error);
        return {};
      }
    },
    updateAllSettings: (settings) => {
      try {
        return storage.set('shippingSettings', settings);
      } catch (error) {
        console.error('Error updating all shipping settings:', error);
        return false;
      }
    }
  },
  // 系统设置数据操作
  settings: {
    get: (key) => {
      try {
        const settings = storage.get('settings', {});
        return settings[key];
      } catch (error) {
        console.error(`Error getting setting for key ${key}:`, error);
        return null;
      }
    },
    set: (key, value) => {
      try {
        const settings = storage.get('settings', {});
        settings[key] = value;
        return storage.set('settings', settings);
      } catch (error) {
        console.error(`Error setting setting for key ${key}:`, error);
        return false;
      }
    },
    getAll: () => {
      try {
        return storage.get('settings', {});
      } catch (error) {
        console.error('Error getting all settings:', error);
        return {};
      }
    },
    updateAll: (newSettings) => {
      try {
        const currentSettings = storage.get('settings', {});
        const updatedSettings = { ...currentSettings, ...newSettings };
        return storage.set('settings', updatedSettings);
      } catch (error) {
        console.error('Error updating all settings:', error);
        return false;
      }
    }
  },
  // 通知管理
  notifications: {
    // 获取所有通知
    getAll: () => {
      try {
        return storage.get('notifications', []);
      } catch (error) {
        console.error('Error getting all notifications:', error);
        return [];
      }
    },
    
    // 根据ID获取通知
    getById: (id) => {
      try {
        const notifications = storage.get('notifications', []);
        return notifications.find(notification => notification.id === id) || null;
      } catch (error) {
        console.error(`Error getting notification by id ${id}:`, error);
        return null;
      }
    },
    
    // 获取未读通知
    getUnread: () => {
      try {
        const notifications = storage.get('notifications', []);
        return notifications.filter(notification => !notification.read);
      } catch (error) {
        console.error('Error getting unread notifications:', error);
        return [];
      }
    },
    
    // 获取通知数量
    getCount: () => {
      try {
        const notifications = storage.get('notifications', []);
        return {
          total: notifications.length,
          unread: notifications.filter(notification => !notification.read).length
        };
      } catch (error) {
        console.error('Error getting notification count:', error);
        return { total: 0, unread: 0 };
      }
    },
    
    // 创建通知
    create: (notificationData) => {
      try {
        const { Notification } = require('../models');
        const notification = Notification.create(notificationData);
        
        const notifications = storage.get('notifications', []);
        notifications.unshift(notification); // 添加到开头
        
        if (storage.set('notifications', notifications)) {
          eventBus.publishDataChange('notifications', 'create', notification);
          return notification;
        }
        return null;
      } catch (error) {
        console.error('Error creating notification:', error);
        return null;
      }
    },
    
    // 标记通知为已读
    markAsRead: (id) => {
      try {
        const notifications = storage.get('notifications', []);
        const index = notifications.findIndex(notification => notification.id === id);
        
        if (index === -1) return null;
        
        notifications[index].read = true;
        notifications[index].readAt = new Date().toISOString();
        
        if (storage.set('notifications', notifications)) {
          eventBus.publishDataChange('notifications', 'update', notifications[index]);
          return notifications[index];
        }
        return null;
      } catch (error) {
        console.error(`Error marking notification ${id} as read:`, error);
        return null;
      }
    },
    
    // 标记所有通知为已读
    markAllAsRead: () => {
      try {
        const notifications = storage.get('notifications', []);
        const unreadNotifications = notifications.filter(notification => !notification.read);
        
        if (unreadNotifications.length === 0) return true;
        
        // 标记所有未读通知为已读
        const updatedNotifications = notifications.map(notification => 
          notification.read ? notification : {
            ...notification,
            read: true,
            readAt: new Date().toISOString()
          }
        );
        
        if (storage.set('notifications', updatedNotifications)) {
          eventBus.publishDataChange('notifications', 'markAllAsRead');
          return true;
        }
        return false;
      } catch (error) {
        console.error('Error marking all notifications as read:', error);
        return false;
      }
    },
    
    // 删除通知
    delete: (id) => {
      try {
        const notifications = storage.get('notifications', []);
        const filteredNotifications = notifications.filter(notification => notification.id !== id);
        
        if (storage.set('notifications', filteredNotifications)) {
          eventBus.publishDataChange('notifications', 'delete', id);
          return true;
        }
        return false;
      } catch (error) {
        console.error(`Error deleting notification ${id}:`, error);
        return false;
      }
    },
    
    // 清除所有通知
    clear: () => {
      try {
        if (storage.set('notifications', [])) {
          eventBus.publishDataChange('notifications', 'clear');
          return true;
        }
        return false;
      } catch (error) {
        console.error('Error clearing all notifications:', error);
        return false;
      }
    },
    
    // 清除已读通知
    clearRead: () => {
      try {
        const notifications = storage.get('notifications', []);
        const unreadNotifications = notifications.filter(notification => !notification.read);
        
        if (storage.set('notifications', unreadNotifications)) {
          eventBus.publishDataChange('notifications', 'clearRead');
          return true;
        }
        return false;
      } catch (error) {
        console.error('Error clearing read notifications:', error);
        return false;
      }
    }
  },
  // 历史记录管理
  history: {
    // 添加历史记录
    add: (type, data) => {
      try {
        if (!type || !data) {
          throw new Error('Invalid history parameters');
        }
        
        const history = storage.get('history', []);
        const historyItem = {
          id: `history_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          type,
          data,
          createdAt: new Date().toISOString()
        };
        
        history.push(historyItem);
        return storage.set('history', history);
      } catch (error) {
        console.error('Error adding history record:', error);
        return false;
      }
    },
    
    // 获取历史记录
    get: (type, limit = 20) => {
      try {
        const history = storage.get('history', []);
        const filteredHistory = type ? 
          history.filter(item => item.type === type) : 
          history;
        
        // 按时间倒序排序并限制数量
        return filteredHistory
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .slice(0, limit);
      } catch (error) {
        console.error('Error getting history records:', error);
        return [];
      }
    },
    
    // 清除历史记录
    clear: (type) => {
      try {
        const history = storage.get('history', []);
        const filteredHistory = type ? 
          history.filter(item => item.type !== type) : 
          [];
        
        return storage.set('history', filteredHistory);
      } catch (error) {
        console.error('Error clearing history records:', error);
        return false;
      }
    }
  }
};

export default DataService;