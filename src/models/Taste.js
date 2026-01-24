/**
 * 口味数据模型
 * 定义口味的数据结构和默认值
 */

// 口味数据结构定义
const Taste = {
  // 口味ID
  id: { type: 'number', default: Date.now },
  // 口味名称
  name: { type: 'string', default: '' },
  // 成本(元/克)
  cost: { type: 'number', default: 0 },
  // 描述
  description: { type: 'string', default: '' },
  // 是否可用
  isActive: { type: 'boolean', default: true },
  // 创建时间
  createdAt: { type: 'string', default: () => new Date().toISOString() },
  // 更新时间
  updatedAt: { type: 'string', default: () => new Date().toISOString() }
};

/**
 * 创建新口味实例
 * @param {Object} data - 口味数据
 * @returns {Object} - 完整的口味对象
 */
Taste.create = (data = {}) => {
  const taste = {};
  
  Object.keys(Taste).forEach(key => {
    if (key !== 'create' && key !== 'validate') {
      const field = Taste[key];
      if (data[key] !== undefined) {
        taste[key] = data[key];
      } else {
        taste[key] = typeof field.default === 'function' ? field.default() : field.default;
      }
    }
  });
  
  return taste;
};

/**
 * 验证口味数据
 * @param {Object} taste - 口味对象
 * @returns {Object} - 验证结果 { isValid: boolean, errors: array }
 */
Taste.validate = (taste) => {
  const errors = [];
  
  if (!taste.name || typeof taste.name !== 'string') {
    errors.push('口味名称不能为空且必须是字符串');
  }
  
  if (typeof (taste.unitPrice || taste.cost) !== 'number' || (taste.unitPrice || taste.cost) < 0) {
    errors.push('成本必须是非负数字');
  }
  
  if (taste.description && typeof taste.description !== 'string') {
    errors.push('描述必须是字符串');
  }
  
  if (taste.isActive !== undefined && typeof taste.isActive !== 'boolean') {
    errors.push('isActive必须是布尔值');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export default Taste;