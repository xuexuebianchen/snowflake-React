// 检查本地存储中的材料数据
const fs = require('fs');
const path = require('path');

// 模拟localStorage
const localStorage = {
  data: {},
  getItem(key) {
    return this.data[key] || null;
  },
  setItem(key, value) {
    this.data[key] = value;
  },
  clear() {
    this.data = {};
  }
};

// 加载dataService.js中的storage和DataService
const dataServicePath = path.join(__dirname, 'src', 'utils', 'dataService.js');
const dataServiceContent = fs.readFileSync(dataServicePath, 'utf8');

// 执行dataService.js代码
const vm = require('vm');
const context = {
  localStorage,
  console: {
    log: console.log,
    error: console.error
  }
};

vm.createContext(context);
vm.runInContext(dataServiceContent, context);

// 检查材料数据
const materials = context.storage.get('materials', []);
console.log('Materials in local storage:', materials);

// 检查每个材料的unitPrice字段
console.log('\nChecking unitPrice for each material:');
materials.forEach(material => {
  console.log(`${material.name}: unitPrice = ${material.unitPrice || 'undefined'}`);
});

// 检查配方数据
const recipes = context.storage.get('recipes', []);
console.log('\nRecipes in local storage:', recipes.length, 'recipes');

// 检查第一个配方的材料
if (recipes.length > 0) {
  console.log('\nFirst recipe ingredients:', recipes[0].ingredients);
}
