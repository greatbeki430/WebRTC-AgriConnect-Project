// import React, { useEffect, useState, useRef } from "react";
// import { useTranslation } from "react-i18next";
// import axios from "axios";
// import io from "socket.io-client";
// import { useNavigate } from "react-router-dom";
// import { useNotification } from "./NotificationContext";

// const Chat = ({ user }) => {
//   const { t } = useTranslation();
//   const navigate = useNavigate();
//   const { showNotification } = useNotification();
//   const [room, setRoom] = useState("");
//   const [message, setMessage] = useState("");
//   const [messages, setMessages] = useState([]);
//   const [socket, setSocket] = useState(null);
//   const [activeRoom, setActiveRoom] = useState("");
//   const [joinedUsers, setJoinedUsers] = useState([]);
//   const [typingUsers, setTypingUsers] = useState([]);
//   const [isTyping, setIsTyping] = useState(false);
//   const messagesEndRef = useRef(null);
//   const typingTimeoutRef = useRef(null);

//   const defaultAvatar =
//     "https://ui-avatars.com/api/?background=4CAF50&color=fff&name=";

//   useEffect(() => {
//     const newSocket = io(process.env.REACT_APP_API_URL, {
//       auth: { token: localStorage.getItem("token") },
//       reconnectionAttempts: 5,
//       reconnectionDelay: 1000,
//     });

//     setSocket(newSocket);

//     // Connection handlers
//     newSocket.on("connect", () => {
//       console.log("Socket connected:", newSocket.id);
//       if (activeRoom) {
//         newSocket.emit("join-room", { room: activeRoom, userId: user._id });
//       }
//     });

//     newSocket.on("connect_error", err => {
//       console.error("Connection error:", err);
//     });

//     newSocket.on("disconnect", reason => {
//       console.log("Socket disconnected:", reason);
//     });

//     // Message handlers
//     newSocket.on("message", msg => {
//       setMessages(prev => {
//         const exists = prev.some(
//           m =>
//             m._id === msg._id ||
//             (m.content === msg.content && m.timestamp === msg.timestamp)
//         );
//         return exists ? prev : [...prev, msg];
//       });
//     });

//     // User activity handlers
//     newSocket.on("user-joined", userData => {
//       setJoinedUsers(prev => {
//         const exists = prev.some(u => u._id === userData._id);
//         return exists ? prev : [...prev, userData];
//       });

//       if (userData._id !== user._id) {
//         const notification = {
//           _id: Date.now().toString(),
//           content: `${userData.fullName || userData.name} joined`,
//           isNotification: true,
//           timestamp: new Date().toISOString(),
//         };
//         setMessages(prev => [...prev, notification]);
//       }
//     });

//     newSocket.on("user-left", ({ userId, fullName, name }) => {
//       setJoinedUsers(prev => {
//         const leavingUser = prev.find(u => u._id === userId);
//         if (leavingUser && userId !== user._id) {
//           setMessages(prevMsgs => [
//             ...prevMsgs,
//             {
//               _id: Date.now().toString(),
//               content: `${fullName || name} left`,
//               isNotification: true,
//               timestamp: new Date().toISOString(),
//             },
//           ]);
//         }
//         return prev.filter(u => u._id !== userId);
//       });
//     });

//     newSocket.on("room-users", ({ users, room }) => {
//       console.log("Room users update received:", users, "for room:", room);
//       if (room === activeRoom) {
//         console.log("Updating joined users for active room");
//         setJoinedUsers(users);
//       }
//     });

//     // Typing indicators
//     newSocket.on("typing", userId => {
//       if (userId !== user._id) {
//         setTypingUsers(prev => [...new Set([...prev, userId])]);
//       }
//     });

//     newSocket.on("stop-typing", userId => {
//       setTypingUsers(prev => prev.filter(id => id !== userId));
//     });

//     // Reconnection handler
//     newSocket.on("reconnect", () => {
//       console.log("Reconnected to socket");
//       if (activeRoom) {
//         newSocket.emit("join-room", { room: activeRoom, userId: user._id });
//       }
//     });

//     // Cleanup function
//     return () => {
//       console.log("Cleaning up socket...");
//       newSocket.off("connect");
//       newSocket.off("connect_error");
//       newSocket.off("disconnect");
//       newSocket.off("message");
//       newSocket.off("user-joined");
//       newSocket.off("user-left");
//       newSocket.off("room-users");
//       newSocket.off("typing");
//       newSocket.off("stop-typing");
//       newSocket.off("reconnect");
//       newSocket.disconnect();
//       clearTimeout(typingTimeoutRef.current);
//     };
//   }, [activeRoom, user._id]); // Dependencies

//   const handleNewMessage = msg => {
//     setMessages(prev => {
//       const exists = prev.some(
//         m =>
//           m._id === msg._id ||
//           (m.content === msg.content && m.timestamp === msg.timestamp)
//       );
//       return exists ? prev : [...prev, msg];
//     });
//   };

//   const handleUserJoined = userData => {
//     setJoinedUsers(prev => {
//       // Check if user already exists
//       const exists = prev.some(u => u._id === userData._id);
//       return exists ? prev : [...prev, userData];
//     });

//     // Only show notification for other users
//     if (userData._id !== user._id) {
//       const notification = {
//         _id: Date.now().toString(),
//         content: `${userData.fullName || userData.name} joined`,
//         isNotification: true,
//         timestamp: new Date().toISOString(),
//       };
//       setMessages(prev => [...prev, notification]);
//     }
//   };

//   const handleUserLeft = userId => {
//     setJoinedUsers(prev => prev.filter(u => u._id !== userId));

//     const leavingUser = joinedUsers.find(u => u._id === userId);
//     if (leavingUser && userId !== user._id) {
//       const notification = {
//         _id: Date.now().toString(),
//         content: `${leavingUser.fullName || leavingUser.name} left`,
//         isNotification: true,
//         timestamp: new Date().toISOString(),
//       };
//       setMessages(prev => [...prev, notification]);
//     }
//   };

//   const handleRoomUsers = users => {
//     setJoinedUsers(users);
//   };

//   const handleTyping = userId => {
//     if (userId !== user._id) {
//       setTypingUsers(prev => [...new Set([...prev, userId])]);
//     }
//   };

//   const handleStopTyping = userId => {
//     setTypingUsers(prev => prev.filter(id => id !== userId));
//   };

//   useEffect(() => {
//     messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
//   }, [messages]);

//   // const startPrivateChat = targetUser => {
//   //   if (user.role === "farmer" && targetUser.role === "expert") {
//   //     navigate(`/private-chat/${targetUser._id}`);
//   //   } else if (user.role === "expert" && targetUser.role === "farmer") {
//   //     navigate(`/private-chat/${targetUser._id}`);
//   //   } else {
//   //     alert(t("chat.privateChatNotAllowed"));
//   //   }
//   // };

//   const startPrivateChat = targetUser => {
//     if (user.role === "farmer" && targetUser.role === "expert") {
//       navigate(`/private-chat/${targetUser._id}`);
//     } else if (user.role === "expert" && targetUser.role === "farmer") {
//       navigate(`/private-chat/${targetUser._id}`);
//     } else {
//       showNotification("chat.privateChatNotAllowed", "warning");
//     }
//   };

//   const handleJoinRoom = async e => {
//     e.preventDefault();
//     if (room && socket) {
//       try {
//         // Clear previous state
//         setMessages([]);
//         setJoinedUsers([]);
//         setTypingUsers([]);

//         // Emit join event
//         socket.emit("join-room", { room, userId: user._id });

//         // Add welcome message as a proper notification
//         const welcomeMsg = {
//           _id: `welcome-${Date.now()}`,
//           content: `${t("chat.welcomeMessage")} ${room}`,
//           isNotification: true,
//           timestamp: new Date().toISOString(),
//           persistent: true, // Add this flag for important notifications
//         };

//         // Use setTimeout to ensure the message appears after the room is joined
//         setTimeout(() => {
//           setMessages(prev => [...prev, welcomeMsg]);
//         }, 300);

//         setActiveRoom(room);
//         setRoom("");
//       } catch (error) {
//         console.error("Error joining room:", error);
//         showNotification("chat.roomJoinError", "error");
//       }
//     }
//   };

// const renderUserList = () => {
//   try {
//     console.log("Rendering user list:", joinedUsers); // Debug log
//     return joinedUsers.length > 0 ? (
//       <div className="user-list-container">
//         {joinedUsers.map(userObj => {
//           if (!userObj || !userObj._id) return null;

//           const userName = userObj.fullName || userObj.name || "Unknown User";
//           const userRole = userObj.role || "user"; // Fallback to "user"
//           const isTyping = typingUsers.includes(userObj._id);
//           const isCurrentUser = userObj._id === user._id;

//           const canStartPrivateChat =
//             !isCurrentUser &&
//             ((user.role === "farmer" && userObj.role === "expert") ||
//               (user.role === "expert" && userObj.role === "farmer"));

//               console.log("canStartPrivateChat:", {
//                 isCurrentUser,
//                 userRole: user.role,
//                 targetUserRole: userObj.role,
//                 canStartPrivateChat,
//               });

//           return (
//             <div
//               key={userObj._id}
//               className={`user-item ${isCurrentUser ? "current-user" : ""}`}
//             >
//               <div className="user-avatar">
//                 <img
//                   src={
//                     userObj.avatar ||
//                     `${defaultAvatar}${encodeURIComponent(userName)}`
//                   }
//                   alt={userName}
//                   onError={e => {
//                     e.target.src = `${defaultAvatar}${encodeURIComponent(
//                       userName
//                     )}`;
//                   }}
//                 />
//                 {isTyping && (
//                   <div className="typing-animation">
//                     <span></span>
//                     <span></span>
//                     <span></span>
//                   </div>
//                 )}
//               </div>
//               <div className="user-info">
//                 <div className="user-name-line">
//                   <span className="user-name" title={userName}>
//                     {userName}
//                     {isCurrentUser && <span className="you-badge"> (You)</span>}
//                   </span>
//                 </div>
//                 <div className="user-meta">
//                   <span className={`user-role ${userRole}`}>
//                     {userRole === "farmer"
//                       ? t("auth.farmer")
//                       : userRole === "expert"
//                       ? t("auth.expert")
//                       : t("auth.user")}
//                   </span>
//                   {canStartPrivateChat && (
//                     <button
//                       onClick={() => startPrivateChat(userObj)}
//                       className="private-chat-btn"
//                       title={t("chat.startPrivateChat")}
//                     >
//                       {t("chat.startPrivateChat")}
//                     </button>
//                   )}
//                 </div>
//               </div>
//             </div>
//           );
//         })}
//       </div>
//     ) : (
//       <div className="empty-state">
//         <i className="icon-users"></i>
//         <p>{t("chat.noActiveUsers")}</p>
//       </div>
//     );
//   } catch (error) {
//     console.error("Error rendering user list:", error);
//     return (
//       <div className="error-state">
//         <i className="icon-error"></i>
//         <p>{t("chat.errorLoadingUsers")}</p>
//       </div>
//     );
//   }
// };
//   // Add this CSS (either in your stylesheet or as a style tag)
//   const styles = `
//   /* Chat App Layout */
//   .chat-app {
//     display: flex;
//     height: 100vh;
//     font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
//   }

//   /* Sidebar Styles */
//  .chat-sidebar {
//   width: 280px;
//   border-right: 1px solid #e0e0e0;
//   background-color: #2c3e50; /* Dark blue-gray */
//   color: white; /* White text for contrast */
//   display: flex;
//   flex-direction: column;
// }

//   .sidebar-header {
//     padding: 16px;
//     border-bottom: 1px solid #e0e0e0;
//     background-color: #fff;
//   }

//  .sidebar-header h3 {
//   margin: 0;
//   font-size: 1.1rem;
//   font-weight: 600; /* Make it bolder */
// }

//   /* User List Styles */
//   .user-list-container {
//     padding: 8px 0;
//     max-height: calc(100vh - 150px);
//     overflow-y: auto;
//     flex-grow: 1;
//   }

//  .user-item {
//   display: flex;
//   align-items: center;
//   padding: 12px 16px; /* More padding */
//   margin: 4px 8px;
//   border-radius: 8px;
//   transition: all 0.2s;
//   cursor: pointer;
//   background-color: rgba(255, 255, 255, 0.05); /* Slight highlight */
// }

// .user-item:hover {
//   background-color: rgba(255, 255, 255, 0.1); /* Brighter on hover */
// }

//  .user-item.current-user {
//   background-color: rgba(46, 204, 113, 0.2); /* Green tint for current user */
// }

//   .user-avatar {
//     position: relative;
//     margin-right: 12px;
//   }

//   .user-avatar img {
//   width: 42px;
//   height: 42px;
//   border-radius: 50%;
//   object-fit: cover;
//   border: 2px solid #3498db; /* Blue border */
//   box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
// }

//   .typing-animation {
//     position: absolute;
//     bottom: -5px;
//     right: -5px;
//     display: flex;
//     align-items: center;
//     justify-content: center;
//     background: white;
//     border-radius: 12px;
//     padding: 2px 6px;
//     box-shadow: 0 1px 2px rgba(0,0,0,0.1);
//   }

//   // .typing-animation span {
//   //   display: inline-block;
//   //   width: 6px;
//   //   height: 6px;
//   //   border-radius: 50%;
//   //   background-color: #4CAF50;
//   //   margin: 0 2px;
//   //   animation: typing 1.4s infinite ease-in-out;
//   // }

//   .typing-animation span {
//   background-color: #2ecc71; /* Bright green */
//   width: 8px;
//   height: 8px;
// }

//   @keyframes typing {
//     0%, 60%, 100% { transform: translateY(0); }
//     30% { transform: translateY(-4px); }
//   }

//   .user-info {
//     flex: 1;
//     min-width: 0;
//   }

//   .user-name-line {
//     display: flex;
//     align-items: center;
//     margin-bottom: 4px;
//   }

//   .user-name {
//     font-weight: 500;
//     white-space: nowrap;
//     overflow: hidden;
//     text-overflow: ellipsis;
//     max-width: 150px;
//   }

//   .user-meta {
//     display: flex;
//     align-items: center;
//     gap: 8px;
//   }

//   .user-role {
//     font-size: 0.75rem;
//     padding: 2px 6px;
//     border-radius: 4px;
//     text-transform: capitalize;
//   }

//   .user-role.farmer {
//   background-color: #27ae60; /* Brighter green */
//   color: white;
// }

//  .user-role.expert {
//   background-color: #2980b9; /* Brighter blue */
//   color: white;
// }

//  .private-chat-btn {
//   font-size: 0.75rem;
//   padding: 4px 10px;
//   background-color: #e67e22;
//   color: white;
//   border: none;
//   border-radius: 12px;
//   cursor: pointer;
//   transition: all 0.2s;
// }

//   .private-chat-btn:hover {
//   background-color: #d35400; /* Darker orange */
//   transform: translateY(-1px); /* Slight lift */
// }

//   .typing-indicator {
//     font-size: 0.75rem;
//     color: #666;
//     margin-left: 8px;
//     font-style: italic;
//   }

//   /* Main Chat Area */
//   .chat-main {
//     flex: 1;
//     display: flex;
//     flex-direction: column;
//     background-color: #f5f5f5;
//   }

//  .sidebar-header {
//   padding: 16px;
//   background-color: #1a2634; /* Slightly darker than sidebar */
//   color: white;
//   border-bottom: 1px solid #34495e;
// }

//   .chat-header h2 {
//     margin: 0;
//     font-size: 1.2rem;
//     color: #333;
//   }

//   .leave-room-btn {
//     background-color: #f44336;
//     color: white;
//     border: none;
//     padding: 6px 12px;
//     border-radius: 4px;
//     cursor: pointer;
//     font-size: 0.9rem;
//     transition: background-color 0.2s;
//   }

//   .leave-room-btn:hover {
//     background-color: #d32f2f;
//   }

//   /* Messages Container */
//   .messages-container {
//     flex: 1;
//     padding: 16px;
//     overflow-y: auto;
//     display: flex;
//     flex-direction: column;
//   }

//   /* Message Styles */
//   .message {
//     margin: 8px 0;
//     padding: 10px 16px;
//     border-radius: 18px;
//     max-width: 75%;
//     position: relative;
//     word-wrap: break-word;
//     line-height: 1.4;
//   }

//   .message.sent {
//     align-self: flex-end;
//     background-color: #dcf8c6;
//     border-bottom-right-radius: 4px;
//     margin-left: auto;
//   }

//   .message.received {
//     align-self: flex-start;
//     background-color: #ffffff;
//     border-bottom-left-radius: 4px;
//     box-shadow: 0 1px 1px rgba(0, 0, 0, 0.1);
//   }

//   /* Notification Styles */
//   .message.notification {
//     align-self: center;
//     background-color: #f8f9fa;
//     border-left: 4px solid #6c757d;
//     padding: 8px 16px;
//     margin: 12px auto;
//     border-radius: 4px;
//     font-style: italic;
//     color: #6c757d;
//     max-width: 90%;
//     text-align: center;
//     font-size: 0.9rem;
//   }

//   .message.notification.persistent {
//     background-color: #e2f0fd;
//     border-left-color: #0d6efd;
//     color: #0a58ca;
//   }

//   .notification-content {
//     display: flex;
//     flex-direction: column;
//     align-items: center;
//   }

//   .notification-time {
//     font-size: 0.7rem;
//     color: #6c757d;
//     margin-top: 4px;
//   }

//   /* Message Sender Info */
//   .message-sender {
//     display: flex;
//     align-items: center;
//     margin-bottom: 4px;
//   }

//   .sender-avatar {
//     width: 24px;
//     height: 24px;
//     border-radius: 50%;
//     margin-right: 8px;
//   }

//   .sender-name {
//     font-weight: 500;
//     font-size: 0.8rem;
//     margin-right: 8px;
//   }

//   .sender-role {
//     font-size: 0.7rem;
//     padding: 2px 4px;
//     border-radius: 4px;
//     background-color: #f0f0f0;
//   }

//   /* Message Content */
//   .message-content {
//     display: flex;
//     flex-direction: column;
//   }

//   .message-text {
//     line-height: 1.4;
//   }

//   .message-meta {
//     display: flex;
//     justify-content: flex-end;
//     align-items: center;
//     margin-top: 4px;
//   }

//   .message-time {
//     font-size: 0.7rem;
//     color: #666;
//   }

//   .message-status {
//     margin-left: 4px;
//   }

//   .read-indicator {
//     color: #4CAF50;
//     font-size: 0.8rem;
//   }

//   .delivered-indicator {
//     color: #999;
//     font-size: 0.8rem;
//   }

// .empty-state {
//   color: #bdc3c7; /* Light gray */
//   padding: 20px;
//   text-align: center;
// }

//   .empty-state i {
//   color: #7f8c8d;
// }

//   .empty-state p {
//     margin: 0;
//   }

//   .empty-state-hint {
//     font-size: 0.8rem;
//     margin-top: 8px;
//     color: #999;
//   }

//   /* Message Input */
//   .message-input {
//     display: flex;
//     padding: 16px;
//     background-color: #fff;
//     border-top: 1px solid #e0e0e0;
//   }

//   .message-input input {
//     flex: 1;
//     padding: 10px 16px;
//     border: 1px solid #e0e0e0;
//     border-radius: 24px;
//     outline: none;
//     font-size: 1rem;
//     transition: border-color 0.2s;
//   }

//   .message-input input:focus {
//     border-color: #4CAF50;
//   }

//   .message-input button {
//     margin-left: 12px;
//     padding: 10px 20px;
//     background-color: #4CAF50;
//     color: white;
//     border: none;
//     border-radius: 24px;
//     cursor: pointer;
//     font-size: 1rem;
//     transition: background-color 0.2s;
//   }

//   .message-input button:disabled {
//     background-color: #cccccc;
//     cursor: not-allowed;
//   }

//   .message-input button:hover:not(:disabled) {
//     background-color: #3e8e41;
//   }

//   /* Error State */
//   .error-state {
//     text-align: center;
//     padding: 20px;
//     color: #f44336;
//   }

//   .error-state i {
//     font-size: 2rem;
//     margin-bottom: 10px;
//     display: block;
//   }

//   .retry-btn {
//     margin-top: 10px;
//     padding: 6px 12px;
//     background-color: #f0f0f0;
//     border: none;
//     border-radius: 4px;
//     cursor: pointer;
//     transition: background-color 0.2s;
//   }

//   .retry-btn:hover {
//     background-color: #e0e0e0;
//   }

//   /* Room Join Form */
//   .room-join {
//     display: flex;
//     justify-content: center;
//     align-items: center;
//     height: 100%;
//   }

//   .room-join form {
//     display: flex;
//     flex-direction: column;
//     gap: 16px;
//     width: 300px;
//     padding: 24px;
//     background-color: white;
//     border-radius: 8px;
//     box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
//   }

//   .room-join input {
//     padding: 12px 16px;
//     border: 1px solid #e0e0e0;
//     border-radius: 4px;
//     font-size: 1rem;
//   }

//   .room-join button {
//     padding: 12px;
//     background-color: #4CAF50;
//     color: white;
//     border: none;
//     border-radius: 4px;
//     cursor: pointer;
//     font-size: 1rem;
//     transition: background-color 0.2s;
//   }

//   .room-join button:hover {
//     background-color: #3e8e41;
//   }
// `;

//   const handleMessageChange = e => {
//     setMessage(e.target.value);

//     if (!isTyping) {
//       socket.emit("typing", { room: activeRoom, userId: user._id });
//       setIsTyping(true);
//     }

//     clearTimeout(typingTimeoutRef.current);
//     typingTimeoutRef.current = setTimeout(() => {
//       socket.emit("stop-typing", { room: activeRoom, userId: user._id });
//       setIsTyping(false);
//     }, 2000);
//   };

//   const handleSendMessage = async e => {
//     e.preventDefault();
//     if (message && activeRoom && socket) {
//       const msg = {
//         userId: user._id,
//         room: activeRoom,
//         content: message,
//         name: user.fullName || user.name,
//         avatar:
//           user.avatar ||
//           `${defaultAvatar}${encodeURIComponent(user.fullName || user.name)}`,
//         timestamp: new Date().toISOString(),
//       };
//       socket.emit("message", msg);
//       try {
//         await axios.post(
//           `${process.env.REACT_APP_API_URL}/api/chat/message`,
//           msg,
//           {
//             headers: {
//               Authorization: `Bearer ${localStorage.getItem("token")}`,
//             },
//           }
//         );
//         setMessage("");
//         socket.emit("stop-typing", { room: activeRoom, userId: user._id });
//         setIsTyping(false);
//       } catch (error) {
//         console.error("Error sending message:", error);
//       }
//     }
//   };

//   const formatTime = timestamp => {
//     try {
//       const date = new Date(timestamp);
//       return date.toLocaleTimeString([], {
//         hour: "2-digit",
//         minute: "2-digit",
//       });
//     } catch (e) {
//       return "";
//     }
//   };

//   const handleLeaveRoom = () => {
//     if (socket && activeRoom) {
//       try {
//         // Emit leave event to server
//         socket.emit("leave-room", {
//           room: activeRoom,
//           userId: user._id,
//         });

//         // Clear local state
//         setActiveRoom("");
//         setMessages([]);
//         setJoinedUsers([]);
//         setTypingUsers([]);

//         // Show confirmation notification
//         showNotification("chat.leftRoom", "info");
//       } catch (error) {
//         console.error("Error leaving room:", error);
//         showNotification("chat.leaveRoomError", "error");
//       }
//     }
//   };

//   return (
//     <div className="chat-app">
//       <style>{styles}</style>
//       {/* Sidebar */}
//       <div className="chat-sidebar">
//         <div className="sidebar-header">
//           <h3>
//             {t("chat.activeUsers")} ({joinedUsers.length})
//           </h3>
//         </div>
//         <div className="user-list">{renderUserList()}</div>
//       </div>

//       {/* Main Chat Area */}
//       <div className="chat-main">
//         <div className="chat-header">
//           {activeRoom ? (
//             <>
//               <h2>{activeRoom}</h2>
//               <button
//                 onClick={handleLeaveRoom}
//                 className="leave-room-btn"
//                 aria-label={t("chat.leaveRoom")}
//               >
//                 {t("chat.leaveRoom")}
//               </button>
//             </>
//           ) : (
//             <h2>{t("chat.title")}</h2>
//           )}
//         </div>

//         {!activeRoom ? (
//           <div className="room-join">
//             <form onSubmit={handleJoinRoom}>
//               <input
//                 type="text"
//                 value={room}
//                 onChange={e => setRoom(e.target.value)}
//                 placeholder={t("chat.roomPlaceholder")}
//                 required
//               />
//               <button type="submit">{t("chat.joinRoom")}</button>
//             </form>
//           </div>
//         ) : (
//           <>
//             <div className="messages-container">
//               {messages.length > 0 ? (
//                 messages.map(msg => (
//                   <div
//                     key={msg._id || msg.timestamp} // Fallback to timestamp if no _id
//                     className={`message ${
//                       msg.isNotification ? "notification" : ""
//                     } ${msg.persistent ? "persistent" : ""} ${
//                       msg.userId === user._id ? "sent" : "received"
//                     }`}
//                   >
//                     {msg.isNotification ? (
//                       <div className="notification-content">
//                         {msg.content}
//                         <div className="notification-time">
//                           {formatTime(msg.timestamp)}
//                         </div>
//                       </div>
//                     ) : (
//                       <>
//                         {msg.userId !== user._id && (
//                           <div className="message-sender">
//                             <img
//                               src={
//                                 msg.avatar ||
//                                 `${defaultAvatar}${encodeURIComponent(
//                                   msg.name
//                                 )}`
//                               }
//                               alt={msg.name}
//                               className="sender-avatar"
//                               onError={e => {
//                                 e.target.src = `${defaultAvatar}${encodeURIComponent(
//                                   msg.name
//                                 )}`;
//                               }}
//                             />
//                             <span className="sender-name">{msg.name}</span>
//                             <span className="sender-role">
//                               {msg.role ? t(`auth.${msg.role}`) : ""}
//                             </span>
//                           </div>
//                         )}
//                         <div className="message-content">
//                           <div className="message-text">{msg.content}</div>
//                           <div className="message-meta">
//                             <div className="message-time">
//                               {formatTime(msg.timestamp)}
//                             </div>
//                             {msg.userId === user._id && (
//                               <div className="message-status">
//                                 {msg.status === "read" ? (
//                                   <span className="read-indicator">✓✓</span>
//                                 ) : msg.status === "delivered" ? (
//                                   <span className="delivered-indicator">✓</span>
//                                 ) : null}
//                               </div>
//                             )}
//                           </div>
//                         </div>
//                       </>
//                     )}
//                   </div>
//                 ))
//               ) : (
//                 <div className="empty-messages">
//                   <p>{t("chat.noMessages")}</p>
//                   <p>{t("chat.startConversation")}</p>
//                 </div>
//               )}
//               <div ref={messagesEndRef} />
//             </div>

//             <form onSubmit={handleSendMessage} className="message-input">
//               <input
//                 type="text"
//                 value={message}
//                 onChange={handleMessageChange}
//                 placeholder={t("chat.messagePlaceholder")}
//                 disabled={!activeRoom}
//               />
//               <button type="submit" disabled={!activeRoom || !message.trim()}>
//                 {t("chat.send")}
//               </button>
//             </form>
//           </>
//         )}
//       </div>
//     </div>
//   );
// };

// export default Chat;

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
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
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

  const startPrivateChat = targetUser => {
    if (
      (user.role === "farmer" && targetUser.role === "expert") ||
      (user.role === "expert" && targetUser.role === "farmer")
    ) {
      navigate(`/private-chat/${targetUser._id}`);
    } else {
      showNotification(t("chat.privateChatNotAllowed"), "warning");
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
