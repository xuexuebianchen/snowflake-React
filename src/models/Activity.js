/**
 * 活动数据模型
 * 定义活动的数据结构和默认值
 */

// 活动数据结构定义
const Activity = {
  // 活动ID
  id: { type: 'string', default: () => `activity_${Date.now()}` },
  // 活动名称
  name: { type: 'string', default: '' },
  // 活动描述
  description: { type: 'string', default: '' },
  // 活动价格
  price: { type: 'number', default: 0 },
  // 是否可用
  isActive: { type: 'boolean', default: true },
  // 创建时间
  createdAt: { type: 'string', default: () => new Date().toISOString() },
  // 更新时间
  updatedAt: { type: 'string', default: () => new Date().toISOString() }
};

/**
 * 创建新活动实例
 * @param {Object} data - 活动数据
 * @returns {Object} - 完整的活动对象
 */
Activity.create = (data = {}) => {
  const activity = {};
  
  Object.keys(Activity).forEach(key => {
    if (key !== 'create' && key !== 'validate') {
      const field = Activity[key];
      if (data[key] !== undefined) {
        activity[key] = data[key];
      } else {
        activity[key] = typeof field.default === 'function' ? field.default() : field.default;
      }
    }
  });
  
  return activity;
};

/**
 * 验证活动数据
 * @param {Object} activity - 活动对象
 * @returns {Object} - 验证结果 { isValid: boolean, errors: array }
 */
Activity.validate = (activity) => {
  const errors = [];
  
  if (!activity.name || typeof activity.name !== 'string') {
    errors.push('活动名称不能为空且必须是字符串');
  }
  
  if (typeof activity.price !== 'number' || activity.price < 0) {
    errors.push('活动价格必须是非负数字');
  }
  
  if (activity.description && typeof activity.description !== 'string') {
    errors.push('活动描述必须是字符串');
  }
  
  if (activity.isActive !== undefined && typeof activity.isActive !== 'boolean') {
    errors.push('isActive必须是布尔值');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export default Activity;