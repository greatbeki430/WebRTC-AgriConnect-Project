import React from "react";
import { useTranslation } from "react-i18next";
import "./Notification.css";

const Notification = ({ message, type, action, onClose }) => {
  const { t } = useTranslation();

  return (
    <div className={`notification ${type}`}>
      <div className="notification-content">
        <span>{message}</span>
        <div className="notification-actions">
          {action && (
            <button
              onClick={e => {
                e.stopPropagation();
                action.onClick();
                onClose();
              }}
              className="notification-action-btn"
            >
              {action.label}
            </button>
          )}
          <button
            onClick={e => {
              e.stopPropagation();
              onClose();
            }}
            className="notification-close"
          >
            &times;
          </button>
        </div>
      </div>
    </div>
  );
};

export default Notification;
