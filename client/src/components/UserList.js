import React from "react";
import { useTranslation } from "react-i18next";
import PropTypes from "prop-types";

const UserList = ({
  users = [],
  typingUsers = [],
  currentUser,
  startPrivateChat,
}) => {
  const { t } = useTranslation();
  const defaultAvatar =
    "https://ui-avatars.com/api/?background=4CAF50&color=fff&name=";

  return (
    <div className="user-list">
      {users?.length > 0 ? (
        users.map(user => {
          if (!user?._id) return null;

          const userName = user.fullName || user.name || t("chat.unknownUser");
          const userRole = user.role || "user";
          const isTyping = typingUsers.includes(user._id);
          const isCurrentUser = currentUser?._id === user._id;

          // Enhanced private chat eligibility check
        const canStartPrivateChat =
          !isCurrentUser &&
          user?.role &&
          currentUser?.role &&
          ((currentUser.role === "farmer" && user.role === "expert") ||
            (currentUser.role === "expert" && user.role === "farmer"));

        // Debug: Log visibility logic
        console.log(
          `User ${user._id} [${user.role}] - Button ${
            canStartPrivateChat ? "VISIBLE" : "HIDDEN"
          }`
        );

          return (
            <div
              key={user._id}
              className={`user-item ${isCurrentUser ? "current-user" : ""}`}
            >
              <div className="user-avatar">
                <img
                  src={
                    user.avatar ||
                    `${defaultAvatar}${encodeURIComponent(userName)}`
                  }
                  alt={userName}
                  onError={e => {
                    e.target.src = `${defaultAvatar}${encodeURIComponent(
                      userName
                    )}`;
                  }}
                />
                {isTyping && (
                  <div className="typing-indicator">
                    <span>●</span>
                    <span>●</span>
                    <span>●</span>
                  </div>
                )}
              </div>
              <div className="user-info">
                <div className="user-name-line">
                  <span className="user-name" title={userName}>
                    {userName}
                    {isCurrentUser && (
                      <span className="you-badge"> ({t("chat.you")})</span>
                    )}
                  </span>
                </div>
                <div className="user-meta">
                  <span className={`user-role ${userRole}`}>
                    {t(`auth.${userRole}`)}
                  </span>
                  {canStartPrivateChat && (
                    <button
                      onClick={() => startPrivateChat(user)}
                      className="private-chat-btn"
                      title={t("chat.startPrivateChat")}
                    >
                      {t("chat.startPrivateChat")}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })
      ) : (
        <div className="empty-state">
          <p>{t("chat.noActiveUsers")}</p>
        </div>
      )}
    </div>
  );
};

UserList.propTypes = {
  users: PropTypes.array,
  typingUsers: PropTypes.array,
  currentUser: PropTypes.object.isRequired,
  startPrivateChat: PropTypes.func.isRequired,
};

export default UserList;
