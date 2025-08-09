import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { useNotification } from "./NotificationContext";
import { getSocket } from "../socket";

const PrivateChat = ({ user }) => {
  const { t } = useTranslation();
  const { expertId } = useParams();
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [socket, setSocket] = useState(null);
  const [expert, setExpert] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const [expertError, setExpertError] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const defaultAvatar =
    "https://ui-avatars.com/api/?background=4CAF50&color=fff&name=";

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!user || !token) {
      showNotification(t("app.pleaseLogin"), "warning", { once: true });
      navigate("/login");
      return;
    }

    console.log("PrivateChat user:", user._id, "expertId:", expertId);

    const newSocket = getSocket(token, { expertId });
    if (!newSocket) {
      showNotification(t("connection.failed"), "error", { once: true });
      return;
    }
    setSocket(newSocket);

    let isMounted = true;

    const fetchExpert = async () => {
      try {
        const res = await axios.get(
          `${process.env.REACT_APP_API_URL}/api/users/${expertId}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (isMounted) {
          setExpert(res.data);
          setExpertError(false);
        }
      } catch (error) {
        if (isMounted) {
          console.error("Error fetching expert:", error);
          setExpertError(true);
          if (error.response?.status === 401) {
            showNotification(t("app.sessionExpired"), "error", { once: true });
            localStorage.removeItem("token");
            navigate("/login");
          } else {
            showNotification(t("chat.errorLoadingUsers"), "error", {
              once: true,
            });
          }
        }
      }
    };

    const fetchMessages = async () => {
      try {
        const res = await axios.get(
          `${process.env.REACT_APP_API_URL}/api/private-messages/${expertId}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (isMounted) {
          setMessages(
            res.data.map(msg => ({
              ...msg,
              isOwn: msg.sender === user._id,
              timestamp: new Date(msg.timestamp).toISOString(),
            }))
          );
        }
      } catch (error) {
        if (isMounted) {
          console.error("Error fetching private messages:", error);
          showNotification(t("chat.errorLoadingMessages"), "error", {
            once: true,
          });
        }
      }
    };

    fetchExpert();
    fetchMessages();

    newSocket.on("connect", () => {
      console.log("Socket connected for private chat:", newSocket.id);
    });

    newSocket.on("connect_error", err => {
      console.error("Private chat connection error:", err.message);
      showNotification(t("connection.failed"), "error", { once: true });
    });

    newSocket.on("private-message", msg => {
      setMessages(prev => [
        ...prev,
        { ...msg, isOwn: msg.sender === user._id },
      ]);
    });

    newSocket.on("typing", ({ userId }) => {
      if (userId !== user._id) {
        setOtherUserTyping(true);
      }
    });

    newSocket.on("stop-typing", ({ userId }) => {
      if (userId !== user._id) {
        setOtherUserTyping(false);
      }
    });

    return () => {
      isMounted = false;
      newSocket.off("connect");
      newSocket.off("connect_error");
      newSocket.off("private-message");
      newSocket.off("typing");
      newSocket.off("stop-typing");
      clearTimeout(typingTimeoutRef.current);
    };
  }, [expertId, user?._id, t, showNotification, navigate]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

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
    if (message.trim() && socket && expert && user) {
      const msg = {
        sender: user._id,
        receiver: expertId,
        content: message,
        name: user.fullName || user.name,
        avatar:
          user.avatar ||
          `${defaultAvatar}${encodeURIComponent(user.fullName || user.name)}`,
        role: user.role,
        timestamp: new Date().toISOString(),
        status: "sent",
      };
      socket.emit("private-message", msg);
      setMessages(prev => [...prev, { ...msg, isOwn: true }]);
      setMessage("");
      socket.emit("stop-typing", { userId: user._id, receiver: expertId });
      setIsTyping(false);

      try {
        await axios.post(
          `${process.env.REACT_APP_API_URL}/api/private-messages`,
          msg,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );
      } catch (error) {
        console.error("Error saving private message:", error);
        showNotification(t("chat.sendMessageError"), "error", { once: true });
      }
    }
  };

  const formatTime = timestamp => {
    try {
      const date = new Date(timestamp);
      return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch (e) {
      return "";
    }
  };

  const styles = `
    .private-chat-container {
      display: flex;
      flex-direction: column;
      height: 100vh;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background-color: #f5f5f5;
    }
    .chat-header {
      padding: 16px;
      background-color: #2c3e50;
      color: white;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid #34495e;
    }
    .chat-header h2 {
      margin: 0;
      font-size: 1.2rem;
      font-weight: 600;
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
      padding: 16px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      background-color: #f5f5f5;
    }
    .message {
      margin: 8px 0;
      padding: 10px 16px;
      border-radius: 18px;
      max-width: 75%;
      position: relative;
      word-wrap: break-word;
      line-height: 1.4;
    }
    .message.sent {
      align-self: flex-end;
      background-color: #dcf8c6;
      border-bottom-right-radius: 4px;
      margin-left: auto;
    }
    .message.received {
      align-self: flex-start;
      background-color: #ffffff;
      border-bottom-left-radius: 4px;
      box-shadow: 0 1px 1px rgba(0, 0, 0, 0.1);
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
      display: flex;
      padding: 16px;
      background-color: #fff;
      border-top: 1px solid #e0e0e0;
    }
    .message-input input {
      flex: 1;
      padding: 10px 16px;
      border: 1px solid #e0e0e0;
      border-radius: 24px;
      outline: none;
      font-size: 1rem;
      transition: border-color 0.2s;
    }
    .message-input input:focus {
      border-color: #4CAF50;
    }
    .message-input button {
      margin-left: 12px;
      padding: 10px 20px;
      background-color: #4CAF50;
      color: white;
      border: none;
      border-radius: 24px;
      cursor: pointer;
      font-size: 1rem;
      transition: background-color 0.2s;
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
    .error-state i {
      font-size: 2rem;
      margin-bottom: 10px;
      display: block;
    }
    .empty-messages {
      text-align: center;
      padding: 20px;
      color: #7f8c8d;
    }
    .empty-messages p {
      margin: 8px 0;
    }
    @media (max-width: 600px) {
      .chat-header h2 {
        font-size: 1rem;
      }
      .message {
        max-width: 85%;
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
      <div className="private-chat-container">
        <style>{styles}</style>
        <div className="error-state">
          <i className="icon-error"></i>
          <p>{t("app.pleaseLogin")}</p>
          <button
            className="back-btn"
            onClick={() => navigate("/login")}
            aria-label={t("auth.login")}
          >
            {t("auth.login")}
          </button>
        </div>
      </div>
    );
  }

  if (expertError) {
    return (
      <div className="private-chat-container">
        <style>{styles}</style>
        <div className="error-state">
          <i className="icon-error"></i>
          <p>{t("chat.errorLoadingUsers")}</p>
          <button
            className="back-btn"
            onClick={() => navigate("/chat")}
            aria-label={t("chat.backToChat")}
          >
            {t("chat.backToChat")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="private-chat-container">
      <style>{styles}</style>
      <div className="chat-header">
        <h2>
          {t("chat.title")} {expert ? `with ${expert.name}` : t("chat.loading")}
        </h2>
        <button
          onClick={() => navigate("/chat")}
          className="back-btn"
          aria-label={t("chat.backToChat")}
        >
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
                      (expert
                        ? `${defaultAvatar}${encodeURIComponent(expert.name)}`
                        : defaultAvatar)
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
                    {msg.role
                      ? t(`auth.${msg.role}`)
                      : expert
                      ? t(`auth.${expert.role}`)
                      : t("auth.user")}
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
          aria-label={t("chat.messagePlaceholder")}
        />
        <button type="submit" disabled={!message.trim() || !expert}>
          {t("chat.send")}
        </button>
      </form>
    </div>
  );
};

export default PrivateChat;
