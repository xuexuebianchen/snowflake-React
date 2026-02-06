# 库存扣减逻辑修复文档

## 问题描述

在订单管理中标记订单发货时，系统会自动扣减口味库存。但是存在一个严重的逻辑错误：

**定制且需要单独制作的口味也会被扣减库存，这是不正确的！**

### 业务场景

假设一个客户订单包含：
- 2个标准口味（从批量生产中取货）
- 1个定制口味（单独制作，不从批量库存中取货）

当标记该订单为"已发货"时：
- ✅ **正确行为**：只扣减2个标准口味的库存
- ❌ **错误行为**：扣减所有3个口味的库存（包括定制口味）

## 问题根源

在 `dataService.js` 的 `markAsShipped` 和 `unmarkAsShipped` 函数中，扣减/恢复口味库存时没有检查口味是否为定制单独制作。

### 原代码（错误）

```javascript
// 减少口味库存
if (order.selectedTastes && Array.isArray(order.selectedTastes)) {
  let tasteStock = storage.get('tasteStock', {});
  
  order.selectedTastes.forEach(taste => {
    if (taste.name && taste.weight) {
      // 减少对应口味的库存
      if (tasteStock[taste.name]) {
        tasteStock[taste.name] -= taste.weight;
        if (tasteStock[taste.name] < 0) tasteStock[taste.name] = 0;
      }
    }
  });
  
  storage.set('tasteStock', tasteStock);
  eventBus.publishDataChange('tasteStock', 'update', {});
}
```

**问题**：没有检查 `taste.isCustomized` 和 `taste.needSeparateProduction` 字段。

## 解决方案

### 修复后的代码

```javascript
// 减少口味库存
if (order.selectedTastes && Array.isArray(order.selectedTastes)) {
  let tasteStock = storage.get('tasteStock', {});
  
  order.selectedTastes.forEach(taste => {
    // 跳过定制且需要单独制作的口味，这些口味不影响批量生产的库存
    if (taste.isCustomized && taste.needSeparateProduction) {
      console.log(`跳过定制口味库存扣减: ${taste.name} (定制单独制作)`);
      return;
    }
    
    if (taste.name && taste.weight) {
      // 减少对应口味的库存
      if (tasteStock[taste.name]) {
        tasteStock[taste.name] -= taste.weight;
        if (tasteStock[taste.name] < 0) tasteStock[taste.name] = 0;
        console.log(`扣减口味库存: ${taste.name} -${taste.weight}g, 剩余: ${tasteStock[taste.name]}g`);
      }
    }
  });
  
  storage.set('tasteStock', tasteStock);
  eventBus.publishDataChange('tasteStock', 'update', {});
}
```

### 关键改进

1. **添加定制检查**：在扣减库存前，检查 `taste.isCustomized && taste.needSeparateProduction`
2. **跳过定制口味**：如果是定制且需要单独制作的口味，直接 `return` 跳过
3. **添加日志**：记录跳过的定制口味和实际扣减的标准口味，便于调试

### 同步修复取消发货功能

在 `unmarkAsShipped` 函数中也做了相同的修复，确保取消发货时恢复库存的逻辑一致。

## 数据结构说明

### 订单中的口味对象结构

```javascript
{
  id: "taste_123",
  name: "蔓越莓坚果",
  weight: 100,
  isCustomized: false,           // 是否定制
  customNote: "",                 // 定制备注
  needSeparateProduction: false   // 是否需要单独制作
}
```

### 定制口味的判断条件

只有同时满足以下两个条件的口味才会被跳过库存扣减：
1. `isCustomized === true`（标记为定制）
2. `needSeparateProduction === true`（需要单独制作）

## 业务逻辑说明

### 标准口味（批量生产）
- 从批量生产的库存中取货
- 发货时需要扣减库存
- 取消发货时需要恢复库存

### 定制口味（单独制作）
- 独立制作，不从批量库存中取货
- 发货时**不扣减**批量库存
- 取消发货时**不恢复**批量库存

## 测试场景

### 场景1：纯标准订单
- 订单：3个标准口味（各100g）
- 发货：扣减3个口味的库存
- 取消发货：恢复3个口味的库存

### 场景2：混合订单
- 订单：2个标准口味（各100g）+ 1个定制口味（100g）
- 发货：只扣减2个标准口味的库存，跳过定制口味
- 取消发货：只恢复2个标准口味的库存，跳过定制口味

### 场景3：纯定制订单
- 订单：3个定制口味（各100g）
- 发货：不扣减任何库存
- 取消发货：不恢复任何库存

## 影响范围

### 修改的文件
- `src/utils/dataService.js`

### 修改的函数
1. `DataService.orders.markAsShipped()` - 标记订单为已发货
2. `DataService.orders.unmarkAsShipped()` - 取消标记订单为已发货

### 影响的功能模块
- 订单管理 - 标记发货功能
- 订单管理 - 取消发货功能
- 口味库存管理 - 库存扣减/恢复

## 注意事项

1. **向后兼容**：旧订单数据中的口味对象可能没有 `isCustomized` 和 `needSeparateProduction` 字段，这些字段默认为 `false`，因此旧订单的行为不受影响。

2. **日志记录**：添加了 `console.log` 用于调试，可以在浏览器控制台查看库存扣减的详细信息。

3. **数据一致性**：确保在 `OrderEntry.js` 中创建订单时，正确设置每个口味的定制信息。

## 相关文档

- [定制功能恢复文档](./CUSTOM_ORDER_RESTORE_SUMMARY.md)
- [生产计划修复文档](./CUSTOM_ORDER_FIX.md)
- [代码审查报告](./CODE_REVIEW_REPORT.md)

## 修复日期

2025-02-07

## 修复人员

AI Assistant (Claude Sonnet 4.5)

