import React, { createContext, useContext, useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useNotification } from "./NotificationContext";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const { t } = useTranslation();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { showNotification } = useNotification(); // Always call hook at top level

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");

    if (token && userData) {
      try {
        setUser(JSON.parse(userData));

        // Verify token is still valid
        axios
          .get(`${process.env.REACT_APP_API_URL}/api/auth/verify`, {
            headers: { Authorization: `Bearer ${token}` },
          })
          .catch(() => {
            handleLogout();
          });
      } catch (error) {
        console.error("Error parsing user data:", error);
        localStorage.removeItem("user");
      }
    }
    setLoading(false);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  const login = async credentials => {
    try {
      const response = await axios.post(
        `${process.env.REACT_APP_API_URL}/api/auth/login`,
        credentials
      );
      localStorage.setItem("token", response.data.token);
      localStorage.setItem("user", JSON.stringify(response.data.user));
      setUser(response.data.user);
      showNotification("Login successful", "success");
      return response.data;
    } catch (error) {
      const message = error.response?.data?.message || "Login failed";
      showNotification(message, "error");
      throw error;
    }
  };

  const register = async userData => {
    try {
      // Validate crops before sending to API
      if (!userData.crops || userData.crops.trim() === "") {
        throw new Error("auth.cropsEmpty");
      }

      // Check if crops only contains dashes or invalid characters
      if (userData.crops.match(/^-+$/)) {
        throw new Error("auth.cropsInvalidCharacters");
      }

      const cropsArray =
        typeof userData.crops === "string"
          ? userData.crops
              .split(",")
              .map(c => c.trim())
              .filter(c => c !== "")
          : [];

      if (cropsArray.length === 0) {
        throw new Error("auth.cropsInvalidFormat");
      }
      const response = await axios.post(
        `${process.env.REACT_APP_API_URL}/api/auth/register`,
        {
          ...userData,
          crops: userData.crops
            ? userData.crops.split(",").map(crop => crop.trim())
            : [],
        }
      );
      showNotification("Registration successful", "success");
      return response.data;
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.message ||
        t("auth.registerError");
      showNotification(message, "error");
      throw error;
    }
  };

  const logout = () => {
    handleLogout();
    showNotification("Logged out successfully", "info");
    navigate("/login");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
