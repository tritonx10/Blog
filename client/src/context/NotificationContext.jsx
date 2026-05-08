import React, { createContext, useContext, useState, useCallback } from 'react';
import { AnimatePresence } from 'framer-motion';
import Notification from '../components/Notification';

const NotificationContext = createContext(null);

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);
  const [confirmModal, setConfirmModal] = useState(null);

  const addNotification = useCallback((type, message, duration = 4000) => {
    const id = Date.now();
    setNotifications((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, duration);
  }, []);

  const notify = {
    success: (msg) => addNotification('success', msg),
    error: (msg) => addNotification('error', msg),
    info: (msg) => addNotification('info', msg),
    confirm: (message, onConfirm) => {
      setConfirmModal({ message, onConfirm });
    },
  };

  const handleConfirm = () => {
    if (confirmModal?.onConfirm) confirmModal.onConfirm();
    setConfirmModal(null);
  };

  const handleCancel = () => {
    setConfirmModal(null);
  };

  return (
    <NotificationContext.Provider value={notify}>
      {children}
      
      {/* Toast Container */}
      <div className="fixed top-6 right-6 z-[9999] flex flex-col gap-3 pointer-events-none w-full max-w-xs sm:max-w-sm">
        <AnimatePresence>
          {notifications.map((n) => (
            <Notification 
              key={n.id} 
              type={n.type} 
              message={n.message} 
              onClose={() => setNotifications((prev) => prev.filter((notif) => notif.id !== n.id))} 
            />
          ))}
        </AnimatePresence>
      </div>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {confirmModal && (
          <Notification 
            type="confirm" 
            message={confirmModal.message} 
            onConfirm={handleConfirm} 
            onCancel={handleCancel} 
          />
        )}
      </AnimatePresence>
    </NotificationContext.Provider>
  );
};
