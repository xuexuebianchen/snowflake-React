/**
 * 规格数据模型
 * 定义规格的数据结构和默认值
 */

// 规格数据结构定义
const Specification = {
  // 规格ID
  id: { type: 'string', default: () => `spec_${Date.now()}` },
  // 规格名称（如"100g", "200g"）
  name: { type: 'string', default: '' },
  // 重量（克）
  weight: { type: 'number', default: 0 },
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
 * 创建新规格实例
 * @param {Object} data - 规格数据
 * @returns {Object} - 完整的规格对象
 */
Specification.create = (data = {}) => {
  const spec = {};
  
  Object.keys(Specification).forEach(key => {
    if (key !== 'create' && key !== 'validate') {
      const field = Specification[key];
      if (data[key] !== undefined) {
        spec[key] = data[key];
      } else {
        spec[key] = typeof field.default === 'function' ? field.default() : field.default;
      }
    }
  });
  
  return spec;
};

/**
 * 验证规格数据
 * @param {Object} spec - 规格对象
 * @returns {Object} - 验证结果 { isValid: boolean, errors: array }
 */
Specification.validate = (spec) => {
  const errors = [];
  
  if (!spec.name || typeof spec.name !== 'string') {
    errors.push('规格名称不能为空且必须是字符串');
  }
  
  if (typeof spec.weight !== 'number' || spec.weight <= 0) {
    errors.push('重量必须是正数');
  }
  
  if (spec.description && typeof spec.description !== 'string') {
    errors.push('描述必须是字符串');
  }
  
  if (spec.isActive !== undefined && typeof spec.isActive !== 'boolean') {
    errors.push('isActive必须是布尔值');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export default Specification;