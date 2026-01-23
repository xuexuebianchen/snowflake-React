/**
 * 原材料数据模型
 * 定义原材料的数据结构和默认值
 */

// 原材料数据结构定义
const Material = {
  // 原材料ID
  id: { type: 'string', default: () => `material_${Date.now()}` },
  // 原材料名称
  name: { type: 'string', default: '' },
  // 原材料类型
  type: { type: 'string', default: '原材料' },
  // 单位
  unit: { type: 'string', default: '克' },
  // 规格
  specification: { type: 'string', default: '' },
  // 当前库存
  currentStock: { type: 'number', default: 0 },
  // 安全库存阈值
  safetyStock: { type: 'number', default: 0 },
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
 * 创建新原材料实例
 * @param {Object} data - 原材料数据
 * @returns {Object} - 完整的原材料对象
 */
Material.create = (data = {}) => {
  const material = {};
  
  Object.keys(Material).forEach(key => {
    if (key !== 'create' && key !== 'validate') {
      const field = Material[key];
      if (data[key] !== undefined) {
        material[key] = data[key];
      } else {
        material[key] = typeof field.default === 'function' ? field.default() : field.default;
      }
    }
  });
  
  return material;
};

/**
 * 验证原材料数据
 * @param {Object} material - 原材料对象
 * @returns {Object} - 验证结果 { isValid: boolean, errors: array }
 */
Material.validate = (material) => {
  const errors = [];
  
  if (!material.name || typeof material.name !== 'string') {
    errors.push('原材料名称不能为空且必须是字符串');
  }
  
  if (!material.unit || typeof material.unit !== 'string') {
    errors.push('单位不能为空且必须是字符串');
  }
  
  if (typeof material.currentStock !== 'number' || material.currentStock < 0) {
    errors.push('当前库存必须是非负数字');
  }
  
  if (typeof material.safetyStock !== 'number' || material.safetyStock < 0) {
    errors.push('安全库存必须是非负数字');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export default Material;