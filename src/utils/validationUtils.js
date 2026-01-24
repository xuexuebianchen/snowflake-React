/**
 * 数据验证工具类
 * 提供各种数据验证方法，确保数据完整性和一致性
 */
const validationUtils = {
  // 验证是否为非空字符串
  isNotEmptyString: (value) => {
    return typeof value === 'string' && value.trim().length > 0;
  },

  // 验证是否为有效数字
  isNumber: (value) => {
    return !isNaN(parseFloat(value)) && isFinite(value);
  },

  // 验证是否为正整数
  isPositiveInteger: (value) => {
    return Number.isInteger(value) && value > 0;
  },

  // 验证是否为非负数
  isNonNegativeNumber: (value) => {
    return validationUtils.isNumber(value) && value >= 0;
  },

  // 验证是否为有效日期
  isDate: (value) => {
    return !isNaN(new Date(value).getTime());
  },

  // 验证是否为有效ID
  isValidId: (id) => {
    return validationUtils.isNumber(id) && id > 0;
  },

  // 验证订单数据
  validateOrder: (order) => {
    const errors = [];

    if (!order || typeof order !== 'object') {
      errors.push('订单数据必须是一个对象');
    } else {
      if (!validationUtils.isNotEmptyString(order.customerName)) {
        errors.push('客户姓名不能为空');
      }

      if (!validationUtils.isNumber(order.packageSize) || order.packageSize <= 0) {
        errors.push('包装规格必须是一个正数');
      }

      if (!order.selectedTastes || !Array.isArray(order.selectedTastes) || order.selectedTastes.length === 0) {
        errors.push('至少选择一个口味');
      } else {
        order.selectedTastes.forEach((taste, index) => {
          if (!taste.id || !taste.name || !validationUtils.isNumber(taste.weight)) {
            errors.push(`口味 ${index + 1} 数据不完整`);
          }
        });
      }

      if (!validationUtils.isNumber(order.actualPrice) || order.actualPrice <= 0) {
        errors.push('售价必须是一个正数');
      }

      if (!validationUtils.isNumber(order.totalWeight) || order.totalWeight <= 0) {
        errors.push('总重量必须是一个正数');
      }

      if (!validationUtils.isNumber(order.totalCost)) {
        errors.push('总成本必须是一个数字');
      }

      if (!validationUtils.isNumber(order.profit)) {
        errors.push('利润必须是一个数字');
      }

      if (!validationUtils.isDate(order.createdAt)) {
        errors.push('创建时间必须是一个有效日期');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  },

  // 验证口味数据
  validateTaste: (taste) => {
    const errors = [];

    if (!taste || typeof taste !== 'object') {
      errors.push('口味数据必须是一个对象');
    } else {
      if (!validationUtils.isNotEmptyString(taste.name)) {
        errors.push('口味名称不能为空');
      }

      if (!validationUtils.isNumber(taste.unitPrice || taste.cost) || (taste.unitPrice || taste.cost) < 0) {
        errors.push('成本价必须是非负数');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  },

  // 验证规格数据
  validateSpecification: (spec) => {
    const errors = [];

    if (!spec || typeof spec !== 'object') {
      errors.push('规格数据必须是一个对象');
    } else {
      if (!validationUtils.isNotEmptyString(spec.name)) {
        errors.push('规格名称不能为空');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  },

  // 验证客户数据
  validateCustomer: (customer) => {
    const errors = [];

    if (!customer || typeof customer !== 'object') {
      errors.push('客户数据必须是一个对象');
    } else {
      if (!validationUtils.isNotEmptyString(customer.name)) {
        errors.push('客户姓名不能为空');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  },

  // 验证邮费设置
  validateShippingCost: (cost) => {
    if (!validationUtils.isNumber(cost) || cost < 0) {
      return {
        isValid: false,
        errors: ['邮费必须是非负数']
      };
    }

    return {
      isValid: true,
      errors: []
    };
  }
};

export default validationUtils;
