// 中式夜市主题系统 - 温馨灯火氛围
// "当深靛色的幕布漫过檐角，暖黄的灯盏便次第亮起"

export const nightMarketColors = {
  // 主色系：夜空与灯火
  nightSky: '#1a1f3a',           // 深靛色夜空
  nightSkyLight: '#2a3555',      // 浅夜空
  nightSkyDark: '#0f1425',       // 深夜空
  
  warmLight: '#ffd89b',          // 暖黄灯光
  warmLightGlow: '#ffe4b5',      // 灯光晕染
  warmLightDeep: '#ffb347',      // 深暖光
  
  lanternRed: '#ff6b6b',         // 红灯笼
  lanternRedGlow: '#ff8787',     // 灯笼光晕
  
  // 辅助色：木质与石桥
  woodBrown: '#8b6f47',          // 木窗棂
  woodBrownLight: '#a68a64',     // 浅木色
  stoneBridge: '#6b7280',        // 石桥灰
  
  // 文字色
  textPrimary: '#f8f9fa',        // 主文字（浅色）
  textSecondary: '#d1d5db',      // 次要文字
  textMuted: '#9ca3af',          // 辅助文字
  textDark: '#1f2937',           // 深色文字（用于亮色背景）
  
  // 功能色
  success: '#10b981',            // 成功
  warning: '#f59e0b',            // 警告
  error: '#ef4444',              // 错误
  info: '#3b82f6',               // 信息
  
  // 背景色
  bgPrimary: '#0f1425',          // 主背景（深夜空）
  bgSecondary: '#1a1f3a',        // 次背景（夜空）
  bgCard: 'rgba(42, 53, 85, 0.6)',  // 卡片背景（半透明）
  bgCardHover: 'rgba(42, 53, 85, 0.8)', // 卡片悬停
  bgOverlay: 'rgba(15, 20, 37, 0.9)',   // 遮罩层
};

export const nightMarketGradients = {
  // 夜空渐变
  nightSky: 'linear-gradient(180deg, #0f1425 0%, #1a1f3a 50%, #2a3555 100%)',
  nightSkyReverse: 'linear-gradient(0deg, #0f1425 0%, #1a1f3a 50%, #2a3555 100%)',
  
  // 灯光渐变
  warmGlow: 'radial-gradient(circle, rgba(255, 216, 155, 0.3) 0%, rgba(255, 216, 155, 0) 70%)',
  lanternGlow: 'radial-gradient(circle, rgba(255, 107, 107, 0.4) 0%, rgba(255, 107, 107, 0) 70%)',
  
  // 卡片渐变
  cardGlow: 'linear-gradient(135deg, rgba(255, 216, 155, 0.1) 0%, rgba(255, 179, 71, 0.05) 100%)',
  cardHover: 'linear-gradient(135deg, rgba(255, 216, 155, 0.15) 0%, rgba(255, 179, 71, 0.08) 100%)',
};

export const nightMarketShadows = {
  // 灯光投影
  warmGlow: '0 4px 20px rgba(255, 216, 155, 0.3), 0 0 40px rgba(255, 216, 155, 0.1)',
  lanternGlow: '0 4px 20px rgba(255, 107, 107, 0.4), 0 0 40px rgba(255, 107, 107, 0.2)',
  
  // 卡片阴影
  cardSoft: '0 4px 12px rgba(0, 0, 0, 0.3), 0 2px 6px rgba(0, 0, 0, 0.2)',
  cardMedium: '0 8px 24px rgba(0, 0, 0, 0.4), 0 4px 12px rgba(0, 0, 0, 0.3)',
  cardLarge: '0 12px 36px rgba(0, 0, 0, 0.5), 0 6px 18px rgba(0, 0, 0, 0.4)',
  
  // 内阴影
  insetGlow: 'inset 0 1px 2px rgba(255, 216, 155, 0.1)',
};

export const nightMarketAnimations = {
  // 灯笼摇晃动画
  lanternSwing: {
    name: 'lanternSwing',
    keyframes: `
      @keyframes lanternSwing {
        0%, 100% { transform: rotate(-2deg); }
        50% { transform: rotate(2deg); }
      }
    `,
    duration: '3s',
    timing: 'ease-in-out',
    iteration: 'infinite',
  },
  
  // 孔明灯飘动
  skyLanternFloat: {
    name: 'skyLanternFloat',
    keyframes: `
      @keyframes skyLanternFloat {
        0% { 
          transform: translateY(100vh) translateX(0) scale(0.5);
          opacity: 0;
        }
        10% {
          opacity: 1;
        }
        90% {
          opacity: 1;
        }
        100% { 
          transform: translateY(-100px) translateX(50px) scale(1);
          opacity: 0;
        }
      }
    `,
    duration: '15s',
    timing: 'linear',
    iteration: 'infinite',
  },
  
  // 灯光闪烁
  lightFlicker: {
    name: 'lightFlicker',
    keyframes: `
      @keyframes lightFlicker {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.8; }
      }
    `,
    duration: '4s',
    timing: 'ease-in-out',
    iteration: 'infinite',
  },
  
  // 卡片浮现
  cardFadeIn: {
    name: 'cardFadeIn',
    keyframes: `
      @keyframes cardFadeIn {
        from {
          opacity: 0;
          transform: translateY(20px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
    `,
    duration: '0.6s',
    timing: 'cubic-bezier(0.4, 0, 0.2, 1)',
    iteration: '1',
  },
  
  // 页面切换
  pageSlideIn: {
    name: 'pageSlideIn',
    keyframes: `
      @keyframes pageSlideIn {
        from {
          opacity: 0;
          transform: translateX(30px);
        }
        to {
          opacity: 1;
          transform: translateX(0);
        }
      }
    `,
    duration: '0.5s',
    timing: 'cubic-bezier(0.4, 0, 0.2, 1)',
    iteration: '1',
  },
  
  // 悬停发光
  hoverGlow: {
    name: 'hoverGlow',
    keyframes: `
      @keyframes hoverGlow {
        0%, 100% {
          box-shadow: 0 4px 20px rgba(255, 216, 155, 0.3), 0 0 40px rgba(255, 216, 155, 0.1);
        }
        50% {
          box-shadow: 0 4px 30px rgba(255, 216, 155, 0.5), 0 0 60px rgba(255, 216, 155, 0.2);
        }
      }
    `,
    duration: '2s',
    timing: 'ease-in-out',
    iteration: 'infinite',
  },
};

export const nightMarketSpacing = {
  xs: '4px',
  sm: '8px',
  md: '16px',
  lg: '24px',
  xl: '32px',
  xxl: '48px',
  xxxl: '64px',
};

export const nightMarketBorderRadius = {
  none: '0',
  sm: '4px',
  md: '8px',
  lg: '12px',
  xl: '16px',
  full: '9999px',
};

export const nightMarketTypography = {
  fontFamily: {
    primary: `'Ma Shan Zheng', 'Zhi Mang Xing', 'ZCOOL XiaoWei', 'Noto Serif SC', 'Source Han Serif SC', 'STSong', 'SimSun', serif`,
    secondary: `'ZCOOL QingKe HuangYou', 'Liu Jian Mao Cao', 'Long Cang', cursive`,
    body: `-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif`,
  },
  fontSize: {
    xs: '12px',
    sm: '14px',
    base: '16px',
    lg: '18px',
    xl: '20px',
    '2xl': '24px',
    '3xl': '30px',
    '4xl': '36px',
    '5xl': '48px',
  },
  fontWeight: {
    light: 300,
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
};

// Ant Design 主题配置
export const antdNightMarketTheme = {
  token: {
    colorPrimary: nightMarketColors.warmLight,
    colorSuccess: nightMarketColors.success,
    colorWarning: nightMarketColors.warning,
    colorError: nightMarketColors.error,
    colorInfo: nightMarketColors.info,
    
    colorBgBase: nightMarketColors.bgSecondary,
    colorBgContainer: nightMarketColors.bgCard,
    colorBgElevated: nightMarketColors.bgCardHover,
    
    colorText: nightMarketColors.textPrimary,
    colorTextSecondary: nightMarketColors.textSecondary,
    colorTextTertiary: nightMarketColors.textMuted,
    
    colorBorder: 'rgba(255, 216, 155, 0.2)',
    colorBorderSecondary: 'rgba(255, 216, 155, 0.1)',
    
    borderRadius: 8,
    fontSize: 14,
    fontFamily: nightMarketTypography.fontFamily.body,
    
    boxShadow: nightMarketShadows.cardSoft,
    boxShadowSecondary: nightMarketShadows.cardMedium,
  },
  components: {
    Layout: {
      headerBg: nightMarketColors.nightSky,
      siderBg: nightMarketColors.nightSkyDark,
      bodyBg: nightMarketColors.bgPrimary,
    },
    Menu: {
      darkItemBg: nightMarketColors.nightSkyDark,
      darkItemSelectedBg: 'rgba(255, 216, 155, 0.15)',
      darkItemHoverBg: 'rgba(255, 216, 155, 0.1)',
      darkItemColor: nightMarketColors.textSecondary,
      darkItemSelectedColor: nightMarketColors.warmLight,
      darkItemHoverColor: nightMarketColors.warmLightGlow,
    },
    Card: {
      colorBgContainer: nightMarketColors.bgCard,
      boxShadow: nightMarketShadows.cardSoft,
    },
    Button: {
      primaryColor: nightMarketColors.nightSkyDark,
      primaryBg: nightMarketColors.warmLight,
      defaultBg: 'rgba(255, 216, 155, 0.1)',
      defaultColor: nightMarketColors.warmLight,
      defaultBorderColor: nightMarketColors.warmLight,
    },
    Table: {
      headerBg: 'rgba(255, 216, 155, 0.1)',
      headerColor: nightMarketColors.warmLight,
      rowHoverBg: 'rgba(255, 216, 155, 0.05)',
      colorBgContainer: 'rgba(42, 53, 85, 0.4)',
    },
    Input: {
      colorBgContainer: 'rgba(42, 53, 85, 0.6)',
      colorText: nightMarketColors.textPrimary,
      colorBorder: 'rgba(255, 216, 155, 0.3)',
      colorPrimaryHover: nightMarketColors.warmLightGlow,
    },
    Select: {
      colorBgContainer: 'rgba(42, 53, 85, 0.6)',
      colorText: nightMarketColors.textPrimary,
      colorBorder: 'rgba(255, 216, 155, 0.3)',
    },
  },
};

export default {
  colors: nightMarketColors,
  gradients: nightMarketGradients,
  shadows: nightMarketShadows,
  animations: nightMarketAnimations,
  spacing: nightMarketSpacing,
  borderRadius: nightMarketBorderRadius,
  typography: nightMarketTypography,
  antdTheme: antdNightMarketTheme,
};

