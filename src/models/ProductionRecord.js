/**
 * 生产记录数据模型
 * 定义生产记录的数据结构和默认值
 */

// 生产记录数据结构定义
const ProductionRecord = {
  // 记录ID
  id: { type: 'string', default: () => `production_${Date.now()}` },
  // 生产日期
  productionDate: { type: 'string', default: () => new Date().toISOString().split('T')[0] },
  // 口味ID
  tasteId: { type: 'string', default: '' },
  // 口味名称
  tasteName: { type: 'string', default: '' },
  // 生产总重量(克)
  totalWeight: { type: 'number', default: 0 },
  // 实际生产重量(克) = 总重量 - 现有成品克数
  actualWeight: { type: 'number', default: 0 },
  // 现有成品克数
  existingWeight: { type: 'number', default: 0 },
  // 备注
  note: { type: 'string', default: '' },
  // 创建时间
  createdAt: { type: 'string', default: () => new Date().toISOString() },
  // 更新时间
  updatedAt: { type: 'string', default: () => new Date().toISOString() }
};

/**
 * 创建新生产记录实例
 * @param {Object} data - 生产记录数据
 * @returns {Object} - 完整的生产记录对象
 */
ProductionRecord.create = (data = {}) => {
  const record = {};
  
  Object.keys(ProductionRecord).forEach(key => {
    if (key !== 'create' && key !== 'validate') {
      const field = ProductionRecord[key];
      if (data[key] !== undefined) {
        record[key] = data[key];
      } else {
        record[key] = typeof field.default === 'function' ? field.default() : field.default;
      }
    }
  });
  
  // 计算实际生产重量
  if (data.totalWeight !== undefined && data.existingWeight !== undefined) {
    record.actualWeight = data.totalWeight - data.existingWeight;
  }
  
  return record;
};

/**
 * 验证生产记录数据
 * @param {Object} record - 生产记录对象
 * @returns {Object} - 验证结果 { isValid: boolean, errors: array }
 */
ProductionRecord.validate = (record) => {
  const errors = [];
  
  if (!record.productionDate || typeof record.productionDate !== 'string') {
    errors.push('生产日期不能为空且必须是字符串');
  }
  
  if (!record.tasteId || typeof record.tasteId !== 'string') {
    errors.push('口味ID不能为空且必须是字符串');
  }
  
  if (!record.tasteName || typeof record.tasteName !== 'string') {
    errors.push('口味名称不能为空且必须是字符串');
  }
  
  if (typeof record.totalWeight !== 'number' || record.totalWeight < 0) {
    errors.push('生产总重量必须是非负数字');
  }
  
  if (typeof record.existingWeight !== 'number' || record.existingWeight < 0) {
    errors.push('现有成品克数必须是非负数字');
  }
  
  if (record.totalWeight < record.existingWeight) {
    errors.push('生产总重量不能小于现有成品克数');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export default ProductionRecord;