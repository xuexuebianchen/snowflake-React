# 定制订单功能实现日志

> **重要说明：** 这是定制订单功能的完整实现记录。如果 AI 忘记上下文，将此文档发送给 AI 即可恢复所有记忆。

---

## 📌 项目背景

### 现有项目逻辑（不能改动）
1. **订单状态管理**：使用 `shipped: true/false` 字段
2. **制作清单过滤**：自动过滤 `shipped: true` 的订单
3. **发货流程**：在订单管理中标记发货 → 订单自动从制作清单移除
4. **数据服务**：所有数据通过 `DataService` 管理（在 `src/utils/dataService.js`）

### 核心文件
- `src/pages/OrderEntry.js` - 订单录入页面
- `src/pages/OrderManagement.js` - 订单管理页面
- `src/pages/ProductionPlan.js` - 制作清单页面
- `src/utils/dataService.js` - 数据服务层

---

## 🎯 功能需求

### 业务痛点
客户订购雪花酥时，经常有定制需求（如控制甜度、不要某材料、加倍某材料等），这些定制口味不能与标准口味混合制作。当前系统无法有效区分和管理定制订单。

### 解决方案
**"一键定制"方案** - 在订单录入时标记定制，生产时自动分离显示

---

## 📊 数据结构设计

### 1. 定制标签数据（新增，独立存储）
```javascript
// 存储位置：localStorage.customOrderTags
{
  tags: [
    "少糖",
    "无糖",
    "减半糖",
    "不要奥利奥",
    "不要坚果",
    "加倍草莓"
    // ... 用户自定义的标签
  ],
  createdAt: "2026-02-04T10:00:00Z",
  updatedAt: "2026-02-04T10:30:00Z"
}
```

**说明：**
- 独立存储在 `localStorage`，不通过 `DataService`
- 不影响任何现有数据和功能
- 用户可以随时添加/删除标签

### 2. 订单数据结构（扩展现有字段）
```javascript
{
  id: "order_123",
  customerName: "张三",
  phoneNumber: "13800138000",
  orderDate: "2026-02-04",
  packageSize: 500,
  actualPrice: 68.00,
  totalCost: 45.00,
  profit: 23.00,
  shipped: false,              // ✅ 现有字段，不改动
  isShipping: false,           // ✅ 现有字段，不改动
  isFamilyBox: false,          // ✅ 现有字段，不改动
  selectedTastes: [            // ✅ 现有字段，扩展子字段
    {
      id: "taste_1",
      name: "香芊紫薯酸奶",
      weight: 250,
      // ⬇️ 新增字段（在口味级别）
      isCustomized: false,        // 是否定制
      customNote: "",             // 定制说明
      needSeparateProduction: false // 是否需要单独制作
    },
    {
      id: "taste_2",
      name: "抹茶奥利奥草莓",
      weight: 250,
      // ⬇️ 新增字段（定制口味）
      isCustomized: true,         
      customNote: "控制甜度",      
      needSeparateProduction: true
    }
  ],
  orderNote: "需要今天下午3点前完成", // ✅ 现有字段，不改动
  // ... 其他现有字段
}
```

**说明：**
- 只在 `selectedTastes` 数组的每个口味对象中新增 3 个字段
- 不修改订单的其他任何字段
- 完全向后兼容，旧订单不受影响

---

## 🔧 实现细节

### 阶段1：订单录入页面（OrderEntry.js）

#### 1.1 添加定制按钮
**位置：** 在每个口味的右侧添加 🔧 图标按钮

**代码位置：** 口味列表渲染部分（大约在 `selectedTastes.map()` 中）

**UI 示意：**
```
┌────────────────────────────────────┐
│ 香芊紫薯酸奶      250g  [删除]     │
│ 厚乳草莓巴旦木    250g  [删除]     │
│ 抹茶奥利奥草莓 🔧 250g  [删除]     │  ← 点击 🔧 打开定制面板
│   └─ 💬 控制甜度                   │  ← 显示定制说明
└────────────────────────────────────┘
```

#### 1.2 定制面板（Modal）
**触发：** 点击 🔧 按钮

**面板内容：**
```
┌─────────────────────────────────────────────────────┐
│  🔧 定制此口味 - 抹茶奥利奥草莓                      │
├─────────────────────────────────────────────────────┤
│  定制说明：                                          │
│  ┌───────────────────────────────────────────┐      │
│  │ [TextArea - 可输入定制说明]               │      │
│  └───────────────────────────────────────────┘      │
│                                                      │
│  💡 快速标签（点击添加到说明中）：                   │
│  ┌───────────────────────────────────────────┐      │
│  │ [少糖] [无糖] [减半糖] [不要奥利奥]        │      │
│  │ [不要坚果] [加倍草莓]                      │      │
│  └───────────────────────────────────────────┘      │
│                                                      │
│  💬 添加新标签：                                     │
│  ┌──────────────┐  [+ 添加为快速标签]               │
│  │ [Input]      │                                   │
│  └──────────────┘                                   │
│                                                      │
│  📝 我的常用标签（点击 × 删除）：                    │
│  ┌───────────────────────────────────────────┐      │
│  │ [少糖 ×] [无糖 ×] [减半糖 ×]              │      │
│  │ [不要奥利奥 ×] [不要坚果 ×]               │      │
│  └───────────────────────────────────────────┘      │
│                                                      │
│  ☑️ 此口味需单独制作                                 │
│  （勾选后不会与其他订单混合）                        │
│                                                      │
│  [取消]  [确定]                                      │
└─────────────────────────────────────────────────────┘
```

**状态管理：**
```javascript
// 在 OrderEntry.js 中添加
const [customModalVisible, setCustomModalVisible] = useState(false);
const [currentCustomizingTaste, setCurrentCustomizingTaste] = useState(null);
const [customTags, setCustomTags] = useState([]);
const [newTagInput, setNewTagInput] = useState('');

// 加载标签
useEffect(() => {
  const tags = JSON.parse(localStorage.getItem('customOrderTags') || '{"tags":[]}');
  if (tags.tags.length === 0) {
    // 首次使用，初始化默认标签
    const defaultTags = {
      tags: ["少糖", "无糖", "减半糖", "不要奥利奥", "不要坚果", "加倍草莓"],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem('customOrderTags', JSON.stringify(defaultTags));
    setCustomTags(defaultTags.tags);
  } else {
    setCustomTags(tags.tags);
  }
}, []);

// 打开定制面板
const handleOpenCustomModal = (taste) => {
  setCurrentCustomizingTaste(taste);
  setCustomModalVisible(true);
};

// 点击快速标签
const handleQuickTagClick = (tag) => {
  // 将标签添加到定制说明中
  const currentNote = currentCustomizingTaste.customNote || '';
  const newNote = currentNote ? `${currentNote}、${tag}` : tag;
  setCurrentCustomizingTaste({
    ...currentCustomizingTaste,
    customNote: newNote
  });
};

// 添加新标签
const handleAddNewTag = () => {
  if (!newTagInput.trim()) return;
  
  const tags = JSON.parse(localStorage.getItem('customOrderTags') || '{"tags":[]}');
  if (!tags.tags.includes(newTagInput.trim())) {
    tags.tags.push(newTagInput.trim());
    tags.updatedAt = new Date().toISOString();
    localStorage.setItem('customOrderTags', JSON.stringify(tags));
    setCustomTags(tags.tags);
  }
  setNewTagInput('');
};

// 删除标签
const handleDeleteTag = (tag) => {
  const tags = JSON.parse(localStorage.getItem('customOrderTags') || '{"tags":[]}');
  tags.tags = tags.tags.filter(t => t !== tag);
  tags.updatedAt = new Date().toISOString();
  localStorage.setItem('customOrderTags', JSON.stringify(tags));
  setCustomTags(tags.tags);
};

// 确认定制
const handleConfirmCustom = () => {
  // 更新 selectedTastes 中对应口味的定制信息
  const updatedTastes = selectedTastes.map(taste => {
    if (taste.id === currentCustomizingTaste.id) {
      return {
        ...taste,
        isCustomized: true,
        customNote: currentCustomizingTaste.customNote,
        needSeparateProduction: currentCustomizingTaste.needSeparateProduction
      };
    }
    return taste;
  });
  setSelectedTastes(updatedTastes);
  setCustomModalVisible(false);
};
```

#### 1.3 保存订单时的处理
**位置：** `handleSubmit` 函数中

**说明：** 不需要特殊处理，定制信息已经保存在 `selectedTastes` 中，直接保存订单即可。

---

### 阶段2：制作清单页面（ProductionPlan.js）

#### 2.1 三区域分类逻辑

**核心逻辑：**
```javascript
// 在 calculateProductionPlan 函数中添加分类逻辑

const standardProduction = {}; // 标准批量制作
const customProduction = [];   // 定制单独制作
const attentionOrders = [];    // 需要注意的订单

orders.forEach(order => {
  // 检查订单是否被选中
  if (!selectedCustomers.includes(order.customerName)) return;
  
  // 检查是否有订单备注 → 加入"需要注意"区域
  if (order.orderNote && order.orderNote.trim()) {
    attentionOrders.push(order);
  }
  
  // 处理口味
  if (order.selectedTastes) {
    order.selectedTastes.forEach(taste => {
      // 检查口味是否被选中
      const orderTasteSelections = tasteSelections[order.id];
      if (!orderTasteSelections || !orderTasteSelections[taste.name]) return;
      
      // 判断是否定制
      if (taste.isCustomized && taste.needSeparateProduction) {
        // 定制口味 → 加入"定制单独制作"区域
        customProduction.push({
          orderId: order.id,
          customerName: order.customerName,
          tasteName: taste.name,
          weight: taste.weight,
          customNote: taste.customNote,
          orderDate: order.orderDate
        });
      } else {
        // 标准口味 → 加入"标准批量制作"区域（汇总）
        if (!standardProduction[taste.name]) {
          standardProduction[taste.name] = {
            tasteName: taste.name,
            totalWeight: 0,
            orderCount: 0,
            orders: []
          };
        }
        standardProduction[taste.name].totalWeight += taste.weight;
        standardProduction[taste.name].orderCount += 1;
        standardProduction[taste.name].orders.push({
          orderId: order.id,
          customerName: order.customerName,
          weight: taste.weight
        });
      }
    });
  }
});

// 保存分类结果
setProductionData({
  ...productionData,
  standardProduction: Object.values(standardProduction),
  customProduction,
  attentionOrders
});
```

#### 2.2 三区域 UI 显示

**区域1：📦 标准批量制作**
```jsx
<Card title={<span style={{ color: '#ffd89b' }}>📦 标准批量制作</span>}>
  {productionData.standardProduction.map(item => (
    <div key={item.tasteName} style={{ marginBottom: 16 }}>
      <h4>{item.tasteName}</h4>
      <p>总计：{item.totalWeight}g ({item.orderCount}个订单)</p>
      <Button onClick={() => showOrderDetails(item.orders)}>查看详情</Button>
    </div>
  ))}
</Card>
```

**区域2：🔧 定制单独制作**
```jsx
<Card title={<span style={{ color: '#ffd89b' }}>🔧 定制单独制作</span>}>
  {productionData.customProduction.map(item => (
    <div key={`${item.orderId}_${item.tasteName}`} style={{ marginBottom: 16 }}>
      <h4>📌 订单 #{item.orderId} - {item.customerName}</h4>
      <p>{item.tasteName} {item.weight}g</p>
      <p style={{ color: '#faad14' }}>💬 {item.customNote}</p>
      <Button onClick={() => viewOrder(item.orderId)}>查看订单</Button>
    </div>
  ))}
</Card>
```

**区域3：⚠️ 需要注意的订单**
```jsx
<Card title={<span style={{ color: '#ffd89b' }}>⚠️ 需要注意的订单</span>}>
  {productionData.attentionOrders.map(order => (
    <div key={order.id} style={{ marginBottom: 16 }}>
      <h4>📌 订单 #{order.id} - {order.customerName}</h4>
      <p style={{ color: '#ff4d4f' }}>📝 {order.orderNote}</p>
      <p>口味：{order.selectedTastes.map(t => t.name).join('、')}</p>
      <Button onClick={() => viewOrder(order.id)}>查看订单</Button>
    </div>
  ))}
</Card>
```

---

## ✅ 兼容性保证

### 不会影响的现有功能
- ✅ 订单管理（OrderManagement.js）的所有功能
- ✅ 订单录入的基础功能（添加口味、输入重量等）
- ✅ 制作清单的日期筛选、客户筛选等功能
- ✅ 库存管理（MaterialInventory.js）
- ✅ 配方管理（RecipeManagement.js）
- ✅ 数据分析（Analytics.js）
- ✅ 所有 DataService 方法

### 新增的独立功能
- 🆕 定制标记（在口味级别）
- 🆕 定制面板（Modal 弹窗）
- 🆕 快速标签管理（独立存储在 localStorage）
- 🆕 三区域分类显示（在制作清单中）

### 数据隔离
- 定制标签数据：`localStorage.customOrderTags`
- 订单定制信息：`order.selectedTastes[].isCustomized` 等字段
- 不修改任何现有的数据结构和方法
- 完全向后兼容，旧订单不受影响

---

## 🐛 常见问题和解决方案

### Q1：如果订单既有定制又有备注，会显示在哪里？
**A：** 会同时显示在多个区域：
- 标准口味 → "标准批量制作"
- 定制口味 → "定制单独制作"
- 整个订单 → "需要注意的订单"（因为有备注）

### Q2：旧订单（没有定制字段）会报错吗？
**A：** 不会。代码中使用可选链和默认值：
```javascript
if (taste.isCustomized && taste.needSeparateProduction) {
  // 定制处理
}
// 如果字段不存在，条件为 false，走标准流程
```

### Q3：如何测试功能是否正常？
**A：** 测试步骤：
1. 创建一个标准订单（不定制）→ 应该出现在"标准批量制作"
2. 创建一个定制订单（标记定制）→ 应该出现在"定制单独制作"
3. 创建一个有备注的订单 → 应该出现在"需要注意的订单"
4. 标记订单为已发货 → 应该从制作清单中消失

---

## 📝 实现检查清单

### OrderEntry.js
- [x] 添加定制按钮（🔧 图标）
- [x] 实现定制面板 Modal
- [x] 实现快速标签功能
- [x] 实现添加/删除标签功能
- [x] 保存定制信息到 selectedTastes
- [x] 显示定制说明（在口味下方）

### ProductionPlan.js
- [x] 实现三区域分类逻辑
- [x] 添加"标准批量制作"区域 UI
- [x] 添加"定制单独制作"区域 UI
- [x] 添加"需要注意的订单"区域 UI
- [x] 保持现有的过滤逻辑（shipped: true）

### 测试
- [ ] 测试标准订单流程
- [ ] 测试定制订单流程
- [ ] 测试标签管理功能
- [ ] 测试三区域显示
- [ ] 测试已发货订单过滤
- [ ] 测试旧订单兼容性

---

## 🎉 实现完成总结

### 已完成的功能

#### OrderEntry.js（订单录入页面）
1. **状态管理**：添加了 `customModalVisible`, `currentCustomizingTaste`, `customTags`, `newTagInput` 状态
2. **标签加载**：在 useEffect 中自动加载或初始化默认标签
3. **定制按钮**：在每个已选口味旁边添加 🔧 按钮
4. **定制面板 Modal**：包含三个区域
   - 定制说明输入框
   - 快速标签（点击添加到说明）
   - 添加新标签功能
   - 我的常用标签（可删除）
   - 是否需要单独制作复选框
5. **定制信息显示**：在口味下方显示定制说明和"需单独制作"标签
6. **处理函数**：
   - `handleOpenCustomModal` - 打开定制面板
   - `handleQuickTagClick` - 快速标签点击
   - `handleAddNewTag` - 添加新标签
   - `handleDeleteTag` - 删除标签
   - `handleConfirmCustom` - 确认定制
   - `handleCancelCustom` - 取消定制

#### ProductionPlan.js（制作清单页面）
1. **三区域分类逻辑**：在 `calculateProductionPlan` 函数中实现
   - `standardProduction` - 标准批量制作（汇总相同口味）
   - `customProduction` - 定制单独制作（单独列出）
   - `attentionOrders` - 需要注意的订单（有备注）
2. **三区域 UI 显示**：使用 Card 和 Row/Col 布局
   - 📦 标准批量制作（绿色主题）
   - 🔧 定制单独制作（橙色主题）
   - ⚠️ 需要注意的订单（红色主题）
3. **数据结构扩展**：productionData 新增三个字段

### 数据隔离保证
- ✅ 定制标签独立存储在 `localStorage.customOrderTags`
- ✅ 不修改任何 DataService 方法
- ✅ 完全向后兼容，旧订单不受影响
- ✅ 新增字段都是可选的，不会导致错误

---

## 🔄 如果 AI 忘记上下文

**恢复步骤：**
1. 将此文档（`CUSTOM_ORDER_IMPLEMENTATION_LOG.md`）发送给 AI
2. 说明："请根据这个实现日志继续工作"
3. AI 会立即恢复所有记忆和上下文

**关键信息：**
- 项目路径：`i:/zizhiAI/snowflake-React`
- 核心文件：`OrderEntry.js`, `ProductionPlan.js`, `OrderManagement.js`
- 数据服务：`src/utils/dataService.js`
- 现有逻辑：`shipped: true/false` 控制订单状态
- 制作清单：自动过滤 `shipped: true` 的订单

---

**最后更新时间：** 2026-02-05  
**文档版本：** v1.1  
**实现状态：** ✅ 已完成实现，待测试

