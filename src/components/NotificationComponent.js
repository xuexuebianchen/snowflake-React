import React, { useState, useEffect } from 'react';
import { Drawer, List, Button, Tag, Badge, Space, Popconfirm } from 'antd';
import { BellOutlined, CheckOutlined, DeleteOutlined, ClearOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import { useAppContext } from '../contexts/AppContext';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

// 初始化dayjs相对时间插件
dayjs.extend(relativeTime);

/**
 * 通知组件
 * @param {Object} props - 组件属性
 * @param {string} props.style - 自定义样式
 * @param {Object} props.badgeProps - Badge组件属性
 * @returns {JSX.Element} - 通知组件
 */
const NotificationComponent = ({ style, badgeProps }) => {
  const { notifications, notificationCount, markNotificationAsRead, markAllNotificationsAsRead, deleteNotification, clearAllNotifications, clearReadNotifications } = useAppContext();
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  // 打开通知抽屉
  const showDrawer = () => {
    setVisible(true);
  };

  // 关闭通知抽屉
  const closeDrawer = () => {
    setVisible(false);
  };

  // 标记通知为已读
  const handleMarkAsRead = async (id) => {
    setLoading(true);
    try {
      await markNotificationAsRead(id);
    } finally {
      setLoading(false);
    }
  };

  // 标记所有通知为已读
  const handleMarkAllAsRead = async () => {
    setLoading(true);
    try {
      await markAllNotificationsAsRead();
    } finally {
      setLoading(false);
    }
  };

  // 删除通知
  const handleDelete = async (id) => {
    setLoading(true);
    try {
      await deleteNotification(id);
    } finally {
      setLoading(false);
    }
  };

  // 清除所有通知
  const handleClearAll = async () => {
    setLoading(true);
    try {
      await clearAllNotifications();
    } finally {
      setLoading(false);
    }
  };

  // 清除已读通知
  const handleClearRead = async () => {
    setLoading(true);
    try {
      await clearReadNotifications();
    } finally {
      setLoading(false);
    }
  };

  // 获取通知类型对应的图标
  const getNotificationIcon = (type) => {
    switch (type) {
      case 'success':
        return <CheckOutlined style={{ color: '#52c41a' }} />;
      case 'warning':
        return <ExclamationCircleOutlined style={{ color: '#faad14' }} />;
      case 'error':
        return <ExclamationCircleOutlined style={{ color: '#ff4d4f' }} />;
      default:
        return <BellOutlined style={{ color: '#1890ff' }} />;
    }
  };

  // 获取通知类型对应的标签颜色
  const getNotificationTagColor = (type) => {
    switch (type) {
      case 'success':
        return 'green';
      case 'warning':
        return 'orange';
      case 'error':
        return 'red';
      default:
        return 'blue';
    }
  };

  // 渲染通知项
  const renderNotificationItem = (notification) => {
    const isUnread = !notification.read;
    
    return (
      <List.Item
        key={notification.id}
        className={isUnread ? 'notification-item-unread' : 'notification-item-read'}
        style={{
          background: isUnread ? '#f0f5ff' : 'transparent',
          borderLeft: isUnread ? '3px solid #1890ff' : '3px solid transparent',
          padding: '12px 16px',
        }}
      >
        <List.Item.Meta
          avatar={getNotificationIcon(notification.type)}
          title={
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>{notification.title}</span>
              <Tag color={getNotificationTagColor(notification.type)} size="small">
                {notification.type === 'info' ? '信息' : 
                 notification.type === 'success' ? '成功' : 
                 notification.type === 'warning' ? '警告' : '错误'}
              </Tag>
            </div>
          }
          description={
            <div>
              <p style={{ marginBottom: '4px', color: '#666' }}>{notification.content}</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: '#999' }}>
                <span>{dayjs(notification.createdAt).fromNow()}</span>
                <Space size="small">
                  {isUnread && (
                    <Button
                      type="text"
                      size="small"
                      icon={<CheckOutlined />}
                      onClick={() => handleMarkAsRead(notification.id)}
                      loading={loading}
                    >
                      已读
                    </Button>
                  )}
                  <Popconfirm
                    title="确定要删除这条通知吗？"
                    onConfirm={() => handleDelete(notification.id)}
                    okText="确定"
                    cancelText="取消"
                  >
                    <Button
                      type="text"
                      size="small"
                      icon={<DeleteOutlined />}
                      loading={loading}
                    >
                      删除
                    </Button>
                  </Popconfirm>
                </Space>
              </div>
            </div>
          }
        />
      </List.Item>
    );
  };

  // 渲染空通知提示
  const renderEmptyNotifications = () => (
    <div style={{ textAlign: 'center', padding: '40px 0' }}>
      <BellOutlined style={{ fontSize: '48px', color: '#ccc' }} />
      <p style={{ marginTop: '16px', color: '#999' }}>暂无通知</p>
    </div>
  );

  return (
    <>
      {/* 通知图标和未读数量 */}
      <Badge
        count={notificationCount.unread}
        dot={false}
        overflowCount={99}
        {...badgeProps}
      >
        <Button
          type="text"
          icon={<BellOutlined />}
          onClick={showDrawer}
          style={{ color: '#fff', ...style }}
        />
      </Badge>

      {/* 通知抽屉 */}
      <Drawer
        title={
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
            <span>通知中心</span>
            <Space size="small">
              <Button
                type="text"
                size="small"
                onClick={handleMarkAllAsRead}
                loading={loading}
              >
                全部已读
              </Button>
              <Popconfirm
                title="确定要清除所有通知吗？"
                onConfirm={handleClearAll}
                okText="确定"
                cancelText="取消"
              >
                <Button
                  type="text"
                  size="small"
                  icon={<ClearOutlined />}
                  loading={loading}
                >
                  清除
                </Button>
              </Popconfirm>
            </Space>
          </div>
        }
        placement="topRight"
        closable={true}
        onClose={closeDrawer}
        open={visible}
        width={420}
        bodyStyle={{ padding: 0 }}
      >
        {/* 通知操作栏 */}
        <div style={{ padding: '8px 16px', borderBottom: '1px solid #f0f0f0', background: '#fafafa' }}>
          <Space size="small">
            <Button
              type="link"
              size="small"
              onClick={handleMarkAllAsRead}
              loading={loading}
            >
              标记全部已读
            </Button>
            <Button
              type="link"
              size="small"
              onClick={handleClearRead}
              loading={loading}
            >
              清除已读
            </Button>
            <Button
              type="link"
              size="small"
              onClick={handleClearAll}
              loading={loading}
            >
              清除全部
            </Button>
          </Space>
        </div>

        {/* 通知列表 */}
        <List
          dataSource={notifications}
          renderItem={renderNotificationItem}
          locale={{ emptyText: renderEmptyNotifications() }}
          style={{ maxHeight: '60vh', overflowY: 'auto' }}
        />

        {/* 通知统计 */}
        {notifications.length > 0 && (
          <div style={{ padding: '8px 16px', borderTop: '1px solid #f0f0f0', background: '#fafafa', fontSize: '12px', color: '#999' }}>
            共 {notificationCount.total} 条通知，{notificationCount.unread} 条未读
          </div>
        )}
      </Drawer>
    </>
  );
};

export default NotificationComponent;