// API Integration Layer for OGSM Tracker
class APIService {
  constructor() {
    // Base URL for the PHP backend API
    this.baseURL = (window.CONFIG && window.CONFIG.API && window.CONFIG.API.BASE_URL)
      ? window.CONFIG.API.BASE_URL.replace(/\/+$/, "")
      : "http://127.0.0.1:8000/api" // Fallback for dev if CONFIG is not loaded
    this.token = localStorage.getItem("authToken")
  }

  // Helper method to get headers with authentication
  getHeaders(includeAuth = true) {
    const headers = {
      "Content-Type": "application/json",
    }

    if (includeAuth && this.token) {
      headers["Authorization"] = `Bearer ${this.token}`
    }

    return headers
  }

  // Helper method to handle API responses
  async handleResponse(response) {
    const data = await response.json()

    if (!response.ok) {
      // Handle different error types
      if (response.status === 401) {
        // Unauthorized - clear token and redirect to login
        localStorage.removeItem("authToken")
        window.location.href = "login.html"
        throw new Error("Authentication required")
      }

      throw new Error(data.message || `HTTP error! status: ${response.status}`)
    }

    return data
  }

  // Generic API request method
  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`
    const config = {
      headers: this.getHeaders(options.auth !== false),
      ...options,
    }

    try {
      const response = await fetch(url, config)
      return await this.handleResponse(response)
    } catch (error) {
      console.error(`API request failed: ${endpoint}`, error)
      throw error
    }
  }

  // Authentication API methods
  async login(email, password) {
    const response = await this.request("/login", {
      method: "POST",
      auth: false,
      body: JSON.stringify({ email, password }),
    })

    if (response.token) {
      this.token = response.token
      localStorage.setItem("authToken", response.token)
    }

    return response
  }

  async register(userData) {
    const response = await this.request("/register", {
      method: "POST",
      auth: false,
      body: JSON.stringify(userData),
    })

    if (response.token) {
      this.token = response.token
      localStorage.setItem("authToken", response.token)
    }

    return response
  }

  async logout() {
    try {
      await this.request("/logout", { method: "POST" })
    } catch (error) {
      console.error("Logout API call failed:", error)
    } finally {
      this.token = null
      localStorage.removeItem("authToken")
    }
  }

  async getCurrentUser() {
    return await this.request("/me")
  }

  // Dashboard API methods
  async getDashboardData() {
    return await this.request("/dashboard")
  }

  async getDashboardStats() {
    return await this.request("/dashboard/stats")
  }

  // Objectives API methods
  async getObjectives(filters = {}) {
    const queryParams = new URLSearchParams(filters).toString()
    const endpoint = queryParams ? `/objectives?${queryParams}` : "/objectives"
    return await this.request(endpoint)
  }

  async getObjective(id) {
    return await this.request(`/objectives/${id}`)
  }

  async createObjective(objectiveData) {
    return await this.request("/objectives", {
      method: "POST",
      body: JSON.stringify(objectiveData),
    })
  }

  async updateObjective(id, objectiveData) {
    return await this.request(`/objectives/${id}`, {
      method: "PUT",
      body: JSON.stringify(objectiveData),
    })
  }

  async deleteObjective(id) {
    return await this.request(`/objectives/${id}`, {
      method: "DELETE",
    })
  }

  // Goals API methods
  async getGoals(filters = {}) {
    const queryParams = new URLSearchParams(filters).toString()
    const endpoint = queryParams ? `/goals?${queryParams}` : "/goals"
    return await this.request(endpoint)
  }

  async getGoal(id) {
    return await this.request(`/goals/${id}`)
  }

  async createGoal(goalData) {
    return await this.request("/goals", {
      method: "POST",
      body: JSON.stringify(goalData),
    })
  }

  async updateGoal(id, goalData) {
    return await this.request(`/goals/${id}`, {
      method: "PUT",
      body: JSON.stringify(goalData),
    })
  }

  async deleteGoal(id) {
    return await this.request(`/goals/${id}`, {
      method: "DELETE",
    })
  }

  // Strategies API methods
  async getStrategies(filters = {}) {
    const queryParams = new URLSearchParams(filters).toString()
    const endpoint = queryParams ? `/strategies?${queryParams}` : "/strategies"
    return await this.request(endpoint)
  }

  async getStrategy(id) {
    return await this.request(`/strategies/${id}`)
  }

  async createStrategy(strategyData) {
    return await this.request("/strategies", {
      method: "POST",
      body: JSON.stringify(strategyData),
    })
  }

  async updateStrategy(id, strategyData) {
    return await this.request(`/strategies/${id}`, {
      method: "PUT",
      body: JSON.stringify(strategyData),
    })
  }

  async deleteStrategy(id) {
    return await this.request(`/strategies/${id}`, {
      method: "DELETE",
    })
  }

  // Measures API methods
  async getMeasures(filters = {}) {
    const queryParams = new URLSearchParams(filters).toString()
    const endpoint = queryParams ? `/measures?${queryParams}` : "/measures"
    return await this.request(endpoint)
  }

  async getMeasure(id) {
    return await this.request(`/measures/${id}`)
  }

  async createMeasure(measureData) {
    return await this.request("/measures", {
      method: "POST",
      body: JSON.stringify(measureData),
    })
  }

  async updateMeasure(id, measureData) {
    return await this.request(`/measures/${id}`, {
      method: "PUT",
      body: JSON.stringify(measureData),
    })
  }

  async deleteMeasure(id) {
    return await this.request(`/measures/${id}`, {
      method: "DELETE",
    })
  }

  async updateMeasureValue(id, valueData) {
    return await this.request(`/measures/${id}/values`, {
      method: "POST",
      body: JSON.stringify(valueData),
    })
  }

  async getMeasureHistory(id, filters = {}) {
    const queryParams = new URLSearchParams(filters).toString()
    const endpoint = queryParams ? `/measures/${id}/history?${queryParams}` : `/measures/${id}/history`
    return await this.request(endpoint)
  }

  // Utility methods for getting related data
  async getObjectivesForDropdown() {
    const response = await this.request("/objectives?fields=id,title")
    return response.data || response
  }

  async getGoalsForDropdown(objectiveId = null) {
    const endpoint = objectiveId ? `/goals?objective_id=${objectiveId}&fields=id,title` : "/goals?fields=id,title"
    const response = await this.request(endpoint)
    return response.data || response
  }

  async getStrategiesForDropdown(goalId = null) {
    const endpoint = goalId ? `/strategies?goal_id=${goalId}&fields=id,title` : "/strategies?fields=id,title"
    const response = await this.request(endpoint)
    return response.data || response
  }

  // File upload method (for future use)
  async uploadFile(file, type = "general") {
    const formData = new FormData()
    formData.append("file", file)
    formData.append("type", type)

    const response = await fetch(`${this.baseURL}/upload`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
      },
      body: formData,
    })

    return await this.handleResponse(response)
  }

  // Bulk operations
  async bulkDeleteObjectives(ids) {
    return await this.request("/objectives/bulk-delete", {
      method: "POST",
      body: JSON.stringify({ ids }),
    })
  }

  async bulkDeleteGoals(ids) {
    return await this.request("/goals/bulk-delete", {
      method: "POST",
      body: JSON.stringify({ ids }),
    })
  }

  async bulkDeleteStrategies(ids) {
    return await this.request("/strategies/bulk-delete", {
      method: "POST",
      body: JSON.stringify({ ids }),
    })
  }

  async bulkDeleteMeasures(ids) {
    return await this.request("/measures/bulk-delete", {
      method: "POST",
      body: JSON.stringify({ ids }),
    })
  }

  // Export/Import methods
  async exportData(type = "all", format = "json") {
    const response = await fetch(`${this.baseURL}/export?type=${type}&format=${format}`, {
      headers: this.getHeaders(),
    })

    if (format === "json") {
      return await this.handleResponse(response)
    } else {
      // For CSV/Excel exports, return blob
      return await response.blob()
    }
  }

  async importData(file, type = "all") {
    const formData = new FormData()
    formData.append("file", file)
    formData.append("type", type)

    const response = await fetch(`${this.baseURL}/import`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
      },
      body: formData,
    })

    return await this.handleResponse(response)
  }
}

// Create a global instance
window.APIService = new APIService()

// Export for module use if needed
if (typeof module !== "undefined" && module.exports) {
  module.exports = APIService
}
