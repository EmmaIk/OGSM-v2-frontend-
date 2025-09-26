// Configuration file for OGSM Tracker
const CONFIG = {
  // API Configuration
  API: {
    BASE_URL: "http://127.0.0.1:8000/api", // Dev backend API URL
    TIMEOUT: 30000, // 30 seconds
    RETRY_ATTEMPTS: 3,
    RETRY_DELAY: 1000, // 1 second
  },

  // Application Configuration
  APP: {
    NAME: "OGSM Tracker",
    VERSION: "1.0.0",
    DEBUG: true, // Set to false in production
    DEFAULT_PAGE_SIZE: 20,
    MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
    ALLOWED_FILE_TYPES: ["json", "csv", "xlsx"],
  },

  // UI Configuration
  UI: {
    THEME: "emerald",
    ANIMATION_DURATION: 300,
    TOAST_DURATION: 5000,
    DEBOUNCE_DELAY: 300,
  },

  // Validation Rules
  VALIDATION: {
    PASSWORD_MIN_LENGTH: 8,
    NAME_MAX_LENGTH: 100,
    DESCRIPTION_MAX_LENGTH: 500,
    TITLE_MAX_LENGTH: 200,
  },

  // Chart Configuration
  CHARTS: {
    DEFAULT_COLORS: [
      "#10b981", // emerald-500
      "#3b82f6", // blue-500
      "#8b5cf6", // violet-500
      "#f59e0b", // amber-500
      "#ef4444", // red-500
      "#06b6d4", // cyan-500
      "#84cc16", // lime-500
      "#f97316", // orange-500
    ],
    ANIMATION_DURATION: 1000,
  },

  // Local Storage Keys
  STORAGE_KEYS: {
    AUTH_TOKEN: "authToken",
    USER_DATA: "userData",
    PREFERENCES: "userPreferences",
    THEME: "selectedTheme",
  },

  // API Endpoints
  ENDPOINTS: {
    AUTH: {
      LOGIN: "/auth/login",
      REGISTER: "/auth/register",
      LOGOUT: "/auth/logout",
      ME: "/auth/me",
      REFRESH: "/auth/refresh",
    },
    DASHBOARD: {
      STATS: "/dashboard/stats",
      RECENT: "/dashboard/recent",
      CHARTS: "/dashboard/charts",
    },
    OBJECTIVES: "/objectives",
    GOALS: "/goals",
    STRATEGIES: "/strategies",
    MEASURES: "/measures",
    UPLOAD: "/upload",
    EXPORT: "/export",
    IMPORT: "/import",
  },

  // Status Options
  STATUS_OPTIONS: {
    OBJECTIVES: ["not-started", "in-progress", "completed", "on-hold"],
    GOALS: ["not-started", "in-progress", "completed", "cancelled"],
    STRATEGIES: ["planning", "in-progress", "completed", "paused"],
    MEASURES: ["active", "inactive", "archived"],
  },

  // Priority Options
  PRIORITY_OPTIONS: ["low", "medium", "high", "critical"],

  // Frequency Options
  FREQUENCY_OPTIONS: ["daily", "weekly", "monthly", "quarterly", "yearly"],

  // Strategy Types
  STRATEGY_TYPES: [
    "marketing",
    "sales",
    "operations",
    "finance",
    "hr",
    "technology",
    "customer-service",
    "product-development",
    "other",
  ],

  // Performance Thresholds
  PERFORMANCE: {
    ON_TRACK_THRESHOLD: 100,
    AT_RISK_THRESHOLD: 80,
    OFF_TRACK_THRESHOLD: 60,
  },
}

// Make config globally available
window.CONFIG = CONFIG

// Utility function to get nested config values
window.getConfig = (path, defaultValue = null) =>
  path.split(".").reduce((obj, key) => obj && obj[key], CONFIG) || defaultValue

// Environment-specific overrides
if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
  CONFIG.API.BASE_URL = "http://127.0.0.1:8000/api"
  CONFIG.APP.DEBUG = true
} else {
  CONFIG.API.BASE_URL = "https://your-production-api.com/api"
  CONFIG.APP.DEBUG = false
}

// Export for module use if needed
if (typeof module !== "undefined" && module.exports) {
  module.exports = CONFIG
}
