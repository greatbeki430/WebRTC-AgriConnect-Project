import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
// import axios from "axios";
import io from "socket.io-client";
import { useNavigate } from "react-router-dom";
import { useNotification } from "./NotificationContext";
// import { useAuth } from "./AuthContext";
import UserList from "./UserList";
import "./Chat.css";

const Chat = ({ user }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  // const { currentUser } = useAuth();
  const [room, setRoom] = useState("");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [socket, setSocket] = useState(null);
  const [activeRoom, setActiveRoom] = useState("");
  const [joinedUsers, setJoinedUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const defaultAvatar =
    "https://ui-avatars.com/api/?background=4CAF50&color=fff&name=";

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      showNotification(t("app.sessionExpired"), "error");
      navigate("/login");
      return;
    }

    const newSocket = io(process.env.REACT_APP_API_URL, {
      auth: { token },
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      randomizationFactor: 0.5,
      timeout: 20000,
    });

    setSocket(newSocket);

    // Socket event handlers
    const setupSocketEvents = () => {
      newSocket.on("connect", () => {
        if (activeRoom) {
          newSocket.emit("join-room", { room: activeRoom, userId: user._id });
        }
      });

      newSocket.on("connect_error", err => {
        showNotification(t("chat.connectionError"), "error");
      });

      // Added: Handle incoming private chat requests
      newSocket.on(
        "private-chat-request",
        ({ senderId, senderName, senderAvatar, senderRole, timestamp }) => {
          showNotification(
            `${senderName} (${t(
              `auth.${senderRole}`
            )}) wants to start a private chat with you`,
            "info",
            {
              action: {
                label: t("chat.joinChat"),
                onClick: () => navigate(`/private-chat/${senderId}`),
              },
              autoClose: false, // Keep notification visible until user interacts
            }
          );
          console.log(
            `Received private chat request from ${senderName} (${senderId})`
          );
        }
      );
      newSocket.on("user-presence-update", (users) => {
        setOnlineUsers(users);
      });

      newSocket.on("message", msg => {
        setMessages(prev => [...prev, msg]);
      });

      newSocket.on("user-joined", userData => {
        setJoinedUsers(prev => [...prev, userData]);
      });

      newSocket.on("user-left", ({ userId }) => {
        setJoinedUsers(prev => prev.filter(u => u._id !== userId));
      });

      newSocket.on("room-users", ({ users, room }) => {
        if (room === activeRoom) {
          setJoinedUsers(users);
        }
      });

      newSocket.on("typing", userId => {
        if (userId !== user._id) {
          setTypingUsers(prev => [...new Set([...prev, userId])]);
        }
      });

      newSocket.on("stop-typing", userId => {
        setTypingUsers(prev => prev.filter(id => id !== userId));
      });
    };

    setupSocketEvents();

    return () => {
      newSocket.disconnect();
      clearTimeout(typingTimeoutRef.current);
    };
  }, [activeRoom, user._id, t, navigate, showNotification]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleJoinRoom = async e => {
    e.preventDefault();
    if (room && socket) {
      try {
        socket.emit("join-room", { room, userId: user._id });
        setActiveRoom(room);
        setRoom("");
      } catch (error) {
        showNotification(t("chat.roomJoinError"), "error");
      }
    }
  };

  const handleLeaveRoom = () => {
    if (socket && activeRoom) {
      socket.emit("leave-room", { room: activeRoom, userId: user._id });
      setActiveRoom("");
      setMessages([]);
      setJoinedUsers([]);
    }
  };

  const handleMessageChange = e => {
    setMessage(e.target.value);
    if (!isTyping) {
      socket.emit("typing", { room: activeRoom, userId: user._id });
      setIsTyping(true);
    }
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("stop-typing", { room: activeRoom, userId: user._id });
      setIsTyping(false);
    }, 2000);
  };

  const handleSendMessage = async e => {
    e.preventDefault();
    if (message && activeRoom && socket) {
      const msg = {
        userId: user._id,
        room: activeRoom,
        content: message,
        name: user.fullName || user.name,
        avatar:
          user.avatar ||
          `${defaultAvatar}${encodeURIComponent(user.fullName || user.name)}`,
        timestamp: new Date().toISOString(),
      };
      socket.emit("message", msg);
      setMessage("");
    }
  };

  const formatTime = timestamp => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // const startPrivateChat = targetUser => {
  //   if (
  //     (user.role === "farmer" && targetUser.role === "expert") ||
  //     (user.role === "expert" && targetUser.role === "farmer")
  //   ) {
  //     navigate(`/private-chat/${targetUser._id}`);
  //   } else {
  //     showNotification(t("chat.privateChatNotAllowed"), "warning");
  //   }
  // };

  // Modified: Emit private-chat-request before navigating
// const startPrivateChat = async targetUser => {
//   try {
//     // Validate user roles
//     const isValidChatPair =
//       (user.role === "farmer" && targetUser.role === "expert") ||
//       (user.role === "expert" && targetUser.role === "farmer");

//     if (!isValidChatPair) {
//       showNotification(t("chat.privateChatNotAllowed"), "warning");
//       return;
//     }

//     // Validate socket connection
//     if (!socket || !socket.connected) {
//       showNotification(t("connection.notReady"), "error");
//       return;
//     }

//     // Prepare request data
//     const requestData = {
//       sender: user._id, // MUST match socket.user.id on server
//       senderId: user._id, // Alternative if server checks this
//       receiverId: targetUser._id,
//       senderName: user.name,
//       senderRole: user.role,
//       timestamp: new Date().toISOString(),
//     };

//     // Emit private chat request with acknowledgement
//     const isReceiverOnline = await new Promise(resolve => {
//       socket.emit("private-chat-request", requestData, response => {
//         if (response.error) {
//           console.error("Request failed:", response.error);
//           showNotification(t("chat.requestFailed"), "error");
//         } else {
//           navigate(`/private-chat/${targetUser._id}`, {
//             state: {
//               targetUser,
//               isOnline: response.isOnline,
//             },
//           });
//         }
//       });
//     });

//     // Navigate to private chat with additional state
//     navigate(`/private-chat/${targetUser._id}`, {
//       state: {
//         targetUser: {
//           _id: targetUser._id,
//           name: targetUser.name,
//           avatar: targetUser.avatar,
//           role: targetUser.role,
//         },
//         isOnline: isReceiverOnline,
//         requestData, // Optional: include initial request data
//       },
//     });
//   } catch (error) {
//     console.error("Error starting private chat:", error);
//     showNotification(t("chat.unexpectedError"), "error");
//   }
// };
const startPrivateChat = async targetUser => {
  try {
    const isValidChatPair =
      (user.role === "farmer" && targetUser.role === "expert") ||
      (user.role === "expert" && targetUser.role === "farmer");

    if (!isValidChatPair) {
      showNotification(t("chat.privateChatNotAllowed"), "warning");
      return;
    }

    navigate(`/private-chat/${targetUser._id}`, {
      state: {
        targetUser,
        onlineUsers: onlineUsers, // Use the existing state instead of connectedUsers
      },
    });
  } catch (error) {
    console.error("Error starting private chat:", error);
    showNotification(t("chat.unexpectedError"), "error");
  }
};

  console.log("Users (joinedUsers):", joinedUsers);
  console.log("Current User:", user);
  console.log("Typing Users:", typingUsers);

  return (
    <div className="chat-app">
      <div className="chat-sidebar">
        <div className="sidebar-header">
          <h3>
            {t("chat.activeUsers")} ({joinedUsers.length})
          </h3>
        </div>
        <UserList
          users={joinedUsers}
          typingUsers={typingUsers}
          // currentUser={currentUser}
          currentUser={user} // Make sure 'user' is properly defined
          startPrivateChat={startPrivateChat}
        />
      </div>

      <div className="chat-main">
        <div className="chat-header">
          {activeRoom ? (
            <>
              <h2>{activeRoom}</h2>
              <button onClick={handleLeaveRoom} className="leave-room-btn">
                {t("chat.leaveRoom")}
              </button>
            </>
          ) : (
            <h2>{t("chat.title")}</h2>
          )}
        </div>

        {!activeRoom ? (
          <div className="room-join">
            <form onSubmit={handleJoinRoom}>
              <input
                type="text"
                value={room}
                onChange={e => setRoom(e.target.value)}
                placeholder={t("chat.roomPlaceholder")}
                required
              />
              <button type="submit">{t("chat.joinRoom")}</button>
            </form>
          </div>
        ) : (
          <>
            <div className="messages-container">
              {messages.map(msg => (
                <div
                  key={msg._id || msg.timestamp}
                  className={`message ${
                    msg.userId === user._id ? "sent" : "received"
                  }`}
                >
                  {msg.userId !== user._id && (
                    <div className="message-sender">
                      <img
                        src={
                          msg.avatar ||
                          `${defaultAvatar}${encodeURIComponent(msg.name)}`
                        }
                        alt={msg.name}
                        className="sender-avatar"
                      />
                      <span className="sender-name">{msg.name}</span>
                    </div>
                  )}
                  <div className="message-content">
                    <div className="message-text">{msg.content}</div>
                    <div className="message-meta">
                      <div className="message-time">
                        {formatTime(msg.timestamp)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSendMessage} className="message-input">
              <input
                type="text"
                value={message}
                onChange={handleMessageChange}
                placeholder={t("chat.messagePlaceholder")}
                disabled={!activeRoom}
              />
              <button type="submit" disabled={!activeRoom || !message.trim()}>
                {t("chat.send")}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default Chat;
