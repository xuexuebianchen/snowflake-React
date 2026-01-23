/**
 * 原材料库存变动记录数据模型
 * 定义库存变动记录的数据结构和默认值
 */

// 库存变动类型
export const STOCK_CHANGE_TYPES = {
  PURCHASE: 'purchase',      // 采购入库
  PRODUCTION_CONSUMPTION: 'production_consumption',  // 生产消耗
  STOCKTAKE_INCREASE: 'stocktake_increase',  // 盘点增加
  STOCKTAKE_DECREASE: 'stocktake_decrease',  // 盘点减少
  MANUAL_ADJUSTMENT: 'manual_adjustment',  // 手动调整
  SPOILED: 'spoiled',        // 变质损耗
};

// 原材料库存变动记录数据结构定义
const MaterialStockChange = {
  // 变动记录ID
  id: { type: 'string', default: () => `stock_change_${Date.now()}` },
  // 原材料ID
  materialId: { type: 'string', default: '' },
  // 变动类型
  type: { type: 'string', default: STOCK_CHANGE_TYPES.PURCHASE },
  // 变动数量
  quantity: { type: 'number', default: 0 },
  // 变动前数量
  beforeQuantity: { type: 'number', default: 0 },
  // 变动后数量
  afterQuantity: { type: 'number', default: 0 },
  // 关联ID（如采购记录ID、生产订单ID等）
  referenceId: { type: 'string', default: '' },
  // 备注
  note: { type: 'string', default: '' },
  // 创建时间
  createdAt: { type: 'string', default: () => new Date().toISOString() },
  // 创建人
  createdBy: { type: 'string', default: '系统' },
};

/**
 * 创建新库存变动记录实例
 * @param {Object} data - 库存变动记录数据
 * @returns {Object} - 完整的库存变动记录对象
 */
MaterialStockChange.create = (data = {}) => {
  const record = {};
  
  Object.keys(MaterialStockChange).forEach(key => {
    if (key !== 'create' && key !== 'validate' && key !== 'STOCK_CHANGE_TYPES') {
      const field = MaterialStockChange[key];
      if (data[key] !== undefined) {
        record[key] = data[key];
      } else {
        record[key] = typeof field.default === 'function' ? field.default() : field.default;
      }
    }
  });
  
  return record;
};

/**
 * 验证库存变动记录数据
 * @param {Object} record - 库存变动记录对象
 * @returns {Object} - 验证结果 { isValid: boolean, errors: array }
 */
MaterialStockChange.validate = (record) => {
  const errors = [];
  
  if (!record.materialId || typeof record.materialId !== 'string') {
    errors.push('原材料ID不能为空且必须是字符串');
  }
  
  if (!record.type || typeof record.type !== 'string' || !Object.values(STOCK_CHANGE_TYPES).includes(record.type)) {
    errors.push('变动类型无效');
  }
  
  if (typeof record.quantity !== 'number') {
    errors.push('变动数量必须是数字');
  }
  
  if (record.quantity === 0) {
    errors.push('变动数量不能为0');
  }
  
  if (typeof record.beforeQuantity !== 'number' || record.beforeQuantity < 0) {
    errors.push('变动前数量必须是非负数字');
  }
  
  if (typeof record.afterQuantity !== 'number' || record.afterQuantity < 0) {
    errors.push('变动后数量必须是非负数字');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export default MaterialStockChange;