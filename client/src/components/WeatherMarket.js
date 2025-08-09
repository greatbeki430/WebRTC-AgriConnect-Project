import React, { useEffect, useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import axios from "axios";

const WeatherMarket = () => {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [city, setCity] = useState("Addis Ababa"); // Default city
  const [country, setCountry] = useState("ET"); // Default country (Ethiopia)
  const [isLoading, setIsLoading] = useState(false); // Loading state

  // Fetch data function
  const fetchData = useCallback(async () => {
    if (!city || !country) {
      setError(t("weatherMarket.error"));
      return;
    }
    setIsLoading(true);
    try {
      const res = await axios.get(
        `${
          process.env.REACT_APP_API_URL
        }/api/weather-market?city=${encodeURIComponent(
          city
        )}&country=${encodeURIComponent(country)}`,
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
    } finally {
      setIsLoading(false);
    }
  }, [city, country]); // Dependencies for fetchData

  useEffect(() => {
    let mounted = true; // Flag to prevent state updates on unmounted component

    if (mounted) {
      fetchData();
    }

    return () => {
      mounted = false; // Cleanup on unmount
    };
  }, [fetchData]); // Use fetchData as dependency

  const handleCityChange = e => {
    setCity(e.target.value);
  };

  const handleCountryChange = e => {
    setCountry(e.target.value);
  };

  const handleSubmit = e => {
    e.preventDefault();
    if (!city || !country) {
      setError(t("weatherMarket.error"));
      return;
    }
    fetchData(); // Manually trigger fetch on submit
  };

  return (
    <div className="weather-market-container max-w-md mx-auto bg-white p-6 rounded-lg shadow-md border border-green-500">
      <h2 className="text-xl font-semibold mb-4">{t("weatherMarket.title")}</h2>
      <form onSubmit={handleSubmit} className="mb-4">
        <input
          type="text"
          value={city}
          onChange={handleCityChange}
          placeholder={t("weatherMarket.location")}
          className="border p-2 rounded w-full mb-2"
          disabled={isLoading}
        />
        <input
          type="text"
          value={country}
          onChange={handleCountryChange}
          placeholder={t("weatherMarket.country")}
          className="border p-2 rounded w-full mb-2"
          disabled={isLoading}
        />
        <button
          type="submit"
          className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
          disabled={isLoading}
        >
          {t("weatherMarket.getWeather")}
        </button>
      </form>
      {isLoading ? (
        <p>{t("weatherMarket.loading")}</p>
      ) : error ? (
        <p className="text-red-500">{error}</p>
      ) : data ? (
        <div className="grid grid-cols-1 gap-4">
          <div className="bg-gray-50 p-4 rounded">
            <h3 className="text-lg font-medium">
              {t("weatherMarket.weather")}
            </h3>
            <p>
              {t("weatherMarket.location")}: {data.weather.location}
            </p>
            <p>
              {t("weatherMarket.temperature")}: {data.weather.temperature}
            </p>
            <p>
              {t("weatherMarket.condition")}: {data.weather.condition}
            </p>
          </div>
          <div className="bg-gray-50 p-4 rounded">
            <h3 className="text-lg font-medium">{t("weatherMarket.market")}</h3>
            <p>
              {t("weatherMarket.crop")}: {data.market.crop}
            </p>
            <p>
              {t("weatherMarket.price")}: {data.market.price}
            </p>
          </div>
        </div>
      ) : (
        <p>{t("weatherMarket.loading")}</p>
      )}
    </div>
  );
};

export default WeatherMarket;
