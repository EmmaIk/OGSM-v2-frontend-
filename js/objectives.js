// Objectives Management JavaScript for OGSM Tracker
class ObjectivesManager {
  constructor() {
    this.apiBaseUrl = "http://127.0.0.1:8000/api";
    this.objectives = [];
    this.goals = [];
    this.goalsByObjective = {};
    this.expandedObjectives = new Set();
    this.currentObjective = null;
    this.init();
  }

  // Show or hide loading indicator
  showLoading(show = true) {
    const loadingIndicator = document.getElementById('loadingIndicator');
    const mainContent = document.getElementById('mainContent');
    
    if (loadingIndicator) {
      loadingIndicator.classList.toggle('hidden', !show);
    }
    
    if (mainContent) {
      mainContent.style.opacity = show ? '0.5' : '1';
      mainContent.style.pointerEvents = show ? 'none' : 'auto';
    }
  }

  // Hide loading indicator
  hideLoading() {
    this.showLoading(false);
  }

  init() {
    // Load user data
    this.loadUserData();

    // Bind events
    this.bindEvents();

    // Load objectives and goals
    this.loadObjectives();
    this.loadGoals();
  }

  async loadGoals() {
    this.showLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        console.warn('No authentication token found, redirecting to login');
        this.redirectToLogin();
        return;
      }

      console.log('Fetching goals from:', `${this.apiBaseUrl}/goals`);
      const response = await fetch(`${this.apiBaseUrl}/goals`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });

      console.log('Goals API response status:', response.status);
      const responseData = await response.json();
      console.log('Goals API response data:', responseData);

      if (response.ok) {
        // Handle different possible response structures
        if (Array.isArray(responseData)) {
          this.goals = responseData;
        } else if (responseData && Array.isArray(responseData.data)) {
          this.goals = responseData.data;
        } else {
          console.warn('Unexpected API response format:', responseData);
          this.goals = [];
        }
        
        console.log(`Successfully loaded ${this.goals.length} goals`);
        this.showMessage('Goals loaded successfully', 'success');
      } else {
        throw new Error(responseData.message || 'Failed to load goals');
      }
    } catch (error) {
      console.error('Failed to load goals:', error);
      this.showMessage(
        error.message || 'Failed to load goals. Using demo data.',
        'error'
      );
      
      // Fallback to mock data in development
      if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.hostname === '') {
        console.warn('Falling back to mock goals data');
        this.loadMockGoals();
      }
    } finally {
      this.buildGoalsByObjective();
      this.renderObjectives();
      this.hideLoading();
    }
  }

  loadMockGoals() {
    this.goals = [
      {
        id: 1,
        title: 'Increase Sales Revenue by 25%',
        description: 'Achieve $1.25M in sales revenue by end of Q4',
        objective_id: 1,
        status: 'active',
        priority: 'high',
        target_value: 1250000,
        current_value: 850000,
        unit: '$',
        due_date: '2024-12-31'
      },
      {
        id: 2,
        title: 'Achieve 95% Customer Satisfaction',
        description: 'Maintain customer satisfaction rating above 95%',
        objective_id: 2,
        status: 'active',
        priority: 'high',
        target_value: 95,
        current_value: 92,
        unit: '%',
        due_date: '2024-11-30'
      }
    ];
  }

  buildGoalsByObjective() {
    const map = {};
    for (const g of this.goals) {
      const key = g.objective_id;
      if (!map[key]) map[key] = [];
      map[key].push(g);
    }
    this.goalsByObjective = map;
  }

  loadUserData() {
    const userData = localStorage.getItem('user');
    if (userData) {
      try {
        const user = JSON.parse(userData);
        this.currentUser = user;
        
        // Update welcome message
        const welcomeElement = document.getElementById('welcomeUser');
        if (welcomeElement) {
          welcomeElement.textContent = `Welcome, ${user.name || 'User'}!`;
        }
        
        // Update user name display
        const userName = document.querySelector('[data-user-name]');
        if (userName) {
          const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ');
          userName.textContent = fullName || 'User';
        }
        
        // Update company display
        const userCompany = document.querySelector('[data-user-company]');
        if (userCompany) {
          userCompany.textContent = user.company || 'Company';
        }
      } catch (e) {
        console.error('Error parsing user data:', e);
      }
    }
  }

  bindEvents() {
    // Logout button
    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", (e) => {
        e.preventDefault();
        this.logout();
      });
    }

    // Create objective button
    const createObjectiveBtn = document.getElementById("createObjectiveBtn")
    if (createObjectiveBtn) {
      createObjectiveBtn.addEventListener("click", () => {
        this.openCreateModal()
      })
    }

    // Modal events
    this.bindModalEvents()

    // Filter events
    this.bindFilterEvents()

    // Progress slider
    const progressSlider = document.getElementById("objectiveProgress")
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
    const objectiveForm = document.getElementById("objectiveForm")
    if (objectiveForm) {
      objectiveForm.addEventListener("submit", (e) => this.handleFormSubmit(e))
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
    const objectiveModal = document.getElementById("objectiveModal")
    const deleteModal = document.getElementById("deleteModal")

    if (objectiveModal) {
      objectiveModal.addEventListener("click", (e) => {
        if (e.target === objectiveModal) {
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
    const statusFilter = document.getElementById("statusFilter")
    const priorityFilter = document.getElementById("priorityFilter")
    const refreshBtn = document.getElementById("refreshBtn")

    if (searchInput) {
      searchInput.addEventListener("input", () => this.filterObjectives())
    }

    if (statusFilter) {
      statusFilter.addEventListener("change", () => this.filterObjectives())
    }

    if (priorityFilter) {
      priorityFilter.addEventListener("change", () => this.filterObjectives())
    }

    if (refreshBtn) {
      refreshBtn.addEventListener("click", () => this.loadObjectives())
    }
  }

  async loadObjectives() {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        console.warn('No authentication token found, redirecting to login');
        window.location.href = 'login.html';
        return;
      }
      
      this.showLoading(true);
      
      // First try to load from API
      try {
        const response = await fetch(`${this.apiBaseUrl}/objectives`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          },
          credentials: 'include'
        });

        if (response.ok) {
          const data = await response.json();
          this.objectives = Array.isArray(data) ? data : [];
          
          if (this.objectives.length > 0) {
            console.log('Successfully loaded objectives from API');
            this.renderObjectives();
            this.hideLoading();
            return;
          }
        }
        
        // If we get here, either the API call failed or returned no data
        console.warn('No objectives found from API, falling back to mock data');
        this.loadMockData();
        
      } catch (apiError) {
        console.error('API Error:', apiError);
        console.warn('Falling back to mock data due to API error');
        this.loadMockData();
      }
      
    } catch (error) {
      console.error('Error in loadObjectives:', error);
      this.showError('Failed to load objectives. Using demo data.');
      this.loadMockData();
    } finally {
      this.hideLoading();
    }
  }

  loadMockData() {
    // Mock data for development
    this.objectives = [
      {
        id: 1,
        title: "Increase Market Share",
        description: "Expand our market presence by 25% in the next fiscal year",
        status: "active",
        priority: "high",
        progress: 65,
        start_date: "2024-01-01",
        due_date: "2024-12-31",
        created_at: "2024-01-01",
      },
      {
        id: 2,
        title: "Improve Customer Satisfaction",
        description: "Achieve 95% customer satisfaction rating through enhanced service quality",
        status: "active",
        priority: "high",
        progress: 80,
        start_date: "2024-02-01",
        due_date: "2024-11-30",
        created_at: "2024-02-01",
      },
      {
        id: 3,
        title: "Launch New Product Line",
        description: "Successfully launch and market our new eco-friendly product range",
        status: "completed",
        priority: "medium",
        progress: 100,
        start_date: "2024-01-15",
        due_date: "2024-06-30",
        created_at: "2024-01-15",
      },
    ];
    
    // Update goals by objective mapping
    this.buildGoalsByObjective();
    
    // Render the objectives
    this.renderObjectives();
    
    // Hide loading state
    this.hideLoading();
  }

  renderObjectives() {
    const tbody = document.getElementById("objectivesTableBody")
    const emptyState = document.getElementById("emptyState")
    const objectiveCount = document.getElementById("objectiveCount")

    if (!tbody) return

    if (this.objectives.length === 0) {
      tbody.innerHTML = ""
      if (emptyState) emptyState.classList.remove("hidden")
      if (objectiveCount) objectiveCount.textContent = "0 objectives"
      return
    }

    if (emptyState) emptyState.classList.add("hidden")
    if (objectiveCount)
      objectiveCount.textContent = `${this.objectives.length} objective${this.objectives.length !== 1 ? "s" : ""}`

    tbody.innerHTML = this.objectives
      .map((objective) => {
        const goals = this.goalsByObjective[objective.id] || []
        const count = goals.length
        const expanded = this.expandedObjectives.has(objective.id)
        return `
      <tr class="hover:bg-gray-50">
        <td class="px-6 py-4">
          <div>
            <a href="ogsm-grid.html?objectiveId=${objective.id}" class="text-sm font-medium text-emerald-700 hover:text-emerald-900 hover:underline">${this.escapeHtml(objective.title)}</a>
            <div class="text-sm text-gray-500">${this.escapeHtml(objective.description || "").substring(0, 100)}${objective.description && objective.description.length > 100 ? "..." : ""}</div>
          </div>
        </td>
        <td class="px-6 py-4">
          <span class="inline-flex px-2 py-1 text-xs font-semibold rounded-full status-${objective.status}">
            ${this.capitalizeFirst(objective.status)}
          </span>
        </td>
        <td class="px-6 py-4">
          <span class="text-sm text-gray-900 ${this.getPriorityColor(objective.priority)}">
            ${this.capitalizeFirst(objective.priority)}
          </span>
        </td>
        <td class="px-6 py-4">
          <div class="flex items-center">
            <div class="w-full bg-gray-200 rounded-full h-2 mr-2">
              <div class="bg-emerald-600 h-2 rounded-full" style="width: ${objective.progress}%"></div>
            </div>
            <span class="text-sm text-gray-600">${objective.progress}%</span>
          </div>
        </td>
        <td class="px-6 py-4 text-sm text-gray-900">
          ${objective.due_date ? this.formatDate(objective.due_date) : "No due date"}
        </td>
        <td class="px-6 py-4 text-sm">
          <button class="text-emerald-600 hover:text-emerald-800 font-medium" onclick="window.objectivesManager.toggleGoals(${objective.id})">
            ${expanded ? "Hide" : "View"} goals (${count})
          </button>
        </td>
        <td class="px-6 py-4 text-sm font-medium">
          <div class="flex items-center space-x-2">
            <button onclick="window.objectivesManager.editObjective(${objective.id})" class="text-emerald-600 hover:text-emerald-900">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
              </svg>
            </button>
            <button onclick="window.objectivesManager.deleteObjective(${objective.id})" class="text-red-600 hover:text-red-900">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
              </svg>
            </button>
          </div>
        </td>
      </tr>
      ${expanded ? this.renderGoalsRow(objective.id) : ""}
    `
      })
      .join("")
  }

  renderGoalsRow(objectiveId) {
    const goals = this.goalsByObjective[objectiveId] || []
    const content = goals.length
      ? goals
          .map(
            (goal) => `
        <div class="p-4 border rounded-lg bg-white">
          <div class="flex items-center justify-between">
            <div class="min-w-0">
              <div class="text-sm font-medium text-gray-900">${this.escapeHtml(goal.title)}</div>
              <div class="text-sm text-gray-500 truncate">${this.escapeHtml(goal.description || "")}</div>
            </div>
            <div class="flex items-center space-x-4">
              <span class="inline-flex px-2 py-1 text-xs font-semibold rounded-full status-${goal.status}">${this.capitalizeFirst(goal.status)}</span>
              <span class="text-sm ${this.getPriorityColor(goal.priority)}">${this.capitalizeFirst(goal.priority || "")}</span>
              <div class="w-40">
                <div class="flex items-center">
                  <div class="w-full bg-gray-200 rounded-full h-2 mr-2">
                    <div class="bg-emerald-600 h-2 rounded-full" style="width: ${this.calculateProgress(goal)}%"></div>
                  </div>
                  <span class="text-xs text-gray-600">${this.calculateProgress(goal)}%</span>
                </div>
              </div>
              <span class="text-sm text-gray-700">${goal.due_date ? this.formatDate(goal.due_date) : "No due date"}</span>
            </div>
          </div>
        </div>`,
          )
          .join("<div class=\"h-2\"></div>")
      : '<div class="text-sm text-gray-600">No goals linked to this objective yet.</div>'

    // Colspan must match table headers count (7)
    return `
      <tr class="bg-gray-50">
        <td colspan="7" class="px-6 py-4">
          <div class="space-y-2">
            ${content}
          </div>
        </td>
      </tr>
    `
  }

  toggleGoals(objectiveId) {
    if (this.expandedObjectives.has(objectiveId)) {
      this.expandedObjectives.delete(objectiveId)
    } else {
      this.expandedObjectives.add(objectiveId)
    }
    this.renderObjectives()
  }

  filterObjectives() {
    const searchTerm = document.getElementById("searchInput")?.value.toLowerCase() || ""
    const statusFilter = document.getElementById("statusFilter")?.value || ""
    const priorityFilter = document.getElementById("priorityFilter")?.value || ""

    const filteredObjectives = this.objectives.filter((objective) => {
      const matchesSearch =
        objective.title.toLowerCase().includes(searchTerm) ||
        (objective.description && objective.description.toLowerCase().includes(searchTerm))
      const matchesStatus = !statusFilter || objective.status === statusFilter
      const matchesPriority = !priorityFilter || objective.priority === priorityFilter

      return matchesSearch && matchesStatus && matchesPriority
    })

    // Temporarily store filtered objectives for rendering
    const originalObjectives = this.objectives
    this.objectives = filteredObjectives
    this.renderObjectives()
    this.objectives = originalObjectives
  }

  openCreateModal() {
    this.currentObjective = null
    this.resetForm()

    const modal = document.getElementById("objectiveModal")
    const modalTitle = document.getElementById("modalTitle")
    const submitBtnText = document.getElementById("submitBtnText")

    if (modalTitle) modalTitle.textContent = "Create New Objective"
    if (submitBtnText) submitBtnText.textContent = "Create Objective"
    if (modal) modal.classList.add("active")
  }

  editObjective(id) {
    const objective = this.objectives.find((obj) => obj.id === id)
    if (!objective) return

    this.currentObjective = objective
    this.populateForm(objective)

    const modal = document.getElementById("objectiveModal")
    const modalTitle = document.getElementById("modalTitle")
    const submitBtnText = document.getElementById("submitBtnText")

    if (modalTitle) modalTitle.textContent = "Edit Objective"
    if (submitBtnText) submitBtnText.textContent = "Update Objective"
    if (modal) modal.classList.add("active")
  }

  deleteObjective(id) {
    const objective = this.objectives.find((obj) => obj.id === id)
    if (!objective) return

    this.currentObjective = objective

    const deleteModal = document.getElementById("deleteModal")
    const deleteObjectiveName = document.getElementById("deleteObjectiveName")

    if (deleteObjectiveName) deleteObjectiveName.textContent = objective.title
    if (deleteModal) deleteModal.classList.add("active")
  }

  closeModal() {
    const modal = document.getElementById("objectiveModal")
    if (modal) modal.classList.remove("active")
    this.resetForm()
  }

  closeDeleteModal() {
    const deleteModal = document.getElementById("deleteModal")
    if (deleteModal) deleteModal.classList.remove("active")
    this.currentObjective = null
  }

  resetForm() {
    const form = document.getElementById("objectiveForm")
    if (form) form.reset()

    const progressValue = document.getElementById("progressValue")
    if (progressValue) progressValue.textContent = "0%"
  }

  populateForm(objective) {
    const fields = {
      objectiveId: objective.id,
      objectiveTitle: objective.title,
      objectiveDescription: objective.description,
      objectiveStatus: objective.status,
      objectivePriority: objective.priority,
      objectiveStartDate: objective.start_date,
      objectiveDueDate: objective.due_date,
      objectiveProgress: objective.progress,
    }

    Object.entries(fields).forEach(([fieldId, value]) => {
      const field = document.getElementById(fieldId)
      if (field && value !== undefined) {
        field.value = value
      }
    })

    const progressValue = document.getElementById("progressValue")
    if (progressValue) progressValue.textContent = `${objective.progress}%`
  }

  async handleFormSubmit(event) {
    event.preventDefault()
    
    const form = event.target
    const formData = new FormData(form)
    const objectiveData = {
      title: formData.get('title'),
      description: formData.get('description'),
      progress: parseInt(formData.get('progress') || 0),
      start_date: formData.get('start_date'),
      target_date: formData.get('target_date'),
      status: formData.get('status')
    }
    
    // Basic validation
    if (!objectiveData.title) {
      this.showError('Title is required')
      return
    }
    
    this.showLoading(form)
    
    try {
      const token = window.authManager && window.authManager.getAuthToken()
      if (!token) {
        throw new Error('No authentication token found')
      }
      
      const url = this.currentObjective
        ? `${this.apiBaseUrl}/objectives/${this.currentObjective.id}`
        : `${this.apiBaseUrl}/objectives`;
      
      const method = this.currentObjective ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(objectiveData)
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to save objective');
      }
      
      this.closeModal();
      await this.loadObjectives();
      this.showSuccess(`Objective ${this.currentObjective ? 'updated' : 'created'} successfully!`);
    } catch (error) {
      console.error('Failed to save objective:', error);
      this.showError(error.message || 'Failed to save objective. Please try again.');
    } finally {
      this.hideLoading();
    }
  }

  async confirmDelete() {
    if (!this.currentObjective) return;

    try {
      const token = window.authManager && window.authManager.getAuthToken();
      if (!token) {
        throw new Error('No authentication token found');
      }
      
      const response = await fetch(`${this.apiBaseUrl}/objectives/${this.currentObjective.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete objective');
      }
      
      this.closeDeleteModal()
      await this.loadObjectives()
      this.showSuccess('Objective deleted successfully!')
    } catch (error) {
      console.error('Failed to delete objective:', error)
      this.showError(error.message || 'Failed to delete objective. Please try again.')
    }
  }

  // Show loading state for forms
  showFormLoading(form = null) {
    const submitBtn = form ? form.querySelector('button[type="submit"]') : null;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Saving...';
    }
  }
  
  // Show error message
  showError(message) {
    const errorDiv = document.getElementById('errorMessage');
    if (errorDiv) {
      const p = errorDiv.querySelector('p');
      if (p) p.textContent = message;
      errorDiv.classList.remove('hidden');
      
      // Auto-hide after 5 seconds
      setTimeout(() => {
        errorDiv.classList.add('hidden');
      }, 5000);
    }
  }
  
  // Show success message
  showSuccess(message) {
    const successDiv = document.getElementById('successMessage');
    if (successDiv) {
      const p = successDiv.querySelector('p');
      if (p) p.textContent = message;
      successDiv.classList.remove('hidden');
      
      // Auto-hide after 5 seconds
      setTimeout(() => {
        successDiv.classList.add('hidden');
      }, 5000);
    }
  }
  
  // Show loading state
  showLoading(show) {
    const loadingIndicator = document.getElementById('loadingIndicator');
    const mainContent = document.getElementById('mainContent');
    
    if (loadingIndicator) loadingIndicator.classList.toggle('hidden', !show);
    if (mainContent) mainContent.classList.toggle('opacity-50', show);
    if (mainContent) mainContent.classList.toggle('pointer-events-none', show);
  }

  // Show message to user
  showMessage(message, type = 'success') {
    this.hideMessages();
    
    const messageDiv = type === 'error' 
      ? document.getElementById('errorMessage')
      : document.getElementById('successMessage');
      
    if (messageDiv) {
      const messageText = messageDiv.querySelector('p');
      if (messageText) messageText.textContent = message;
      messageDiv.classList.remove('hidden');
      
      // Auto-hide after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add('hidden');
      }, 5000);
    }
  }

  // Hide all messages
  hideMessages() {
    const errorDiv = document.getElementById('errorMessage');
    const successDiv = document.getElementById('successMessage');
    
    if (errorDiv) errorDiv.classList.add('hidden');
    if (successDiv) successDiv.classList.add('hidden');
  }
  
  // Logout user
  logout() {
    // Clear auth data from localStorage
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('refreshToken');
    
    // Redirect to login page
    window.location.href = 'login.html';
  }
  
  // Redirect to login if not authenticated
  redirectToLogin() {
    this.showMessage('Your session has expired. Please log in again.', 'error');
    setTimeout(() => {
      this.logout();
    }, 1500);
  }

  // Hide loading state
  hideLoading() {
    this.showLoading(false);
  }

  // Utility methods
  calculateProgress(goal) {
    if (!goal || !goal.target_value || goal.target_value === 0) return 0
    const progress = (Number(goal.current_value || 0) / Number(goal.target_value)) * 100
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

// Initialize objectives manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  // Check authentication
  const token = localStorage.getItem('token');
  if (!token) {
    console.warn('No authentication token found, redirecting to login');
    window.location.href = 'login.html';
    return;
  }
  
  // Initialize the manager
  const objectivesManager = new ObjectivesManager();
  window.objectivesManager = objectivesManager;
});
