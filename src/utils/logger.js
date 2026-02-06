/**
 * 日志工具 - 根据环境自动控制日志输出
 * 开发环境：输出所有日志
 * 生产环境：仅输出错误日志
 */

const isDevelopment = process.env.NODE_ENV === 'development';

const logger = {
  /**
   * 调试日志 - 仅在开发环境输出
   */
  log: (...args) => {
    if (isDevelopment) {
      console.log(...args);
    }
  },

  /**
   * 警告日志 - 仅在开发环境输出
   */
  warn: (...args) => {
    if (isDevelopment) {
      console.warn(...args);
    }
  },

  /**
   * 错误日志 - 始终输出
   */
  error: (...args) => {
    console.error(...args);
  },

  /**
   * 信息日志 - 仅在开发环境输出
   */
  info: (...args) => {
    if (isDevelopment) {
      console.info(...args);
    }
  },

  /**
   * 调试日志（带分组） - 仅在开发环境输出
   */
  group: (label, ...args) => {
    if (isDevelopment) {
      console.group(label);
      args.forEach(arg => console.log(arg));
      console.groupEnd();
    }
  },

  /**
   * 表格日志 - 仅在开发环境输出
   */
  table: (data) => {
    if (isDevelopment) {
      console.table(data);
    }
  }
};

export default logger;

