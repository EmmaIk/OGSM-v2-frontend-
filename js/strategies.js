// Strategies Management JavaScript for OGSM Tracker
class StrategiesManager {
  constructor() {
    this.strategies = []
    this.goals = []
    this.currentStrategy = null
    this.init()
  }

  init() {
    // Check authentication
    if (!window.authManager) {
      console.error("[v0] Auth manager not found")
      return
    }

    // Load user data
    this.loadUserData()

    // Bind events
    this.bindEvents()

    // Load data
    this.loadGoals()
    this.loadStrategies()
  }

  loadUserData() {
    const userData = window.authManager.getUserData()
    if (userData) {
      const userInitials = document.getElementById("userInitials")
      const userName = document.getElementById("userName")
      const userCompany = document.getElementById("userCompany")

      if (userInitials) {
        const initials = `${userData.first_name?.[0] || ""}${userData.last_name?.[0] || ""}`.toUpperCase()
        userInitials.textContent = initials
      }

      if (userName) {
        userName.textContent = `${userData.first_name || ""} ${userData.last_name || ""}`.trim()
      }

      if (userCompany) {
        userCompany.textContent = userData.company || "Company"
      }
    }
  }

  bindEvents() {
    // Logout button
    const logoutBtn = document.getElementById("logoutBtn")
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        window.authManager.logout()
      })
    }

    // Create strategy button
    const createStrategyBtn = document.getElementById("createStrategyBtn")
    if (createStrategyBtn) {
      createStrategyBtn.addEventListener("click", () => {
        this.openCreateModal()
      })
    }

    // Modal events
    this.bindModalEvents()

    // Filter events
    this.bindFilterEvents()

    // Progress slider
    const progressSlider = document.getElementById("strategyProgress")
    if (progressSlider) {
      progressSlider.addEventListener("input", (e) => {
        const progressValue = document.getElementById("progressValue")
        if (progressValue) {
          progressValue.textContent = `${e.target.value}%`
        }
      })
    }
  }

  bindModalEvents() {
    // Close modal buttons
    const closeModalBtn = document.getElementById("closeModalBtn")
    const cancelBtn = document.getElementById("cancelBtn")

    if (closeModalBtn) {
      closeModalBtn.addEventListener("click", () => this.closeModal())
    }

    if (cancelBtn) {
      cancelBtn.addEventListener("click", () => this.closeModal())
    }

    // Form submission
    const strategyForm = document.getElementById("strategyForm")
    if (strategyForm) {
      strategyForm.addEventListener("submit", (e) => this.handleFormSubmit(e))
    }

    // Delete modal events
    const cancelDeleteBtn = document.getElementById("cancelDeleteBtn")
    const confirmDeleteBtn = document.getElementById("confirmDeleteBtn")

    if (cancelDeleteBtn) {
      cancelDeleteBtn.addEventListener("click", () => this.closeDeleteModal())
    }

    if (confirmDeleteBtn) {
      confirmDeleteBtn.addEventListener("click", () => this.confirmDelete())
    }

    // Close modals when clicking outside
    const strategyModal = document.getElementById("strategyModal")
    const deleteModal = document.getElementById("deleteModal")

    if (strategyModal) {
      strategyModal.addEventListener("click", (e) => {
        if (e.target === strategyModal) {
          this.closeModal()
        }
      })
    }

    if (deleteModal) {
      deleteModal.addEventListener("click", (e) => {
        if (e.target === deleteModal) {
          this.closeDeleteModal()
        }
      })
    }
  }

  bindFilterEvents() {
    const searchInput = document.getElementById("searchInput")
    const goalFilter = document.getElementById("goalFilter")
    const statusFilter = document.getElementById("statusFilter")
    const typeFilter = document.getElementById("typeFilter")
    const refreshBtn = document.getElementById("refreshBtn")

    if (searchInput) {
      searchInput.addEventListener("input", () => this.filterStrategies())
    }

    if (goalFilter) {
      goalFilter.addEventListener("change", () => this.filterStrategies())
    }

    if (statusFilter) {
      statusFilter.addEventListener("change", () => this.filterStrategies())
    }

    if (typeFilter) {
      typeFilter.addEventListener("change", () => this.filterStrategies())
    }

    if (refreshBtn) {
      refreshBtn.addEventListener("click", () => {
        this.loadGoals()
        this.loadStrategies()
      })
    }
  }

  async loadGoals() {
    try {
      const response = await window.authManager.apiCall("/goals.php")

      if (response && response.success) {
        this.goals = response.data || []
      } else {
        console.error("[v0] Failed to load goals:", response?.message)
        this.loadMockGoals()
      }
    } catch (error) {
      console.error("[v0] Error loading goals:", error)
      this.loadMockGoals()
    }

    this.populateGoalFilters()
  }

  loadMockGoals() {
    this.goals = [
      { id: 1, title: "Increase Sales Revenue by 25%" },
      { id: 2, title: "Achieve 95% Customer Satisfaction" },
      { id: 3, title: "Launch 5 New Products" },
      { id: 4, title: "Reduce Customer Churn to 5%" },
    ]
  }

  populateGoalFilters() {
    const goalFilter = document.getElementById("goalFilter")
    const strategyGoal = document.getElementById("strategyGoal")

    if (goalFilter) {
      // Clear existing options except "All Goals"
      goalFilter.innerHTML = '<option value="">All Goals</option>'
      this.goals.forEach((goal) => {
        const option = document.createElement("option")
        option.value = goal.id
        option.textContent = goal.title
        goalFilter.appendChild(option)
      })
    }

    if (strategyGoal) {
      // Clear existing options except "Select a goal"
      strategyGoal.innerHTML = '<option value="">Select a goal</option>'
      this.goals.forEach((goal) => {
        const option = document.createElement("option")
        option.value = goal.id
        option.textContent = goal.title
        strategyGoal.appendChild(option)
      })
    }
  }

  async loadStrategies() {
    try {
      this.showLoading()

      const response = await window.authManager.apiCall("/strategies.php")

      if (response && response.success) {
        this.strategies = response.data || []
        this.renderStrategies()
      } else {
        console.error("[v0] Failed to load strategies:", response?.message)
        this.loadMockData()
      }
    } catch (error) {
      console.error("[v0] Error loading strategies:", error)
      this.loadMockData()
    } finally {
      this.hideLoading()
    }
  }

  loadMockData() {
    // Mock data for development
    this.strategies = [
      {
        id: 1,
        title: "Digital Marketing Campaign",
        description: "Launch comprehensive digital marketing campaign across social media and search engines",
        goal_id: 1,
        goal_title: "Increase Sales Revenue by 25%",
        type: "marketing",
        status: "active",
        progress: 75,
        budget: 50000,
        start_date: "2024-01-01",
        end_date: "2024-06-30",
        owner: "Marketing Team",
        action_items: "Create ad campaigns\nOptimize landing pages\nTrack conversion rates\nA/B test messaging",
        created_at: "2024-01-01",
      },
      {
        id: 2,
        title: "Customer Support Enhancement",
        description: "Implement 24/7 chat support and improve response times",
        goal_id: 2,
        goal_title: "Achieve 95% Customer Satisfaction",
        type: "operations",
        status: "active",
        progress: 60,
        budget: 25000,
        start_date: "2024-02-01",
        end_date: "2024-08-31",
        owner: "Support Team",
        action_items: "Deploy chatbot\nTrain support staff\nImplement ticket system\nMonitor satisfaction scores",
        created_at: "2024-02-01",
      },
      {
        id: 3,
        title: "Product Development Sprint",
        description: "Accelerated development cycle for eco-friendly product line",
        goal_id: 3,
        goal_title: "Launch 5 New Products",
        type: "product",
        status: "completed",
        progress: 100,
        budget: 100000,
        start_date: "2024-01-15",
        end_date: "2024-06-30",
        owner: "Product Team",
        action_items: "Research market needs\nDesign prototypes\nTest with focus groups\nFinalize production",
        created_at: "2024-01-15",
      },
      {
        id: 4,
        title: "Customer Retention Program",
        description: "Implement loyalty program and personalized engagement strategies",
        goal_id: 4,
        goal_title: "Reduce Customer Churn to 5%",
        type: "marketing",
        status: "planning",
        progress: 25,
        budget: 30000,
        start_date: "2024-03-01",
        end_date: "2024-12-31",
        owner: "Customer Success",
        action_items:
          "Design loyalty program\nSegment customer base\nCreate engagement campaigns\nTrack retention metrics",
        created_at: "2024-03-01",
      },
      {
        id: 5,
        title: "Sales Process Automation",
        description: "Implement CRM system and automate lead nurturing workflows",
        goal_id: 1,
        goal_title: "Increase Sales Revenue by 25%",
        type: "sales",
        status: "active",
        progress: 40,
        budget: 75000,
        start_date: "2024-02-15",
        end_date: "2024-09-30",
        owner: "Sales Team",
        action_items: "Select CRM platform\nMigrate existing data\nTrain sales team\nCreate automated workflows",
        created_at: "2024-02-15",
      },
    ]
    this.renderStrategies()
  }

  renderStrategies() {
    const tbody = document.getElementById("strategiesTableBody")
    const emptyState = document.getElementById("emptyState")
    const strategyCount = document.getElementById("strategyCount")

    if (!tbody) return

    if (this.strategies.length === 0) {
      tbody.innerHTML = ""
      if (emptyState) emptyState.classList.remove("hidden")
      if (strategyCount) strategyCount.textContent = "0 strategies"
      return
    }

    if (emptyState) emptyState.classList.add("hidden")
    if (strategyCount)
      strategyCount.textContent = `${this.strategies.length} strateg${this.strategies.length !== 1 ? "ies" : "y"}`

    tbody.innerHTML = this.strategies
      .map(
        (strategy) => `
      <tr class="hover:bg-gray-50">
        <td class="px-6 py-4">
          <div>
            <div class="text-sm font-medium text-gray-900">${this.escapeHtml(strategy.title)}</div>
            <div class="text-sm text-gray-500">${this.escapeHtml(strategy.description || "").substring(0, 80)}${strategy.description && strategy.description.length > 80 ? "..." : ""}</div>
          </div>
        </td>
        <td class="px-6 py-4">
          <div class="text-sm text-gray-900">${this.escapeHtml(strategy.goal_title || "No goal")}</div>
        </td>
        <td class="px-6 py-4">
          <span class="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">
            ${this.capitalizeFirst(strategy.type)}
          </span>
        </td>
        <td class="px-6 py-4">
          <span class="inline-flex px-2 py-1 text-xs font-semibold rounded-full status-${strategy.status}">
            ${this.capitalizeFirst(strategy.status)}
          </span>
        </td>
        <td class="px-6 py-4">
          <div class="flex items-center">
            <div class="w-full bg-gray-200 rounded-full h-2 mr-2">
              <div class="bg-emerald-600 h-2 rounded-full" style="width: ${strategy.progress}%"></div>
            </div>
            <span class="text-sm text-gray-600">${strategy.progress}%</span>
          </div>
        </td>
        <td class="px-6 py-4">
          <div class="text-sm text-gray-900">
            ${strategy.budget ? this.formatCurrency(strategy.budget) : "No budget"}
          </div>
        </td>
        <td class="px-6 py-4">
          <div class="text-sm text-gray-900">
            ${strategy.start_date && strategy.end_date ? `${this.formatDate(strategy.start_date)} - ${this.formatDate(strategy.end_date)}` : "No timeline"}
          </div>
        </td>
        <td class="px-6 py-4 text-sm font-medium">
          <div class="flex items-center space-x-2">
            <button onclick="window.strategiesManager.editStrategy(${strategy.id})" class="text-emerald-600 hover:text-emerald-900">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
              </svg>
            </button>
            <button onclick="window.strategiesManager.deleteStrategy(${strategy.id})" class="text-red-600 hover:text-red-900">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
              </svg>
            </button>
          </div>
        </td>
      </tr>
    `,
      )
      .join("")
  }

  filterStrategies() {
    const searchTerm = document.getElementById("searchInput")?.value.toLowerCase() || ""
    const goalFilter = document.getElementById("goalFilter")?.value || ""
    const statusFilter = document.getElementById("statusFilter")?.value || ""
    const typeFilter = document.getElementById("typeFilter")?.value || ""

    const filteredStrategies = this.strategies.filter((strategy) => {
      const matchesSearch =
        strategy.title.toLowerCase().includes(searchTerm) ||
        (strategy.description && strategy.description.toLowerCase().includes(searchTerm)) ||
        (strategy.goal_title && strategy.goal_title.toLowerCase().includes(searchTerm)) ||
        (strategy.owner && strategy.owner.toLowerCase().includes(searchTerm))
      const matchesGoal = !goalFilter || strategy.goal_id == goalFilter
      const matchesStatus = !statusFilter || strategy.status === statusFilter
      const matchesType = !typeFilter || strategy.type === typeFilter

      return matchesSearch && matchesGoal && matchesStatus && matchesType
    })

    // Temporarily store filtered strategies for rendering
    const originalStrategies = this.strategies
    this.strategies = filteredStrategies
    this.renderStrategies()
    this.strategies = originalStrategies
  }

  openCreateModal() {
    this.currentStrategy = null
    this.resetForm()

    const modal = document.getElementById("strategyModal")
    const modalTitle = document.getElementById("modalTitle")
    const submitBtnText = document.getElementById("submitBtnText")

    if (modalTitle) modalTitle.textContent = "Create New Strategy"
    if (submitBtnText) submitBtnText.textContent = "Create Strategy"
    if (modal) modal.classList.add("active")
  }

  editStrategy(id) {
    const strategy = this.strategies.find((s) => s.id === id)
    if (!strategy) return

    this.currentStrategy = strategy
    this.populateForm(strategy)

    const modal = document.getElementById("strategyModal")
    const modalTitle = document.getElementById("modalTitle")
    const submitBtnText = document.getElementById("submitBtnText")

    if (modalTitle) modalTitle.textContent = "Edit Strategy"
    if (submitBtnText) submitBtnText.textContent = "Update Strategy"
    if (modal) modal.classList.add("active")
  }

  deleteStrategy(id) {
    const strategy = this.strategies.find((s) => s.id === id)
    if (!strategy) return

    this.currentStrategy = strategy

    const deleteModal = document.getElementById("deleteModal")
    const deleteStrategyName = document.getElementById("deleteStrategyName")

    if (deleteStrategyName) deleteStrategyName.textContent = strategy.title
    if (deleteModal) deleteModal.classList.add("active")
  }

  closeModal() {
    const modal = document.getElementById("strategyModal")
    if (modal) modal.classList.remove("active")
    this.resetForm()
  }

  closeDeleteModal() {
    const deleteModal = document.getElementById("deleteModal")
    if (deleteModal) deleteModal.classList.remove("active")
    this.currentStrategy = null
  }

  resetForm() {
    const form = document.getElementById("strategyForm")
    if (form) form.reset()

    const progressValue = document.getElementById("progressValue")
    if (progressValue) progressValue.textContent = "0%"
  }

  populateForm(strategy) {
    const fields = {
      strategyId: strategy.id,
      strategyTitle: strategy.title,
      strategyDescription: strategy.description,
      strategyGoal: strategy.goal_id,
      strategyType: strategy.type,
      strategyStatus: strategy.status,
      strategyBudget: strategy.budget,
      strategyStartDate: strategy.start_date,
      strategyEndDate: strategy.end_date,
      strategyOwner: strategy.owner,
      strategyProgress: strategy.progress,
      strategyActionItems: strategy.action_items,
    }

    Object.entries(fields).forEach(([fieldId, value]) => {
      const field = document.getElementById(fieldId)
      if (field && value !== undefined) {
        field.value = value
      }
    })

    const progressValue = document.getElementById("progressValue")
    if (progressValue) progressValue.textContent = `${strategy.progress}%`
  }

  async handleFormSubmit(event) {
    event.preventDefault()

    const formData = new FormData(event.target)
    const strategyData = {
      title: formData.get("title"),
      description: formData.get("description"),
      goal_id: Number.parseInt(formData.get("goal_id")),
      type: formData.get("type"),
      status: formData.get("status"),
      budget: Number.parseFloat(formData.get("budget")) || null,
      start_date: formData.get("start_date"),
      end_date: formData.get("end_date"),
      owner: formData.get("owner"),
      progress: Number.parseInt(formData.get("progress")),
      action_items: formData.get("action_items"),
    }

    try {
      let response
      if (this.currentStrategy) {
        // Update existing strategy
        response = await window.authManager.apiCall(`/strategies/${this.currentStrategy.id}.php`, {
          method: "PUT",
          body: JSON.stringify(strategyData),
        })
      } else {
        // Create new strategy
        response = await window.authManager.apiCall("/strategies.php", {
          method: "POST",
          body: JSON.stringify(strategyData),
        })
      }

      if (response && response.success) {
        this.closeModal()
        this.loadStrategies()
      } else {
        console.error("[v0] Failed to save strategy:", response?.message)
        // For development, simulate success
        this.simulateSuccess(strategyData)
      }
    } catch (error) {
      console.error("[v0] Error saving strategy:", error)
      // For development, simulate success
      this.simulateSuccess(strategyData)
    }
  }

  simulateSuccess(strategyData) {
    // Add goal title for display
    const goal = this.goals.find((g) => g.id === strategyData.goal_id)
    strategyData.goal_title = goal ? goal.title : "Unknown Goal"

    if (this.currentStrategy) {
      // Update existing
      const index = this.strategies.findIndex((s) => s.id === this.currentStrategy.id)
      if (index !== -1) {
        this.strategies[index] = { ...this.strategies[index], ...strategyData }
      }
    } else {
      // Create new
      const newStrategy = {
        id: Date.now(),
        ...strategyData,
        created_at: new Date().toISOString().split("T")[0],
      }
      this.strategies.unshift(newStrategy)
    }

    this.closeModal()
    this.renderStrategies()
  }

  async confirmDelete() {
    if (!this.currentStrategy) return

    try {
      const response = await window.authManager.apiCall(`/strategies/${this.currentStrategy.id}.php`, {
        method: "DELETE",
      })

      if (response && response.success) {
        this.closeDeleteModal()
        this.loadStrategies()
      } else {
        console.error("[v0] Failed to delete strategy:", response?.message)
        // For development, simulate success
        this.simulateDelete()
      }
    } catch (error) {
      console.error("[v0] Error deleting strategy:", error)
      // For development, simulate success
      this.simulateDelete()
    }
  }

  simulateDelete() {
    this.strategies = this.strategies.filter((s) => s.id !== this.currentStrategy.id)
    this.closeDeleteModal()
    this.renderStrategies()
  }

  showLoading() {
    const loadingState = document.getElementById("loadingState")
    if (loadingState) loadingState.classList.remove("hidden")
  }

  hideLoading() {
    const loadingState = document.getElementById("loadingState")
    if (loadingState) loadingState.classList.add("hidden")
  }

  // Utility methods
  formatCurrency(amount) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  escapeHtml(text) {
    const div = document.createElement("div")
    div.textContent = text
    return div.innerHTML
  }

  capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1)
  }

  formatDate(dateString) {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }
}

// Initialize strategies manager when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  window.strategiesManager = new StrategiesManager()
})
