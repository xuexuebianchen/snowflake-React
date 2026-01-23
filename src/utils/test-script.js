// 简单的测试脚本，用于调试DataService.materials模块
import DataService from './DataService.js';

// 模拟localStorage
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: key => store[key] || null,
    setItem: (key, value) => store[key] = value,
    clear: () => store = {}
  };
})();

// 替换全局localStorage
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
  writable: true
});

// 测试数据
const validMaterial = {
  id: 'material_1',
  name: '奶油',
  type: '原材料',
  specification: '250g/盒',
  unit: '克',
  currentStock: 1000,
  safetyStock: 200,
  note: '优质奶油',
  isActive: true,
  createdAt: '2026-01-19T01:30:29.601Z',
  updatedAt: '2026-01-19T01:30:29.601Z'
};

// 运行测试
async function runTest() {
  console.log('=== 开始测试 ===');
  
  // 测试create方法
  console.log('\n1. 测试DataService.materials.create()方法:');
  const createResult = DataService.materials.create(validMaterial);
  console.log('create方法返回结果:', createResult);
  
  // 测试getAll方法
  console.log('\n2. 测试DataService.materials.getAll()方法:');
  const allMaterials = DataService.materials.getAll();
  console.log('getAll方法返回结果:', allMaterials);
  console.log('材料数量:', allMaterials.length);
  
  // 直接从localStorage获取数据
  console.log('\n3. 直接从localStorage获取数据:');
  const storedData = localStorage.getItem('materials');
  console.log('localStorage中的数据:', storedData);
  
  if (storedData) {
    const parsedData = JSON.parse(storedData);
    console.log('解析后的数据:', parsedData);
    console.log('解析后的数据数量:', parsedData.length);
  }
  
  console.log('\n=== 测试结束 ===');
}

// 运行测试
runTest();
