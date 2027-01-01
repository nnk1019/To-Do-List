// Get references to main DOM elements for categories and new category creation
const categoriesContainer = document.getElementById('categoriesContainer');
const newCategoryInput = document.getElementById('newCategoryInput');
const createCategoryBtn = document.getElementById('createCategoryBtn');
let categorySortable = null;

// Load categories from localStorage on page load and render them
let categories = JSON.parse(localStorage.getItem('categories')) || [];
renderCategories();

// Handle creation of a new category when the button is clicked
createCategoryBtn.addEventListener('click', () => {
  // Get and validate new category name
  const categoryName = newCategoryInput.value.trim();
  if (!categoryName) {
    alert('Please enter a category name!');
    return;
  }
  // Prevent duplicate category names (case-insensitive)
  if (categories.some(cat => cat.name.toLowerCase() === categoryName.toLowerCase())) {
    alert('Category already exists!');
    return;
  }
  // Create and save new category object
  const newCategory = {
    id: `cat-${Date.now()}`,
    name: categoryName,
    tasks: []
  };
  categories.push(newCategory);
  saveCategories();
  renderCategories();
  newCategoryInput.value = '';
});

// Render all categories and their tasks
function renderCategories() {
  let removedCompletedOneTimeTasks = false;
  categories.forEach(category => {
    const remainingTasks = category.tasks.filter(task =>
      !task.completed || (!task.oneTime && task.resetMode !== 'one-time')
    );
    if (remainingTasks.length !== category.tasks.length) {
      category.tasks = remainingTasks;
      removedCompletedOneTimeTasks = true;
    }
  });
  if (removedCompletedOneTimeTasks) saveCategories();

  // Clear the categories container
  categoriesContainer.innerHTML = '';

  // Loop through each category and build its section
  categories.forEach(category => {

    // Create the main section for this category
    const categorySection = document.createElement('div');
    categorySection.className = 'category-card mb-4';
    categorySection.id = category.id;

    // Set up the HTML for the category header and task input form
    categorySection.innerHTML = `
      <div class="d-flex align-items-center mb-2">
        <div class="d-flex align-items-center">
          <button class="category-drag-handle" type="button" aria-label="Drag category to reorder" title="Drag category to reorder">
            <svg viewBox="0 0 12 18" aria-hidden="true">
              <circle cx="3" cy="3" r="1.5"></circle>
              <circle cx="9" cy="3" r="1.5"></circle>
              <circle cx="3" cy="9" r="1.5"></circle>
              <circle cx="9" cy="9" r="1.5"></circle>
              <circle cx="3" cy="15" r="1.5"></circle>
              <circle cx="9" cy="15" r="1.5"></circle>
            </svg>
          </button>
          <h3 class="mb-0">${category.name}</h3>
          <button class="btn btn-outline-secondary btn-sm ms-2 collapse-category-btn">-</button>
        </div>
        <div class="d-flex align-items-center ms-auto">
          <button class="btn btn-outline-secondary btn-sm me-2 task-setup-toggle" type="button" aria-expanded="${!category.taskSetupHidden}" aria-controls="task-setup-${category.id}">${category.taskSetupHidden ? 'Show task setup' : 'Hide task setup'}</button>
          <button class="btn btn-danger btn-sm delete-category-btn">Delete Category</button>
        </div>
      </div>
      <div class="category-content">
        <div class="task-creation-controls" id="task-setup-${category.id}"${category.taskSetupHidden ? ' hidden' : ''}>
        <fieldset class="task-recurrence-card">
          <legend>Task recurrence</legend>
          <div class="task-recurrence-groups">
            <div>
              <div class="task-recurrence-group-title">Repeating</div>
              <div class="task-recurrence-options">
                <label class="task-recurrence-option" for="task-reset-${category.id}-interval">
                  <input class="form-check-input task-reset-mode" type="radio" name="task-reset-mode-${category.id}" id="task-reset-${category.id}-interval" value="interval">
                  <span>Interval</span>
                </label>
                <label class="task-recurrence-option" for="task-reset-${category.id}-time">
                  <input class="form-check-input task-reset-mode" type="radio" name="task-reset-mode-${category.id}" id="task-reset-${category.id}-time" value="time" checked>
                  <span>Time of Day</span>
                </label>
                <label class="task-recurrence-option" for="task-reset-${category.id}-daily">
                  <input class="form-check-input task-reset-mode" type="radio" name="task-reset-mode-${category.id}" id="task-reset-${category.id}-daily" value="daily">
                  <span>Daily</span>
                </label>
                <label class="task-recurrence-option" for="task-reset-${category.id}-days">
                  <input class="form-check-input task-reset-mode" type="radio" name="task-reset-mode-${category.id}" id="task-reset-${category.id}-days" value="days">
                  <span>Specific days</span>
                </label>
              </div>
            </div>
            <div>
              <div class="task-recurrence-group-title">Flexible</div>
              <div class="task-recurrence-options">
                <label class="task-recurrence-option" for="task-reset-${category.id}-flexible">
                  <input class="form-check-input task-reset-mode" type="radio" name="task-reset-mode-${category.id}" id="task-reset-${category.id}-flexible" value="flexible">
                  <span>As needed</span>
                </label>
              </div>
            </div>
            <div>
              <div class="task-recurrence-group-title">One-time</div>
              <div class="task-recurrence-options">
                <label class="task-recurrence-option" for="task-reset-${category.id}-one-time">
                  <input class="form-check-input task-reset-mode" type="radio" name="task-reset-mode-${category.id}" id="task-reset-${category.id}-one-time" value="one-time">
                  <span>One-time</span>
                </label>
              </div>
            </div>
          </div>
        </fieldset>
        <div class="task-reset-settings mb-3">
          <div class="task-reset-interval-row align-items-center gap-2 mb-2" style="display: none;">
            <label class="form-label mb-0" for="reset-${category.id}-amount">Reset after</label>
            <input type="number" class="form-control task-reset-amount" id="reset-${category.id}-amount" min="1" value="24" style="max-width: 100px;" placeholder="Time">
            <select class="form-select task-reset-unit" style="max-width: 100px;">
              <option value="minutes">min</option>
              <option value="hours" selected>hr</option>
              <option value="days">day</option>
            </select>
          </div>
          <div class="task-reset-time-row align-items-center gap-2 mb-2" style="display: none;">
            <label class="form-label mb-0" for="reset-${category.id}-time">Reset at</label>
            <input type="time" class="form-control task-reset-time" id="reset-${category.id}-time" style="max-width: 140px;">
          </div>
          <fieldset class="task-reset-days flex-wrap gap-3 mb-2" style="display: none;">
            <legend class="visually-hidden">Reset on these days</legend>
            <div class="form-check"><input class="form-check-input task-reset-day" type="checkbox" value="1" id="reset-${category.id}-mon"><label class="form-check-label" for="reset-${category.id}-mon">Mon</label></div>
            <div class="form-check"><input class="form-check-input task-reset-day" type="checkbox" value="2" id="reset-${category.id}-tue"><label class="form-check-label" for="reset-${category.id}-tue">Tue</label></div>
            <div class="form-check"><input class="form-check-input task-reset-day" type="checkbox" value="3" id="reset-${category.id}-wed"><label class="form-check-label" for="reset-${category.id}-wed">Wed</label></div>
            <div class="form-check"><input class="form-check-input task-reset-day" type="checkbox" value="4" id="reset-${category.id}-thu"><label class="form-check-label" for="reset-${category.id}-thu">Thu</label></div>
            <div class="form-check"><input class="form-check-input task-reset-day" type="checkbox" value="5" id="reset-${category.id}-fri"><label class="form-check-label" for="reset-${category.id}-fri">Fri</label></div>
            <div class="form-check"><input class="form-check-input task-reset-day" type="checkbox" value="6" id="reset-${category.id}-sat"><label class="form-check-label" for="reset-${category.id}-sat">Sat</label></div>
            <div class="form-check"><input class="form-check-input task-reset-day" type="checkbox" value="0" id="reset-${category.id}-sun"><label class="form-check-label" for="reset-${category.id}-sun">Sun</label></div>
          </fieldset>
          <div class="task-reset-selected-time-row align-items-center gap-2 mb-2" style="display: none;">
            <label class="form-label mb-0" for="reset-${category.id}-selected-time">Time (optional)</label>
            <input type="time" class="form-control task-reset-selected-time" id="reset-${category.id}-selected-time" style="max-width: 140px;">
          </div>
          <div class="task-reset-week-interval-row align-items-center gap-2 mb-2" style="display: none;">
            <label class="form-label mb-0" for="reset-${category.id}-week-interval">Repeat every</label>
            <select class="form-select task-reset-week-interval" id="reset-${category.id}-week-interval" style="max-width: 140px;">
              <option value="1">1 week</option>
              <option value="2">2 weeks</option>
              <option value="3">3 weeks</option>
              <option value="4">4 weeks</option>
            </select>
          </div>
          <div class="task-reset-start-date-row align-items-center gap-2 mb-2" style="display: none;">
            <label class="form-label mb-0" for="reset-${category.id}-start-date">First scheduled day</label>
            <input type="date" class="form-control task-reset-start-date" id="reset-${category.id}-start-date" style="max-width: 180px;">
            <div class="task-reset-description w-100">Choose a date that matches one of the selected days.</div>
          </div>
          <div class="task-reset-description task-reset-mode-description"></div>
        </div>
        <div class="input-group mb-2">
          <input type="text" class="form-control task-input" placeholder="Enter a task">
          <button class="btn btn-primary add-task-btn">Add</button>
        </div>
        </div>
        <ul class="list-group task-list"></ul>
      </div>
    `;

    const dragHandle = categorySection.querySelector('.category-drag-handle');
    dragHandle.addEventListener('keydown', event => {
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
      const sibling = event.key === 'ArrowUp'
        ? categorySection.previousElementSibling
        : categorySection.nextElementSibling;
      if (!sibling) return;

      event.preventDefault();
      categoriesContainer.insertBefore(
        event.key === 'ArrowUp' ? categorySection : sibling,
        event.key === 'ArrowUp' ? sibling : categorySection
      );
      saveCategoryOrder();
      dragHandle.focus();
    });

    // Add collapse/expand functionality for the category
    const collapseBtn = categorySection.querySelector('.collapse-category-btn');
    const categoryContent = categorySection.querySelector('.category-content');
    let collapsed = false;
    collapseBtn.addEventListener('click', () => {
      collapsed = !collapsed;
      categoryContent.style.display = collapsed ? 'none' : '';
      collapseBtn.textContent = collapsed ? '+' : '-';
    });
    const taskSetupToggle = categorySection.querySelector('.task-setup-toggle');
    const taskCreationControls = categorySection.querySelector('.task-creation-controls');
    taskSetupToggle.addEventListener('click', () => {
      category.taskSetupHidden = !category.taskSetupHidden;
      taskCreationControls.hidden = category.taskSetupHidden;
      taskSetupToggle.textContent = category.taskSetupHidden ? 'Show task setup' : 'Hide task setup';
      taskSetupToggle.setAttribute('aria-expanded', String(!category.taskSetupHidden));
      saveCategories();
    });

    // Add the category section to the main container
    categoriesContainer.appendChild(categorySection);

    // Get references to form elements for this category
    const input = categorySection.querySelector('.task-input');
    const addBtn = categorySection.querySelector('.add-task-btn');
    const resetModes = categorySection.querySelectorAll('.task-reset-mode');
    const resetAmount = categorySection.querySelector('.task-reset-amount');
    const resetUnit = categorySection.querySelector('.task-reset-unit');
    const resetTime = categorySection.querySelector('.task-reset-time');
    const intervalRow = categorySection.querySelector('.task-reset-interval-row');
    const timeRow = categorySection.querySelector('.task-reset-time-row');
    const resetDays = categorySection.querySelector('.task-reset-days');
    const selectedTimeRow = categorySection.querySelector('.task-reset-selected-time-row');
    const selectedTimeInput = categorySection.querySelector('.task-reset-selected-time');
    const weekIntervalRow = categorySection.querySelector('.task-reset-week-interval-row');
    const weekIntervalInput = categorySection.querySelector('.task-reset-week-interval');
    const startDateRow = categorySection.querySelector('.task-reset-start-date-row');
    const startDateInput = categorySection.querySelector('.task-reset-start-date');
    const resetDescription = categorySection.querySelector('.task-reset-mode-description');
    const list = categorySection.querySelector('.task-list');
    const deleteCategoryBtn = categorySection.querySelector('.delete-category-btn');

    // Show/hide reset inputs based on the selected reset mode
    const getSelectedResetMode = () => categorySection.querySelector('.task-reset-mode:checked').value;
    const updateResetMode = () => {
      const mode = getSelectedResetMode();
      resetModes.forEach(modeInput => {
        modeInput.closest('.task-recurrence-option').classList.toggle('is-selected', modeInput.checked);
      });
      intervalRow.style.display = mode === 'interval' ? 'flex' : 'none';
      timeRow.style.display = mode === 'time' ? 'flex' : 'none';
      resetDays.style.display = mode === 'days' ? 'flex' : 'none';
      weekIntervalRow.style.display = mode === 'days' ? 'flex' : 'none';
      startDateRow.style.display = mode === 'days' && Number(weekIntervalInput.value) > 1 ? 'flex' : 'none';
      selectedTimeRow.style.display = mode === 'days' ? 'flex' : 'none';
      const descriptions = {
        interval: 'Resets after the selected interval from the time you complete it.',
        time: 'Resets every day at the selected time; leave blank for midnight.',
        daily: 'Resets at midnight each day.',
        flexible: 'Resets at midnight and does not show a schedule label.',
        days: Number(weekIntervalInput.value) > 1
          ? `Repeats on the selected days every ${weekIntervalInput.value} weeks, starting with the chosen date. Leave the time blank for midnight.`
          : 'Repeats weekly on the selected days; leave the time blank for midnight.',
        'one-time': 'Removed from the task list as soon as you mark it complete; it remains in Completed Tasks.'
      };
      resetDescription.textContent = descriptions[mode];
    };
    resetModes.forEach(modeInput => modeInput.addEventListener('change', updateResetMode));
    weekIntervalInput.addEventListener('change', updateResetMode);

    // Initialize reset mode visibility to match the default selection
    updateResetMode();

    // Render all tasks for this category
    category.tasks.forEach(task => {
      addTaskToDOM(list, category.id, task);

      // If the task is completed, set up its reset timeout
      if (task.completed && task.completedAt) {
        setTaskResetTimeout(category.id, task.id);
      }
    });

    // Enable drag-and-drop sorting for tasks using SortableJS
    if (typeof Sortable !== 'undefined') {
      Sortable.create(list, {
        animation: 150,
        onEnd: function (evt) {
          const catIndex = categories.findIndex(c => c.id === category.id);
          if (catIndex === -1) return;
          const newOrder = Array.from(list.children).map(li => li.dataset.taskId);
          categories[catIndex].tasks = newOrder.map(id => category.tasks.find(t => t.id === id));
          saveCategories();
        }
      });
    }

    // Handle adding a new task to this category
    addBtn.addEventListener('click', () => {
      // Get and validate task input values
      const taskText = input.value.trim();
      const mode = getSelectedResetMode();
      let resetValue = null;
      let selectedResetDays = [];
      const resetWeekInterval = mode === 'days' ? Number(weekIntervalInput.value) : null;
      const resetStartDate = mode === 'days' && resetWeekInterval > 1 ? startDateInput.value : null;
      const selectedTime = mode === 'days'
        ? selectedTimeInput.value || null
        : null;

      // Calculate reset value based on mode
      if (mode === 'interval') {
        let amount = parseInt(resetAmount.value, 10);
        let unit = resetUnit.value;
        if (!isNaN(amount) && amount > 0) {
          if (unit === 'minutes') resetValue = amount * 60 * 1000;
          else if (unit === 'hours') resetValue = amount * 60 * 60 * 1000;
          else if (unit === 'days') resetValue = amount * 24 * 60 * 60 * 1000;
        }
      } else if (mode === 'time') {
        resetValue = resetTime.value; // e.g. "13:00"
      } else if (mode === 'days') {
        selectedResetDays = Array.from(
          categorySection.querySelectorAll('.task-reset-day:checked'),
          day => Number(day.value)
        );
      }

      if (!taskText) {
        alert('Please enter a task!');
        return;
      }

      if (mode === 'days' && selectedResetDays.length === 0) {
        alert('Please select at least one reset day!');
        return;
      }

      if (mode === 'days' && resetWeekInterval > 1) {
        const startDate = parseLocalDate(resetStartDate);
        if (!startDate) {
          alert('Please choose the first scheduled day!');
          return;
        }
        if (!selectedResetDays.includes(startDate.getDay())) {
          alert('The first scheduled day must match one of the selected days!');
          return;
        }
      }

      // Prevent duplicate tasks in the same category
      if (category.tasks.some(t => t.text.toLowerCase() === taskText.toLowerCase())) {
        alert('Task already exists in this category!');
        return;
      }

      // Create and save the new task object
      const newTask = {
        id: `task-${Date.now()}`,
        text: taskText,
        completed: false,
        completedAt: null,
        resetMode: mode,
        resetValue: resetValue,
        resetDays: selectedResetDays,
        resetTime: mode === 'days' ? selectedTime : null,
        resetWeekInterval: resetWeekInterval,
        resetStartDate: resetStartDate,
        oneTime: mode === 'one-time'
      };
      const catIndex = categories.findIndex(c => c.id === category.id);
      if (catIndex > -1) {
        categories[catIndex].tasks.push(newTask);
        saveCategories();
        addTaskToDOM(list, category.id, newTask);
        input.value = '';
        categorySection.querySelectorAll('.task-reset-day').forEach(day => {
          day.checked = false;
        });
        selectedTimeInput.value = '';
      }
    });

    // Handle deleting the entire category
    deleteCategoryBtn.addEventListener('click', () => {
      if (confirm(`Delete category "${category.name}"? This will delete all its tasks.`)) {
        categories = categories.filter(c => c.id !== category.id);
        saveCategories();
        renderCategories();
      }
    });

    // Handle task checkbox toggles and task deletion using event delegation
    list.addEventListener('click', (e) => {
      const li = e.target.closest('li');
      if (!li) return;

      const taskId = li.dataset.taskId;
      const catId = category.id;
      const catIndex = categories.findIndex(c => c.id === catId);
      if (catIndex === -1) return;
      const taskIndex = categories[catIndex].tasks.findIndex(t => t.id === taskId);
      if (taskIndex === -1) return;
      const task = categories[catIndex].tasks[taskIndex];

      // Handle checking/unchecking a task
      if (e.target.classList.contains('task-checkbox')) {
        if (e.target.checked) {
          task.completed = true;
          task.completedAt = new Date().toISOString();

          // Save completed task record separately for history
          let completedTasks = JSON.parse(localStorage.getItem('completedTasks')) || [];
          completedTasks.push({
            task: task.text,
            completedAt: task.completedAt,
            category: category.name,
            resetMode: task.resetMode,
            resetValue: task.resetValue,
            resetDays: Array.isArray(task.resetDays) ? [...task.resetDays] : [],
            resetTime: task.resetTime || null,
            resetWeekInterval: task.resetWeekInterval || 1,
            resetStartDate: task.resetStartDate || null,
            oneTime: Boolean(task.oneTime || task.resetMode === 'one-time')
          });
          localStorage.setItem('completedTasks', JSON.stringify(completedTasks));

          if (task.oneTime || task.resetMode === 'one-time') {
            categories[catIndex].tasks.splice(taskIndex, 1);
            li.remove();
          } else {
            li.querySelector('.task-text').classList.add('text-decoration-line-through');
            setTaskResetTimeout(catId, taskId);
          }
        } 
        else 
        {
          // Handle manual unchecking before timeout
          task.completed = false;
          task.completedAt = null;
          saveCategories();
          li.querySelector('.task-text').classList.remove('text-decoration-line-through');
        }
        saveCategories();
      }

      // Handle deleting a single task
      if (e.target.classList.contains('delete-btn')) {
        if (confirm('Delete this task?')) {
          categories[catIndex].tasks.splice(taskIndex, 1);
          saveCategories();
          li.remove();
        }
      }
    });
  });

  if (!categorySortable && typeof Sortable !== 'undefined') {
    categorySortable = Sortable.create(categoriesContainer, {
      animation: 150,
      handle: '.category-drag-handle',
      draggable: '.category-card',
      onEnd: saveCategoryOrder
    });
  }
}

function saveCategoryOrder() {
  categories = Array.from(categoriesContainer.children, categorySection =>
    categories.find(category => category.id === categorySection.id)
  );
  saveCategories();
}

// Add a single task to the DOM for a category
function addTaskToDOM(list, categoryId, task) {
  const li = document.createElement('li');
  li.className = 'list-group-item task-list-item';
  li.dataset.taskId = task.id;
  const scheduleLabel = formatTaskSchedule(task);
  const scheduleTime = task.resetMode === 'days' && task.resetTime
    ? formatTimeOfDay(task.resetTime)
    : '';
  const scheduleBadge = scheduleLabel || scheduleTime
    ? `<span class="badge bg-secondary task-schedule-badge">${scheduleLabel}${scheduleTime ? ` @${scheduleTime}` : ''}</span>`
    : '';

  li.innerHTML = `
    <input type="checkbox" class="form-check-input me-2 task-checkbox" ${task.completed ? 'checked' : ''} />
    <span class="task-text ${task.completed ? 'text-decoration-line-through' : ''} flex-grow-1">${task.text}</span>
    ${scheduleBadge}
    <button class="btn btn-danger btn-sm delete-btn">x</button>
  `;

  list.appendChild(li);
}

// Format a millisecond interval as a readable string (e.g., [2d], [3hr], [15m])
function formatResetTime(ms) {
  if (!ms) return '';
  if (ms % 86400000 === 0) return `[${ms / 86400000}d]`;
  if (ms % 3600000 === 0) return `[${ms / 3600000}hr]`;
  if (ms % 60000 === 0) return `[${ms / 60000}m]`;
  return `[${ms}ms]`;
}

function formatResetDays(days, weekInterval = 1) {
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const frequency = weekInterval > 1 ? `Every ${weekInterval} weeks · ` : 'Every ';
  return `${frequency}${days.map(day => dayNames[day]).join(', ')}`;
}

function parseLocalDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(0);
  date.setFullYear(year, month, day);
  date.setHours(0, 0, 0, 0);
  if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) return null;
  return date;
}

function localDateNumber(date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

function formatTimeOfDay(value) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value || '');
  if (!match) return '';

  const time = new Date();
  time.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return time.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

function formatTaskSchedule(task) {
  if (task.resetMode === 'flexible') return '';
  if (task.oneTime || task.resetMode === 'one-time') return 'One-time';
  if (task.resetMode === 'daily') return 'Daily';
  if (task.resetMode === 'interval') return formatResetTime(task.resetValue);
  if (task.resetMode === 'time' && task.resetValue) return `@${formatTimeOfDay(task.resetValue)}`;
  if (task.resetMode === 'days' && task.resetDays?.length) {
    return formatResetDays(task.resetDays, task.resetWeekInterval || 1);
  }
  return '';
}

// Save the categories array to localStorage
function saveCategories() {
  localStorage.setItem('categories', JSON.stringify(categories));
}

// Set a timeout to reset a completed task after its interval or at a specific time
function setTaskResetTimeout(catId, taskId) {
  const catIndex = categories.findIndex(c => c.id === catId);
  if (catIndex === -1) return;
  const taskIndex = categories[catIndex].tasks.findIndex(t => t.id === taskId);
  if (taskIndex === -1) return;
  const task = categories[catIndex].tasks[taskIndex];

  // Skip reset for incomplete tasks
  if (!task.completed || !task.completedAt) return;

  // Handle interval-based resets
  if (task.resetMode === 'interval') {
    // Skip reset for one-time interval tasks
    if (task.oneTime) return;
    const completedAt = new Date(task.completedAt).getTime();
    const now = Date.now();
    const timePassed = now - completedAt;
    const timeLeft = (task.resetValue || 86400000) - timePassed;

    if (timeLeft <= 0) {
      task.completed = false;
      task.completedAt = null;
      saveCategories();
      renderCategories();
    } else {
      setTimeout(() => {
        categories = JSON.parse(localStorage.getItem('categories')) || categories;
        const catIdx = categories.findIndex(c => c.id === catId);
        if (catIdx === -1) return;
        const tIdx = categories[catIdx].tasks.findIndex(t => t.id === taskId);
        if (tIdx === -1) return;

        categories[catIdx].tasks[tIdx].completed = false;
        categories[catIdx].tasks[tIdx].completedAt = null;
        saveCategories();
        renderCategories();
      }, timeLeft);
    }
  } 
  // Handle time-of-day resets
  else if (task.resetMode === 'time') {
    const [hh, mm] = (task.resetValue || '00:00').split(':').map(Number);
    const now = new Date();
    let next = new Date(now);
    next.setHours(hh, mm, 0, 0);
    if (next <= now) next.setDate(next.getDate() + 1);
    const msUntil = next - now;
    setTimeout(() => {
      categories = JSON.parse(localStorage.getItem('categories')) || categories;
      const catIdx = categories.findIndex(c => c.id === catId);
      if (catIdx === -1) return;
      const tIdx = categories[catIdx].tasks.findIndex(t => t.id === taskId);
      if (tIdx === -1) return;

      // If it's a one-time task at a specific time, remove it after reset
      if (categories[catIdx].tasks[tIdx].oneTime) {
        categories[catIdx].tasks.splice(tIdx, 1);
      } else {
        categories[catIdx].tasks[tIdx].completed = false;
        categories[catIdx].tasks[tIdx].completedAt = null;
      }
      saveCategories();
      renderCategories();
    }, msUntil);
  } else if (task.resetMode === 'days') {
    const resetDays = task.resetDays;
    if (!Array.isArray(resetDays) || resetDays.length === 0) return;

    const completedAt = new Date(task.completedAt);
    if (Number.isNaN(completedAt.getTime())) return;

    const [resetHour, resetMinute] = (task.resetTime || '00:00').split(':').map(Number);
    if (!Number.isInteger(resetHour) || !Number.isInteger(resetMinute)) return;

    const resetWeekInterval = [1, 2, 3, 4].includes(task.resetWeekInterval)
      ? task.resetWeekInterval
      : 1;
    const startDate = parseLocalDate(task.resetStartDate)
      || new Date(completedAt.getFullYear(), completedAt.getMonth(), completedAt.getDate());
    const firstSearchDate = localDateNumber(completedAt) > localDateNumber(startDate)
      ? new Date(completedAt.getFullYear(), completedAt.getMonth(), completedAt.getDate())
      : new Date(startDate);
    const anchorWeekStart = localDateNumber(startDate) - startDate.getDay();
    const nextReset = new Date(firstSearchDate);
    let foundNextReset = false;
    for (let dayOffset = 0; dayOffset < resetWeekInterval * 7 + 7; dayOffset++) {
      const candidate = new Date(firstSearchDate);
      candidate.setDate(candidate.getDate() + dayOffset);
      const weekOffset = Math.floor(
        (localDateNumber(candidate) - candidate.getDay() - anchorWeekStart) / 7
      );
      if (weekOffset < 0 || weekOffset % resetWeekInterval !== 0 || !resetDays.includes(candidate.getDay())) continue;

      candidate.setHours(resetHour, resetMinute, 0, 0);
      if (candidate > completedAt) {
        nextReset.setTime(candidate.getTime());
        foundNextReset = true;
        break;
      }
    }
    if (!foundNextReset) return;

    const completedAtValue = task.completedAt;
    const msUntil = Math.max(0, nextReset.getTime() - Date.now());
    const maxTimeout = 2147483647;
    if (msUntil > maxTimeout) {
      setTimeout(() => setTaskResetTimeout(catId, taskId), maxTimeout);
      return;
    }

    setTimeout(() => {
      categories = JSON.parse(localStorage.getItem('categories')) || categories;
      const catIdx = categories.findIndex(c => c.id === catId);
      if (catIdx === -1) return;
      const tIdx = categories[catIdx].tasks.findIndex(t => t.id === taskId);
      if (tIdx === -1) return;

      const currentTask = categories[catIdx].tasks[tIdx];
      if (!currentTask.completed || currentTask.completedAt !== completedAtValue) return;

      if (currentTask.oneTime) {
        categories[catIdx].tasks.splice(tIdx, 1);
      } else {
        currentTask.completed = false;
        currentTask.completedAt = null;
      }
      saveCategories();
      renderCategories();
    }, msUntil);
  } else if (task.resetMode === 'daily' || task.resetMode === 'flexible' || task.resetMode === 'one-time') {
    const completedAt = task.completedAt;
    const completedDate = new Date(completedAt);
    if (Number.isNaN(completedDate.getTime())) return;

    const time = task.resetMode === 'one-time' ? task.resetValue || '00:00' : '00:00';
    const [resetHour, resetMinute] = time.split(':').map(Number);
    if (!Number.isInteger(resetHour) || !Number.isInteger(resetMinute)) return;

    const nextReset = new Date(completedDate);
    nextReset.setHours(resetHour, resetMinute, 0, 0);
    if (nextReset <= completedDate) nextReset.setDate(nextReset.getDate() + 1);
    const msUntil = Math.max(0, nextReset.getTime() - Date.now());

    setTimeout(() => {
      categories = JSON.parse(localStorage.getItem('categories')) || categories;
      const catIdx = categories.findIndex(c => c.id === catId);
      if (catIdx === -1) return;
      const tIdx = categories[catIdx].tasks.findIndex(t => t.id === taskId);
      if (tIdx === -1) return;

      const currentTask = categories[catIdx].tasks[tIdx];
      if (!currentTask.completed || currentTask.completedAt !== completedAt) return;

      if (currentTask.resetMode === 'one-time') {
        categories[catIdx].tasks.splice(tIdx, 1);
      } else {
        currentTask.completed = false;
        currentTask.completedAt = null;
      }
      saveCategories();
      renderCategories();
    }, msUntil);
  }
}

// Handle day/night theme toggle button and persistence
const themeBtn = document.getElementById('toggleThemeBtn');
function updateThemeBtnIcon() {
  const isNightMode = document.body.classList.contains('night-mode');
  const label = isNightMode ? 'Switch to day mode' : 'Switch to night mode';
  themeBtn.innerHTML = isNightMode
    ? `<svg class="theme-toggle-icon" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="4"></circle>
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42m-11.3 11.3-1.42 1.42"></path>
      </svg>`
    : `<svg class="theme-toggle-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z"></path>
      </svg>`;
  themeBtn.setAttribute('aria-label', label);
  themeBtn.title = label;
}
themeBtn.addEventListener('click', () => {
  document.body.classList.toggle('night-mode');
  localStorage.setItem('theme', document.body.classList.contains('night-mode') ? 'night' : 'day');
  updateThemeBtnIcon();
});

// On page load, set theme based on localStorage and update the button icon
if (localStorage.getItem('theme') === 'night') {
  document.body.classList.add('night-mode');
}
updateThemeBtnIcon();