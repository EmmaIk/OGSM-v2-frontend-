// Utility functions for OGSM Tracker
const CONFIG = {
  VALIDATION: {
    PASSWORD_MIN_LENGTH: 8,
  },
}

class Utils {
  // Date formatting utilities
  static formatDate(date, format = "YYYY-MM-DD") {
    if (!date) return ""

    const d = new Date(date)
    if (isNaN(d.getTime())) return ""

    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")

    switch (format) {
      case "YYYY-MM-DD":
        return `${year}-${month}-${day}`
      case "DD/MM/YYYY":
        return `${day}/${month}/${year}`
      case "MM/DD/YYYY":
        return `${month}/${day}/${year}`
      case "readable":
        return d.toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        })
      default:
        return `${year}-${month}-${day}`
    }
  }

  static getRelativeTime(date) {
    if (!date) return ""

    const now = new Date()
    const target = new Date(date)
    const diffInSeconds = Math.floor((now - target) / 1000)

    if (diffInSeconds < 60) return "Just now"
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)} days ago`

    return this.formatDate(date, "readable")
  }

  // String utilities
  static capitalize(str) {
    if (!str) return ""
    return str.charAt(0).toUpperCase() + str.slice(1)
  }

  static slugify(str) {
    if (!str) return ""
    return str
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
  }

  static truncate(str, length = 100, suffix = "...") {
    if (!str || str.length <= length) return str
    return str.substring(0, length) + suffix
  }

  // Number utilities
  static formatNumber(num, decimals = 0) {
    if (num === null || num === undefined || isNaN(num)) return "N/A"
    return Number(num).toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
  }

  static formatCurrency(amount, currency = "USD") {
    if (amount === null || amount === undefined || isNaN(amount)) return "N/A"
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency,
    }).format(amount)
  }

  static formatPercentage(value, decimals = 1) {
    if (value === null || value === undefined || isNaN(value)) return "N/A"
    return `${Number(value).toFixed(decimals)}%`
  }

  // Validation utilities
  static isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  static isValidPassword(password) {
    return password && password.length >= CONFIG.VALIDATION.PASSWORD_MIN_LENGTH
  }

  static isValidURL(url) {
    try {
      new URL(url)
      return true
    } catch {
      return false
    }
  }

  // DOM utilities
  static createElement(tag, attributes = {}, children = []) {
    const element = document.createElement(tag)

    Object.entries(attributes).forEach(([key, value]) => {
      if (key === "className") {
        element.className = value
      } else if (key === "innerHTML") {
        element.innerHTML = value
      } else {
        element.setAttribute(key, value)
      }
    })

    children.forEach((child) => {
      if (typeof child === "string") {
        element.appendChild(document.createTextNode(child))
      } else {
        element.appendChild(child)
      }
    })

    return element
  }

  static debounce(func, wait) {
    let timeout
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout)
        func(...args)
      }
      clearTimeout(timeout)
      timeout = setTimeout(later, wait)
    }
  }

  // Array utilities
  static groupBy(array, key) {
    return array.reduce((groups, item) => {
      const group = item[key]
      groups[group] = groups[group] || []
      groups[group].push(item)
      return groups
    }, {})
  }

  static sortBy(array, key, direction = "asc") {
    return [...array].sort((a, b) => {
      const aVal = a[key]
      const bVal = b[key]

      if (aVal < bVal) return direction === "asc" ? -1 : 1
      if (aVal > bVal) return direction === "asc" ? 1 : -1
      return 0
    })
  }

  // Performance calculation utilities
  static calculatePerformance(current, target, threshold = 80) {
    if (!current || !target) return "unknown"

    const percentage = (current / target) * 100

    if (percentage >= 100) return "on-track"
    if (percentage >= threshold) return "on-track"
    if (percentage >= threshold * 0.7) return "at-risk"
    return "off-track"
  }

  static getPerformanceColor(performance) {
    switch (performance) {
      case "on-track":
        return "text-emerald-600 bg-emerald-100"
      case "at-risk":
        return "text-yellow-600 bg-yellow-100"
      case "off-track":
        return "text-red-600 bg-red-100"
      default:
        return "text-slate-600 bg-slate-100"
    }
  }

  static getStatusColor(status, type = "objective") {
    const colorMap = {
      "not-started": "text-slate-600 bg-slate-100",
      "in-progress": "text-blue-600 bg-blue-100",
      completed: "text-emerald-600 bg-emerald-100",
      "on-hold": "text-yellow-600 bg-yellow-100",
      cancelled: "text-red-600 bg-red-100",
      planning: "text-purple-600 bg-purple-100",
      paused: "text-orange-600 bg-orange-100",
      active: "text-emerald-600 bg-emerald-100",
      inactive: "text-slate-600 bg-slate-100",
      archived: "text-gray-600 bg-gray-100",
    }

    return colorMap[status] || "text-slate-600 bg-slate-100"
  }

  static getPriorityColor(priority) {
    const colorMap = {
      low: "text-green-600 bg-green-100",
      medium: "text-yellow-600 bg-yellow-100",
      high: "text-orange-600 bg-orange-100",
      critical: "text-red-600 bg-red-100",
    }

    return colorMap[priority] || "text-slate-600 bg-slate-100"
  }

  // Local storage utilities
  static setStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value))
      return true
    } catch (error) {
      console.error("Error saving to localStorage:", error)
      return false
    }
  }

  static getStorage(key, defaultValue = null) {
    try {
      const item = localStorage.getItem(key)
      return item ? JSON.parse(item) : defaultValue
    } catch (error) {
      console.error("Error reading from localStorage:", error)
      return defaultValue
    }
  }

  static removeStorage(key) {
    try {
      localStorage.removeItem(key)
      return true
    } catch (error) {
      console.error("Error removing from localStorage:", error)
      return false
    }
  }

  // Error handling utilities
  static handleError(error, context = "") {
    console.error(`Error in ${context}:`, error)

    let message = "An unexpected error occurred"

    if (error.message) {
      message = error.message
    } else if (typeof error === "string") {
      message = error
    }

    this.showToast(message, "error")
  }

  // Toast notification utility
  static showToast(message, type = "info", duration = 5000) {
    // Create toast element
    const toast = document.createElement("div")
    toast.className = `fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg max-w-sm transition-all duration-300 transform translate-x-full`

    const typeClasses = {
      success: "bg-emerald-500 text-white",
      error: "bg-red-500 text-white",
      warning: "bg-yellow-500 text-white",
      info: "bg-blue-500 text-white",
    }

    toast.className += ` ${typeClasses[type] || typeClasses.info}`
    toast.innerHTML = `
      <div class="flex items-center justify-between">
        <span>${message}</span>
        <button onclick="this.parentElement.parentElement.remove()" class="ml-4 text-white hover:text-gray-200">
          <i class="fas fa-times"></i>
        </button>
      </div>
    `

    document.body.appendChild(toast)

    // Animate in
    setTimeout(() => {
      toast.classList.remove("translate-x-full")
    }, 100)

    // Auto remove
    setTimeout(() => {
      toast.classList.add("translate-x-full")
      setTimeout(() => {
        if (toast.parentElement) {
          toast.remove()
        }
      }, 300)
    }, duration)
  }

  // File utilities
  static downloadFile(data, filename, type = "application/json") {
    const blob = new Blob([data], { type })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }

  static readFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => resolve(e.target.result)
      reader.onerror = reject
      reader.readAsText(file)
    })
  }
}

// Make Utils globally available
window.Utils = Utils

// Export for module use if needed
if (typeof module !== "undefined" && module.exports) {
  module.exports = Utils
}
