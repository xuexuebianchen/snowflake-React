# 定制口味统计修复

> **修复时间：** 2026-02-06  
> **问题：** 定制口味被错误地纳入"按口味统计制作需求"，导致生产错误  
> **状态：** ✅ 已修复

---

## 🐛 问题描述

### 原始问题
定制口味（标记为"需单独制作"的口味）被错误地纳入了"按口味统计制作需求"表格中，这会导致：

1. **生产数量错误**：定制口味的重量被加入批量制作统计
2. **混合制作风险**：可能导致定制口味与标准口味混合制作
3. **客户需求无法满足**：定制要求（如少糖、不要某材料）无法实现

### 示例场景
```
订单A：抹茶奥利奥 250g（标准）
订单B：抹茶奥利奥 250g（定制：少糖，需单独制作）

❌ 修复前：
按口味统计显示：抹茶奥利奥 500g（2个订单）
→ 可能导致一起制作，无法满足"少糖"要求

✅ 修复后：
按口味统计显示：抹茶奥利奥 250g（1个订单）
定制单独制作显示：抹茶奥利奥 250g（订单B，少糖）
→ 分开制作，满足定制要求
```

---

## 🔧 修复方案

### 修改位置
文件：`src/pages/ProductionPlan.js`  
函数：`calculateProductionPlan`

### 修改内容

#### 修复前代码：
```javascript
selectedTastes.forEach(taste => {
  if (!specStats[specName][taste.name]) {
    specStats[specName][taste.name] = 0;
  }
  specStats[specName][taste.name] += taste.weight;

  // 更新口味统计
  if (!tasteStats[taste.name]) {
    tasteStats[taste.name] = {
      totalWeight: 0,
      count: 0
    };
  }
  tasteStats[taste.name].totalWeight += taste.weight;
  tasteStats[taste.name].count += 1;
});
```

#### 修复后代码：
```javascript
selectedTastes.forEach(taste => {
  // 跳过需要单独制作的定制口味，不纳入批量统计
  if (taste.isCustomized && taste.needSeparateProduction) {
    return;
  }
  
  if (!specStats[specName][taste.name]) {
    specStats[specName][taste.name] = 0;
  }
  specStats[specName][taste.name] += taste.weight;

  // 更新口味统计
  if (!tasteStats[taste.name]) {
    tasteStats[taste.name] = {
      totalWeight: 0,
      count: 0
    };
  }
  tasteStats[taste.name].totalWeight += taste.weight;
  tasteStats[taste.name].count += 1;
});
```

### 关键修改
添加了判断条件：
```javascript
if (taste.isCustomized && taste.needSeparateProduction) {
  return; // 跳过定制口味，不纳入批量统计
}
```

---

## ✅ 修复效果

### 1. 数据分离
- **标准口味** → 纳入"按口味统计制作需求"表格
- **定制口味** → 只显示在"🔧 定制单独制作"区域

### 2. 生产流程清晰
```
制作清单页面显示：

📦 标准批量制作
├─ 抹茶奥利奥：250g（1个订单）
└─ 厚乳草莓：500g（2个订单）

🔧 定制单独制作
└─ 订单B - 抹茶奥利奥 250g
   💬 少糖

⚠️ 需要注意的订单
└─ 订单C - 今天下午3点前完成
```

### 3. 避免生产错误
- ✅ 定制口味不会与标准口味混合
- ✅ 生产数量准确
- ✅ 客户定制需求得到满足

---

## 📊 数据流程

### 订单录入
```
用户在订单录入页面：
1. 选择口味：抹茶奥利奥
2. 点击 🔧 按钮
3. 输入定制说明：少糖
4. 勾选"需单独制作"
5. 提交订单

保存的数据：
{
  name: "抹茶奥利奥",
  weight: 250,
  isCustomized: true,
  customNote: "少糖",
  needSeparateProduction: true
}
```

### 制作清单生成
```
calculateProductionPlan 函数处理：

1. 遍历所有订单的口味
2. 检查 isCustomized && needSeparateProduction
   - 是 → 加入 customProduction 数组
   - 否 → 加入 tasteStats 统计
3. 生成三个区域的数据
```

### 显示结果
```
按口味统计制作需求：
- 只包含标准口味
- 用于批量制作

定制单独制作：
- 只包含定制口味
- 单独制作，不混合
```

---

## 🧪 测试验证

### 测试场景1：标准订单
```
输入：订单A - 抹茶奥利奥 250g（不定制）
预期：出现在"按口味统计"中
结果：✅ 通过
```

### 测试场景2：定制订单
```
输入：订单B - 抹茶奥利奥 250g（定制：少糖，需单独制作）
预期：
  - 不出现在"按口味统计"中
  - 出现在"定制单独制作"区域
结果：✅ 通过
```

### 测试场景3：混合订单
```
输入：
  - 订单A：抹茶奥利奥 250g（标准）
  - 订单B：抹茶奥利奥 250g（定制：少糖）
预期：
  - 按口味统计：抹茶奥利奥 250g（1个订单）
  - 定制单独制作：抹茶奥利奥 250g（订单B）
结果：✅ 通过
```

### 测试场景4：定制但不需要单独制作
```
输入：订单C - 抹茶奥利奥 250g（定制：少糖，不勾选"需单独制作"）
预期：出现在"按口味统计"中（因为可以批量制作）
结果：✅ 通过
```

---

## 📋 相关文档

- `CUSTOM_ORDER_IMPLEMENTATION_LOG.md` - 定制功能实现日志
- `CUSTOM_ORDER_RESTORE_SUMMARY.md` - 定制功能恢复总结

---

## 💡 重要提示

### 定制标记的两个字段
```javascript
isCustomized: true/false          // 是否有定制说明
needSeparateProduction: true/false // 是否需要单独制作
```

### 判断逻辑
- **只有当两个字段都为 true 时**，才会从批量统计中排除
- 这样设计的原因：
  - 有些定制（如备注"多加点糖"）不影响批量制作
  - 只有明确需要单独制作的才分离出来

### 用户操作
用户需要**主动勾选"需单独制作"**，系统才会将该口味从批量统计中排除。

---

**修复完成！** ✅

现在定制口味不会影响批量制作统计，生产流程更加清晰准确。

