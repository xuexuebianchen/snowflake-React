import { useState, useMemo } from 'react';
import dayjs from '../utils/dayjsConfig';

/**
 * 日期过滤自定义Hook，用于统一处理日期相关逻辑
 * @param {Object} options - 配置选项
 * @param {string} options.initialDate - 初始日期（可选，默认为今天）
 * @param {Array} options.data - 要过滤的数据数组
 * @param {string} options.dateField - 数据中日期字段的名称
 * @returns {Object} - 包含日期过滤相关状态和方法的对象
 */
const useDateFilter = ({ initialDate = dayjs(), data = [], dateField = 'createdAt' }) => {
  const [selectedDate, setSelectedDate] = useState(dayjs(initialDate));

  // 根据选中日期过滤数据
  const filteredData = useMemo(() => {
    if (!data || data.length === 0) return [];

    const dateStr = selectedDate.format('YYYY-MM-DD');
    return data.filter(item => {
      if (!item[dateField]) return false;
      const itemDate = dayjs(item[dateField]).format('YYYY-MM-DD');
      return itemDate === dateStr;
    });
  }, [data, selectedDate, dateField]);

  // 获取特定日期范围的数据
  const getDataByDateRange = (startDate, endDate) => {
    if (!data || data.length === 0) return [];

    const start = dayjs(startDate).startOf('day');
    const end = dayjs(endDate).endOf('day');

    return data.filter(item => {
      if (!item[dateField]) return false;
      const itemDate = dayjs(item[dateField]);
      return itemDate.isBetween(start, end, null, '[]');
    });
  };

  // 获取今天的数据
  const getTodayData = () => {
    return getDataByDateRange(dayjs().startOf('day'), dayjs().endOf('day'));
  };

  // 获取本周的数据
  const getWeekData = () => {
    return getDataByDateRange(dayjs().startOf('week'), dayjs().endOf('week'));
  };

  // 获取本月的数据
  const getMonthData = () => {
    return getDataByDateRange(dayjs().startOf('month'), dayjs().endOf('month'));
  };

  // 格式化日期
  const formatDate = (date, format = 'YYYY-MM-DD HH:mm') => {
    return dayjs(date).format(format);
  };

  return {
    selectedDate,
    setSelectedDate,
    filteredData,
    getDataByDateRange,
    getTodayData,
    getWeekData,
    getMonthData,
    formatDate,
  };
};

export default useDateFilter;