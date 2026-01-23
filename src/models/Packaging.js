/**
 * 包装材料数据模型
 * 定义包装材料的数据结构和默认值
 */

// 包装材料数据结构定义
const Packaging = {
  // 包装材料ID
  id: { type: 'string', default: () => `packaging_${Date.now()}` },
  // 包装材料名称
  name: { type: 'string', default: '' },
  // 包装类型（如：盒子、袋子、标签等）
  type: { type: 'string', default: '盒子' },
  // 规格
  specification: { type: 'string', default: '' },
  // 单位
  unit: { type: 'string', default: '个' },
  // 当前库存
  currentStock: { type: 'number', default: 0 },
  // 安全库存阈值
  safetyStock: { type: 'number', default: 0 },
  // 单价
  unitPrice: { type: 'number', default: 0 },
  // 备注
  note: { type: 'string', default: '' },
  // 是否可用
  isActive: { type: 'boolean', default: true },
  // 创建时间
  createdAt: { type: 'string', default: () => new Date().toISOString() },
  // 更新时间
  updatedAt: { type: 'string', default: () => new Date().toISOString() }
};

/**
 * 创建新包装材料实例
 * @param {Object} data - 包装材料数据
 * @returns {Object} - 完整的包装材料对象
 */
Packaging.create = (data = {}) => {
  const packaging = {};
  
  Object.keys(Packaging).forEach(key => {
    if (key !== 'create' && key !== 'validate') {
      const field = Packaging[key];
      if (data[key] !== undefined) {
        packaging[key] = data[key];
      } else {
        packaging[key] = typeof field.default === 'function' ? field.default() : field.default;
      }
    }
  });
  
  return packaging;
};

/**
 * 验证包装材料数据
 * @param {Object} packaging - 包装材料对象
 * @returns {Object} - 验证结果 { isValid: boolean, errors: array }
 */
Packaging.validate = (packaging) => {
  const errors = [];
  
  if (!packaging.name || typeof packaging.name !== 'string') {
    errors.push('包装材料名称不能为空且必须是字符串');
  }
  
  if (!packaging.unit || typeof packaging.unit !== 'string') {
    errors.push('单位不能为空且必须是字符串');
  }
  
  if (typeof packaging.currentStock !== 'number' || packaging.currentStock < 0) {
    errors.push('当前库存必须是非负数字');
  }
  
  if (typeof packaging.safetyStock !== 'number' || packaging.safetyStock < 0) {
    errors.push('安全库存必须是非负数字');
  }
  
  if (typeof packaging.unitPrice !== 'number' || packaging.unitPrice < 0) {
    errors.push('单价必须是非负数字');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export default Packaging;