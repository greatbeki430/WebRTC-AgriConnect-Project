import React from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";

const LanguageToggle = () => {
  const { i18n } = useTranslation();
  const location = useLocation();

  const changeLanguage = lng => {
    console.log(`Changing language to ${lng} on path ${location.pathname}`);
    i18n.changeLanguage(lng);
  };

  return (
    <div className="language-toggle flex space-x-2">
      <button
        onClick={() => changeLanguage("en")}
        className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700"
      >
        English
      </button>
      <button
        onClick={() => changeLanguage("am")}
        className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700"
      >
        አማርኛ
      </button>
      <button
        onClick={() => changeLanguage("om")}
        className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700"
      >
        Afaan Oromo
      </button>
    </div>
  );
};

export default LanguageToggle;
