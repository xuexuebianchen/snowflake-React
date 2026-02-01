import * as XLSX from 'xlsx';
import dayjs from './dayjsConfig';

// 导出订单数据到Excel
export const exportOrdersToExcel = (orders, tastes, specifications) => {
  if (!orders || orders.length === 0) {
    alert('没有订单数据可导出');
    return;
  }

  const exportData = orders.map(order => {
    const tasteNames = order.selectedTastes.map(taste => taste.name).join('、');
    
    return {
      '订单编号': order.id,
      '客户姓名': order.customerName,
      '包装规格': order.specification,
      '口味信息': tasteNames,
      '总重量(克)': order.totalWeight,
      '售价(元)': order.price,
      '总成本(元)': order.totalCost.toFixed(2),
      '利润(元)': order.profit.toFixed(2),
      '利润率(%)': order.profitRate.toFixed(1),
      '是否包邮': order.isShipping ? '是' : '否',
      '是否全家福': order.isFamilyBox ? '是' : '否',
      '下单时间': dayjs(order.createdAt).format('YYYY-MM-DD HH:mm:ss')
    };
  });

  // 创建工作簿
  const wb = XLSX.utils.book_new();
  
  // 创建工作表
  const ws = XLSX.utils.json_to_sheet(exportData);
  
  // 设置列宽
  const cols = [
    { wch: 12 }, // 订单编号
    { wch: 12 }, // 客户姓名
    { wch: 10 }, // 包装规格
    { wch: 30 }, // 口味信息
    { wch: 12 }, // 总重量
    { wch: 10 }, // 售价
    { wch: 10 }, // 总成本
    { wch: 10 }, // 利润
    { wch: 10 }, // 利润率
    { wch: 10 }, // 是否包邮
    { wch: 10 }, // 是否全家福
    { wch: 20 }  // 下单时间
  ];
  ws['!cols'] = cols;

  // 添加工作表
  XLSX.utils.book_append_sheet(wb, ws, '订单数据');

  // 导出文件
  const fileName = `雪花酥订单数据_${dayjs().format('YYYY-MM-DD')}.xlsx`;
  XLSX.writeFile(wb, fileName);
};

// 导出生产计划数据到Excel
export const exportProductionPlanToExcel = (productionData, tastes) => {
  if (!productionData || productionData.length === 0) {
    alert('没有生产计划数据可导出');
    return;
  }

  const exportData = productionData.map(item => {
    const tasteData = tastes.find(taste => taste.id === item.tasteId);
    return {
      '口味名称': tasteData?.name || item.tasteName,
      '所需重量(克)': item.totalWeight,
      '成本价(元/克)': tasteData?.cost || 0,
      '预计成本(元)': (item.totalWeight * (tasteData?.cost || 0)).toFixed(2),
      '订单数量': item.orderCount
    };
  });

  // 按总重量排序
  exportData.sort((a, b) => b['所需重量(克)'] - a['所需重量(克)']);

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(exportData);
  
  const cols = [
    { wch: 20 }, // 口味名称
    { wch: 12 }, // 所需重量
    { wch: 12 }, // 成本价
    { wch: 12 }, // 预计成本
    { wch: 10 }  // 订单数量
  ];
  ws['!cols'] = cols;

  XLSX.utils.book_append_sheet(wb, ws, '生产计划');

  // 添加汇总表
  const totalWeight = exportData.reduce((sum, item) => sum + item['所需重量(克)'], 0);
  const totalCost = exportData.reduce((sum, item) => sum + parseFloat(item['预计成本(元)']), 0);
  
  const summaryData = [
    { '项目': '总生产重量', '数值': `${totalWeight} 克` },
    { '项目': '预计总成本', '数值': `¥${totalCost.toFixed(2)}` },
    { '项目': '口味种类', '数值': `${exportData.length} 种` },
    { '项目': '生成时间', '数值': dayjs().format('YYYY-MM-DD HH:mm:ss') }
  ];

  const summaryWs = XLSX.utils.json_to_sheet(summaryData);
  summaryWs['!cols'] = [{ wch: 15 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, summaryWs, '生产汇总');

  const fileName = `雪花酥生产计划_${dayjs().format('YYYY-MM-DD')}.xlsx`;
  XLSX.writeFile(wb, fileName);
};

// 导出销售分析数据到Excel
export const exportAnalyticsToExcel = (analyticsData, dateRange) => {
  if (!analyticsData || !analyticsData.summary) {
    alert('没有销售分析数据可导出');
    return;
  }

  const wb = XLSX.utils.book_new();

  // 1. 汇总数据
  const summaryData = [
    { '项目': '统计期间', '数值': `${dateRange[0]} 至 ${dateRange[1]}` },
    { '项目': '订单总数', '数值': analyticsData.summary.totalOrders || 0 },
    { '项目': '总销售额', '数值': `¥${(analyticsData.summary.totalRevenue || 0).toFixed(2)}` },
    { '项目': '总利润', '数值': `¥${(analyticsData.summary.totalProfit || 0).toFixed(2)}` },
    { '项目': '总重量', '数值': `${analyticsData.summary.totalWeight || 0} 克` },
    { '项目': '平均订单金额', '数值': `¥${(analyticsData.summary.avgOrderValue || 0).toFixed(2)}` },
    { '项目': '利润率', '数值': `${(analyticsData.summary.profitRate || 0).toFixed(1)}%` },
    { '项目': '客户数量', '数值': analyticsData.summary.uniqueCustomers || 0 },
    { '项目': '全家福订单', '数值': analyticsData.summary.familyBoxCount || 0 },
    { '项目': '生成时间', '数值': dayjs().format('YYYY-MM-DD HH:mm:ss') }
  ];

  const summaryWs = XLSX.utils.json_to_sheet(summaryData);
  summaryWs['!cols'] = [{ wch: 15 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, summaryWs, '销售汇总');

  // 2. 每日统计
  if (analyticsData.dailyStats && analyticsData.dailyStats.length > 0) {
    const dailyData = analyticsData.dailyStats.map(day => ({
      '日期': day.date,
      '订单数': day.orders,
      '销售额': `¥${day.revenue.toFixed(2)}`,
      '利润': `¥${day.profit.toFixed(2)}`,
      '重量': `${day.weight} 克`
    }));

    const dailyWs = XLSX.utils.json_to_sheet(dailyData);
    dailyWs['!cols'] = [{ wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, dailyWs, '每日统计');
  }

  // 3. 口味统计
  if (analyticsData.tasteStats && analyticsData.tasteStats.length > 0) {
    const tasteData = analyticsData.tasteStats.map(taste => ({
      '口味名称': taste.name,
      '订单数': taste.orderCount,
      '总重量': `${taste.totalWeight} 克`,
      '销售额': `¥${taste.revenue.toFixed(2)}`,
      '利润': `¥${taste.profit.toFixed(2)}`
    }));

    tasteData.sort((a, b) => b.订单数 - a.订单数);

    const tasteWs = XLSX.utils.json_to_sheet(tasteData);
    tasteWs['!cols'] = [{ wch: 20 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, tasteWs, '口味统计');
  }

  // 4. 规格统计
  if (analyticsData.specStats && analyticsData.specStats.length > 0) {
    const specData = analyticsData.specStats.map(spec => ({
      '规格': spec.specification,
      '订单数': spec.orderCount,
      '总重量': `${spec.totalWeight} 克`,
      '销售额': `¥${spec.revenue.toFixed(2)}`,
      '利润': `¥${spec.profit.toFixed(2)}`
    }));

    const specWs = XLSX.utils.json_to_sheet(specData);
    specWs['!cols'] = [{ wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, specWs, '规格统计');
  }

  const fileName = `雪花酥销售分析_${dayjs().format('YYYY-MM-DD')}.xlsx`;
  XLSX.writeFile(wb, fileName);
};

// 导出客户历史数据到Excel
export const exportCustomerHistoryToExcel = (customers, orders) => {
  if (!customers || customers.length === 0) {
    alert('没有客户数据可导出');
    return;
  }

  const wb = XLSX.utils.book_new();

  // 1. 客户汇总
  const customerSummary = customers.map(customer => {
    const customerOrders = orders.filter(order => order.customerName === customer.name);
    const totalOrders = customerOrders.length;
    const totalAmount = customerOrders.reduce((sum, order) => sum + order.price, 0);
    const totalWeight = customerOrders.reduce((sum, order) => sum + order.totalWeight, 0);
    const totalProfit = customerOrders.reduce((sum, order) => sum + order.profit, 0);

    return {
      '客户姓名': customer.name,
      '订单总数': totalOrders,
      '总消费金额': `¥${totalAmount.toFixed(2)}`,
      '总购买重量': `${totalWeight} 克`,
      '总利润': `¥${totalProfit.toFixed(2)}`,
      '平均订单金额': totalOrders > 0 ? `¥${(totalAmount / totalOrders).toFixed(2)}` : '¥0.00',
      '首次购买': customerOrders.length > 0 ? dayjs(customerOrders[0].createdAt).format('YYYY-MM-DD') : '',
      '最近购买': customerOrders.length > 0 ? dayjs(customerOrders[customerOrders.length - 1].createdAt).format('YYYY-MM-DD') : ''
    };
  });

  customerSummary.sort((a, b) => parseFloat(b['总消费金额'].replace('¥', '')) - parseFloat(a['总消费金额'].replace('¥', '')));

  const summaryWs = XLSX.utils.json_to_sheet(customerSummary);
  summaryWs['!cols'] = [
    { wch: 12 }, // 客户姓名
    { wch: 10 }, // 订单总数
    { wch: 12 }, // 总消费金额
    { wch: 12 }, // 总购买重量
    { wch: 12 }, // 总利润
    { wch: 12 }, // 平均订单金额
    { wch: 12 }, // 首次购买
    { wch: 12 }  // 最近购买
  ];
  XLSX.utils.book_append_sheet(wb, summaryWs, '客户汇总');

  // 2. 详细订单记录
  const detailedOrders = orders.map(order => {
    const tasteNames = order.selectedTastes.map(taste => taste.name).join('、');
    
    return {
      '客户姓名': order.customerName,
      '订单编号': order.id,
      '下单时间': dayjs(order.createdAt).format('YYYY-MM-DD HH:mm:ss'),
      '包装规格': order.specification,
      '口味信息': tasteNames,
      '总重量(克)': order.totalWeight,
      '售价(元)': order.price,
      '利润(元)': order.profit.toFixed(2),
      '是否包邮': order.isShipping ? '是' : '否',
      '是否全家福': order.isFamilyBox ? '是' : '否'
    };
  });

  detailedOrders.sort((a, b) => new Date(b['下单时间']) - new Date(a['下单时间']));

  const detailWs = XLSX.utils.json_to_sheet(detailedOrders);
  detailWs['!cols'] = [
    { wch: 12 }, // 客户姓名
    { wch: 12 }, // 订单编号
    { wch: 20 }, // 下单时间
    { wch: 10 }, // 包装规格
    { wch: 30 }, // 口味信息
    { wch: 12 }, // 总重量
    { wch: 10 }, // 售价
    { wch: 10 }, // 利润
    { wch: 10 }, // 是否包邮
    { wch: 10 }  // 是否全家福
  ];
  XLSX.utils.book_append_sheet(wb, detailWs, '订单详情');

  const fileName = `雪花酥客户数据_${dayjs().format('YYYY-MM-DD')}.xlsx`;
  XLSX.writeFile(wb, fileName);
};

// 导出活动数据到Excel
export const exportActivitiesToExcel = (activities) => {
  if (!activities || activities.length === 0) {
    alert('没有活动数据可导出');
    return;
  }

  const exportData = activities.map(activity => ({
    '活动名称': activity.name,
    '活动描述': activity.description || '',
    '活动价格': `¥${activity.price.toFixed(2)}`,
    '适用规格': activity.specification,
    '是否包邮': activity.isShipping ? '是' : '否',
    '是否启用': activity.isActive ? '是' : '否',
    '开始时间': activity.validFrom || '',
    '结束时间': activity.validTo || '',
    '创建时间': dayjs(activity.createdAt).format('YYYY-MM-DD HH:mm:ss')
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(exportData);
  
  const cols = [
    { wch: 20 }, // 活动名称
    { wch: 30 }, // 活动描述
    { wch: 12 }, // 活动价格
    { wch: 12 }, // 适用规格
    { wch: 10 }, // 是否包邮
    { wch: 10 }, // 是否启用
    { wch: 12 }, // 开始时间
    { wch: 12 }, // 结束时间
    { wch: 20 }  // 创建时间
  ];
  ws['!cols'] = cols;

  XLSX.utils.book_append_sheet(wb, ws, '活动数据');

  const fileName = `雪花酥活动数据_${dayjs().format('YYYY-MM-DD')}.xlsx`;
  XLSX.writeFile(wb, fileName);
};

// 将JSON数据转换为CSV格式
const jsonToCsv = (jsonData) => {
  if (!jsonData || jsonData.length === 0) {
    return '';
  }
  
  // 获取表头
  const headers = Object.keys(jsonData[0]);
  
  // 转义CSV特殊字符
  const escapeCsvField = (field) => {
    if (typeof field !== 'string') {
      field = String(field);
    }
    if (field.includes(',') || field.includes('"') || field.includes('\n')) {
      field = field.replace(/"/g, '""'); // 转义双引号
      field = `"${field}"`;
    }
    return field;
  };
  
  // 生成CSV内容
  const csvContent = [
    // 表头行
    headers.map(header => escapeCsvField(header)).join(','),
    // 数据行
    ...jsonData.map(row => 
      headers.map(header => escapeCsvField(row[header])).join(',')
    )
  ].join('\n');
  
  return csvContent;
};

// 下载CSV文件
const downloadCsv = (csvContent, fileName) => {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  
  // 处理中文文件名
  const encodedFileName = encodeURIComponent(fileName);
  link.setAttribute('href', URL.createObjectURL(blob));
  link.setAttribute('download', encodedFileName);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

// 导出订单数据到CSV
export const exportOrdersToCsv = (orders, tastes, specifications) => {
  if (!orders || orders.length === 0) {
    alert('没有订单数据可导出');
    return;
  }

  const exportData = orders.map(order => {
    const tasteNames = order.selectedTastes.map(taste => taste.name).join('、');
    
    return {
      '订单编号': order.id,
      '客户姓名': order.customerName,
      '包装规格': order.specification,
      '口味信息': tasteNames,
      '总重量(克)': order.totalWeight,
      '售价(元)': order.price,
      '总成本(元)': order.totalCost.toFixed(2),
      '利润(元)': order.profit.toFixed(2),
      '利润率(%)': order.profitRate.toFixed(1),
      '是否包邮': order.isShipping ? '是' : '否',
      '是否全家福': order.isFamilyBox ? '是' : '否',
      '下单时间': dayjs(order.createdAt).format('YYYY-MM-DD HH:mm:ss')
    };
  });

  const csvContent = jsonToCsv(exportData);
  const fileName = `雪花酥订单数据_${dayjs().format('YYYY-MM-DD')}.csv`;
  downloadCsv(csvContent, fileName);
};

// 导出生产计划数据到CSV
export const exportProductionPlanToCsv = (productionData, tastes) => {
  if (!productionData || productionData.length === 0) {
    alert('没有生产计划数据可导出');
    return;
  }

  const exportData = productionData.map(item => {
    const tasteData = tastes.find(taste => taste.id === item.tasteId);
    return {
      '口味名称': tasteData?.name || item.tasteName,
      '所需重量(克)': item.totalWeight,
      '成本价(元/克)': tasteData?.cost || 0,
      '预计成本(元)': (item.totalWeight * (tasteData?.cost || 0)).toFixed(2),
      '订单数量': item.orderCount
    };
  });

  // 按总重量排序
  exportData.sort((a, b) => b['所需重量(克)'] - a['所需重量(克)']);

  const csvContent = jsonToCsv(exportData);
  const fileName = `雪花酥生产计划_${dayjs().format('YYYY-MM-DD')}.csv`;
  downloadCsv(csvContent, fileName);
};

// 导出销售分析数据到CSV
export const exportAnalyticsToCsv = (analyticsData, dateRange) => {
  if (!analyticsData || !analyticsData.summary) {
    alert('没有销售分析数据可导出');
    return;
  }

  // 销售汇总
  const summaryData = [
    { '项目': '统计期间', '数值': `${dateRange[0]} 至 ${dateRange[1]}` },
    { '项目': '订单总数', '数值': analyticsData.summary.totalOrders || 0 },
    { '项目': '总销售额', '数值': `¥${(analyticsData.summary.totalRevenue || 0).toFixed(2)}` },
    { '项目': '总利润', '数值': `¥${(analyticsData.summary.totalProfit || 0).toFixed(2)}` },
    { '项目': '总重量', '数值': `${analyticsData.summary.totalWeight || 0} 克` },
    { '项目': '平均订单金额', '数值': `¥${(analyticsData.summary.avgOrderValue || 0).toFixed(2)}` },
    { '项目': '利润率', '数值': `${(analyticsData.summary.profitRate || 0).toFixed(1)}%` },
    { '项目': '客户数量', '数值': analyticsData.summary.uniqueCustomers || 0 },
    { '项目': '全家福订单', '数值': analyticsData.summary.familyBoxCount || 0 },
    { '项目': '生成时间', '数值': dayjs().format('YYYY-MM-DD HH:mm:ss') }
  ];

  // 创建包含所有分析数据的CSV内容
  let csvContent = '销售汇总\n';
  csvContent += jsonToCsv(summaryData) + '\n\n';

  // 每日统计
  if (analyticsData.dailyStats && analyticsData.dailyStats.length > 0) {
    const dailyData = analyticsData.dailyStats.map(day => ({
      '日期': day.date,
      '订单数': day.orders,
      '销售额': `¥${day.revenue.toFixed(2)}`,
      '利润': `¥${day.profit.toFixed(2)}`,
      '重量': `${day.weight} 克`
    }));

    csvContent += '每日统计\n';
    csvContent += jsonToCsv(dailyData) + '\n\n';
  }

  // 口味统计
  if (analyticsData.tasteStats && analyticsData.tasteStats.length > 0) {
    const tasteData = analyticsData.tasteStats.map(taste => ({
      '口味名称': taste.name,
      '订单数': taste.orderCount,
      '总重量': `${taste.totalWeight} 克`,
      '销售额': `¥${taste.revenue.toFixed(2)}`,
      '利润': `¥${taste.profit.toFixed(2)}`
    }));

    tasteData.sort((a, b) => b.订单数 - a.订单数);

    csvContent += '口味统计\n';
    csvContent += jsonToCsv(tasteData) + '\n\n';
  }

  // 规格统计
  if (analyticsData.specStats && analyticsData.specStats.length > 0) {
    const specData = analyticsData.specStats.map(spec => ({
      '规格': spec.specification,
      '订单数': spec.orderCount,
      '总重量': `${spec.totalWeight} 克`,
      '销售额': `¥${spec.revenue.toFixed(2)}`,
      '利润': `¥${spec.profit.toFixed(2)}`
    }));

    csvContent += '规格统计\n';
    csvContent += jsonToCsv(specData) + '\n\n';
  }

  const fileName = `雪花酥销售分析_${dayjs().format('YYYY-MM-DD')}.csv`;
  downloadCsv(csvContent, fileName);
};

// 导出客户历史数据到CSV
export const exportCustomerHistoryToCsv = (customers, orders) => {
  if (!customers || customers.length === 0) {
    alert('没有客户数据可导出');
    return;
  }

  // 客户汇总
  const customerSummary = customers.map(customer => {
    const customerOrders = orders.filter(order => order.customerName === customer.name);
    const totalOrders = customerOrders.length;
    const totalAmount = customerOrders.reduce((sum, order) => sum + order.price, 0);
    const totalWeight = customerOrders.reduce((sum, order) => sum + order.totalWeight, 0);
    const totalProfit = customerOrders.reduce((sum, order) => sum + order.profit, 0);

    return {
      '客户姓名': customer.name,
      '订单总数': totalOrders,
      '总消费金额': `¥${totalAmount.toFixed(2)}`,
      '总购买重量': `${totalWeight} 克`,
      '总利润': `¥${totalProfit.toFixed(2)}`,
      '平均订单金额': totalOrders > 0 ? `¥${(totalAmount / totalOrders).toFixed(2)}` : '¥0.00',
      '首次购买': customerOrders.length > 0 ? dayjs(customerOrders[0].createdAt).format('YYYY-MM-DD') : '',
      '最近购买': customerOrders.length > 0 ? dayjs(customerOrders[customerOrders.length - 1].createdAt).format('YYYY-MM-DD') : ''
    };
  });

  customerSummary.sort((a, b) => parseFloat(b['总消费金额'].replace('¥', '')) - parseFloat(a['总消费金额'].replace('¥', '')));

  // 详细订单记录
  const detailedOrders = orders.map(order => {
    const tasteNames = order.selectedTastes.map(taste => taste.name).join('、');
    
    return {
      '客户姓名': order.customerName,
      '订单编号': order.id,
      '下单时间': dayjs(order.createdAt).format('YYYY-MM-DD HH:mm:ss'),
      '包装规格': order.specification,
      '口味信息': tasteNames,
      '总重量(克)': order.totalWeight,
      '售价(元)': order.price,
      '利润(元)': order.profit.toFixed(2),
      '是否包邮': order.isShipping ? '是' : '否',
      '是否全家福': order.isFamilyBox ? '是' : '否'
    };
  });

  detailedOrders.sort((a, b) => new Date(b['下单时间']) - new Date(a['下单时间']));

  // 创建CSV内容
  let csvContent = '客户汇总\n';
  csvContent += jsonToCsv(customerSummary) + '\n\n';
  csvContent += '订单详情\n';
  csvContent += jsonToCsv(detailedOrders);

  const fileName = `雪花酥客户数据_${dayjs().format('YYYY-MM-DD')}.csv`;
  downloadCsv(csvContent, fileName);
};

// 导出活动数据到CSV
export const exportActivitiesToCsv = (activities) => {
  if (!activities || activities.length === 0) {
    alert('没有活动数据可导出');
    return;
  }

  const exportData = activities.map(activity => ({
    '活动名称': activity.name,
    '活动描述': activity.description || '',
    '活动价格': `¥${activity.price.toFixed(2)}`,
    '适用规格': activity.specification,
    '是否包邮': activity.isShipping ? '是' : '否',
    '是否启用': activity.isActive ? '是' : '否',
    '开始时间': activity.validFrom || '',
    '结束时间': activity.validTo || '',
    '创建时间': dayjs(activity.createdAt).format('YYYY-MM-DD HH:mm:ss')
  }));

  const csvContent = jsonToCsv(exportData);
  const fileName = `雪花酥活动数据_${dayjs().format('YYYY-MM-DD')}.csv`;
  downloadCsv(csvContent, fileName);
};