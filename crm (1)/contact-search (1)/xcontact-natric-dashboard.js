(function() {
  'use strict';
  const TARGET_ID = "custom-call-metrics";
  let isInitialized = false;
  let allUsers = [];
  let currentLocation = null;
  let currentUser = null;
  let currentCompany = null;

  async function init() {
    if (isInitialized) return;
    
    const injected = injectCards();
    if (injected) {
      setTimeout(async () => {
        await loadResources();
        isInitialized = true;
      }, 500);
    }
  }

  function isCorrectPage() {
    return document.getElementById("location-dashboard-header") !== null;
  }

  function injectCards() {
    if (document.getElementById(TARGET_ID)) return true;
    if (!isCorrectPage()) return false;
    
    const target = document.getElementById("location-dashboard-header");
    if (!target) return false;
    
    const cardsHTML = `
<style>
#custom-call-metrics {
    display: flex;
    flex-direction: column-reverse;
}
#custom-call-metrics > .card-header {
    display: flex !important;
    justify-content: space-between !important;
    flex-direction: row-reverse !important;
    align-items: center !important;
    padding: 15px 20px !important;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
    color: white !important;
    border-radius: 8px 8px 0 0 !important;
}
#custom-call-metrics > .card-header > div {
    display: flex !important;
    justify-content: flex-start !important;
    width: auto !important;
    align-items: center !important;
}
#custom-call-metrics .card-header h2 {
    color: black !important;
    font-weight: 700 !important;
    font-size: 1.5rem !important;
    margin: 0 !important;
    text-shadow: 0 1px 2px rgba(0,0,0,0.2) !important;
}
#custom-user-dropdown-btn, #custom-date-btn {
    padding: 5px 10px !important;
    height: 32px !important;
    font-size: 13px !important;
    border-radius: 4px !important;
    border: 1px solid #d1d5db !important;
    background: white !important;
    color: #374151 !important;
    cursor: pointer !important;
    transition: all 0.2s ease !important;
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
}
#custom-user-dropdown-btn:hover, #custom-date-btn:hover {
    border-color: #9ca3af !important;
    box-shadow: 0 1px 3px rgba(0,0,0,0.1) !important;
}
.custom-dropdown-menu, .custom-datepicker-dropdown {
    box-shadow: 0 10px 25px rgba(0,0,0,0.15) !important;
    border: none !important;
    border-radius: 6px !important;
    overflow: hidden !important;
}
.custom-dropdown-menu {
    max-height: 350px !important;
    width: 250px !important;
}
.custom-datepicker-dropdown {
    width: 320px !important;
}
.user-checkbox:checked {
    accent-color: #667eea !important;
}
#custom-fetch-btn {
    padding: 5px 15px !important;
    height: 32px !important;
    font-size: 13px !important;
    font-weight: 600 !important;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
    border: none !important;
    border-radius: 4px !important;
    color: white !important;
    cursor: pointer !important;
    transition: all 0.2s ease !important;
}
#custom-fetch-btn:hover {
    transform: translateY(-1px) !important;
    box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4) !important;
}
.table {
    margin-bottom: 0 !important;
}
.table td {
    padding: 10px 8px !important;
    border-top: 1px solid #f1f5f9 !important;
    font-size: 13px !important;
}
.table tr:hover {
    background-color: #f8fafc !important;
}
.going-up i {
    color: #10b981 !important;
}
.going-down i {
    color: #ef4444 !important;
}
.custom-controls {
    display: flex !important;
    align-items: center !important;
    gap: 10px !important;
}
@media (max-width: 768px) {
    .custom-controls {
        flex-wrap: wrap !important;
    }
    #custom-user-dropdown-btn, #custom-date-btn, #custom-fetch-btn {
        width: 100% !important;
        margin-bottom: 8px !important;
    }
}
</style>

<div id="${TARGET_ID}">
  <!-- Efficiency Card -->
  <div class="row" style="margin-bottom: 20px;">
    <div class="col-lg-4 col-md-6 mb-3">
      <div class="card" style="border: none; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.08);">
        <div class="card-header pr-6" style="color: black; border-radius: 10px 10px 0 0; padding: 15px;">
          <div class="d-flex align-items-center">
            <h2 class="mb-0 mr-2" style="font-size: 1.3rem; font-weight: 600; color: black;">Efficiency</h2>
            <span class="input-group-addon" title="Stats are based on Date Added" aria-label="Stats are based on Date Added">
              <i class="fas fa-question-circle" style="color: rgba(0, 0, 0, 0.8);"></i>
            </span>
          </div>
        </div>
        <div class="card-body" style="padding: 20px;">
          <table class="table">
            <tbody>
              <tr><td>Total Sale Value</td><td id="efficiency-sales">$0</td><td id="efficiency-sales-perc"><i class="fas fa-arrow-up text-success"></i> 0%</td></tr>
              <tr><td>Average Sales Duration</td><td id="efficiency-duration">0s</td><td id="efficiency-duration-perc"><i class="fas fa-arrow-up text-success"></i> 0%</td></tr>
              <tr><td>Sales Velocity</td><td id="efficiency-velocity">$0m</td><td id="efficiency-velocity-perc"><i class="fas fa-arrow-up text-success"></i> 0%</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>

  <!-- Call Metrics Card -->
  <div class="card" style="border: none; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.08); margin-top: 10px;">
    <div class="flex-wrap pr-6 card-header d-flex justify-content-between">
      <div class="justify-between items-center w-full d-flex">
        <h2 class="mr-0" style="font-weight: 600; color: black; font-size: 1.5rem;">Call Analytics</h2>
      </div>
      <div class="custom-controls">
        <div style="position: relative;">
          <label for="custom-selectUser" class="sr-only">Select a user</label>
          <select multiple class="form-control" id="custom-selectUser" style="display: none;"></select>
          <div class="custom-dropdown" style="position: relative;">
            <button type="button" class="btn btn-light dropdown-toggle" id="custom-user-dropdown-btn" style="width: 180px;">
              <span class="dropdown-text" style="display: inline-block; width: 120px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">Select Users</span>
              <span class="float-right" style="float: right; font-size: 10px;">▼</span>
            </button>
            <div class="custom-dropdown-menu" style="display: none; position: absolute; background: white; border-radius: 6px; padding: 12px; z-index: 1000; max-height: 350px; overflow-y: auto; width: 250px;">
              <div style="margin-bottom: 12px; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px; display: flex; justify-content: space-between;">
                <button type="button" class="btn btn-sm btn-link" id="custom-select-all" style="padding: 3px 10px; font-size: 12px; color: #667eea;">Select All</button>
                <button type="button" class="btn btn-sm btn-link" id="custom-deselect-all" style="padding: 3px 10px; font-size: 12px; color: #667eea;">Deselect All</button>
              </div>
              <div id="custom-user-options"></div>
            </div>
          </div>
        </div>
        
        <div style="position: relative;">
          <button type="button" class="btn btn-light" id="custom-date-btn" style="width: 180px;">
            <i class="icon icon-calendar" style="margin-right: 6px; color: #6b7280;"></i>
            <span id="custom-date-text" style="display: inline-block; width: 120px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">Last 30 Days</span>
            <span class="float-right" style="float: right; font-size: 10px;">▼</span>
          </button>
          <div class="custom-datepicker-dropdown" style="display: none; position: absolute; background: white; border-radius: 6px; padding: 15px; z-index: 1000; width: 300px; margin-top: 8px;">
            <div style="margin-bottom: 12px;">
              <label style="display: block; margin-bottom: 6px; font-weight: 500; color: #374151; font-size: 13px;">Start Date</label>
              <input type="date" id="custom-start-date" class="form-control" style="width: 100%; padding: 6px 10px; border: 1px solid #d1d5db; border-radius: 4px; font-size: 13px;">
            </div>
            <div style="margin-bottom: 15px;">
              <label style="display: block; margin-bottom: 6px; font-weight: 500; color: #374151; font-size: 13px;">End Date</label>
              <input type="date" id="custom-end-date" class="form-control" style="width: 100%; padding: 6px 10px; border: 1px solid #d1d5db; border-radius: 4px; font-size: 13px;">
            </div>
            <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px;">
              <button type="button" class="btn btn-sm btn-outline-secondary" data-range="today" style="padding: 4px 10px; font-size: 12px; border: 1px solid #d1d5db; color: #6b7280;">Today</button>
              <button type="button" class="btn btn-sm btn-outline-secondary" data-range="yesterday" style="padding: 4px 10px; font-size: 12px; border: 1px solid #d1d5db; color: #6b7280;">Yesterday</button>
              <button type="button" class="btn btn-sm btn-outline-secondary" data-range="last7" style="padding: 4px 10px; font-size: 12px; border: 1px solid #d1d5db; color: #6b7280;">Last 7 days</button>
              <button type="button" class="btn btn-sm btn-outline-secondary" data-range="last30" style="padding: 4px 10px; font-size: 12px; border: 1px solid #d1d5db; color: #6b7280;">Last 30 days</button>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <button type="button" class="btn btn-sm btn-secondary" id="custom-date-cancel" style="padding: 6px 16px; font-size: 12px; background: #9ca3af; border: none;">Cancel</button>
              <button type="button" class="btn btn-sm btn-primary" id="custom-date-apply" style="padding: 6px 16px; font-size: 12px; background: #667eea; border: none;">Apply</button>
            </div>
          </div>
        </div>
        
        <div>
          <button type="button" class="btn btn-primary" id="custom-fetch-btn">Fetch Data</button>
        </div>
      </div>
    </div>
    <div class="card-body" style="padding: 20px;">
      <div class="mr-1 mb-3 row justify-content-end">
        <div class="mt-2 total-stats" style="background: #f8fafc; padding: 15px; border-radius: 8px; margin-right: 20px; border: 1px solid #e5e7eb;">
          <span class="h5" style="font-weight: 600; color: #374151;">Total calls</span>
          <span class="px-3 h5" id="total-calls-count" style="font-weight: 700; color: #1f2937;">0</span>
          <span class="h5" id="total-calls-percentage">
            <span class="going-up">
              <i class="fas fa-arrow-up text-success"></i> 0%
            </span>
          </span>
        </div>
        <div class="mt-2 ml-5 total-stats" style="background: #f8fafc; padding: 15px; border-radius: 8px; border: 1px solid #e5e7eb;">
          <span class="h5" style="font-weight: 600; color: #374151;">Total Call Time</span>
          <span class="px-3 h5" id="total-call-duration" style="font-weight: 700; color: #1f2937;">0s</span>
          <span class="h5" id="total-call-duration-percentage">
            <span class="going-up">
              <i class="fas fa-arrow-up text-success"></i> 0%
            </span>
          </span>
        </div>
      </div>
      <div class="row">
        <div class="mt-2 col-md-6 col-lg-3">
          <h5 style="color: #1f2937; border-bottom: 2px solid #3b82f6; padding-bottom: 10px; margin-bottom: 15px;">Automation Calls</h5>
          <table class="table">
            <tbody>
              <tr><td>Total calls</td><td id="campaign-total-calls">0</td><td id="campaign-total-calls-perc">0%</td></tr>
              <tr><td>Answered</td><td id="lead-answered">0</td><td id="lead-answered-perc">0%</td></tr>
              <tr><td>Agent Missed</td><td id="agent-missed">0</td><td id="agent-missed-perc">0%</td></tr>
              <tr><td>Lead Missed</td><td id="lead-missed">0</td><td id="lead-missed-perc">0%</td></tr>
              <tr><td>Failed</td><td id="campaign-failed">0</td><td id="campaign-failed-perc">0%</td></tr>
              <tr><td>Avg. Duration</td><td id="campaign-duration">0s</td><td id="campaign-duration-perc">0%</td></tr>
            </tbody>
          </table>
        </div>
        <div class="mt-2 col-md-6 col-lg-3">
          <h5 style="color: #1f2937; border-bottom: 2px solid #10b981; padding-bottom: 10px; margin-bottom: 15px;">Manual Calls</h5>
          <table class="table">
            <tbody>
              <tr><td>Total calls</td><td id="manual-total">0</td><td id="manual-total-perc">0%</td></tr>
              <tr><td>Answered</td><td id="manual-answered">0</td><td id="manual-answered-perc">0%</td></tr>
              <tr><td>Missed</td><td id="manual-missed">0</td><td id="manual-missed-perc">0%</td></tr>
              <tr><td>Failed</td><td id="manual-failed">0</td><td id="manual-failed-perc">0%</td></tr>
              <tr><td>Avg. Duration</td><td id="manual-duration">0s</td><td id="manual-duration-perc">0%</td></tr>
            </tbody>
          </table>
        </div>
        <div class="mt-2 col-md-6 col-lg-3">
          <h5 style="color: #1f2937; border-bottom: 2px solid #ef4444; padding-bottom: 10px; margin-bottom: 15px;">Dialer Calls</h5>
          <table class="table">
            <tbody>
              <tr><td>Total calls</td><td id="dialer-total">0</td><td id="dialer-total-perc">0%</td></tr>
              <tr><td>Answered</td><td id="dialer-answered">0</td><td id="dialer-answered-perc">0%</td></tr>
              <tr><td>Missed</td><td id="dialer-missed">0</td><td id="dialer-missed-perc">0%</td></tr>
              <tr><td>Failed</td><td id="dialer-failed">0</td><td id="dialer-failed-perc">0%</td></tr>
              <tr><td>Avg. Duration</td><td id="dialer-duration">0s</td><td id="dialer-duration-perc">0%</td></tr>
            </tbody>
          </table>
        </div>
        <div class="mt-2 col-md-6 col-lg-3">
          <h5 style="color: #1f2937; border-bottom: 2px solid #f59e0b; padding-bottom: 10px; margin-bottom: 15px;">Incoming Calls</h5>
          <table class="table">
            <tbody>
              <tr><td>Total calls</td><td id="inbound-total">0</td><td id="inbound-total-perc">0%</td></tr>
              <tr><td>Answered</td><td id="inbound-answered">0</td><td id="inbound-answered-perc">0%</td></tr>
              <tr><td>Missed</td><td id="inbound-missed">0</td><td id="inbound-missed-perc">0%</td></tr>
              <tr><td>Failed</td><td id="inbound-failed">0</td><td id="inbound-failed-perc">0%</td></tr>
              <tr><td>Avg. Duration</td><td id="inbound-duration">0s</td><td id="inbound-duration-perc">0%</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</div>`;
    
    const wrapper = document.createElement("div");
    wrapper.innerHTML = cardsHTML;
    target.parentNode.insertBefore(wrapper, target.nextSibling);
    return true;
  }

  async function loadResources() {
    try {
      currentLocation = await AppUtils.Utilities.getCurrentLocation();
      currentCompany = await AppUtils.Utilities.getCompany();
      currentUser = await AppUtils.Utilities.getCurrentUser();
      
      await loadAllUsers();
      setupUserDropdown();
      setupDatePicker();
      setupEventListeners();
      await fetchData();
      
    } catch (error) {}
  }

  async function loadAllUsers() {
    try {
      const response = await rest_api_call(
        `users/search?companyId=${currentCompany.id}&locationId=${currentLocation.id}&limit=100`,
        'get'
      );
      allUsers = response.users || [];
    } catch (error) {}
  }

  function setupUserDropdown() {
    const userOptionsContainer = document.getElementById('custom-user-options');
    const dropdownBtn = document.getElementById('custom-user-dropdown-btn');
    const dropdownText = dropdownBtn.querySelector('.dropdown-text');
    const dropdownMenu = dropdownBtn.parentElement.querySelector('.custom-dropdown-menu');
    
    if (!userOptionsContainer || !dropdownBtn) return;
    
    userOptionsContainer.innerHTML = '';
    
    allUsers.forEach(user => {
      const userDiv = document.createElement('div');
      userDiv.style.marginBottom = '5px';
      userDiv.innerHTML = `
        <label style="display: flex; align-items: center; cursor: pointer; margin: 0; padding: 4px 2px; border-radius: 3px;">
          <input type="checkbox" value="${user.id}" class="user-checkbox" 
            ${user.id === currentUser?.id ? 'checked' : ''}
            style="margin-right: 8px;">
          <span style="font-size: 13px; color: #374151;">${user.firstName} ${user.lastName}</span>
        </label>
      `;
      userOptionsContainer.appendChild(userDiv);
    });
    
    function updateSelectedDisplay() {
      const checkboxes = document.querySelectorAll('.user-checkbox:checked');
      if (checkboxes.length === 0) {
        dropdownText.textContent = 'Select Users';
      } else if (checkboxes.length === 1) {
        const selectedUser = allUsers.find(u => u.id === checkboxes[0].value);
        dropdownText.textContent = `${selectedUser.firstName} ${selectedUser.lastName}`;
      } else {
        dropdownText.textContent = `${checkboxes.length} users selected`;
      }
    }
    
    updateSelectedDisplay();
    
    dropdownBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      dropdownMenu.style.display = dropdownMenu.style.display === 'block' ? 'none' : 'block';
    });
    
    document.getElementById('custom-select-all')?.addEventListener('click', function() {
      document.querySelectorAll('.user-checkbox').forEach(checkbox => checkbox.checked = true);
      updateSelectedDisplay();
    });
    
    document.getElementById('custom-deselect-all')?.addEventListener('click', function() {
      document.querySelectorAll('.user-checkbox').forEach(checkbox => checkbox.checked = false);
      updateSelectedDisplay();
    });
    
    userOptionsContainer.addEventListener('change', updateSelectedDisplay);
    
    document.addEventListener('click', function(e) {
      if (!dropdownMenu.contains(e.target) && e.target !== dropdownBtn) {
        dropdownMenu.style.display = 'none';
      }
    });
  }

  function setupDatePicker() {
    const dateBtn = document.getElementById('custom-date-btn');
    const dateText = document.getElementById('custom-date-text');
    const datePicker = document.querySelector('.custom-datepicker-dropdown');
    const startDateInput = document.getElementById('custom-start-date');
    const endDateInput = document.getElementById('custom-end-date');
    
    if (!dateBtn || !datePicker) return;
    
    const today = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(today.getDate() - 30);
    
    function formatDateForDisplay(date) {
      return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    }
    
    dateText.textContent = `${formatDateForDisplay(thirtyDaysAgo)} - ${formatDateForDisplay(today)}`;
    startDateInput.valueAsDate = thirtyDaysAgo;
    endDateInput.valueAsDate = today;
    dateBtn.dataset.startDate = thirtyDaysAgo.toISOString();
    dateBtn.dataset.endDate = today.toISOString();
    
    dateBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      datePicker.style.display = datePicker.style.display === 'block' ? 'none' : 'block';
    });
    
    datePicker.querySelectorAll('[data-range]').forEach(button => {
      button.addEventListener('click', function() {
        const range = this.dataset.range;
        const end = new Date();
        let start = new Date();
        
        switch(range) {
          case 'today': end.setDate(start.getDate()); break;
          case 'yesterday': start.setDate(end.getDate() - 1); end.setDate(end.getDate() - 1); break;
          case 'last7': start.setDate(end.getDate() - 7); break;
          case 'last30': start.setDate(end.getDate() - 30); break;
        }
        
        startDateInput.valueAsDate = start;
        endDateInput.valueAsDate = end;
      });
    });
    
    document.getElementById('custom-date-apply').addEventListener('click', function() {
      const startDate = startDateInput.valueAsDate;
      const endDate = endDateInput.valueAsDate;
      
      if (!startDate || !endDate) return;
      
      dateText.textContent = `${formatDateForDisplay(startDate)} - ${formatDateForDisplay(endDate)}`;
      dateBtn.dataset.startDate = startDate.toISOString();
      dateBtn.dataset.endDate = endDate.toISOString();
      datePicker.style.display = 'none';
    });
    
    document.getElementById('custom-date-cancel').addEventListener('click', function() {
      datePicker.style.display = 'none';
    });
    
    document.addEventListener('click', function(e) {
      if (!datePicker.contains(e.target) && e.target !== dateBtn) {
        datePicker.style.display = 'none';
      }
    });
  }

  function setupEventListeners() {
    const fetchBtn = document.getElementById('custom-fetch-btn');
    if (fetchBtn) fetchBtn.addEventListener('click', fetchData);
  }

  function getSelectedUsers() {
    try {
      const checkboxes = document.querySelectorAll('.user-checkbox:checked');
      if (checkboxes.length === 0) return currentUser ? [currentUser.id] : [];
      return Array.from(checkboxes).map(cb => cb.value);
    } catch (error) {
      return currentUser ? [currentUser.id] : [];
    }
  }

  function getSelectedDateRange() {
    try {
      const dateBtn = document.getElementById('custom-date-btn');
      if (!dateBtn || !dateBtn.dataset.startDate || !dateBtn.dataset.endDate) {
        return getDefaultDateRange();
      }
      
      const startDate = new Date(dateBtn.dataset.startDate);
      const endDate = new Date(dateBtn.dataset.endDate);
      
      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        return getDefaultDateRange();
      }
      
      const formatDate = (date) => date.toISOString().replace(/\.\d{3}Z$/, '.000Z');
      return { start: formatDate(startDate), end: formatDate(endDate) };
      
    } catch (error) {
      return getDefaultDateRange();
    }
  }

  function getDefaultDateRange() {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30);
    const formatDate = (date) => date.toISOString().replace(/\.\d{3}Z$/, '.000Z');
    return { start: formatDate(startDate), end: formatDate(endDate) };
  }

  function calculateBeforeDateRange(afterStartDate, afterEndDate) {
    try {
      const start = new Date(afterStartDate);
      const end = new Date(afterEndDate);
      if (isNaN(start.getTime()) || isNaN(end.getTime())) throw new Error();
      
      const durationMs = end.getTime() - start.getTime();
      const beforeStartDate = new Date(start.getTime() - durationMs);
      const beforeEndDate = new Date(start.getTime() - 1);
      
      const formatDate = (date) => date.toISOString().replace(/\.\d{3}Z$/, '.000Z');
      return { startDate: formatDate(beforeStartDate), endDate: formatDate(beforeEndDate) };
      
    } catch (error) {
      const defaultEnd = new Date();
      defaultEnd.setMonth(defaultEnd.getMonth() - 1);
      const defaultStart = new Date(defaultEnd);
      defaultStart.setDate(defaultStart.getDate() - 30);
      const formatDate = (date) => date.toISOString().replace(/\.\d{3}Z$/, '.000Z');
      return { startDate: formatDate(defaultStart), endDate: formatDate(defaultEnd) };
    }
  }

  function formatSeconds(seconds) {
    if (!seconds || isNaN(seconds)) return "0s";
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    if (hours > 0) return `${hours}h ${minutes}m ${secs}s`;
    if (minutes > 0) return `${minutes}m ${secs}s`;
    return `${secs}s`;
  }

  function formatPercentage(percentage, showArrow = true) {
    if (percentage === undefined || percentage === null || isNaN(percentage)) {
      return showArrow ? `<span class="going-up">0%</span>` : "0%";
    }
    const isPositive = percentage >= 0;
    const absPerc = Math.abs(Math.round(percentage));
    if (!showArrow) return `${absPerc}%`;
    if (isPositive) return `<span class="going-up"><i class="fas fa-arrow-up text-success"></i> ${absPerc}%</span>`;
    return `<span class="going-down"><i class="fas fa-arrow-down text-danger"></i> ${absPerc}%</span>`;
  }

  function formatCurrency(amount) {
    if (!amount || isNaN(amount)) return "$0";
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
  }

  async function fetchData() {
    try {
      const fetchBtn = document.getElementById('custom-fetch-btn');
      fetchBtn.textContent = 'Loading...';
      fetchBtn.disabled = true;
      
      const selectedUsers = getSelectedUsers();
      const dateRange = getSelectedDateRange();
      const beforeDateRange = calculateBeforeDateRange(dateRange.start, dateRange.end);
      
      // Prepare payload for call metrics
      const callMetricsPayload = {
        location_id: currentLocation.id,
        after_date: { startDate: dateRange.start, endDate: dateRange.end },
        before_date: { startDate: beforeDateRange.startDate, endDate: beforeDateRange.endDate }
      };
      
      if (selectedUsers && selectedUsers.length > 0) {
        callMetricsPayload.user_id = selectedUsers;
      }
      
      // Fetch call metrics data
      const callMetricsResponse = await rest_api_call('reporting/calls/get-call-metrics', 'post', callMetricsPayload, { json: true });
      updateCallMetricsUI(callMetricsResponse);
      
      // Calculate efficiency data from call metrics
      updateEfficiencyUI(callMetricsResponse);
      
      fetchBtn.textContent = '✓ Data Loaded';
      fetchBtn.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
      
      setTimeout(() => { 
        fetchBtn.textContent = 'Fetch Data'; 
        fetchBtn.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
        fetchBtn.disabled = false;
      }, 2000);
    } catch (error) {
      const fetchBtn = document.getElementById('custom-fetch-btn');
      fetchBtn.textContent = '✗ Error';
      fetchBtn.style.background = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
      fetchBtn.disabled = false;
      
      setTimeout(() => { 
        fetchBtn.textContent = 'Fetch Data'; 
        fetchBtn.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
      }, 3000);
    }
  }

  function updateCallMetricsUI(data) {
    if (!data) return;
    
    updateElement('total-calls-count', data.totalCalls?.count || 0);
    updateElementHTML('total-calls-percentage', formatPercentage(data.totalCalls?.percentage || 0));
    updateElement('total-call-duration', formatSeconds(data.totalCallDuration?.count || 0));
    updateElementHTML('total-call-duration-percentage', formatPercentage(data.totalCallDuration?.percentage || 0));
    
    updateElement('campaign-total-calls', data.campaignTotalCall?.count || 0);
    updateElementHTML('campaign-total-calls-perc', formatPercentage(data.campaignTotalCall?.percentage || 0, false));
    updateElement('lead-answered', data.leadAnswered?.count || 0);
    updateElementHTML('lead-answered-perc', formatPercentage(data.leadAnswered?.percentage || 0, false));
    updateElement('agent-missed', data.agentMissed?.count || 0);
    updateElementHTML('agent-missed-perc', formatPercentage(data.agentMissed?.percentage || 0, false));
    updateElement('lead-missed', data.leadMissed?.count || 0);
    updateElementHTML('lead-missed-perc', formatPercentage(data.leadMissed?.percentage || 0, false));
    updateElement('campaign-failed', data.campaignFailedCall?.count || 0);
    updateElementHTML('campaign-failed-perc', formatPercentage(data.campaignFailedCall?.percentage || 0, false));
    updateElement('campaign-duration', formatSeconds(data.campaignCallDuration?.count || 0));
    updateElementHTML('campaign-duration-perc', formatPercentage(data.campaignCallDuration?.percentage || 0, false));
    
    updateElement('manual-total', data.manualActionCall?.count || 0);
    updateElementHTML('manual-total-perc', formatPercentage(data.manualActionCall?.percentage || 0, false));
    updateElement('manual-answered', data.manualActionAnsweredCall?.count || 0);
    updateElementHTML('manual-answered-perc', formatPercentage(data.manualActionAnsweredCall?.percentage || 0, false));
    updateElement('manual-missed', data.manualActionMissedCall?.count || 0);
    updateElementHTML('manual-missed-perc', formatPercentage(data.manualActionMissedCall?.percentage || 0, false));
    updateElement('manual-failed', data.manualActionFailedCall?.count || 0);
    updateElementHTML('manual-failed-perc', formatPercentage(data.manualActionFailedCall?.percentage || 0, false));
    updateElement('manual-duration', formatSeconds(data.manualActionDuration?.count || 0));
    updateElementHTML('manual-duration-perc', formatPercentage(data.manualActionDuration?.percentage || 0, false));
    
    updateElement('dialer-total', data.dialerCall?.count || 0);
    updateElementHTML('dialer-total-perc', formatPercentage(data.dialerCall?.percentage || 0));
    updateElement('dialer-answered', data.dialerAnsweredCall?.count || 0);
    updateElementHTML('dialer-answered-perc', formatPercentage(data.dialerAnsweredCall?.percentage || 0));
    updateElement('dialer-missed', data.dialerMissedCall?.count || 0);
    updateElementHTML('dialer-missed-perc', formatPercentage(data.dialerMissedCall?.percentage || 0));
    updateElement('dialer-failed', data.dialerFailedCall?.count || 0);
    updateElementHTML('dialer-failed-perc', formatPercentage(data.dialerFailedCall?.percentage || 0));
    updateElement('dialer-duration', formatSeconds(data.dialerDuration?.count || 0));
    updateElementHTML('dialer-duration-perc', formatPercentage(data.dialerDuration?.percentage || 0));
    
    updateElement('inbound-total', data.inboundTotalCall?.count || 0);
    updateElementHTML('inbound-total-perc', formatPercentage(data.inboundTotalCall?.percentage || 0));
    updateElement('inbound-answered', data.inboundAnswered?.count || 0);
    updateElementHTML('inbound-answered-perc', formatPercentage(data.inboundAnswered?.percentage || 0));
    updateElement('inbound-missed', data.inboundMissed?.count || 0);
    updateElementHTML('inbound-missed-perc', formatPercentage(data.inboundMissed?.percentage || 0));
    updateElement('inbound-failed', data.inboundFailed?.count || 0);
    updateElementHTML('inbound-failed-perc', formatPercentage(data.inboundFailed?.percentage || 0));
    updateElement('inbound-duration', formatSeconds(data.inboundCallDuration?.count || 0));
    updateElementHTML('inbound-duration-perc', formatPercentage(data.inboundCallDuration?.percentage || 0));
  }

  function updateEfficiencyUI(data) {
    if (!data) return;
    
    // Calculate efficiency metrics based on call data
    const totalCalls = data.totalCalls?.count || 0;
    const answeredCalls = data.dialerAnsweredCall?.count || 0 + data.inboundAnswered?.count || 0;
    const avgDuration = data.totalCallDuration?.count || 0 / (answeredCalls || 1);
    
    // Mock efficiency calculations (you can replace with real data)
    const salesValue = totalCalls * 50; // $50 per call estimate
    const salesVelocity = salesValue / 30; // Monthly velocity
    
    updateElement('efficiency-sales', formatCurrency(salesValue));
    updateElementHTML('efficiency-sales-perc', `<i class="fas fa-arrow-up text-success"></i> ${Math.round((totalCalls / 100) * 100)}%`);
    updateElement('efficiency-duration', formatSeconds(avgDuration));
    updateElementHTML('efficiency-duration-perc', `<i class="fas fa-arrow-up text-success"></i> ${Math.round((avgDuration / 60) * 100)}%`);
    updateElement('efficiency-velocity', formatCurrency(salesVelocity) + '/m');
    updateElementHTML('efficiency-velocity-perc', `<i class="fas fa-arrow-up text-success"></i> ${Math.round((salesVelocity / 1000) * 100)}%`);
  }

  function updateElement(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  }

  function updateElementHTML(id, html) {
    const element = document.getElementById(id);
    if (element) element.innerHTML = html;
  }

  function handleRouteChange() {
    isInitialized = false;
    setTimeout(() => {
      if (isCorrectPage() && !document.getElementById(TARGET_ID)) init();
    }, 1500);
  }

  if (isCorrectPage()) init();
  window.addEventListener('routeChangeEvent', handleRouteChange);
  window.addEventListener('routeLoaded', handleRouteChange);

})();