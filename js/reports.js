// Reports page logic for OGSM Tracker
(function(){
  class Reports {
    constructor(){
      this.baseURL = (window.CONFIG && window.CONFIG.API && window.CONFIG.API.BASE_URL)
        ? window.CONFIG.API.BASE_URL
        : "http://127.0.0.1:8000/api"

      this.objectives = []
      this.goalsByObjective = {}
      this.strategiesByGoal = {}
      this.measuresByStrategy = {}
      this.allMeasures = []

      this.selectedObjectiveId = ""
      this.statusFilter = ""
      this.priorityFilter = ""

      this.charts = { measuresByObjective: null, goalStatus: null }
      this.isLoading = false

      this.init()
    }

    init(){
      if (!window.authManager || !window.authManager.getAuthToken()){
        window.location.href = "login.html"
        return
      }

      this.bindUI()
      this.loadAll()
    }

    bindUI(){
      // Filter elements
      this.objectiveFilter = document.getElementById("objectiveFilter")
      this.statusFilterEl = document.getElementById("statusFilter")
      this.priorityFilterEl = document.getElementById("priorityFilter")
      this.applyFiltersBtn = document.getElementById("applyFilters")
      this.refreshBtn = document.getElementById("refreshReports")
      this.exportCsvBtn = document.getElementById("exportCsv")
      this.reportsTableBody = document.getElementById("reportsTableBody")
      this.rowCountEl = document.getElementById("rowCount")
      
      // Apply filters button
      this.applyFiltersBtn.addEventListener("click", () => {
        this.selectedObjectiveId = this.objectiveFilter.value
        this.statusFilter = this.statusFilterEl.value
        this.priorityFilter = this.priorityFilterEl.value
        this.renderAll()
      })
      
      // Refresh button
      this.refreshBtn.addEventListener("click", () => {
        this.loadAll(true) // Force reload
      })
      
      // Also bind the refresh button in the header
      document.getElementById("refreshReports").addEventListener("click", () => this.loadAll(true))
    }

    get token(){
      return window.authManager && window.authManager.getAuthToken && window.authManager.getAuthToken()
    }
    

    async apiFetch(endpoint, options={}){
      const headers = {
        "Content-Type": "application/json",
        ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
        ...(options.headers || {})
      }
      const resp = await fetch(`${this.baseURL}${endpoint}`, { ...options, headers })
      const isJson = (resp.headers.get("Content-Type")||"").includes("application/json")
      const data = isJson ? await resp.json() : await resp.text()
      if (!resp.ok) throw new Error((data && data.message) || `Request failed: ${resp.status}`)
      return data
    }

    async loadAll(forceReload = false) {
      if (this.isLoading && !forceReload) return
      
      this.isLoading = true
      this.toggleLoading(true)
      
      try {
        // Clear existing data
        this.objectives = []
        this.goalsByObjective = {}
        this.strategiesByGoal = {}
        this.measuresByStrategy = {}
        this.allMeasures = []
        
        // Try to load from API first
        try {
          const data = await this.apiFetch('/objectives', { method: 'GET' })
          this.objectives = Array.isArray(data) ? data : (data?.data || [])
        } catch (error) {
          console.log('Using mock data due to API error:', error)
          this.objectives = this.mockObjectives()
        }
        
        // If no objectives from API, use mock data
        if (!this.objectives || this.objectives.length === 0) {
          this.objectives = this.mockObjectives()
        }
        
        if (!this.objectives.length) {
          this.renderFallback('No objectives found')
          return
        }
        
        // Process goals, strategies, and measures for each objective
        for (const obj of this.objectives) {
          try {
            // Load or generate goals for this objective
            let goals = []
            try {
              const data = await this.loadGoals(obj.id)
              goals = Array.isArray(data) ? data : (data?.data || this.mockGoals(obj.id))
            } catch (error) {
              goals = this.mockGoals(obj.id)
            }
            this.goalsByObjective[obj.id] = goals
            
            // Process each goal
            for (const goal of goals) {
              // Load or generate strategies for this goal
              let strategies = []
              try {
                const data = await this.loadStrategies(goal.id)
                strategies = Array.isArray(data) ? data : (data?.data || this.mockStrategies(goal.id))
              } catch (error) {
                strategies = this.mockStrategies(goal.id)
              }
              this.strategiesByGoal[goal.id] = strategies
              
              // Process each strategy
              for (const strategy of strategies) {
                // Load or generate measures for this strategy
                let measures = []
                try {
                  const data = await this.loadMeasures(strategy.id)
                  measures = Array.isArray(data) ? data : (data?.data || this.mockMeasures(strategy))
                } catch (error) {
                  measures = this.mockMeasures(strategy)
                }
                this.measuresByStrategy[strategy.id] = measures
                
                // Add to allMeasures with full context
                measures.forEach(measure => {
                  this.allMeasures.push({
                    objective: obj,
                    goal: goal,
                    strategy: strategy,
                    measure: measure
                  })
                })
              }
            }
          } catch (error) {
            console.error(`Error processing objective ${obj.id}:`, error)
          }
        }
        
        this.renderAll()
      } catch (error) {
        console.error('Error loading report data:', error)
        this.renderFallback()
      } finally {
        this.isLoading = false
        this.toggleLoading(false)
      }
    }

    async loadGoals(objectiveId) {
      try {
        const data = await this.apiFetch(`/objectives/${objectiveId}/goals`, { method: 'GET' })
        const list = Array.isArray(data) ? data : (data.data || [])
        this.goalsByObjective[objectiveId] = list.length ? list : this.mockGoals(objectiveId)
      } catch {
        this.goalsByObjective[objectiveId] = this.mockGoals(objectiveId)
      }
    }

    async loadStrategies(goalId) {
      try {
        const data = await this.apiFetch(`/goals/${goalId}/strategies`, { method: 'GET' })
        const list = Array.isArray(data) ? data : (data.data || [])
        this.strategiesByGoal[goalId] = list.length ? list : this.mockStrategies(goalId)
      } catch {
        this.strategiesByGoal[goalId] = this.mockStrategies(goalId)
      }
    }

    async loadMeasures(strategyId) {
      try {
        const data = await this.apiFetch(`/strategies/${strategyId}/measures`, { method: 'GET' })
        const list = Array.isArray(data) ? data : (data.data || [])
        this.measuresByStrategy[strategyId] = list.length ? list : this.mockMeasures(strategyId)
      } catch {
        this.measuresByStrategy[strategyId] = this.mockMeasures(strategyId)
      }
    }

    renderObjectiveFilter() {
      if (!this.objectiveFilter) return
      
      // Store current selection
      const currentValue = this.objectiveFilter.value
      
      // Clear and rebuild options
      this.objectiveFilter.innerHTML = '<option value="">All Objectives</option>'
      
      this.objectives.forEach(obj => {
        const opt = document.createElement("option")
        opt.value = obj.id
        opt.textContent = obj.title.length > 40 ? obj.title.substring(0, 37) + '...' : obj.title
        this.objectiveFilter.appendChild(opt)
      })
      
      // Restore selection if it still exists
      if (currentValue) {
        this.objectiveFilter.value = currentValue
      }
    }

    filteredObjectivesBase(){
      // filter only by objective select for loading; status/priority applied at render
      return this.selectedObjectiveId ? this.objectives.filter(o=>String(o.id)===String(this.selectedObjectiveId)) : this.objectives
    }

    // Rendering
    toggleLoading(isLoading) {
      const buttons = [
        this.applyFiltersBtn,
        this.refreshBtn,
        this.exportCsvBtn,
        this.objectiveFilter,
        this.statusFilterEl,
        this.priorityFilterEl
      ]
      
      buttons.forEach(btn => {
        if (btn) btn.disabled = isLoading
      })
      
      // Optionally add a loading indicator
      const loadingIndicator = document.getElementById('loadingIndicator')
      if (loadingIndicator) {
      }
    }
    
    renderAll() {
      if (!this.objectives.length) {
        this.renderFallback('No objectives found');
        return;
      }
      
      try {
        this.renderKPIs();
        this.renderObjectiveFilter();
        this.renderCharts();
        this.renderTable();
      } catch (error) {
        console.error('Error rendering report data:', error);
        this.renderFallback('Error rendering report data');
      }
    }

    /**
     * Renders a fallback message when no data is available
     * @param {string} message - The message to display
     */
    renderFallback(message = 'No data available') {
      const container = document.querySelector('.reports-container');
      if (container) {
        container.innerHTML = `
          <div class="p-8 text-center">
            <div class="text-gray-500 mb-4">
              <svg class="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 class="text-lg font-medium text-gray-900">${message}</h3>
            <p class="mt-1 text-sm text-gray-500">Try adjusting your filters or refresh the page.</p>
            <div class="mt-6">
              <button onclick="window.location.reload()" class="btn-primary px-4 py-2 rounded-md text-sm font-medium">
                Refresh Page
              </button>
            </div>
          </div>
        `;
      }
    }

    renderKPIs() {
      // Count objectives
      const objCount = this.objectives.length
      
      // Count goals, strategies, and measures from our flattened data
      const goalCount = Object.values(this.goalsByObjective).flat().length
      const stratCount = Object.values(this.strategiesByGoal).flat().length
      const measureCount = this.allMeasures.length
      
      // Update KPI cards
      document.getElementById("kpiObjectives").textContent = objCount
      document.getElementById("kpiGoals").textContent = goalCount
      document.getElementById("kpiStrategies").textContent = stratCount
      document.getElementById("kpiMeasures").textContent = measureCount
    }

    renderCharts() {
      // Measures by Objective
      const labels = []
      const counts = []
      const countsByObjective = {}
      this.objectives.forEach(obj => {
        countsByObjective[obj.title] = 0
      })
      this.allMeasures.forEach(measure => {
        const objTitle = measure.objective.title
        countsByObjective[objTitle] += 1
      })
      for (const [k,v] of Object.entries(countsByObjective)){
        labels.push(k)
        counts.push(v)
      }
      const ctx1 = document.getElementById('chartMeasuresByObjective').getContext('2d')
      if (this.charts.measuresByObjective) this.charts.measuresByObjective.destroy()
      this.charts.measuresByObjective = new Chart(ctx1, {
        type: 'bar',
        data: { labels, datasets: [{ label: 'Measures', data: counts, backgroundColor: '#10b981' }] },
        options: { responsive: true, plugins: { legend: { display: false } } }
      })

      // Goal status distribution
      const statusCounts = {}
      Object.values(this.goalsByObjective).flat().forEach(goal => {
        statusCounts[goal.status] = (statusCounts[goal.status] || 0) + 1
      })
      const sLabels = Object.keys(statusCounts)
      const sValues = Object.values(statusCounts)
      const ctx2 = document.getElementById('chartGoalStatus').getContext('2d')
      if (this.charts.goalStatus) this.charts.goalStatus.destroy()
      this.charts.goalStatus = new Chart(ctx2, {
        type: 'doughnut',
        data: { labels: sLabels, datasets: [{ data: sValues, backgroundColor: ['#10b981','#f59e0b','#ef4444','#3b82f6'] }] },
        options: { responsive: true }
      })
    }

    renderTable() {
      const tbody = document.querySelector('#reportsTable tbody')
      if (!tbody) return
      
      // Get filtered data
      const { rows } = this.computeDataset()
      
      // Update row count
      const rowCountEl = document.getElementById('rowCount')
      if (rowCountEl) {
        rowCountEl.textContent = rows.length
      }
      
      if (rows.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="8" class="px-6 py-4 text-center text-sm text-gray-500">
              No data available matching the current filters
            </td>
          </tr>
        `
        return
      }
      
      // Render table rows
      tbody.innerHTML = rows.map(({o, g, s, m}) => {
        const targetValue = m?.target != null ? m.target : ''
        const targetWithUnit = targetValue !== '' && m?.unit ? `${targetValue} ${m.unit}` : targetValue
        
        return `
          <tr class="hover:bg-gray-50">
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="text-sm font-medium text-gray-900">${this.safe(o?.title || o?.name || `Objective ${o?.id || ''}`)}</div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="text-sm text-gray-900">${this.safe(g?.title || g?.name || `Goal ${g?.id || ''}`)}</div>
              ${g?.description ? `<div class="text-xs text-gray-500 mt-1">${this.safe(g.description)}</div>` : ''}
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="text-sm text-gray-900">${this.safe(s?.title || s?.name || (s ? `Strategy ${s.id}` : ''))}</div>
              ${s?.description ? `<div class="text-xs text-gray-500 mt-1">${this.safe(s.description)}</div>` : ''}
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="text-sm font-medium text-gray-900">${this.safe(m?.title || m?.name || (m ? `Measure ${m.id}` : ''))}</div>
              ${m?.description ? `<div class="text-xs text-gray-500 mt-1">${this.safe(m.description)}</div>` : ''}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              ${targetWithUnit}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              ${this.safe(m?.unit || '')}
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              ${this.getStatusBadge(g?.status || '')}
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              ${this.getPriorityBadge(g?.priority || '')}
            </td>
          </tr>
        `
      }).join('')
    }

    exportCsv() {
      try {
        const { rows } = this.computeDataset()
        
        if (rows.length === 0) {
          alert('No data to export')
          return
        }
        
        // Define CSV headers
        const headers = [
          'Objective', 'Goal', 'Strategy', 'Measure', 'Description', 
          'Target', 'Unit', 'Status', 'Priority', 'Due Date', 'Created At', 'Updated At'
        ]
        
        // Convert data to CSV rows
        const csvRows = rows.map(({o, g, s, m}) => {
          return [
            this.csv(o?.title || o?.name || `Objective ${o?.id || ''}`),
            this.csv(g?.title || g?.name || `Goal ${g?.id || ''}`),
            this.csv(s?.title || s?.name || (s ? `Strategy ${s.id}` : '')),
            this.csv(m?.title || m?.name || (m ? `Measure ${m.id}` : '')),
            this.csv(m?.description || ''),
            this.csv(m?.target != null ? m.target : ''),
            this.csv(m?.unit || ''),
            this.csv(g?.status || ''),
            this.csv(g?.priority || ''),
            this.csv(g?.due_date || ''),
            this.csv(g?.created_at || ''),
            this.csv(g?.updated_at || '')
          ].join(',')
        })
        
        // Combine headers and rows
        const csvContent = [
          headers.join(','),
          ...csvRows
        ].join('\r\n')
        
        // Create download link
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.setAttribute('href', url)
        link.setAttribute('download', `ogsm-report-${new Date().toISOString().split('T')[0]}.csv`)
        link.style.visibility = 'hidden'
        
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
      } catch (err) {
        console.error('Error exporting to CSV:', err)
        alert('Error exporting data to CSV. Please check the console for details.')
      }
    }

    // Helper methods
    getStatusBadge(status) {
      if (!status) return ''
      
      const statusMap = {
        active: { text: 'Active', class: 'status-active' },
        completed: { text: 'Completed', class: 'status-completed' },
        on_hold: { text: 'On Hold', class: 'status-pending' },
        cancelled: { text: 'Cancelled', class: 'bg-red-100 text-red-800' },
        pending: { text: 'Pending', class: 'status-pending' },
        in_progress: { text: 'In Progress', class: 'status-in-progress' },
        not_started: { text: 'Not Started', class: 'status-not-started' }
      }
      
      const statusKey = status.toLowerCase().replace(/ /g, '_')
      const statusInfo = statusMap[statusKey] || { text: status, class: 'bg-gray-100 text-gray-800' }
      
      return `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusInfo.class}">
        ${statusInfo.text}
      </span>`
    }
    
    getPriorityBadge(priority) {
      if (!priority) return ''
      
      const priorityMap = {
        high: { text: 'High', class: 'priority-high' },
        medium: { text: 'Medium', class: 'priority-medium' },
        low: { text: 'Low', class: 'priority-low' },
        critical: { text: 'Critical', class: 'priority-critical' },
        none: { text: 'None', class: 'bg-gray-100 text-gray-800' }
      }
      
      const priorityKey = priority.toLowerCase()
      const priorityInfo = priorityMap[priorityKey] || { text: priority, class: 'bg-gray-100 text-gray-800' }
      
      return `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${priorityInfo.class}">
        ${priorityInfo.text}
      </span>`
    }
    
    // Format date for display
    formatDate(dateString) {
      if (!dateString) return ''
      try {
        const date = new Date(dateString)
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
      } catch (e) {
        return dateString
      }
    }
    
    // Utils
    safe(v) { 
      if (v === null || v === undefined) return ''
      const str = String(v).trim()
      return str || ''
    }
    
    csv(v) {
      const s = this.safe(v)
      if (s.includes(',') || s.includes('"') || s.includes('\n')) {
        return `"${s.replace(/"/g, '""')}"`
      }
      return s
    }

    // Mock data
    mockObjectives() {
      const now = new Date()
      const nextQuarter = new Date(now.getFullYear(), now.getMonth() + 3, 1)
      const nextYear = new Date(now.getFullYear() + 1, 0, 1)
      
      return [
        { 
          id: -1, 
          title: 'Increase Market Share', 
          description: 'Become the market leader in our core segments by increasing market share from 15% to 25% through strategic initiatives and partnerships.',
          created_at: '2023-01-15',
          updated_at: now.toISOString().split('T')[0],
          status: 'active',
          priority: 'high',
          start_date: '2023-01-15',
          due_date: nextYear.toISOString().split('T')[0]
        },
        { 
          id: -2, 
          title: 'Enhance Customer Satisfaction', 
          description: 'Achieve industry-leading customer satisfaction scores (CSAT > 4.5/5) by improving support, product quality, and user experience.',
          created_at: '2023-02-01',
          updated_at: now.toISOString().split('T')[0],
          status: 'active',
          priority: 'high',
          start_date: '2023-02-01',
          due_date: nextYear.toISOString().split('T')[0]
        },
        { 
          id: -3, 
          title: 'Launch New Product Line', 
          description: 'Successfully launch our next-generation product line with at least 5 new SKUs and achieve $2M in first-year revenue.',
          created_at: '2023-03-10',
          updated_at: now.toISOString().split('T')[0],
          status: 'in_progress',
          priority: 'medium',
          start_date: '2023-03-10',
          due_date: nextQuarter.toISOString().split('T')[0]
        },
        { 
          id: -4, 
          title: 'Improve Operational Efficiency', 
          description: 'Reduce operational costs by 15% through process optimization and automation while maintaining service quality.',
          created_at: '2023-04-05',
          updated_at: now.toISOString().split('T')[0],
          status: 'active',
          priority: 'medium',
          start_date: '2023-04-05',
          due_date: nextYear.toISOString().split('T')[0]
        },
        { 
          id: -5, 
          title: 'Expand to New Markets', 
          description: 'Establish presence in three new international markets with localized offerings and achieve $5M in first-year revenue.',
          created_at: '2023-05-20',
          updated_at: now.toISOString().split('T')[0],
          status: 'planning',
          priority: 'medium',
          start_date: '2023-07-01',
          due_date: nextYear.toISOString().split('T')[0]
        }
      ]
    }

    mockGoals(objectiveId){
      const map = this.mockGoalsByObjective()
      return map[objectiveId] || []
    }

    mockGoalsByObjective() {
      const now = new Date()
      const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1)
      const nextQuarter = new Date(now.getFullYear(), now.getMonth() + 3, 1)
      const nextYear = new Date(now.getFullYear() + 1, 0, 1)
      
      // Return different goals based on objective ID
      const goalsByObjective = {
        1: [
          { 
            id: -11, 
            title: 'Increase market share by 5% in Q3', 
            status: 'in_progress', 
            priority: 'high',
            description: 'Gain market share through targeted marketing campaigns, competitive pricing, and sales initiatives',
            due_date: nextQuarter.toISOString().split('T')[0],
            start_date: new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split('T')[0],
            created_at: '2023-01-20',
            updated_at: now.toISOString().split('T')[0],
            owner: 'Marketing Team',
            progress: 45
          },
          { 
            id: -12, 
            title: 'Expand to 2 new regions', 
            status: 'planning', 
            priority: 'medium',
            description: 'Establish market presence in Southeast Asia and Latin America with localized go-to-market strategies',
            due_date: nextYear.toISOString().split('T')[0],
            start_date: new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString().split('T')[0],
            created_at: '2023-02-10',
            updated_at: now.toISOString().split('T')[0],
            owner: 'Business Development',
            progress: 15
          },
          { 
            id: -13, 
            title: 'Launch partner referral program', 
            status: 'active', 
            priority: 'high',
            description: 'Develop and implement a partner referral program to drive new customer acquisition',
            due_date: nextQuarter.toISOString().split('T')[0],
            start_date: new Date(now.getFullYear(), now.getMonth() - 2, 1).toISOString().split('T')[0],
            created_at: '2023-03-15',
            updated_at: now.toISOString().split('T')[0],
            owner: 'Partnerships Team',
            progress: 30
          }
        ],
        2: [
          { 
            id: -21, 
            title: 'Achieve CSAT score of 4.8/5', 
            status: 'in_progress', 
            priority: 'high',
            description: 'Enhance customer support quality and response times across all channels',
            due_date: nextQuarter.toISOString().split('T')[0],
            start_date: new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split('T')[0],
            created_at: '2023-02-15',
            updated_at: now.toISOString().split('T')[0],
            owner: 'Customer Success',
            progress: 60
          },
          { 
            id: -22, 
            title: 'Reduce churn to < 3%', 
            status: 'active', 
            priority: 'high',
            description: 'Implement customer success programs and proactive outreach to reduce churn',
            due_date: nextQuarter.toISOString().split('T')[0],
            start_date: new Date(now.getFullYear(), now.getMonth() - 2, 1).toISOString().split('T')[0],
            created_at: '2023-03-01',
            updated_at: now.toISOString().split('T')[0],
            owner: 'Customer Success',
            progress: 35
          },
          { 
            id: -23, 
            title: 'Implement customer feedback system', 
            status: 'not_started', 
            priority: 'medium',
            description: 'Deploy a comprehensive system to collect and analyze customer feedback',
            due_date: nextYear.toISOString().split('T')[0],
            start_date: new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString().split('T')[0],
            created_at: '2023-05-10',
            updated_at: now.toISOString().split('T')[0],
            owner: 'Product Management',
            progress: 0
          }
        ],
        3: [
          { 
            id: -31, 
            title: 'Launch MVP with core features', 
            status: 'completed', 
            priority: 'high',
            description: 'Successfully launch Minimum Viable Product with essential features to first customers',
            due_date: '2023-06-30',
            start_date: '2023-01-15',
            created_at: '2023-03-10',
            updated_at: '2023-06-25',
            owner: 'Product Team',
            progress: 100
          },
          { 
            id: -32, 
            title: 'Onboard 3 pilot customers', 
            status: 'in_progress', 
            priority: 'high',
            description: 'Successfully onboard and support initial pilot customers for product validation',
            due_date: nextMonth.toISOString().split('T')[0],
            start_date: '2023-06-01',
            created_at: '2023-04-05',
            updated_at: now.toISOString().split('T')[0],
            owner: 'Customer Success',
            progress: 70
          },
          { 
            id: -33, 
            title: 'Gather and implement customer feedback', 
            status: 'active', 
            priority: 'medium',
            description: 'Collect feedback from pilot customers and implement critical improvements',
            due_date: nextQuarter.toISOString().split('T')[0],
            start_date: '2023-07-01',
            created_at: '2023-05-20',
            updated_at: now.toISOString().split('T')[0],
            owner: 'Product Management',
            progress: 25
          }
        ],
        4: [
          { 
            id: -41, 
            title: 'Reduce operational costs by 15%', 
            status: 'in_progress', 
            priority: 'high',
            description: 'Identify and implement cost-saving measures across all departments',
            due_date: nextQuarter.toISOString().split('T')[0],
            start_date: new Date(now.getFullYear(), now.getMonth() - 2, 1).toISOString().split('T')[0],
            created_at: '2023-04-20',
            updated_at: now.toISOString().split('T')[0],
            owner: 'Operations',
            progress: 40
          },
          { 
            id: -42, 
            title: 'Automate key business processes', 
            status: 'active', 
            priority: 'medium',
            description: 'Implement automation for repetitive tasks in HR, Finance, and Operations',
            due_date: nextYear.toISOString().split('T')[0],
            start_date: new Date(now.getFullYear(), now.getMonth() - 1, 15).toISOString().split('T')[0],
            created_at: '2023-05-10',
            updated_at: now.toISOString().split('T')[0],
            owner: 'IT Department',
            progress: 25
          },
          { 
            id: -43, 
            title: 'Optimize cloud infrastructure costs', 
            status: 'not_started', 
            priority: 'medium',
            description: 'Review and optimize cloud service usage to reduce monthly spend',
            due_date: nextYear.toISOString().split('T')[0],
            start_date: new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString().split('T')[0],
            created_at: '2023-06-15',
            updated_at: now.toISOString().split('T')[0],
            owner: 'DevOps',
            progress: 0
          }
        ],
        5: [
          { 
            id: -51, 
            title: 'Complete APAC market research', 
            status: 'active', 
            priority: 'medium',
            description: 'Conduct comprehensive market analysis for APAC expansion opportunities',
            due_date: nextQuarter.toISOString().split('T')[0],
            start_date: new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split('T')[0],
            created_at: '2023-05-25',
            updated_at: now.toISOString().split('T')[0],
            owner: 'Market Research',
            progress: 30
          },
          { 
            id: -52, 
            title: 'Establish local partnerships', 
            status: 'not_started', 
            priority: 'medium',
            description: 'Identify and establish strategic partnerships with local businesses in target markets',
            due_date: nextYear.toISOString().split('T')[0],
            start_date: new Date(now.getFullYear(), now.getMonth() + 2, 1).toISOString().split('T')[0],
            created_at: '2023-06-01',
            updated_at: now.toISOString().split('T')[0],
            owner: 'Business Development',
            progress: 0
          },
          { 
            id: -53, 
            title: 'Develop market entry strategy', 
            status: 'planning', 
            priority: 'high',
            description: 'Create detailed go-to-market strategy for APAC region',
            due_date: nextYear.toISOString().split('T')[0],
            start_date: new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString().split('T')[0],
            created_at: '2023-06-10',
            updated_at: now.toISOString().split('T')[0],
            owner: 'Strategy Team',
            progress: 10
          }
        ]
      }
    }

    mockStrategies(goalId) {
      const goalNum = Math.abs(goalId) % 100
      const now = new Date()
      
      // Strategy templates organized by goal type
      const strategyTemplates = {
        // Market Share Goals
        'market_share': [
          { 
            title: 'Competitive Pricing Analysis', 
            description: 'Conduct comprehensive analysis of competitor pricing and position our offerings accordingly',
            owner: 'Pricing Team',
            status: 'in_progress',
            priority: 'high',
            progress: 65
          },
          { 
            title: 'Targeted Marketing Campaigns', 
            description: 'Develop and execute digital marketing campaigns focused on high-value customer segments',
            owner: 'Marketing Team',
            status: 'active',
            priority: 'high',
            progress: 40
          },
          { 
            title: 'Channel Partner Expansion', 
            description: 'Identify and onboard new distribution partners in key markets',
            owner: 'Business Development',
            status: 'active',
            priority: 'medium',
            progress: 30
          },
          { 
            title: 'Customer Loyalty Program', 
            description: 'Develop and launch a rewards program to increase customer retention and share of wallet',
            owner: 'Customer Success',
            status: 'planning',
            priority: 'medium',
            progress: 15
          }
        ],
        // Customer Satisfaction Goals
        'customer_satisfaction': [
          { 
            title: 'Customer Support Enhancement', 
            description: 'Implement new support tools and training to improve response times and resolution rates',
            owner: 'Support Team',
            status: 'in_progress',
            priority: 'high',
            progress: 70
          },
          { 
            title: 'Product Quality Improvement', 
            description: 'Address top customer pain points through product improvements and bug fixes',
            owner: 'Product Team',
            status: 'active',
            priority: 'high',
            progress: 45
          },
          { 
            title: 'Customer Feedback Program', 
            description: 'Implement systematic collection and analysis of customer feedback',
            owner: 'Product Management',
            status: 'active',
            priority: 'medium',
            progress: 60
          },
          { 
            title: 'Customer Success Management', 
            description: 'Develop customer success program to ensure customers achieve their desired outcomes',
            owner: 'Customer Success',
            status: 'planning',
            priority: 'medium',
            progress: 20
          }
        ],
        // Product Launch Goals
        'product_launch': [
          { 
            title: 'MVP Development', 
            description: 'Develop minimum viable product with core features',
            owner: 'Product Team',
            status: 'completed',
            priority: 'high',
            progress: 100
          },
          { 
            title: 'Beta Testing Program', 
            description: 'Conduct beta testing with select customers',
            owner: 'Product Management',
            status: 'in_progress',
            priority: 'high',
            progress: 75
          },
          { 
            title: 'Go-to-Market Strategy', 
            description: 'Develop comprehensive launch plan including marketing and sales enablement',
            owner: 'Marketing Team',
            status: 'active',
            priority: 'high',
            progress: 60
          },
          { 
            title: 'Customer Onboarding Materials', 
            description: 'Create documentation and training for new customers',
            owner: 'Customer Success',
            status: 'active',
            priority: 'medium',
            progress: 40
          }
        ],
        // Operational Efficiency Goals
        'operational_efficiency': [
          { 
            title: 'Process Automation', 
            description: 'Identify and automate repetitive manual processes',
            owner: 'Operations',
            status: 'in_progress',
            priority: 'high',
            progress: 50
          },
          { 
            title: 'Vendor Cost Optimization', 
            description: 'Review and renegotiate vendor contracts for cost savings',
            owner: 'Procurement',
            status: 'active',
            priority: 'medium',
            progress: 35
          },
          { 
            title: 'Workflow Optimization', 
            description: 'Streamline cross-departmental workflows',
            owner: 'Operations',
            status: 'active',
            priority: 'medium',
            progress: 25
          },
          { 
            title: 'Technology Stack Review', 
            description: 'Evaluate and optimize current technology tools and subscriptions',
            owner: 'IT Department',
            status: 'planning',
            priority: 'low',
            progress: 10
          }
        ],
        // Market Expansion Goals
        'market_expansion': [
          { 
            title: 'Market Research', 
            description: 'Conduct in-depth analysis of target markets',
            owner: 'Market Research',
            status: 'active',
            priority: 'high',
            progress: 40
          },
          { 
            title: 'Regulatory Compliance', 
            description: 'Ensure all legal and regulatory requirements are met',
            owner: 'Legal Team',
            status: 'active',
            priority: 'high',
            progress: 30
          },
          { 
            title: 'Localization Strategy', 
            description: 'Adapt product and marketing for local markets',
            owner: 'Product Team',
            status: 'planning',
            priority: 'medium',
            progress: 15
          },
          { 
            title: 'Partnership Development', 
            description: 'Identify and establish partnerships with local businesses',
            owner: 'Business Development',
            status: 'not_started',
            priority: 'medium',
            progress: 5
          }
        ]
      }
      
      // Determine which template set to use based on goal number
      let templateKey = 'market_share' // default
      if (goalNum % 5 === 0) templateKey = 'market_expansion'
      else if (goalNum % 4 === 0) templateKey = 'operational_efficiency'
      else if (goalNum % 3 === 0) templateKey = 'product_launch'
      else if (goalNum % 2 === 0) templateKey = 'customer_satisfaction'
      
      // Return 2-4 strategies from the selected template
      const strategies = [...strategyTemplates[templateKey]]
      const strategyCount = 2 + Math.floor(Math.random() * 2) // 2-3 strategies
      
      return strategies
        .sort(() => 0.5 - Math.random())
        .slice(0, strategyCount)
        .map((strategy, i) => ({
          ...strategy,
          id: Number(`${goalId}${i + 1}`),
          created_at: new Date(now.getTime() - (30 - i * 7) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          updated_at: new Date(now.getTime() - (7 - i) * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        }))
    }

    mockMeasures(strategy) {
      const now = new Date()
      
      // Measure templates organized by strategy type
      const measureTemplates = {
        // Marketing & Sales Measures
        'marketing': [
          { 
            title: 'Marketing Qualified Leads', 
            description: 'Number of leads that meet the qualification criteria for marketing',
            target: 200, 
            unit: '#',
            frequency: 'monthly',
            current: Math.floor(150 + Math.random() * 100)
          },
          { 
            title: 'Lead Conversion Rate', 
            description: 'Percentage of leads that convert to opportunities',
            target: 15, 
            unit: '%',
            frequency: 'monthly',
            current: Math.floor(10 + Math.random() * 10)
          },
          { 
            title: 'Customer Acquisition Cost', 
            description: 'Average cost to acquire a new customer',
            target: 500, 
            unit: '$',
            frequency: 'quarterly',
            current: Math.floor(400 + Math.random() * 200)
          },
          { 
            title: 'Marketing ROI', 
            description: 'Return on investment for marketing spend',
            target: 5.0, 
            unit: 'x',
            frequency: 'quarterly',
            current: (3 + Math.random() * 3).toFixed(1)
          }
        ],
        // Customer Success Measures
        'customer_success': [
          { 
            title: 'Customer Satisfaction (CSAT)', 
            description: 'Average satisfaction score from customer surveys',
            target: 4.5, 
            unit: '/5',
            frequency: 'monthly',
            current: (4.0 + Math.random() * 1.0).toFixed(1)
          },
          { 
            title: 'Net Promoter Score (NPS)', 
            description: 'Likelihood of customers to recommend our product',
            target: 40, 
            unit: 'NPS',
            frequency: 'quarterly',
            current: Math.floor(30 + Math.random() * 20)
          },
          { 
            title: 'Customer Churn Rate', 
            description: 'Percentage of customers who cancel their subscription',
            target: 3.0, 
            unit: '%',
            frequency: 'monthly',
            current: (2.5 + Math.random() * 2.0).toFixed(1)
          },
          { 
            title: 'First Response Time', 
            description: 'Average time to first response for support tickets',
            target: 4, 
            unit: 'hours',
            frequency: 'weekly',
            current: (2 + Math.random() * 4).toFixed(1)
          }
        ],
        // Product Development Measures
        'product': [
          { 
            title: 'Feature Usage', 
            description: 'Percentage of active users using this feature',
            target: 70, 
            unit: '%',
            frequency: 'monthly',
            current: Math.floor(40 + Math.random() * 50)
          },
          { 
            title: 'Bug Resolution Time', 
            description: 'Average time to resolve critical bugs',
            target: 24, 
            unit: 'hours',
            frequency: 'weekly',
            current: Math.floor(12 + Math.random() * 36)
          },
          { 
            title: 'Deployment Frequency', 
            description: 'Number of production deployments per week',
            target: 10, 
            unit: '/week',
            frequency: 'weekly',
            current: Math.floor(5 + Math.random() * 8)
          },
          { 
            title: 'Test Coverage', 
            description: 'Percentage of code covered by automated tests',
            target: 80, 
            unit: '%',
            frequency: 'monthly',
            current: Math.floor(60 + Math.random() * 30)
          }
        ],
        // Operational Measures
        'operations': [
          { 
            title: 'System Uptime', 
            description: 'Percentage of time systems are operational',
            target: 99.9, 
            unit: '%',
            frequency: 'monthly',
            current: (99.5 + Math.random() * 0.5).toFixed(1)
          },
          { 
            title: 'Process Efficiency', 
            description: 'Percentage improvement in process efficiency',
            target: 20, 
            unit: '%',
            frequency: 'quarterly',
            current: Math.floor(5 + Math.random() * 20)
          },
          { 
            title: 'Cost Savings', 
            description: 'Total cost savings achieved',
            target: 50000, 
            unit: '$',
            frequency: 'quarterly',
            current: Math.floor(10000 + Math.random() * 40000)
          },
          { 
            title: 'Employee Satisfaction', 
            description: 'Average employee satisfaction score',
            target: 4.2, 
            unit: '/5',
            frequency: 'quarterly',
            current: (3.8 + Math.random() * 0.8).toFixed(1)
          }
        ],
        // Business Development Measures
        'business_dev': [
          { 
            title: 'New Partnerships Formed', 
            description: 'Number of new strategic partnerships established',
            target: 5, 
            unit: '#',
            frequency: 'quarterly',
            current: Math.floor(1 + Math.random() * 5)
          },
          { 
            title: 'Partner-Generated Revenue', 
            description: 'Revenue generated through partner channels',
            target: 200000, 
            unit: '$',
            frequency: 'quarterly',
            current: Math.floor(50000 + Math.random() * 200000)
          },
          { 
            title: 'Market Research Completion', 
            description: 'Percentage of market research milestones completed',
            target: 100, 
            unit: '%',
            frequency: 'monthly',
            current: Math.floor(30 + Math.random() * 70)
          },
          { 
            title: 'Regulatory Approvals', 
            description: 'Number of regulatory approvals obtained',
            target: 3, 
            unit: '#',
            frequency: 'quarterly',
            current: Math.floor(Math.random() * 3)
          }
        ]
      }
      
      // Determine which template set to use based on strategy type
      let templateKey = 'marketing' // default
      const strategyType = strategy.title.toLowerCase()
      
      if (strategyType.includes('customer') || strategyType.includes('support')) {
        templateKey = 'customer_success'
      } else if (strategyType.includes('product') || strategyType.includes('feature')) {
        templateKey = 'product'
      } else if (strategyType.includes('operation') || strategyType.includes('process')) {
        templateKey = 'operations'
      } else if (strategyType.includes('partner') || strategyType.includes('market')) {
        templateKey = 'business_dev'
      }
      
      // Return 2-3 measures from the selected template
      const measures = [...measureTemplates[templateKey]]
      const measureCount = 2 + Math.floor(Math.random() * 2) // 2-3 measures
      
      return measures
        .sort(() => 0.5 - Math.random())
        .slice(0, measureCount)
        .map((measure, i) => ({
          ...measure,
          id: Number(`${strategy.id}${i + 1}`),
          created_at: new Date(now.getTime() - (14 - i * 3) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          updated_at: new Date(now.getTime() - (7 - i) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          status: measure.current >= measure.target * 0.9 ? 'on_track' : 
                  measure.current >= measure.target * 0.6 ? 'needs_attention' : 'at_risk'
        }))
    }
  }

  function bootstrapReports(){
    if (!window.reports){
      window.reports = new Reports()
      
      // Load example data immediately
      if (!window.authManager.getAuthToken()) {
        // If not authenticated, load mock data directly
        window.reports.loadAll(true)
      }
    }
  }

  if (window.authManager && window.authManager.getAuthToken()){
    bootstrapReports()
  } else {
    document.addEventListener('authReady', bootstrapReports, { once: true })
  }
})();
