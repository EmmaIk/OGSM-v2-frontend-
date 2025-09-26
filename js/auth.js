// Authentication JavaScript for OGSM Tracker
class AuthManager {
  constructor() {
    this.apiBaseUrl = (window.CONFIG && window.CONFIG.API && window.CONFIG.API.BASE_URL)
      ? window.CONFIG.API.BASE_URL.replace(/\/+$/, "")
      : "http://127.0.0.1:8000/api" // Fallback for dev if CONFIG is not loaded
    this.init()
  }

  init() {
    // Check if user is already logged in
    this.checkAuthStatus()

    // Bind form events
    this.bindEvents()
  }

  bindEvents() {
    // Login form
    const loginForm = document.getElementById("loginForm")
    if (loginForm) {
      loginForm.addEventListener("submit", (e) => this.handleLogin(e))
    }

    // Register form
    const registerForm = document.getElementById("registerForm")
    if (registerForm) {
      registerForm.addEventListener("submit", (e) => this.handleRegister(e))
    }
  }

  async handleLogin(event) {
    event.preventDefault()

    const formData = new FormData(event.target)
    const email = formData.get("email")
    const password = formData.get("password")
    const rememberMe = formData.get("remember-me")

    console.log("Login attempt:", { email, password, rememberMe })
    this.showLoading()
    this.hideMessages()

    try {
      const response = await fetch(`${this.apiBaseUrl}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email,
          password: password,
          remember_me: rememberMe ? true : false,
        }),
      })

      const data = await response.json()

      if (data.status === "success") {
        // Store user data and token
        localStorage.setItem("authToken", data.token)
        localStorage.setItem("userData", JSON.stringify(data.user))

        // Redirect to dashboard
        window.location.href = "dashboard.html"
      } else {
        this.showError(data.message || "Login failed. Please try again.")
      }
    } catch (error) {
      console.error("[v0] Login error:", error)
      this.showError("Network error. Please check your connection and try again.")
    } finally {
      this.hideLoading()
    }
  }

  async handleRegister(event) {
    event.preventDefault()

    const formData = new FormData(event.target)
    const firstName = formData.get("firstName")
    const lastName = formData.get("lastName")
    const email = formData.get("email")
    const company = formData.get("company")
    const password = formData.get("password")
    const confirmPassword = formData.get("confirmPassword")

    // Validate passwords match
    if (password !== confirmPassword) {
      this.showError("Passwords do not match.")
      return
    }

    // Validate password strength
    if (password.length < 8) {
      this.showError("Password must be at least 8 characters long.")
      return
    }

    this.showLoading()
    this.hideMessages()

    try {
      const response = await fetch(`${this.apiBaseUrl}/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: `${firstName} ${lastName}`.trim(),
          email: email,
          password: password,
        }),
      })

      const data = await response.json()

      if (data.status === "success") {
        this.showSuccess("Account created successfully! Please check your email to verify your account.")
        // Optionally redirect to login after a delay
        setTimeout(() => {
          window.location.href = "login.html"
        }, 3000)
      } else {
        this.showError(data.message || "Registration failed. Please try again.")
      }
    } catch (error) {
      console.error("[v0] Registration error:", error)
      this.showError("Network error. Please check your connection and try again.")
    } finally {
      this.hideLoading()
    }
  }

  checkAuthStatus() {
    const token = localStorage.getItem("authToken")
    const currentPage = window.location.pathname.split("/").pop()

    if (token && (currentPage === "login.html" || currentPage === "register.html")) {
      // User is logged in but on auth page, redirect to dashboard
      window.location.href = "dashboard.html"
    } else if (
      !token &&
      currentPage !== "login.html" &&
      currentPage !== "register.html" &&
      currentPage !== "index.html"
    ) {
      // User is not logged in but trying to access protected page
      window.location.href = "login.html"
    }
  }

  logout() {
    localStorage.removeItem("authToken")
    localStorage.removeItem("userData")
    window.location.href = "login.html"
  }

  getAuthToken() {
    return localStorage.getItem("authToken")
  }

  getUserData() {
    const userData = localStorage.getItem("userData")
    return userData ? JSON.parse(userData) : null
  }

  showLoading() {
    const spinner = document.getElementById("loadingSpinner")
    if (spinner) {
      spinner.classList.remove("hidden")
    }
  }

  hideLoading() {
    const spinner = document.getElementById("loadingSpinner")
    if (spinner) {
      spinner.classList.add("hidden")
    }
  }

  showError(message) {
    const errorDiv = document.getElementById("errorMessage")
    if (errorDiv) {
      errorDiv.querySelector("p").textContent = message
      errorDiv.classList.remove("hidden")
    }
  }

  showSuccess(message) {
    const successDiv = document.getElementById("successMessage")
    if (successDiv) {
      successDiv.querySelector("p").textContent = message
      successDiv.classList.remove("hidden")
    }
  }

  hideMessages() {
    const errorDiv = document.getElementById("errorMessage")
    const successDiv = document.getElementById("successMessage")

    if (errorDiv) errorDiv.classList.add("hidden")
    if (successDiv) successDiv.classList.add("hidden")
  }

  // API helper method
  async apiCall(endpoint, options = {}) {
    const token = this.getAuthToken()

    const defaultOptions = {
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    }

    const mergedOptions = {
      ...defaultOptions,
      ...options,
      headers: {
        ...defaultOptions.headers,
        ...options.headers,
      },
    }

    try {
      const response = await fetch(`${this.apiBaseUrl}${endpoint}`, mergedOptions)

      if (response.status === 401) {
        // Token expired or invalid
        this.logout()
        return
      }

      return await response.json()
    } catch (error) {
      console.error("[v0] API call error:", error)
      throw error
    }
  }
}

// Initialize auth manager when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  window.authManager = new AuthManager()
  try {
    document.dispatchEvent(new Event('authReady'))
  } catch (e) {
    // no-op
  }
})
