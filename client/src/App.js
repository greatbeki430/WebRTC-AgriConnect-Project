import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { NotificationProvider } from "./components/NotificationContext";
import { AuthProvider, useAuth } from "./components/AuthContext"; // Added useAuth import
import Auth from "./components/Auth";
import Landing from "./components/Landing";
import Dashboard from "./components/Dashboard";
import ExpertList from "./components/ExpertList";
import PrivateChat from "./components/PrivateChat";
import "./App.css";

const AppWrapper = () => {
  return (
    <BrowserRouter>
      <NotificationProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </NotificationProvider>
    </BrowserRouter>
  );
};

const App = () => {
  const { user, loading } = useAuth(); // Now properly defined

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4">
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Auth isRegisterMode={false} />} />
        <Route path="/register" element={<Auth isRegisterMode={true} />} />
        <Route
          path="/app/*"
          element={user ? <Dashboard user={user} /> : <Navigate to="/login" />}
        />
        <Route
          path="/private-chat/:expertId"
          element={
            user ? <PrivateChat user={user} /> : <Navigate to="/login" />
          }
        />
        <Route
          path="/experts"
          element={user ? <ExpertList user={user} /> : <Navigate to="/login" />}
        />
      </Routes>
    </div>
  );
};

export default AppWrapper;
