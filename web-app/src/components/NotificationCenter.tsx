import React, { useState, useEffect } from 'react';
import Notification, { NotificationProps } from './ui/Notification';

export interface NotificationCenterProps {
  initialNotifications?: NotificationProps[];
  onNotificationClick?: (notification: NotificationProps) => void;
  pollingInterval?: number;
  maxNotifications?: number;
  fetchNotifications?: () => Promise<NotificationProps[]>;
}

const NotificationCenter: React.FC<NotificationCenterProps> = ({
  initialNotifications = [],
  onNotificationClick,
  pollingInterval = 30000, // 30 seconds
  maxNotifications = 5,
  fetchNotifications
}) => {
  const [notifications, setNotifications] = useState<NotificationProps[]>(initialNotifications);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  // Calculate unread count
  useEffect(() => {
    const count = notifications.filter(notif => !notif.read).length;
    setUnreadCount(count);
  }, [notifications]);

  // Poll for new notifications if fetchNotifications is provided
  useEffect(() => {
    if (!fetchNotifications) return;

    const fetchData = async () => {
      try {
        const newNotifications = await fetchNotifications();
        setNotifications(prevNotifications => {
          // Merge with existing notifications, avoiding duplicates
          const existingIds = new Set(prevNotifications.map(n => n.id));
          const newItems = newNotifications.filter(n => !existingIds.has(n.id));
          return [...newItems, ...prevNotifications].slice(0, maxNotifications);
        });
      } catch (error) {
        console.error('Error fetching notifications:', error);
      }
    };

    fetchData(); // Fetch initially
    
    // Set up polling
    const intervalId = setInterval(fetchData, pollingInterval);
    
    return () => {
      clearInterval(intervalId);
    };
  }, [fetchNotifications, pollingInterval, maxNotifications]);

  // Handle notification click
  const handleNotificationClick = (notification: NotificationProps) => {
    // Mark as read
    setNotifications(prevNotifications => 
      prevNotifications.map(n => 
        n.id === notification.id ? { ...n, read: true } : n
      )
    );
    
    // Call external handler if provided
    if (onNotificationClick) {
      onNotificationClick(notification);
    }
  };

  // Handle notification close/dismiss
  const handleNotificationClose = (id: string) => {
    setNotifications(prevNotifications => 
      prevNotifications.filter(n => n.id !== id)
    );
  };

  // Mark all as read
  const markAllAsRead = () => {
    setNotifications(prevNotifications => 
      prevNotifications.map(n => ({ ...n, read: true }))
    );
  };

  // Clear all notifications
  const clearAll = () => {
    setNotifications([]);
  };

  // Toggle notification center visibility
  const toggleNotificationCenter = () => {
    setIsOpen(prev => !prev);
  };

  return (
    <div className="relative">
      {/* Notification Bell Icon */}
      <button
        onClick={toggleNotificationCenter}
        className="relative p-2 text-gray-600 hover:text-gray-800 focus:outline-none"
        aria-label="Notifications"
      >
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        
        {/* Badge showing unread count */}
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white transform translate-x-1/2 -translate-y-1/2 bg-red-600 rounded-full">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Popover */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-md shadow-lg overflow-hidden z-50">
          <div className="px-4 py-2 bg-gray-100 flex justify-between items-center border-b border-gray-200">
            <h3 className="text-sm font-medium text-gray-700">Notifications</h3>
            <div className="flex space-x-2">
              <button 
                onClick={markAllAsRead}
                className="text-xs text-blue-600 hover:text-blue-800"
              >
                Mark all as read
              </button>
              <button 
                onClick={clearAll}
                className="text-xs text-gray-600 hover:text-gray-800"
              >
                Clear all
              </button>
            </div>
          </div>
          
          <div className="max-h-96 overflow-y-auto p-2">
            {notifications.length === 0 ? (
              <div className="py-6 text-center text-gray-500">
                <svg className="h-10 w-10 mx-auto text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                </svg>
                <p className="mt-2">No notifications</p>
              </div>
            ) : (
              notifications.map(notification => (
                <Notification
                  key={notification.id}
                  {...notification}
                  onClick={() => handleNotificationClick(notification)}
                  onClose={handleNotificationClose}
                />
              ))
            )}
          </div>
          
          <div className="px-4 py-2 bg-gray-100 border-t border-gray-200 text-xs text-gray-500 text-center">
            Click a notification to view details
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationCenter; 