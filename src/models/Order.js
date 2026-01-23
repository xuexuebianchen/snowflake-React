/**
 * 订单数据模型
 * 定义订单的数据结构和默认值
 */

// 订单数据结构定义
const Order = {
  // 订单ID
  id: { type: 'number', default: Date.now },
  // 客户姓名
  customerName: { type: 'string', default: '' },
  // 订单日期
  orderDate: { type: 'string', default: () => new Date().toISOString().split('T')[0] },
  // 包装规格
  packageSize: { type: 'number', default: 0 },
  // 数量
  quantity: { type: 'number', default: 0 },
  // 实际价格
  actualPrice: { type: 'number', default: 0 },
  // 备注
  notes: { type: 'string', default: '' },
  // 运费类型
  shippingType: { type: 'string', default: 'default' }, // free, default, remote
  // 实际运费成本
  actualShippingCost: { type: 'number', default: 0 },
  // 独立包装数量
  independentPackagingCount: { type: 'number', default: 0 },
  // 外包装数量
  outerPackagingCount: { type: 'number', default: 0 },
  // 纸箱数量
  cartonCount: { type: 'number', default: 0 },
  // 外包装类型
  outerPackagingType: { type: 'string', default: '' },
  // 纸箱包装类型
  cartonPackagingType: { type: 'string', default: '' },
  // 选择的口味
  selectedTastes: { 
    type: 'array', 
    default: () => [],
    itemType: {
      id: { type: 'number' },
      name: { type: 'string' },
      weight: { type: 'number' }
    }
  },
  // 总重量
  totalWeight: { type: 'number', default: 0 },
  // 创建时间
  createdAt: { type: 'string', default: () => new Date().toISOString() },
  // 更新时间
  updatedAt: { type: 'string', default: () => new Date().toISOString() }
};

/**
 * 创建新订单实例
 * @param {Object} data - 订单数据
 * @returns {Object} - 完整的订单对象
 */
Order.create = (data = {}) => {
  const order = {};
  
  Object.keys(Order).forEach(key => {
    if (key !== 'create' && key !== 'validate') {
      const field = Order[key];
      if (data[key] !== undefined) {
        order[key] = data[key];
      } else {
        order[key] = typeof field.default === 'function' ? field.default() : field.default;
      }
    }
  });
  
  return order;
};

/**
 * 验证订单数据
 * @param {Object} order - 订单对象
 * @returns {Object} - 验证结果 { isValid: boolean, errors: array }
 */
Order.validate = (order) => {
  const errors = [];
  
  if (!order.customerName || typeof order.customerName !== 'string') {
    errors.push('客户姓名不能为空且必须是字符串');
  }
  
  if (!order.orderDate || typeof order.orderDate !== 'string') {
    errors.push('订单日期不能为空且必须是字符串');
  }
  
  if (typeof order.packageSize !== 'number' || order.packageSize <= 0) {
    errors.push('包装规格必须是正数');
  }
  
  if (typeof order.quantity !== 'number' || order.quantity <= 0) {
    errors.push('数量必须是正数');
  }
  
  if (typeof order.actualPrice !== 'number' || order.actualPrice < 0) {
    errors.push('实际价格必须是非负数字');
  }
  
  if (!Array.isArray(order.selectedTastes) || order.selectedTastes.length === 0) {
    errors.push('必须选择至少一种口味');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export default Order;