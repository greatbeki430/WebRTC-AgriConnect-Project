import React, { useState, useEffect } from "react";
import { Routes, Route, NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import VideoCall from "./VideoCall";
import Chat from "./Chat";
import Whiteboard from "./Whiteboard";
import WeatherMarket from "./WeatherMarket";
import LanguageToggle from "./LanguageToggle";

const Dashboard = ({ user, onLogout }) => {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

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
  }, []);

  return (
    <div className="dashboard min-h-screen bg-gray-50">
      <header className="bg-green-600 text-white p-4 flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white">{t("dashboard.title")}</h1>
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
              aria-current={({ isActive }) => (isActive ? "page" : undefined)}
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
              aria-current={({ isActive }) => (isActive ? "page" : undefined)}
            >
              {t("videoCall.title")}
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/app/chat"
              className={({ isActive }) =>
                `px-4 py-2 rounded ${
                  isActive
                    ? "bg-green-500 text-white"
                    : "text-green-600 hover:bg-green-100"
                }`
              }
              aria-current={({ isActive }) => (isActive ? "page" : undefined)}
            >
              {t("chat.title")}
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
              aria-current={({ isActive }) => (isActive ? "page" : undefined)}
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
              aria-current={({ isActive }) => (isActive ? "page" : undefined)}
            >
              {t("weatherMarket.title")}
            </NavLink>
          </li>
        </ul>
      </nav>
      <main className="p-4 max-w-4xl mx-auto">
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
                        className="block bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
                      >
                        {t("chat.startChat")}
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
          <Route path="/chat" element={<Chat user={user} />} />
          <Route path="/whiteboard" element={<Whiteboard user={user} />} />
          <Route path="/weather-market" element={<WeatherMarket />} />
        </Routes>
      </main>
    </div>
  );
};

export default Dashboard;
