import React, { useState, useEffect, useCallback } from 'react';
import { Card, Form, Input, Button, Table, Divider, message, Alert, Space, Switch } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, CloudSyncOutlined, CloudDownloadOutlined, DatabaseOutlined, MenuOutlined } from '@ant-design/icons';
import { cloudStorage, syncUtils } from '../utils/cloudStorage';
import DataService from '../utils/dataService';
import { syncOrderTastesWithSettings } from '../utils/updateOrderTastes';

const Settings = () => {
  const [tasteForm] = Form.useForm();
  const [specForm] = Form.useForm();
  
  const [tastes, setTastes] = useState([]);
  const [specifications, setSpecifications] = useState([]);
  const [shippingCost, setShippingCost] = useState(0);
  const [editingTaste, setEditingTaste] = useState(null);
  const [editingSpec, setEditingSpec] = useState(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [autoSync, setAutoSync] = useState(syncUtils.getAutoSync());
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(localStorage.getItem('lastSyncTime') || '');
  const [draggedItem, setDraggedItem] = useState(null);
  const [editingTasteId, setEditingTasteId] = useState(null);
  const [editingTasteName, setEditingTasteName] = useState('');

  // 检查迁移后的数据
  const checkMigrationData = () => {
    console.log('=== 检查迁移后的数据 ===');
    console.log('localStorage中的数据:', Object.keys(localStorage));
    
    // 检查订单数据
    const orders = JSON.parse(localStorage.getItem('orders')) || [];
    console.log('订单数量:', orders.length);
    if (orders.length > 0) {
      console.log('订单示例:', orders[0]);
    }
    
    // 检查口味数据
    const tastes = JSON.parse(localStorage.getItem('tastes')) || [];
    console.log('口味数量:', tastes.length);
    if (tastes.length > 0) {
      console.log('口味示例:', tastes[0]);
    }
    
    // 检查配方数据
    const recipes = JSON.parse(localStorage.getItem('recipes')) || [];
    console.log('配方数量:', recipes.length);
    if (recipes.length > 0) {
      console.log('配方示例:', recipes[0]);
    }
    
    // 检查原材料数据
    const materials = JSON.parse(localStorage.getItem('materials')) || [];
    console.log('原材料数量:', materials.length);
    if (materials.length > 0) {
      console.log('原材料示例:', materials[0]);
    }
    
    message.success('数据检查完成！请查看浏览器控制台了解详细信息。');
  };

  const handleManualSync = useCallback(async () => {
    setIsSyncing(true);
    try {
      const result = await cloudStorage.syncAllData();
      if (result) {
        const syncTime = new Date().toLocaleString();
        setLastSyncTime(syncTime);
        localStorage.setItem('lastSyncTime', syncTime);
        message.success('数据同步成功！');
      } else {
        message.warning('同步失败，请检查网络连接');
      }
    } catch (error) {
      console.error('同步错误:', error);
      message.error('同步过程中出现错误');
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const setupNetworkListener = useCallback(() => {
    const handleOnline = () => {
      setIsOnline(true);
      if (autoSync) {
        handleManualSync();
      }
    };
    
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [autoSync, handleManualSync]);



  useEffect(() => {
    loadInitialData();
    setupNetworkListener();
  }, [setupNetworkListener]);

  const handleRestoreFromCloud = async () => {
    setIsSyncing(true);
    try {
      const result = await cloudStorage.restoreFromCloud();
      if (result) {
        loadInitialData();
        message.success('从云端恢复数据成功！');
      } else {
        message.warning('恢复失败，请检查网络连接');
      }
    } catch (error) {
      console.error('恢复错误:', error);
      message.error('恢复过程中出现错误');
    } finally {
      setIsSyncing(false);
    }
  };

  // 导出数据到本地文件
  const handleExportData = () => {
    try {
      // 收集所有本地存储数据
      const allData = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        try {
          allData[key] = JSON.parse(localStorage.getItem(key));
        } catch (e) {
          // 如果数据不是JSON格式，直接存储
          allData[key] = localStorage.getItem(key);
        }
      }

      // 创建JSON文件
      const dataStr = JSON.stringify(allData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `snowflake-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      message.success('数据导出成功！');
    } catch (error) {
      console.error('导出数据错误:', error);
      message.error('导出数据失败，请重试');
    }
  };

  // 导入数据从本地文件
  const handleImportData = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const importedData = JSON.parse(event.target.result);

          // 确认导入操作
          if (window.confirm('确定要导入数据吗？这将覆盖所有本地数据！')) {
            // 清空本地存储
            localStorage.clear();

            // 导入数据
            for (const key in importedData) {
              if (Object.prototype.hasOwnProperty.call(importedData, key)) {
                const value = importedData[key];
                if (typeof value === 'string') {
                  localStorage.setItem(key, value);
                } else {
                  localStorage.setItem(key, JSON.stringify(value));
                }
              }
            }

            message.success('数据导入成功！');
            // 重新加载数据
            loadInitialData();
          }
        } catch (error) {
          console.error('导入数据错误:', error);
          message.error('导入数据失败，请检查文件格式');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const handleAutoSyncChange = (checked) => {
    setAutoSync(checked);
    syncUtils.setAutoSync(checked);
    message.success(`自动同步已${checked ? '开启' : '关闭'}`);
  };

  const loadInitialData = () => {
    const defaultTastes = [
      '蔓越莓坚果',
      '厚乳草莓巴旦木',
      '奥利奥草莓',
      '加浓巧克力草莓',
      '厚乳芒果坚果',
      '纯奥利奥奶芙',
      '薄荷双重奥利奥',
      '薄荷巧克力奥利奥',
      '五十铃抹茶草莓',
      '五十铃抹茶奥利奥草莓',
      '五十铃抹茶奥利奥蔓越莓',
      '生椰拿铁',
      '芒果生椰厚乳',
      '4倍巧克力布朗尼',
      '海苔咸蛋黄肉松',
      '全家福',
      '五十铃抹茶双响炮',
      '香芋紫薯酸奶',
      '五十铃抹茶无花果',
      '中奖',
      '纯奥利奥蛋糕'
    ];

    const defaultSpecs = ['150G', '250G', '500G', '750G'];

    const savedTastes = DataService.tastes.getAll();
    const savedSpecs = DataService.specifications.getAll();
    const savedShippingCost = DataService.shipping.getDefaultCost();

    if (savedTastes.length === 0) {
      const tasteData = defaultTastes.map(name => ({
        id: `taste_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name,
        cost: 0.8
      }));
      setTastes(tasteData);
      DataService.tastes.saveAll(tasteData);
    } else {
      // 检查是否包含中奖口味，如果没有则添加
      const hasWinningTaste = savedTastes.some(taste => taste.name === '中奖');
      if (!hasWinningTaste) {
        const newTaste = {
          id: `taste_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          name: '中奖',
          cost: 0.8
        };
        const updatedTastes = [...savedTastes, newTaste];
        setTastes(updatedTastes);
        DataService.tastes.saveAll(updatedTastes);
        message.info('已自动添加中奖口味！');
      } else {
        setTastes(savedTastes);
      }
    }

    if (savedSpecs.length === 0) {
      const specData = defaultSpecs.map(name => ({
        id: `spec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name,
        description: ''
      }));
      setSpecifications(specData);
      DataService.specifications.saveAll(specData);
    } else {
      setSpecifications(savedSpecs);
    }

    setShippingCost(savedShippingCost);
  };

  const saveTastes = (newTastes) => {
    setTastes(newTastes);
    DataService.tastes.saveAll(newTastes);
  };

  const saveSpecifications = (newSpecs) => {
    setSpecifications(newSpecs);
    DataService.specifications.saveAll(newSpecs);
  };

  const saveShippingCost = (defaultCost, remoteCost) => {
    setShippingCost(defaultCost);
    DataService.shipping.setDefaultCost(defaultCost);
    DataService.shipping.setRemoteCost(remoteCost);
  };

  const handleTasteSave = (values) => {
    if (editingTaste) {
      // 检查口味名称是否改变
      const oldName = editingTaste.name;
      const newName = values.name;
      
      const updatedTastes = tastes.map(taste => 
        taste.id === editingTaste.id 
          ? { ...taste, name: newName, cost: parseFloat(values.cost) }
          : taste
      );
      saveTastes(updatedTastes);
      setEditingTaste(null);
      message.success('口味更新成功！');
      
      // 如果口味名称改变，同步更新全项目中的口味名称
      if (oldName !== newName) {
        syncTasteNameChanges(oldName, newName);
      } else {
        // 同步更新所有相关订单的口味名称
        syncOrderTastesWithSettings();
      }
    } else {
      const newTaste = {
        id: `taste_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name: values.name,
        cost: parseFloat(values.cost)
      };
      saveTastes([...tastes, newTaste]);
      message.success('口味添加成功！');
      
      // 为新口味自动创建配方（延迟执行确保口味已保存）
      setTimeout(() => {
        autoAddRecipeForNewTaste(values.name);
      }, 100);
    }
    tasteForm.resetFields();
  };

  const handleSpecSave = (values) => {
    if (editingSpec) {
      const updatedSpecs = specifications.map(spec => 
        spec.id === editingSpec.id 
          ? { ...spec, name: values.name, description: values.description || '' }
          : spec
      );
      saveSpecifications(updatedSpecs);
      setEditingSpec(null);
      message.success('规格更新成功！');
    } else {
      const newSpec = {
        id: `spec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name: values.name,
        description: values.description || ''
      };
      saveSpecifications([...specifications, newSpec]);
      message.success('规格添加成功！');
    }
    specForm.resetFields();
  };

  const handleDeleteTaste = (id) => {
    const updatedTastes = tastes.filter(taste => taste.id !== id);
    saveTastes(updatedTastes);
    message.success('口味删除成功！');
  };

  // 拖拽排序功能
  const handleDragStart = (e, index) => {
    setDraggedItem(index);
    e.dataTransfer.effectAllowed = 'move';
    // HTML5拖放API要求设置dataTransfer
    e.dataTransfer.setData('text/plain', index.toString());
    // 设置拖拽时的样式
    if (e.target) {
      e.target.style.opacity = '0.5';
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    // 设置拖拽经过时的样式
    if (e.target) {
      e.target.style.backgroundColor = '#f0f0f0';
    }
  };

  const handleDragLeave = (e) => {
    // 恢复拖拽经过时的样式
    if (e.target) {
      e.target.style.backgroundColor = '';
    }
  };

  const handleDrop = (e, targetIndex) => {
    e.preventDefault();
    // 恢复样式
    if (e.target) {
      e.target.style.backgroundColor = '';
      e.target.style.opacity = '1';
    }
    
    if (draggedItem === null || draggedItem === targetIndex) return;

    const newTastes = [...tastes];
    const draggedTaste = newTastes[draggedItem];
    
    // 移除拖拽项
    newTastes.splice(draggedItem, 1);
    // 插入到目标位置
    newTastes.splice(targetIndex, 0, draggedTaste);
    
    setDraggedItem(null);
    saveTastes(newTastes);
    message.success('口味顺序已更新！');
  };

  // 同步更新全项目中使用口味名称的地方
  const syncTasteNameChanges = (oldName, newName) => {
    try {
      // 同步更新订单中的口味名称
      const orders = DataService.orders.getAll();
      const updatedOrders = orders.map(order => {
        if (order.taste === oldName) {
          return { ...order, taste: newName };
        }
        if (order.tastes && Array.isArray(order.tastes)) {
          return {
            ...order,
            tastes: order.tastes.map(taste => taste === oldName ? newName : taste)
          };
        }
        if (order.selectedTastes && Array.isArray(order.selectedTastes)) {
          return {
            ...order,
            selectedTastes: order.selectedTastes.map(taste => {
              if (taste.name === oldName) {
                return { ...taste, name: newName };
              }
              return taste;
            })
          };
        }
        return order;
      });
      DataService.orders.saveAll(updatedOrders);

      // 同步更新生产记录中的口味名称
      const productionRecords = DataService.productionRecords.getAll();
      const updatedProductionRecords = productionRecords.map(record => {
        if (record.taste === oldName) {
          return { ...record, taste: newName };
        }
        if (record.tasteName === oldName) {
          return { ...record, tasteName: newName };
        }
        return record;
      });
      DataService.productionRecords.saveAll(updatedProductionRecords);

      // 同步更新配方中的口味名称
      // 直接从存储中获取原始配方数据，避免getAll方法中的逻辑影响
      const recipes = JSON.parse(localStorage.getItem('recipes') || '[]');
      const updatedRecipes = recipes.map(recipe => {
        if (recipe.name === oldName) {
          return { ...recipe, name: newName, updatedAt: new Date().toISOString() };
        }
        return recipe;
      });
      DataService.recipes.saveAll(updatedRecipes);

      message.success('口味名称已在全项目中同步更新！');
    } catch (error) {
      console.error('同步口味名称失败:', error);
      message.error('同步口味名称失败，请重试！');
    }
  };

  // 当添加新口味时，自动在配方管理中添加对应配方
  const autoAddRecipeForNewTaste = (tasteName) => {
    try {
      const recipes = DataService.recipes.getAll();
      // 检查是否已存在同名配方
      const existingRecipe = recipes.find(recipe => recipe.name === tasteName);
      if (!existingRecipe) {
        // 创建新配方
        const newRecipe = {
          id: `recipe_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          name: tasteName,
          ingredients: [],
          totalWeight: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        
        // 使用 create 方法而不是 saveAll，这样会触发正确的事件
        const success = DataService.recipes.create(newRecipe);
        if (success) {
          message.success(`已为新口味"${tasteName}"自动创建配方！`);
          console.log('配方创建成功:', newRecipe);
        } else {
          console.error('配方创建失败');
        }
      } else {
        console.log(`配方"${tasteName}"已存在，跳过创建`);
      }
    } catch (error) {
      console.error('自动添加配方失败:', error);
      message.error('自动创建配方失败：' + error.message);
    }
  };

  // 直接编辑功能
  const handleStartEdit = (taste) => {
    setEditingTasteId(taste.id);
    setEditingTasteName(taste.name);
  };

  const handleEditChange = (e) => {
    setEditingTasteName(e.target.value);
  };

  const handleEditSave = (id) => {
    if (!editingTasteName.trim()) {
      message.error('口味名称不能为空！');
      return;
    }

    const taste = tastes.find(t => t.id === id);
    if (!taste) {
      // 如果找不到口味，说明是新添加的口味
      const newTaste = {
        id: `taste_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name: editingTasteName.trim(),
        cost: 0.8
      };
      const updatedTastes = [...tastes, newTaste];
      saveTastes(updatedTastes);
      setEditingTasteId(null);
      setEditingTasteName('');
      message.success('口味添加成功！');
      
      // 为新口味自动创建配方
      setTimeout(() => {
        autoAddRecipeForNewTaste(newTaste.name);
      }, 100);
      return;
    }
    
    const oldName = taste.name;
    const newName = editingTasteName.trim();

    const updatedTastes = tastes.map(taste => 
      taste.id === id 
        ? { ...taste, name: newName }
        : taste
    );
    
    saveTastes(updatedTastes);
    setEditingTasteId(null);
    setEditingTasteName('');
    message.success('口味名称已更新！');
    
    // 如果口味名称改变，同步更新全项目中的口味名称
    if (oldName !== newName) {
      syncTasteNameChanges(oldName, newName);
    }
  };

  const handleDeleteSpec = (id) => {
    const updatedSpecs = specifications.filter(spec => spec.id !== id);
    saveSpecifications(updatedSpecs);
    message.success('规格删除成功！');
  };

  const tasteColumns = [
    {
      title: '排序',
      dataIndex: 'sort',
      key: 'sort',
      width: 60,
      render: () => (
        <MenuOutlined 
          style={{ cursor: 'grab', color: '#999' }} 
          className="drag-icon"
        />
      ),
    },
    {
      title: '口味名称',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => (
        <div>
          {editingTasteId === record.id ? (
            <Input
              id={`taste-edit-${record.id}`}
              name={`taste-edit-${record.id}`}
              value={editingTasteName}
              onChange={handleEditChange}
              onPressEnter={() => handleEditSave(record.id)}
              onBlur={() => handleEditSave(record.id)}
              autoFocus
              style={{ width: 150 }}
              autoComplete="off"
            />
          ) : (
            <span
              onClick={() => handleStartEdit(record)}
              style={{ cursor: 'pointer', textDecoration: 'underline', textDecorationStyle: 'dashed' }}
            >
              {text}
            </span>
          )}
        </div>
      ),
    },
    {
      title: '成本价（元/克）',
      dataIndex: 'cost',
      key: 'cost',
      render: (cost) => `${(cost || 0).toFixed(2)}`
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          <Button 
            id={`edit-taste-${record.id}`}
            name={`edit-taste-${record.id}`}
            type="link" 
            icon={<EditOutlined />} 
            onClick={() => {
              setEditingTaste(record);
              tasteForm.setFieldsValue(record);
            }}
          >
            编辑
          </Button>
          <Button 
            id={`delete-taste-${record.id}`}
            name={`delete-taste-${record.id}`}
            type="link" 
            danger 
            icon={<DeleteOutlined />}
            onClick={() => handleDeleteTaste(record.id)}
          >
            删除
          </Button>
        </Space>
      ),
    },
  ];

  const specColumns = [
    {
      title: '规格名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      render: (desc) => desc || '无'
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          <Button 
            id={`edit-spec-${record.id}`}
            name={`edit-spec-${record.id}`}
            type="link" 
            icon={<EditOutlined />} 
            onClick={() => {
              setEditingSpec(record);
              specForm.setFieldsValue(record);
            }}
          >
            编辑
          </Button>
          <Button 
            id={`delete-spec-${record.id}`}
            name={`delete-spec-${record.id}`}
            type="link" 
            danger 
            icon={<DeleteOutlined />}
            onClick={() => handleDeleteSpec(record.id)}
          >
            删除
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div className="page-container">
      <h1>基础设置</h1>
      
      <div className="section-card">
        <Card title="口味管理" extra={
          <Button 
            id="add-taste-btn"
            name="add-taste-btn"
            type="primary" 
            icon={<PlusOutlined />} 
            onClick={() => {
              setEditingTaste(null);
              tasteForm.resetFields();
            }}
          >
            添加口味
          </Button>
        }>
          <Table 
            columns={tasteColumns} 
            dataSource={tastes} 
            rowKey="id"
            pagination={false}
            rowProps={(record, index) => ({
              draggable: true,
              onDragStart: (e) => handleDragStart(e, index),
              onDragOver: handleDragOver,
              onDragLeave: handleDragLeave,
              onDrop: (e) => handleDrop(e, index),
              style: {
                cursor: draggedItem !== null ? 'move' : 'default',
                opacity: draggedItem === index ? 0.5 : 1,
                transition: 'opacity 0.2s, background-color 0.2s'
              }
            })}
          />
          
          <Divider />
          
          <Form
            form={tasteForm}
            layout="inline"
            onFinish={handleTasteSave}
            style={{ width: '100%' }}
          >
            <Form.Item
              name="name"
              rules={[{ required: true, message: '请输入口味名称' }]}
              style={{ flex: 1, minWidth: 200 }}
            >
              <Input id="taste-name" name="taste-name" placeholder="口味名称" autoComplete="off" />
            </Form.Item>
            <Form.Item
              name="cost"
              rules={[{ required: true, message: '请输入成本价' }]}
              style={{ minWidth: 150 }}
            >
              <Input id="taste-cost" name="taste-cost" type="number" placeholder="成本价（元/克）" step="0.01" />
            </Form.Item>
            <Form.Item>
              <Button id="submit-taste-btn" name="submit-taste-btn" type="primary" htmlType="submit">
                {editingTaste ? '更新' : '添加'}
              </Button>
            </Form.Item>
          </Form>
        </Card>
      </div>

      <div className="section-card">
        <Card title="规格管理" extra={
          <Button 
            id="add-spec-btn"
            name="add-spec-btn"
            type="primary" 
            icon={<PlusOutlined />} 
            onClick={() => {
              setEditingSpec(null);
              specForm.resetFields();
            }}
          >
            添加规格
          </Button>
        }>
          <Table 
            columns={specColumns} 
            dataSource={specifications} 
            rowKey="id"
            pagination={false}
          />
          
          <Divider />
          
          <Form
            form={specForm}
            layout="inline"
            onFinish={handleSpecSave}
            style={{ width: '100%' }}
          >
            <Form.Item
              name="name"
              rules={[{ required: true, message: '请输入规格名称' }]}
              style={{ flex: 1, minWidth: 150 }}
            >
              <Input id="spec-name" name="spec-name" placeholder="规格名称 (如: 150G)" autoComplete="off" />
            </Form.Item>
            <Form.Item
              name="description"
              style={{ flex: 1, minWidth: 200 }}
            >
              <Input id="spec-description" name="spec-description" placeholder="描述 (可选)" />
            </Form.Item>
            <Form.Item>
              <Button id="submit-spec-btn" name="submit-spec-btn" type="primary" htmlType="submit">
                {editingSpec ? '更新' : '添加'}
              </Button>
            </Form.Item>
          </Form>
        </Card>
      </div>

      <div className="section-card">
        <Card title="数据同步设置">
          <Space direction="vertical" style={{ width: '100%' }}>
            <Alert
              message={isOnline ? "网络连接正常" : "离线状态"}
              description={isOnline ? "可以进行数据同步和云端备份" : "仅可使用本地存储功能"}
              type={isOnline ? "success" : "warning"}
              showIcon
            />
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>自动同步</span>
              <Switch 
              id="auto-sync-switch"
              name="auto-sync-switch"
              checked={autoSync} 
              onChange={handleAutoSyncChange}
              disabled={!isOnline}
            />
            </div>
            
            {lastSyncTime && (
              <div style={{ color: '#666', fontSize: '12px' }}>
                上次同步时间: {lastSyncTime}
              </div>
            )}
            
            <Space>
              <Button 
                id="manual-sync-btn"
                name="manual-sync-btn"
                type="primary" 
                icon={<CloudSyncOutlined />}
                onClick={handleManualSync}
                loading={isSyncing}
                disabled={!isOnline}
              >
                手动同步
              </Button>
              <Button 
                id="restore-from-cloud-btn"
                name="restore-from-cloud-btn"
                icon={<CloudDownloadOutlined />}
                onClick={handleRestoreFromCloud}
                loading={isSyncing}
                disabled={!isOnline}
              >
                从云端恢复
              </Button>
              <Button 
                id="export-data-btn"
                name="export-data-btn"
                icon={<DatabaseOutlined />}
                onClick={handleExportData}
              >
                导出数据
              </Button>
              <Button 
                id="import-data-btn"
                name="import-data-btn"
                icon={<DatabaseOutlined />}
                onClick={handleImportData}
              >
                导入数据
              </Button>
            </Space>
            
            <div style={{ marginTop: 16, padding: '8px 12px', backgroundColor: '#f6f8fa', borderRadius: '4px', fontSize: '12px', color: '#666' }}>
              <strong>使用说明:</strong><br/>
              • 自动同步: 网络恢复时自动备份数据<br/>
              • 手动同步: 立即将本地数据上传到云端<br/>
              • 从云端恢复: 下载云端数据覆盖本地数据<br/>
              • 需要配置Firebase才能使用云存储功能
            </div>
          </Space>
        </Card>
      </div>

      <div className="section-card">
        <Card title="其他设置">
          <Form
            layout="vertical"
            onFinish={(values) => {
              saveShippingCost(parseFloat(values.defaultShippingCost), parseFloat(values.remoteShippingCost));
              message.success('设置保存成功！');
            }}
            initialValues={{ 
              defaultShippingCost: DataService.shipping.getDefaultCost(),
              remoteShippingCost: DataService.shipping.getRemoteCost()
            }}
          >
            <Form.Item
              label="默认运费成本（元）"
              name="defaultShippingCost"
              rules={[{ required: true, message: '请输入默认运费成本' }]}
            >
              <Input 
                id="default-shipping-cost"
                name="default-shipping-cost"
                type="number" 
                placeholder="请输入默认运费成本"
                step="0.01"
              />
            </Form.Item>
            <Form.Item
              label="偏远地区运费成本（元）"
              name="remoteShippingCost"
              rules={[{ required: true, message: '请输入偏远地区运费成本' }]}
            >
              <Input 
                id="remote-shipping-cost"
                name="remote-shipping-cost"
                type="number" 
                placeholder="请输入偏远地区运费成本"
                step="0.01"
              />
            </Form.Item>
            <Form.Item>
              <Space>
                <Button id="save-settings-btn" name="save-settings-btn" type="primary" htmlType="submit">
                  保存设置
                </Button>
                <Button 
                  id="check-migration-btn"
                  name="check-migration-btn"
                  icon={<DatabaseOutlined />}
                  onClick={checkMigrationData}
                >
                  检查迁移数据
                </Button>
              </Space>
            </Form.Item>
          </Form>
        </Card>
      </div>
    </div>
  );
};

export default Settings;