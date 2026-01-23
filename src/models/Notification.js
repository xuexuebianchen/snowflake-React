/**
 * 通知数据模型
 * 定义通知的数据结构和默认值
 */

// 通知数据结构定义
const Notification = {
  // 通知ID
  id: { type: 'string', default: () => `notification_${Date.now()}` },
  // 通知类型
  type: { type: 'string', default: 'info' }, // info, warning, error, success
  // 通知标题
  title: { type: 'string', default: '' },
  // 通知内容
  content: { type: 'string', default: '' },
  // 是否已读
  read: { type: 'boolean', default: false },
  // 关联数据ID
  referenceId: { type: 'string', default: '' },
  // 关联数据类型
  referenceType: { type: 'string', default: '' }, // material, packaging, order, production
  // 创建时间
  createdAt: { type: 'string', default: () => new Date().toISOString() },
  // 阅读时间
  readAt: { type: 'string', default: null }
};

/**
 * 创建新通知实例
 * @param {Object} data - 通知数据
 * @returns {Object} - 完整的通知对象
 */
Notification.create = (data = {}) => {
  const notification = {};
  
  Object.keys(Notification).forEach(key => {
    if (key !== 'create' && key !== 'validate') {
      const field = Notification[key];
      if (data[key] !== undefined) {
        notification[key] = data[key];
      } else {
        notification[key] = typeof field.default === 'function' ? field.default() : field.default;
      }
    }
  });
  
  return notification;
};

/**
 * 验证通知数据
 * @param {Object} notification - 通知对象
 * @returns {Object} - 验证结果 { isValid: boolean, errors: array }
 */
Notification.validate = (notification) => {
  const errors = [];
  
  if (!notification.title || typeof notification.title !== 'string') {
    errors.push({ field: 'title', message: '通知标题不能为空且必须是字符串' });
  }
  
  if (!notification.content || typeof notification.content !== 'string') {
    errors.push({ field: 'content', message: '通知内容不能为空且必须是字符串' });
  }
  
  const validTypes = ['info', 'warning', 'error', 'success'];
  if (notification.type && !validTypes.includes(notification.type)) {
    errors.push({ field: 'type', message: '通知类型必须是info、warning、error或success' });
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export default Notification;