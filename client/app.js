class EvidenceProtectionApp {
    constructor() {
        this.apiBase = 'http://localhost:3001/api';
        this.token = localStorage.getItem('token');
        this.user = JSON.parse(localStorage.getItem('user') || 'null');
        this.currentTab = 'evidence';
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        
        if (this.token && this.user) {
            this.showDashboard();
        } else {
            this.showLogin();
        }
    }

    setupEventListeners() {
        // Login form
        document.getElementById('login-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });

        // Logout button
        document.getElementById('logout-btn').addEventListener('click', () => {
            this.handleLogout();
        });

        // Tab navigation
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.switchTab(e.target.dataset.tab);
            });
        });

        // Evidence management buttons
        document.getElementById('add-evidence-btn').addEventListener('click', () => {
            this.showAddEvidenceModal();
        });

        document.getElementById('search-evidence-btn').addEventListener('click', () => {
            this.showSearchEvidenceModal();
        });

        document.getElementById('add-room-log-btn').addEventListener('click', () => {
            this.showEvidenceRoomModal();
        });

        document.getElementById('add-movement-log-btn').addEventListener('click', () => {
            this.showMovementModal();
        });

        document.getElementById('verify-blockchain-btn').addEventListener('click', () => {
            this.verifyBlockchain();
        });

        // Add user button
        document.getElementById('add-user-btn').addEventListener('click', () => {
            this.showAddUserModal();
        });

        // Modal close buttons
        document.querySelectorAll('.close, #cancel-evidence, #cancel-user, #cancel-room-log, #cancel-movement, #cancel-search').forEach(btn => {
            btn.addEventListener('click', () => {
                this.closeModals();
            });
        });

        // Form submissions
        document.getElementById('add-evidence-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleAddEvidence();
        });

        document.getElementById('evidence-room-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleEvidenceRoomLog();
        });

        document.getElementById('movement-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleMovementLog();
        });

        document.getElementById('search-evidence-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleSearchEvidence();
        });

        document.getElementById('add-user-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleAddUser();
        });

        // Refresh logs button - don't log this action
        document.getElementById('refresh-logs-btn').addEventListener('click', () => {
            this.loadLogs(true); // Pass true to indicate this is a refresh
        });

        // Log filters - don't log filter changes as they're just UI interactions
        document.getElementById('log-type-filter').addEventListener('change', () => {
            this.loadLogs(true); // Pass true to indicate this is a filter change
        });

        document.getElementById('log-action-filter').addEventListener('change', () => {
            this.loadLogs(true); // Pass true to indicate this is a filter change
        });

        document.getElementById('log-date-filter').addEventListener('change', () => {
            this.loadLogs(true); // Pass true to indicate this is a filter change
        });

        document.getElementById('clear-filters-btn').addEventListener('click', () => {
            document.getElementById('log-action-filter').value = '';
            document.getElementById('log-date-filter').value = '';
            this.loadLogs(true); // Pass true to indicate this is a filter change
        });

        // Close modals when clicking outside
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeModals();
            }
        });
    }

    async apiCall(endpoint, options = {}) {
        const url = `${this.apiBase}${endpoint}`;
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...(this.token && { 'Authorization': `Bearer ${this.token}` })
            },
            ...options
        };

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Request failed');
            }

            return data;
        } catch (error) {
            console.error('API call failed:', error);
            throw error;
        }
    }

    async handleLogin() {
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const errorDiv = document.getElementById('login-error');

        try {
            const response = await this.apiCall('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ username, password })
            });

            this.token = response.token;
            this.user = response.user;
            
            localStorage.setItem('token', this.token);
            localStorage.setItem('user', JSON.stringify(this.user));

            this.showDashboard();
            errorDiv.textContent = '';
        } catch (error) {
            errorDiv.textContent = error.message;
        }
    }

    handleLogout() {
        this.token = null;
        this.user = null;
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        this.showLogin();
    }

    showLogin() {
        document.getElementById('login-screen').classList.add('active');
        document.getElementById('dashboard-screen').classList.remove('active');
    }

    showDashboard() {
        document.getElementById('login-screen').classList.remove('active');
        document.getElementById('dashboard-screen').classList.add('active');
        
        // Update user info
        document.getElementById('user-name').textContent = this.user.full_name;
        document.getElementById('user-role').textContent = this.user.role.replace('_', ' ');
        
        // Show/hide tabs based on role
        this.setupRoleBasedUI();
        
        // Load initial data
        this.loadEvidence();
    }

    setupRoleBasedUI() {
        const logsTab = document.getElementById('logs-tab');
        const usersTab = document.getElementById('users-tab');
        const addEvidenceBtn = document.getElementById('add-evidence-btn');
        const addUserBtn = document.getElementById('add-user-btn');
        const addRoomLogBtn = document.getElementById('add-room-log-btn');
        const addMovementLogBtn = document.getElementById('add-movement-log-btn');
        const verifyBlockchainBtn = document.getElementById('verify-blockchain-btn');
        const searchEvidenceBtn = document.getElementById('search-evidence-btn');

        // All authenticated users can search evidence
        searchEvidenceBtn.style.display = 'block';

        // Only admin and police can see logs
        if (['admin', 'police'].includes(this.user.role)) {
            logsTab.style.display = 'block';
        } else {
            logsTab.style.display = 'none';
        }

        // Only admin can see users tab and verify blockchain
        if (this.user.role === 'admin') {
            usersTab.style.display = 'block';
            addUserBtn.style.display = 'block';
            verifyBlockchainBtn.style.display = 'block';
        } else {
            usersTab.style.display = 'none';
            addUserBtn.style.display = 'none';
            verifyBlockchainBtn.style.display = 'none';
        }

        // Role-specific evidence management buttons
        if (this.user.role === 'police' || this.user.role === 'admin') {
            addEvidenceBtn.style.display = 'block';
            addMovementLogBtn.style.display = 'block';
        } else {
            addEvidenceBtn.style.display = 'none';
            addMovementLogBtn.style.display = 'none';
        }

        if (this.user.role === 'evidence_room' || this.user.role === 'admin') {
            addRoomLogBtn.style.display = 'block';
        } else {
            addRoomLogBtn.style.display = 'none';
        }

        // Forensic staff can update evidence but not add new ones
        if (this.user.role === 'forensic_staff') {
            addEvidenceBtn.style.display = 'none';
            addRoomLogBtn.style.display = 'none';
            addMovementLogBtn.style.display = 'none';
        }
    }

    switchTab(tabName) {
        const wasAlreadyOnTab = this.currentTab === tabName;
        
        // Update active tab
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update active content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        
        if (tabName === 'evidence') {
            document.getElementById('evidence-tab').classList.add('active');
            this.loadEvidence();
        } else if (tabName === 'logs') {
            document.getElementById('logs-tab-content').classList.add('active');
            // Only log if this is a new navigation to logs tab, not if already on it
            this.loadLogs(wasAlreadyOnTab);
        } else if (tabName === 'users') {
            document.getElementById('users-tab-content').classList.add('active');
            this.loadUsers();
        }

        this.currentTab = tabName;
    }

    async loadEvidence() {
        const evidenceList = document.getElementById('evidence-list');
        evidenceList.innerHTML = '<div class="loading">Loading evidence...</div>';

        try {
            const evidence = await this.apiCall('/evidence');
            this.renderEvidence(evidence);
        } catch (error) {
            evidenceList.innerHTML = `<div class="error-message">Failed to load evidence: ${error.message}</div>`;
        }
    }

    renderEvidence(evidence) {
        const evidenceList = document.getElementById('evidence-list');
        
        if (evidence.length === 0) {
            evidenceList.innerHTML = '<div class="empty-state"><h3>No evidence found</h3><p>Start by adding new evidence items.</p></div>';
            return;
        }

        evidenceList.innerHTML = evidence.map(item => `
            <div class="evidence-item" data-evidence-id="${item._id}">
                <div class="evidence-header">
                    <div class="evidence-title">${item.evidence_number} - ${item.description}</div>
                    <div class="evidence-actions">
                        <span class="status-badge status-${item.status}">${item.status.replace('_', ' ')}</span>
                        ${this.getEvidenceActionButtons(item)}
                    </div>
                </div>
                <div class="evidence-meta">
                    <div class="evidence-meta-item">
                        <span class="evidence-meta-label">Case Number</span>
                        <span class="evidence-meta-value">${item.case_number}</span>
                    </div>
                    <div class="evidence-meta-item">
                        <span class="evidence-meta-label">Type</span>
                        <span class="evidence-meta-value">${item.type}</span>
                    </div>
                    <div class="evidence-meta-item">
                        <span class="evidence-meta-label">Collected By</span>
                        <span class="evidence-meta-value">${item.collected_by_name} (${item.collected_by_badge || 'N/A'})</span>
                    </div>
                    <div class="evidence-meta-item">
                        <span class="evidence-meta-label">Date Collected</span>
                        <span class="evidence-meta-value">${new Date(item.date_collected).toLocaleDateString()}</span>
                    </div>
                    ${item.location_found ? `
                    <div class="evidence-meta-item">
                        <span class="evidence-meta-label">Location Found</span>
                        <span class="evidence-meta-value">${item.location_found}</span>
                    </div>
                    ` : ''}
                    ${item.storage_location ? `
                    <div class="evidence-meta-item">
                        <span class="evidence-meta-label">Storage Location</span>
                        <span class="evidence-meta-value">${item.storage_location}</span>
                    </div>
                    ` : ''}
                    ${item.investigating_officer?.name ? `
                    <div class="evidence-meta-item">
                        <span class="evidence-meta-label">Investigating Officer</span>
                        <span class="evidence-meta-value">${item.investigating_officer.name} (${item.investigating_officer.id})</span>
                    </div>
                    ` : ''}
                    ${item.forensic_officer?.name ? `
                    <div class="evidence-meta-item">
                        <span class="evidence-meta-label">Forensic Officer</span>
                        <span class="evidence-meta-value">${item.forensic_officer.name} (${item.forensic_officer.id})</span>
                    </div>
                    ` : ''}
                    ${item.item_count ? `
                    <div class="evidence-meta-item">
                        <span class="evidence-meta-label">Item Count</span>
                        <span class="evidence-meta-value">${item.item_count}</span>
                    </div>
                    ` : ''}
                    ${item.size ? `
                    <div class="evidence-meta-item">
                        <span class="evidence-meta-label">Size</span>
                        <span class="evidence-meta-value">${item.size}</span>
                    </div>
                    ` : ''}
                </div>
                ${item.notes ? `<p><strong>Notes:</strong> ${item.notes}</p>` : ''}
            </div>
        `).join('');

        // Add event listeners for action buttons
        this.setupEvidenceActionListeners();
    }

    getEvidenceActionButtons(item) {
        let buttons = '';
        
        if (this.user.role === 'evidence_room' || this.user.role === 'admin') {
            buttons += `<button class="btn btn-sm btn-secondary room-log-btn" data-evidence-id="${item._id}">Room Log</button>`;
        }
        
        if (this.user.role === 'police' || this.user.role === 'admin') {
            buttons += `<button class="btn btn-sm btn-secondary movement-log-btn" data-evidence-id="${item._id}">Movement</button>`;
        }
        
        if (this.user.role === 'forensic_staff' || this.user.role === 'admin') {
            buttons += `<button class="btn btn-sm btn-secondary forensic-btn" data-evidence-id="${item._id}">Update</button>`;
        }
        
        if (this.user.role === 'admin' || this.user.role === 'evidence_room') {
            buttons += `<button class="btn btn-sm btn-secondary view-logs-btn" data-evidence-id="${item._id}">View Logs</button>`;
        }
        
        return buttons;
    }

    setupEvidenceActionListeners() {
        // Room log buttons
        document.querySelectorAll('.room-log-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.selectedEvidenceId = e.target.dataset.evidenceId;
                this.showEvidenceRoomModal();
            });
        });

        // Movement log buttons
        document.querySelectorAll('.movement-log-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.selectedEvidenceId = e.target.dataset.evidenceId;
                this.showMovementModal();
            });
        });

        // Forensic update buttons
        document.querySelectorAll('.forensic-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.selectedEvidenceId = e.target.dataset.evidenceId;
                this.showForensicUpdateModal();
            });
        });

        // View logs buttons
        document.querySelectorAll('.view-logs-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.viewEvidenceLogs(e.target.dataset.evidenceId);
            });
        });
    }

    showForensicUpdateModal() {
        // This would show a modal for forensic staff to update evidence
        // For now, we'll use a simple prompt
        const notes = prompt('Enter forensic analysis notes:');
        if (notes) {
            this.updateForensicEvidence(notes);
        }
    }

    async updateForensicEvidence(notes) {
        try {
            await this.apiCall(`/evidence/${this.selectedEvidenceId}/forensic`, {
                method: 'PUT',
                body: JSON.stringify({
                    notes,
                    status: 'in_analysis'
                })
            });

            this.loadEvidence();
            this.showNotification('Evidence updated successfully', 'success');
        } catch (error) {
            this.showNotification(`Failed to update evidence: ${error.message}`, 'error');
        }
    }

    async viewEvidenceLogs(evidenceId) {
        try {
            const logs = await this.apiCall(`/evidence/${evidenceId}/access-log`);
            this.showEvidenceLogsModal(logs);
        } catch (error) {
            this.showNotification(`Failed to load logs: ${error.message}`, 'error');
        }
    }

    showEvidenceLogsModal(logs) {
        const modalHtml = `
            <div id="evidence-logs-modal" class="modal active">
                <div class="modal-content" style="max-width: 800px;">
                    <div class="modal-header">
                        <h3>Evidence Access History</h3>
                        <span class="close" onclick="this.closest('.modal').remove()">&times;</span>
                    </div>
                    <div class="modal-body" style="max-height: 500px; overflow-y: auto;">
                        ${logs.length === 0 ? 
                            '<div class="empty-state"><h3>No access logs found</h3></div>' :
                            logs.map(log => `
                                <div class="evidence-log-item">
                                    <div class="log-header">
                                        <div class="log-action-badge ${this.getActionBadgeClass(log.action)}">
                                            ${this.getActionIcon(log.action)} ${this.formatAction(log.action)}
                                        </div>
                                        <div class="log-timestamp">${this.formatTimestamp(log.timestamp)}</div>
                                    </div>
                                    <div class="log-user-info">
                                        <span class="user-name">${log.full_name}</span>
                                        <span class="user-role role-${log.role}">${this.formatRole(log.role)}</span>
                                        ${log.badge_number ? `<span class="badge-number">Badge: ${log.badge_number}</span>` : ''}
                                    </div>
                                    ${log.reason ? `<div class="log-reason"><strong>Reason:</strong> ${log.reason}</div>` : ''}
                                    ${log.source && log.destination ? `
                                        <div class="log-movement">
                                            <strong>Movement:</strong> ${log.source} → ${log.destination}
                                        </div>
                                    ` : ''}
                                    ${log.item_count ? `<div class="log-details"><strong>Item Count:</strong> ${log.item_count}</div>` : ''}
                                    ${log.size ? `<div class="log-details"><strong>Size:</strong> ${log.size}</div>` : ''}
                                </div>
                            `).join('')
                        }
                    </div>
                </div>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', modalHtml);
    }

    async loadLogs(isRefresh = false) {
        const logsList = document.getElementById('logs-list');
        const logsSummary = document.getElementById('logs-summary');
        const logType = document.getElementById('log-type-filter').value;
        const actionFilter = document.getElementById('log-action-filter').value;
        const dateFilter = document.getElementById('log-date-filter').value;
        
        const loadingText = isRefresh ? 'Refreshing logs...' : 'Loading logs...';
        logsList.innerHTML = `<div class="loading">${loadingText}</div>`;
        logsSummary.innerHTML = '';

        try {
            // Use different endpoints for refresh vs initial load
            let endpoint;
            if (isRefresh) {
                endpoint = logType === 'audit' ? '/logs/audit/refresh' : '/logs/evidence-access/refresh';
            } else {
                endpoint = logType === 'audit' ? '/logs/audit' : '/logs/evidence-access';
            }
            
            const params = new URLSearchParams();
            
            if (actionFilter) params.append('action', actionFilter);
            if (dateFilter) {
                params.append('start_date', dateFilter);
                const nextDay = new Date(dateFilter);
                nextDay.setDate(nextDay.getDate() + 1);
                params.append('end_date', nextDay.toISOString().split('T')[0]);
            }
            
            const queryString = params.toString();
            const fullEndpoint = queryString ? `${endpoint}?${queryString}` : endpoint;
            
            const response = await this.apiCall(fullEndpoint);
            this.renderLogs(response.logs);
            this.renderLogsSummary(response.logs, logType);
            
            // Show a subtle notification for refresh actions
            if (isRefresh) {
                this.showNotification('Logs refreshed', 'success');
            }
        } catch (error) {
            logsList.innerHTML = `<div class="error-message">Failed to load logs: ${error.message}</div>`;
        }
    }

    renderLogsSummary(logs, logType) {
        const logsSummary = document.getElementById('logs-summary');
        
        if (logs.length === 0) {
            logsSummary.innerHTML = '';
            return;
        }

        // Count actions
        const actionCounts = {};
        const userCounts = {};
        const todayLogs = logs.filter(log => {
            const logDate = new Date(log.timestamp).toDateString();
            const today = new Date().toDateString();
            return logDate === today;
        });

        logs.forEach(log => {
            actionCounts[log.action] = (actionCounts[log.action] || 0) + 1;
            const userName = log.full_name || 'Unknown';
            userCounts[userName] = (userCounts[userName] || 0) + 1;
        });

        const topActions = Object.entries(actionCounts)
            .sort(([,a], [,b]) => b - a)
            .slice(0, 3);

        const topUsers = Object.entries(userCounts)
            .sort(([,a], [,b]) => b - a)
            .slice(0, 3);

        logsSummary.innerHTML = `
            <div class="logs-summary-container">
                <div class="summary-card">
                    <h4>📊 Summary</h4>
                    <div class="summary-stats">
                        <div class="stat">
                            <span class="stat-number">${logs.length}</span>
                            <span class="stat-label">Total Logs</span>
                        </div>
                        <div class="stat">
                            <span class="stat-number">${todayLogs.length}</span>
                            <span class="stat-label">Today</span>
                        </div>
                        <div class="stat">
                            <span class="stat-number">${Object.keys(userCounts).length}</span>
                            <span class="stat-label">Users</span>
                        </div>
                    </div>
                </div>
                <div class="summary-card">
                    <h4>🔥 Top Actions</h4>
                    <div class="top-items">
                        ${topActions.map(([action, count]) => `
                            <div class="top-item">
                                <span class="item-name">${this.formatAction(action)}</span>
                                <span class="item-count">${count}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
                <div class="summary-card">
                    <h4>👥 Most Active Users</h4>
                    <div class="top-items">
                        ${topUsers.map(([user, count]) => `
                            <div class="top-item">
                                <span class="item-name">${user}</span>
                                <span class="item-count">${count}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    renderLogs(logs) {
        const logsList = document.getElementById('logs-list');
        
        if (logs.length === 0) {
            logsList.innerHTML = '<div class="empty-state"><h3>No logs found</h3></div>';
            return;
        }

        logsList.innerHTML = logs.map(log => `
            <div class="log-item">
                <div class="log-main">
                    <div class="log-header">
                        <div class="log-action-badge ${this.getActionBadgeClass(log.action)}">
                            ${this.getActionIcon(log.action)} ${this.formatAction(log.action)}
                        </div>
                        <div class="log-timestamp">${this.formatTimestamp(log.timestamp)}</div>
                    </div>
                    <div class="log-details">
                        <div class="log-user-info">
                            <span class="user-name">${log.full_name || 'Unknown User'}</span>
                            <span class="user-role role-${log.role}">${this.formatRole(log.role)}</span>
                            ${log.badge_number ? `<span class="badge-number">Badge: ${log.badge_number}</span>` : ''}
                        </div>
                        ${log.evidence_number ? `
                            <div class="log-evidence">
                                <span class="evidence-label">Evidence:</span>
                                <span class="evidence-number">${log.evidence_number}</span>
                                ${log.case_number ? `<span class="case-number">Case: ${log.case_number}</span>` : ''}
                            </div>
                        ` : ''}
                        ${log.details ? `
                            <div class="log-description">${this.formatLogDetails(log.details)}</div>
                        ` : ''}
                    </div>
                </div>
                <div class="log-meta">
                    <div class="log-location">
                        <span class="location-icon">📍</span>
                        <span class="location-text">${this.formatIPAddress(log.ip_address)}</span>
                    </div>
                    ${log.user_agent ? `
                        <div class="log-device" title="${log.user_agent}">
                            <span class="device-icon">${this.getDeviceIcon(log.user_agent)}</span>
                            <div class="device-info">
                                <span class="device-text">${this.formatUserAgent(log.user_agent)}</span>
                                <span class="os-text">${this.detectOperatingSystem(log.user_agent)}</span>
                            </div>
                        </div>
                    ` : ''}
                </div>
            </div>
        `).join('');
    }

    getActionBadgeClass(action) {
        const actionClasses = {
            'login': 'badge-success',
            'logout': 'badge-info',
            'view_evidence_list': 'badge-info',
            'view_evidence': 'badge-info',
            'add_evidence': 'badge-success',
            'update_evidence_status': 'badge-warning',
            'view_audit_logs': 'badge-info',
            'create_user': 'badge-success',
            'update_user': 'badge-warning',
            'deactivate_user': 'badge-danger',
            'change_password': 'badge-warning'
        };
        return actionClasses[action] || 'badge-default';
    }

    getActionIcon(action) {
        const actionIcons = {
            'login': '🔐',
            'logout': '🚪',
            'view_evidence_list': '👁️',
            'view_evidence': '🔍',
            'add_evidence': '➕',
            'update_evidence_status': '✏️',
            'view_audit_logs': '📋',
            'create_user': '👤',
            'update_user': '✏️',
            'deactivate_user': '❌',
            'change_password': '🔑'
        };
        return actionIcons[action] || '📝';
    }

    formatAction(action) {
        return action.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }

    formatRole(role) {
        if (!role) return 'Unknown';
        return role.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }

    formatTimestamp(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diffInMinutes = Math.floor((now - date) / (1000 * 60));
        
        if (diffInMinutes < 1) {
            return 'Just now';
        } else if (diffInMinutes < 60) {
            return `${diffInMinutes} minute${diffInMinutes > 1 ? 's' : ''} ago`;
        } else if (diffInMinutes < 1440) {
            const hours = Math.floor(diffInMinutes / 60);
            return `${hours} hour${hours > 1 ? 's' : ''} ago`;
        } else {
            return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        }
    }

    formatIPAddress(ip) {
        if (!ip) return 'Unknown Location';
        if (ip === '::1' || ip === '127.0.0.1') {
            return 'Local System';
        }
        if (ip.startsWith('192.168.') || ip.startsWith('10.') || ip.startsWith('172.')) {
            return 'Internal Network';
        }
        return `External (${ip})`;
    }

    formatUserAgent(userAgent) {
        if (!userAgent) return 'Unknown Device';
        
        const browserInfo = this.detectBrowser(userAgent);
        return browserInfo.name + (browserInfo.version ? ` ${browserInfo.version}` : '');
    }

    detectBrowser(userAgent) {
        const ua = userAgent.toLowerCase();
        
        // Brave Browser (check first as it includes Chrome in UA)
        if (ua.includes('brave')) {
            return { name: 'Brave Browser', version: this.extractVersion(userAgent, 'Brave/') };
        }
        
        // Microsoft Edge (new Chromium-based)
        if (ua.includes('edg/')) {
            return { name: 'Microsoft Edge', version: this.extractVersion(userAgent, 'Edg/') };
        }
        
        // Opera
        if (ua.includes('opr/') || ua.includes('opera')) {
            const version = this.extractVersion(userAgent, 'OPR/') || this.extractVersion(userAgent, 'Opera/');
            return { name: 'Opera Browser', version };
        }
        
        // Vivaldi
        if (ua.includes('vivaldi')) {
            return { name: 'Vivaldi Browser', version: this.extractVersion(userAgent, 'Vivaldi/') };
        }
        
        // Arc Browser
        if (ua.includes('arc/')) {
            return { name: 'Arc Browser', version: this.extractVersion(userAgent, 'Arc/') };
        }
        
        // Yandex Browser
        if (ua.includes('yabrowser')) {
            return { name: 'Yandex Browser', version: this.extractVersion(userAgent, 'YaBrowser/') };
        }
        
        // Samsung Browser
        if (ua.includes('samsungbrowser')) {
            return { name: 'Samsung Browser', version: this.extractVersion(userAgent, 'SamsungBrowser/') };
        }
        
        // Firefox
        if (ua.includes('firefox')) {
            return { name: 'Firefox Browser', version: this.extractVersion(userAgent, 'Firefox/') };
        }
        
        // Safari (check before Chrome as some versions include Chrome in UA)
        if (ua.includes('safari') && !ua.includes('chrome')) {
            const version = this.extractVersion(userAgent, 'Version/');
            return { name: 'Safari Browser', version };
        }
        
        // Chrome (check last among desktop browsers)
        if (ua.includes('chrome')) {
            return { name: 'Chrome Browser', version: this.extractVersion(userAgent, 'Chrome/') };
        }
        
        // Mobile specific browsers
        if (ua.includes('mobile')) {
            if (ua.includes('iphone')) return { name: 'iPhone Safari', version: null };
            if (ua.includes('android')) return { name: 'Android Browser', version: null };
            return { name: 'Mobile Browser', version: null };
        }
        
        // Tablet specific
        if (ua.includes('ipad')) {
            return { name: 'iPad Safari', version: null };
        }
        
        // Internet Explorer (legacy)
        if (ua.includes('msie') || ua.includes('trident')) {
            return { name: 'Internet Explorer', version: this.extractVersion(userAgent, 'MSIE ') };
        }
        
        return { name: 'Unknown Browser', version: null };
    }

    extractVersion(userAgent, pattern) {
        const regex = new RegExp(pattern + '([\\d\\.]+)');
        const match = userAgent.match(regex);
        return match ? match[1].split('.')[0] : null; // Return major version only
    }

    detectOperatingSystem(userAgent) {
        const ua = userAgent.toLowerCase();
        
        // Mobile OS
        if (ua.includes('iphone') || ua.includes('ipad')) {
            const version = this.extractVersion(userAgent, 'OS ');
            return version ? `iOS ${version}` : 'iOS';
        }
        if (ua.includes('android')) {
            const version = this.extractVersion(userAgent, 'Android ');
            return version ? `Android ${version}` : 'Android';
        }
        
        // Desktop OS
        if (ua.includes('windows nt')) {
            const version = this.extractVersion(userAgent, 'Windows NT ');
            const windowsVersions = {
                '10.0': 'Windows 10/11',
                '6.3': 'Windows 8.1',
                '6.2': 'Windows 8',
                '6.1': 'Windows 7'
            };
            return windowsVersions[version] || 'Windows';
        }
        if (ua.includes('mac os x') || ua.includes('macos')) {
            return 'macOS';
        }
        if (ua.includes('linux')) {
            if (ua.includes('ubuntu')) return 'Ubuntu Linux';
            if (ua.includes('fedora')) return 'Fedora Linux';
            return 'Linux';
        }
        
        return 'Unknown OS';
    }

    getDeviceIcon(userAgent) {
        if (!userAgent) return '💻';
        
        const ua = userAgent.toLowerCase();
        
        // Mobile devices first
        if (ua.includes('iphone')) return '📱';
        if (ua.includes('ipad')) return '📱';
        if (ua.includes('android') && ua.includes('mobile')) return '📱';
        if (ua.includes('android')) return '📱'; // Android tablets
        
        // Desktop browsers with specific icons
        if (ua.includes('brave')) return '🦁'; // Lion for Brave
        if (ua.includes('firefox')) return '🦊'; // Fox for Firefox
        if (ua.includes('safari') && !ua.includes('chrome')) return '🧭'; // Compass for Safari
        if (ua.includes('edg/')) return '🌊'; // Wave for Edge
        if (ua.includes('opr/') || ua.includes('opera')) return '🎭'; // Theater mask for Opera
        if (ua.includes('vivaldi')) return '🎨'; // Art palette for Vivaldi
        if (ua.includes('arc/')) return '🌈'; // Rainbow for Arc
        if (ua.includes('yabrowser')) return '🔍'; // Search for Yandex
        if (ua.includes('samsungbrowser')) return '📱'; // Phone for Samsung
        if (ua.includes('chrome')) return '🌐'; // Globe for Chrome
        
        return '💻'; // Default desktop
    }

    formatLogDetails(details) {
        if (typeof details === 'string') {
            try {
                const parsed = JSON.parse(details);
                if (parsed.method && parsed.url) {
                    return `${parsed.method} request to ${parsed.url}`;
                }
            } catch (e) {
                return details;
            }
        }
        return 'System activity';
    }

    async loadUsers() {
        const usersList = document.getElementById('users-list');
        usersList.innerHTML = '<div class="loading">Loading users...</div>';

        try {
            const users = await this.apiCall('/users');
            this.renderUsers(users);
        } catch (error) {
            usersList.innerHTML = `<div class="error-message">Failed to load users: ${error.message}</div>`;
        }
    }

    renderUsers(users) {
        const usersList = document.getElementById('users-list');
        
        if (users.length === 0) {
            usersList.innerHTML = '<div class="empty-state"><h3>No users found</h3></div>';
            return;
        }

        usersList.innerHTML = users.map(user => `
            <div class="user-item">
                <div class="user-info">
                    <h3>${user.full_name}</h3>
                    <div class="user-details">
                        <span>@${user.username}</span>
                        <span>${user.email || 'No email'}</span>
                        <span class="role-badge">${user.role.replace('_', ' ')}</span>
                        <span>${user.badge_number || 'No badge'}</span>
                        <span>${user.department || 'No department'}</span>
                        <span>${user.is_active ? 'Active' : 'Inactive'}</span>
                    </div>
                </div>
                <div class="user-actions">
                    ${!user.is_active ? 
                        `<button class="btn btn-primary" onclick="app.toggleUserStatus(${user.id}, true)">Activate</button>` :
                        `<button class="btn btn-danger" onclick="app.toggleUserStatus(${user.id}, false)">Deactivate</button>`
                    }
                </div>
            </div>
        `).join('');
    }

    showAddEvidenceModal() {
        document.getElementById('add-evidence-modal').classList.add('active');
        // Set current date/time as default
        const now = new Date();
        now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
        document.getElementById('date-collected').value = now.toISOString().slice(0, 16);
    }

    showAddUserModal() {
        document.getElementById('add-user-modal').classList.add('active');
    }

    closeModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.remove('active');
        });
        // Reset forms
        document.getElementById('add-evidence-form').reset();
        document.getElementById('add-user-form').reset();
        document.getElementById('evidence-room-form').reset();
        document.getElementById('movement-form').reset();
        document.getElementById('search-evidence-form').reset();
        
        // Clear selected evidence ID
        this.selectedEvidenceId = null;
    }

    async handleAddEvidence() {
        const formData = {
            case_number: document.getElementById('case-number').value,
            evidence_number: document.getElementById('evidence-number').value,
            description: document.getElementById('description').value,
            type: document.getElementById('evidence-type').value,
            location_found: document.getElementById('location-found').value,
            date_collected: document.getElementById('date-collected').value,
            item_count: document.getElementById('item-count').value,
            size: document.getElementById('size').value,
            investigating_officer: {
                name: document.getElementById('investigating-officer-name').value,
                id: document.getElementById('investigating-officer-id').value
            },
            forensic_officer: {
                name: document.getElementById('forensic-officer-name').value,
                id: document.getElementById('forensic-officer-id').value
            },
            notes: document.getElementById('notes').value
        };

        try {
            await this.apiCall('/evidence', {
                method: 'POST',
                body: JSON.stringify(formData)
            });

            this.closeModals();
            this.loadEvidence();
            this.showNotification('Evidence added successfully', 'success');
        } catch (error) {
            this.showNotification(`Failed to add evidence: ${error.message}`, 'error');
        }
    }

    showSearchEvidenceModal() {
        document.getElementById('search-evidence-modal').classList.add('active');
    }

    showEvidenceRoomModal() {
        document.getElementById('evidence-room-modal').classList.add('active');
    }

    showMovementModal() {
        document.getElementById('movement-modal').classList.add('active');
    }

    async handleSearchEvidence() {
        const evidenceId = document.getElementById('search-evidence-id').value;

        try {
            const evidence = await this.apiCall(`/evidence/search/${evidenceId}`);
            this.closeModals();
            this.displaySearchResult(evidence);
        } catch (error) {
            this.showNotification(`Evidence not found: ${error.message}`, 'error');
        }
    }

    async handleEvidenceRoomLog() {
        if (!this.selectedEvidenceId) {
            this.showNotification('Please select an evidence item first', 'error');
            return;
        }

        const formData = {
            action: document.getElementById('room-action').value,
            item_count: document.getElementById('room-item-count').value,
            size: document.getElementById('room-size').value,
            storage_location: document.getElementById('room-storage-location').value,
            officer_taking: {
                name: document.getElementById('officer-taking-name').value,
                id: document.getElementById('officer-taking-id').value
            },
            evidence_room_officer: {
                name: document.getElementById('evidence-room-officer-name').value,
                id: document.getElementById('evidence-room-officer-id').value
            },
            reason: document.getElementById('room-reason').value
        };

        try {
            await this.apiCall(`/evidence/${this.selectedEvidenceId}/room-log`, {
                method: 'POST',
                body: JSON.stringify(formData)
            });

            this.closeModals();
            this.loadEvidence();
            this.showNotification('Evidence room log added successfully', 'success');
        } catch (error) {
            this.showNotification(`Failed to add room log: ${error.message}`, 'error');
        }
    }

    async handleMovementLog() {
        if (!this.selectedEvidenceId) {
            this.showNotification('Please select an evidence item first', 'error');
            return;
        }

        const formData = {
            source: document.getElementById('movement-source').value,
            destination: document.getElementById('movement-destination').value,
            item_count: document.getElementById('movement-item-count').value,
            size: document.getElementById('movement-size').value,
            assigned_officer: {
                name: document.getElementById('assigned-officer-name').value,
                id: document.getElementById('assigned-officer-id').value
            },
            reason: document.getElementById('movement-reason').value
        };

        try {
            await this.apiCall(`/evidence/${this.selectedEvidenceId}/movement-log`, {
                method: 'POST',
                body: JSON.stringify(formData)
            });

            this.closeModals();
            this.loadEvidence();
            this.showNotification('Movement log added successfully', 'success');
        } catch (error) {
            this.showNotification(`Failed to add movement log: ${error.message}`, 'error');
        }
    }

    async verifyBlockchain() {
        try {
            const result = await this.apiCall('/evidence/blockchain/verify');
            
            let message = `Blockchain Status: ${result.integrity_status}\n`;
            message += `Total Blocks: ${result.total_blocks}\n`;
            
            if (result.broken_links.length > 0) {
                message += `\nBroken Links Found:\n`;
                result.broken_links.forEach(link => {
                    message += `- Evidence ${link.evidence_number} (Block ${link.block_number})\n`;
                });
            }
            
            alert(message);
        } catch (error) {
            this.showNotification(`Failed to verify blockchain: ${error.message}`, 'error');
        }
    }

    displaySearchResult(evidence) {
        // Create a modal or update the evidence list to show the search result
        const searchResultHtml = `
            <div class="evidence-item search-result">
                <div class="evidence-header">
                    <div class="evidence-title">${evidence.evidence_number} - ${evidence.description}</div>
                    <span class="status-badge status-${evidence.status}">${evidence.status.replace('_', ' ')}</span>
                </div>
                <div class="evidence-meta">
                    <div class="evidence-meta-item">
                        <span class="evidence-meta-label">Case Number</span>
                        <span class="evidence-meta-value">${evidence.case_number}</span>
                    </div>
                    <div class="evidence-meta-item">
                        <span class="evidence-meta-label">Type</span>
                        <span class="evidence-meta-value">${evidence.type}</span>
                    </div>
                    <div class="evidence-meta-item">
                        <span class="evidence-meta-label">Collected By</span>
                        <span class="evidence-meta-value">${evidence.collected_by_name} (${evidence.collected_by_badge || 'N/A'})</span>
                    </div>
                    <div class="evidence-meta-item">
                        <span class="evidence-meta-label">Date Collected</span>
                        <span class="evidence-meta-value">${new Date(evidence.date_collected).toLocaleDateString()}</span>
                    </div>
                    ${evidence.investigating_officer?.name ? `
                    <div class="evidence-meta-item">
                        <span class="evidence-meta-label">Investigating Officer</span>
                        <span class="evidence-meta-value">${evidence.investigating_officer.name} (${evidence.investigating_officer.id})</span>
                    </div>
                    ` : ''}
                    ${evidence.forensic_officer?.name ? `
                    <div class="evidence-meta-item">
                        <span class="evidence-meta-label">Forensic Officer</span>
                        <span class="evidence-meta-value">${evidence.forensic_officer.name} (${evidence.forensic_officer.id})</span>
                    </div>
                    ` : ''}
                </div>
                ${evidence.notes ? `<p><strong>Notes:</strong> ${evidence.notes}</p>` : ''}
            </div>
        `;
        
        // Insert at the top of the evidence list
        const evidenceList = document.getElementById('evidence-list');
        evidenceList.insertAdjacentHTML('afterbegin', searchResultHtml);
        
        // Scroll to the result
        document.querySelector('.search-result').scrollIntoView({ behavior: 'smooth' });
        
        this.showNotification('Evidence found and displayed', 'success');
    }

    async handleAddUser() {
        const formData = {
            username: document.getElementById('new-username').value,
            email: document.getElementById('new-email').value,
            password: document.getElementById('new-password').value,
            role: document.getElementById('new-role').value,
            full_name: document.getElementById('new-full-name').value,
            badge_number: document.getElementById('new-badge-number').value,
            department: document.getElementById('new-department').value
        };

        try {
            await this.apiCall('/users', {
                method: 'POST',
                body: JSON.stringify(formData)
            });

            this.closeModals();
            this.loadUsers();
            this.showNotification('User added successfully', 'success');
        } catch (error) {
            this.showNotification(`Failed to add user: ${error.message}`, 'error');
        }
    }

    async toggleUserStatus(userId, isActive) {
        try {
            if (isActive) {
                await this.apiCall(`/users/${userId}`, {
                    method: 'PUT',
                    body: JSON.stringify({ is_active: true })
                });
            } else {
                await this.apiCall(`/users/${userId}`, {
                    method: 'DELETE'
                });
            }

            this.loadUsers();
            this.showNotification(`User ${isActive ? 'activated' : 'deactivated'} successfully`, 'success');
        } catch (error) {
            this.showNotification(`Failed to update user: ${error.message}`, 'error');
        }
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        // Add styles
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 1rem 1.5rem;
            border-radius: 4px;
            color: white;
            font-weight: 500;
            z-index: 1001;
            animation: slideIn 0.3s ease-out;
            background-color: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
        `;

        document.body.appendChild(notification);

        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease-in';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }

    // Debug method to test browser detection
    testBrowserDetection() {
        const userAgent = navigator.userAgent;
        const browserInfo = this.detectBrowser(userAgent);
        const os = this.detectOperatingSystem(userAgent);
        const icon = this.getDeviceIcon(userAgent);
        
        console.log('Browser Detection Test:');
        console.log('User Agent:', userAgent);
        console.log('Detected Browser:', browserInfo.name, browserInfo.version);
        console.log('Operating System:', os);
        console.log('Icon:', icon);
        
        this.showNotification(`Detected: ${icon} ${browserInfo.name} on ${os}`, 'info');
    }
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style);

// Initialize app
const app = new EvidenceProtectionApp();