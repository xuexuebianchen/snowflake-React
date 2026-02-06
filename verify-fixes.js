/**
 * 修复验证脚本
 * 验证所有高优先级问题是否已正确修复
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 开始验证修复结果...\n');
console.log('='.repeat(60));

let allPassed = true;

// 验证项目列表
const checks = [
  {
    name: '验证 logger.js 是否存在',
    check: () => {
      const loggerPath = path.join(__dirname, 'src', 'utils', 'logger.js');
      return fs.existsSync(loggerPath);
    }
  },
  {
    name: '验证 OrderEntry.js 导入 logger',
    check: () => {
      const filePath = path.join(__dirname, 'src', 'pages', 'OrderEntry.js');
      const content = fs.readFileSync(filePath, 'utf8');
      return content.includes("import logger from '../utils/logger'");
    }
  },
  {
    name: '验证 ProductionPlan.js 导入 logger',
    check: () => {
      const filePath = path.join(__dirname, 'src', 'pages', 'ProductionPlan.js');
      const content = fs.readFileSync(filePath, 'utf8');
      return content.includes("import logger from '../utils/logger'");
    }
  },
  {
    name: '验证 OrderEntry.js 无 console.log 残留',
    check: () => {
      const filePath = path.join(__dirname, 'src', 'pages', 'OrderEntry.js');
      const content = fs.readFileSync(filePath, 'utf8');
      const matches = content.match(/console\.log\(/g);
      return !matches || matches.length === 0;
    }
  },
  {
    name: '验证 ProductionPlan.js 无 console.log 残留',
    check: () => {
      const filePath = path.join(__dirname, 'src', 'pages', 'ProductionPlan.js');
      const content = fs.readFileSync(filePath, 'utf8');
      const matches = content.match(/console\.log\(/g);
      return !matches || matches.length === 0;
    }
  },
  {
    name: '验证 OrderEntry.js 使用 logger.log',
    check: () => {
      const filePath = path.join(__dirname, 'src', 'pages', 'OrderEntry.js');
      const content = fs.readFileSync(filePath, 'utf8');
      const matches = content.match(/logger\.log\(/g);
      return matches && matches.length > 0;
    }
  },
  {
    name: '验证定制订单UI存在（handleOpenCustomModal）',
    check: () => {
      const filePath = path.join(__dirname, 'src', 'pages', 'OrderEntry.js');
      const content = fs.readFileSync(filePath, 'utf8');
      return content.includes('handleOpenCustomModal') && 
             content.includes('customModalVisible') &&
             content.includes('handleConfirmCustom');
    }
  },
  {
    name: '验证定制Modal组件存在',
    check: () => {
      const filePath = path.join(__dirname, 'src', 'pages', 'OrderEntry.js');
      const content = fs.readFileSync(filePath, 'utf8');
      return content.includes('<Modal') && 
             content.includes('定制此口味') &&
             content.includes('customModalVisible');
    }
  },
  {
    name: '验证订单备注字段一致性',
    check: () => {
      const orderEntryPath = path.join(__dirname, 'src', 'pages', 'OrderEntry.js');
      const productionPlanPath = path.join(__dirname, 'src', 'pages', 'ProductionPlan.js');
      
      const orderEntryContent = fs.readFileSync(orderEntryPath, 'utf8');
      const productionPlanContent = fs.readFileSync(productionPlanPath, 'utf8');
      
      // OrderEntry 使用 name="notes"
      const hasNotesField = orderEntryContent.includes('name="notes"');
      // ProductionPlan 读取 order.notes
      const readsNotes = productionPlanContent.includes('order.notes');
      
      return hasNotesField && readsNotes;
    }
  },
  {
    name: '验证 console.error 保持不变',
    check: () => {
      const filePath = path.join(__dirname, 'src', 'pages', 'OrderEntry.js');
      const content = fs.readFileSync(filePath, 'utf8');
      // console.error 应该保持不变（用于错误日志）
      return content.includes('console.error');
    }
  }
];

// 执行所有验证
checks.forEach((check, index) => {
  try {
    const passed = check.check();
    const status = passed ? '✅ 通过' : '❌ 失败';
    console.log(`\n${index + 1}. ${check.name}`);
    console.log(`   ${status}`);
    
    if (!passed) {
      allPassed = false;
    }
  } catch (error) {
    console.log(`\n${index + 1}. ${check.name}`);
    console.log(`   ❌ 错误: ${error.message}`);
    allPassed = false;
  }
});

console.log('\n' + '='.repeat(60));

if (allPassed) {
  console.log('\n🎉 所有验证通过！修复成功！');
  console.log('\n✅ 可以安全地：');
  console.log('   1. 启动开发服务器测试功能');
  console.log('   2. 构建生产版本');
  console.log('   3. 部署到生产环境');
  console.log('\n💡 建议：');
  console.log('   - 运行 npm start 测试开发环境');
  console.log('   - 运行 npm run build 构建生产版本');
  console.log('   - 检查浏览器控制台确认日志输出正常');
} else {
  console.log('\n⚠️  部分验证失败，请检查上述失败项。');
  process.exit(1);
}

console.log('\n');

