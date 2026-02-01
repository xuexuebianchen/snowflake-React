import React from 'react';
import { Table, Tag, Button, Space } from 'antd';
import { ShoppingCartOutlined, DollarOutlined, CalendarOutlined } from '@ant-design/icons';
import dayjs from '../utils/dayjsConfig';

/**
 * 通用订单表格组件
 * @param {Object} props - 组件属性
 * @param {Array} props.orders - 订单数据数组
 * @param {Array} props.columns - 自定义列配置（可选）
 * @param {Object} props.rowSelection - 行选择配置（可选）
 * @param {Function} props.onRow - 行点击事件处理函数（可选）
 * @param {number|Object} props.pagination - 分页配置（可选，默认5条）
 * @param {boolean} props.virtual - 是否启用虚拟列表（默认false）
 * @param {number} props.virtualRowHeight - 虚拟列表行高（默认54px）
 * @param {number} props.virtualMaxHeight - 虚拟列表最大高度（默认600px）
 * @returns {JSX.Element} - 订单表格组件
 */
const OrderTable = ({ 
  orders = [], 
  columns = null, 
  rowSelection = null, 
  onRow = null, 
  pagination = 5,
  virtual = false,
  virtualRowHeight = 54,
  virtualMaxHeight = 600
}) => {
  // 默认列配置
  const defaultColumns = [
    {
      title: '客户姓名',
      dataIndex: 'customerName',
      key: 'customerName',
      width: 120,
      ellipsis: true,
    },
    {
      title: '规格',
      dataIndex: 'specification',
      key: 'specification',
      width: 100,
      ellipsis: true,
    },
    {
      title: '口味',
      dataIndex: 'selectedTastes',
      key: 'selectedTastes',
      width: 150,
      ellipsis: true,
      render: (tastes) => tastes?.map(taste => taste.name).join(', ') || '',
    },
    {
      title: '价格',
      dataIndex: 'actualPrice',
      key: 'price',
      width: 100,
      align: 'right',
      render: (_, record) => {
        const price = record.actualPrice || record.price || 0;
        return `¥${price.toFixed(2)}`;
      },
    },
    {
      title: '利润',
      dataIndex: 'profit',
      key: 'profit',
      width: 100,
      align: 'right',
      render: (profit) => {
        const actualProfit = profit || 0;
        const color = actualProfit >= 0 ? '#52c41a' : '#ff4d4f';
        return <span style={{ color }}>¥{actualProfit.toFixed(2)}</span>;
      },
    },
    {
      title: '日期',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 140,
      render: (date) => dayjs(date).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '类型',
      dataIndex: 'isFamilyBox',
      key: 'isFamilyBox',
      width: 80,
      render: (isFamilyBox) => {
        const color = isFamilyBox ? '#1890ff' : '#faad14';
        return <Tag color={color}>{isFamilyBox ? '家庭装' : '普通装'}</Tag>;
      },
    },
  ];

  // 使用提供的列配置或默认配置
  const tableColumns = columns || defaultColumns;

  // 转换订单数据格式
  const tableData = orders.map(order => ({
    ...order,
    key: order.id,
  }));

  // 配置虚拟滚动
  const scrollConfig = {
    x: 800,
    ...(virtual ? {
      y: virtualMaxHeight,
      scrollToFirstRowOnChange: true
    } : {})
  };

  return (
    <Table
      columns={tableColumns}
      dataSource={tableData}
      rowSelection={rowSelection}
      onRow={onRow}
      pagination={pagination}
      bordered={false}
      scroll={scrollConfig}
      size={orders.length > 100 ? 'small' : 'middle'}
      {...(virtual ? {
        components: {
          Body: {
            row: (props) => (
              <Table.Row 
                {...props} 
                style={{ height: virtualRowHeight }} 
              />
            )
          }
        }
      } : {})}
    />
  );
};

export default OrderTable;