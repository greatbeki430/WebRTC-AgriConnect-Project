import React from "react";
import { useTranslation } from "react-i18next";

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
      {users && users.length > 0 ? (
        users.map(user => {
          // Add null/undefined check for user object
          if (!user || !user._id) return null;

          const userName = user.fullName || user.name || "Unknown User";
          const userRole = user.role || "user";
          const isTyping = typingUsers.includes(user._id);
          const isCurrentUser = currentUser && user._id === currentUser._id;

          const canStartPrivateChat =
            // !isCurrentUser &&
            // currentUser && // Add check for currentUser existence
            // ((currentUser.role === "farmer" && user.role === "expert") ||
            //   (currentUser.role === "expert" && user.role === "farmer"));

            user &&
            currentUser &&
            !isCurrentUser &&
            user.role &&
            currentUser.role &&
            ((currentUser.role === "farmer" && user.role === "expert") ||
              (currentUser.role === "expert" && user.role === "farmer"));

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
                  <div className="typing-animation">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                )}
              </div>
              <div className="user-info">
                <div className="user-name-line">
                  <span className="user-name" title={userName}>
                    {userName}
                    {isCurrentUser && <span className="you-badge"> (You)</span>}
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

export default UserList;
