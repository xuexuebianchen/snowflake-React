import React, { useState } from 'react';
import { Card, Form, Input, InputNumber, Button, Table, Space, Tag, Modal, Typography, Divider, Tabs, message, DatePicker, Select, Switch } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ArrowUpOutlined, ArrowDownOutlined, WarningOutlined, FileTextOutlined, AlertOutlined, BoxPlotOutlined, CheckOutlined } from '@ant-design/icons';
import { useAppContext } from '../contexts/AppContext';
import { Material, ProductionRecord, Packaging } from '../models';
import dayjs from 'dayjs';
const { RangePicker } = DatePicker;
const { Option } = Select;

const { Title, Text } = Typography;


const MaterialInventory = () => {
  const [form] = Form.useForm();
  const [editingMaterial, setEditingMaterial] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [activeTab, setActiveTab] = useState('materials');
  const [stockInForm] = Form.useForm();
  const [stockOutForm] = Form.useForm();
  const [isStockInModalVisible, setIsStockInModalVisible] = useState(false);
  const [isStockOutModalVisible, setIsStockOutModalVisible] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [selectedProductionRecord, setSelectedProductionRecord] = useState(null);
  const [selectedPackaging, setSelectedPackaging] = useState(null);
  const [isProductionRecordModalVisible, setIsProductionRecordModalVisible] = useState(false);
  const [isPackagingModalVisible, setIsPackagingModalVisible] = useState(false);
  const [editingPackaging, setEditingPackaging] = useState(null);
  const [dateRange, setDateRange] = useState(null);
  const [packagingDateRange, setPackagingDateRange] = useState(null);
  const [selectedPurchaseMaterial, setSelectedPurchaseMaterial] = useState(null);
  const [selectedPackagingPurchase, setSelectedPackagingPurchase] = useState(null);
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [purchaseForm] = Form.useForm();
  const [isPurchaseModalVisible, setIsPurchaseModalVisible] = useState(false);
  const [packagingPurchaseForm] = Form.useForm();
  const [isPackagingPurchaseModalVisible, setIsPackagingPurchaseModalVisible] = useState(false);
  const [purchaseAmount, setPurchaseAmount] = useState(0);
  const [purchaseWeight, setPurchaseWeight] = useState(1);
  const [packagingPurchaseAmount, setPackagingPurchaseAmount] = useState(0);
  const [packagingPurchaseQuantity, setPackagingPurchaseQuantity] = useState(1);

  // 使用AppContext获取数据和操作方法
  const { 
    materials, 
    materialStockChanges, 
    productionRecords, 
    packaging, 
    recipes, 
    packagingStockChanges,
    inventoryAlerts,
    tastes,
    showAlertDetails,
    addMaterial, 
    updateMaterial, 
    deleteMaterial, 
    materialStockIn, 
    materialStockOut,
    deleteMaterialStockChange,
    addProductionRecord, 
    updateProductionRecord, 
    deleteProductionRecord,
    addPackaging, 
    updatePackaging, 
    deletePackaging,
    packagingStockIn,
    packagingStockOut,
    deletePackagingStockChange
  } = useAppContext();

  // 从旧版本导入数据的功能
  const importOldVersionData = () => {
    try {
      // 从localStorage获取旧版本的materialPurchases数据
      const oldMaterialPurchases = JSON.parse(localStorage.getItem('materialPurchases')) || [];
      const oldMaterialInventory = JSON.parse(localStorage.getItem('materialInventory')) || [];
      
      if (oldMaterialPurchases.length === 0 && oldMaterialInventory.length === 0) {
        message.info('没有检测到旧版本数据');
        return;
      }
      
      // 导入原材料库存数据
      oldMaterialInventory.forEach(inventory => {
        // 检查是否已存在该原材料
        const existingMaterial = materials.find(m => m.name === inventory.materialName);
        if (!existingMaterial) {
          // 创建新原材料（只保留必要字段）
          addMaterial({
            name: inventory.materialName,
            currentStock: inventory.currentStock,
            safetyStock: inventory.safetyStock || 100,
            cost: inventory.cost || 0,
            isActive: true
          });
        } else {
          // 更新现有原材料的库存
          updateMaterial(existingMaterial.id, {
            currentStock: inventory.currentStock,
            safetyStock: inventory.safetyStock || existingMaterial.safetyStock
          });
        }
      });
      
      // 导入购买历史记录
      oldMaterialPurchases.forEach(purchase => {
        // 查找对应的原材料
        const material = materials.find(m => m.name === purchase.materialName);
        if (material) {
          // 计算单位成本
          const unitCost = purchase.weight > 0 ? purchase.amount / purchase.weight : 0;
          
          // 使用materialStockIn方法导入购买记录
          materialStockIn(
            material.id,
            purchase.weight,
            purchase.id,
            `旧版本购买记录: ${purchase.date} - 金额: ${purchase.amount}元`,
            '系统'
          );
          
          // 更新原材料的成本
          updateMaterial(material.id, {
            cost: unitCost
          });
        }
      });
      
      message.success('旧版本数据导入成功！');
    } catch (error) {
      console.error('导入旧版本数据失败:', error);
      message.error('导入旧版本数据失败，请检查控制台日志');
    }
  };

  const handleSubmit = async (values) => {
    const materialData = {
      ...Material.create(values),
      id: editingMaterial?.id || `material_${Date.now()}`,
      currentStock: editingMaterial?.currentStock || 0,
      createdAt: editingMaterial?.createdAt || new Date().toISOString()
    };

    try {
      if (editingMaterial) {
        await updateMaterial(materialData.id, materialData);
        message.success('原材料更新成功！');
      } else {
        await addMaterial(materialData);
        message.success('原材料添加成功！');
      }
      
      setIsModalVisible(false);
      setEditingMaterial(null);
      form.resetFields();
    } catch (error) {
      message.error('操作失败，请重试！');
    }
  };

  const handleEdit = (material) => {
    setEditingMaterial(material);
    form.setFieldsValue(material);
    setIsModalVisible(true);
  };

  const handleDelete = (id) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除这个原材料吗？',
      onOk: async () => {
        try {
          await deleteMaterial(id);
          message.success('原材料删除成功！');
        } catch (error) {
          message.error('删除失败，请重试！');
        }
      }
    });
  };

  // 生产记录处理函数
  const handleProductionRecordSubmit = async (values) => {
    const productionData = {
      ...values,
      productionDate: dayjs(values.productionDate).toISOString(),
      id: selectedProductionRecord?.id || `production_${Date.now()}`,
      createdAt: selectedProductionRecord?.createdAt || new Date().toISOString()
    };

    try {
      // 处理原材料消耗
      if (productionData.taste && productionData.productionWeight) {
        // 根据口味找到对应的配方
        const recipe = recipes.find(r => r.name === productionData.taste);
        if (recipe && recipe.ingredients && recipe.ingredients.length > 0) {
          // 计算配方总重量
          const recipeTotalWeight = recipe.totalWeight || recipe.ingredients.reduce((sum, ing) => sum + (ing.amount || 0), 0);
          if (recipeTotalWeight > 0) {
            // 计算生产重量与配方总重量的比例
            const ratio = productionData.productionWeight / recipeTotalWeight;
            
            // 计算每种原材料的实际用量并执行出库
            for (const ingredient of recipe.ingredients) {
              // 计算实际用量
              const actualQuantity = ingredient.amount * ratio;
              // 查找原材料
              const material = materials.find(m => m.name === ingredient.material);
              if (material) {
                // 执行原材料出库操作（消耗）
                await materialStockOut(material.id, actualQuantity, productionData.id, '生产消耗', '系统');
              }
            }
          }
        }
      } else if (productionData.materialsUsed && productionData.materialsUsed.length > 0) {
        // 保留原有逻辑，处理手动输入的原材料消耗
        for (const item of productionData.materialsUsed) {
          // 查找原材料
          const material = materials.find(m => m.name === item.materialName);
          if (material) {
            // 执行原材料出库操作（消耗）
            await materialStockOut(material.id, item.quantity, productionData.id, '生产消耗', '系统');
          }
        }
      }

      if (selectedProductionRecord) {
        await updateProductionRecord(productionData.id, productionData);
        message.success('生产记录更新成功！库存已自动调整！');
      } else {
        await addProductionRecord(productionData);
        message.success('生产记录添加成功！库存已自动调整！');
        
        // 更新对应口味的现有库存
        if (productionData.taste && productionData.productionWeight) {
          try {
            // 从本地存储获取当前口味库存
            const currentTasteStock = JSON.parse(localStorage.getItem('tasteStock') || '{}');
            // 增加对应口味的库存
            const tasteName = productionData.taste;
            const currentStock = currentTasteStock[tasteName] || 0;
            const newStock = currentStock + productionData.productionWeight;
            // 更新库存
            currentTasteStock[tasteName] = newStock;
            // 保存回本地存储
            localStorage.setItem('tasteStock', JSON.stringify(currentTasteStock));
            console.log(`口味 ${tasteName} 库存已更新为 ${newStock} 克`);
          } catch (error) {
            console.error('更新口味库存失败:', error);
          }
        }
      }
      
      setIsProductionRecordModalVisible(false);
      setSelectedProductionRecord(null);
      form.resetFields();
    } catch (error) {
      console.error('处理生产记录错误:', error);
      message.error('操作失败，请重试！');
    }
  };

  const handleDeleteProductionRecord = (id) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除这个生产记录吗？',
      onOk: async () => {
        try {
          await deleteProductionRecord(id);
          message.success('生产记录删除成功！');
        } catch (error) {
          message.error('删除失败，请重试！');
        }
      }
    });
  };

  // 包装库存处理函数
  const handlePackagingSubmit = async (values) => {
    const packagingData = {
      ...Packaging.create(values),
      id: editingPackaging?.id || `packaging_${Date.now()}`,
      currentStock: editingPackaging?.currentStock || 0,
      createdAt: editingPackaging?.createdAt || new Date().toISOString()
    };

    try {
      if (editingPackaging) {
        await updatePackaging(packagingData.id, packagingData);
        message.success('包装材料更新成功！');
      } else {
        await addPackaging(packagingData);
        message.success('包装材料添加成功！');
      }
      
      setIsPackagingModalVisible(false);
      setEditingPackaging(null);
      form.resetFields();
    } catch (error) {
      message.error('操作失败，请重试！');
    }
  };

  const handleEditPackaging = (packagingItem) => {
    setEditingPackaging(packagingItem);
    form.setFieldsValue(packagingItem);
    setIsPackagingModalVisible(true);
  };

  const handleDeletePackaging = (id) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除这个包装材料吗？',
      onOk: async () => {
        try {
          await deletePackaging(id);
          message.success('包装材料删除成功！');
        } catch (error) {
          message.error('删除失败，请重试！');
        }
      }
    });
  };

  const handlePackagingStockIn = async (values) => {
    const { quantity, referenceId, note } = values;
    try {
      await packagingStockIn(selectedPackaging.id, quantity, referenceId, note, '系统');
      message.success('入库成功！');
      setIsPackagingModalVisible(false);
      stockInForm.resetFields();
      setSelectedPackaging(null);
    } catch (error) {
      message.error('入库失败，请重试！');
    }
  };

  const handlePackagingStockOut = async (values) => {
    const { quantity, referenceId, note } = values;
    try {
      await packagingStockOut(selectedPackaging.id, quantity, referenceId, note, '系统');
      message.success('出库成功！');
      setIsPackagingModalVisible(false);
      stockOutForm.resetFields();
      setSelectedPackaging(null);
    } catch (error) {
      message.error('出库失败，请检查库存是否充足！');
    }
  };

  const showPackagingStockInModal = (packagingItem) => {
    setSelectedPackaging(packagingItem);
    setIsPackagingModalVisible(true);
  };

  const showPackagingStockOutModal = (packagingItem) => {
    setSelectedPackaging(packagingItem);
    setIsPackagingModalVisible(true);
  };

  const handleStockIn = async (values) => {
    const { quantity, amount, unit, referenceId, note } = values;
    try {
      // 执行入库操作
      await materialStockIn(selectedMaterial.id, quantity, referenceId, note, '系统', amount);
      
      // 使用加权平均法计算新的单位成本
      // 获取所有该原材料的购买记录
      const purchases = materialStockChanges
        .filter(change => change.materialId === selectedMaterial.id && change.type === 'purchase');
      
      // 计算总成本和总数量
      let totalCost = 0;
      let totalQuantity = 0;
      
      purchases.forEach(purchase => {
        const amountMatch = purchase.note.match(/金额: (\d+\.?\d*)元/);
        if (amountMatch) {
          totalCost += parseFloat(amountMatch[1]);
        }
        totalQuantity += purchase.quantity;
      });
      
      // 计算加权平均单位成本
      const unitCost = totalQuantity > 0 ? totalCost / totalQuantity : 0;
      
      // 更新原材料的成本和单位（如果单位为空或发生变化）
      const updateData = {
        cost: unitCost
      };
      
      // 如果原材料没有单位，或者单位发生变化，则更新单位
      if (!selectedMaterial.unit || selectedMaterial.unit !== unit) {
        updateData.unit = unit;
      }
      
      await updateMaterial(selectedMaterial.id, updateData);
      
      message.success('购买记录添加成功！库存已自动更新！');
      setIsStockInModalVisible(false);
      stockInForm.resetFields();
      setSelectedMaterial(null);
    } catch (error) {
      message.error('操作失败，请重试！');
    }
  };

  const handleStockOut = async (values) => {
    const { quantity, referenceId, note } = values;
    try {
      await materialStockOut(selectedMaterial.id, quantity, referenceId, note, '系统');
      message.success('出库成功！');
      setIsStockOutModalVisible(false);
      stockOutForm.resetFields();
      setSelectedMaterial(null);
    } catch (error) {
      message.error('出库失败，请检查库存是否充足！');
    }
  };

  const showStockInModal = (material) => {
    setSelectedMaterial(material);
    setIsStockInModalVisible(true);
  };

  const showStockOutModal = (material) => {
    setSelectedMaterial(material);
    setIsStockOutModalVisible(true);
  };

  const materialColumns = [
    {
      title: '原材料名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '当前库存',
      dataIndex: 'currentStock',
      key: 'currentStock',
      render: (currentStock, record) => (
        <Text strong style={currentStock <= record.safetyStock ? { color: 'red' } : {}}>
          {currentStock}
          {currentStock <= record.safetyStock && <WarningOutlined style={{ marginLeft: 4, color: 'red' }} />}
        </Text>
      ),
    },
    {
      title: '安全库存',
      dataIndex: 'safetyStock',
      key: 'safetyStock',
    },
    {
      title: '状态',
      dataIndex: 'isActive',
      key: 'isActive',
      render: (isActive) => (
        <Tag color={isActive ? 'green' : 'gray'}>
          {isActive ? '可用' : '禁用'}
        </Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      render: (text, record) => (
        <Space size="middle">
          <Button type="primary" icon={<ArrowUpOutlined />} size="small" onClick={() => showStockInModal(record)}>
            入库
          </Button>
          <Button type="default" icon={<ArrowDownOutlined />} size="small" onClick={() => showStockOutModal(record)}>
            出库
          </Button>
          <Button type="primary" icon={<EditOutlined />} size="small" onClick={() => handleEdit(record)}>
            编辑
          </Button>
          <Button type="default" danger icon={<DeleteOutlined />} size="small" onClick={() => handleDelete(record.id)}>
            删除
          </Button>
        </Space>
      ),
    },
  ];

  const stockChangeColumns = [
    {
      title: '原材料',
      dataIndex: 'materialId',
      key: 'materialId',
      render: (materialId) => {
        const material = materials.find(m => m.id === materialId);
        return material ? material.name : materialId;
      },
    },
    {
      title: '变动类型',
      dataIndex: 'type',
      key: 'type',
      render: (type) => {
        const typeMap = {
          'purchase': <Tag color="green">采购入库</Tag>,
          'production_consumption': <Tag color="red">生产消耗</Tag>,
          'stocktake_increase': <Tag color="blue">盘点增加</Tag>,
          'stocktake_decrease': <Tag color="orange">盘点减少</Tag>,
          'manual_adjustment': <Tag color="purple">手动调整</Tag>,
          'spoiled': <Tag color="brown">变质损耗</Tag>,
        };
        return typeMap[type] || <Tag color="gray">未知</Tag>;
      },
    },
    {
      title: '变动数量',
      dataIndex: 'quantity',
      key: 'quantity',
      render: (quantity) => (
        <Text style={{ color: quantity > 0 ? 'green' : 'red' }}>
          {quantity > 0 ? '+' : ''}{quantity}
        </Text>
      ),
    },
    {
      title: '变动前库存',
      dataIndex: 'beforeQuantity',
      key: 'beforeQuantity',
    },
    {
      title: '变动后库存',
      dataIndex: 'afterQuantity',
      key: 'afterQuantity',
    },
    {
      title: '关联ID',
      dataIndex: 'referenceId',
      key: 'referenceId',
    },
    {
      title: '备注',
      dataIndex: 'note',
      key: 'note',
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (createdAt) => new Date(createdAt).toLocaleString(),
    },
    {
      title: '创建人',
      dataIndex: 'createdBy',
      key: 'createdBy',
    },
  ];

  // 生产记录表格列定义
  const productionRecordColumns = [
    {
      title: '记录编号',
      dataIndex: 'recordNumber',
      key: 'recordNumber',
    },
    {
      title: '生产日期',
      dataIndex: 'productionDate',
      key: 'productionDate',
      render: (date) => new Date(date).toLocaleDateString(),
    },
    {
      title: '口味',
      dataIndex: 'taste',
      key: 'taste',
    },
    {
      title: '制作重量',
      dataIndex: 'productionWeight',
      key: 'productionWeight',
      render: (weight) => `${weight} 克`,
    },
    {
      title: '使用原材料',
      dataIndex: 'materialsUsed',
      key: 'materialsUsed',
      render: (materialsUsed) => {
        if (!materialsUsed || materialsUsed.length === 0) {
          return '-';
        }
        return materialsUsed.map((item, index) => (
          <div key={index}>
            {item.materialName}: {item.quantity} {item.unit}
          </div>
        ));
      },
    },
    {
      title: '生产状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const statusMap = {
          'completed': <Tag color="green">已完成</Tag>,
          'in_progress': <Tag color="blue">进行中</Tag>,
          'pending': <Tag color="orange">待开始</Tag>,
          'canceled': <Tag color="gray">已取消</Tag>,
        };
        return statusMap[status] || <Tag color="gray">未知</Tag>;
      },
    },
    {
      title: '操作员',
      dataIndex: 'operator',
      key: 'operator',
    },
    {
      title: '备注',
      dataIndex: 'note',
      key: 'note',
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => new Date(date).toLocaleString(),
    },
    {
      title: '操作',
      key: 'action',
      render: (text, record) => (
        <Space size="middle">
          <Button type="primary" icon={<EditOutlined />} size="small" onClick={() => setSelectedProductionRecord(record)}>
            编辑
          </Button>
          <Button type="default" danger icon={<DeleteOutlined />} size="small" onClick={() => handleDeleteProductionRecord(record.id)}>
            删除
          </Button>
        </Space>
      ),
    },
  ];

  // 库存预警表格列定义
  const inventoryAlertColumns = [
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (type) => (
        <Tag color={type === 'material' ? 'blue' : 'purple'}>
          {type === 'material' ? '原材料' : '包装材料'}
        </Tag>
      ),
    },
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '当前库存',
      dataIndex: 'currentStock',
      key: 'currentStock',
      render: (stock, record) => (
        <Text strong style={{ color: 'red' }}>
          {stock} {record.unit}
        </Text>
      ),
    },
    {
      title: '安全库存',
      dataIndex: 'safetyStock',
      key: 'safetyStock',
      render: (stock, record) => `${stock} ${record.unit}`,
    },
    {
      title: '预警状态',
      dataIndex: 'alertStatus',
      key: 'alertStatus',
      render: (status) => {
        const statusMap = {
          'critical': <Tag color="red">严重不足</Tag>,
          'warning': <Tag color="orange">警告</Tag>,
          'normal': <Tag color="green">正常</Tag>,
        };
        return statusMap[status] || <Tag color="gray">未知</Tag>;
      },
    },
  ];

  // 包装库存表格列定义
  const packagingColumns = [
    {
      title: '包装材料名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (type) => <Tag color="purple">{type}</Tag>,
    },
    {
      title: '单位',
      dataIndex: 'unit',
      key: 'unit',
    },
    {
      title: '规格',
      dataIndex: 'specification',
      key: 'specification',
    },
    {
      title: '当前库存',
      dataIndex: 'currentStock',
      key: 'currentStock',
      render: (currentStock, record) => (
        <Text strong style={currentStock <= record.safetyStock ? { color: 'red' } : {}}>
          {currentStock}
          {currentStock <= record.safetyStock && <WarningOutlined style={{ marginLeft: 4, color: 'red' }} />}
        </Text>
      ),
    },
    {
      title: '安全库存',
      dataIndex: 'safetyStock',
      key: 'safetyStock',
    },
    {
      title: '状态',
      dataIndex: 'isActive',
      key: 'isActive',
      render: (isActive) => (
        <Tag color={isActive ? 'green' : 'gray'}>
          {isActive ? '可用' : '禁用'}
        </Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      render: (text, record) => (
        <Space size="middle">
          <Button type="primary" icon={<ArrowUpOutlined />} size="small" onClick={() => showPackagingStockInModal(record)}>
            入库
          </Button>
          <Button type="default" icon={<ArrowDownOutlined />} size="small" onClick={() => showPackagingStockOutModal(record)}>
            出库
          </Button>
          <Button type="primary" icon={<EditOutlined />} size="small" onClick={() => handleEditPackaging(record)}>
            编辑
          </Button>
          <Button type="default" danger icon={<DeleteOutlined />} size="small" onClick={() => handleDeletePackaging(record.id)}>
            删除
          </Button>
        </Space>
      ),
    },
  ];

  // 计算库存预警数据
  const inventoryAlertData = [];
  
  // 添加原材料预警
  materials.forEach(material => {
    if (material.currentStock <= material.safetyStock) {
      let alertStatus = 'normal';
      if (material.currentStock <= 0) {
        alertStatus = 'critical';
      } else if (material.currentStock <= material.safetyStock * 0.5) {
        alertStatus = 'critical';
      } else if (material.currentStock <= material.safetyStock) {
        alertStatus = 'warning';
      }
      
      inventoryAlertData.push({
        id: `alert_material_${material.id}`,
        type: 'material',
        name: material.name,
        currentStock: material.currentStock,
        safetyStock: material.safetyStock,
        unit: material.unit,
        alertStatus,
      });
    }
  });
  
  // 添加包装材料预警
  packaging.forEach(pack => {
    if (pack.currentStock <= pack.safetyStock) {
      let alertStatus = 'normal';
      if (pack.currentStock <= 0) {
        alertStatus = 'critical';
      } else if (pack.currentStock <= pack.safetyStock * 0.5) {
        alertStatus = 'critical';
      } else if (pack.currentStock <= pack.safetyStock) {
        alertStatus = 'warning';
      }
      
      inventoryAlertData.push({
        id: `alert_packaging_${pack.id}`,
        type: 'packaging',
        name: pack.name,
        currentStock: pack.currentStock,
        safetyStock: pack.safetyStock,
        unit: pack.unit,
        alertStatus,
      });
    }
  });

  // 购买记录管理相关状态
  
  // 包装购买记录管理相关状态
  
  // 获取当前选中原材料的购买记录
  const getSelectedMaterialPurchases = () => {
    if (!selectedPurchaseMaterial) return [];
    
    let filteredChanges = materialStockChanges
      .filter(change => change.materialId === selectedPurchaseMaterial.id && change.type === 'purchase');
    
    // 日期范围筛选
    if (dateRange && dateRange.length === 2) {
      const startDate = dateRange[0].startOf('day').toDate();
      const endDate = dateRange[1].endOf('day').toDate();
      
      filteredChanges = filteredChanges.filter(change => {
        const changeDate = new Date(change.createdAt);
        return changeDate >= startDate && changeDate <= endDate;
      });
    }
    
    return filteredChanges.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  };
  
  // 获取当前选中包装材料的购买记录
  const getSelectedPackagingPurchases = () => {
    if (!selectedPackagingPurchase) return [];
    
    let filteredChanges = packagingStockChanges
      .filter(change => change.packagingId === selectedPackagingPurchase.id && change.type === 'purchase');
    
    // 日期范围筛选
    if (packagingDateRange && packagingDateRange.length === 2) {
      const startDate = packagingDateRange[0].startOf('day').toDate();
      const endDate = packagingDateRange[1].endOf('day').toDate();
      
      filteredChanges = filteredChanges.filter(change => {
        const changeDate = new Date(change.createdAt);
        return changeDate >= startDate && changeDate <= endDate;
      });
    }
    
    // 从备注中提取金额信息并添加到记录对象中
    const purchasesWithAmount = filteredChanges.map(change => {
      const amountMatch = change.note.match(/金额: (\d+\.?\d*)元/);
      const amount = amountMatch ? parseFloat(amountMatch[1]) : 0;
      return {
        ...change,
        amount
      };
    });
    
    return purchasesWithAmount.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  };
  
  // 添加购买记录
  const handlePurchaseSubmit = async (values) => {
    const { materialName, weight, amount, note } = values;
    try {
      // 查找原材料
      const material = materials.find(m => m.name === materialName);
      if (!material) {
        message.error('未找到该原材料');
        return;
      }
      
      // 执行入库操作，将金额信息添加到备注中
      const detailedNote = `${note ? `${note}，` : ''}金额: ${amount}元`;
      await materialStockIn(material.id, weight, '', detailedNote, '系统', amount);
      
      // 使用加权平均法计算新的单位成本
      // 获取所有该原材料的购买记录
      const purchases = materialStockChanges
        .filter(change => change.materialId === material.id && change.type === 'purchase');
      
      // 计算总成本和总数量
      let totalCost = 0;
      let totalQuantity = 0;
      
      purchases.forEach(purchase => {
        const amountMatch = purchase.note.match(/金额: (\d+\.?\d*)元/);
        if (amountMatch) {
          totalCost += parseFloat(amountMatch[1]);
        }
        totalQuantity += purchase.quantity;
      });
      
      // 计算加权平均单位成本
      const unitCost = totalQuantity > 0 ? totalCost / totalQuantity : 0;
      
      // 更新原材料的成本
      await updateMaterial(material.id, { cost: unitCost });
      
      message.success('购买记录添加成功！库存已自动更新！');
      setIsPurchaseModalVisible(false);
      purchaseForm.resetFields();
      setSelectedPurchaseMaterial(material);
    } catch (error) {
      message.error('操作失败，请重试！');
    }
  };
  
  // 删除购买记录
  const handleDeletePurchase = async (purchase) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除这条购买记录吗？删除后库存将自动减少相应数量！',
      onOk: async () => {
        try {
          // 执行出库操作（减少相应数量）
          await materialStockOut(purchase.materialId, purchase.quantity, '', '删除购买记录', '系统');
          
          // 删除对应的库存变动记录
          await deleteMaterialStockChange(purchase.id);
          
          // 更新原材料的成本（重新计算平均成本）
          const material = materials.find(m => m.id === purchase.materialId);
          if (material) {
            const purchases = materialStockChanges
              .filter(change => change.materialId === material.id && change.type === 'purchase')
              .filter(change => change.id !== purchase.id);
            
            if (purchases.length > 0) {
              const totalAmount = purchases.reduce((sum, p) => sum + (p.amount || 0), 0);
              const totalWeight = purchases.reduce((sum, p) => sum + p.quantity, 0);
              const newUnitCost = totalWeight > 0 ? totalAmount / totalWeight : 0;
              
              await updateMaterial(material.id, { cost: newUnitCost });
            } else {
              await updateMaterial(material.id, { cost: 0 });
            }
          }
          
          message.success('购买记录已删除！库存已自动调整！');
        } catch (error) {
          message.error('操作失败，请重试！');
        }
      }
    });
  };
  
  // 添加包装购买记录
  const handlePackagingPurchaseSubmit = async (values) => {
    const { packagingName, quantity, amount, note } = values;
    try {
      // 查找包装材料
      const packagingItem = packaging.find(p => p.name === packagingName);
      if (!packagingItem) {
        message.error('未找到该包装材料');
        return;
      }
      
      // 执行入库操作，使用新的带有成本计算的stockIn方法
      const unitPrice = quantity > 0 ? amount / quantity : 0;
      // 在备注中添加金额信息，以便后续渲染时能正确提取
      const detailedNote = `${note ? `${note}，` : ''}金额: ${amount}元`;
      const stockInSuccess = packagingStockIn(
        packagingItem.id,
        quantity,
        `packaging_purchase_${Date.now()}`,
        detailedNote,
        '系统',
        unitPrice
      );
      
      if (!stockInSuccess) {
        message.error('包装材料入库失败');
        return;
      }
      
      message.success('包装购买记录添加成功！库存已自动更新！');
      setIsPackagingPurchaseModalVisible(false);
      packagingPurchaseForm.resetFields();
      setSelectedPackagingPurchase(packagingItem);
    } catch (error) {
      console.error('处理包装购买记录错误:', error);
      message.error('操作失败，请重试！');
    }
  };
  
  // 删除包装购买记录
  const handleDeletePackagingPurchase = async (purchase) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除这条包装购买记录吗？删除后库存将自动减少相应数量！',
      onOk: async () => {
        try {
          // 查找包装材料
          const packagingItem = packaging.find(p => p.id === purchase.packagingId);
          if (packagingItem) {
            // 检查库存是否足够
            if (packagingItem.currentStock >= purchase.quantity) {
              // 执行出库操作（减少相应数量）
              await packagingStockOut(purchase.packagingId, purchase.quantity, '', '删除包装购买记录', '系统');
            }
            
            // 删除对应的包装库存变动记录
            await deletePackagingStockChange(purchase.id);
            
            // 更新包装材料的成本（重新计算平均成本）
            // 暂时使用简单的方式，将成本重置为0
            await updatePackaging(packagingItem.id, { unitPrice: 0 });
          }
          
          message.success('包装购买记录已删除！库存已自动调整！');
        } catch (error) {
          console.error('删除包装购买记录失败:', error);
          message.error('操作失败，请重试！');
        }
      }
    });
  };

  // 快速添加原材料购买记录
  const handleQuickPurchase = async () => {
    if (!selectedPurchaseMaterial || !purchaseAmount || !purchaseWeight) {
      message.error('请填写完整的购买信息');
      return;
    }

    try {
      const referenceId = `PURCHASE_${Date.now()}`;
      const note = `金额: ${purchaseAmount}元`;
      
      // 执行入库操作
      await materialStockIn(selectedPurchaseMaterial.id, purchaseWeight, referenceId, note, '系统', purchaseAmount);
      
      // 使用加权平均法计算新的单位成本
      const purchases = materialStockChanges
        .filter(change => change.materialId === selectedPurchaseMaterial.id && change.type === 'purchase');
      
      let totalCost = 0;
      let totalQuantity = 0;
      
      purchases.forEach(purchase => {
        const amountMatch = purchase.note.match(/金额: (\d+\.?\d*)元/);
        if (amountMatch) {
          totalCost += parseFloat(amountMatch[1]);
        }
        totalQuantity += purchase.quantity;
      });
      
      const unitCost = totalQuantity > 0 ? totalCost / totalQuantity : 0;
      
      // 更新原材料的成本
      await updateMaterial(selectedPurchaseMaterial.id, { cost: unitCost });
      
      message.success('购买记录添加成功！库存已自动更新！');
      
      // 重置输入字段
      setPurchaseAmount(0);
      setPurchaseWeight(1);
    } catch (error) {
      console.error('添加购买记录失败:', error);
      message.error('操作失败，请重试！');
    }
  };

  // 快速添加包装材料购买记录
  const handleQuickPackagingPurchase = async () => {
    if (!selectedPackagingPurchase || !packagingPurchaseAmount || !packagingPurchaseQuantity) {
      message.error('请填写完整的购买信息');
      return;
    }

    try {
      const referenceId = `PACKAGING_PURCHASE_${Date.now()}`;
      const note = `金额: ${packagingPurchaseAmount}元`;
      
      // 执行入库操作
      await packagingStockIn(selectedPackagingPurchase.id, packagingPurchaseQuantity, referenceId, note, '系统');
      
      message.success('包装购买记录添加成功！库存已自动更新！');
      
      // 重置输入字段
      setPackagingPurchaseAmount(0);
      setPackagingPurchaseQuantity(1);
    } catch (error) {
      console.error('添加包装购买记录失败:', error);
      message.error('操作失败，请重试！');
    }
  };
  
  // 购买记录表格列定义
  const purchaseColumns = [
    {
      title: '日期',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (createdAt) => new Date(createdAt).toLocaleDateString('zh-CN'),
    },
    {
      title: '金额(元)',
      dataIndex: 'note',
      key: 'amount',
      render: (note) => {
        const amountMatch = note.match(/金额: (\d+\.?\d*)元/);
        return amountMatch ? amountMatch[1] : '-';
      },
    },
    {
      title: '重量(g)',
      dataIndex: 'quantity',
      key: 'weight',
    },
    {
      title: '单价(元/g)',
      dataIndex: 'note',
      key: 'unitPrice',
      render: (note, record) => {
        const amountMatch = note.match(/金额: (\d+\.?\d*)元/);
        if (!amountMatch) return '-';
        const amount = parseFloat(amountMatch[1]);
        const unitPrice = record.quantity > 0 ? (amount / record.quantity).toFixed(5) : '0.00000';
        return unitPrice;
      },
    },
    {
      title: '操作',
      key: 'action',
      render: (text, record) => (
        <Space size="middle">
          <Button type="default" danger size="small" onClick={() => handleDeletePurchase(record)}>
            删除
          </Button>
        </Space>
      ),
    },
  ];
  
  // 原材料消耗记录表格列定义
  const consumptionRecordColumns = [
    {
      title: '日期',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (createdAt) => new Date(createdAt).toLocaleDateString('zh-CN'),
    },
    {
      title: '消耗原因',
      dataIndex: 'type',
      key: 'type',
      render: (type) => {
        switch (type) {
          case 'production_consumption':
            return '生产消耗';
          case 'spoiled':
            return '变质损耗';
          case 'manual_adjustment':
            return '手动调整';
          default:
            return type;
        }
      },
    },
    {
      title: '消耗数量(克)',
      dataIndex: 'quantity',
      key: 'quantity',
      render: (quantity) => Math.abs(quantity),
    },
    {
      title: '关联记录',
      dataIndex: 'referenceId',
      key: 'referenceId',
      render: (referenceId) => referenceId || '-',
    },
    {
      title: '备注',
      dataIndex: 'note',
      key: 'note',
      render: (note) => note || '-',
    },
  ];

  // 获取当前选中原材料的消耗记录
  const getSelectedMaterialConsumptionRecords = () => {
    if (!selectedPurchaseMaterial) return [];
    
    let filteredChanges = materialStockChanges
      .filter(change => change.materialId === selectedPurchaseMaterial.id && change.type !== 'purchase');
    
    // 日期范围筛选
    if (dateRange && dateRange.length === 2) {
      const startDate = dateRange[0].startOf('day').toDate();
      const endDate = dateRange[1].endOf('day').toDate();
      
      filteredChanges = filteredChanges.filter(change => {
        const changeDate = new Date(change.createdAt);
        return changeDate >= startDate && changeDate <= endDate;
      });
    }
    
    return filteredChanges.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  };

  // 包装购买记录表格列定义
  const packagingPurchaseColumns = [
    {
      title: '日期',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (createdAt) => new Date(createdAt).toLocaleDateString('zh-CN'),
    },
    {
      title: '金额(元)',
      dataIndex: 'note',
      key: 'amount',
      render: (note) => {
        const amountMatch = note.match(/金额: (\d+\.?\d*)元/);
        return amountMatch ? amountMatch[1] : '-';
      },
    },
    {
      title: '数量',
      dataIndex: 'quantity',
      key: 'quantity',
    },
    {
      title: '单价(元/个)',
      dataIndex: 'note',
      key: 'unitPrice',
      render: (note, record) => {
        const amountMatch = note.match(/金额: (\d+\.?\d*)元/);
        if (!amountMatch) return '-';
        const amount = parseFloat(amountMatch[1]);
        const unitPrice = record.quantity > 0 ? (amount / record.quantity).toFixed(5) : '0.00000';
        return unitPrice;
      },
    },
    {
      title: '操作',
      key: 'action',
      render: (text, record) => (
        <Space size="middle">
          <Button type="default" danger size="small" onClick={() => handleDeletePackagingPurchase(record)}>
            删除
          </Button>
        </Space>
      ),
    },
  ];
  
  // 定义Tabs的items配置
  const tabsItems = [
    {
      key: 'materials',
      label: '原材料管理',
      children: (
        <>
          <Card style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Button type="primary" icon={<PlusOutlined />} onClick={() => {
                setEditingMaterial(null);
                setIsModalVisible(true);
              }}>
                添加原材料
              </Button>
              <Button type="default" icon={<FileTextOutlined />} onClick={importOldVersionData}>
                导入旧版本数据
              </Button>
            </div>
          </Card>
          
          <Card>
            <Table columns={materialColumns} dataSource={materials} rowKey="id" pagination={{ pageSize: 10 }} />
          </Card>
        </>
      ),
    },
    {      key: 'purchaseRecords',
      label: '原材料购买管理',
      children: (
        <>
          <Card style={{ marginBottom: 20 }}>
            <div style={{ marginBottom: 10 }}>
              <div style={{ marginBottom: 16 }}>
                <h4>原材料选择</h4>
                <Select
                  style={{ width: '100%' }}
                  placeholder="请选择原材料"
                  value={selectedPurchaseMaterial?.name}
                  onChange={(value) => {
                    const material = materials.find(m => m.name === value);
                    setSelectedPurchaseMaterial(material);
                  }}
                >
                  {materials.map(material => (
                    <Option key={material.id} value={material.name}>{material.name}</Option>
                  ))}
                </Select>
              </div>
              
              {selectedPurchaseMaterial && (
                <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
                  <div style={{ flex: 1 }}>
                    <h4>金额(元)</h4>
                    <InputNumber
                      style={{ width: '100%' }}
                      placeholder="请输入金额"
                      min={0}
                      step={0.01}
                      value={purchaseAmount}
                      onChange={setPurchaseAmount}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <h4>重量(g)</h4>
                    <InputNumber
                      style={{ width: '100%' }}
                      placeholder="请输入重量"
                      min={0.1}
                      step={0.1}
                      value={purchaseWeight}
                      onChange={setPurchaseWeight}
                    />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                    <Button 
                      type="primary" 
                      onClick={handleQuickPurchase}
                      disabled={!purchaseAmount || !purchaseWeight}
                    >
                      录入
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </Card>
          
          <Card>
            <div style={{ marginBottom: 20 }}>
              <h4>购买历史</h4>
              {selectedPurchaseMaterial ? (
                <div>
                  <p>当前原材料：{selectedPurchaseMaterial.name}</p>
                  <div style={{ background: '#f0f0f0', padding: 12, borderRadius: 4, margin: '10px 0', display: 'flex', gap: 20 }}>
                    <div>
                      <strong>总采购次数：</strong>{getSelectedMaterialPurchases().length}次
                    </div>
                    <div>
                      <strong>总采购量：</strong>{getSelectedMaterialPurchases().reduce((sum, purchase) => sum + purchase.quantity, 0)}克
                    </div>
                    <div>
                      <strong>总采购金额：</strong>¥{getSelectedMaterialPurchases().reduce((sum, purchase) => sum + (purchase.amount || 0), 0).toFixed(2)}
                    </div>
                    <div>
                      <strong>平均单价：</strong>¥{(getSelectedMaterialPurchases().reduce((sum, purchase) => sum + (purchase.amount || 0), 0) / getSelectedMaterialPurchases().reduce((sum, purchase) => sum + purchase.quantity, 0) || 0).toFixed(4)}/克
                    </div>
                  </div>
                </div>
              ) : (
                <p style={{ color: '#999' }}>请选择原材料查看购买历史</p>
              )}
            </div>
            <Table 
              columns={purchaseColumns} 
              dataSource={getSelectedMaterialPurchases()} 
              rowKey="id" 
              pagination={{ pageSize: 10 }} 
              locale={{ emptyText: selectedPurchaseMaterial ? '暂无购买记录' : '请选择原材料' }}
            />
          </Card>
        </>
      ),
    },
    {
      key: 'productionRecords',
      label: '生产记录',
      children: (
        <>
          <Card style={{ marginBottom: 20 }}>
            <Button type="primary" icon={<FileTextOutlined />} onClick={() => {
              setSelectedProductionRecord(null);
              setIsProductionRecordModalVisible(true);
            }}>
              添加生产记录
            </Button>
          </Card>
          
          <Card>
            <Table 
              columns={productionRecordColumns} 
              dataSource={productionRecords} 
              rowKey="id" 
              pagination={{ pageSize: 10 }} 
              scroll={{ x: 1200 }}
            />
          </Card>
        </>
      ),
    },
    {
      key: 'inventoryAlerts',
      label: '库存预警',
      children: (
        <Card>
          <div style={{ marginBottom: 16, color: '#666' }}>
            <AlertOutlined /> 以下是库存不足的原材料和包装材料，请及时补货
          </div>
          <Table 
            columns={inventoryAlertColumns} 
            dataSource={inventoryAlertData} 
            rowKey="id" 
            pagination={{ pageSize: 10 }} 
            scroll={{ x: 1200 }}
          />
        </Card>
      ),
    },
    {      key: 'consumptionRecords',
      label: '原材料消耗记录',
      children: (
        <>
          <Card style={{ marginBottom: 20 }}>
            <div style={{ marginBottom: 10, display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-end' }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <h4>原材料选择</h4>
                <Select
                  style={{ width: '100%', marginRight: 10 }}
                  placeholder="请选择原材料"
                  value={selectedPurchaseMaterial?.name}
                  onChange={(value) => {
                    const material = materials.find(m => m.name === value);
                    setSelectedPurchaseMaterial(material);
                  }}
                >
                  {materials.map(material => (
                    <Option key={material.id} value={material.name}>{material.name}</Option>
                  ))}
                </Select>
              </div>
              <div style={{ flex: 1, minWidth: 300 }}>
                <h4>日期范围</h4>
                <RangePicker
                  style={{ width: '100%' }}
                  onChange={(dates) => {
                    setDateRange(dates);
                  }}
                />
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <Button type="default" onClick={() => {
                  setDateRange(null);
                  setSelectedPurchaseMaterial(null);
                }}>
                  重置筛选
                </Button>
              </div>
            </div>
          </Card>
          <Card>
            <div style={{ marginBottom: 20 }}>
              <h4>消耗记录</h4>
              {selectedPurchaseMaterial ? (
                <div style={{ background: '#f0f0f0', padding: 12, borderRadius: 4, margin: '10px 0', display: 'flex', gap: 20 }}>
                  <div>
                    <strong>总消耗次数：</strong>{getSelectedMaterialConsumptionRecords().length}次
                  </div>
                  <div>
                    <strong>总消耗量：</strong>{getSelectedMaterialConsumptionRecords().reduce((sum, record) => sum + Math.abs(record.quantity), 0)}克
                  </div>
                  <div>
                    <strong>平均单次消耗：</strong>{(getSelectedMaterialConsumptionRecords().reduce((sum, record) => sum + Math.abs(record.quantity), 0) / getSelectedMaterialConsumptionRecords().length || 0).toFixed(1)}克
                  </div>
                </div>
              ) : null}
            </div>
            <Table 
              columns={consumptionRecordColumns} 
              dataSource={getSelectedMaterialConsumptionRecords()} 
              rowKey="id" 
              pagination={{ pageSize: 10 }} 
              locale={{ emptyText: selectedPurchaseMaterial ? '暂无消耗记录' : '请选择原材料' }}
            />
          </Card>
        </>
      ),
    },
    { key: 'packagingPurchaseRecords',
      label: '包装购买记录',
      children: (
        <>
          <Card style={{ marginBottom: 20 }}>
            <div style={{ marginBottom: 10 }}>
              <div style={{ marginBottom: 16 }}>
                <h4>包装材料选择</h4>
                <Select
                  style={{ width: '100%' }}
                  placeholder="请选择包装材料"
                  value={selectedPackagingPurchase?.name}
                  onChange={(value) => {
                    const packagingItem = packaging.find(p => p.name === value);
                    setSelectedPackagingPurchase(packagingItem);
                  }}
                >
                  {packaging.map(packagingItem => (
                    <Option key={packagingItem.id} value={packagingItem.name}>{packagingItem.name}</Option>
                  ))}
                </Select>
              </div>
              
              {selectedPackagingPurchase && (
                <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
                  <div style={{ flex: 1 }}>
                    <h4>金额(元)</h4>
                    <InputNumber
                      style={{ width: '100%' }}
                      placeholder="请输入金额"
                      min={0}
                      step={0.01}
                      value={packagingPurchaseAmount}
                      onChange={setPackagingPurchaseAmount}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <h4>数量({selectedPackagingPurchase.unit || '个'})</h4>
                    <InputNumber
                      style={{ width: '100%' }}
                      placeholder="请输入数量"
                      min={1}
                      step={1}
                      value={packagingPurchaseQuantity}
                      onChange={setPackagingPurchaseQuantity}
                    />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                    <Button 
                      type="primary" 
                      onClick={handleQuickPackagingPurchase}
                      disabled={!packagingPurchaseAmount || !packagingPurchaseQuantity}
                    >
                      录入
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </Card>
          
          <Card>
            <div style={{ marginBottom: 20 }}>
              <h4>包装购买历史</h4>
              {selectedPackagingPurchase ? (
                <div>
                  <p>当前包装材料：{selectedPackagingPurchase.name}</p>
                  <div style={{ background: '#f0f0f0', padding: 12, borderRadius: 4, margin: '10px 0', display: 'flex', gap: 20 }}>
                    <div>
                      <strong>总采购次数：</strong>{getSelectedPackagingPurchases().length}次
                    </div>
                    <div>
                      <strong>总采购量：</strong>{getSelectedPackagingPurchases().reduce((sum, purchase) => sum + purchase.quantity, 0)}{selectedPackagingPurchase.unit || '个'}
                    </div>
                    <div>
                      <strong>总采购金额：</strong>¥{getSelectedPackagingPurchases().reduce((sum, purchase) => sum + (purchase.amount || 0), 0).toFixed(2)}
                    </div>
                    <div>
                      <strong>平均单价：</strong>¥{(getSelectedPackagingPurchases().reduce((sum, purchase) => sum + (purchase.amount || 0), 0) / getSelectedPackagingPurchases().reduce((sum, purchase) => sum + purchase.quantity, 0) || 0).toFixed(4)}/{selectedPackagingPurchase.unit || '个'}
                    </div>
                  </div>
                </div>
              ) : (
                <p style={{ color: '#999' }}>请选择包装材料查看购买历史</p>
              )}
            </div>
            <Table 
              columns={packagingPurchaseColumns} 
              dataSource={getSelectedPackagingPurchases()} 
              rowKey="id" 
              pagination={{ pageSize: 10 }}
              locale={{ emptyText: selectedPackagingPurchase ? '暂无购买记录' : '请选择包装材料' }}
            />
          </Card>
        </>
      ),
    },
    {
      key: 'packaging',
      label: '包装库存',
      children: (
        <>
          <Card style={{ marginBottom: 20 }}>
            <Button type="primary" icon={<BoxPlotOutlined />} onClick={() => {
              setEditingPackaging(null);
              setIsPackagingModalVisible(true);
            }}>
              添加包装材料
            </Button>
          </Card>
          
          <Card>
            <Table columns={packagingColumns} dataSource={packaging} rowKey="id" pagination={{ pageSize: 10 }} />
          </Card>
        </>
      ),
    },
    {
      key: 'stockHistory',
      label: '库存历史记录',
      children: (
        <Card>
          <Table 
            columns={stockChangeColumns} 
            dataSource={materialStockChanges} 
            rowKey="id" 
            pagination={{ pageSize: 10 }} 
            scroll={{ x: 1200 }}
            onRow={(record) => ({
              onClick: () => {
                // 点击行时的操作（如果有的话）
              },
            })}
          />
        </Card>
      ),
    },
  ];

  return (
    <div style={{ padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <Title level={2}>库存管理</Title>
        <Button
          type="danger"
          onClick={showAlertDetails}
          icon={<AlertOutlined />}
          badge={{ count: (inventoryAlerts || []).length, showZero: true }}
        >
          库存预警
        </Button>
      </div>
      
      <Tabs activeKey={activeTab} onChange={setActiveTab} items={tabsItems} />

      {/* 原材料添加/编辑模态框 */}
      <Modal
        title={editingMaterial ? '编辑原材料' : '添加原材料'}
        open={isModalVisible}
        onCancel={() => {
          setIsModalVisible(false);
          setEditingMaterial(null);
          form.resetFields();
        }}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={{
            type: '食材',
            currentStock: 0,
            safetyStock: 0,
            unit: '克',
            isActive: true,
          }}
        >
          <Form.Item
            name="name"
            label="原材料名称"
            rules={[{ required: true, message: '请输入原材料名称' }]}
          >
            <Input placeholder="请输入原材料名称" />
          </Form.Item>
          
          <Form.Item
            name="currentStock"
            label="当前库存"
            rules={[{ required: true, message: '请输入当前库存' }]}
          >
            <InputNumber placeholder="请输入当前库存" style={{ width: '100%' }} />
          </Form.Item>
          
          <Form.Item
            name="unit"
            label="单位"
            rules={[{ required: true, message: '请输入单位' }]}
          >
            <Input placeholder="如：克、个、升等" />
          </Form.Item>
          
          <Form.Item
            name="safetyStock"
            label="安全库存"
          >
            <InputNumber placeholder="请输入安全库存阈值" style={{ width: '100%' }} />
          </Form.Item>
          
          <Form.Item
            name="note"
            label="备注"
          >
            <Input.TextArea rows={3} placeholder="请输入备注信息" />
          </Form.Item>
          
          <Form.Item
            name="isActive"
            label="状态"
            valuePropName="checked"
          >
            <div>
              <span style={{ marginRight: 10 }}>可用</span>
              <Switch defaultChecked />
            </div>
          </Form.Item>
          
          <Form.Item>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => {
                setIsModalVisible(false);
                setEditingMaterial(null);
                form.resetFields();
              }}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                {editingMaterial ? '更新' : '添加'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* 入库模态框 */}
      <Modal
        title="原材料入库"
        open={isStockInModalVisible}
        onCancel={() => {
          setIsStockInModalVisible(false);
          stockInForm.resetFields();
          setSelectedMaterial(null);
        }}
        footer={null}
      >
        {selectedMaterial && (
          <div>
            <p><Text strong>原材料：</Text>{selectedMaterial.name}</p>
            <p><Text strong>当前库存：</Text>{selectedMaterial.currentStock} {selectedMaterial.unit || '-'}</p>
            <p><Text strong>安全库存：</Text>{selectedMaterial.safetyStock} {selectedMaterial.unit || '-'}</p>
          </div>
        )}
        
        <Divider />
        
        <Form
          form={stockInForm}
          layout="vertical"
          onFinish={handleStockIn}
          initialValues={{
            quantity: 1,
            amount: 0,
            unit: selectedMaterial?.unit || '',
          }}
        >
          <Form.Item
            name="quantity"
            label="入库数量"
            rules={[{ required: true, message: '请输入入库数量' }, { type: 'number', min: 1, message: '入库数量必须大于0' }]}
          >
            <InputNumber placeholder="请输入入库数量" style={{ width: '100%' }} />
          </Form.Item>
          
          <Form.Item
            name="unit"
            label="单位"
            rules={[{ required: true, message: '请输入单位' }]}
          >
            <Input placeholder="如：克、个、升等" defaultValue={selectedMaterial?.unit} />
          </Form.Item>
          
          <Form.Item
            name="amount"
            label="购买金额（元）"
            rules={[{ required: true, message: '请输入购买金额' }, { type: 'number', min: 0, message: '购买金额不能为负' }]}
          >
            <InputNumber placeholder="请输入购买金额" style={{ width: '100%' }} />
          </Form.Item>
          
          <Form.Item
            name="referenceId"
            label="参考ID"
          >
            <Input placeholder="请输入参考ID（如采购订单ID）" />
          </Form.Item>
          
          <Form.Item
            name="note"
            label="备注"
          >
            <Input.TextArea rows={3} placeholder="请输入备注信息（如供应商、采购日期等）" />
          </Form.Item>
          
          <Form.Item>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => {
                setIsStockInModalVisible(false);
                stockInForm.resetFields();
                setSelectedMaterial(null);
              }}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                确认入库
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* 出库模态框 */}
      <Modal
        title="原材料出库"
        open={isStockOutModalVisible}
        onCancel={() => {
          setIsStockOutModalVisible(false);
          stockOutForm.resetFields();
          setSelectedMaterial(null);
        }}
        footer={null}
      >
        {selectedMaterial && (
          <div>
            <p><Text strong>原材料：</Text>{selectedMaterial.name}</p>
            <p><Text strong>当前库存：</Text>{selectedMaterial.currentStock} {selectedMaterial.unit}</p>
            <p><Text strong>安全库存：</Text>{selectedMaterial.safetyStock} {selectedMaterial.unit}</p>
          </div>
        )}
        
        <Divider />
        
        <Form
          form={stockOutForm}
          layout="vertical"
          onFinish={handleStockOut}
          initialValues={{
            quantity: 1,
          }}
        >
          <Form.Item
            name="quantity"
            label="出库数量"
            rules={[{ required: true, message: '请输入出库数量' }, { type: 'number', min: 1, message: '出库数量必须大于0' }]}
          >
            <InputNumber placeholder="请输入出库数量" style={{ width: '100%' }} />
          </Form.Item>
          
          <Form.Item
            name="referenceId"
            label="参考ID"
          >
            <Input placeholder="请输入参考ID（如生产订单ID）" />
          </Form.Item>
          
          <Form.Item
            name="note"
            label="备注"
          >
            <Input.TextArea rows={3} placeholder="请输入备注信息" />
          </Form.Item>
          
          <Form.Item>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => {
                setIsStockOutModalVisible(false);
                stockOutForm.resetFields();
                setSelectedMaterial(null);
              }}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                确认出库
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
      
      {/* 购买记录添加模态框 */}
      <Modal
        title="添加购买记录"
        open={isPurchaseModalVisible}
        onCancel={() => {
          setIsPurchaseModalVisible(false);
          purchaseForm.resetFields();
        }}
        footer={null}
      >
        <Form
          form={purchaseForm}
          layout="vertical"
          onFinish={handlePurchaseSubmit}
          initialValues={{
            materialName: selectedPurchaseMaterial?.name,
            weight: 1,
            amount: 0,
          }}
        >
          <Form.Item
            name="materialName"
            label="原材料名称"
            rules={[{ required: true, message: '请选择原材料' }]}
          >
            <Select placeholder="请选择原材料">
              {materials.map(material => (
                <Option key={material.id} value={material.name}>{material.name}</Option>
              ))}
            </Select>
          </Form.Item>
          
          <Form.Item
            name="amount"
            label="金额(元)"
            rules={[{ required: true, message: '请输入金额' }, { type: 'number', min: 0, message: '金额不能为负' }]}
          >
            <InputNumber placeholder="请输入金额" style={{ width: '100%' }} />
          </Form.Item>
          
          <Form.Item
            name="weight"
            label="重量(g)"
            rules={[{ required: true, message: '请输入重量' }, { type: 'number', min: 0.1, message: '重量必须大于0' }]}
          >
            <InputNumber placeholder="请输入重量" style={{ width: '100%' }} step={0.1} />
          </Form.Item>
          
          <Form.Item
            name="note"
            label="备注"
          >
            <Input.TextArea rows={3} placeholder="请输入备注信息" />
          </Form.Item>
          
          <Form.Item>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => {
                setIsPurchaseModalVisible(false);
                purchaseForm.resetFields();
              }}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                添加记录
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
      
      {/* 包装购买记录添加模态框 */}
      <Modal
        title="添加包装购买记录"
        open={isPackagingPurchaseModalVisible}
        onCancel={() => {
          setIsPackagingPurchaseModalVisible(false);
          packagingPurchaseForm.resetFields();
        }}
        footer={null}
      >
        <Form
          form={packagingPurchaseForm}
          layout="vertical"
          onFinish={handlePackagingPurchaseSubmit}
          initialValues={{
            packagingName: selectedPackagingPurchase?.name,
            quantity: 1,
            amount: 0,
          }}
        >
          <Form.Item
            name="packagingName"
            label="包装材料名称"
            rules={[{ required: true, message: '请选择包装材料' }]}
          >
            <Select placeholder="请选择包装材料">
              {packaging.map(packagingItem => (
                <Option key={packagingItem.id} value={packagingItem.name}>{packagingItem.name}</Option>
              ))}
            </Select>
          </Form.Item>
          
          <Form.Item
            name="quantity"
            label="数量"
            rules={[{ required: true, message: '请输入数量' }, { type: 'number', min: 1, message: '数量必须大于0' }]}
          >
            <InputNumber placeholder="请输入数量" style={{ width: '100%' }} />
          </Form.Item>
          
          <Form.Item
            name="amount"
            label="金额(元)"
            rules={[{ required: true, message: '请输入金额' }, { type: 'number', min: 0, message: '金额不能为负' }]}
          >
            <InputNumber placeholder="请输入金额" style={{ width: '100%' }} />
          </Form.Item>
          
          <Form.Item
            name="note"
            label="备注"
          >
            <Input.TextArea rows={3} placeholder="请输入备注信息" />
          </Form.Item>
          
          <Form.Item>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => {
                setIsPackagingPurchaseModalVisible(false);
                packagingPurchaseForm.resetFields();
              }}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                添加记录
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* 生产记录添加/编辑模态框 */}
      <Modal
        title={selectedProductionRecord ? '编辑生产记录' : '添加生产记录'}
        open={isProductionRecordModalVisible}
        onCancel={() => {
          setIsProductionRecordModalVisible(false);
          setSelectedProductionRecord(null);
          form.resetFields();
        }}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleProductionRecordSubmit}
          initialValues={{
            ...selectedProductionRecord,
            recordNumber: selectedProductionRecord?.recordNumber || `PROD_${Date.now()}`,
            productionDate: selectedProductionRecord?.productionDate ? dayjs(selectedProductionRecord.productionDate) : dayjs(),
            productionWeight: selectedProductionRecord?.productionWeight || 500,
            status: selectedProductionRecord?.status || 'completed',
            operator: '系统',
            materialsUsed: selectedProductionRecord?.materialsUsed || [{ materialName: '', quantity: 0, unit: '克' }],
          }}
        >
          <Form.Item
            name="recordNumber"
            label="记录编号"
            hidden
          >
            <Input placeholder="请输入记录编号" />
          </Form.Item>
          
          <Form.Item
            name="productionDate"
            label="生产日期"
            rules={[{ required: true, message: '请选择生产日期' }]}
          >
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          
          <Form.Item
            name="taste"
            label="口味"
            rules={[{ required: true, message: '请选择口味' }]}
          >
            <Select placeholder="请选择口味">
              {tastes.map(taste => (
                <Option key={taste.id} value={taste.name}>{taste.name}</Option>
              ))}
            </Select>
          </Form.Item>
          
          <Form.Item
            name="productionWeight"
            label="制作重量（克）"
            rules={[{ required: true, message: '请输入制作重量' }, { type: 'number', min: 1, message: '制作重量必须大于0' }]}
          >
            <InputNumber placeholder="请输入制作重量" style={{ width: '100%' }} />
          </Form.Item>
          
          <Form.Item
            name="status"
            label="生产状态"
            rules={[{ required: true, message: '请选择生产状态' }]}
          >
            <Select>
              <Option value="completed">已完成</Option>
              <Option value="in_progress">进行中</Option>
              <Option value="pending">待开始</Option>
              <Option value="canceled">已取消</Option>
            </Select>
          </Form.Item>
          
          <Form.Item
            name="operator"
            hidden
          >
            <Input placeholder="请输入操作员" />
          </Form.Item>
          
          <Form.Item
            name="note"
            label="备注"
          >
            <Input.TextArea rows={3} placeholder="请输入备注信息" />
          </Form.Item>
          
          <Form.Item>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => {
                setIsProductionRecordModalVisible(false);
                setSelectedProductionRecord(null);
                form.resetFields();
              }}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                {selectedProductionRecord ? '更新' : '添加'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* 包装材料添加/编辑模态框 */}
      <Modal
        title={editingPackaging ? '编辑包装材料' : '添加包装材料'}
        open={isPackagingModalVisible}
        onCancel={() => {
          setIsPackagingModalVisible(false);
          setEditingPackaging(null);
          form.resetFields();
        }}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handlePackagingSubmit}
          initialValues={{
            ...editingPackaging,
            type: editingPackaging?.type || '包装盒',
            unit: editingPackaging?.unit || '个',
            currentStock: editingPackaging?.currentStock || 0,
            safetyStock: editingPackaging?.safetyStock || 0,
            isActive: editingPackaging?.isActive !== false,
          }}
        >
          <Form.Item
            name="name"
            label="包装材料名称"
            rules={[{ required: true, message: '请输入包装材料名称' }]}
          >
            <Input placeholder="请输入包装材料名称" />
          </Form.Item>
          
          <Form.Item
            name="type"
            label="类型"
            rules={[{ required: true, message: '请输入类型' }]}
          >
            <Input placeholder="请输入类型" />
          </Form.Item>
          
          <Form.Item
            name="unit"
            label="单位"
            rules={[{ required: true, message: '请输入单位' }]}
          >
            <Input placeholder="请输入单位" />
          </Form.Item>
          
          <Form.Item
            name="specification"
            label="规格"
          >
            <Input placeholder="请输入规格" />
          </Form.Item>
          
          <Form.Item
            name="safetyStock"
            label="安全库存"
            rules={[{ type: 'number', min: 0, message: '安全库存必须大于等于0' }]}
          >
            <InputNumber placeholder="请输入安全库存阈值" style={{ width: '100%' }} />
          </Form.Item>
          
          <Form.Item
            name="note"
            label="备注"
          >
            <Input.TextArea rows={3} placeholder="请输入备注信息" />
          </Form.Item>
          
          <Form.Item
            name="isActive"
            label="状态"
            valuePropName="checked"
          >
            <div>
              <span style={{ marginRight: 10 }}>可用</span>
              <Switch defaultChecked />
            </div>
          </Form.Item>
          
          <Form.Item>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => {
                setIsPackagingModalVisible(false);
                setEditingPackaging(null);
                form.resetFields();
              }}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                {editingPackaging ? '更新' : '添加'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* 库存预警详情模态框 */}
      <Modal
        title="库存预警详情"
        open={showAlertModal}
        onCancel={() => {
          setShowAlertModal(false);
        }}
        footer={null}
        width={800}
      >
        {(inventoryAlerts || []).length > 0 ? (
          <div>
            <Table
              dataSource={inventoryAlerts || []}
              rowKey="id"
              pagination={false}
            >
              <Table.Column
                title="物料名称"
                dataIndex="name"
                key="name"
              />
              <Table.Column
                title="物料类型"
                dataIndex="type"
                key="type"
              />
              <Table.Column
                title="当前库存"
                dataIndex="currentStock"
                key="currentStock"
                render={(text, record) => `${text}${record.unit}`}
              />
              <Table.Column
                title="安全库存"
                dataIndex="safetyStock"
                key="safetyStock"
                render={(text, record) => `${text}${record.unit}`}
              />
              <Table.Column
                title="状态"
                dataIndex="status"
                key="status"
                render={() => <Tag color="error">低于安全库存</Tag>}
              />
            </Table>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <CheckOutlined style={{ fontSize: 48, color: '#52c41a', marginBottom: 16 }} />
            <p>所有物料库存均在安全范围内</p>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default MaterialInventory;