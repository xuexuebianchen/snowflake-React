import React, { useState, useMemo, useEffect } from 'react';
import { Card, Form, Input, InputNumber, Button, Table, Space, Modal, Typography, Divider, message, Select, Tabs, Row, Col } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SaveOutlined, InfoCircleOutlined } from '@ant-design/icons';
import { useAppContext } from '../contexts/AppContext';

const { Title, Text } = Typography;
const { Option } = Select;

const RecipeManagement = () => {
  const [form] = Form.useForm();
  const [editingRecipe, setEditingRecipe] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedIngredients, setSelectedIngredients] = useState([]);
  const [activeTab, setActiveTab] = useState('recipes');
  const [costDetailsVisible, setCostDetailsVisible] = useState(false);
  const [selectedRecipeForCost, setSelectedRecipeForCost] = useState(null);
  const [tasteStock, setTasteStock] = useState({});
  const [addStockModalVisible, setAddStockModalVisible] = useState(false);
  const [currentTaste, setCurrentTaste] = useState('');
  const [addStockAmount, setAddStockAmount] = useState(0);
  
  // 使用AppContext获取数据和操作方法
  const { 
    recipes, 
    materials, 
    tastes, 
    addRecipe, 
    updateRecipe, 
    deleteRecipe,
    addTaste, 
    updateTaste
  } = useAppContext();

  // 从本地存储加载口味库存数据
  useEffect(() => {
    try {
      const savedTasteStock = localStorage.getItem('tasteStock');
      if (savedTasteStock) {
        setTasteStock(JSON.parse(savedTasteStock));
      }
    } catch (error) {
      console.error('加载口味库存失败:', error);
    }
  }, []);

  // 监听口味变化，同步更新口味库存的键名
  useEffect(() => {
    // 检查是否有口味名称变化的情况
    const savedTasteStock = localStorage.getItem('tasteStock');
    if (!savedTasteStock || tastes.length === 0) return;

    try {
      const currentStock = JSON.parse(savedTasteStock);
      const currentStockKeys = Object.keys(currentStock);
      const currentTasteNames = tastes.map(t => t.name);
      
      // 检查是否有旧的口味名称不在当前口味列表中
      const hasChanges = currentStockKeys.some(key => !currentTasteNames.includes(key));
      
      if (hasChanges) {
        // 尝试从 dataService 中获取口味更新历史
        // 这里我们需要一个更智能的方式来映射旧名称到新名称
        // 暂时我们保留所有库存数据，不删除任何条目
        // 只有当用户手动清空时才删除
        
        // 更新 state
        setTasteStock(currentStock);
      }
    } catch (error) {
      console.error('同步口味库存失败:', error);
    }
  }, [tastes]);
  
  // 计算材料单价映射
  const materialPrices = useMemo(() => {
    const prices = {};
    materials.forEach(material => {
      // 优先使用unitPrice字段，如果没有则使用cost字段
      if ((material.unitPrice && material.unitPrice > 0) || (material.cost && material.cost > 0)) {
        prices[material.name] = material.unitPrice || material.cost;
      } else {
        prices[material.name] = 0;
      }
    });
    return prices;
  }, [materials]);
  
  // 计算每个配方的成本
  const recipeCosts = useMemo(() => {
    return recipes.map(recipe => {
      let totalCost = 0;
      
      recipe.ingredients.forEach(ingredient => {
        const materialPrice = materialPrices[ingredient.material] || 0;
        totalCost += materialPrice * ingredient.amount;
      });
      
      const costPerGram = recipe.totalWeight > 0 ? totalCost / recipe.totalWeight : 0;
      
      return {
        ...recipe,
        totalCost,
        costPerGram
      };
    });
  }, [recipes, materialPrices]);
  
  // 计算全口味平均成本
  const averageCost = useMemo(() => {
    if (recipeCosts.length === 0) {
      return {
        totalWeight: 0,
        totalCost: 0,
        costPerGram: 0
      };
    }
    
    const totalWeightSum = recipeCosts.reduce((sum, recipe) => sum + (recipe.totalWeight || 0), 0);
    const totalCostSum = recipeCosts.reduce((sum, recipe) => sum + (recipe.totalCost || 0), 0);
    const totalCostPerGramSum = recipeCosts.reduce((sum, recipe) => sum + (recipe.costPerGram || 0), 0);
    
    return {
      totalWeight: totalWeightSum / recipeCosts.length,
      totalCost: totalCostSum / recipeCosts.length,
      costPerGram: totalCostPerGramSum / recipeCosts.length
    };
  }, [recipeCosts]);
  
  // 保存成本到系统设置
  const saveCostToSettings = (recipeName, costPerGram) => {
    // 查找匹配的口味
    const existingTaste = tastes.find(t => t.name === recipeName);
    
    const costData = {
      name: recipeName,
      cost: costPerGram
    };
    
    try {
      if (existingTaste) {
        // 如果口味存在，更新
        updateTaste(existingTaste.id, costData);
        message.success(`已成功将"${recipeName}"口味的成本更新为${costPerGram.toFixed(3)}元/克！`);
      } else {
        // 如果口味不存在，创建
        addTaste(costData);
        message.success(`已成功添加"${recipeName}"口味到系统设置！`);
      }
    } catch (error) {
      message.error('保存失败：' + error.message);
    }
  };
  
  // 显示成本计算详情
  const showCostCalculationDetails = (recipe) => {
    setSelectedRecipeForCost(recipe);
    setCostDetailsVisible(true);
  };

  const handleSubmit = async (values) => {
    // 转换材料名称为材料ID或保持原样
    const ingredients = values.ingredients.map(ing => ({
      material: ing.material,
      amount: ing.amount
    }));

    const recipeData = {
      ...values,
      ingredients,
      id: editingRecipe?.id || `recipe_${Date.now()}`,
      createdAt: editingRecipe?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    try {
      if (editingRecipe) {
        await updateRecipe(recipeData.id, recipeData);
        message.success('配方更新成功！');
      } else {
        await addRecipe(recipeData);
        message.success('配方添加成功！');
      }
      
      setIsModalVisible(false);
      setEditingRecipe(null);
      setSelectedIngredients([]);
      form.resetFields();
    } catch (error) {
      message.error('操作失败，请重试！');
    }
  };

  const handleEdit = (recipe) => {
    setEditingRecipe(recipe);
    setSelectedIngredients(recipe.ingredients);
    form.setFieldsValue({
      ...recipe,
      ingredients: recipe.ingredients
    });
    setIsModalVisible(true);
  };

  const handleDelete = (id) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除这个配方吗？',
      onOk: async () => {
        try {
          await deleteRecipe(id);
          message.success('配方删除成功！');
        } catch (error) {
          message.error('删除失败，请重试！');
        }
      }
    });
  };

  const handleAddIngredient = () => {
    setSelectedIngredients([...selectedIngredients, { material: '', amount: 0 }]);
    form.setFieldsValue({ ingredients: [...selectedIngredients, { material: '', amount: 0 }] });
  };

  const handleRemoveIngredient = (index) => {
    const newIngredients = [...selectedIngredients];
    newIngredients.splice(index, 1);
    setSelectedIngredients(newIngredients);
    form.setFieldsValue({ ingredients: newIngredients });
  };

  const handleIngredientChange = (index, field, value) => {
    const newIngredients = [...selectedIngredients];
    newIngredients[index] = { ...newIngredients[index], [field]: value };
    setSelectedIngredients(newIngredients);
    form.setFieldsValue({ ingredients: newIngredients });
  };

  // 计算配方总重量
  const calculateTotalWeight = (ingredients) => {
    if (!ingredients || !Array.isArray(ingredients)) return 0;
    return ingredients.reduce((sum, ing) => sum + (ing.amount || 0), 0);
  };

  // 口味库存管理方法
  const handleTasteStockChange = (tasteName, value) => {
    setTasteStock(prev => ({
      ...prev,
      [tasteName]: parseFloat(value) || 0
    }));
  };

  // 自动保存口味库存
  const autoSaveTasteStock = () => {
    try {
      // 确保所有库存值都是数字
      const validatedStock = Object.entries(tasteStock).reduce((acc, [key, value]) => {
        acc[key] = parseFloat(value) || 0;
        return acc;
      }, {});
      
      // 将口味库存数据存储到本地存储
      localStorage.setItem('tasteStock', JSON.stringify(validatedStock));
      message.success('口味库存已自动保存');
    } catch (error) {
      console.error('自动保存口味库存失败:', error);
      message.error('自动保存口味库存失败，请重试');
    }
  };

  // 保存口味库存
  const saveTasteStock = () => {
    try {
      // 确保所有库存值都是数字
      const validatedStock = Object.entries(tasteStock).reduce((acc, [key, value]) => {
        acc[key] = parseFloat(value) || 0;
        return acc;
      }, {});
      
      // 将口味库存数据存储到本地存储
      localStorage.setItem('tasteStock', JSON.stringify(validatedStock));
      message.success('口味库存保存成功');
    } catch (error) {
      console.error('保存口味库存失败:', error);
      message.error('口味库存保存失败，请重试');
    }
  };

  // 清空口味库存
  const clearTasteStock = () => {
    setTasteStock({});
  };

  // 打开增加库存模态框
  const openAddStockModal = (tasteName) => {
    setCurrentTaste(tasteName);
    setAddStockAmount(0);
    setAddStockModalVisible(true);
  };

  // 确认增加库存
  const confirmAddStock = () => {
    const amount = parseFloat(addStockAmount) || 0;
    if (amount <= 0) {
      message.error('请输入大于0的数值');
      return;
    }
    
    setTasteStock(prev => {
      const currentStock = prev[currentTaste] || 0;
      const newStock = currentStock + amount;
      const updatedStock = {
        ...prev,
        [currentTaste]: newStock
      };
      
      // 立即保存更新后的库存
      try {
        localStorage.setItem('tasteStock', JSON.stringify(updatedStock));
        message.success('口味库存已自动保存');
      } catch (error) {
        console.error('自动保存口味库存失败:', error);
        message.error('自动保存口味库存失败，请重试');
      }
      
      return updatedStock;
    });
    
    setAddStockModalVisible(false);
    message.success(`已成功为${currentTaste}增加${amount}克库存`);
  };

  const tableColumns = [
    {
      title: '配方名称',
      dataIndex: 'name',
      key: 'name',
      ellipsis: true
    },
    {
      title: '材料数量',
      dataIndex: 'ingredients',
      key: 'ingredientCount',
      render: (ingredients) => ingredients?.length || 0
    },
    {
      title: '总重量(g)',
      dataIndex: 'totalWeight',
      key: 'totalWeight',
      render: (weight) => weight || 0
    },
    {
      title: '总成本(元)',
      dataIndex: 'totalCost',
      key: 'totalCost',
      render: (cost) => `¥${(cost || 0).toFixed(2)}`
    },
    {
      title: '成本(元/g)',
      dataIndex: 'costPerGram',
      key: 'costPerGram',
      render: (cost) => `¥${(cost || 0).toFixed(4)}`
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => new Date(date).toLocaleString()
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          <Button type="primary" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
            编辑
          </Button>
          <Button danger icon={<DeleteOutlined />} onClick={() => handleDelete(record.id)}>
            删除
          </Button>
        </Space>
      )
    }
  ];
  
  // 成本计算表格列
  const costTableColumns = [
    {
      title: '配方名称',
      dataIndex: 'name',
      key: 'name',
      ellipsis: true
    },
    {
      title: '配方总重量(g)',
      dataIndex: 'totalWeight',
      key: 'totalWeight',
      render: (weight) => weight?.toFixed(1) || 0
    },
    {
      title: '成本(元)',
      dataIndex: 'totalCost',
      key: 'totalCost',
      render: (cost) => `¥${(cost || 0).toFixed(2)}`
    },
    {
      title: '成本(元/g)',
      dataIndex: 'costPerGram',
      key: 'costPerGram',
      render: (cost) => `¥${(cost || 0).toFixed(4)}`
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          <Button 
            type="primary" 
            icon={<SaveOutlined />} 
            size="small"
            onClick={() => saveCostToSettings(record.name, record.costPerGram)}
          >
            保存到系统设置
          </Button>
          <Button 
            icon={<InfoCircleOutlined />} 
            size="small"
            onClick={() => showCostCalculationDetails(record)}
          >
            计算成本方式
          </Button>
        </Space>
      )
    }
  ];

  return (
    <div>
      <Title level={2}>配方管理</Title>
      <Tabs activeKey={activeTab} onChange={setActiveTab}>
        <Tabs.TabPane tab="配方管理" key="recipes">
          {/* 配方管理中不允许手动添加配方，配方直接从基础设置中获取 */}

          <Card>
            <Table
              columns={tableColumns}
              dataSource={recipeCosts}
              rowKey="id"
              pagination={{ pageSize: 10 }}
              style={{ marginBottom: 24 }}
            />
          </Card>
        </Tabs.TabPane>
        
        <Tabs.TabPane tab="成本计算" key="costs">
          <Card>
            <Table
              columns={costTableColumns}
              dataSource={recipeCosts}
              rowKey="id"
              pagination={{ pageSize: 10 }}
              style={{ marginBottom: 24 }}
            />
            
            {/* 全口味平均成本行 */}
            {recipeCosts.length > 0 && (
              <Card type="inner" style={{ marginTop: 16, background: '#f0f8ff' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                  <div>
                    <strong>全口味平均成本</strong>
                  </div>
                  <div style={{ display: 'flex', gap: 24 }}>
                    <div>
                      <Text type="secondary">平均重量:</Text>
                      <br />
                      <Text strong>{averageCost.totalWeight.toFixed(1)}g</Text>
                    </div>
                    <div>
                      <Text type="secondary">平均总成本:</Text>
                      <br />
                      <Text strong>¥{averageCost.totalCost.toFixed(2)}</Text>
                    </div>
                    <div>
                      <Text type="secondary">平均成本/克:</Text>
                      <br />
                      <Text strong>¥{averageCost.costPerGram.toFixed(4)}</Text>
                    </div>
                  </div>
                  <div>
                    <Button 
                      type="primary" 
                      icon={<SaveOutlined />}
                      onClick={() => saveCostToSettings('全口味平均成本', averageCost.costPerGram)}
                    >
                      保存到系统设置
                    </Button>
                  </div>
                </div>
              </Card>
            )}
          </Card>
        </Tabs.TabPane>
        
        <Tabs.TabPane tab="口味库存" key="taste-stock">
          <Card>
            <div>
              <div style={{ marginBottom: 16 }}>
                <h4>口味现有库存</h4>
                <p style={{ color: '#666', fontSize: 14, marginBottom: 10 }}>
                  输入每种口味的现有克数，用于生产计划计算
                </p>
              </div>
              
              <Row gutter={[16, 16]}>
                {tastes.map(taste => (
                  <Col xs={24} sm={12} md={8} lg={6} key={taste.id}>
                    <Space direction="vertical" style={{ width: '100%' }}>
                      <div>{taste.name}</div>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <Input 
                          type="number" 
                          placeholder="输入现有克数"
                          value={tasteStock[taste.name] || ''}
                          onChange={(e) => handleTasteStockChange(taste.name, e.target.value)}
                          onBlur={autoSaveTasteStock}
                          style={{ textAlign: 'center', flex: 1 }}
                        />
                        <Button 
                          type="primary" 
                          icon={<PlusOutlined />} 
                          onClick={() => openAddStockModal(taste.name)}
                          style={{ marginLeft: 8 }}
                        />
                      </div>
                    </Space>
                  </Col>
                ))}
              </Row>
              
              <Divider />
              
              <Space>
                <Button type="primary" onClick={saveTasteStock}>保存库存</Button>
                <Button onClick={clearTasteStock}>清空</Button>
              </Space>
            </div>
          </Card>
        </Tabs.TabPane>
      </Tabs>

      <Modal
        title={editingRecipe ? '编辑配方' : '添加配方'}
        open={isModalVisible}
        onCancel={() => {
          setIsModalVisible(false);
          setEditingRecipe(null);
          setSelectedIngredients([]);
          form.resetFields();
        }}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Form.Item
            name="name"
            label="配方名称"
            rules={[{ required: true, message: '请输入配方名称' }]}
          >
            <Input placeholder="请输入配方名称" />
          </Form.Item>

          <Divider>材料列表</Divider>
          
          {selectedIngredients.map((ingredient, index) => (
            <div key={index} style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginBottom: 12 }}>
              <Form.Item
                name={['ingredients', index, 'material']}
                label={`材料 ${index + 1}`}
                rules={[{ required: true, message: '请选择材料' }]}
                style={{ marginBottom: 0, flex: 2 }}
              >
                <Select
                  placeholder="请选择材料"
                  onChange={(value) => handleIngredientChange(index, 'material', value)}
                >
                  {materials.map(material => (
                    <Option key={material.id} value={material.name}>
                      {material.name}
                    </Option>
                  ))}
                </Select>
              </Form.Item>

              <Form.Item
                name={['ingredients', index, 'amount']}
                label="用量(g)"
                rules={[{ required: true, message: '请输入用量' }, { type: 'number', min: 0.1 }]}
                style={{ marginBottom: 0, flex: 1 }}
              >
                <InputNumber
                  placeholder="用量"
                  style={{ width: '100%' }}
                  onChange={(value) => handleIngredientChange(index, 'amount', value)}
                />
              </Form.Item>

              <Button
                danger
                icon={<DeleteOutlined />}
                onClick={() => handleRemoveIngredient(index)}
                style={{ marginBottom: 0 }}
                disabled={selectedIngredients.length <= 1}
              />
            </div>
          ))}

          <Button
            type="dashed"
            onClick={handleAddIngredient}
            block
            style={{ marginBottom: 16 }}
          >
            <PlusOutlined /> 添加材料
          </Button>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Text strong>总重量：{calculateTotalWeight(selectedIngredients)}g</Text>
          </div>

          <Form.Item style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button onClick={() => {
              setIsModalVisible(false);
              setEditingRecipe(null);
              setSelectedIngredients([]);
              form.resetFields();
            }}>
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              {editingRecipe ? '更新配方' : '添加配方'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
      
      {/* 成本计算详情模态框 */}
      <Modal
        title={<span style={{ color: '#ffd89b' }}>成本计算详情</span>}
        open={costDetailsVisible}
        onCancel={() => {
          setCostDetailsVisible(false);
          setSelectedRecipeForCost(null);
        }}
        footer={null}
        width={800}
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
        style={{
          top: 20
        }}
      >
        {selectedRecipeForCost && (
          <div>
            <div style={{ marginBottom: 24 }}>
              <h4 style={{ color: '#ffd89b', fontSize: '20px', fontWeight: '600', marginBottom: '16px' }}>
                {selectedRecipeForCost.name}
              </h4>
              <div style={{ display: 'flex', gap: 24, marginTop: 12 }}>
                <div style={{ 
                  flex: 1, 
                  background: 'rgba(42, 53, 85, 0.6)', 
                  padding: '16px', 
                  borderRadius: '8px',
                  border: '1px solid rgba(255, 216, 155, 0.3)'
                }}>
                  <Text style={{ color: '#d1d5db', fontSize: '14px', display: 'block', marginBottom: '8px' }}>总重量</Text>
                  <Text strong style={{ color: '#ffd89b', fontSize: '18px' }}>{selectedRecipeForCost.totalWeight.toFixed(1)}g</Text>
                </div>
                <div style={{ 
                  flex: 1, 
                  background: 'rgba(42, 53, 85, 0.6)', 
                  padding: '16px', 
                  borderRadius: '8px',
                  border: '1px solid rgba(24, 144, 255, 0.4)'
                }}>
                  <Text style={{ color: '#d1d5db', fontSize: '14px', display: 'block', marginBottom: '8px' }}>总成本</Text>
                  <Text strong style={{ color: '#69c0ff', fontSize: '18px' }}>¥{selectedRecipeForCost.totalCost.toFixed(2)}</Text>
                </div>
                <div style={{ 
                  flex: 1, 
                  background: 'rgba(42, 53, 85, 0.6)', 
                  padding: '16px', 
                  borderRadius: '8px',
                  border: '1px solid rgba(82, 196, 26, 0.4)'
                }}>
                  <Text style={{ color: '#d1d5db', fontSize: '14px', display: 'block', marginBottom: '8px' }}>成本/克</Text>
                  <Text strong style={{ color: '#95de64', fontSize: '18px' }}>¥{selectedRecipeForCost.costPerGram.toFixed(4)}</Text>
                </div>
              </div>
            </div>
            
            <Divider style={{ 
              borderColor: 'rgba(255, 216, 155, 0.3)', 
              margin: '24px 0' 
            }}>
              <span style={{ color: '#ffd89b', fontWeight: '600', fontSize: '16px' }}>材料成本明细</span>
            </Divider>
            
            <Table
              columns={[
                {
                  title: '材料名称',
                  dataIndex: 'material',
                  key: 'material',
                  render: (text) => <span style={{ color: '#ffd89b', fontWeight: '600' }}>{text}</span>
                },
                {
                  title: '用量(g)',
                  dataIndex: 'amount',
                  key: 'amount',
                  render: (amount) => <span style={{ color: '#95de64', fontWeight: '600' }}>{amount.toFixed(1)}</span>
                },
                {
                  title: '单价(元/g)',
                  dataIndex: 'unitPrice',
                  key: 'unitPrice',
                  render: (price) => <span style={{ color: '#ffc53d', fontWeight: '600' }}>¥{price.toFixed(4)}</span>
                },
                {
                  title: '成本(元)',
                  dataIndex: 'cost',
                  key: 'cost',
                  render: (cost) => <span style={{ color: '#ff7875', fontWeight: '600' }}>¥{cost.toFixed(2)}</span>
                }
              ]}
              dataSource={selectedRecipeForCost.ingredients.map(ing => ({
                ...ing,
                unitPrice: materialPrices[ing.material] || 0,
                cost: (materialPrices[ing.material] || 0) * ing.amount
              }))}
              rowKey="material"
              pagination={false}
              size="middle"
              style={{ marginBottom: '24px' }}
            />
            
            <Divider style={{ 
              borderColor: 'rgba(255, 216, 155, 0.3)', 
              margin: '24px 0' 
            }}>
              <span style={{ color: '#ffd89b', fontWeight: '600', fontSize: '16px' }}>计算方式</span>
            </Divider>
            <div style={{ 
              background: 'linear-gradient(135deg, rgba(42, 53, 85, 0.8) 0%, rgba(26, 31, 58, 0.8) 100%)', 
              padding: 20, 
              borderRadius: 12, 
              fontSize: 14, 
              lineHeight: 1.8,
              border: '2px solid rgba(255, 216, 155, 0.3)',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)'
            }}>
              <p style={{ 
                fontWeight: 'bold', 
                color: '#ffd89b', 
                fontSize: '15px',
                marginBottom: '12px',
                borderBottom: '2px solid rgba(255, 216, 155, 0.5)',
                paddingBottom: '8px'
              }}>总成本计算:</p>
              <ul style={{ 
                listStyle: 'none', 
                padding: 0, 
                margin: '0 0 16px 0' 
              }}>
                {selectedRecipeForCost.ingredients.map((ing, index) => {
                  const unitPrice = materialPrices[ing.material] || 0;
                  const cost = unitPrice * ing.amount;
                  return (
                    <li key={index} style={{ 
                      color: '#f8f9fa', 
                      marginBottom: '8px',
                      padding: '10px 14px',
                      background: 'rgba(42, 53, 85, 0.6)',
                      borderRadius: '8px',
                      borderLeft: '4px solid rgba(255, 216, 155, 0.6)',
                      transition: 'all 0.3s ease'
                    }}>
                      <span style={{ fontWeight: '600', color: '#ffd89b' }}>{ing.material}</span>
                      {' × '}
                      <span style={{ color: '#95de64', fontWeight: '600' }}>{ing.amount.toFixed(1)}g</span>
                      {' × '}
                      <span style={{ color: '#ffc53d', fontWeight: '600' }}>¥{unitPrice.toFixed(4)}/g</span>
                      {' = '}
                      <span style={{ fontWeight: 'bold', color: '#ff7875', fontSize: '15px' }}>¥{cost.toFixed(2)}</span>
                    </li>
                  );
                })}
              </ul>
              <div style={{ 
                background: 'rgba(24, 144, 255, 0.15)', 
                padding: '14px 18px', 
                borderRadius: '10px',
                border: '2px solid rgba(24, 144, 255, 0.4)',
                marginBottom: '12px',
                boxShadow: '0 2px 8px rgba(24, 144, 255, 0.2)'
              }}>
                <p style={{ 
                  marginTop: 0, 
                  marginBottom: 0,
                  fontWeight: 'bold', 
                  color: '#f8f9fa',
                  fontSize: '15px'
                }}>
                  总成本 = {selectedRecipeForCost.ingredients.map((ing, index) => {
                    const unitPrice = materialPrices[ing.material] || 0;
                    const cost = unitPrice * ing.amount;
                    return `¥${cost.toFixed(2)}`;
                  }).join(' + ')} = <span style={{ color: '#69c0ff', fontSize: '20px', fontWeight: '800' }}>¥{selectedRecipeForCost.totalCost.toFixed(2)}</span>
                </p>
              </div>
              <div style={{ 
                background: 'rgba(82, 196, 26, 0.15)', 
                padding: '14px 18px', 
                borderRadius: '10px',
                border: '2px solid rgba(82, 196, 26, 0.4)',
                boxShadow: '0 2px 8px rgba(82, 196, 26, 0.2)'
              }}>
                <p style={{ 
                  marginTop: 0, 
                  marginBottom: 0,
                  fontWeight: 'bold', 
                  color: '#f8f9fa',
                  fontSize: '15px'
                }}>
                  成本/克 = 总成本 ÷ 总重量 = ¥{selectedRecipeForCost.totalCost.toFixed(2)} ÷ {selectedRecipeForCost.totalWeight.toFixed(1)}g = <span style={{ color: '#95de64', fontSize: '20px', fontWeight: '800' }}>¥{selectedRecipeForCost.costPerGram.toFixed(4)}/g</span>
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>
      
      {/* 增加库存模态框 */}
      <Modal
        title={`为 ${currentTaste} 增加库存`}
        open={addStockModalVisible}
        onCancel={() => setAddStockModalVisible(false)}
        footer={[
          <Button key="cancel" onClick={() => setAddStockModalVisible(false)}>
            取消
          </Button>,
          <Button key="confirm" type="primary" onClick={confirmAddStock}>
            确认
          </Button>
        ]}
        width={400}
      >
        <div style={{ marginTop: 16 }}>
          <p style={{ marginBottom: 16 }}>请输入要增加的克数：</p>
          <InputNumber
            min={0.1}
            step={0.1}
            precision={1}
            value={addStockAmount}
            onChange={(value) => setAddStockAmount(value)}
            style={{ width: '100%' }}
            placeholder="输入增加的克数"
          />
          <div style={{ marginTop: 16, color: '#666', fontSize: 14 }}>
            <p>当前库存：{tasteStock[currentTaste] || 0} 克</p>
            <p>增加后库存：{tasteStock[currentTaste] ? (tasteStock[currentTaste] + addStockAmount) : addStockAmount} 克</p>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default RecipeManagement;