import { Chart } from "@/components/ui/chart"
// Dashboard JavaScript for OGSM Tracker
class Dashboard {
  constructor() {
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

    // Initialize charts
    this.initializeCharts()

    // Bind events
    this.bindEvents()

    // Load dashboard data
    this.loadDashboardData()
  }

  loadUserData() {
    const userData = window.authManager.getUserData()
    if (userData) {
      // Update user display elements
      const userInitials = document.getElementById("userInitials")
      const userName = document.getElementById("userName")
      const userCompany = document.getElementById("userCompany")
      const welcomeName = document.getElementById("welcomeName")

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

      if (welcomeName) {
        welcomeName.textContent = userData.first_name || "User"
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

    // User menu button
    const userMenuBtn = document.getElementById("userMenuBtn")
    if (userMenuBtn) {
      userMenuBtn.addEventListener("click", () => {
        // Toggle user menu (implement dropdown if needed)
        console.log("[v0] User menu clicked")
      })
    }

    // Notification button
    const notificationBtn = document.getElementById("notificationBtn")
    if (notificationBtn) {
      notificationBtn.addEventListener("click", () => {
        // Show notifications (implement modal if needed)
        console.log("[v0] Notifications clicked")
      })
    }

    // Quick action buttons
    this.bindQuickActions()
  }

  bindQuickActions() {
    const quickActionButtons = document.querySelectorAll("[class*='btn-']")
    quickActionButtons.forEach((button) => {
      button.addEventListener("click", (e) => {
        const buttonText = button.textContent.trim()
        console.log(`[v0] Quick action clicked: ${buttonText}`)

        switch (buttonText) {
          case "Add Objective":
            window.location.href = "objectives.html?action=create"
            break
          case "Create Goal":
            window.location.href = "goals.html?action=create"
            break
          case "View Reports":
            // Implement reports view
            console.log("[v0] View Reports clicked")
            break
          case "Settings":
            // Implement settings page
            console.log("[v0] Settings clicked")
            break
        }
      })
    })
  }

  async loadDashboardData() {
    try {
      // Load summary statistics
      const summaryData = await window.authManager.apiCall("/dashboard/summary.php")
      if (summaryData && summaryData.success) {
        this.updateSummaryCards(summaryData.data)
      }

      // Load recent activity
      const activityData = await window.authManager.apiCall("/dashboard/activity.php")
      if (activityData && activityData.success) {
        this.updateRecentActivity(activityData.data)
      }

      // Load chart data
      const chartData = await window.authManager.apiCall("/dashboard/charts.php")
      if (chartData && chartData.success) {
        this.updateCharts(chartData.data)
      }
    } catch (error) {
      console.error("[v0] Error loading dashboard data:", error)
      // Use mock data for development
      this.loadMockData()
    }
  }

  updateSummaryCards(data) {
    const elements = {
      totalObjectives: document.getElementById("totalObjectives"),
      activeGoals: document.getElementById("activeGoals"),
      totalStrategies: document.getElementById("totalStrategies"),
      keyMeasures: document.getElementById("keyMeasures"),
    }

    if (data.objectives && elements.totalObjectives) {
      elements.totalObjectives.textContent = data.objectives.total || "0"
    }

    if (data.goals && elements.activeGoals) {
      elements.activeGoals.textContent = data.goals.active || "0"
    }

    if (data.strategies && elements.totalStrategies) {
      elements.totalStrategies.textContent = data.strategies.total || "0"
    }

    if (data.measures && elements.keyMeasures) {
      elements.keyMeasures.textContent = data.measures.total || "0"
    }
  }

  updateRecentActivity(activities) {
    // Implementation for updating recent activity list
    console.log("[v0] Recent activity data:", activities)
  }

  initializeCharts() {
    const ctx = document.getElementById("progressChart")
    if (!ctx) return

    this.progressChart = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels: ["Completed", "In Progress", "Not Started"],
        datasets: [
          {
            data: [65, 25, 10],
            backgroundColor: ["#059669", "#10b981", "#e5e7eb"],
            borderWidth: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              padding: 20,
              usePointStyle: true,
            },
          },
        },
        cutout: "70%",
      },
    })
  }

  updateCharts(chartData) {
    if (this.progressChart && chartData.progress) {
      this.progressChart.data.datasets[0].data = [
        chartData.progress.completed || 65,
        chartData.progress.inProgress || 25,
        chartData.progress.notStarted || 10,
      ]
      this.progressChart.update()
    }
  }

  loadMockData() {
    // Mock data for development/testing
    const mockSummary = {
      objectives: { total: 12 },
      goals: { active: 28 },
      strategies: { total: 45 },
      measures: { total: 18 },
    }

    this.updateSummaryCards(mockSummary)

    const mockChartData = {
      progress: {
        completed: 65,
        inProgress: 25,
        notStarted: 10,
      },
    }

    this.updateCharts(mockChartData)
  }
}

// Initialize dashboard when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  window.dashboard = new Dashboard()
})
