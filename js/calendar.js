// API Service for OGSM Calendar
class OGSMCalendarAPI {
  constructor() {
    this.baseUrl = window.CONFIG?.API?.BASE_URL || '/api';
    this.authToken = null;
    this.initializeAuth();
  }

  initializeAuth() {
    this.authToken = window.authManager?.getAuthToken() || null;
    // Listen for auth changes if your auth manager supports it
    if (window.authManager?.onAuthStateChange) {
      window.authManager.onAuthStateChange((token) => {
        this.authToken = token;
      });
    }
  }

  async request(endpoint, options = {}) {
    // Ensure we have an auth token
    this.authToken = window.authManager?.getAuthToken() || null;
    
    // If no auth token, redirect to login
    if (!this.authToken) {
      const currentUrl = encodeURIComponent(window.location.href);
      window.location.href = `login.html?redirect=${currentUrl}`;
      return Promise.reject(new Error('Authentication required'));
    }

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.authToken}`,
      ...options.headers,
    };

    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        ...options,
        headers,
        credentials: 'include' // Include cookies if using session-based auth
      });

      // Handle 401 Unauthorized
      if (response.status === 401) {
        localStorage.removeItem('authToken');
        window.location.href = 'login.html';
        return Promise.reject(new Error('Session expired. Please log in again.'));
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({
          message: `Request failed with status ${response.status}`
        }));
        
        const error = new Error(errorData.message || 'Request failed');
        error.status = response.status;
        error.data = errorData;
        throw error;
      }

      // Handle empty responses
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        return null;
      }

      return await response.json();
    } catch (error) {
      console.error('API Error:', error);
      
      // If it's a network error, show a user-friendly message
      if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
        throw new Error('Unable to connect to the server. Please check your internet connection and try again.');
      }
      
      throw error;
    }
  }

  // OGSM Items
  async getObjectives() {
    return this.request('/objectives', { method: 'GET' });
  }

  async getGoals() {
    return this.request('/goals', { method: 'GET' });
  }

  async getStrategies() {
    return this.request('/strategies', { method: 'GET' });
  }

  async getMeasures() {
    return this.request('/measures', { method: 'GET' });
  }

  // Calendar Events
  async getEvents(start, end) {
    const params = new URLSearchParams();
    if (start) params.append('start', start.toISOString());
    if (end) params.append('end', end.toISOString());
    
    return this.request(`/calendar/events?${params.toString()}`, { method: 'GET' });
  }

  async createEvent(eventData) {
    return this.request('/calendar/events', {
      method: 'POST',
      body: JSON.stringify(eventData),
    });
  }

  async updateEvent(eventId, eventData) {
    return this.request(`/calendar/events/${eventId}`, {
      method: 'PUT',
      body: JSON.stringify(eventData),
    });
  }

  async deleteEvent(eventId) {
    return this.request(`/calendar/events/${eventId}`, {
      method: 'DELETE',
    });
  }
}

// Error Handler
class ErrorHandler {
  constructor() {
    this.toastContainer = this.createToastContainer();
    document.body.appendChild(this.toastContainer);
  }

  createToastContainer() {
    const container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'fixed bottom-4 right-4 z-50 space-y-2';
    return container;
  }

  showError(message, error = null) {
    console.error(message, error);
    
    // Create toast element
    const toast = document.createElement('div');
    toast.className = 'bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative flex items-center';
    
    // Add message
    const messageEl = document.createElement('span');
    messageEl.textContent = message;
    toast.appendChild(messageEl);
    
    // Add close button
    const closeBtn = document.createElement('button');
    closeBtn.className = 'ml-4 text-red-500 hover:text-red-700';
    closeBtn.innerHTML = '&times;';
    closeBtn.onclick = () => toast.remove();
    toast.appendChild(closeBtn);
    
    // Add to container and auto-remove after 5 seconds
    this.toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 5000);
    
    // For critical errors, show in console
    if (error) {
      console.error('Error details:', error);
    }
  }

  handleAPIError(error) {
    let errorMessage = 'An error occurred';
    
    if (error.status === 401) {
      errorMessage = 'Your session has expired. Redirecting to login...';
      setTimeout(() => {
        window.location.href = 'login.html';
      }, 2000);
    } else if (error.status === 403) {
      errorMessage = 'You do not have permission to perform this action.';
    } else if (error.status === 404) {
      errorMessage = 'The requested resource was not found.';
    } else if (error.status >= 500) {
      errorMessage = 'A server error occurred. Please try again later.';
    } else if (error.message.includes('Failed to fetch')) {
      errorMessage = 'Unable to connect to the server. Please check your internet connection.';
    } else if (error.data?.message) {
      errorMessage = error.data.message;
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    this.showError(errorMessage);
    
    // For debugging
    console.error('API Error:', {
      status: error.status,
      message: error.message,
      data: error.data,
      stack: error.stack
    });
  }
}

// Initialize the calendar when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', function() {
  // Check for authentication
  const authToken = localStorage.getItem('authToken');
  if (!authToken) {
    const currentUrl = encodeURIComponent(window.location.href);
    window.location.href = `login.html?redirect=${currentUrl}`;
    return;
  }

  // Show loading state
  const loadingIndicator = document.createElement('div');
  loadingIndicator.id = 'loading-indicator';
  loadingIndicator.className = 'fixed inset-0 bg-white bg-opacity-75 flex items-center justify-center z-50';
  loadingIndicator.innerHTML = `
    <div class="text-center">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto mb-4"></div>
      <p class="text-gray-700">Loading calendar data...</p>
    </div>
  `;
  document.body.appendChild(loadingIndicator);

  // Initialize the calendar with better defaults
  let calendarEl = document.getElementById('calendar');
  if (!calendarEl) {
    console.error('Calendar element not found');
    return;
  }

  let calendar = new FullCalendar.Calendar(calendarEl, {
    initialView: 'dayGridMonth',
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek'
    },
    initialDate: new Date(),
    navLinks: true, // can click day/week names to navigate views
    dayMaxEvents: true, // allow "more" link when too many events
    nowIndicator: true,
    events: [],
    eventClick: function(info) {
      const event = info.event;
      openEventModal({
        id: event.id,
        title: event.title,
        type: event.extendedProps.type,
        start: event.start,
        end: event.end || event.start,
        description: event.extendedProps.description || '',
        url: event.url || '#',
        className: `fc-event-${event.extendedProps.type} ${event.extendedProps.status || ''}`,
        extendedProps: event.extendedProps
      });
      info.jsEvent.preventDefault();
    },
    dateClick: function(info) {
      openEventModal({
        start: info.date,
        end: info.date
      });
    },
    eventClassNames: function(arg) {
      const classes = [`fc-event-${arg.event.extendedProps.type}`];
      if (arg.event.extendedProps.status) {
        classes.push(`status-${arg.event.extendedProps.status}`);
      }
      if (arg.event.extendedProps.priority) {
        classes.push(`priority-${arg.event.extendedProps.priority}`);
      }
      return classes;
    },
    eventContent: function(arg) {
      // Customize event rendering
      const title = document.createElement('div');
      title.className = 'fc-event-title';
      title.innerHTML = `
        <div class="flex items-center">
          <span class="event-type-badge ${arg.event.extendedProps.type}"></span>
          <span class="truncate">${arg.event.title}</span>
        </div>
      `;
      return { domNodes: [title] };
    },
    eventDidMount: function(info) {
      // Add tooltip with more details
      const event = info.event;
      const tooltipContent = `
        <div class="text-left">
          <div class="font-semibold">${event.title}</div>
          ${event.extendedProps.description ? `<div class="text-sm text-gray-600 mt-1">${event.extendedProps.description}</div>` : ''}
          <div class="text-xs text-gray-500 mt-2">
            <div>${formatTime(event.start)}${event.end ? ` - ${formatTime(event.end)}` : ''}</div>
            ${event.extendedProps.owner ? `<div>Owner: ${event.extendedProps.owner}</div>` : ''}
            ${event.extendedProps.status ? `<div>Status: ${formatStatus(event.extendedProps.status)}</div>` : ''}
            ${event.extendedProps.priority ? `<div>Priority: ${formatPriority(event.extendedProps.priority)}</div>` : ''}
            ${event.extendedProps.progress !== undefined ? `<div>Progress: ${event.extendedProps.progress}%</div>` : ''}
          </div>
        </div>
      `;
      
      new bootstrap.Tooltip(info.el, {
        html: true,
        title: tooltipContent,
        placement: 'top',
        trigger: 'hover',
        container: 'body',
        customClass: 'ogsm-tooltip'
      });
    }
  });

  // Helper functions for formatting
  function formatTime(date) {
    return new Date(date).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  }
  
  function formatStatus(status) {
    const statusMap = {
      'not_started': 'Not Started',
      'in_progress': 'In Progress',
      'completed': 'Completed',
      'on_track': 'On Track',
      'at_risk': 'At Risk',
      'behind': 'Behind Schedule'
    };
    return statusMap[status] || status;
  }
  
  function formatPriority(priority) {
    return priority.charAt(0).toUpperCase() + priority.slice(1);
  }

  // Load navigation and initialize
  loadNavigation();
  
  // Set up event listeners
  document.getElementById('add-event')?.addEventListener('click', () => openEventModal());
  document.getElementById('cancel-event')?.addEventListener('click', closeEventModal);
  document.getElementById('event-form')?.addEventListener('submit', handleEventSubmit);

  // Initialize API client
  const api = new OGSMCalendarAPI();
  
  // Check authentication
  if (!api.authToken) {
    console.warn('User not authenticated, redirecting to login...');
    // Store current URL for redirect after login
    const redirectUrl = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.href = '/login.html?redirect=' + redirectUrl;
    return; // Stop further execution
  }

  // Load OGSM data and render calendar
  async function initializeCalendar() {
    try {
      showLoading(true);
      
      // Load all data in parallel
      const [objectives, goals, strategies, measures] = await Promise.all([
        api.getObjectives(),
        api.getGoals(),
        api.getStrategies(),
        api.getMeasures()
      ]);
      
      // Convert to calendar events
      const events = convertOGSMToEvents({
        objectives,
        goals,
        strategies,
        measures
      });
      
      // Clear existing events and add new ones
      calendar.getEvents().forEach(event => event.remove());
      
      if (events.length > 0) {
        calendar.addEventSource(events);
      } else {
        console.warn('No events found');
      }
      
      // Set up calendar events
      calendar.on('datesSet', handleDatesChange);
      calendar.on('eventChange', handleEventChange);
      calendar.on('eventClick', handleEventClick);
      
      // Initial render
      calendar.render();
      setTimeout(() => calendar.updateSize(), 100);
      
    } catch (error) {
      ErrorHandler.showError('Failed to load calendar data', error);
      
      if (!ErrorHandler.handleAPIError(error)) {
        // If not an auth error, try to show some mock data
        console.warn('Falling back to mock data');
        const mockEvents = generateMockOGSMEvents();
        calendar.addEventSource(mockEvents);
        calendar.render();
      }
    } finally {
      showLoading(false);
    }
  }
  
  // Handle date range changes
  async function handleDatesChange(dateInfo) {
    try {
      const events = await api.getEvents(dateInfo.start, dateInfo.end);
      // Update calendar with new events
      // This is in addition to the initial OGSM items load
    } catch (error) {
      ErrorHandler.showError('Failed to load events', error);
      ErrorHandler.handleAPIError(error);
    }
  }
  
  // Handle event updates (drag & drop, resize)
  async function handleEventChange(changeInfo) {
    try {
      const { event } = changeInfo;
      await api.updateEvent(event.id, {
        title: event.title,
        start: event.start,
        end: event.end,
        allDay: event.allDay,
        extendedProps: event.extendedProps
      });
      showToast('Event updated successfully', 'success');
    } catch (error) {
      // Revert the change on error
      changeInfo.revert();
      ErrorHandler.showError('Failed to update event', error);
      ErrorHandler.handleAPIError(error);
    }
  }
  
  // Handle event clicks
  function handleEventClick(clickInfo) {
    const event = clickInfo.event;
    openEventModal({
      id: event.id,
      title: event.title,
      type: event.extendedProps.type,
      start: event.start,
      end: event.end || event.start,
      description: event.extendedProps.description || '',
      status: event.extendedProps.status,
      priority: event.extendedProps.priority,
      owner: event.extendedProps.owner,
      progress: event.extendedProps.progress,
      url: event.url || '#'
    });
    
    clickInfo.jsEvent.preventDefault();
  }
  
  // Convert OGSM items to calendar events
  function convertOGSMToEvents(ogsmData) {
    const { objectives = [], goals = [], strategies = [], measures = [] } = ogsmData;
    const events = [];
    
    // Process objectives
    objectives.forEach(obj => {
      if (obj.due_date) {
        events.push({
          id: `obj-${obj.id}`,
          title: obj.title,
          start: obj.start_date || obj.created_at,
          end: obj.due_date,
          allDay: true,
          type: 'objective',
          className: 'fc-event-objective',
          backgroundColor: '#e0f2fe',
          borderColor: '#0ea5e9',
          textColor: '#0369a1',
          extendedProps: {
            type: 'objective',
            description: obj.description,
            status: obj.status || 'not_started',
            priority: obj.priority || 'medium',
            progress: obj.progress || 0,
            owner: obj.owner || 'Unassigned',
            url: `#/objectives/${obj.id}`
          }
        });
      }
    });
    
    // Process goals
    goals.forEach(goal => {
      if (goal.due_date) {
        events.push({
          id: `goal-${goal.id}`,
          title: goal.title,
          start: goal.start_date || goal.created_at,
          end: goal.due_date,
          allDay: true,
          type: 'goal',
          className: 'fc-event-goal',
          backgroundColor: '#dbeafe',
          borderColor: '#3b82f6',
          textColor: '#1d4ed8',
          extendedProps: {
            type: 'goal',
            description: goal.description,
            status: goal.status || 'not_started',
            priority: goal.priority || 'medium',
            progress: goal.progress || 0,
            owner: goal.owner || 'Unassigned',
            objectiveId: goal.objective_id,
            url: `#/goals/${goal.id}`
          }
        });
      }
    });
    
    // Process strategies
    strategies.forEach(strategy => {
      if (strategy.due_date) {
        events.push({
          id: `strategy-${strategy.id}`,
          title: strategy.title,
          start: strategy.start_date || strategy.created_at,
          end: strategy.due_date,
          allDay: true,
          type: 'strategy',
          className: 'fc-event-strategy',
          backgroundColor: '#dcfce7',
          borderColor: '#10b981',
          textColor: '#047857',
          extendedProps: {
            type: 'strategy',
            description: strategy.description,
            status: strategy.status || 'not_started',
            priority: strategy.priority || 'medium',
            progress: strategy.progress || 0,
            owner: strategy.owner || 'Unassigned',
            goalId: strategy.goal_id,
            url: `#/strategies/${strategy.id}`
          }
        });
      }
    });
    
    // Process measures (KPIs)
    measures.forEach(measure => {
      if (measure.due_date) {
        const status = getMeasureStatus(measure);
        events.push({
          id: `measure-${measure.id}`,
          title: `${measure.title} (${measure.current || 0}/${measure.target || 0}${measure.unit || ''})`,
          start: measure.start_date || measure.created_at,
          end: measure.due_date,
          allDay: true,
          type: 'measure',
          className: `fc-event-measure status-${status}`,
          backgroundColor: '#f3e8ff',
          borderColor: getStatusBorderColor(status),
          textColor: '#6d28d9',
          extendedProps: {
            type: 'measure',
            description: measure.description,
            status: status,
            priority: measure.priority || 'medium',
            current: measure.current,
            target: measure.target,
            unit: measure.unit,
            progress: measure.target > 0 ? Math.min(100, Math.round(((measure.current || 0) / measure.target) * 100)) : 0,
            owner: measure.owner || 'Unassigned',
            strategyId: measure.strategy_id,
            url: `#/measures/${measure.id}`
          }
        });
      }
    });
    
    return events;
  }
  
  // Helper function to determine measure status
  function getMeasureStatus(measure) {
    if (!measure.target || measure.target === 0) return 'not_started';
    const progress = (measure.current || 0) / measure.target;
    
    if (progress >= 0.9) return 'on_track';
    if (progress >= 0.6) return 'needs_attention';
    return 'at_risk';
  }
  
  // Helper function to get border color based on status
  function getStatusBorderColor(status) {
    switch (status) {
      case 'completed':
      case 'on_track':
        return '#10b981';
      case 'in_progress':
      case 'needs_attention':
        return '#f59e0b';
      case 'not_started':
      case 'at_risk':
      case 'behind':
        return '#ef4444';
      default:
        return '#8b5cf6';
    }
  }
  
  // Show loading indicator
  function showLoading(show) {
    const loader = document.getElementById('loading-indicator');
    if (loader) {
      loader.style.display = show ? 'flex' : 'none';
    }
  }
  
  // Show toast message
  function showToast(message, type = 'info') {
    // Implement your toast notification system here
    console.log(`[${type}] ${message}`);
  }
  
  // Initialize the calendar
  initializeCalendar();

  // Function to open the event modal
  function openEventModal(event = {}) {
    const modal = document.getElementById('event-modal');
    const form = document.getElementById('event-form');
    
    if (event.id) {
      document.getElementById('modal-title').textContent = 'Edit Event';
      document.getElementById('event-id').value = event.id;
      document.getElementById('event-title').value = event.title || '';
      document.getElementById('event-type').value = event.type || 'goal';
      document.getElementById('event-description').value = event.description || '';
      
      // Format dates for datetime-local input
      const formatDate = (date) => {
        date = new Date(date);
        return date.toISOString().slice(0, 16);
      };
      
      document.getElementById('event-start').value = formatDate(event.start);
      document.getElementById('event-end').value = event.end ? formatDate(event.end) : '';
    } else {
      form.reset();
      document.getElementById('modal-title').textContent = 'Add New Event';
      
      // Set default start/end times if provided
      if (event.start) {
        document.getElementById('event-start').value = event.start.toISOString().slice(0, 16);
      }
      if (event.end) {
        document.getElementById('event-end').value = event.end.toISOString().slice(0, 16);
      }
    }
    
    modal.classList.remove('hidden');
  }

  // Function to close the event modal
  function closeEventModal() {
    document.getElementById('event-modal').classList.add('hidden');
  }

  // Function to handle form submission
  async function handleEventSubmit(e) {
    e.preventDefault();
    
    const formData = {
      id: document.getElementById('event-id').value,
      title: document.getElementById('event-title').value,
      type: document.getElementById('event-type').value,
      start: document.getElementById('event-start').value,
      end: document.getElementById('event-end').value || document.getElementById('event-start').value,
      description: document.getElementById('event-description').value
    };
    
    // Update or add event to calendar
    const eventData = {
      id: formData.id || 'event-' + Date.now(),
      title: formData.title,
      start: formData.start,
      end: formData.end,
      allDay: !formData.end,
      extendedProps: {
        type: formData.type,
        description: formData.description
      },
      className: formData.type
    };
    
    // In a real app, you would save this to your backend here
    console.log('Saving event:', eventData);
    
    // Update the calendar
    calendar.getEventById(eventData.id)?.remove();
    calendar.addEvent(eventData);
    
    closeEventModal();
  }

  // Function to load OGSM data and convert to calendar events
  async function loadOGSMData() {
    try {
      // In a real app, you would fetch this from your API
      // For now, we'll use mock data
      const mockEvents = [
        {
          id: 'goal-1',
          title: 'Q1 Revenue Target',
          start: '2023-10-01',
          end: '2023-12-31',
          type: 'goal',
          description: 'Achieve $1M in Q1 revenue'
        },
        {
          id: 'strategy-1',
          title: 'Launch New Marketing Campaign',
          start: '2023-10-15T09:00:00',
          end: '2023-10-15T17:00:00',
          type: 'strategy',
          description: 'Kickoff meeting for the holiday marketing campaign'
        },
        {
          id: 'measure-1',
          title: 'Customer Satisfaction Survey',
          start: '2023-11-01',
          type: 'measure',
          description: 'Quarterly customer satisfaction survey distribution'
        }
      ];
      
      return mockEvents.map(event => ({
        ...event,
        className: event.type,
        extendedProps: {
          type: event.type,
          description: event.description
        }
      }));
      
    } catch (error) {
      console.error('Error loading OGSM data:', error);
      return [];
    }
  }

  // Function to load navigation
  function loadNavigation() {
    // In a real app, you would load your navigation component here
    const navHtml = `
      <nav class="bg-white shadow-sm">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="flex justify-between h-16">
            <div class="flex">
              <div class="flex-shrink-0 flex items-center">
                <a href="index.html" class="text-xl font-bold text-gray-800">OGSM Tracker</a>
              </div>
              <div class="hidden sm:ml-6 sm:flex sm:space-x-8">
                <a href="index.html" class="border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">Dashboard</a>
                <a href="reports.html" class="border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">Reports</a>
                <a href="calendar.html" class="border-blue-500 text-gray-900 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium" aria-current="page">Calendar</a>
              </div>
            </div>
            <div class="hidden sm:ml-6 sm:flex sm:items-center">
              <div id="user-menu" class="ml-3 relative">
                <div>
                  <button type="button" class="bg-white rounded-full flex text-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500" id="user-menu-button" aria-expanded="false" aria-haspopup="true">
                    <span class="sr-only">Open user menu</span>
                    <div class="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center text-gray-600 font-medium">U</div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </nav>
    `;
    
    document.getElementById('nav-placeholder').innerHTML = navHtml;
  }
});
