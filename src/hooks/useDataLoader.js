import { useState, useEffect } from 'react';
import DataService from '../utils/dataService';

/**
 * 数据加载自定义Hook，用于统一处理数据加载逻辑
 * @param {Object} options - 配置选项
 * @param {Array} options.dataTypes - 要加载的数据类型数组，如 ['tastes', 'specifications', 'shipping']
 * @param {Function} options.onLoadComplete - 数据加载完成后的回调函数
 * @returns {Object} - 包含加载状态和数据的对象
 */
const useDataLoader = ({ dataTypes = [], onLoadComplete }) => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({});
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const loadedData = {};
        
        for (const dataType of dataTypes) {
          switch (dataType) {
            case 'tastes':
              loadedData.tastes = DataService.tastes.getAll();
              break;
            case 'specifications':
              loadedData.specifications = DataService.specifications.getAll();
              break;
            case 'shipping':
              loadedData.shipping = DataService.shipping.getDefaultCost();
              break;
            case 'orders':
              loadedData.orders = DataService.orders.getAll();
              break;
            case 'activities':
              loadedData.activities = DataService.activities.getAll();
              break;
            case 'customers':
              loadedData.customers = DataService.customers.getAll();
              break;
            case 'recipes':
              loadedData.recipes = DataService.recipes.getAll();
              break;
            case 'materials':
              loadedData.materials = DataService.materials.getAll();
              break;
            case 'materialStockChanges':
              loadedData.materialStockChanges = DataService.materialStockChanges.getAll();
              break;
            default:
              console.warn(`Unsupported data type: ${dataType}`);
          }
        }
        
        // 只有当数据发生变化时才更新状态，避免不必要的重新渲染
        setData(prevData => {
          // 检查所有加载的数据类型是否都已经存在且相同
          const hasChanged = Object.keys(loadedData).some(key => {
            const prevValue = prevData[key];
            const newValue = loadedData[key];
            
            // 如果是数组，检查长度和内容是否相同
            if (Array.isArray(prevValue) && Array.isArray(newValue)) {
              if (prevValue.length !== newValue.length) return true;
              return !prevValue.every((item, index) => JSON.stringify(item) === JSON.stringify(newValue[index]));
            }
            
            // 如果是对象，检查内容是否相同
            if (typeof prevValue === 'object' && prevValue !== null && 
                typeof newValue === 'object' && newValue !== null) {
              return JSON.stringify(prevValue) !== JSON.stringify(newValue);
            }
            
            // 其他类型直接比较
            return prevValue !== newValue;
          });
          
          return hasChanged ? loadedData : prevData;
        });
        
        if (onLoadComplete) {
          onLoadComplete(loadedData);
        }
      } catch (err) {
        console.error('Data loading error:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
  }, [dataTypes, onLoadComplete]);

  return { loading, data, error };
};

export default useDataLoader;