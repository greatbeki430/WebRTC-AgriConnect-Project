import React from "react";
import { useTranslation } from "react-i18next";
import "./Notification.css";

const Notification = ({ message, type, onClose }) => {
  const { t } = useTranslation();

  return (
    <div className={`notification ${type}`}>
      <div className="notification-content">
        <span>{t(message)}</span>
        <button onClick={onClose} className="notification-close">
          &times;
        </button>
      </div>
    </div>
  );
};

export default Notification;
