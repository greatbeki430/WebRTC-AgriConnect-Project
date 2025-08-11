import React, { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { useNotification } from "./NotificationContext";
import { getSocket, listenForPrivateChatButtons } from "../socket";

const PrivateChat = ({ user }) => {
  const { t } = useTranslation();
  const { expertId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { showNotification } = useNotification();

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [socket, setSocket] = useState(null);
  const [expert, setExpert] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const [expertError, setExpertError] = useState(false);
  const [availableUsers, setAvailableUsers] = useState([]);
  const [currentRoom, setCurrentRoom] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState(
    location.state?.onlineUsers || []
  );
  const [connectionStatus, setConnectionStatus] = useState("disconnected");

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const defaultAvatar =
    "https://ui-avatars.com/api/?background=4CAF50&color=fff&name=";

  // Initialize socket connection and listeners
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!user || !token) {
      showNotification(t("app.pleaseLogin"), "warning", { once: true });
      navigate("/login");
      return;
    }

    console.log("Initializing private chat socket...");
    const newSocket = getSocket(token, { expertId });

    if (!newSocket) {
      showNotification(t("connection.failed"), "error", { once: true });
      return;
    }

    const handleConnect = () => {
      console.log("Private chat socket connected:", newSocket.id);
      setConnectionStatus("connected");
    };

    const handleDisconnect = () => {
      console.log("Private chat socket disconnected");
      setConnectionStatus("disconnected");
    };

    const handleConnectError = err => {
      console.error("Private chat connection error:", err);
      setConnectionStatus(`error: ${err.message}`);
      showNotification(t("connection.failed"), "error", { once: true });
    };

    const handlePrivateMessage = msg => {
      console.log("Received private message:", msg);
      setMessages(prev => {
        const exists = prev.some(m => m._id === msg._id);
        if (exists) {
          return prev.map(m =>
            m._id === msg._id ? { ...m, status: msg.status } : m
          );
        }
        return [...prev, { ...msg, isOwn: msg.sender === user._id }];
      });
    };

    const handleTyping = ({ userId }) => {
      if (userId !== user._id) {
        setOtherUserTyping(true);
        console.log(`${expert?.name} is typing...`);
      }
    };

    const handleStopTyping = ({ userId }) => {
      if (userId !== user._id) {
        setOtherUserTyping(false);
      }
    };

    const handleOnlineUsers = users => {
      console.log("Online users updated:", users);
      setOnlineUsers(users);
    };

    newSocket.on("connect", handleConnect);
    newSocket.on("disconnect", handleDisconnect);
    newSocket.on("connect_error", handleConnectError);
    newSocket.on("private-message", handlePrivateMessage);
    newSocket.on("typing", handleTyping);
    newSocket.on("stop-typing", handleStopTyping);
    newSocket.on("online-users", handleOnlineUsers);

    newSocket.emit("request-online-users");
    setSocket(newSocket);

    return () => {
      console.log("Cleaning up private chat socket...");
      newSocket.off("connect", handleConnect);
      newSocket.off("disconnect", handleDisconnect);
      newSocket.off("connect_error", handleConnectError);
      newSocket.off("private-message", handlePrivateMessage);
      newSocket.off("typing", handleTyping);
      newSocket.off("stop-typing", handleStopTyping);
      newSocket.off("online-users", handleOnlineUsers);
      newSocket.disconnect();
      clearTimeout(typingTimeoutRef.current);
    };
  }, [expertId, user, navigate, showNotification, t]);

  // Fetch expert data and messages
  useEffect(() => {
    if (!user) return;

    const token = localStorage.getItem("token");

    const fetchExpert = async () => {
      try {
        const res = await axios.get(
          `${process.env.REACT_APP_API_URL}/api/users/${expertId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setExpert(res.data);
        setExpertError(false);
      } catch (error) {
        console.error("Error fetching expert:", error);
        setExpertError(true);
        if (error.response?.status === 401) {
          showNotification(t("app.sessionExpired"), "error", { once: true });
          localStorage.removeItem("token");
          navigate("/login");
        }
      }
    };

    const fetchMessages = async () => {
      try {
        const res = await axios.get(
          `${process.env.REACT_APP_API_URL}/api/private-messages/${expertId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setMessages(
          res.data.map(msg => ({
            ...msg,
            isOwn: msg.sender === user._id,
            timestamp: new Date(msg.timestamp).toISOString(),
          }))
        );
      } catch (error) {
        console.error("Error fetching private messages:", error);
      }
    };

    const fetchRoomInfo = async () => {
      try {
        const res = await axios.get(
          `${process.env.REACT_APP_API_URL}/api/rooms/user/${user._id}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.data?.roomId) {
          setCurrentRoom(res.data.roomId);
        }
      } catch (error) {
        console.error("Error fetching room info:", error);
      }
    };

    fetchExpert();
    fetchMessages();
    fetchRoomInfo();

    // Setup listener for private chat buttons
    const unsubscribe = listenForPrivateChatButtons(({ users }) => {
      setAvailableUsers(
        users.filter(u => u.userId !== user._id && u.showButton)
      );
    });

    return () => unsubscribe();
  }, [expertId, user, navigate, showNotification, t]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const startPrivateChat = useCallback(
    userId => {
      navigate(`/private-chat/${userId}`);
    },
    [navigate]
  );

  const handleMessageChange = e => {
    setMessage(e.target.value);
    if (!isTyping && socket && user) {
      socket.emit("typing", { userId: user._id, receiver: expertId });
      setIsTyping(true);
    }
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("stop-typing", { userId: user._id, receiver: expertId });
      setIsTyping(false);
    }, 2000);
  };

  const handleSendMessage = async e => {
    e.preventDefault();
    const isReceiverOnline = onlineUsers?.includes(expertId) || false;

    if (!message.trim()) {
      return showNotification(t("chat.messageEmpty"), "warning");
    }
    if (!socket || !expert || !user) {
      return showNotification(t("connection.notReady"), "error");
    }

    const msg = {
      sender: user._id,
      receiver: expertId,
      content: message.trim(),
      name: user.fullName || user.name,
      avatar:
        user.avatar ||
        `${defaultAvatar}${encodeURIComponent(user.fullName || user.name)}`,
      role: user.role,
      timestamp: new Date().toISOString(),
      status: isReceiverOnline ? "sent" : "pending",
      roomId: currentRoom,
    };

    const tempId = `temp-${Date.now()}`;

    try {
      // Optimistic update
      setMessages(prev => [...prev, { ...msg, _id: tempId, isOwn: true }]);
      setMessage("");
      socket.emit("stop-typing", { userId: user._id, receiver: expertId });
      setIsTyping(false);

      // Save to database
      const response = await axios.post(
        `${process.env.REACT_APP_API_URL}/api/private-messages`,
        msg,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
            "Content-Type": "application/json",
          },
        }
      );

      // Update with server response
      setMessages(prev =>
        prev.map(m =>
          m._id === tempId ? { ...response.data, isOwn: true } : m
        )
      );

      // Emit to receiver if online
      if (isReceiverOnline) {
        socket.emit("private-message", {
          ...response.data,
          isOwn: false,
          senderName: user.name,
        });
      } else {
        showNotification(
          t("chat.receiverOffline", {
            name: expert?.name || t("chat.theExpert"),
          }),
          "info"
        );
      }
    } catch (error) {
      console.error("Message send error:", error);
      // Rollback optimistic update
      setMessages(prev => prev.filter(m => m._id !== tempId));
      setMessage(msg.content);

      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        t("chat.sendMessageError");
      showNotification(errorMessage, "error");

      if (error.response?.status === 401) {
        showNotification(t("app.sessionExpired"), "error");
        localStorage.removeItem("token");
        navigate("/login");
      }
    }
  };

  const formatTime = timestamp => {
    try {
      return new Date(timestamp).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  };

  const styles = `
     .connection-status {
  position: fixed;
  bottom: 10px;
  left: 10px;
  padding: 5px 10px;
  border-radius: 4px;
  font-size: 12px;
  z-index: 1000;
}

.connection-status.connected {
  background-color: #4CAF50;
  color: white;
}

.connection-status.disconnected {
  background-color: #f44336;
  color: white;
}

.connection-status.error {
  background-color: #ff9800;
  color: white;
}

.online-dot.online {
  background-color: #4CAF50;
}

.online-dot.offline {
  background-color: #f44336;
}
    .chat-container {
      display: flex;
      height: calc(100vh - 60px);
      max-width: 1200px;
      margin: 30px auto;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 0 20px rgba(0,0,0,0.1);
      background-color: #fff;
    }
    
    .user-list-sidebar {
      width: 250px;
      background: #f8f9fa;
      border-right: 1px solid #dee2e6;
      padding: 15px;
      overflow-y: auto;
    }
    
    .user-list-title {
      font-size: 1.1rem;
      margin-bottom: 15px;
      color: #2c3e50;
      font-weight: 600;
    }
    
    .user-list {
      list-style: none;
      padding: 0;
      margin: 0;
    }
    
    .user-item {
      display: flex;
      align-items: center;
      padding: 10px 0;
      border-bottom: 1px solid #eee;
    }
    
    .user-info {
      flex: 1;
      display: flex;
      align-items: center;
    }
    
    .online-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background-color: #4CAF50;
      margin-right: 10px;
    }
    
    .user-name {
      font-size: 0.9rem;
    }
    
    .private-chat-btn {
      background: #4CAF50;
      color: white;
      border: none;
      border-radius: 4px;
      padding: 6px 12px;
      cursor: pointer;
      font-size: 0.8rem;
      transition: background 0.2s;
    }
    
    .private-chat-btn:hover {
      background: #3e8e41;
    }
    
    .private-chat-content {
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    
    .chat-header {
      padding: 16px;
      background-color: #4CAF50;
      color: white;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    
    .chat-header h2 {
      margin: 0;
      font-size: 1.2rem;
      font-weight: 600;
      color: white;
    }
    
    .back-btn {
      background-color: #f44336;
      color: white;
      border: none;
      padding: 6px 12px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 0.9rem;
      transition: background-color 0.2s;
    }
    
    .back-btn:hover {
      background-color: #d32f2f;
    }
    
    .messages-container {
      flex: 1;
      padding: 20px;
      overflow-y: auto;
      background-color: #f9f9f9;
    }
    
    .message {
      margin-bottom: 15px;
      max-width: 70%;
      padding: 12px 16px;
      border-radius: 18px;
      line-height: 1.4;
      position: relative;
    }
    
    .message.sent {
      margin-left: auto;
      background-color: #DCF8C6;
      border-bottom-right-radius: 4px;
    }
    
    .message.received {
      margin-right: auto;
      background-color: #fff;
      border-bottom-left-radius: 4px;
      box-shadow: 0 1px 1px rgba(0,0,0,0.1);
    }
    
    .message-content {
      display: flex;
      flex-direction: column;
    }
    
    .message-sender {
      display: flex;
      align-items: center;
      margin-bottom: 4px;
    }
    
    .sender-avatar {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      margin-right: 8px;
      border: 1px solid #e0e0e0;
    }
    
    .sender-name {
      font-weight: 500;
      font-size: 0.8rem;
      margin-right: 8px;
    }
    
    .sender-role {
      font-size: 0.7rem;
      padding: 2px 4px;
      border-radius: 4px;
      background-color: #f0f0f0;
      text-transform: capitalize;
    }
    
    .sender-role.farmer {
      background-color: #27ae60;
      color: white;
    }
    
    .sender-role.expert {
      background-color: #2980b9;
      color: white;
    }
    
    .message-text {
      line-height: 1.4;
    }
    
    .message-meta {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      margin-top: 4px;
    }
    
    .message-time {
      font-size: 0.7rem;
      color: #666;
    }
    
    .message-status {
      margin-left: 4px;
    }
    
    .read-indicator {
      color: #4CAF50;
      font-size: 0.8rem;
    }
    
    .delivered-indicator {
      color: #999;
      font-size: 0.8rem;
    }
    
    .typing-indicator {
      align-self: flex-start;
      font-size: 0.75rem;
      color: #666;
      font-style: italic;
      margin: 8px 16px;
    }
    
    .message-input {
      padding: 15px;
      background-color: #fff;
      border-top: 1px solid #eee;
      display: flex;
    }
    
    .message-input input {
      flex: 1;
      padding: 12px 15px;
      border: 1px solid #ddd;
      border-radius: 24px;
      outline: none;
    }
    
    .message-input input:focus {
      border-color: #4CAF50;
    }
    
    .message-input button {
      margin-left: 10px;
      padding: 12px 20px;
      background-color: #4CAF50;
      color: white;
      border: none;
      border-radius: 24px;
      cursor: pointer;
    }
    
    .message-input button:disabled {
      background-color: #cccccc;
      cursor: not-allowed;
    }
    
    .message-input button:hover:not(:disabled) {
      background-color: #3e8e41;
    }
    
    .error-state {
      text-align: center;
      padding: 20px;
      color: #f44336;
    }
    
    .empty-messages {
      text-align: center;
      padding: 20px;
      color: #7f8c8d;
    }
    
    @media (max-width: 900px) {
      .chat-container {
        margin: 15px;
        height: calc(100vh - 30px);
      }
    }
    
    @media (max-width: 768px) {
      .chat-container {
        flex-direction: column;
      }
      
      .user-list-sidebar {
        width: 100%;
        border-right: none;
        border-bottom: 1px solid #dee2e6;
        max-height: 200px;
      }
    }
    
    @media (max-width: 600px) {
      .chat-header h2 {
        font-size: 1rem;
      }
      
      .message {
        max-width: 85%;
        padding: 10px 12px;
      }
      
      .message-input {
        padding: 12px;
      }
      
      .message-input input {
        font-size: 0.9rem;
      }
      
      .message-input button {
        padding: 8px 16px;
        font-size: 0.9rem;
      }
    }
  `;

  if (!user) {
    return (
      <div className="chat-container">
        <style>{styles}</style>
        <div className="error-state">
          <p>{t("app.pleaseLogin")}</p>
          <button className="back-btn" onClick={() => navigate("/login")}>
            {t("auth.login")}
          </button>
        </div>
      </div>
    );
  }

  if (expertError) {
    return (
      <div className="chat-container">
        <style>{styles}</style>
        <div className="error-state">
          <p>{t("chat.errorLoadingUsers")}</p>
          <button className="back-btn" onClick={() => navigate("/app/chat")}>
            {t("chat.backToChat")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-container">
      <style>{styles}</style>

      {/* Connection status indicator (debug) */}
      <div className={`connection-status ${connectionStatus}`}>
        {connectionStatus}
      </div>

      {/* User List Sidebar */}
      <div className="user-list-sidebar">
        <h3 className="user-list-title">{t("chat.onlineUsers")}</h3>
        <ul className="user-list">
          {availableUsers.map(user => (
            <li key={user.userId} className="user-item">
              <div className="user-info">
                <span
                  className={`online-dot ${
                    user.isOnline ? "online" : "offline"
                  }`}
                ></span>
                <span className="user-name">
                  {user.userId === expertId ? expert?.name : user.userId}
                </span>
              </div>
              <button
                className="private-chat-btn"
                onClick={() => startPrivateChat(user.userId)}
                disabled={!user.isOnline}
              >
                {t("chat.privateChat")}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Chat Content */}
      <div className="private-chat-content">
        <div className="chat-header">
          <h2>
            {t("chat.title")}{" "}
            {expert ? `with ${expert.name}` : t("chat.loading")}
          </h2>
          <button onClick={() => navigate("/app/chat")} className="back-btn">
            {t("chat.backToChat")}
          </button>
        </div>

        <div className="messages-container">
          {messages.length > 0 ? (
            messages.map((msg, index) => (
              <div
                key={msg._id || index}
                className={`message ${msg.isOwn ? "sent" : "received"}`}
              >
                {!msg.isOwn && (
                  <div className="message-sender">
                    <img
                      src={
                        msg.avatar ||
                        `${defaultAvatar}${encodeURIComponent(
                          msg.name || expert?.name || "User"
                        )}`
                      }
                      alt={msg.name || expert?.name || "User"}
                      className="sender-avatar"
                      onError={e =>
                        (e.target.src = `${defaultAvatar}${encodeURIComponent(
                          msg.name || expert?.name || "User"
                        )}`)
                      }
                    />
                    <span className="sender-name">
                      {msg.name || expert?.name}
                    </span>
                    <span className={`sender-role ${msg.role || expert?.role}`}>
                      {t(`auth.${msg.role || expert?.role || "user"}`)}
                    </span>
                  </div>
                )}
                <div className="message-content">
                  <div className="message-text">{msg.content}</div>
                  <div className="message-meta">
                    <div className="message-time">
                      {formatTime(msg.timestamp)}
                    </div>
                    {msg.isOwn && (
                      <div className="message-status">
                        {msg.status === "read" ? (
                          <span className="read-indicator">✓✓</span>
                        ) : msg.status === "delivered" ? (
                          <span className="delivered-indicator">✓</span>
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="empty-messages">
              <p>{t("chat.noMessages")}</p>
              <p>{t("chat.startConversation")}</p>
            </div>
          )}
          {otherUserTyping && (
            <div className="typing-indicator">
              {expert?.name || t("chat.user")} {t("chat.typingIndicator")}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={handleSendMessage} className="message-input">
          <input
            type="text"
            value={message}
            onChange={handleMessageChange}
            placeholder={t("chat.messagePlaceholder")}
            disabled={!expert}
          />
          <button type="submit" disabled={!message.trim() || !expert}>
            {t("chat.send")}
          </button>
        </form>
      </div>
    </div>
  );
};

export default PrivateChat;