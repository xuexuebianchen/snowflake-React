# 配方管理成本计算详情UI修复报告

## 修复日期
2026年2月4日

## 问题描述
配方管理中的"成本计算详情"弹窗显示问题：
1. **背景色错误**：模态框使用白色/浅灰色背景，与深色夜市主题不协调
2. **文字看不清**：浅色文字在浅色背景上对比度不足
3. **表格样式不统一**：表格使用浅色主题，与整体风格不符
4. **悬停效果缺失**：鼠标悬停时没有明显的视觉反馈

## 根本原因
1. **Ant Design版本差异**：项目使用的是 Ant Design v6.2.2，而不是v4
2. **API变更**：v6中Modal的样式API从 `bodyStyle` 改为 `styles` 对象
3. **CSS优先级不足**：自定义CSS被Ant Design默认样式覆盖

## 修复方案

### 1️⃣ 使用Ant Design v6的新API

**修改前（v4 API）：**
```javascript
<Modal
  bodyStyle={{
    background: 'rgba(26, 31, 58, 0.95)',
    padding: '24px'
  }}
>
```

**修改后（v6 API）：**
```javascript
<Modal
  wrapClassName="cost-details-modal"
  styles={{
    body: {
      background: 'rgba(26, 31, 58, 0.95)',
      padding: '24px'
    },
    header: {
      background: 'rgba(42, 53, 85, 0.95)',
      borderBottom: '2px solid rgba(255, 216, 155, 0.3)'
    },
    content: {
      background: 'rgba(26, 31, 58, 0.98)',
      border: '2px solid rgba(255, 216, 155, 0.3)',
      boxShadow: '0 12px 48px rgba(0, 0, 0, 0.8)'
    }
  }}
>
```

### 2️⃣ 优化标题颜色

```javascript
title={<span style={{ color: '#ffd89b' }}>成本计算详情</span>}
```

### 3️⃣ 深色主题卡片设计

**顶部统计卡片：**
```javascript
<div style={{ 
  flex: 1, 
  background: 'rgba(42, 53, 85, 0.6)', 
  padding: '16px', 
  borderRadius: '8px',
  border: '1px solid rgba(255, 216, 155, 0.3)'
}}>
  <Text style={{ color: '#d1d5db', fontSize: '14px' }}>总重量</Text>
  <Text strong style={{ color: '#ffd89b', fontSize: '18px' }}>494.0g</Text>
</div>
```

### 4️⃣ 表格样式优化

**表头颜色：**
- 材料名称：金色 `#ffd89b`
- 用量：绿色 `#95de64`
- 单价：黄色 `#ffc53d`
- 成本：红色 `#ff7875`

**CSS样式：**
```css
.cost-details-modal.ant-modal-wrap .ant-table-thead > tr > th {
  background: rgba(42, 53, 85, 0.8) !important;
  color: #ffd89b !important;
  border-bottom: 2px solid rgba(255, 216, 155, 0.3) !important;
}

.cost-details-modal.ant-modal-wrap .ant-table-tbody > tr {
  background: rgba(42, 53, 85, 0.5) !important;
}

.cost-details-modal.ant-modal-wrap .ant-table-tbody > tr:hover {
  background: rgba(255, 216, 155, 0.15) !important;
}
```

### 5️⃣ 计算方式区域美化

**材料列表项：**
```javascript
<li style={{ 
  color: '#f8f9fa', 
  marginBottom: '8px',
  padding: '10px 14px',
  background: 'rgba(42, 53, 85, 0.6)',
  borderRadius: '8px',
  borderLeft: '4px solid rgba(255, 216, 155, 0.6)',
  transition: 'all 0.3s ease'
}}>
  <span style={{ color: '#ffd89b' }}>椰子油</span>
  {' × '}
  <span style={{ color: '#95de64' }}>20.0g</span>
  {' × '}
  <span style={{ color: '#ffc53d' }}>¥0.0302/g</span>
  {' = '}
  <span style={{ color: '#ff7875' }}>¥0.60</span>
</li>
```

**总成本卡片：**
```javascript
<div style={{ 
  background: 'rgba(24, 144, 255, 0.15)', 
  padding: '14px 18px', 
  borderRadius: '10px',
  border: '2px solid rgba(24, 144, 255, 0.4)',
  boxShadow: '0 2px 8px rgba(24, 144, 255, 0.2)'
}}>
  <p style={{ color: '#f8f9fa' }}>
    总成本 = ... = 
    <span style={{ color: '#69c0ff', fontSize: '20px', fontWeight: '800' }}>
      ¥10.74
    </span>
  </p>
</div>
```

**成本/克卡片：**
```javascript
<div style={{ 
  background: 'rgba(82, 196, 26, 0.15)', 
  padding: '14px 18px', 
  borderRadius: '10px',
  border: '2px solid rgba(82, 196, 26, 0.4)',
  boxShadow: '0 2px 8px rgba(82, 196, 26, 0.2)'
}}>
  <p style={{ color: '#f8f9fa' }}>
    成本/克 = ... = 
    <span style={{ color: '#95de64', fontSize: '20px', fontWeight: '800' }}>
      ¥0.0217/g
    </span>
  </p>
</div>
```

### 6️⃣ CSS全局样式增强

```css
/* 成本详情模态框内的Divider */
.cost-details-modal.ant-modal-wrap .ant-divider {
  border-color: rgba(255, 216, 155, 0.3) !important;
}

.cost-details-modal.ant-modal-wrap .ant-divider-inner-text {
  color: #ffd89b !important;
}

/* 关闭按钮样式 */
.cost-details-modal.ant-modal-wrap .ant-modal-close {
  color: #ffd89b !important;
}

.cost-details-modal.ant-modal-wrap .ant-modal-close:hover {
  color: #ffe4b5 !important;
  background: rgba(255, 216, 155, 0.1) !important;
}
```

## 视觉效果

### 颜色方案
- **主背景**：`rgba(26, 31, 58, 0.95)` - 深靛蓝色
- **卡片背景**：`rgba(42, 53, 85, 0.6)` - 深灰蓝色
- **标题/强调**：`#ffd89b` - 暖金色
- **数值显示**：
  - 总成本：`#69c0ff` - 蓝色
  - 成本/克：`#95de64` - 绿色
  - 用量：`#95de64` - 绿色
  - 单价：`#ffc53d` - 黄色
  - 成本：`#ff7875` - 红色

### 交互效果
- **表格行悬停**：背景变为 `rgba(255, 216, 155, 0.15)`
- **关闭按钮悬停**：颜色变为 `#ffe4b5`，背景 `rgba(255, 216, 155, 0.1)`
- **过渡动画**：`transition: all 0.3s ease`

## 修改文件清单

1. ✅ `/src/pages/RecipeManagement.js`
   - 更新Modal组件使用v6 API
   - 优化内容区域样式
   - 增强颜色对比度

2. ✅ `/src/App.css`
   - 添加 `.cost-details-modal` 样式
   - 优化表格样式
   - 增强悬停效果

## 技术要点

### Ant Design v6 Modal API
```javascript
// v6 新API
<Modal
  styles={{
    body: { /* body样式 */ },
    header: { /* header样式 */ },
    content: { /* content样式 */ },
    footer: { /* footer样式 */ },
    mask: { /* mask样式 */ }
  }}
/>

// v4 旧API（已废弃）
<Modal
  bodyStyle={{ /* body样式 */ }}
  headerStyle={{ /* header样式 */ }}
/>
```

### CSS选择器优先级
使用 `.cost-details-modal.ant-modal-wrap` 确保足够的优先级覆盖默认样式。

## 测试建议

1. **功能测试**：
   - 打开成本计算详情弹窗
   - 验证所有文字清晰可读
   - 检查颜色对比度

2. **交互测试**：
   - 鼠标悬停表格行
   - 悬停关闭按钮
   - 滚动长列表

3. **视觉测试**：
   - 检查深色主题一致性
   - 验证颜色搭配协调
   - 确认边框和阴影效果

## 总结

通过使用Ant Design v6的新API和深色主题设计，成功将成本计算详情弹窗改造为符合中式夜市风格的深色界面。所有文字清晰可读，颜色对比度充足，交互效果流畅，完美融入整体设计风格。

