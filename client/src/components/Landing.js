import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import LanguageToggle from "./LanguageToggle";

const Landing = () => {
  const { t } = useTranslation();

  return (
    <div className="bg-gray-50 min-h-screen relative">
      {/* Language Toggle - Moved to top-right corner with better styling */}
      <div className="absolute top-6 right-6 z-50">
        <LanguageToggle className="bg-white/90 backdrop-blur-sm rounded-full p-2 shadow-lg hover:bg-white transition-all" />
      </div>

      {/* Hero Section */}
      <section
        className="relative mx-4 mt-10 rounded-2xl overflow-hidden shadow-xl"
        style={{
          backgroundImage:
            "linear-gradient(rgba(0, 0, 0, 0.6), rgba(0, 0, 0, 0.6)), url('https://images.unsplash.com/photo-1500382017468-9049fed747ef?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          minHeight: "75vh",
        }}
      >
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
          <div className="max-w-3xl">
            <h1 className="text-4xl md:text-6xl font-bold mb-6 text-white">
              {t("landing.heroTitle")}
            </h1>
            <p className="text-xl md:text-2xl mb-10 text-gray-50">
              {t("landing.heroSubtitle")}
            </p>

            {/* Centered Button Group */}
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Link
                to="/login"
                className="bg-white text-green-600 px-8 py-4 rounded-xl font-bold hover:bg-green-50 transition-all text-lg shadow-lg hover:shadow-xl transform hover:-translate-y-1"
              >
                {t("landing.login")}
              </Link>
              <Link
                to="/register"
                className="bg-green-700 text-white px-8 py-4 rounded-xl font-bold hover:bg-green-800 transition-all text-lg shadow-lg hover:shadow-xl transform hover:-translate-y-1"
              >
                {t("landing.register")}
              </Link>
            </div>
          </div>
        </div>
      </section>
      <section className="py-12">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-semibold text-center mb-8">
            {t("landing.featuresTitle")}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="feature-card bg-white p-6 rounded-lg shadow-md">
              <h3 className="text-xl font-semibold mb-2">
                {t("landing.feature1Title")}
              </h3>
              <p>{t("landing.feature1Desc")}</p>
            </div>
            <div className="feature-card bg-white p-6 rounded-lg shadow-md">
              <h3 className="text-xl font-semibold mb-2">
                {t("landing.feature2Title")}
              </h3>
              <p>{t("landing.feature2Desc")}</p>
            </div>
            <div className="feature-card bg-white p-6 rounded-lg shadow-md">
              <h3 className="text-xl font-semibold mb-2">
                {t("landing.feature3Title")}
              </h3>
              <p>{t("landing.feature3Desc")}</p>
            </div>
          </div>
        </div>
      </section>
      <section className="cta-section">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-2xl font-semibold mb-4">
            {t("landing.ctaTitle")}
          </h2>
          <Link
            to="/register"
            className="bg-green-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-green-700"
            onClick={() => console.log("Navigating to /register from CTA")}
          >
            {t("landing.joinNow")}
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Landing;
