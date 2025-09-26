// OGSM Grid Management
class OGSMGrid {
  constructor() {
    this.objectives = [];
    this.goals = [];
    this.strategies = [];
    this.measures = [];
    this.comments = []; // no backend yet; keep local
    this.selectedGoalId = null;
    this.selectedObjectiveId = this.getObjectiveIdFromUrl();
    this.baseURL = (window.CONFIG && window.CONFIG.API && window.CONFIG.API.BASE_URL)
      ? window.CONFIG.API.BASE_URL.replace(/\/+$/, "")
      : "http://127.0.0.1:8000/api";
    this.searchQuery = "";
    this.loading = {
      objectives: false,
      goals: false,
      strategies: false,
      measures: false
    };
  }
  
  // Get objective ID from URL or use default
  getObjectiveIdFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const id = parseInt(params.get('objectiveId'));
    return isNaN(id) ? null : id;
  }
  
  // Set loading state for a section
  setLoading(section, isLoading) {
    if (this.loading.hasOwnProperty(section)) {
      this.loading[section] = isLoading;
      const loadingElement = document.getElementById(`${section}Loading`);
      if (loadingElement) {
        loadingElement.style.display = isLoading ? 'block' : 'none';
      }
    }
  }
  
  // Load all objectives from the API or fallback to mock data
  async loadObjectives() {
    try {
      this.setLoading('objectives', true);
      const data = await this.apiFetch('/objectives');
      this.objectives = Array.isArray(data) ? data : [];
      
      // If no objectives from API, use mock data
      if (this.objectives.length === 0) {
        this.loadMockObjectives();
      }
      
      // If no objective is selected, select the first one
      if (!this.selectedObjectiveId && this.objectives.length > 0) {
        this.selectedObjectiveId = this.objectives[0].id;
      }
      
      return this.objectives;
    } catch (error) {
      console.error('Error loading objectives:', error);
      this.loadMockObjectives();
      return this.objectives;
    } finally {
      this.setLoading('objectives', false);
    }
  }
  
  // Load mock objectives for development
  loadMockObjectives() {
    this.objectives = [
      { 
        id: 1, 
        title: 'Increase Market Share', 
        description: 'Expand market presence by 25%',
        status: 'active',
        progress: 45
      },
      { 
        id: 2, 
        title: 'Improve Customer Satisfaction', 
        description: 'Achieve 95% satisfaction rate',
        status: 'active',
        progress: 30
      },
      { 
        id: 3, 
        title: 'Launch New Product Line', 
        description: 'Successfully introduce 5 new products',
        status: 'planning',
        progress: 15
      }
    ];
  }
  
  // Get the title of an objective by ID
  getObjectiveTitle(objectiveId) {
    const objective = this.objectives.find(obj => obj.id === objectiveId);
    return objective ? objective.title : 'Unknown Objective';
  }
  
  // Load all data for the selected objective
  async loadObjectiveData() {
    if (!this.selectedObjectiveId) return;
    
    try {
      // Update the current objective display
      const currentObjective = this.objectives.find(obj => obj.id === this.selectedObjectiveId);
      if (currentObjective) {
        const objectiveTitle = document.getElementById('objectiveTitle');
        if (objectiveTitle) {
          objectiveTitle.textContent = currentObjective.title;
        }
        const currentObjectiveSpan = document.getElementById('currentObjective');
        if (currentObjectiveSpan) {
          currentObjectiveSpan.textContent = currentObjective.title;
        }
      }
      
      // Load related data
      await Promise.all([
        this.loadGoals(),
        this.loadStrategies(),
        this.loadMeasures()
      ]);
      
      // Update the URL with the selected objective
      const url = new URL(window.location.href);
      url.searchParams.set('objectiveId', this.selectedObjectiveId);
      window.history.pushState({}, '', url);
      
    } catch (error) {
      console.error('Error loading objective data:', error);
      this.toast('Failed to load objective data', 'error');
    }
  }
  
  // Render the objectives list
  renderObjectives() {
    const container = document.getElementById('objectivesContainer');
    if (!container) return;
    
    if (this.objectives.length === 0) {
      container.innerHTML = '<div class="text-center py-4 text-gray-500">No objectives found. Create one to get started.</div>';
      return;
    }
    
    container.innerHTML = this.objectives.map(objective => `
      <div class="p-4 border-b border-gray-200 hover:bg-gray-50 cursor-pointer ${objective.id === this.selectedObjectiveId ? 'bg-blue-50' : ''}"
           onclick="window.ogsmGrid.switchObjective(${objective.id})">
        <div class="flex justify-between items-center">
          <h3 class="font-medium text-gray-900">${this.escapeHtml(objective.title)}</h3>
          <span class="px-2 py-1 text-xs rounded-full ${
            objective.status === 'active' ? 'bg-green-100 text-green-800' :
            objective.status === 'completed' ? 'bg-blue-100 text-blue-800' :
            'bg-gray-100 text-gray-800'
          }">
            ${objective.status || 'draft'}
          </span>
        </div>
        <p class="text-sm text-gray-600 mt-1">${this.escapeHtml(objective.description || '')}</p>
        <div class="mt-2">
          <div class="w-full bg-gray-200 rounded-full h-2">
            <div class="bg-blue-600 h-2 rounded-full" style="width: ${objective.progress || 0}%"></div>
          </div>
          <div class="flex justify-between mt-1 text-xs text-gray-500">
            <span>${objective.progress || 0}% Complete</span>
          </div>
        </div>
      </div>
    `).join('');
  }
  
  // Helper to get days remaining (mock implementation)
  getDaysRemaining(dueDate) {
    if (!dueDate) return 'No due date';
    const now = new Date();
    const due = new Date(dueDate);
    const diffTime = due - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? `${diffDays} days left` : 'Overdue';
  }
  
  // Helper to escape HTML for safe rendering
  escapeHtml(unsafe) {
    if (!unsafe) return '';
    return unsafe
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Show toast notification
  toast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `fixed bottom-4 right-4 px-4 py-2 rounded-md text-white ${
      type === 'error' ? 'bg-red-500' : 
      type === 'success' ? 'bg-green-500' : 
      'bg-blue-500'
    }`;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => {
      document.body.removeChild(toast);
    }, 3000);
  }

  async init() {
    try {
      // Set up loading state
      this.setLoading('objectives', true);
      
      // Load objectives first
      await this.loadObjectives();
      
      // If no objectives, show message and return
      if (this.objectives.length === 0) {
        console.warn('No objectives found');
        this.toast('No objectives found. Please create an objective first.', 'warning');
        return;
      }
      
      // If no objective is selected, select the first one
      if (!this.selectedObjectiveId && this.objectives.length > 0) {
        this.selectedObjectiveId = this.objectives[0].id;
      }
      
      // Show current objective in toolbar
      const currentObjective = this.objectives.find(obj => obj.id === this.selectedObjectiveId);
      const objectiveTitle = document.getElementById('objectiveTitle');
      const currentObjectiveSpan = document.getElementById('currentObjective');
      
      if (objectiveTitle && currentObjective) {
        objectiveTitle.textContent = currentObjective.title;
      }
      
      if (currentObjectiveSpan && currentObjective) {
        currentObjectiveSpan.textContent = currentObjective.title;
      }
      
      // Set up event listeners
      this.setupEventListeners();
      
      // Populate objective switcher
      this.populateObjectiveSwitcher();
      
      // Load and render data for the selected objective
      if (this.selectedObjectiveId) {
        await this.loadObjectiveData();
        this.render();
      }
      
    } catch (error) {
      console.error('Error initializing OGSM Grid:', error);
      this.toast('Failed to initialize OGSM Grid', 'error');
    } finally {
      this.setLoading('objectives', false);
    }
  }

  setupEventListeners() {
    // Goal form
    const goalForm = document.getElementById("goalForm");
    if (goalForm) {
      goalForm.addEventListener("submit", (e) => {
        e.preventDefault();
        this.saveGoal();
      });
    }

    // Strategy form
    const strategyForm = document.getElementById("strategyForm");
    if (strategyForm) {
      strategyForm.addEventListener("submit", (e) => {
        e.preventDefault();
        this.saveStrategy();
      });
    }

    // Measure form
    const measureForm = document.getElementById("measureForm");
    if (measureForm) {
      measureForm.addEventListener("submit", (e) => {
        e.preventDefault();
        this.saveMeasure();
      });
    }

    // Comment form
    const commentForm = document.getElementById("commentForm");
    if (commentForm) {
      commentForm.addEventListener("submit", (e) => {
        e.preventDefault();
        this.saveComment();
      });
    }

    // Logout button
    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        localStorage.removeItem('token');
        localStorage.removeItem('authToken');
        window.location.href = 'login.html';
      });
    }

    // Search input
    const search = document.getElementById("goalSearch");
    if (search) {
      search.addEventListener("input", (e) => {
        this.searchQuery = e.target.value.toLowerCase();
        this.renderGoals();
      });
    }

    // Refresh button
    const refreshBtn = document.getElementById("refreshBtn");
    if (refreshBtn) {
      refreshBtn.addEventListener("click", async () => {
        await this.loadObjectives();
        await this.loadObjectiveData();
        this.render();
        this.toast("Data refreshed", "success");
      });
    }

    const switcher = document.getElementById("objectiveSwitcher")
    if (switcher) {
      switcher.addEventListener("change", async (e) => {
        const newId = Number(e.target.value)
        if (!newId || newId === this.objectiveId) return
        await this.switchObjective(newId)
      })
    }
  }

  loadData() {
    this.loadGoals()
  }

  async populateObjectiveSwitcher() {
    const switcher = document.getElementById('objectiveSwitcher');
    if (!switcher) return;

    try {
      // Clear existing options
      switcher.innerHTML = '';
      
      // Add a default option
      const defaultOption = document.createElement('option');
      defaultOption.value = '';
      defaultOption.textContent = 'Select an objective';
      switcher.appendChild(defaultOption);
      
      // Load objectives if not already loaded
      if (this.objectives.length === 0) {
        await this.loadObjectives();
      }
      
      // Add objectives to the dropdown
      this.objectives.forEach(obj => {
        const option = document.createElement('option');
        option.value = obj.id;
        option.textContent = obj.title || `Objective ${obj.id}`;
        option.selected = (obj.id === this.selectedObjectiveId);
        switcher.appendChild(option);
      });
      
      // Enable the switcher
      switcher.disabled = false;
    } catch (error) {
      console.error('Error populating objective switcher:', error);
      switcher.disabled = true;
    }
  }

  async switchObjective(newObjectiveId) {
    // Update internal state
    this.objectiveId = Number(newObjectiveId)
    // Update URL (without reload)
    const url = new URL(window.location.href)
    url.searchParams.set("objectiveId", String(this.objectiveId))
    window.history.replaceState({}, "", url.toString())
    // Update toolbar display
    const span = document.getElementById("currentObjective")
    if (span) span.textContent = String(this.objectiveId)
    // Clear current data
    this.goals = []
    this.strategies = []
    this.measures = []
    this.comments = []
    this.selectedGoalId = null
    this.selectedStrategyId = null
    // Update title
    await this.loadObjectiveTitle().catch(() => {})
    // Reload data
    await this.loadGoals()
    // Toast
    this.toast("Switched objective", "success")
  }

  async loadObjectiveTitle() {
    try {
      const data = await this.apiFetch(`/objectives/${this.objectiveId}`, { method: "GET" });
      const obj = (data && data.data) ? data.data : data;
      const title = obj && (obj.title || obj.name);
      const el = document.getElementById("objectiveTitle");
      if (el && title) el.textContent = title;
    } catch (e) {
      // Leave placeholder; not fatal
      console.warn("Failed to load objective title", e);
      const el = document.getElementById("objectiveTitle");
      const select = document.getElementById("objectiveSwitcher");
      if (el && select && select.options && select.selectedIndex >= 0) {
        const opt = select.options[select.selectedIndex];
        if (opt && opt.textContent) el.textContent = opt.textContent;
      }
    }
  }

  seedExampleData() {
    const oid = Number(this.selectedObjectiveId) || 1;
    const exampleGoalsByObjective = {
      1: [
        { id: -11, title: "Increase Sales Revenue by 25%", description: "Achieve $1.25M in sales revenue by end of Q4", active: true },
        { id: -12, title: "Expand into 2 new regions", description: "Open sales in 2 additional markets", active: false }
      ],
      2: [
        { id: -21, title: "Achieve 95% Customer Satisfaction", description: "Maintain CSAT above 95%", active: true },
        { id: -22, title: "Reduce churn to < 3%", description: "Improve retention with success programs", active: false }
      ],
      3: [
        { id: -31, title: "Launch MVP by Q2", description: "Ship core features and onboard first 50 users", active: true },
        { id: -32, title: "Secure 3 pilot customers", description: "Run pilots with lighthouse accounts", active: false }
      ]
    };
    
    const goalsList = exampleGoalsByObjective[oid] || [
      { id: -1, title: "Define key outcomes", description: "Draft initial OKRs for this objective", active: true }
    ];
    
    this.goals = goalsList;
    this.selectedGoalId = goalsList.length ? goalsList[0].id : null;
    
    if (this.selectedGoalId) {
      this.strategies = [
        { id: -101, goalId: this.selectedGoalId, title: "Kickoff initiative", description: "Form team and plan milestones" },
        { id: -102, goalId: this.selectedGoalId, title: "Launch campaign", description: "Run awareness and acquisition campaigns" }
      ];
      
      this.measures = [
        { id: -1001, goalId: this.selectedGoalId, strategyId: -101, title: "Milestones completed", description: "", target: 5, current: 1, unit: "#" },
        { id: -1002, goalId: this.selectedGoalId, strategyId: -102, title: "New leads generated", description: "", target: 1000, current: 250, unit: "leads" }
      ];
      
      this.comments = [
        { id: -5001, measureId: -1001, text: "Initial milestone reached" },
        { id: -5002, measureId: -1002, text: "Lead generation ramping up" }
      ];
    }
    
    console.log('Seeded data:', {
      goals: this.goals,
      strategies: this.strategies,
      measures: this.measures,
      comments: this.comments
    });
    
    // Force a re-render of all components
    this.render();
  }

// Initialize objective switcher event listener
const initObjectiveSwitcher = () => {
  const switcher = document.getElementById("objectiveSwitcher");
  if (switcher) {
    switcher.addEventListener("change", async (e) => {
      const newId = Number(e.target.value);
      if (!newId || newId === window.ogsmGrid?.objectiveId) return;
      await window.ogsmGrid?.switchObjective(newId);
    });
  }
};

  getAuthToken() {
    // Check both possible token keys for backward compatibility
    return localStorage.getItem('token') || localStorage.getItem('authToken');
  }

  async apiFetch(endpoint, options = {}) {
    const token = this.getAuthToken();
    if (!token) {
      console.warn('No authentication token available');
      window.location.href = 'login.html';
      return Promise.reject(new Error('No authentication token'));
    }

    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...(options.headers || {}),
    };

    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, { 
        ...options, 
        headers,
        credentials: 'include' // Important for cookies/sessions
      });

      if (!response.ok) {
        if (response.status === 401) {
          // Clear token and redirect to login if unauthorized
          localStorage.removeItem('token');
          localStorage.removeItem('authToken');
          window.location.href = 'login.html';
          return Promise.reject(new Error('Unauthorized'));
        }
        
        const errorData = await response.json().catch(() => ({}));
        const error = new Error(errorData.message || `Request failed with status ${response.status}`);
        error.status = response.status;
        throw error;
      }

      // Handle empty responses
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        return await response.json();
      }
      
      return await response.text();
    } catch (error) {
      console.error('API request failed:', error);
      return Promise.reject(error);
    }
      throw error;
    }
  };
  
  // Set loading state for a specific section
  setLoading = (section, isLoading) => {
    const loader = document.getElementById(`${section}Loading`);
    if (loader) {
      loader.style.display = isLoading ? 'block' : 'none';
    }
  };
  
  // Render the OGSM grid
  render = () => {
    if (typeof this.renderGoals === 'function') this.renderGoals();
    if (typeof this.renderStrategies === 'function') this.renderStrategies();
    if (typeof this.renderMeasures === 'function') this.renderMeasures();
    if (typeof this.renderComments === 'function') this.renderComments();
  };

  // Method to load goals for the current objective
  async loadGoals() {
    try {
      console.log('Loading goals for objective:', this.objectiveId);
      this.setLoading("goals", true);
      
      // First try to load from API
      try {
        const data = await this.apiFetch(`/objectives/${this.objectiveId}/goals`, { method: "GET" });
        console.log('Goals API response:', data);
        
        // Handle different response formats
        const list = Array.isArray(data) ? data : (data && data.data ? data.data : []);
        
        if (list && list.length > 0) {
          console.log(`Loaded ${list.length} goals from API`);
          this.goals = list.map((g, idx) => ({
            id: g.id,
            title: g.title || g.name || `Goal ${g.id}`,
            description: g.description || "",
            active: idx === 0
          }));
          this.selectedGoalId = this.goals.length ? this.goals[0].id : null;
          
          // Load related data
          await this.loadStrategies();
          await this.loadMeasures();
          this.render();
          return;
        }
      } catch (apiError) {
        console.warn('API Error loading goals, falling back to mock data:', apiError);
      }
      
      // If we get here, either no data or API error - use mock data
      console.log('No goals found or API error, using mock data');
      this.seedExampleData();
      
    } catch (error) {
      console.error('Unexpected error in loadGoals:', error);
      this.seedExampleData();
    } finally {
      this.setLoading("goals", false);
    }
  }
  }

  async loadStrategies() {
    if (!this.selectedGoalId) {
      this.strategies = []
      return
    }
    try {
      this.setLoading("strategies", true)
      const data = await this.apiFetch(`/goals/${this.selectedGoalId}/strategies`, { method: "GET" })
      const list = Array.isArray(data) ? data : (data.data || [])
      this.strategies = list.map((s) => ({ id: s.id, goalId: this.selectedGoalId, title: s.title || s.name || `Strategy ${s.id}`, description: s.description || "" }))
    } catch (e) {
      console.error("Failed to load strategies", e)
      this.strategies = []
    } finally {
      this.setLoading("strategies", false)
    }
  }

  async loadMeasures() {
    if (!this.selectedGoalId) {
      this.measures = []
      return
    }
    try {
      this.setLoading("measures", true)
      // Aggregate measures from all strategies for this goal
      const all = []
      for (const s of this.strategies) {
        try {
          const data = await this.apiFetch(`/strategies/${s.id}/measures`, { method: "GET" })
          const list = Array.isArray(data) ? data : (data.data || [])
          for (const m of list) {
            all.push({ id: m.id, goalId: this.selectedGoalId, strategyId: s.id, title: m.title || m.name || `Measure ${m.id}`, description: m.description || (m.title || m.name) || "", target: m.target || 0, unit: m.unit || "" })
          }
        } catch (inner) {
          console.warn(`Failed to load measures for strategy ${s.id}`, inner)
        }
      }
      this.measures = all
    } catch (e) {
      console.error("Failed to load measures", e)
      this.measures = []
    } finally {
      this.setLoading("measures", false)
    }
  }

  render() {
    this.renderObjectives();
    this.renderGoals();
    this.renderStrategies();
    this.renderMeasures();
    this.renderComments();
  }

  renderGoals() {
    const container = document.getElementById("goalsContainer")
    container.innerHTML = ""

    const filtered = this.searchQuery
      ? this.goals.filter(g => (g.title || "").toLowerCase().includes(this.searchQuery) || (g.description || "").toLowerCase().includes(this.searchQuery))
      : this.goals

    filtered.forEach((goal) => {
      const goalCard = document.createElement("div")
      goalCard.className = `goal-card ${goal.active ? "active" : ""}`
      goalCard.onclick = () => this.selectGoal(goal.id)

      goalCard.innerHTML = `
                <div class="font-semibold text-sm mb-1">${goal.title}</div>
                <div class="text-xs opacity-80">${goal.description}</div>
                <div class="mt-2 flex justify-end space-x-3">
                    <button onclick="event.stopPropagation(); editGoal(${goal.id})" class="text-xs opacity-60 hover:opacity-100">Edit</button>
                    <button onclick="event.stopPropagation(); window.ogsmGrid.deleteGoal(${goal.id})" class="text-xs text-red-300 hover:text-red-500">Delete</button>
                </div>
            `

      container.appendChild(goalCard)
    })

    // Empty state
    if (!filtered.length) {
      const empty = document.createElement("div")
      empty.className = "text-sm text-gray-500"
      empty.textContent = this.searchQuery ? "No goals match your search." : "No goals yet."
      container.appendChild(empty)
    }
  }

  renderStrategies() {
    const container = document.getElementById("strategiesContainer")
    container.innerHTML = ""

    const goalStrategies = this.strategies.filter((s) => s.goalId === this.selectedGoalId)

    goalStrategies.forEach((strategy) => {
      const strategyItem = document.createElement("div")
      strategyItem.className = "strategy-item"
      strategyItem.onclick = () => this.editStrategy(strategy.id)

      strategyItem.innerHTML = `
                <div class="font-medium text-xs mb-1">${strategy.title}</div>
                <div class="text-xs opacity-80">${strategy.description}</div>
                <div class="mt-2 flex justify-end"><button onclick="event.stopPropagation(); window.ogsmGrid.deleteStrategy(${strategy.id})" class="text-xs text-red-300 hover:text-red-500">Delete</button></div>
            `

      container.appendChild(strategyItem)
    })

    // Add button for new strategy
    const addButton = document.createElement("div")
    addButton.className =
      "strategy-item border-dashed border-2 border-purple-400 text-center cursor-pointer hover:bg-gray-700"
    addButton.onclick = () => this.openStrategyModal()
    addButton.innerHTML = '<div class="text-purple-400 text-lg">+ Add Strategy</div>'
    container.appendChild(addButton)
  }

  renderMeasures() {
    const container = document.getElementById("measuresContainer")
    container.innerHTML = ""

    const goalMeasures = this.measures.filter((m) => m.goalId === this.selectedGoalId)

    goalMeasures.forEach((measure) => {
      const measureItem = document.createElement("div")
      measureItem.className = "measure-item"
      measureItem.onclick = () => this.editMeasure(measure.id)

      measureItem.innerHTML = `
                <div class="font-medium text-xs mb-1">${measure.title}</div>
                <div class="text-xs opacity-80 mb-1">${measure.description}</div>
                <div class="text-xs">Target: ${measure.target}${measure.unit}</div>
                <div class="mt-2 flex justify-end"><button onclick="event.stopPropagation(); window.ogsmGrid.deleteMeasure(${measure.id})" class="text-xs text-red-300 hover:text-red-500">Delete</button></div>
            `

      container.appendChild(measureItem)
    })

    // Add button for new measure
    const addButton = document.createElement("div")
    addButton.className =
      "measure-item border-dashed border-2 border-green-400 text-center cursor-pointer hover:bg-gray-700"
    addButton.onclick = () => this.openMeasureModal()
    addButton.innerHTML = '<div class="text-green-400 text-lg">+ Add Measure</div>'
    container.appendChild(addButton)
  }

  renderComments() {
    const container = document.getElementById("commentsContainer")
    container.innerHTML = ""

    const goalComments = this.comments.filter((c) => c.goalId === this.selectedGoalId)

    goalComments.forEach((comment) => {
      const commentArea = document.createElement("div")
      commentArea.className = "comment-area"
      commentArea.onclick = () => this.editComment(comment.id)

      commentArea.innerHTML = `
                <div class="text-sm">${comment.text}</div>
            `

      container.appendChild(commentArea)
    })

    // Add button for new comment
    const addButton = document.createElement("div")
    addButton.className =
      "comment-area border-dashed border-2 border-gray-400 text-center cursor-pointer hover:bg-gray-700"
    addButton.onclick = () => this.openCommentModal()
    addButton.innerHTML = '<div class="text-gray-400 text-lg">+ Add Comment</div>'
    container.appendChild(addButton)
  }

  selectGoal(goalId) {
    // Update active goal
    this.goals.forEach((goal) => {
      goal.active = goal.id === goalId
    })

    this.selectedGoalId = goalId
    // reload dependent data
    Promise.resolve()
      .then(() => this.loadStrategies())
      .then(() => this.loadMeasures())
      .then(() => this.render())
  }

  // Goal Management
  openGoalModal(goalId = null) {
    const modal = document.getElementById("goalModal")
    const title = document.getElementById("goalModalTitle")
    const submitText = document.getElementById("goalSubmitText")

    if (goalId) {
      const goal = this.goals.find((g) => g.id === goalId)
      title.textContent = "Edit Goal"
      submitText.textContent = "Update Goal"
      document.getElementById("goalId").value = goalId
      document.getElementById("goalTitle").value = goal.title
      document.getElementById("goalDescription").value = goal.description
    } else {
      title.textContent = "Add New Goal"
      submitText.textContent = "Add Goal"
      document.getElementById("goalForm").reset()
    }

    modal.classList.add("active")
  }

  closeGoalModal() {
    document.getElementById("goalModal").classList.remove("active")
  }

  async saveGoal() {
    const goalId = document.getElementById("goalId").value
    const title = document.getElementById("goalTitle").value
    const description = document.getElementById("goalDescription").value

    try {
      if (goalId && Number.parseInt(goalId) > 0) {
        await this.apiFetch(`/goals/${Number.parseInt(goalId)}`, {
          method: "PUT",
          body: JSON.stringify({ title, description })
        })
      } else {
        await this.apiFetch(`/objectives/${this.objectiveId}/goals`, {
          method: "POST",
          body: JSON.stringify({ title, description })
        })
      }
      await this.loadGoals()
      this.toast(goalId ? "Goal updated" : "Goal added", "success")
    } catch (e) {
      console.error("Failed to save goal", e)
      this.toast("Failed to save goal", "error")
    } finally {
      this.closeGoalModal()
      this.render()
    }
  }

  editGoal(goalId) {
    this.openGoalModal(goalId)
  }

  // Strategy Management
  openStrategyModal(strategyId = null) {
    const modal = document.getElementById("strategyModal")
    const title = document.getElementById("strategyModalTitle")
    const submitText = document.getElementById("strategySubmitText")

    document.getElementById("strategyGoalId").value = this.selectedGoalId

    if (strategyId) {
      const strategy = this.strategies.find((s) => s.id === strategyId)
      title.textContent = "Edit Strategy"
      submitText.textContent = "Update Strategy"
      document.getElementById("strategyId").value = strategyId
      document.getElementById("strategyTitle").value = strategy.title
      document.getElementById("strategyDescription").value = strategy.description
    } else {
      title.textContent = "Add Strategy"
      submitText.textContent = "Add Strategy"
      document.getElementById("strategyForm").reset()
      document.getElementById("strategyGoalId").value = this.selectedGoalId
    }

    modal.classList.add("active")
  }

  closeStrategyModal() {
    document.getElementById("strategyModal").classList.remove("active")
  }

  async saveStrategy() {
    const strategyId = document.getElementById("strategyId").value
    const goalId = Number.parseInt(document.getElementById("strategyGoalId").value)
    const title = document.getElementById("strategyTitle").value
    const description = document.getElementById("strategyDescription").value

    try {
      if (strategyId && Number.parseInt(strategyId) > 0) {
        await this.apiFetch(`/strategies/${Number.parseInt(strategyId)}`, {
          method: "PUT",
          body: JSON.stringify({ title, description })
        })
      } else {
        await this.apiFetch(`/goals/${goalId}/strategies`, {
          method: "POST",
          body: JSON.stringify({ title, description })
        })
      }
      await this.loadStrategies()
      await this.loadMeasures()
      this.toast(strategyId ? "Strategy updated" : "Strategy added", "success")
    } catch (e) {
      console.error("Failed to save strategy", e)
      this.toast("Failed to save strategy", "error")
    } finally {
      this.closeStrategyModal()
      this.render()
    }
  }

  editStrategy(strategyId) {
    this.openStrategyModal(strategyId)
  }

  // Measure Management
  openMeasureModal(measureId = null) {
    const modal = document.getElementById("measureModal")
    const title = document.getElementById("measureModalTitle")
    const submitText = document.getElementById("measureSubmitText")

    document.getElementById("measureGoalId").value = this.selectedGoalId

    if (measureId) {
      const measure = this.measures.find((m) => m.id === measureId)
      title.textContent = "Edit Measure"
      submitText.textContent = "Update Measure"
      document.getElementById("measureId").value = measureId
      document.getElementById("measureTitle").value = measure.title
      document.getElementById("measureTarget").value = measure.target
      document.getElementById("measureUnit").value = measure.unit
      this.populateStrategySelect(measure.strategyId)
    } else {
      title.textContent = "Add Measure"
      submitText.textContent = "Add Measure"
      document.getElementById("measureForm").reset()
      document.getElementById("measureGoalId").value = this.selectedGoalId
      this.populateStrategySelect()
    }

    modal.classList.add("active")
  }

  closeMeasureModal() {
    document.getElementById("measureModal").classList.remove("active")
  }

  async saveMeasure() {
    const measureId = document.getElementById("measureId").value
    const goalId = Number.parseInt(document.getElementById("measureGoalId").value)
    const title = document.getElementById("measureTitle").value
    const target = Number.parseFloat(document.getElementById("measureTarget").value) || 0
    const unit = document.getElementById("measureUnit").value
    const strategyId = Number.parseInt(document.getElementById("measureStrategyId").value)

    try {
      if (measureId && Number.parseInt(measureId) > 0) {
        await this.apiFetch(`/measures/${Number.parseInt(measureId)}`, {
          method: "PUT",
          body: JSON.stringify({ title, target, unit })
        })
      } else {
        await this.apiFetch(`/strategies/${strategyId}/measures`, {
          method: "POST",
          body: JSON.stringify({ title, description: title, target, unit })
        })
      }
      await this.loadMeasures()
      this.toast(measureId ? "Measure updated" : "Measure added", "success")
    } catch (e) {
      console.error("Failed to save measure", e)
      this.toast("Failed to save measure", "error")
    } finally {
      this.closeMeasureModal()
      this.render()
    }
  }

  editMeasure(measureId) {
    this.openMeasureModal(measureId)
  }

  // Comment Management
  async deleteGoal(goalId) {
    if (!confirm("Delete this goal and its related items?")) return;
    try {
      await this.apiFetch(`/goals/${goalId}`, { method: "DELETE" });
      await this.loadGoals();
      this.render();
      this.toast("Goal deleted", "success");
    } catch (e) {
      console.error("Failed to delete goal", e);
      this.toast("Failed to delete goal", "error");
    }
  }

  async deleteStrategy(strategyId) {
    if (!confirm("Delete this strategy and its measures?")) return
    try {
      await this.apiFetch(`/strategies/${strategyId}`, { method: "DELETE" })
      await this.loadStrategies()
      await this.loadMeasures()
      this.render()
      this.toast("Strategy deleted", "success")
    } catch (e) {
      console.error("Failed to delete strategy", e)
      this.toast("Failed to delete strategy", "error")
    }
  }

  async deleteMeasure(measureId) {
    if (!confirm("Delete this measure?")) return
    try {
      await this.apiFetch(`/measures/${measureId}`, { method: "DELETE" })
      await this.loadMeasures()
      this.render()
      this.toast("Measure deleted", "success")
    } catch (e) {
      console.error("Failed to delete measure", e)
      this.toast("Failed to delete measure", "error")
    }
  }

  populateStrategySelect(selectedId = null) {
    const sel = document.getElementById("measureStrategyId")
    sel.innerHTML = ""
    const strategies = this.strategies.filter((s) => s.goalId === this.selectedGoalId)
    strategies.forEach((s) => {
      const opt = document.createElement("option")
      opt.value = String(s.id)
      opt.textContent = s.title
      if (selectedId && s.id === selectedId) opt.selected = true
      sel.appendChild(opt)
    })
  }
  openCommentModal(commentId = null) {
    const modal = document.getElementById("commentModal")
    const title = document.getElementById("commentModalTitle")
    const submitText = document.getElementById("commentSubmitText")

    document.getElementById("commentGoalId").value = this.selectedGoalId

    if (commentId) {
      const comment = this.comments.find((c) => c.id === commentId)
      title.textContent = "Edit Comment"
      submitText.textContent = "Update Comment"
      document.getElementById("commentId").value = commentId
      document.getElementById("commentText").value = comment.text
    } else {
      title.textContent = "Add Comment"
      submitText.textContent = "Add Comment"
      document.getElementById("commentForm").reset()
      document.getElementById("commentGoalId").value = this.selectedGoalId
    }

    modal.classList.add("active")
  }

  closeCommentModal() {
    document.getElementById("commentModal").classList.remove("active")
  }

  saveComment() {
    const commentId = document.getElementById("commentId").value
    const goalId = Number.parseInt(document.getElementById("commentGoalId").value)
    const text = document.getElementById("commentText").value

    if (commentId) {
      // Update existing comment
      const comment = this.comments.find((c) => c.id === Number.parseInt(commentId))
      comment.text = text
    } else {
      // Add new comment
      const newComment = {
        id: Math.max(...this.comments.map((c) => c.id)) + 1,
        goalId,
        text,
      }
      this.comments.push(newComment)
    }

    this.closeCommentModal()
    this.render()
  }

  editComment(commentId) {
    this.openCommentModal(commentId)
  }

  // UI helpers
  setLoading(section, isLoading) {
    const map = {
      goals: "goalsLoading",
      strategies: "strategiesLoading",
      measures: "measuresLoading",
    }
    const id = map[section]
    if (!id) return
    const el = document.getElementById(id)
    if (!el) return
    el.classList.toggle("active", Boolean(isLoading))
  }

  toast(message, type = "info") {
    const container = document.getElementById("toastContainer")
    if (!container) return
    const wrapper = document.createElement("div")
    const color = type === "success" ? "bg-emerald-600" : type === "error" ? "bg-red-600" : "bg-slate-700"
    wrapper.className = `toast text-white px-4 py-2 rounded-md ${color}`
    wrapper.textContent = message
    container.appendChild(wrapper)
    setTimeout(() => {
      wrapper.classList.add("opacity-0")
      wrapper.style.transition = "opacity .3s"
      setTimeout(() => wrapper.remove(), 300)
    }, 1600)
  }
}

// Global functions for modal management
function openGoalModal() {
  window.ogsmGrid.openGoalModal()
}

function closeGoalModal() {
  window.ogsmGrid.closeGoalModal()
}

function closeStrategyModal() {
  window.ogsmGrid.closeStrategyModal()
}

function closeMeasureModal() {
  window.ogsmGrid.closeMeasureModal()
}

function closeCommentModal() {
  window.ogsmGrid.closeCommentModal()
}

function editGoal(goalId) {
  window.ogsmGrid.editGoal(goalId)
}

// Initialize the OGSM Grid when the page loads
document.addEventListener("DOMContentLoaded", () => {
  // Check authentication via token from localStorage
  const token = localStorage.getItem('token') || localStorage.getItem('authToken');
  if (!token) {
    console.warn('No authentication token found, redirecting to login');
    window.location.href = 'login.html';
    return;
  }

  try {
    // Initialize OGSM Grid
    window.ogsmGrid = new OGSMGrid();
    window.ogsmGrid.init();
  } catch (error) {
    console.error('Failed to initialize OGSM Grid:', error);
    // Show error to user and redirect to login if it's an auth error
    if (error.message === 'Unauthorized' || error.status === 401) {
      window.location.href = 'login.html';
    }
  }
});
