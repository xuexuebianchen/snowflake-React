// 中式设计系统 - 雪花酥订单管理系统专用

export const chineseColors = {
  // 主色系：取自朱砂、黛蓝、金
  primary: '#c3272b', // 朱砂红 - 主按钮、重要操作
  primaryLight: '#f9e0e0', // 朱砂浅色 - 背景、悬停
  secondary: '#2a5caa', // 黛蓝色 - 导航、次级按钮
  secondaryLight: '#e8eff7', // 黛蓝浅色
  accent: '#d4af37', // 金色 - 高亮、价格、荣誉标识
  
  // 中性色：取自宣纸、墨
  paper: '#f8f3e6', // 宣纸色 - 页面背景
  paperDark: '#e8ddc3', // 深宣纸色 - 卡片背景
  ink: '#333333', // 墨黑色 - 主要文字
  inkLight: '#666666', // 淡墨色 - 次要文字
  inkLighter: '#999999', // 辅助文字、边框
  
  // 功能色
  success: '#52c41a', // 成功（保持Ant Design绿）
  warning: '#fa8c16', // 警告（保持Ant Design橙）
  error: '#f5222d', // 错误（与朱砂红协调）
  info: '#2a5caa', // 信息（复用黛蓝）
};

export const chineseSpacing = {
  unit: 8, // 基础单位 8px
  xs: '4px',
  sm: '8px',
  md: '16px',
  lg: '24px',
  xl: '32px',
  xxl: '48px',
};

export const chineseBorderRadius = {
  square: '0px', // 方角，用于卡片、输入框
  small: '2px', // 小圆角，用于按钮、标签
  medium: '4px', // 中圆角
  large: '8px', // 大圆角，用于模态框
};

// 中式阴影（参考纸雕、窗棂的层次感）
export const chineseShadows = {
  light: '0 1px 3px rgba(0, 0, 0, 0.1), 0 1px 2px rgba(0, 0, 0, 0.06)',
  medium: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
  large: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
  emphasis: '0 20px 25px -5px rgba(195, 39, 43, 0.1), 0 10px 10px -5px rgba(195, 39, 43, 0.04)', // 带朱砂色调
};

// 字体建议（确保系统已安装或使用Web字体）
export const chineseTypography = {
  // 现代中文字体栈
  fontFamily: `-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Helvetica Neue', Helvetica, Arial, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol'`,
  // 标题建议使用较粗字体
  titleSize: '20px',
  titleWeight: '600',
  // 正文字体
  bodySize: '14px',
  bodyWeight: '400',
  // 小号辅助文字
  captionSize: '12px',
  captionWeight: '400',
};

// Ant Design 组件主题覆盖配置（关键！）
export const antdThemeOverrides = {
  token: {
    colorPrimary: chineseColors.primary, // 朱砂红
    colorSuccess: chineseColors.success,
    colorWarning: chineseColors.warning,
    colorError: chineseColors.error,
    colorInfo: chineseColors.info,
    colorBgBase: chineseColors.paper, // 宣纸背景
    colorTextBase: chineseColors.ink, // 墨黑文字
    borderRadius: chineseBorderRadius.small, // 统一小圆角
    fontSize: 14,
    fontFamily: chineseTypography.fontFamily,
  },
  components: {
    Button: {
      borderRadius: chineseBorderRadius.small,
    },
    Card: {
      borderRadius: chineseBorderRadius.square, // 卡片方角
      colorBgContainer: chineseColors.paperDark, // 卡片深宣纸色
    },
    Input: {
      borderRadius: chineseBorderRadius.small,
    },
    Table: {
      borderRadius: chineseBorderRadius.square,
      colorBgContainer: 'transparent',
      headerBg: chineseColors.secondaryLight, // 表头黛蓝浅色
      headerColor: chineseColors.secondary,
      rowHoverBg: chineseColors.primaryLight, // 悬停朱砂浅色
    },
  },
};
