/**
 * 批量替换console.log为logger.log的脚本
 * 使用方法：node fix-console-logs.js
 */

const fs = require('fs');
const path = require('path');

// 需要处理的文件列表
const filesToFix = [
  path.join(__dirname, 'src', 'pages', 'OrderEntry.js'),
  path.join(__dirname, 'src', 'pages', 'ProductionPlan.js'),
];

// 替换规则
const replacements = [
  {
    // console.log -> logger.log
    pattern: /console\.log\(/g,
    replacement: 'logger.log('
  },
  {
    // console.warn -> logger.warn
    pattern: /console\.warn\(/g,
    replacement: 'logger.warn('
  },
  {
    // console.info -> logger.info
    pattern: /console\.info\(/g,
    replacement: 'logger.info('
  }
  // 注意：console.error 保持不变，因为错误日志应该始终输出
];

// 处理单个文件
function fixFile(filePath) {
  try {
    console.log(`\n处理文件: ${filePath}`);
    
    // 读取文件内容
    let content = fs.readFileSync(filePath, 'utf8');
    
    // 统计替换次数
    let totalReplacements = 0;
    
    // 应用所有替换规则
    replacements.forEach(({ pattern, replacement }) => {
      const matches = content.match(pattern);
      const count = matches ? matches.length : 0;
      
      if (count > 0) {
        content = content.replace(pattern, replacement);
        console.log(`  - 替换 ${pattern.source}: ${count} 次`);
        totalReplacements += count;
      }
    });
    
    if (totalReplacements > 0) {
      // 写回文件
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`✅ 完成！共替换 ${totalReplacements} 处`);
    } else {
      console.log('⏭️  无需替换');
    }
    
    return totalReplacements;
  } catch (error) {
    console.error(`❌ 处理文件失败: ${error.message}`);
    return 0;
  }
}

// 主函数
function main() {
  console.log('🚀 开始批量替换 console.log...\n');
  console.log('=' .repeat(60));
  
  let totalFiles = 0;
  let totalReplacements = 0;
  
  filesToFix.forEach(filePath => {
    if (fs.existsSync(filePath)) {
      const count = fixFile(filePath);
      if (count > 0) {
        totalFiles++;
        totalReplacements += count;
      }
    } else {
      console.log(`\n⚠️  文件不存在: ${filePath}`);
    }
  });
  
  console.log('\n' + '='.repeat(60));
  console.log(`\n✨ 完成！`);
  console.log(`   - 处理文件数: ${totalFiles}`);
  console.log(`   - 总替换次数: ${totalReplacements}`);
  console.log('\n💡 提示：请检查修改后的文件，确保功能正常。');
}

// 执行
main();

