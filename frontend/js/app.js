/**
 * Smart Task Scheduler - Main Application
 */
const App = {
  user: null,
  tasks: [],
  currentView: 'dashboard',
  calendarDate: new Date(),
  editingTask: null,

  async init() {
    this.bindAuthEvents();
    this.bindNavEvents();
    if (API.token) {
      try {
        this.user = await API.getProfile();
        this.showApp();
      } catch { this.showAuth(); }
    } else { this.showAuth(); }
  },

  // ── Toast Notifications ──
  toast(msg, type = 'info') {
    const c = document.getElementById('toast-container');
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.innerHTML = `<span>${type === 'success' ? '✓' : type === 'error' ? '✗' : 'ℹ'}</span> ${msg}`;
    c.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, 3000);
  },

  // ── Auth ──
  showAuth() {
    document.getElementById('auth-screen').style.display = 'flex';
    document.getElementById('app-screen').style.display = 'none';
  },
  showApp() {
    document.getElementById('auth-screen').style.display = 'none';
    document.getElementById('app-screen').style.display = 'block';
    this.updateUserUI();
    this.navigate('dashboard');
  },
  bindAuthEvents() {
    document.querySelectorAll('.auth-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById('login-form').style.display = tab.dataset.tab === 'login' ? 'block' : 'none';
        document.getElementById('register-form').style.display = tab.dataset.tab === 'register' ? 'block' : 'none';
      });
    });
    document.getElementById('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const data = await API.login({
          email: document.getElementById('login-email').value,
          password: document.getElementById('login-password').value
        });
        API.setToken(data.token);
        this.user = data.user;
        this.showApp();
        this.toast('Welcome back!', 'success');
      } catch (err) { this.toast(err.message, 'error'); }
    });
    document.getElementById('register-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const data = await API.register({
          name: document.getElementById('reg-name').value,
          email: document.getElementById('reg-email').value,
          password: document.getElementById('reg-password').value
        });
        API.setToken(data.token);
        this.user = data.user;
        this.showApp();
        this.toast('Account created!', 'success');
      } catch (err) { this.toast(err.message, 'error'); }
    });
  },
  updateUserUI() {
    if (!this.user) return;
    const initials = this.user.name.split(' ').map(n => n[0]).join('').toUpperCase();
    document.getElementById('user-avatar').textContent = initials;
    document.getElementById('user-name').textContent = this.user.name;
    document.getElementById('user-email').textContent = this.user.email;
    const theme = this.user.preferences?.darkMode !== false ? null : 'light';
    document.documentElement.setAttribute('data-theme', theme || '');
  },

  // ── Navigation ──
  bindNavEvents() {
    document.querySelectorAll('.nav-item[data-view]').forEach(item => {
      item.addEventListener('click', () => this.navigate(item.dataset.view));
    });
    document.getElementById('logout-btn').addEventListener('click', () => {
      API.setToken(null); this.user = null; this.showAuth();
    });
    document.getElementById('mobile-toggle').addEventListener('click', () => {
      document.querySelector('.sidebar').classList.toggle('open');
    });
    document.getElementById('theme-toggle').addEventListener('click', () => this.toggleTheme());
  },
  async navigate(view) {
    this.currentView = view;
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.querySelector(`.nav-item[data-view="${view}"]`)?.classList.add('active');
    document.querySelector('.sidebar').classList.remove('open');
    const body = document.getElementById('page-body');
    const title = document.getElementById('page-title');
    const actions = document.getElementById('page-actions');
    const titles = { dashboard:'Dashboard', tasks:'My Tasks', calendar:'Calendar', schedule:'Smart Schedule', profile:'Profile' };
    title.textContent = titles[view] || view;
    actions.innerHTML = view === 'tasks' ? '<button class="btn btn-primary btn-sm" onclick="App.openTaskModal()">＋ New Task</button>' : '';
    try {
      if (view === 'dashboard') await this.renderDashboard(body);
      else if (view === 'tasks') await this.renderTasks(body);
      else if (view === 'calendar') await this.renderCalendar(body);
      else if (view === 'schedule') await this.renderSchedule(body);
      else if (view === 'profile') await this.renderProfile(body);
    } catch (err) { body.innerHTML = `<div class="empty-state"><h3>Error loading</h3><p>${err.message}</p></div>`; }
  },
  toggleTheme() {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    document.documentElement.setAttribute('data-theme', isLight ? '' : 'light');
    if (this.user) {
      const prefs = { ...this.user.preferences, darkMode: isLight };
      API.updateProfile({ preferences: prefs }).then(u => { this.user = u; });
    }
  },

  // ── Dashboard ──
  async renderDashboard(el) {
    const [stats] = await Promise.all([API.getStats()]);
    el.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-icon blue">📋</div><div class="stat-value">${stats.total}</div><div class="stat-label">Total Tasks</div></div>
        <div class="stat-card"><div class="stat-icon green">✓</div><div class="stat-value">${stats.completed}</div><div class="stat-label">Completed</div></div>
        <div class="stat-card"><div class="stat-icon yellow">⏳</div><div class="stat-value">${stats.inProgress}</div><div class="stat-label">In Progress</div></div>
        <div class="stat-card"><div class="stat-icon red">⚠</div><div class="stat-value">${stats.overdue}</div><div class="stat-label">Overdue</div></div>
        <div class="stat-card"><div class="stat-icon purple">🔥</div><div class="stat-value">${stats.streak}</div><div class="stat-label">Day Streak</div></div>
      </div>
      <div class="charts-grid">
        <div class="chart-card"><h3>Weekly Activity</h3><div class="chart-container"><canvas id="weeklyChart"></canvas></div></div>
        <div class="chart-card"><h3>Task Distribution</h3><div class="chart-container"><canvas id="priorityChart"></canvas></div></div>
      </div>
      <div class="charts-grid">
        <div class="chart-card"><h3>Completion Rate</h3>
          <div style="text-align:center;padding:20px">
            <div style="font-size:56px;font-weight:800;background:var(--gradient);-webkit-background-clip:text;-webkit-text-fill-color:transparent">${stats.completionRate}%</div>
            <p style="color:var(--text-secondary);margin-top:8px">of all tasks completed</p>
            <div style="margin-top:12px;font-size:14px;color:var(--text-muted)">On-time rate: <strong style="color:var(--success)">${stats.onTimeRate}%</strong></div>
          </div>
        </div>
        <div class="chart-card"><h3>Categories</h3><div class="chart-container"><canvas id="categoryChart"></canvas></div></div>
      </div>`;
    this.renderCharts(stats);
  },
  renderCharts(stats) {
    if (typeof Chart === 'undefined') return;
    const textColor = getComputedStyle(document.documentElement).getPropertyValue('--text-secondary').trim() || '#94a3b8';
    const gridColor = 'rgba(148,163,184,0.08)';
    // Weekly chart
    new Chart(document.getElementById('weeklyChart'), {
      type: 'bar',
      data: {
        labels: stats.weeklyData.map(d => d.day),
        datasets: [{ label: 'Completed', data: stats.weeklyData.map(d => d.completed),
          backgroundColor: 'rgba(0,212,255,0.6)', borderRadius: 6, borderSkipped: false }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { color: textColor, stepSize: 1 }, grid: { color: gridColor } },
          x: { ticks: { color: textColor }, grid: { display: false } }
        }
      }
    });
    // Priority chart
    const pData = stats.priorities;
    new Chart(document.getElementById('priorityChart'), {
      type: 'doughnut',
      data: {
        labels: ['Low','Medium','High','Urgent'],
        datasets: [{ data: [pData.low, pData.medium, pData.high, pData.urgent],
          backgroundColor: ['#10b981','#3b82f6','#f59e0b','#ef4444'], borderWidth: 0 }]
      },
      options: { responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { color: textColor, padding: 16 } } } }
    });
    // Category chart
    const cats = Object.entries(stats.categories);
    if (cats.length && document.getElementById('categoryChart')) {
      const colors = ['#00d4ff','#7c3aed','#10b981','#f59e0b','#ef4444','#3b82f6','#ec4899','#8b5cf6'];
      new Chart(document.getElementById('categoryChart'), {
        type: 'doughnut',
        data: {
          labels: cats.map(c => c[0]),
          datasets: [{ data: cats.map(c => c[1]), backgroundColor: colors.slice(0, cats.length), borderWidth: 0 }]
        },
        options: { responsive: true, maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom', labels: { color: textColor, padding: 12 } } } }
      });
    }
  },

  // ── Tasks ──
  async renderTasks(el) {
    this.tasks = await API.getTasks();
    el.innerHTML = `
      <div class="task-controls">
        <div class="search-box"><span class="search-icon">🔍</span><input id="task-search" placeholder="Search tasks..." oninput="App.filterTasks()"></div>
        <select class="filter-select" id="filter-status" onchange="App.filterTasks()">
          <option value="">All Status</option><option value="pending">Pending</option>
          <option value="in-progress">In Progress</option><option value="completed">Completed</option>
        </select>
        <select class="filter-select" id="filter-priority" onchange="App.filterTasks()">
          <option value="">All Priority</option><option value="urgent">Urgent</option>
          <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
        </select>
      </div>
      <div class="task-list" id="task-list"></div>`;
    this.renderTaskList();
  },
  async filterTasks() {
    const search = document.getElementById('task-search')?.value || '';
    const status = document.getElementById('filter-status')?.value || '';
    const priority = document.getElementById('filter-priority')?.value || '';
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (status) params.set('status', status);
    if (priority) params.set('priority', priority);
    this.tasks = await API.getTasks(params.toString());
    this.renderTaskList();
  },
  renderTaskList() {
    const list = document.getElementById('task-list');
    if (!list) return;
    if (!this.tasks.length) {
      list.innerHTML = '<div class="empty-state"><div class="empty-icon">📝</div><h3>No tasks found</h3><p>Create your first task to get started</p><button class="btn btn-primary" onclick="App.openTaskModal()">＋ New Task</button></div>';
      return;
    }
    list.innerHTML = this.tasks.map(t => {
      const dl = t.deadline ? new Date(t.deadline) : null;
      const overdue = dl && dl < new Date() && t.status !== 'completed';
      const dlStr = dl ? dl.toLocaleDateString('en-US', { month:'short', day:'numeric' }) : '';
      return `<div class="task-card ${t.status === 'completed' ? 'completed' : ''}" data-id="${t._id}">
        <button class="task-checkbox ${t.status === 'completed' ? 'checked' : ''}" onclick="event.stopPropagation();App.toggleTask('${t._id}','${t.status}')">${t.status === 'completed' ? '✓' : ''}</button>
        <div class="task-content" onclick="App.openTaskModal('${t._id}')">
          <div class="task-title">${this.esc(t.title)}</div>
          ${t.description ? `<div class="task-desc">${this.esc(t.description)}</div>` : ''}
          <div class="task-meta">
            <span class="task-badge ${t.priority}">${t.priority}</span>
            <span class="task-badge status">${t.status}</span>
            <span class="task-badge category">${this.esc(t.category)}</span>
            ${dlStr ? `<span class="task-deadline ${overdue ? 'overdue' : ''}">📅 ${dlStr}${overdue ? ' (overdue)' : ''}</span>` : ''}
            ${(t.tags||[]).map(tg => `<span class="tag">${this.esc(tg)}</span>`).join('')}
          </div>
        </div>
        <div class="task-actions">
          <button class="btn-icon" onclick="event.stopPropagation();App.openTaskModal('${t._id}')" title="Edit">✎</button>
          <button class="btn-icon" onclick="event.stopPropagation();App.deleteTask('${t._id}')" title="Delete" style="color:var(--danger)">🗑</button>
        </div>
      </div>`;
    }).join('');
  },
  async toggleTask(id, status) {
    const newStatus = status === 'completed' ? 'pending' : 'completed';
    await API.updateTask(id, { status: newStatus });
    this.toast(newStatus === 'completed' ? 'Task completed!' : 'Task reopened', 'success');
    await this.filterTasks();
  },
  async deleteTask(id) {
    if (!confirm('Delete this task?')) return;
    await API.deleteTask(id);
    this.toast('Task deleted', 'success');
    await this.filterTasks();
  },

  // ── Task Modal ──
  openTaskModal(id = null) {
    this.editingTask = id ? this.tasks.find(t => t._id === id) : null;
    const t = this.editingTask;
    document.getElementById('modal-title').textContent = t ? 'Edit Task' : 'New Task';
    document.getElementById('task-title-input').value = t?.title || '';
    document.getElementById('task-desc-input').value = t?.description || '';
    document.getElementById('task-priority-input').value = t?.priority || 'medium';
    document.getElementById('task-status-input').value = t?.status || 'pending';
    document.getElementById('task-category-input').value = t?.category || 'General';
    document.getElementById('task-deadline-input').value = t?.deadline ? new Date(t.deadline).toISOString().slice(0,16) : '';
    document.getElementById('task-duration-input').value = t?.estimatedDuration || 60;
    this.modalTags = [...(t?.tags || [])];
    this.renderModalTags();
    document.getElementById('task-modal').classList.add('active');
  },
  closeTaskModal() {
    document.getElementById('task-modal').classList.remove('active');
    this.editingTask = null;
  },
  modalTags: [],
  addModalTag() {
    const input = document.getElementById('task-tags-input');
    const val = input.value.trim();
    if (val && !this.modalTags.includes(val)) { this.modalTags.push(val); this.renderModalTags(); }
    input.value = '';
  },
  removeModalTag(idx) { this.modalTags.splice(idx, 1); this.renderModalTags(); },
  renderModalTags() {
    const c = document.getElementById('modal-tags-list');
    c.innerHTML = this.modalTags.map((t, i) => `<span class="tag">${this.esc(t)} <span class="remove-tag" onclick="App.removeModalTag(${i})">×</span></span>`).join('');
  },
  async saveTask() {
    const body = {
      title: document.getElementById('task-title-input').value.trim(),
      description: document.getElementById('task-desc-input').value.trim(),
      priority: document.getElementById('task-priority-input').value,
      status: document.getElementById('task-status-input').value,
      category: document.getElementById('task-category-input').value.trim() || 'General',
      deadline: document.getElementById('task-deadline-input').value || null,
      estimatedDuration: parseInt(document.getElementById('task-duration-input').value) || 60,
      tags: this.modalTags
    };
    if (!body.title) return this.toast('Title is required', 'error');
    try {
      if (this.editingTask) await API.updateTask(this.editingTask._id, body);
      else await API.createTask(body);
      this.toast(this.editingTask ? 'Task updated!' : 'Task created!', 'success');
      this.closeTaskModal();
      if (this.currentView === 'tasks') await this.filterTasks();
      else await this.navigate(this.currentView);
    } catch (err) { this.toast(err.message, 'error'); }
  },

  // ── Calendar ──
  async renderCalendar(el) {
    const d = this.calendarDate;
    const m = d.getMonth(), y = d.getFullYear();
    const monthName = d.toLocaleDateString('en-US', { month:'long', year:'numeric' });
    let calendar = {};
    try { calendar = await API.getCalendar(m + 1, y); } catch {}
    const firstDay = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const today = new Date();
    let cells = '';
    // Previous month padding
    const prevDays = new Date(y, m, 0).getDate();
    for (let i = firstDay - 1; i >= 0; i--) {
      cells += `<div class="calendar-day other-month"><div class="day-number">${prevDays - i}</div></div>`;
    }
    // Current month
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${y}-${String(m+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
      const isToday = today.getFullYear() === y && today.getMonth() === m && today.getDate() === day;
      const dayTasks = calendar[dateStr] || [];
      cells += `<div class="calendar-day ${isToday ? 'today' : ''}">
        <div class="day-number">${day}</div>
        ${dayTasks.slice(0, 3).map(t => `<div class="calendar-task ${t.priority}" title="${this.esc(t.title)}">${this.esc(t.title)}</div>`).join('')}
        ${dayTasks.length > 3 ? `<div style="font-size:11px;color:var(--text-muted)">+${dayTasks.length - 3} more</div>` : ''}
      </div>`;
    }
    // Next month padding
    const totalCells = firstDay + daysInMonth;
    const remaining = (7 - (totalCells % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
      cells += `<div class="calendar-day other-month"><div class="day-number">${i}</div></div>`;
    }
    el.innerHTML = `
      <div class="calendar-header">
        <h2>${monthName}</h2>
        <div class="calendar-nav">
          <button class="btn btn-secondary btn-sm" onclick="App.changeMonth(-1)">← Prev</button>
          <button class="btn btn-secondary btn-sm" onclick="App.calendarDate=new Date();App.navigate('calendar')">Today</button>
          <button class="btn btn-secondary btn-sm" onclick="App.changeMonth(1)">Next →</button>
        </div>
      </div>
      <div class="calendar-grid">
        <div class="calendar-day-header">Sun</div><div class="calendar-day-header">Mon</div>
        <div class="calendar-day-header">Tue</div><div class="calendar-day-header">Wed</div>
        <div class="calendar-day-header">Thu</div><div class="calendar-day-header">Fri</div>
        <div class="calendar-day-header">Sat</div>
        ${cells}
      </div>`;
  },
  changeMonth(delta) {
    this.calendarDate.setMonth(this.calendarDate.getMonth() + delta);
    this.navigate('calendar');
  },

  // ── Schedule ──
  async renderSchedule(el) {
    const schedule = await API.getSchedule();
    el.innerHTML = `
      <div class="schedule-summary">
        <div class="summary-item"><div class="summary-value">${schedule.totalSlots}</div><div class="summary-label">Scheduled Tasks</div></div>
        <div class="summary-item"><div class="summary-value">${Math.round(schedule.scheduledMinutes / 60 * 10) / 10}h</div><div class="summary-label">Planned Time</div></div>
        <div class="summary-item"><div class="summary-value">${schedule.workHours.start} - ${schedule.workHours.end}</div><div class="summary-label">Work Hours</div></div>
        <div class="summary-item"><div class="summary-value">${schedule.unscheduledCount}</div><div class="summary-label">Unscheduled</div></div>
      </div>
      <h3 style="margin-bottom:16px;font-size:16px">Today's Optimal Schedule</h3>
      ${schedule.slots.length ? `<div class="schedule-timeline">
        ${schedule.slots.map(s => `<div class="schedule-slot">
          <div class="schedule-time">${s.startTime}<br><span style="font-size:11px;color:var(--text-muted)">${s.endTime}</span></div>
          <div class="schedule-task ${s.priority}">
            <h4>${this.esc(s.title)}</h4>
            <div class="schedule-meta">
              <span class="task-badge ${s.priority}">${s.priority}</span>
              <span>⏱ ${s.estimatedDuration}min</span>
              ${s.deadline ? `<span>📅 ${new Date(s.deadline).toLocaleDateString('en-US',{month:'short',day:'numeric'})}</span>` : ''}
              <span>Score: ${s.score}</span>
            </div>
          </div>
        </div>`).join('')}
      </div>` : '<div class="empty-state"><div class="empty-icon">🎉</div><h3>All caught up!</h3><p>No tasks to schedule</p></div>'}`;
  },

  // ── Profile ──
  async renderProfile(el) {
    const user = await API.getProfile();
    this.user = user;
    const stats = await API.getStats();
    const initials = user.name.split(' ').map(n => n[0]).join('').toUpperCase();
    el.innerHTML = `
      <div class="profile-grid">
        <div class="profile-card">
          <div class="profile-avatar-large">${initials}</div>
          <div style="text-align:center">
            <h3 style="margin-bottom:4px">${this.esc(user.name)}</h3>
            <p style="color:var(--text-secondary);font-size:14px">${this.esc(user.email)}</p>
            <p style="color:var(--text-muted);font-size:12px;margin-top:8px">Member since ${new Date(user.createdAt).toLocaleDateString()}</p>
          </div>
          <div style="margin-top:24px">
            <div class="form-group"><label>Name</label><input class="form-input" id="profile-name" value="${this.esc(user.name)}"></div>
            <button class="btn btn-primary btn-full" onclick="App.saveProfile()">Save Changes</button>
          </div>
        </div>
        <div class="profile-card">
          <h3>Preferences</h3>
          <div class="form-group"><label>Work Start Hour</label>
            <input type="number" class="form-input" id="pref-start" min="0" max="23" value="${user.preferences?.workStartHour ?? 9}">
          </div>
          <div class="form-group"><label>Work End Hour</label>
            <input type="number" class="form-input" id="pref-end" min="1" max="24" value="${user.preferences?.workEndHour ?? 17}">
          </div>
          <div class="form-group"><label>Max Tasks Per Day</label>
            <input type="number" class="form-input" id="pref-max" min="1" max="20" value="${user.preferences?.maxTasksPerDay ?? 8}">
          </div>
          <button class="btn btn-primary btn-full" onclick="App.savePreferences()">Save Preferences</button>
          <div style="margin-top:24px;padding-top:16px;border-top:1px solid var(--border)">
            <h3 style="margin-bottom:12px">Quick Stats</h3>
            <p style="font-size:14px;color:var(--text-secondary);margin-bottom:6px">Total tasks: <strong>${stats.total}</strong></p>
            <p style="font-size:14px;color:var(--text-secondary);margin-bottom:6px">Completion rate: <strong>${stats.completionRate}%</strong></p>
            <p style="font-size:14px;color:var(--text-secondary);margin-bottom:6px">On-time rate: <strong>${stats.onTimeRate}%</strong></p>
            <p style="font-size:14px;color:var(--text-secondary)">Current streak: <strong>${stats.streak} days</strong></p>
          </div>
        </div>
      </div>`;
  },
  async saveProfile() {
    try {
      this.user = await API.updateProfile({ name: document.getElementById('profile-name').value });
      this.updateUserUI();
      this.toast('Profile updated!', 'success');
    } catch (err) { this.toast(err.message, 'error'); }
  },
  async savePreferences() {
    try {
      const prefs = {
        workStartHour: parseInt(document.getElementById('pref-start').value),
        workEndHour: parseInt(document.getElementById('pref-end').value),
        maxTasksPerDay: parseInt(document.getElementById('pref-max').value),
        darkMode: document.documentElement.getAttribute('data-theme') !== 'light'
      };
      this.user = await API.updateProfile({ preferences: prefs });
      this.toast('Preferences saved!', 'success');
    } catch (err) { this.toast(err.message, 'error'); }
  },

  // Utility
  esc(s) { const d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; }
};

document.addEventListener('DOMContentLoaded', () => App.init());
