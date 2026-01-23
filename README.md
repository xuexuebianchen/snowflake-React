# 雪花酥管理系统 React 版

## 项目简介

这是雪花酥管理系统的React版本，提供了订单管理、原材料库存、生产计划等功能。

## 目录结构

```
snowflake-React/
├── public/              # 静态资源目录
├── src/                 # 源代码目录
│   ├── components/      # 通用组件
│   ├── contexts/        # 全局上下文
│   ├── hooks/           # 自定义钩子
│   ├── models/          # 数据模型
│   ├── pages/           # 页面组件
│   ├── utils/           # 工具函数
│   ├── App.js           # 应用入口组件
│   └── index.js         # 渲染入口
├── build/               # 构建输出目录
├── package.json         # 项目配置和依赖
├── package-lock.json    # 依赖锁定文件
├── start.bat            # Windows启动脚本
└── README.md            # 项目说明文档
```

## 快速开始

### 1. 启动项目

#### 方法一：使用启动脚本

双击运行 `start.bat` 文件，脚本会自动检查依赖并启动开发服务器。

#### 方法二：手动启动

1. 打开命令提示符（CMD）
2. 进入项目目录：`cd I:\zizhiAI\snowflake-React`
3. 安装依赖：`npm install`
4. 启动开发服务器：`npm start`

### 2. 访问项目

项目启动后，会自动在浏览器中打开 http://localhost:3000

## 功能模块

1. **仪表板** - 查看系统概览和关键指标
2. **订单录入** - 创建和管理订单
3. **原材料库存** - 管理原材料的库存和采购
4. **生产计划** - 制定和跟踪生产计划
5. **客户历史** - 查看客户订单历史
6. **数据分析** - 生成销售和生产数据分析
7. **设置** - 系统配置和用户设置

## 数据迁移

如果您之前使用过旧版本的雪花酥系统，系统会自动检测并提示您迁移数据。

- 点击"立即迁移"按钮将旧数据转换为新版本格式
- 点击"稍后再说"可以暂时关闭迁移提示

## 开发说明

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm start
```

### 构建生产版本

```bash
npm run build
```

### 运行测试

```bash
npm test
```

## 技术栈

- React 18
- Ant Design
- React Router
- Axios (API请求)
- LocalStorage (数据存储)

## 问题解决

### 常见错误

1. **依赖安装失败**
   - 检查网络连接
   - 尝试使用 `npm install --registry=https://registry.npmmirror.com` 使用国内镜像

2. **端口被占用**
   - 关闭占用3000端口的程序
   - 或使用 `npm start -- --port 3001` 更换端口

3. **数据显示异常**
   - 检查浏览器控制台是否有错误信息
   - 尝试清除浏览器缓存和localStorage数据

## 原始项目

原始项目文件仍然保留在 `I:\zizhiAI\snowflake_cake_system` 目录中，您可以随时访问。

## 联系方式

如有问题，请联系系统管理员。
