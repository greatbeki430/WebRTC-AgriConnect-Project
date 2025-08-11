import React, { createContext, useContext, useState } from "react";
import PropTypes from "prop-types";
import Notification from "./Notification";

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const [notification, setNotification] = useState(null);

  const showNotification = (message, type = "info", options = {}) => {
    setNotification({ message, type, ...options });

    if (!options.persist) {
      const timer = setTimeout(
        () => setNotification(null),
        options.duration || 5000
      );
      return () => clearTimeout(timer);
    }
  };

  const contextValue = {
    notification,
    showNotification,
    hideNotification: () => setNotification(null),
  };

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}
      {notification && (
        <Notification
          message={notification.message}
          type={notification.type}
          action={notification.action}
          onClose={() => setNotification(null)}
        />
      )}
    </NotificationContext.Provider>
  );
};

NotificationProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error(
      "useNotification must be used within a NotificationProvider"
    );
  }
  return context;
};
