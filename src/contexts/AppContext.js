import React, { createContext, useContext, useState, useEffect } from 'react';
import DataService from '../utils/dataService';
import eventBus from '../utils/eventBus';
import { message } from 'antd';

// 创建Context
const AppContext = createContext();

// 自定义Hook，方便组件使用Context
export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};

// Context Provider组件
export const AppProvider = ({ children }) => {
  // 状态定义
  const [orders, setOrders] = useState([]);
  const [tastes, setTastes] = useState([]);
  const [specifications, setSpecifications] = useState([]);
  const [shippingCost, setShippingCost] = useState(0);
  const [customers, setCustomers] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [materialStockChanges, setMaterialStockChanges] = useState([]);
  const [productionRecords, setProductionRecords] = useState([]);
  const [packaging, setPackaging] = useState([]);
  const [packagingStockChanges, setPackagingStockChanges] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [notificationCount, setNotificationCount] = useState({ total: 0, unread: 0 });
  const [loading, setLoading] = useState(true);

  // 初始化加载数据
  const loadAllData = () => {
    setLoading(true);
    try {
      const loadedOrders = DataService.orders.getAll();
      const loadedTastes = DataService.tastes.getAll();
      const loadedSpecs = DataService.specifications.getAll();
      const loadedShippingCost = DataService.shipping.getDefaultCost();
      const loadedCustomers = DataService.customers.getAll();
      const loadedRecipes = DataService.recipes.getAll();
      const loadedMaterials = DataService.materials.getAll();
      const loadedMaterialStockChanges = DataService.materialStockChanges.getAll();
      const loadedProductionRecords = DataService.productionRecords.getAll();
      const loadedPackaging = DataService.packaging.getAll();
      const loadedPackagingStockChanges = DataService.packagingStockChanges?.getAll() || [];
      const loadedNotifications = DataService.notifications.getAll();
      const count = DataService.notifications.getCount();

      setOrders(loadedOrders);
      setTastes(loadedTastes);
      setSpecifications(loadedSpecs);
      setShippingCost(loadedShippingCost);
      setCustomers(loadedCustomers);
      setRecipes(loadedRecipes);
      setMaterials(loadedMaterials);
      setMaterialStockChanges(loadedMaterialStockChanges);
      setProductionRecords(loadedProductionRecords);
      setPackaging(loadedPackaging);
      setPackagingStockChanges(loadedPackagingStockChanges);
      setNotifications(loadedNotifications);
      setNotificationCount(count);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  // 初始加载
  useEffect(() => {
    loadAllData();
  }, []);

  // 订阅数据变更事件
  useEffect(() => {
    // 订阅所有数据变更事件
    const unsubscribe = eventBus.subscribeToDataChange(null, null, ({ entity, action, data }) => {
      console.log(`Data change event: ${entity} - ${action}`, data);
      
      // 根据实体类型更新相应的状态
      switch (entity) {
        case 'orders':
          if (action === 'create' || action === 'update' || action === 'delete') {
            const updatedOrders = DataService.orders.getAll();
            setOrders(updatedOrders);
          }
          break;
        case 'tastes':
          if (action === 'create' || action === 'update' || action === 'delete' || action === 'saveAll') {
            const updatedTastes = DataService.tastes.getAll();
            setTastes(updatedTastes);
          }
          break;
        case 'specifications':
          if (action === 'create' || action === 'delete' || action === 'saveAll') {
            const updatedSpecs = DataService.specifications.getAll();
            setSpecifications(updatedSpecs);
          }
          break;
        case 'shipping':
          if (action === 'update') {
            const updatedShippingCost = DataService.shipping.getDefaultCost();
            setShippingCost(updatedShippingCost);
          }
          break;
        case 'customers':
          if (action === 'create' || action === 'update' || action === 'delete') {
            const updatedCustomers = DataService.customers.getAll();
            setCustomers(updatedCustomers);
          }
          break;
        case 'recipes':
          if (action === 'create' || action === 'update' || action === 'delete' || action === 'saveAll') {
            const updatedRecipes = DataService.recipes.getAll();
            setRecipes(updatedRecipes);
          }
          break;
        case 'materials':
          if (action === 'create' || action === 'update' || action === 'delete') {
            const updatedMaterials = DataService.materials.getAll();
            setMaterials(updatedMaterials);
          }
          break;
        case 'materialStockChanges':
          if (action === 'create' || action === 'update' || action === 'delete') {
            const updatedMaterialStockChanges = DataService.materialStockChanges.getAll();
            setMaterialStockChanges(updatedMaterialStockChanges);
            // 同时更新materials状态，因为库存变动可能会影响材料单价
            const updatedMaterials = DataService.materials.getAll();
            setMaterials(updatedMaterials);
          }
          break;
        case 'productionRecords':
          if (action === 'create' || action === 'update' || action === 'delete') {
            const updatedProductionRecords = DataService.productionRecords.getAll();
            setProductionRecords(updatedProductionRecords);
          }
          break;
        case 'packaging':
          if (action === 'create' || action === 'update' || action === 'delete') {
            const updatedPackaging = DataService.packaging.getAll();
            setPackaging(updatedPackaging);
          }
          break;
        case 'packagingStockChanges':
          if (action === 'create' || action === 'update' || action === 'delete') {
            const updatedPackagingStockChanges = DataService.packagingStockChanges.getAll();
            setPackagingStockChanges(updatedPackagingStockChanges);
            // 同时更新packaging状态，因为库存变动可能会影响包装材料单价
            const updatedPackaging = DataService.packaging.getAll();
            setPackaging(updatedPackaging);
          }
          break;
        case 'notifications':
          if (action === 'create' || action === 'update' || action === 'delete' || action === 'markAllAsRead' || action === 'clear' || action === 'clearRead') {
            const updatedNotifications = DataService.notifications.getAll();
            const count = DataService.notifications.getCount();
            setNotifications(updatedNotifications);
            setNotificationCount(count);
          }
          break;
        default:
          console.warn(`Unhandled entity type: ${entity}`);
      }
    });

    // 清理订阅
    return () => {
      unsubscribe.unsubscribe();
    };
  }, []);

  // 订单操作
  const addOrder = (order) => {
    try {
      const success = DataService.orders.create(order);
      if (success) {
        // 重新获取最新的订单列表以确保数据一致性
        const updatedOrders = DataService.orders.getAll();
        setOrders(updatedOrders);
        return order;
      }
      console.error('Failed to add order: Operation returned false');
      throw new Error('Failed to add order');
    } catch (error) {
      console.error('Failed to add order:', error);
      throw error;
    }
  };

  const updateOrder = (id, updates) => {
    try {
      const success = DataService.orders.update(id, updates);
      if (success) {
        // 重新获取最新的订单列表以确保数据一致性
        const updatedOrders = DataService.orders.getAll();
        setOrders(updatedOrders);
        return true;
      }
      console.error(`Failed to update order ${id}: Operation returned false`);
      return false;
    } catch (error) {
      console.error('Failed to update order:', error);
      return false;
    }
  };

  const deleteOrder = (id) => {
    try {
      const success = DataService.orders.delete(id);
      if (success) {
        // 重新获取最新的订单列表以确保数据一致性
        const updatedOrders = DataService.orders.getAll();
        setOrders(updatedOrders);
        return true;
      }
      console.error(`Failed to delete order ${id}: Operation returned false`);
      throw new Error(`Failed to delete order ${id}`);
    } catch (error) {
      console.error('Failed to delete order:', error);
      throw error;
    }
  };

  // 口味操作
  const addTaste = (taste) => {
    try {
      const success = DataService.tastes.create(taste);
      if (success) {
        // 重新获取最新的口味列表以确保数据一致性
        const updatedTastes = DataService.tastes.getAll();
        setTastes(updatedTastes);
        return taste;
      }
      console.error('Failed to add taste: Operation returned false');
      throw new Error('Failed to add taste');
    } catch (error) {
      console.error('Failed to add taste:', error);
      throw error;
    }
  };

  const updateTaste = (id, updates) => {
    try {
      const success = DataService.tastes.update(id, updates);
      if (success) {
        // 重新获取最新的口味列表以确保数据一致性
        const updatedTastes = DataService.tastes.getAll();
        setTastes(updatedTastes);
        return DataService.tastes.getById(id);
      }
      console.error(`Failed to update taste ${id}: Operation returned false`);
      throw new Error(`Failed to update taste ${id}`);
    } catch (error) {
      console.error('Failed to update taste:', error);
      throw error;
    }
  };

  const deleteTaste = (id) => {
    try {
      const success = DataService.tastes.delete(id);
      if (success) {
        // 重新获取最新的口味列表以确保数据一致性
        const updatedTastes = DataService.tastes.getAll();
        setTastes(updatedTastes);
        return true;
      }
      console.error(`Failed to delete taste ${id}: Operation returned false`);
      throw new Error(`Failed to delete taste ${id}`);
    } catch (error) {
      console.error('Failed to delete taste:', error);
      throw error;
    }
  };

  const saveAllTastes = (newTastes) => {
    try {
      const success = DataService.tastes.saveAll(newTastes);
      if (success) {
        setTastes(newTastes);
        return true;
      }
      console.error('Failed to save tastes: Operation returned false');
      throw new Error('Failed to save tastes');
    } catch (error) {
      console.error('Failed to save tastes:', error);
      throw error;
    }
  };

  // 规格操作
  const addSpecification = (spec) => {
    try {
      const success = DataService.specifications.create(spec);
      if (success) {
        // 重新获取最新的规格列表以确保数据一致性
        const updatedSpecs = DataService.specifications.getAll();
        setSpecifications(updatedSpecs);
        return spec;
      }
      console.error('Failed to add specification: Operation returned false');
      throw new Error('Failed to add specification');
    } catch (error) {
      console.error('Failed to add specification:', error);
      throw error;
    }
  };

  const updateSpecification = (id, updates) => {
    try {
      const success = DataService.specifications.update(id, updates);
      if (success) {
        // 重新获取最新的规格列表以确保数据一致性
        const updatedSpecs = DataService.specifications.getAll();
        setSpecifications(updatedSpecs);
        return updatedSpecs.find(s => s.id === id);
      }
      console.error(`Failed to update specification ${id}: Operation returned false`);
      throw new Error(`Failed to update specification ${id}`);
    } catch (error) {
      console.error('Failed to update specification:', error);
      throw error;
    }
  };

  const deleteSpecification = (id) => {
    try {
      const success = DataService.specifications.delete(id);
      if (success) {
        // 重新获取最新的规格列表以确保数据一致性
        const updatedSpecs = DataService.specifications.getAll();
        setSpecifications(updatedSpecs);
        return true;
      }
      console.error(`Failed to delete specification ${id}: Operation returned false`);
      throw new Error(`Failed to delete specification ${id}`);
    } catch (error) {
      console.error('Failed to delete specification:', error);
      throw error;
    }
  };

  const saveAllSpecifications = (newSpecs) => {
    try {
      const success = DataService.specifications.saveAll(newSpecs);
      if (success) {
        setSpecifications(newSpecs);
        return true;
      }
      console.error('Failed to save specifications: Operation returned false');
      throw new Error('Failed to save specifications');
    } catch (error) {
      console.error('Failed to save specifications:', error);
      throw error;
    }
  };

  // 邮费操作
  const updateShippingCost = (cost) => {
    try {
      const success = DataService.shipping.saveDefaultCost(cost);
      if (success) {
        setShippingCost(cost);
        return true;
      }
      console.error('Failed to update shipping cost: Operation returned false');
      throw new Error('Failed to update shipping cost');
    } catch (error) {
      console.error('Failed to update shipping cost:', error);
      throw error;
    }
  };

  // 数据同步
  const syncData = () => {
    loadAllData();
  };

  // 备份数据
  const backupData = () => {
    try {
      const success = DataService.backup.create();
      if (success) {
        message.success('数据备份成功！');
      } else {
        message.error('数据备份失败！');
      }
      return success;
    } catch (error) {
      console.error('Error backing up data:', error);
      message.error('数据备份失败：' + error.message);
      return false;
    }
  };

  // 获取所有备份
  const getAllBackups = () => {
    try {
      return DataService.backup.getAll();
    } catch (error) {
      console.error('Error getting backups:', error);
      message.error('获取备份列表失败：' + error.message);
      return [];
    }
  };

  // 恢复数据
  const restoreBackup = (timestamp) => {
    try {
      const success = DataService.backup.restore(timestamp);
      if (success) {
        // 恢复成功后重新加载数据
        loadAllData();
        message.success('数据恢复成功！');
        // 发布全局数据变更事件
        eventBus.publish('data:restore', { timestamp });
      } else {
        message.error('数据恢复失败！');
      }
      return success;
    } catch (error) {
      console.error('Error restoring backup:', error);
      message.error('数据恢复失败：' + error.message);
      return false;
    }
  };

  // 配方操作
  const addRecipe = (recipe) => {
    try {
      const success = DataService.recipes.create(recipe);
      if (success) {
        const updatedRecipes = DataService.recipes.getAll();
        setRecipes(updatedRecipes);
        return recipe;
      }
      console.error('Failed to add recipe: Operation returned false');
      throw new Error('Failed to add recipe');
    } catch (error) {
      console.error('Failed to add recipe:', error);
      message.error('添加配方失败：' + error.message);
      throw error;
    }
  };

  const updateRecipe = (id, updates) => {
    try {
      const success = DataService.recipes.update(id, updates);
      if (success) {
        const updatedRecipes = DataService.recipes.getAll();
        setRecipes(updatedRecipes);
        return DataService.recipes.getById(id);
      }
      console.error(`Failed to update recipe ${id}: Operation returned false`);
      throw new Error(`Failed to update recipe ${id}`);
    } catch (error) {
      console.error('Failed to update recipe:', error);
      message.error('更新配方失败：' + error.message);
      throw error;
    }
  };

  const deleteRecipe = (id) => {
    try {
      const success = DataService.recipes.delete(id);
      if (success) {
        const updatedRecipes = DataService.recipes.getAll();
        setRecipes(updatedRecipes);
        return true;
      }
      console.error(`Failed to delete recipe ${id}: Operation returned false`);
      throw new Error(`Failed to delete recipe ${id}`);
    } catch (error) {
      console.error('Failed to delete recipe:', error);
      message.error('删除配方失败：' + error.message);
      throw error;
    }
  };

  // 原材料操作
  const addMaterial = (material) => {
    try {
      const success = DataService.materials.create(material);
      if (success) {
        const updatedMaterials = DataService.materials.getAll();
        setMaterials(updatedMaterials);
        return material;
      }
      console.error('Failed to add material: Operation returned false');
      throw new Error('Failed to add material');
    } catch (error) {
      console.error('Failed to add material:', error);
      message.error('添加原材料失败：' + error.message);
      throw error;
    }
  };

  const updateMaterial = (id, updates) => {
    try {
      const success = DataService.materials.update(id, updates);
      if (success) {
        const updatedMaterials = DataService.materials.getAll();
        setMaterials(updatedMaterials);
        return DataService.materials.getById(id);
      }
      console.error(`Failed to update material ${id}: Operation returned false`);
      throw new Error(`Failed to update material ${id}`);
    } catch (error) {
      console.error('Failed to update material:', error);
      message.error('更新原材料失败：' + error.message);
      throw error;
    }
  };

  const deleteMaterial = (id) => {
    try {
      const success = DataService.materials.delete(id);
      if (success) {
        const updatedMaterials = DataService.materials.getAll();
        setMaterials(updatedMaterials);
        return true;
      }
      console.error(`Failed to delete material ${id}: Operation returned false`);
      throw new Error(`Failed to delete material ${id}`);
    } catch (error) {
      console.error('Failed to delete material:', error);
      message.error('删除原材料失败：' + error.message);
      throw error;
    }
  };

  const materialStockIn = (materialId, quantity, referenceId = '', note = '', createdBy = '系统', amount = 0) => {
    try {
      const success = DataService.materials.stockIn(materialId, quantity, referenceId, note, createdBy, amount);
      if (success) {
        // 更新原材料和库存变动记录
        const updatedMaterials = DataService.materials.getAll();
        const updatedStockChanges = DataService.materialStockChanges.getAll();
        setMaterials(updatedMaterials);
        setMaterialStockChanges(updatedStockChanges);
        return true;
      }
      console.error('Failed to perform stock in: Operation returned false');
      throw new Error('Failed to perform stock in');
    } catch (error) {
      console.error('Failed to perform stock in:', error);
      message.error('原材料入库失败：' + error.message);
      throw error;
    }
  };

  const materialStockOut = (materialId, quantity, referenceId = '', note = '', createdBy = '系统') => {
    try {
      const success = DataService.materials.stockOut(materialId, quantity, referenceId, note, createdBy);
      if (success) {
        // 更新原材料和库存变动记录
        const updatedMaterials = DataService.materials.getAll();
        const updatedStockChanges = DataService.materialStockChanges.getAll();
        setMaterials(updatedMaterials);
        setMaterialStockChanges(updatedStockChanges);
        return true;
      }
      console.error('Failed to perform stock out: Operation returned false');
      throw new Error('Failed to perform stock out');
    } catch (error) {
      console.error('Failed to perform stock out:', error);
      message.error('原材料出库失败：' + error.message);
      throw error;
    }
  };

  // 删除库存变动记录
  const deleteMaterialStockChange = (id) => {
    try {
      const success = DataService.materialStockChanges.delete(id);
      if (success) {
        const updatedStockChanges = DataService.materialStockChanges.getAll();
        setMaterialStockChanges(updatedStockChanges);
        // 同时更新materials状态，因为库存变动可能会影响材料单价
        const updatedMaterials = DataService.materials.getAll();
        setMaterials(updatedMaterials);
        return true;
      }
      console.error(`Failed to delete stock change ${id}: Operation returned false`);
      throw new Error(`Failed to delete stock change ${id}`);
    } catch (error) {
      console.error('Failed to delete stock change:', error);
      message.error('删除库存变动记录失败：' + error.message);
      throw error;
    }
  };

  const adjustMaterialStock = (materialId, quantity, reason = '手动调整', referenceId = '', note = '', createdBy = '系统') => {
    try {
      const success = DataService.materials.adjustStock(materialId, quantity, reason, referenceId, note, createdBy);
      if (success) {
        // 更新原材料和库存变动记录
        const updatedMaterials = DataService.materials.getAll();
        const updatedStockChanges = DataService.materialStockChanges.getAll();
        setMaterials(updatedMaterials);
        setMaterialStockChanges(updatedStockChanges);
        return true;
      }
      console.error('Failed to adjust stock: Operation returned false');
      throw new Error('Failed to adjust stock');
    } catch (error) {
      console.error('Failed to adjust stock:', error);
      message.error('调整库存失败：' + error.message);
      throw error;
    }
  };

  const getMaterialStockAlerts = () => {
    try {
      return DataService.materials.getStockAlerts();
    } catch (error) {
      console.error('Failed to get stock alerts:', error);
      return [];
    }
  };
  const getPackagingStockAlerts = () => {
    try {
      return DataService.packaging.getStockAlerts();
    } catch (error) {
      console.error('Failed to get packaging stock alerts:', error);
      return [];
    }
  };

  // 生产记录操作
  const addProductionRecord = (record) => {
    try {
      const success = DataService.productionRecords.create(record);
      if (success) {
        const updatedRecords = DataService.productionRecords.getAll();
        setProductionRecords(updatedRecords);
        return record;
      }
      console.error('Failed to add production record: Operation returned false');
      throw new Error('Failed to add production record');
    } catch (error) {
      console.error('Failed to add production record:', error);
      message.error('添加生产记录失败：' + error.message);
      throw error;
    }
  };

  const updateProductionRecord = (id, updates) => {
    try {
      const success = DataService.productionRecords.update(id, updates);
      if (success) {
        const updatedRecords = DataService.productionRecords.getAll();
        setProductionRecords(updatedRecords);
        return DataService.productionRecords.getById(id);
      }
      console.error(`Failed to update production record ${id}: Operation returned false`);
      throw new Error(`Failed to update production record ${id}`);
    } catch (error) {
      console.error('Failed to update production record:', error);
      message.error('更新生产记录失败：' + error.message);
      throw error;
    }
  };

  const deleteProductionRecord = (id) => {
    try {
      const success = DataService.productionRecords.delete(id);
      if (success) {
        const updatedRecords = DataService.productionRecords.getAll();
        setProductionRecords(updatedRecords);
        return true;
      }
      console.error(`Failed to delete production record ${id}: Operation returned false`);
      throw new Error(`Failed to delete production record ${id}`);
    } catch (error) {
      console.error('Failed to delete production record:', error);
      message.error('删除生产记录失败：' + error.message);
      throw error;
    }
  };

  const getProductionRecordsByDateRange = (startDate, endDate) => {
    try {
      return DataService.productionRecords.getByDateRange(startDate, endDate);
    } catch (error) {
      console.error('Failed to get production records by date range:', error);
      return [];
    }
  };

  // 包装材料操作
  const addPackaging = (packagingItem) => {
    try {
      const success = DataService.packaging.create(packagingItem);
      if (success) {
        const updatedPackaging = DataService.packaging.getAll();
        setPackaging(updatedPackaging);
        return packagingItem;
      }
      console.error('Failed to add packaging material: Operation returned false');
      throw new Error('Failed to add packaging material');
    } catch (error) {
      console.error('Failed to add packaging material:', error);
      message.error('添加包装材料失败：' + error.message);
      throw error;
    }
  };

  const updatePackaging = (id, updates) => {
    try {
      const success = DataService.packaging.update(id, updates);
      if (success) {
        const updatedPackaging = DataService.packaging.getAll();
        setPackaging(updatedPackaging);
        return DataService.packaging.getById(id);
      }
      console.error(`Failed to update packaging material ${id}: Operation returned false`);
      throw new Error(`Failed to update packaging material ${id}`);
    } catch (error) {
      console.error('Failed to update packaging material:', error);
      message.error('更新包装材料失败：' + error.message);
      throw error;
    }
  };

  const deletePackaging = (id) => {
    try {
      const success = DataService.packaging.delete(id);
      if (success) {
        const updatedPackaging = DataService.packaging.getAll();
        setPackaging(updatedPackaging);
        return true;
      }
      console.error(`Failed to delete packaging material ${id}: Operation returned false`);
      throw new Error(`Failed to delete packaging material ${id}`);
    } catch (error) {
      console.error('Failed to delete packaging material:', error);
      message.error('删除包装材料失败：' + error.message);
      throw error;
    }
  };

  // 删除包装材料库存变动记录
  const deletePackagingStockChange = (id) => {
    try {
      const success = DataService.packagingStockChanges.delete(id);
      if (success) {
        const updatedPackagingStockChanges = DataService.packagingStockChanges.getAll();
        const updatedPackaging = DataService.packaging.getAll();
        setPackagingStockChanges(updatedPackagingStockChanges);
        setPackaging(updatedPackaging);
        return true;
      }
      console.error(`Failed to delete packaging stock change ${id}: Operation returned false`);
      throw new Error(`Failed to delete packaging stock change ${id}`);
    } catch (error) {
      console.error('Failed to delete packaging stock change:', error);
      message.error('删除包装库存变动记录失败：' + error.message);
      throw error;
    }
  };

  const packagingStockIn = (id, quantity, referenceId = '', note = '', createdBy = '系统', amount = 0) => {
    try {
      const success = DataService.packaging.stockIn(id, quantity, referenceId, note, createdBy, amount);
      if (success) {
        const updatedPackaging = DataService.packaging.getAll();
        const updatedPackagingStockChanges = DataService.packagingStockChanges.getAll();
        setPackaging(updatedPackaging);
        setPackagingStockChanges(updatedPackagingStockChanges);
        return true;
      }
      console.error('Failed to perform packaging stock in: Operation returned false');
      throw new Error('Failed to perform packaging stock in');
    } catch (error) {
      console.error('Failed to perform packaging stock in:', error);
      message.error('包装材料入库失败：' + error.message);
      throw error;
    }
  };

  const packagingStockOut = (id, quantity, referenceId = '', note = '', createdBy = '系统') => {
    try {
      const success = DataService.packaging.stockOut(id, quantity, referenceId, note, createdBy);
      if (success) {
        const updatedPackaging = DataService.packaging.getAll();
        const updatedPackagingStockChanges = DataService.packagingStockChanges.getAll();
        setPackaging(updatedPackaging);
        setPackagingStockChanges(updatedPackagingStockChanges);
        return true;
      }
      console.error('Failed to perform packaging stock out: Operation returned false');
      throw new Error('Failed to perform packaging stock out');
    } catch (error) {
      console.error('Failed to perform packaging stock out:', error);
      message.error('包装材料出库失败：' + error.message);
      throw error;
    }
  };



  // 删除备份
  const deleteBackup = (timestamp) => {
    try {
      const success = DataService.backup.delete(timestamp);
      if (success) {
        message.success('备份删除成功！');
      } else {
        message.error('备份删除失败！');
      }
      return success;
    } catch (error) {
      console.error('Error deleting backup:', error);
      message.error('备份删除失败：' + error.message);
      return false;
    }
  };

  // 通知操作
  const createNotification = (notificationData) => {
    try {
      return DataService.notifications.create(notificationData);
    } catch (error) {
      console.error('Error creating notification:', error);
      message.error('创建通知失败：' + error.message);
      return null;
    }
  };

  const markNotificationAsRead = (id) => {
    try {
      return DataService.notifications.markAsRead(id);
    } catch (error) {
      console.error('Error marking notification as read:', error);
      message.error('标记通知为已读失败：' + error.message);
      return null;
    }
  };

  const markAllNotificationsAsRead = () => {
    try {
      return DataService.notifications.markAllAsRead();
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      message.error('标记所有通知为已读失败：' + error.message);
      return false;
    }
  };

  const deleteNotification = (id) => {
    try {
      return DataService.notifications.delete(id);
    } catch (error) {
      console.error('Error deleting notification:', error);
      message.error('删除通知失败：' + error.message);
      return false;
    }
  };

  const clearAllNotifications = () => {
    try {
      return DataService.notifications.clear();
    } catch (error) {
      console.error('Error clearing all notifications:', error);
      message.error('清除所有通知失败：' + error.message);
      return false;
    }
  };

  const clearReadNotifications = () => {
    try {
      return DataService.notifications.clearRead();
    } catch (error) {
      console.error('Error clearing read notifications:', error);
      message.error('清除已读通知失败：' + error.message);
      return false;
    }
  };

  const getUnreadNotifications = () => {
    try {
      return DataService.notifications.getUnread();
    } catch (error) {
      console.error('Error getting unread notifications:', error);
      return [];
    }
  };

  // 提供给Context的值
  const value = {
    // 状态
    orders,
    tastes,
    specifications,
    shippingCost,
    customers,
    recipes,
    materials,
    materialStockChanges,
    productionRecords,
    packaging,
    packagingStockChanges,
    notifications,
    notificationCount,
    loading,
    
    // 操作方法
    addOrder,
    updateOrder,
    deleteOrder,
    addTaste,
    updateTaste,
    deleteTaste,
    saveAllTastes,
    addSpecification,
    updateSpecification,
    deleteSpecification,
    saveAllSpecifications,
    updateShippingCost,
    syncData,
    
    // 配方操作
    addRecipe,
    updateRecipe,
    deleteRecipe,
    
    // 原材料操作
    addMaterial,
    updateMaterial,
    deleteMaterial,
    materialStockIn,
    materialStockOut,
    adjustMaterialStock,
    getMaterialStockAlerts,
    deleteMaterialStockChange,
    
    // 生产记录操作
    addProductionRecord,
    updateProductionRecord,
    deleteProductionRecord,
    getProductionRecordsByDateRange,
    
    // 包装材料操作
    addPackaging,
    updatePackaging,
    deletePackaging,
    packagingStockIn,
    packagingStockOut,
    deletePackagingStockChange,
    getPackagingStockAlerts,
    
    // 备份和恢复方法
    backupData,
    getAllBackups,
    restoreBackup,
    deleteBackup,
    
    // 通知操作方法
    createNotification,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification,
    clearAllNotifications,
    clearReadNotifications,
    getUnreadNotifications
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};

export default AppContext;