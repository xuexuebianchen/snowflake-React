import DataService from './DataService';
import validationUtils from './validationUtils';
import eventBus from './eventBus';
import ApiService from './apiService';

// 模拟localStorage，不进行额外的JSON解析，让storage对象自己处理JSON序列化和反序列化
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: jest.fn(key => store[key] || null),
    setItem: jest.fn((key, value) => store[key] = value),
    clear: jest.fn(() => store = {})
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
  writable: true
});

// 模拟依赖项
jest.mock('./validationUtils', () => ({
  validateOrder: jest.fn(() => ({ isValid: true, errors: [] })),
  validateTaste: jest.fn(() => ({ isValid: true, errors: [] })),
  validateSpecification: jest.fn(() => ({ isValid: true, errors: [] })),
  validateShippingCost: jest.fn(() => ({ isValid: true, errors: [] })),
  validateActivity: jest.fn(() => ({ isValid: true, errors: [] })),
  validateCustomer: jest.fn(() => ({ isValid: true, errors: [] })),
  isNotEmptyString: jest.fn((value) => typeof value === 'string' && value.trim().length > 0)
}));

jest.mock('./eventBus', () => ({
  publishDataChange: jest.fn()
}));

jest.mock('./apiService', () => ({
  configure: jest.fn(),
  getConfig: jest.fn(() => ({ enabled: false })),
  orders: {
    getAll: jest.fn(() => null),
    getById: jest.fn(() => null),
    create: jest.fn(() => null),
    update: jest.fn(() => null),
    delete: jest.fn(() => null)
  },
  tastes: {
    getAll: jest.fn(() => null),
    getById: jest.fn(() => null)
  }
}));

describe('DataService', () => {
  beforeEach(() => {
    // 清除localStorage
    localStorage.clear();
    
    // 重置所有模拟函数
    jest.clearAllMocks();
  });

  describe('orders', () => {
    const validOrder = {
      id: '1',
      customerName: '张三',
      specification: '200g',
      selectedTastes: [
        { id: 't1', name: '原味', cost: 0.03, weight: 100 },
        { id: 't2', name: '草莓味', cost: 0.04, weight: 100 }
      ],
      price: 25,
      totalCost: 15,
      profit: 10,
      profitRate: 40,
      isShipping: false,
      isFamilyBox: false,
      createdAt: new Date().toISOString(),
      totalWeight: 200
    };

    it('should create an order successfully', () => {
      const result = DataService.orders.create(validOrder);
      
      expect(result).toBe(true);
      expect(localStorage.setItem).toHaveBeenCalled();
      expect(validationUtils.validateOrder).toHaveBeenCalledWith(validOrder);
      expect(eventBus.publishDataChange).toHaveBeenCalledWith('orders', 'create', validOrder);
    });

    it('should return false when creating an invalid order', () => {
      // 模拟验证失败
      validationUtils.validateOrder.mockReturnValueOnce({ isValid: false, errors: ['无效的订单数据'] });
      
      const result = DataService.orders.create(validOrder);
      
      expect(result).toBe(false);
      expect(validationUtils.validateOrder).toHaveBeenCalledWith(validOrder);
      expect(eventBus.publishDataChange).not.toHaveBeenCalled();
    });

    it('should get all orders', () => {
      // 设置测试数据，使用JSON字符串格式
      localStorage.setItem('orders', JSON.stringify([validOrder]));
      
      const result = DataService.orders.getAll();
      
      expect(result).toEqual([validOrder]);
      expect(localStorage.getItem).toHaveBeenCalledWith('orders');
    });

    it('should get an order by id', () => {
      // 设置测试数据，使用JSON字符串格式
      localStorage.setItem('orders', JSON.stringify([validOrder]));
      
      const result = DataService.orders.getById('1');
      
      expect(result).toEqual(validOrder);
      
      // 测试不存在的id
      const resultNotFound = DataService.orders.getById('999');
      expect(resultNotFound).toBeNull();
    });

    it('should update an order successfully', () => {
      // 设置测试数据，使用JSON字符串格式
      localStorage.setItem('orders', JSON.stringify([validOrder]));
      
      const updatedOrder = { price: 30 };
      const result = DataService.orders.update('1', updatedOrder);
      
      expect(result).toBe(true);
      expect(localStorage.setItem).toHaveBeenCalled();
      expect(eventBus.publishDataChange).toHaveBeenCalled();
    });

    it('should return false when updating a non-existent order', () => {
      const updatedOrder = { price: 30 };
      const result = DataService.orders.update('999', updatedOrder);
      
      expect(result).toBe(false);
    });

    it('should delete an order successfully', () => {
      // 设置测试数据，使用JSON字符串格式
      localStorage.setItem('orders', JSON.stringify([validOrder]));
      
      const result = DataService.orders.delete('1');
      
      expect(result).toBe(true);
      expect(localStorage.setItem).toHaveBeenCalled();
      expect(eventBus.publishDataChange).toHaveBeenCalledWith('orders', 'delete', { id: '1' });
    });
  });

  describe('tastes', () => {
    const validTaste = {
      id: 't1',
      name: '原味',
      cost: 0.03,
      weight: 100
    };

    it('should create a taste successfully', () => {
      const result = DataService.tastes.create(validTaste);
      
      expect(result).toBe(true);
      expect(validationUtils.validateTaste).toHaveBeenCalledWith(validTaste);
      expect(localStorage.setItem).toHaveBeenCalled();
    });

    it('should get all tastes', () => {
      // 设置测试数据，使用JSON字符串格式
      localStorage.setItem('tastes', JSON.stringify([validTaste]));
      
      const result = DataService.tastes.getAll();
      
      expect(result).toEqual([validTaste]);
    });

    it('should get a taste by id', () => {
      // 设置测试数据，使用JSON字符串格式
      localStorage.setItem('tastes', JSON.stringify([validTaste]));
      
      const result = DataService.tastes.getById('t1');
      
      expect(result).toEqual(validTaste);
      
      // 测试不存在的id
      const resultNotFound = DataService.tastes.getById('t999');
      expect(resultNotFound).toBeNull();
    });

    it('should get a taste by name', () => {
      // 设置测试数据，使用JSON字符串格式
      localStorage.setItem('tastes', JSON.stringify([validTaste]));
      
      const result = DataService.tastes.getByName('原味');
      
      expect(result).toEqual(validTaste);
      
      // 测试不存在的名称
      const resultNotFound = DataService.tastes.getByName('不存在的口味');
      expect(resultNotFound).toBeNull();
    });

    it('should update a taste successfully', () => {
      // 设置测试数据，使用JSON字符串格式
      localStorage.setItem('tastes', JSON.stringify([validTaste]));
      
      const updatedTaste = { cost: 0.05 };
      const result = DataService.tastes.update('t1', updatedTaste);
      
      expect(result).toBe(true);
      expect(localStorage.setItem).toHaveBeenCalled();
    });

    it('should delete a taste successfully', () => {
      // 设置测试数据，使用JSON字符串格式
      localStorage.setItem('tastes', JSON.stringify([validTaste]));
      
      const result = DataService.tastes.delete('t1');
      
      expect(result).toBe(true);
      expect(localStorage.setItem).toHaveBeenCalled();
    });
  });

  describe('specifications', () => {
    it('should get all specifications with default values', () => {
      const result = DataService.specifications.getAll();
      
      expect(result).toEqual(['100g', '200g', '300g']);
    });

    it('should create a specification successfully', () => {
      // 设置初始数据
      localStorage.setItem('specifications', JSON.stringify(['100g', '200g', '300g']));
      
      const result = DataService.specifications.create('400g');
      
      expect(result).toBe(true);
      expect(localStorage.setItem).toHaveBeenCalled();
    });

    it('should delete a specification successfully', () => {
      // 设置测试数据
      localStorage.setItem('specifications', JSON.stringify(['100g', '200g', '300g']));
      
      const result = DataService.specifications.delete('200g');
      
      expect(result).toBe(true);
      expect(localStorage.setItem).toHaveBeenCalled();
    });
  });

  describe('shipping', () => {
    it('should get default shipping cost', () => {
      const result = DataService.shipping.getDefaultCost();
      
      expect(result).toBe(0);
      
      // 测试设置自定义运费
      localStorage.setItem('shippingCost', '0');
      const customResult = DataService.shipping.getDefaultCost();
      expect(customResult).toBe(0);
    });

    it('should save default shipping cost successfully', () => {
      const result = DataService.shipping.saveDefaultCost(15);
      
      expect(result).toBe(true);
      expect(validationUtils.validateShippingCost).toHaveBeenCalledWith(15);
      expect(localStorage.setItem).toHaveBeenCalled();
    });

    it('should return false when saving invalid shipping cost', () => {
      // 模拟验证失败
      validationUtils.validateShippingCost.mockReturnValueOnce({ isValid: false, errors: ['无效的运费'] });
      
      const result = DataService.shipping.saveDefaultCost(-10);
      
      expect(result).toBe(false);
      expect(validationUtils.validateShippingCost).toHaveBeenCalledWith(-10);
    });
  });

  // 定义全局测试数据
  const validMaterial = {
    id: 'material_1',
    name: '奶油',
    type: '原材料',
    unit: '克',
    currentStock: 1000,
    safetyStock: 200,
    specification: '250g/盒',
    note: '优质奶油',
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  const validStockChange = {
    id: 'stock_change_1',
    materialId: 'material_1',
    type: 'purchase',
    quantity: 500,
    beforeQuantity: 1000,
    afterQuantity: 1500,
    referenceId: 'purchase_1',
    note: '采购入库',
    createdAt: new Date().toISOString(),
    createdBy: '系统'
  };

  describe('materials', () => {
    // 在每个测试用例前清除localStorage
    beforeEach(() => {
      localStorage.clear();
    });



    it('should create a material successfully', () => {
      const result = DataService.materials.create(validMaterial);
      
      expect(result).toBe(true);
      expect(localStorage.setItem).toHaveBeenCalled();
    });

    it('should return false when creating a material with duplicate name', () => {
      // 使用DataService.materials.create()方法设置测试数据
      DataService.materials.create(validMaterial);
      
      const duplicateMaterial = { ...validMaterial, id: 'material_2' };
      const result = DataService.materials.create(duplicateMaterial);
      
      expect(result).toBe(false);
    });

    it('should get all materials', () => {
      // 使用DataService.materials.create()方法设置测试数据
      DataService.materials.create(validMaterial);
      
      const result = DataService.materials.getAll();
      
      expect(result).toEqual([validMaterial]);
      expect(localStorage.getItem).toHaveBeenCalledWith('materials');
    });

    it('should get a material by id', () => {
      // 使用DataService.materials.create()方法设置测试数据
      DataService.materials.create(validMaterial);
      
      const result = DataService.materials.getById('material_1');
      
      expect(result).toEqual(validMaterial);
      
      // 测试不存在的id
      const resultNotFound = DataService.materials.getById('material_999');
      expect(resultNotFound).toBeNull();
    });

    it('should get a material by name', () => {
      // 使用DataService.materials.create()方法设置测试数据
      DataService.materials.create(validMaterial);
      
      const result = DataService.materials.getByName('奶油');
      
      expect(result).toEqual(validMaterial);
      
      // 测试不存在的名称
      const resultNotFound = DataService.materials.getByName('不存在的原材料');
      expect(resultNotFound).toBeNull();
    });

    it('should update a material successfully', () => {
      // 使用DataService.materials.create()方法设置测试数据
      DataService.materials.create(validMaterial);
      
      const updatedMaterial = { currentStock: 1500, safetyStock: 300 };
      const result = DataService.materials.update('material_1', updatedMaterial);
      
      expect(result).toBe(true);
      expect(localStorage.setItem).toHaveBeenCalled();
    });

    it('should return false when updating a non-existent material', () => {
      const updatedMaterial = { currentStock: 1500 };
      const result = DataService.materials.update('material_999', updatedMaterial);
      
      expect(result).toBe(false);
    });

    it('should delete a material successfully', () => {
      // 使用DataService.materials.create()方法设置测试数据
      DataService.materials.create(validMaterial);
      
      const result = DataService.materials.delete('material_1');
      
      expect(result).toBe(true);
      expect(localStorage.setItem).toHaveBeenCalled();
    });

    it('should perform stock in operation successfully', () => {
      // 使用DataService.materials.create()方法设置测试数据
      DataService.materials.create(validMaterial);
      
      const result = DataService.materials.stockIn('material_1', 500, 'purchase_1', '采购入库', '系统');
      
      expect(result).toBe(true);
      expect(localStorage.setItem).toHaveBeenCalled();
    });

    it('should perform stock out operation successfully', () => {
      // 使用DataService.materials.create()方法设置测试数据
      DataService.materials.create(validMaterial);
      
      const result = DataService.materials.stockOut('material_1', 200, 'production_1', '生产消耗', '系统');
      
      expect(result).toBe(true);
      expect(localStorage.setItem).toHaveBeenCalled();
    });

    it('should return false when stock out quantity exceeds current stock', () => {
      // 使用DataService.materials.create()方法设置测试数据
      const lowStockMaterial = { ...validMaterial, currentStock: 100 };
      DataService.materials.create(lowStockMaterial);
      
      const result = DataService.materials.stockOut('material_1', 200, 'production_1', '生产消耗', '系统');
      
      expect(result).toBe(false);
    });

    it('should get stock alerts', () => {
      // 使用DataService.materials.create()方法设置测试数据
      const lowStockMaterial = { ...validMaterial, currentStock: 100, safetyStock: 200 };
      const normalMaterial = { ...validMaterial, id: 'material_2', currentStock: 500, safetyStock: 200 };
      DataService.materials.create(lowStockMaterial);
      DataService.materials.create(normalMaterial);
      
      const result = DataService.materials.getStockAlerts();
      
      expect(result).toEqual([lowStockMaterial]);
      expect(result.length).toBe(1);
    });
  });

  describe('materialStockChanges', () => {
    // 在每个测试用例前清除localStorage
    beforeEach(() => {
      localStorage.clear();
    });

    it('should create a stock change record successfully', () => {
      const result = DataService.materialStockChanges.create(validStockChange);
      
      expect(result).toBe(true);
      expect(localStorage.setItem).toHaveBeenCalled();
    });

    it('should get all stock changes', () => {
      // 使用DataService.materials.create()和DataService.materials.stockIn()方法设置测试数据
      DataService.materials.create(validMaterial);
      DataService.materials.stockIn('material_1', 500, 'purchase_1', '采购入库', '系统');
      
      const result = DataService.materialStockChanges.getAll();
      
      expect(result.length).toBe(1);
      expect(localStorage.getItem).toHaveBeenCalledWith('materialStockChanges');
    });

    it('should get stock changes by material id', () => {
      // 使用DataService.materials.create()和DataService.materials.stockIn()方法设置测试数据
      DataService.materials.create(validMaterial);
      DataService.materials.stockIn('material_1', 500, 'purchase_1', '采购入库', '系统');
      
      const result = DataService.materialStockChanges.getByMaterialId('material_1');
      
      expect(result.length).toBe(1);
    });

    it('should get stock changes by reference id', () => {
      // 使用DataService.materials.create()和DataService.materials.stockIn()方法设置测试数据
      DataService.materials.create(validMaterial);
      DataService.materials.stockIn('material_1', 500, 'purchase_1', '采购入库', '系统');
      
      const result = DataService.materialStockChanges.getByReferenceId('purchase_1');
      
      expect(result.length).toBe(1);
    });
  });
});