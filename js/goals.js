// Goals Management JavaScript for OGSM Tracker
class GoalsManager {
  constructor() {
    this.goals = []
    this.objectives = []
    this.currentGoal = null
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
    this.loadObjectives()
    this.loadGoals()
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

    // Create goal button
    const createGoalBtn = document.getElementById("createGoalBtn")
    if (createGoalBtn) {
      createGoalBtn.addEventListener("click", () => {
        this.openCreateModal()
      })
    }

    // Modal events
    this.bindModalEvents()

    // Filter events
    this.bindFilterEvents()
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
    const goalForm = document.getElementById("goalForm")
    if (goalForm) {
      goalForm.addEventListener("submit", (e) => this.handleFormSubmit(e))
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
    const goalModal = document.getElementById("goalModal")
    const deleteModal = document.getElementById("deleteModal")

    if (goalModal) {
      goalModal.addEventListener("click", (e) => {
        if (e.target === goalModal) {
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
    const objectiveFilter = document.getElementById("objectiveFilter")
    const statusFilter = document.getElementById("statusFilter")
    const priorityFilter = document.getElementById("priorityFilter")
    const refreshBtn = document.getElementById("refreshBtn")

    if (searchInput) {
      searchInput.addEventListener("input", () => this.filterGoals())
    }

    if (objectiveFilter) {
      objectiveFilter.addEventListener("change", () => this.filterGoals())
    }

    if (statusFilter) {
      statusFilter.addEventListener("change", () => this.filterGoals())
    }

    if (priorityFilter) {
      priorityFilter.addEventListener("change", () => this.filterGoals())
    }

    if (refreshBtn) {
      refreshBtn.addEventListener("click", () => {
        this.loadObjectives()
        this.loadGoals()
      })
    }
  }

  async loadObjectives() {
    try {
      const response = await window.authManager.apiCall("/objectives.php")

      if (response && response.success) {
        this.objectives = response.data || []
      } else {
        console.error("[v0] Failed to load objectives:", response?.message)
        this.loadMockObjectives()
      }
    } catch (error) {
      console.error("[v0] Error loading objectives:", error)
      this.loadMockObjectives()
    }

    this.populateObjectiveFilters()
  }

  loadMockObjectives() {
    this.objectives = [
      { id: 1, title: "Increase Market Share" },
      { id: 2, title: "Improve Customer Satisfaction" },
      { id: 3, title: "Launch New Product Line" },
    ]
  }

  populateObjectiveFilters() {
    const objectiveFilter = document.getElementById("objectiveFilter")
    const goalObjective = document.getElementById("goalObjective")

    if (objectiveFilter) {
      // Clear existing options except "All Objectives"
      objectiveFilter.innerHTML = '<option value="">All Objectives</option>'
      this.objectives.forEach((objective) => {
        const option = document.createElement("option")
        option.value = objective.id
        option.textContent = objective.title
        objectiveFilter.appendChild(option)
      })
    }

    if (goalObjective) {
      // Clear existing options except "Select an objective"
      goalObjective.innerHTML = '<option value="">Select an objective</option>'
      this.objectives.forEach((objective) => {
        const option = document.createElement("option")
        option.value = objective.id
        option.textContent = objective.title
        goalObjective.appendChild(option)
      })
    }
  }

  async loadGoals() {
    try {
      this.showLoading()

      const response = await window.authManager.apiCall("/goals.php")

      if (response && response.success) {
        this.goals = response.data || []
        this.renderGoals()
      } else {
        console.error("[v0] Failed to load goals:", response?.message)
        this.loadMockData()
      }
    } catch (error) {
      console.error("[v0] Error loading goals:", error)
      this.loadMockData()
    } finally {
      this.hideLoading()
    }
  }

  loadMockData() {
    // Mock data for development
    this.goals = [
      {
        id: 1,
        title: "Increase Sales Revenue by 25%",
        description: "Achieve $1.25M in sales revenue by end of Q4",
        objective_id: 1,
        objective_title: "Increase Market Share",
        status: "active",
        priority: "high",
        target_value: 1250000,
        current_value: 850000,
        unit: "$",
        start_date: "2024-01-01",
        due_date: "2024-12-31",
        created_at: "2024-01-01",
      },
      {
        id: 2,
        title: "Achieve 95% Customer Satisfaction",
        description: "Maintain customer satisfaction rating above 95%",
        objective_id: 2,
        objective_title: "Improve Customer Satisfaction",
        status: "active",
        priority: "high",
        target_value: 95,
        current_value: 92,
        unit: "%",
        start_date: "2024-02-01",
        due_date: "2024-11-30",
        created_at: "2024-02-01",
      },
      {
        id: 3,
        title: "Launch 5 New Products",
        description: "Successfully launch 5 new eco-friendly products",
        objective_id: 3,
        objective_title: "Launch New Product Line",
        status: "completed",
        priority: "medium",
        target_value: 5,
        current_value: 5,
        unit: "products",
        start_date: "2024-01-15",
        due_date: "2024-06-30",
        created_at: "2024-01-15",
      },
      {
        id: 4,
        title: "Reduce Customer Churn to 5%",
        description: "Decrease monthly customer churn rate to below 5%",
        objective_id: 2,
        objective_title: "Improve Customer Satisfaction",
        status: "active",
        priority: "medium",
        target_value: 5,
        current_value: 7.2,
        unit: "%",
        start_date: "2024-03-01",
        due_date: "2024-09-30",
        created_at: "2024-03-01",
      },
    ]
    this.renderGoals()
  }

  renderGoals() {
    const tbody = document.getElementById("goalsTableBody")
    const emptyState = document.getElementById("emptyState")
    const goalCount = document.getElementById("goalCount")

    if (!tbody) return

    if (this.goals.length === 0) {
      tbody.innerHTML = ""
      if (emptyState) emptyState.classList.remove("hidden")
      if (goalCount) goalCount.textContent = "0 goals"
      return
    }

    if (emptyState) emptyState.classList.add("hidden")
    if (goalCount) goalCount.textContent = `${this.goals.length} goal${this.goals.length !== 1 ? "s" : ""}`

    tbody.innerHTML = this.goals
      .map(
        (goal) => `
      <tr class="hover:bg-gray-50">
        <td class="px-6 py-4">
          <div>
            <div class="text-sm font-medium text-gray-900">${this.escapeHtml(goal.title)}</div>
            <div class="text-sm text-gray-500">${this.escapeHtml(goal.description || "").substring(0, 80)}${goal.description && goal.description.length > 80 ? "..." : ""}</div>
          </div>
        </td>
        <td class="px-6 py-4">
          <div class="text-sm text-gray-900">${this.escapeHtml(goal.objective_title || "No objective")}</div>
        </td>
        <td class="px-6 py-4">
          <span class="inline-flex px-2 py-1 text-xs font-semibold rounded-full status-${goal.status}">
            ${this.capitalizeFirst(goal.status)}
          </span>
        </td>
        <td class="px-6 py-4">
          <span class="text-sm text-gray-900 ${this.getPriorityColor(goal.priority)}">
            ${this.capitalizeFirst(goal.priority)}
          </span>
        </td>
        <td class="px-6 py-4">
          <div class="flex items-center">
            <div class="w-full bg-gray-200 rounded-full h-2 mr-2">
              <div class="bg-emerald-600 h-2 rounded-full" style="width: ${this.calculateProgress(goal)}%"></div>
            </div>
            <span class="text-sm text-gray-600">${this.calculateProgress(goal)}%</span>
          </div>
        </td>
        <td class="px-6 py-4">
          <div class="text-sm text-gray-900">
            ${this.formatValue(goal.current_value, goal.unit)} / ${this.formatValue(goal.target_value, goal.unit)}
          </div>
        </td>
        <td class="px-6 py-4 text-sm text-gray-900">
          ${goal.due_date ? this.formatDate(goal.due_date) : "No due date"}
        </td>
        <td class="px-6 py-4 text-sm font-medium">
          <div class="flex items-center space-x-2">
            <button onclick="window.goalsManager.editGoal(${goal.id})" class="text-emerald-600 hover:text-emerald-900">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
              </svg>
            </button>
            <button onclick="window.goalsManager.deleteGoal(${goal.id})" class="text-red-600 hover:text-red-900">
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

  filterGoals() {
    const searchTerm = document.getElementById("searchInput")?.value.toLowerCase() || ""
    const objectiveFilter = document.getElementById("objectiveFilter")?.value || ""
    const statusFilter = document.getElementById("statusFilter")?.value || ""
    const priorityFilter = document.getElementById("priorityFilter")?.value || ""

    const filteredGoals = this.goals.filter((goal) => {
      const matchesSearch =
        goal.title.toLowerCase().includes(searchTerm) ||
        (goal.description && goal.description.toLowerCase().includes(searchTerm)) ||
        (goal.objective_title && goal.objective_title.toLowerCase().includes(searchTerm))
      const matchesObjective = !objectiveFilter || goal.objective_id == objectiveFilter
      const matchesStatus = !statusFilter || goal.status === statusFilter
      const matchesPriority = !priorityFilter || goal.priority === priorityFilter

      return matchesSearch && matchesObjective && matchesStatus && matchesPriority
    })

    // Temporarily store filtered goals for rendering
    const originalGoals = this.goals
    this.goals = filteredGoals
    this.renderGoals()
    this.goals = originalGoals
  }

  openCreateModal() {
    this.currentGoal = null
    this.resetForm()

    const modal = document.getElementById("goalModal")
    const modalTitle = document.getElementById("modalTitle")
    const submitBtnText = document.getElementById("submitBtnText")

    if (modalTitle) modalTitle.textContent = "Create New Goal"
    if (submitBtnText) submitBtnText.textContent = "Create Goal"
    if (modal) modal.classList.add("active")
  }

  editGoal(id) {
    const goal = this.goals.find((g) => g.id === id)
    if (!goal) return

    this.currentGoal = goal
    this.populateForm(goal)

    const modal = document.getElementById("goalModal")
    const modalTitle = document.getElementById("modalTitle")
    const submitBtnText = document.getElementById("submitBtnText")

    if (modalTitle) modalTitle.textContent = "Edit Goal"
    if (submitBtnText) submitBtnText.textContent = "Update Goal"
    if (modal) modal.classList.add("active")
  }

  deleteGoal(id) {
    const goal = this.goals.find((g) => g.id === id)
    if (!goal) return

    this.currentGoal = goal

    const deleteModal = document.getElementById("deleteModal")
    const deleteGoalName = document.getElementById("deleteGoalName")

    if (deleteGoalName) deleteGoalName.textContent = goal.title
    if (deleteModal) deleteModal.classList.add("active")
  }

  closeModal() {
    const modal = document.getElementById("goalModal")
    if (modal) modal.classList.remove("active")
    this.resetForm()
  }

  closeDeleteModal() {
    const deleteModal = document.getElementById("deleteModal")
    if (deleteModal) deleteModal.classList.remove("active")
    this.currentGoal = null
  }

  resetForm() {
    const form = document.getElementById("goalForm")
    if (form) form.reset()
  }

  populateForm(goal) {
    const fields = {
      goalId: goal.id,
      goalTitle: goal.title,
      goalDescription: goal.description,
      goalObjective: goal.objective_id,
      goalStatus: goal.status,
      goalPriority: goal.priority,
      goalTargetValue: goal.target_value,
      goalCurrentValue: goal.current_value,
      goalUnit: goal.unit,
      goalStartDate: goal.start_date,
      goalDueDate: goal.due_date,
    }

    Object.entries(fields).forEach(([fieldId, value]) => {
      const field = document.getElementById(fieldId)
      if (field && value !== undefined) {
        field.value = value
      }
    })
  }

  async handleFormSubmit(event) {
    event.preventDefault()

    const formData = new FormData(event.target)
    const goalData = {
      title: formData.get("title"),
      description: formData.get("description"),
      objective_id: Number.parseInt(formData.get("objective_id")),
      status: formData.get("status"),
      priority: formData.get("priority"),
      target_value: Number.parseFloat(formData.get("target_value")),
      current_value: Number.parseFloat(formData.get("current_value")),
      unit: formData.get("unit"),
      start_date: formData.get("start_date"),
      due_date: formData.get("due_date"),
    }

    try {
      let response
      if (this.currentGoal) {
        // Update existing goal
        response = await window.authManager.apiCall(`/goals/${this.currentGoal.id}.php`, {
          method: "PUT",
          body: JSON.stringify(goalData),
        })
      } else {
        // Create new goal
        response = await window.authManager.apiCall("/goals.php", {
          method: "POST",
          body: JSON.stringify(goalData),
        })
      }

      if (response && response.success) {
        this.closeModal()
        this.loadGoals()
      } else {
        console.error("[v0] Failed to save goal:", response?.message)
        // For development, simulate success
        this.simulateSuccess(goalData)
      }
    } catch (error) {
      console.error("[v0] Error saving goal:", error)
      // For development, simulate success
      this.simulateSuccess(goalData)
    }
  }

  simulateSuccess(goalData) {
    // Add objective title for display
    const objective = this.objectives.find((obj) => obj.id === goalData.objective_id)
    goalData.objective_title = objective ? objective.title : "Unknown Objective"

    if (this.currentGoal) {
      // Update existing
      const index = this.goals.findIndex((g) => g.id === this.currentGoal.id)
      if (index !== -1) {
        this.goals[index] = { ...this.goals[index], ...goalData }
      }
    } else {
      // Create new
      const newGoal = {
        id: Date.now(),
        ...goalData,
        created_at: new Date().toISOString().split("T")[0],
      }
      this.goals.unshift(newGoal)
    }

    this.closeModal()
    this.renderGoals()
  }

  async confirmDelete() {
    if (!this.currentGoal) return

    try {
      const response = await window.authManager.apiCall(`/goals/${this.currentGoal.id}.php`, {
        method: "DELETE",
      })

      if (response && response.success) {
        this.closeDeleteModal()
        this.loadGoals()
      } else {
        console.error("[v0] Failed to delete goal:", response?.message)
        // For development, simulate success
        this.simulateDelete()
      }
    } catch (error) {
      console.error("[v0] Error deleting goal:", error)
      // For development, simulate success
      this.simulateDelete()
    }
  }

  simulateDelete() {
    this.goals = this.goals.filter((g) => g.id !== this.currentGoal.id)
    this.closeDeleteModal()
    this.renderGoals()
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
  calculateProgress(goal) {
    if (!goal.target_value || goal.target_value === 0) return 0
    const progress = (goal.current_value / goal.target_value) * 100
    return Math.min(Math.max(Math.round(progress), 0), 100)
  }

  formatValue(value, unit) {
    if (value === null || value === undefined) return "0"

    if (unit === "$") {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(value)
    }

    if (unit === "%") {
      return `${value}%`
    }

    return `${value}${unit ? ` ${unit}` : ""}`
  }

  escapeHtml(text) {
    const div = document.createElement("div")
    div.textContent = text
    return div.innerHTML
  }

  capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1)
  }

  getPriorityColor(priority) {
    switch (priority) {
      case "high":
        return "text-red-600 font-medium"
      case "medium":
        return "text-yellow-600 font-medium"
      case "low":
        return "text-green-600 font-medium"
      default:
        return "text-gray-600"
    }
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

// Initialize goals manager when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  window.goalsManager = new GoalsManager()
})
