// Measures Management JavaScript
class MeasuresManager {
  constructor() {
    this.measures = []
    this.objectives = []
    this.goals = []
    this.strategies = []
    this.currentMeasureId = null
    this.deleteTargetId = null
    this.dataEntryTargetId = null
    this.init()
  }

  async init() {
    // Check authentication via auth.js instance
    const auth = window.authManager
    if (!auth || !auth.getAuthToken()) {
      window.location.href = "login.html"
      return
    }

    // Display user info
    const user = auth.getUserData() || {}
    const welcomeEl = document.getElementById("userWelcome")
    if (welcomeEl) welcomeEl.textContent = user.name || user.email || "User"

    // Load data
    await this.loadMockData()
    this.setupEventListeners()
    this.renderMeasures()
  }

  async loadMockData() {
    // Mock objectives data
    this.objectives = [
      { id: 1, title: "Increase Market Share" },
      { id: 2, title: "Improve Customer Satisfaction" },
      { id: 3, title: "Enhance Operational Efficiency" },
    ]

    // Mock goals data
    this.goals = [
      { id: 1, title: "Achieve 25% Market Share", objectiveId: 1 },
      { id: 2, title: "Reach 95% Customer Satisfaction", objectiveId: 2 },
      { id: 3, title: "Reduce Operating Costs by 15%", objectiveId: 3 },
    ]

    // Mock strategies data
    this.strategies = [
      { id: 1, title: "Digital Marketing Campaign", goalId: 1 },
      { id: 2, title: "Customer Service Training", goalId: 2 },
      { id: 3, title: "Process Automation", goalId: 3 },
    ]

    // Mock measures data
    this.measures = [
      {
        id: 1,
        name: "Market Share Percentage",
        description: "Percentage of total market captured",
        linkType: "objective",
        linkedItemId: 1,
        linkedItemName: "Increase Market Share",
        unit: "%",
        frequency: "monthly",
        targetValue: 25,
        currentValue: 18.5,
        alertThreshold: 80,
        dataSource: "Market Research",
        createdAt: "2024-01-15",
        updatedAt: "2024-01-20",
      },
      {
        id: 2,
        name: "Customer Satisfaction Score",
        description: "Average customer satisfaction rating",
        linkType: "goal",
        linkedItemId: 2,
        linkedItemName: "Reach 95% Customer Satisfaction",
        unit: "%",
        frequency: "weekly",
        targetValue: 95,
        currentValue: 92,
        alertThreshold: 85,
        dataSource: "Customer Surveys",
        createdAt: "2024-01-10",
        updatedAt: "2024-01-22",
      },
      {
        id: 3,
        name: "Operating Cost Reduction",
        description: "Percentage reduction in operating costs",
        linkType: "strategy",
        linkedItemId: 3,
        linkedItemName: "Process Automation",
        unit: "%",
        frequency: "quarterly",
        targetValue: 15,
        currentValue: 8.2,
        alertThreshold: 70,
        dataSource: "Financial Reports",
        createdAt: "2024-01-05",
        updatedAt: "2024-01-18",
      },
      {
        id: 4,
        name: "Website Conversion Rate",
        description: "Percentage of visitors who convert",
        linkType: "strategy",
        linkedItemId: 1,
        linkedItemName: "Digital Marketing Campaign",
        unit: "%",
        frequency: "daily",
        targetValue: 3.5,
        currentValue: 4.1,
        alertThreshold: 80,
        dataSource: "Google Analytics",
        createdAt: "2024-01-12",
        updatedAt: "2024-01-23",
      },
    ]
  }

  setupEventListeners() {
    // Search functionality
    document.getElementById("searchInput").addEventListener("input", () => this.renderMeasures())

    // Filter functionality
    document.getElementById("linkedFilter").addEventListener("change", () => this.renderMeasures())
    document.getElementById("frequencyFilter").addEventListener("change", () => this.renderMeasures())
    document.getElementById("performanceFilter").addEventListener("change", () => this.renderMeasures())

    // Modal form submission
    document.getElementById("measureForm").addEventListener("submit", (e) => this.handleFormSubmit(e))
    document.getElementById("dataEntryForm").addEventListener("submit", (e) => this.handleDataEntrySubmit(e))

    // Link type change handler
    document.getElementById("linkType").addEventListener("change", () => this.updateLinkedItemOptions())

    // Set default date for data entry
    document.getElementById("entryDate").valueAsDate = new Date()
  }

  updateLinkedItemOptions() {
    const linkType = document.getElementById("linkType").value
    const linkedItemSelect = document.getElementById("linkedItem")

    linkedItemSelect.innerHTML = '<option value="">Select an item</option>'

    let items = []
    switch (linkType) {
      case "objective":
        items = this.objectives
        break
      case "goal":
        items = this.goals
        break
      case "strategy":
        items = this.strategies
        break
    }

    items.forEach((item) => {
      const option = document.createElement("option")
      option.value = item.id
      option.textContent = item.title
      linkedItemSelect.appendChild(option)
    })
  }

  getFilteredMeasures() {
    const searchTerm = document.getElementById("searchInput").value.toLowerCase()
    const linkedFilter = document.getElementById("linkedFilter").value
    const frequencyFilter = document.getElementById("frequencyFilter").value
    const performanceFilter = document.getElementById("performanceFilter").value

    return this.measures.filter((measure) => {
      const matchesSearch =
        measure.name.toLowerCase().includes(searchTerm) ||
        measure.description.toLowerCase().includes(searchTerm) ||
        measure.linkedItemName.toLowerCase().includes(searchTerm)

      const matchesLinked = !linkedFilter || measure.linkType === linkedFilter
      const matchesFrequency = !frequencyFilter || measure.frequency === frequencyFilter

      let matchesPerformance = true
      if (performanceFilter) {
        const performance = this.calculatePerformance(measure)
        matchesPerformance = performance === performanceFilter
      }

      return matchesSearch && matchesLinked && matchesFrequency && matchesPerformance
    })
  }

  calculatePerformance(measure) {
    if (!measure.currentValue || !measure.targetValue) return "unknown"

    const percentage = (measure.currentValue / measure.targetValue) * 100
    const threshold = measure.alertThreshold || 80

    if (percentage >= 100) return "on-track"
    if (percentage >= threshold) return "on-track"
    if (percentage >= threshold * 0.7) return "at-risk"
    return "off-track"
  }

  getPerformanceColor(performance) {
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

  getPerformanceText(performance) {
    switch (performance) {
      case "on-track":
        return "On Track"
      case "at-risk":
        return "At Risk"
      case "off-track":
        return "Off Track"
      default:
        return "Unknown"
    }
  }

  renderMeasures() {
    const filteredMeasures = this.getFilteredMeasures()
    const tbody = document.getElementById("measuresTableBody")

    if (filteredMeasures.length === 0) {
      tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="px-6 py-8 text-center text-slate-500">
                        <i class="fas fa-ruler text-4xl mb-4 block"></i>
                        <p class="text-lg font-medium mb-2">No measures found</p>
                        <p>Try adjusting your filters or create a new measure.</p>
                    </td>
                </tr>
            `
      return
    }

    tbody.innerHTML = filteredMeasures
      .map((measure) => {
        const performance = this.calculatePerformance(measure)
        const performanceColor = this.getPerformanceColor(performance)
        const performanceText = this.getPerformanceText(performance)
        const progressPercentage =
          measure.currentValue && measure.targetValue
            ? Math.min((measure.currentValue / measure.targetValue) * 100, 100)
            : 0

        return `
                <tr class="hover:bg-slate-50">
                    <td class="px-6 py-4">
                        <div>
                            <p class="font-medium text-slate-800">${measure.name}</p>
                            <p class="text-sm text-slate-600">${measure.description || "No description"}</p>
                        </div>
                    </td>
                    <td class="px-6 py-4">
                        <div>
                            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              measure.linkType === "objective"
                                ? "bg-blue-100 text-blue-800"
                                : measure.linkType === "goal"
                                  ? "bg-green-100 text-green-800"
                                  : "bg-purple-100 text-purple-800"
                            }">
                                ${measure.linkType.charAt(0).toUpperCase() + measure.linkType.slice(1)}
                            </span>
                            <p class="text-sm text-slate-600 mt-1">${measure.linkedItemName}</p>
                        </div>
                    </td>
                    <td class="px-6 py-4">
                        <span class="font-medium text-slate-800">${measure.targetValue}${measure.unit || ""}</span>
                    </td>
                    <td class="px-6 py-4">
                        <div>
                            <span class="font-medium text-slate-800">${measure.currentValue || "N/A"}${measure.unit || ""}</span>
                            ${
                              measure.currentValue && measure.targetValue
                                ? `
                                <div class="w-full bg-slate-200 rounded-full h-2 mt-1">
                                    <div class="bg-emerald-600 h-2 rounded-full" style="width: ${progressPercentage}%"></div>
                                </div>
                            `
                                : ""
                            }
                        </div>
                    </td>
                    <td class="px-6 py-4">
                        <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${performanceColor}">
                            ${performanceText}
                        </span>
                    </td>
                    <td class="px-6 py-4">
                        <span class="text-sm text-slate-600 capitalize">${measure.frequency}</span>
                    </td>
                    <td class="px-6 py-4">
                        <div class="flex items-center space-x-2">
                            <button onclick="measuresManager.openDataEntryModal(${measure.id})" 
                                    class="text-emerald-600 hover:text-emerald-800 transition-colors" 
                                    title="Update Value">
                                <i class="fas fa-chart-line"></i>
                            </button>
                            <button onclick="measuresManager.editMeasure(${measure.id})" 
                                    class="text-blue-600 hover:text-blue-800 transition-colors" 
                                    title="Edit">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button onclick="measuresManager.deleteMeasure(${measure.id})" 
                                    class="text-red-600 hover:text-red-800 transition-colors" 
                                    title="Delete">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `
      })
      .join("")
  }

  openCreateModal() {
    this.currentMeasureId = null
    document.getElementById("modalTitle").textContent = "Add New Measure"
    document.getElementById("submitButtonText").textContent = "Create Measure"
    document.getElementById("measureForm").reset()
    document.getElementById("measureModal").classList.remove("hidden")
    document.getElementById("measureModal").classList.add("flex")
  }

  editMeasure(id) {
    const measure = this.measures.find((m) => m.id === id)
    if (!measure) return

    this.currentMeasureId = id
    document.getElementById("modalTitle").textContent = "Edit Measure"
    document.getElementById("submitButtonText").textContent = "Update Measure"

    // Populate form
    document.getElementById("measureName").value = measure.name
    document.getElementById("measureDescription").value = measure.description || ""
    document.getElementById("linkType").value = measure.linkType
    this.updateLinkedItemOptions()
    document.getElementById("linkedItem").value = measure.linkedItemId
    document.getElementById("measureUnit").value = measure.unit || ""
    document.getElementById("measureFrequency").value = measure.frequency
    document.getElementById("targetValue").value = measure.targetValue
    document.getElementById("currentValue").value = measure.currentValue || ""
    document.getElementById("alertThreshold").value = measure.alertThreshold || ""
    document.getElementById("dataSource").value = measure.dataSource || ""

    document.getElementById("measureModal").classList.remove("hidden")
    document.getElementById("measureModal").classList.add("flex")
  }

  deleteMeasure(id) {
    this.deleteTargetId = id
    document.getElementById("deleteModal").classList.remove("hidden")
    document.getElementById("deleteModal").classList.add("flex")
  }

  openDataEntryModal(id) {
    const measure = this.measures.find((m) => m.id === id)
    if (!measure) return

    this.dataEntryTargetId = id
    document.getElementById("dataEntryMeasureName").textContent = measure.name
    document.getElementById("newValue").value = measure.currentValue || ""
    document.getElementById("entryDate").valueAsDate = new Date()
    document.getElementById("entryNotes").value = ""

    document.getElementById("dataEntryModal").classList.remove("hidden")
    document.getElementById("dataEntryModal").classList.add("flex")
  }

  async handleFormSubmit(e) {
    e.preventDefault()

    const formData = {
      name: document.getElementById("measureName").value,
      description: document.getElementById("measureDescription").value,
      linkType: document.getElementById("linkType").value,
      linkedItemId: Number.parseInt(document.getElementById("linkedItem").value),
      unit: document.getElementById("measureUnit").value,
      frequency: document.getElementById("measureFrequency").value,
      targetValue: Number.parseFloat(document.getElementById("targetValue").value),
      currentValue: document.getElementById("currentValue").value
        ? Number.parseFloat(document.getElementById("currentValue").value)
        : null,
      alertThreshold: document.getElementById("alertThreshold").value
        ? Number.parseInt(document.getElementById("alertThreshold").value)
        : null,
      dataSource: document.getElementById("dataSource").value,
    }

    // Get linked item name
    let linkedItemName = ""
    const linkedItemId = formData.linkedItemId
    switch (formData.linkType) {
      case "objective":
        const objective = this.objectives.find((o) => o.id === linkedItemId)
        linkedItemName = objective ? objective.title : ""
        break
      case "goal":
        const goal = this.goals.find((g) => g.id === linkedItemId)
        linkedItemName = goal ? goal.title : ""
        break
      case "strategy":
        const strategy = this.strategies.find((s) => s.id === linkedItemId)
        linkedItemName = strategy ? strategy.title : ""
        break
    }

    try {
      if (this.currentMeasureId) {
        // Update existing measure
        const measureIndex = this.measures.findIndex((m) => m.id === this.currentMeasureId)
        if (measureIndex !== -1) {
          this.measures[measureIndex] = {
            ...this.measures[measureIndex],
            ...formData,
            linkedItemName,
            updatedAt: new Date().toISOString().split("T")[0],
          }
        }
      } else {
        // Create new measure
        const newMeasure = {
          id: Math.max(...this.measures.map((m) => m.id), 0) + 1,
          ...formData,
          linkedItemName,
          createdAt: new Date().toISOString().split("T")[0],
          updatedAt: new Date().toISOString().split("T")[0],
        }
        this.measures.push(newMeasure)
      }

      this.closeModal()
      this.renderMeasures()
    } catch (error) {
      console.error("Error saving measure:", error)
      alert("Error saving measure. Please try again.")
    }
  }

  async handleDataEntrySubmit(e) {
    e.preventDefault()

    const newValue = Number.parseFloat(document.getElementById("newValue").value)
    const entryDate = document.getElementById("entryDate").value
    const notes = document.getElementById("entryNotes").value

    try {
      // Update measure with new value
      const measureIndex = this.measures.findIndex((m) => m.id === this.dataEntryTargetId)
      if (measureIndex !== -1) {
        this.measures[measureIndex].currentValue = newValue
        this.measures[measureIndex].updatedAt = entryDate

        // In a real app, you would also save the historical data entry
        console.log("Data entry saved:", { measureId: this.dataEntryTargetId, value: newValue, date: entryDate, notes })
      }

      this.closeDataEntryModal()
      this.renderMeasures()
    } catch (error) {
      console.error("Error saving data entry:", error)
      alert("Error saving data entry. Please try again.")
    }
  }

  confirmDelete() {
    if (this.deleteTargetId) {
      this.measures = this.measures.filter((m) => m.id !== this.deleteTargetId)
      this.closeDeleteModal()
      this.renderMeasures()
    }
  }

  closeModal() {
    document.getElementById("measureModal").classList.add("hidden")
    document.getElementById("measureModal").classList.remove("flex")
    document.getElementById("measureForm").reset()
    this.currentMeasureId = null
  }

  closeDeleteModal() {
    document.getElementById("deleteModal").classList.add("hidden")
    document.getElementById("deleteModal").classList.remove("flex")
    this.deleteTargetId = null
  }

  closeDataEntryModal() {
    document.getElementById("dataEntryModal").classList.add("hidden")
    document.getElementById("dataEntryModal").classList.remove("flex")
    document.getElementById("dataEntryForm").reset()
    this.dataEntryTargetId = null
  }
}

// Global functions for HTML onclick handlers
function openCreateModal() {
  measuresManager.openCreateModal()
}

function closeModal() {
  measuresManager.closeModal()
}

function closeDeleteModal() {
  measuresManager.closeDeleteModal()
}

function closeDataEntryModal() {
  measuresManager.closeDataEntryModal()
}

function confirmDelete() {
  measuresManager.confirmDelete()
}

function logout() {
  if (window.authManager) {
    window.authManager.logout()
  } else {
    window.location.href = "login.html"
  }
}

// Initialize the measures manager after auth is ready
let measuresManager
function bootstrapMeasures() {
  if (!measuresManager) {
    measuresManager = new MeasuresManager()
  }
}

if (window.authManager && window.authManager.getAuthToken()) {
  bootstrapMeasures()
} else {
  document.addEventListener('authReady', bootstrapMeasures, { once: true })
}
