class Customer {
    constructor(name, email, phone) {
        this.id = Date.now();
        this.name = name;
        this.email = email;
        this.phone = phone;
        this.status = "active";
        this.createdAt = new Date().toISOString();
    }
    
    validate() {
        if (!this.name || this.name.trim() === "") {
            throw new Error("Customer name is required");
        }
        if (!this.email.includes("@")) {
            throw new Error("Valid email is required");
        }
    }
}

class Task {
    constructor(title, description, customerId, priority = "medium") {
        this.id = Date.now() + Math.random();
        this.title = title;
        this.description = description;
        this.customerId = customerId;
        this.priority = priority;
        this.status = "to-do";
        this.hoursLogged = 0;
        this.estimatedHours = 0;
        this.createdAt = new Date().toISOString();
        this.completedAt = null;
        this.tags = [];
    }
    
    updateStatus(newStatus) {
        this.status = newStatus;
        if (newStatus === "completed") {
            this.completedAt = new Date().toISOString();
        }
    }
    
    logHours(hours) {
        this.hoursLogged += hours;
    }
    
    validate() {
        if (!this.title || this.title.trim() === "") {
            throw new Error("Task title is required");
        }
        if (!this.customerId) {
            throw new Error("Task must be assigned to a customer");
        }
    }
}

class BusinessManager {
    constructor() {
        this.customers = this.loadFromStorage("customers") || [];
        this.tasks = this.loadFromStorage("tasks") || [];
    }
    
    addCustomer(name, email, phone) {
        const customer = new Customer(name, email, phone);
        customer.validate();
        this.customers.push(customer);
        this.saveToStorage("customers", this.customers);
        return customer;
    }
    
    getCustomer(id) {
        return this.customers.find(c => c.id === id);
    }
    
    getAllCustomers() {
        return this.customers;
    }
    
    addTask(title, description, customerId, priority) {
        const task = new Task(title, description, customerId, priority);
        task.validate();
        this.tasks.push(task);
        this.saveToStorage("tasks", this.tasks);
        return task;
    }
    
    updateTaskStatus(taskId, newStatus) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.updateStatus(newStatus);
            this.saveToStorage("tasks", this.tasks);
        }
    }
    
    logHoursToTask(taskId, hours) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.logHours(hours);
            this.saveToStorage("tasks", this.tasks);
        }
    }
    
    deleteTask(taskId) {
        this.tasks = this.tasks.filter(t => t.id !== taskId);
        this.saveToStorage("tasks", this.tasks);
    }
    
    getTasksByCustomer(customerId) {
        return this.tasks.filter(t => t.customerId === customerId);
    }
    
    getTasksByStatus(status) {
        return this.tasks.filter(t => t.status === status);
    }
    
    getTasksByPriority(priority) {
        return this.tasks.filter(t => t.priority === priority);
    }
    
    searchTasks(query) {
        const lowerQuery = query.toLowerCase();
        return this.tasks.filter(t => 
            t.title.toLowerCase().includes(lowerQuery) ||
            t.description.toLowerCase().includes(lowerQuery)
        );
    }
    
    getStats() {
        return {
            totalTasks: this.tasks.length,
            completedTasks: this.tasks.filter(t => t.status === "completed").length,
            inProgressTasks: this.tasks.filter(t => t.status === "in-progress").length,
            todoTasks: this.tasks.filter(t => t.status === "to-do").length,
            totalHours: this.tasks.reduce((sum, t) => sum + t.hoursLogged, 0),
            totalCustomers: this.customers.length
        };
    }
    
    getCustomerStats(customerId) {
        const tasks = this.getTasksByCustomer(customerId);
        return {
            totalTasks: tasks.length,
            completedTasks: tasks.filter(t => t.status === "completed").length,
            totalHours: tasks.reduce((sum, t) => sum + t.hoursLogged, 0)
        };
    }
    
    saveToStorage(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    }
    
    loadFromStorage(key) {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : null;
    }
}

const manager = new BusinessManager();

function init() {
    renderStats();
    renderTasks();
    renderCustomerDropdowns();
    
    document.getElementById('customerForm').addEventListener('submit', handleAddCustomer);
    document.getElementById('taskForm').addEventListener('submit', handleAddTask);
    document.getElementById('searchInput').addEventListener('input', handleSearch);
}

function handleAddCustomer(e) {
    e.preventDefault();
    
    const name = document.getElementById('customerName').value;
    const email = document.getElementById('customerEmail').value;
    const phone = document.getElementById('customerPhone').value;
    
    try {
        manager.addCustomer(name, email, phone);
        e.target.reset();
        hideModal('customerModal');
        renderCustomerDropdowns();
        showNotification('Customer added successfully!');
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

function handleAddTask(e) {
    e.preventDefault();
    
    const title = document.getElementById('taskTitle').value;
    const description = document.getElementById('taskDescription').value;
    const customerId = parseInt(document.getElementById('taskCustomer').value);
    const priority = document.getElementById('taskPriority').value;
    
    try {
        manager.addTask(title, description, customerId, priority);
        e.target.reset();
        hideModal('taskModal');
        renderTasks();
        renderStats();
        showNotification('Task created successfully!');
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

function handleSearch(e) {
    const query = e.target.value;
    if (query.trim() === "") {
        applyFilters();
    } else {
        const results = manager.searchTasks(query);
        renderTasks(results);
    }
}

function applyFilters() {
    const statusFilter = document.getElementById('statusFilter').value;
    const priorityFilter = document.getElementById('priorityFilter').value;
    const customerFilter = document.getElementById('customerFilter').value;
    
    let filtered = manager.tasks;
    
    if (statusFilter !== "all") {
        filtered = filtered.filter(t => t.status === statusFilter);
    }
    
    if (priorityFilter !== "all") {
        filtered = filtered.filter(t => t.priority === priorityFilter);
    }
    
    if (customerFilter !== "all") {
        filtered = filtered.filter(t => t.customerId === parseInt(customerFilter));
    }
    
    renderTasks(filtered);
}

function renderStats() {
    const stats = manager.getStats();
    const statsBar = document.getElementById('stats');
    
    statsBar.innerHTML = `
        <div class="stat">
            <div class="stat-label">Total Tasks</div>
            <div class="stat-value">${stats.totalTasks}</div>
        </div>
        <div class="stat">
            <div class="stat-label">Completed</div>
            <div class="stat-value">${stats.completedTasks}</div>
        </div>
        <div class="stat">
            <div class="stat-label">In Progress</div>
            <div class="stat-value">${stats.inProgressTasks}</div>
        </div>
        <div class="stat">
            <div class="stat-label">To Do</div>
            <div class="stat-value">${stats.todoTasks}</div>
        </div>
        <div class="stat">
            <div class="stat-label">Total Hours</div>
            <div class="stat-value">${stats.totalHours.toFixed(1)}</div>
        </div>
        <div class="stat">
            <div class="stat-label">Customers</div>
            <div class="stat-value">${stats.totalCustomers}</div>
        </div>
    `;
}

function renderTasks(tasksToRender = manager.tasks) {
    const container = document.getElementById('tasksList');
    
    if (tasksToRender.length === 0) {
        container.innerHTML = '<div class="empty-state">No tasks yet. Create your first task!</div>';
        return;
    }
    
    container.innerHTML = tasksToRender.map(task => {
        const customer = manager.getCustomer(task.customerId);
        
        return `
            <div class="task-card priority-${task.priority}">
                <div class="task-header">
                    <h3>${escapeHtml(task.title)}</h3>
                    <span class="priority-badge ${task.priority}">${task.priority}</span>
                    <button class="delete-btn" onclick="deleteTask(${task.id})">&times;</button>
                </div>
                <p class="customer-name">${customer ? escapeHtml(customer.name) : 'Unknown Customer'}</p>
                <p class="task-description">${escapeHtml(task.description)}</p>
                <div class="task-meta">
                    <span class="status ${task.status}">${formatStatus(task.status)}</span>
                    <span>Hours: ${task.hoursLogged.toFixed(1)}</span>
                </div>
                <div class="task-actions">
                    <button class="secondary" onclick="updateStatus(${task.id}, 'to-do')">To Do</button>
                    <button class="secondary" onclick="updateStatus(${task.id}, 'in-progress')">In Progress</button>
                    <button class="secondary" onclick="updateStatus(${task.id}, 'completed')">Complete</button>
                    <button onclick="logHours(${task.id})">Log Hours</button>
                </div>
            </div>
        `;
    }).join('');
}

function renderCustomerDropdowns() {
    const customers = manager.getAllCustomers();
    const taskCustomerSelect = document.getElementById('taskCustomer');
    const customerFilterSelect = document.getElementById('customerFilter');
    
    const customerOptions = customers.map(c => 
        `<option value="${c.id}">${escapeHtml(c.name)}</option>`
    ).join('');
    
    taskCustomerSelect.innerHTML = '<option value="">Select Customer</option>' + customerOptions;
    customerFilterSelect.innerHTML = '<option value="all">All Customers</option>' + customerOptions;
}

function updateStatus(taskId, newStatus) {
    manager.updateTaskStatus(taskId, newStatus);
    renderTasks();
    renderStats();
    showNotification('Task status updated');
}

function logHours(taskId) {
    const hours = prompt('Enter hours to log:');
    if (hours && !isNaN(hours) && parseFloat(hours) > 0) {
        manager.logHoursToTask(taskId, parseFloat(hours));
        renderTasks();
        renderStats();
        showNotification('Hours logged successfully');
    }
}

function deleteTask(taskId) {
    if (confirm('Are you sure you want to delete this task?')) {
        manager.deleteTask(taskId);
        renderTasks();
        renderStats();
        showNotification('Task deleted');
    }
}

function showModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function hideModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 3000);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatStatus(status) {
    return status.split('-').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
}

window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        e.target.classList.remove('active');
    }
});

document.addEventListener('DOMContentLoaded', init);
