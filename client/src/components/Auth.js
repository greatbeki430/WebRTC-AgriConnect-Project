import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "./AuthContext";

const Auth = ({ isRegisterMode = false }) => {
  const { t } = useTranslation();
  const { login, register } = useAuth();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    name: "",
    location: "",
    crops: "",
    role: "farmer",
  });
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cropsError, setCropsError] = useState("");

  // Add this effect
  useEffect(() => {
    if (isRegisterMode && formData.crops) {
      if (formData.crops.match(/^-+$/)) {
        setCropsError(t("auth.cropsInvalidCharacters"));
      } else {
        setCropsError("");
      }
    }
  }, [formData.crops, isRegisterMode, t]);

  const navigate = useNavigate();

  const handleChange = e => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const validateForm = () => {
    if (isRegisterMode) {
      // Validate crops
      if (!formData.crops || formData.crops.trim() === "") {
        setError(t("auth.cropsEmpty"));
        return false;
      }

      if (formData.crops.match(/^-+$/)) {
        setError(t("auth.cropsInvalidCharacters"));
        return false;
      }

      const cropsArray = formData.crops
        .split(",")
        .map(c => c.trim())
        .filter(c => c !== "");
      if (cropsArray.length === 0) {
        setError(t("auth.cropsInvalidFormat"));
        return false;
      }
    }
    return true;
  };

  // const handleSubmit = async e => {
  //   e.preventDefault();
  //   setError("");
  //   setIsSubmitting(true);

  //   try {
  //     if (isRegisterMode) {
  //       await register({
  //         ...formData,
  //         crops: formData.crops.split(",").map(crop => crop.trim()),
  //       });
  //       navigate("/login", {
  //         state: { registrationSuccess: true },
  //       });
  //     } else {
  //       await login({
  //         email: formData.email,
  //         password: formData.password,
  //       });
  //       navigate("/app");
  //     }
  //   } catch (err) {
  //     setError(
  //       err.response?.data?.message ||
  //         err.message ||
  //         t(isRegisterMode ? "auth.registerError" : "auth.loginError")
  //     );
  //   } finally {
  //     setIsSubmitting(false);
  //   }
  // };

  const handleSubmit = async e => {
    e.preventDefault();
    setError("");

    // Validate form before submission
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      if (isRegisterMode) {
        await register({
          ...formData,
          crops: formData.crops, // Let AuthContext handle the splitting
        });
        navigate("/login", {
          state: { registrationSuccess: true },
        });
      } else {
        await login({
          email: formData.email,
          password: formData.password,
        });
        navigate("/app");
      }
    } catch (err) {
      // Error will be shown via the notification system from AuthContext
      console.error("Auth error:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div className="auth-container max-w-md mx-auto p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-semibold text-center mb-4">
        {isRegisterMode ? t("auth.register") : t("auth.login")}
      </h2>
      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded text-sm">
          {error.startsWith("auth.") ? t(error) : error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Email Field */}
        <input
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          placeholder={t("auth.emailPlaceholder")}
          className="border p-2 w-full rounded focus:ring-2 focus:ring-green-500 focus:border-transparent"
          required
          autoComplete="email"
        />

        {/* Password Field */}
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder={t("auth.passwordPlaceholder")}
            className="border p-2 w-full rounded focus:ring-2 focus:ring-green-500 focus:border-transparent pr-10"
            required
            minLength="6"
            autoComplete={isRegisterMode ? "new-password" : "current-password"}
          />
          <button
            type="button"
            onClick={togglePasswordVisibility}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
            aria-label={
              showPassword ? t("auth.hidePassword") : t("auth.showPassword")
            }
          >
            {showPassword ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.542 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
                />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                />
              </svg>
            )}
          </button>
        </div>

        {isRegisterMode && (
          <>
            {/* Name Field */}
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder={t("auth.namePlaceholder")}
              className="border p-2 w-full rounded focus:ring-2 focus:ring-green-500 focus:border-transparent"
              required
              autoComplete="name"
            />

            {/* Location Field */}
            <div className="mb-4">
              <input
                type="text"
                name="crops"
                value={formData.crops}
                onChange={handleChange}
                placeholder={t("auth.cropsPlaceholder") + " (comma separated)"}
                className={`border p-2 w-full rounded focus:ring-2 ${
                  cropsError
                    ? "border-red-500 focus:ring-red-500"
                    : "focus:ring-green-500"
                } focus:border-transparent`}
              />
              {cropsError && (
                <p className="text-red-500 text-xs mt-1">{cropsError}</p>
              )}
            </div>

            {/* Crops Field */}
            {/* <input
              type="text"
              name="crops"
              value={formData.crops}
              onChange={handleChange}
              placeholder={t("auth.cropsPlaceholder") + " (comma separated)"}
              className={`border p-2 w-full rounded focus:ring-2 ${
                cropsError
                  ? "border-red-500 focus:ring-red-500"
                  : "focus:ring-green-500"
              } focus:border-transparent`}
            /> */}

            {/* Role Field */}
            <select
              name="role"
              value={formData.role}
              onChange={handleChange}
              className="border p-2 w-full rounded focus:ring-2 focus:ring-green-500 focus:border-transparent"
            >
              <option value="farmer">{t("auth.farmer")}</option>
              <option value="expert">{t("auth.expert")}</option>
            </select>
          </>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className={`bg-green-500 hover:bg-green-600 text-white p-2 rounded w-full transition duration-200 ${
            isSubmitting ? "opacity-70 cursor-not-allowed" : ""
          }`}
        >
          {isSubmitting ? (
            <span className="flex items-center justify-center">
              <svg
                className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
              {isRegisterMode ? t("auth.registering") : t("auth.loggingIn")}
            </span>
          ) : isRegisterMode ? (
            t("auth.register")
          ) : (
            t("auth.login")
          )}
        </button>
      </form>
      <p className="text-center mt-4 text-gray-600">
        {isRegisterMode ? t("auth.haveAccount") : t("auth.noAccount")}
        <Link
          to={isRegisterMode ? "/login" : "/register"}
          className="text-green-600 hover:underline ml-1"
        >
          {isRegisterMode ? t("auth.login") : t("auth.register")}
        </Link>
      </p>
    </div>
  );
};

export default Auth;
