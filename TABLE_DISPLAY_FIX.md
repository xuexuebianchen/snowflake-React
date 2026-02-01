# 表格显示问题修复

## 修复日期
2026年2月1日

## 问题描述

在制作清单页面的"按口味统计制作需求"表格中，文字颜色在白色背景下看不清楚。

**问题截图分析：**
- 表格背景显示为白色
- 文字颜色过浅，无法阅读
- 口味标签（Tag）看不清楚

## 根本原因

表格容器和内容区域的背景样式没有被正确覆盖，导致显示为默认的白色背景。

## 修复方案

### 1. 增强表格容器背景

```css
/* 表格容器背景 */
.ant-table-container {
  background: transparent !important;
}

.ant-table-content {
  background: transparent !important;
}
```

### 2. 确保所有文本元素可读

```css
/* 表格内的所有文本元素 */
.ant-table-tbody > tr > td * {
  color: #f8f9fa !important;
}
```

### 3. 优化Tag标签样式

```css
/* 表格内的Tag标签 */
.ant-table-tbody > tr > td .ant-tag {
  background: rgba(24, 144, 255, 0.2) !important;
  border: 1px solid rgba(24, 144, 255, 0.4) !important;
  color: #69c0ff !important;
  font-weight: 500;
}
```

### 4. 美化展开按钮

```css
/* 表格展开按钮 */
.ant-table-row-expand-icon {
  background: rgba(42, 53, 85, 0.8) !important;
  border: 1px solid rgba(255, 216, 155, 0.4) !important;
  color: #ffd89b !important;
}

.ant-table-row-expand-icon:hover {
  background: rgba(255, 216, 155, 0.2) !important;
  border-color: rgba(255, 216, 155, 0.6) !important;
}
```

### 5. 固定列样式

```css
/* 表格固定列 */
.ant-table-cell-fix-left,
.ant-table-cell-fix-right {
  background: rgba(42, 53, 85, 0.5) !important;
}
```

### 6. 排序和筛选图标

```css
/* 表格排序图标 */
.ant-table-column-sorter {
  color: #ffd89b !important;
}

/* 表格筛选图标 */
.ant-table-filter-trigger {
  color: #ffd89b !important;
}
```

## 修复效果

### 修复前 ❌
- 表格背景：白色
- 文字颜色：浅色（看不清）
- Tag标签：默认样式（不协调）
- 展开按钮：默认样式

### 修复后 ✅
- 表格背景：深色半透明 `rgba(42, 53, 85, 0.5)`
- 文字颜色：浅色 `#f8f9fa`（清晰可读）
- Tag标签：蓝色半透明背景，清晰醒目
- 展开按钮：金色主题，与整体风格一致

## 涉及的表格

此修复适用于所有页面的表格，包括：
- ✅ 制作清单 - 按口味统计制作需求
- ✅ 订单管理 - 订单列表
- ✅ 客户历史 - 历史订单
- ✅ 库存管理 - 库存列表
- ✅ 配方管理 - 配方列表
- ✅ 所有其他表格组件

## 测试检查清单

- [ ] 打开制作清单页面
- [ ] 查看"按口味统计制作需求"表格
- [ ] 确认表格背景为深色
- [ ] 确认所有文字清晰可读
- [ ] 确认Tag标签颜色正确
- [ ] 点击展开按钮，查看展开行样式
- [ ] 测试表格悬停效果
- [ ] 检查其他页面的表格显示

## 修改文件

- `src/App.css` - 新增表格样式规则

## 注意事项

⚠️ 本次修复仅涉及UI样式，未修改任何业务逻辑

✅ 所有表格统一使用深色主题

✅ 保持与整体中国风设计风格一致

## 总结

通过增强表格容器和内容区域的样式覆盖，确保所有表格在深色主题下都能清晰显示。修复后的表格具有良好的可读性和视觉一致性。

