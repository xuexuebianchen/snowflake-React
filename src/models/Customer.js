/**
 * 客户数据模型
 * 定义客户的数据结构和默认值
 */

// 客户数据结构定义
const Customer = {
  // 客户ID
  id: { type: 'string', default: () => `customer_${Date.now()}` },
  // 客户姓名
  name: { type: 'string', default: '' },
  // 联系方式
  contact: { type: 'string', default: '' },
  // 地址
  address: { type: 'string', default: '' },
  // 备注
  note: { type: 'string', default: '' },
  // 创建时间
  createdAt: { type: 'string', default: () => new Date().toISOString() },
  // 更新时间
  updatedAt: { type: 'string', default: () => new Date().toISOString() },
  // 订单数量
  orderCount: { type: 'number', default: 0 },
  // 消费总额
  totalSpent: { type: 'number', default: 0 }
};

/**
 * 创建新客户实例
 * @param {Object} data - 客户数据
 * @returns {Object} - 完整的客户对象
 */
Customer.create = (data = {}) => {
  const customer = {};
  
  Object.keys(Customer).forEach(key => {
    if (key !== 'create' && key !== 'validate') {
      const field = Customer[key];
      if (data[key] !== undefined) {
        customer[key] = data[key];
      } else {
        customer[key] = typeof field.default === 'function' ? field.default() : field.default;
      }
    }
  });
  
  return customer;
};

/**
 * 验证客户数据
 * @param {Object} customer - 客户对象
 * @returns {Object} - 验证结果 { isValid: boolean, errors: array }
 */
Customer.validate = (customer) => {
  const errors = [];
  
  if (!customer.name || typeof customer.name !== 'string') {
    errors.push('客户姓名不能为空且必须是字符串');
  }
  
  if (customer.contact && typeof customer.contact !== 'string') {
    errors.push('联系方式必须是字符串');
  }
  
  if (customer.address && typeof customer.address !== 'string') {
    errors.push('地址必须是字符串');
  }
  
  if (customer.note && typeof customer.note !== 'string') {
    errors.push('备注必须是字符串');
  }
  
  if (customer.orderCount !== undefined && (typeof customer.orderCount !== 'number' || customer.orderCount < 0)) {
    errors.push('订单数量必须是非负整数');
  }
  
  if (customer.totalSpent !== undefined && (typeof customer.totalSpent !== 'number' || customer.totalSpent < 0)) {
    errors.push('消费总额必须是非负数字');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export default Customer;