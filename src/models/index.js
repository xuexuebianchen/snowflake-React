/**
 * 数据模型索引文件
 * 统一导出所有数据模型
 */

import Order from './Order';
import Taste from './Taste';
import Specification from './Specification';
import Activity from './Activity';
import Customer from './Customer';
import Material from './Material';
import MaterialStockChange from './MaterialStockChange';
import ProductionRecord from './ProductionRecord';
import Packaging from './Packaging';
import PackagingStockChange from './PackagingStockChange';
import Notification from './Notification';

export {
  Order,
  Taste,
  Specification,
  Activity,
  Customer,
  Material,
  MaterialStockChange,
  ProductionRecord,
  Packaging,
  PackagingStockChange,
  Notification
};

const Models = {
  Order,
  Taste,
  Specification,
  Activity,
  Customer,
  Material,
  MaterialStockChange,
  ProductionRecord,
  Packaging,
  PackagingStockChange,
  Notification
};

export default Models;