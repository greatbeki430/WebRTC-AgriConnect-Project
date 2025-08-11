import React, { useState, useEffect } from "react";
import { Routes, Route, NavLink, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { io } from "socket.io-client";
import { useNotification } from "./NotificationContext";
import VideoCall from "./VideoCall";
import Chat from "./Chat";
import Whiteboard from "./Whiteboard";
import WeatherMarket from "./WeatherMarket";
import LanguageToggle from "./LanguageToggle";

const Dashboard = ({ user, onLogout }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [socket, setSocket] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [connectionStatus, setConnectionStatus] = useState("disconnected");

  // Initialize socket connection and message listeners
  useEffect(() => {
    if (!user) return;

    console.log("Initializing socket connection...");
    const token = localStorage.getItem("token");
    const newSocket = io(process.env.REACT_APP_API_URL, {
      auth: { token },
      reconnection: true,
      reconnectionAttempts: 5,
      transports: ["websocket"],
    });

    newSocket.on("connect", () => {
      console.log("Socket connected with ID:", newSocket.id);
      setConnectionStatus("connected");
    });

    newSocket.on("disconnect", () => {
      console.log("Socket disconnected");
      setConnectionStatus("disconnected");
    });

    newSocket.on("connect_error", err => {
      console.error("Socket connection error:", err);
      setConnectionStatus(`error: ${err.message}`);
    });

    // Listen for private messages
    newSocket.on("private-message", message => {
      console.log("Received private message:", message);
      if (message.receiver === user._id) {
        setUnreadCount(prev => prev + 1);
        showNotification(
          `New message from ${message.senderName}: ${message.content.substring(
            0,
            30
          )}${message.content.length > 30 ? "..." : ""}`,
          "info",
          {
            action: {
              label: "View Chat",
              onClick: () => {
                navigate(`/private-chat/${message.sender}`);
                setUnreadCount(0);
              },
            },
            persist: true,
            duration: 10000,
          }
        );
      }
    });

    setSocket(newSocket);

    return () => {
      console.log("Cleaning up socket...");
      newSocket.off("private-message");
      newSocket.disconnect();
    };
  }, [user, navigate, showNotification]);

  // Fetch initial data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(
          `${process.env.REACT_APP_API_URL}/api/weather-market`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );
        setData(res.data);
        setError(null);
      } catch (error) {
        console.error("Error fetching weather/market data:", error);
        setError(t("weatherMarket.error"));
      }
    };
    fetchData();
  }, [t]);

  // Debug: Test notification button
  const testNotification = () => {
    showNotification("This is a test notification", "success", {
      action: {
        label: "Test Action",
        onClick: () => console.log("Test action clicked"),
      },
      duration: 5000,
    });
  };

  return (
    <div className="dashboard min-h-screen bg-gray-50">
      {/* Connection status indicator (debug only) */}
      <div
        className={`fixed bottom-4 left-4 p-2 rounded text-xs ${
          connectionStatus === "connected"
            ? "bg-green-500"
            : connectionStatus.startsWith("error")
            ? "bg-red-500"
            : "bg-yellow-500"
        } text-white`}
      >
        Socket: {connectionStatus}
      </div>

      <header className="bg-green-600 text-white p-4 flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white">
          {t("dashboard.title")}
        </h1>
        <div className="flex items-center space-x-6">
          <LanguageToggle />
          <button
            onClick={onLogout}
            className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
            aria-label={t("dashboard.logout")}
          >
            {t("dashboard.logout")}
          </button>
        </div>
      </header>

      <nav className="bg-white shadow-md">
        <ul className="flex space-x-4 p-4 flex-wrap">
          <li>
            <NavLink
              to="/app"
              end
              className={({ isActive }) =>
                `px-4 py-2 rounded ${
                  isActive
                    ? "bg-green-500 text-white"
                    : "text-green-600 hover:bg-green-100"
                }`
              }
            >
              {t("dashboard.overview")}
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/app/video-call"
              className={({ isActive }) =>
                `px-4 py-2 rounded ${
                  isActive
                    ? "bg-green-500 text-white"
                    : "text-green-600 hover:bg-green-100"
                }`
              }
            >
              {t("videoCall.title")}
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/app/chat"
              className={({ isActive }) =>
                `px-4 py-2 rounded relative ${
                  isActive
                    ? "bg-green-500 text-white"
                    : "text-green-600 hover:bg-green-100"
                }`
              }
            >
              {t("chat.title")}
              {unreadCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/app/whiteboard"
              className={({ isActive }) =>
                `px-4 py-2 rounded ${
                  isActive
                    ? "bg-green-500 text-white"
                    : "text-green-600 hover:bg-green-100"
                }`
              }
            >
              {t("whiteboard.title")}
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/app/weather-market"
              className={({ isActive }) =>
                `px-4 py-2 rounded ${
                  isActive
                    ? "bg-green-500 text-white"
                    : "text-green-600 hover:bg-green-100"
                }`
              }
            >
              {t("weatherMarket.title")}
            </NavLink>
          </li>
        </ul>
      </nav>

      <main className="p-4 max-w-4xl mx-auto">
        {/* Debug button - remove in production */}
        <button
          onClick={testNotification}
          className="fixed bottom-4 right-4 bg-blue-500 text-white p-2 rounded text-sm"
        >
          Test Notification
        </button>

        <Routes>
          <Route
            path="/"
            element={
              error ? (
                <p className="text-red-500">{error}</p>
              ) : data ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-green-500">
                    <h2 className="text-xl font-semibold mb-2">
                      {t("weatherMarket.weather")}
                    </h2>
                    <p>
                      {t("weatherMarket.location")}: {data.weather.location}
                    </p>
                    <p>
                      {t("weatherMarket.temperature")}:{" "}
                      {data.weather.temperature}
                    </p>
                    <p>
                      {t("weatherMarket.condition")}: {data.weather.condition}
                    </p>
                  </div>
                  <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-green-500">
                    <h2 className="text-xl font-semibold mb-2">
                      {t("weatherMarket.market")}
                    </h2>
                    <p>
                      {t("weatherMarket.crop")}: {data.market.crop}
                    </p>
                    <p>
                      {t("weatherMarket.price")}: {data.market.price}
                    </p>
                  </div>
                  <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-green-500 md:col-span-2">
                    <h2 className="text-xl font-semibold mb-2">
                      {t("dashboard.quickActions")}
                    </h2>
                    <div className="space-y-2">
                      <NavLink
                        to="/app/video-call"
                        className="block bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
                      >
                        {t("videoCall.startCall")}
                      </NavLink>
                      <NavLink
                        to="/app/chat"
                        className="block bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 relative"
                      >
                        {t("chat.startChat")}
                        {unreadCount > 0 && (
                          <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                            {unreadCount}
                          </span>
                        )}
                      </NavLink>
                      <NavLink
                        to="/app/whiteboard"
                        className="block bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
                      >
                        {t("whiteboard.openWhiteboard")}
                      </NavLink>
                    </div>
                  </div>
                </div>
              ) : (
                <p>{t("weatherMarket.loading")}</p>
              )
            }
          />
          <Route path="/video-call" element={<VideoCall user={user} />} />
          <Route
            path="/chat"
            element={<Chat user={user} setUnreadCount={setUnreadCount} />}
          />
          <Route path="/whiteboard" element={<Whiteboard user={user} />} />
          <Route path="/weather-market" element={<WeatherMarket />} />
        </Routes>
      </main>
    </div>
  );
};

export default Dashboard;
