const container = document.getElementById('completedTasksContainer');
const toggleBtn = document.getElementById('toggleCollapseBtn');

// Load completed tasks from localStorage
let completedTasks = JSON.parse(localStorage.getItem('completedTasks')) || [];
const categories = JSON.parse(localStorage.getItem('categories')) || [];

function render() {
  container.innerHTML = '';

  if (completedTasks.length === 0) {
    container.textContent = 'No completed tasks yet.';
    return;
  }

  // Group completed tasks by category
  const grouped = completedTasks.reduce((acc, task) => {
    if (!acc[task.category]) {
      acc[task.category] = [];
    }
    acc[task.category].push(task);
    return acc;
  }, {});

  const sortedGroups = Object.entries(grouped)
    .map(([category, tasks]) => ({
      category,
      tasks: tasks.sort((a, b) => completionTimestamp(b) - completionTimestamp(a))
    }))
    .sort((a, b) => completionTimestamp(b.tasks[0]) - completionTimestamp(a.tasks[0]));

  for (const { category, tasks } of sortedGroups) {
    const catSection = document.createElement('section');
    catSection.className = 'mb-4';

const catTitleRow = document.createElement('div');
catTitleRow.className = 'd-flex align-items-center mb-2 completed-task-category-header';

const leftGroup = document.createElement('div');
leftGroup.className = 'd-flex align-items-center';

const catTitle = document.createElement('h3');
catTitle.textContent = category;
catTitle.className = 'mb-0';

const collapseBtn = document.createElement('button');
collapseBtn.className = 'btn btn-sm btn-outline-secondary ms-2';
collapseBtn.textContent = '-';

let isCollapsed = false;
collapseBtn.addEventListener('click', () => {
  isCollapsed = !isCollapsed;
  collapsibleDiv.style.display = isCollapsed ? 'none' : '';
  collapseBtn.textContent = isCollapsed ? '+' : '-';
});

leftGroup.appendChild(catTitle);
leftGroup.appendChild(collapseBtn);

const deleteCategoryBtn = document.createElement('button');
deleteCategoryBtn.className = 'btn btn-danger btn-sm ms-auto';
deleteCategoryBtn.textContent = 'Delete Category';

deleteCategoryBtn.addEventListener('click', () => {
  if (confirm(`Delete all completed tasks in "${category}"?`)) {
    // Remove all tasks in this category from completedTasks
    completedTasks = completedTasks.filter(task => task.category !== category);
    localStorage.setItem('completedTasks', JSON.stringify(completedTasks));
    render();
  }
});

catTitleRow.appendChild(leftGroup);
catTitleRow.appendChild(deleteCategoryBtn);
catSection.appendChild(catTitleRow);

// Collapsible content
const collapsibleDiv = document.createElement('div');
collapsibleDiv.className = 'collapsible-section';

    const ul = document.createElement('ul');
    ul.className = 'list-group completed-task-grid';

    tasks.forEach((task) => {
      const li = document.createElement('li');
      li.className = 'list-group-item completed-task-card';

      const taskText = document.createElement('span');
      taskText.className = 'completed-task-name';
      taskText.textContent = task.task;

      const details = document.createElement('span');
      details.className = 'completed-task-details';
      details.appendChild(taskText);

      const timestamp = document.createElement('span');
      timestamp.className = 'completed-task-time';
      const dateObj = new Date(task.completedAt);
      timestamp.textContent = dateObj.toLocaleString(undefined, {
        weekday: 'long',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });

      const actions = document.createElement('div');
      actions.className = 'completed-task-actions';
      const scheduleBadge = createTaskScheduleBadge(getTaskWithSchedule(task));
      if (scheduleBadge) actions.appendChild(scheduleBadge);

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'btn btn-link p-0 completed-task-delete';
      deleteBtn.type = 'button';
      deleteBtn.setAttribute('aria-label', 'Delete completed task');
      deleteBtn.innerHTML = `
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M2.5 3.5h11M6 3.5V2h4v1.5m-6 0 .6 10h6.8l.6-10M6.5 6v5m3-5v5" />
        </svg>
      `;

      deleteBtn.addEventListener('click', () => {
        completedTasks = completedTasks.filter(
          (t) => !(t.task === task.task && t.completedAt === task.completedAt && t.category === task.category)
        );
        localStorage.setItem('completedTasks', JSON.stringify(completedTasks));
        render();
      });

      li.appendChild(details);
      li.appendChild(timestamp);
      actions.appendChild(deleteBtn);
      li.appendChild(actions);
      ul.appendChild(li);
    });

    collapsibleDiv.appendChild(ul);
    catSection.appendChild(collapsibleDiv);
    container.appendChild(catSection);
  }
}

function completionTimestamp(task) {
  const timestamp = Date.parse(task.completedAt);
  return Number.isFinite(timestamp) ? timestamp : Number.NEGATIVE_INFINITY;
}

function getTaskWithSchedule(completedTask) {
  if (completedTask.resetMode) return completedTask;

  const category = categories.find(item => item.name === completedTask.category);
  const savedTask = category?.tasks?.find(item => item.text === completedTask.task);
  if (!savedTask) return completedTask;

  return {
    ...completedTask,
    resetMode: savedTask.resetMode,
    resetValue: savedTask.resetValue,
    resetDays: savedTask.resetDays,
    resetTime: savedTask.resetTime,
    resetWeekInterval: savedTask.resetWeekInterval,
    resetStartDate: savedTask.resetStartDate,
    oneTime: savedTask.oneTime
  };
}

function createTaskScheduleBadge(task) {
  const label = formatTaskSchedule(task);
  if (!label) return null;

  const badge = document.createElement('span');
  badge.className = 'badge bg-secondary task-schedule-badge completed-task-schedule-badge';
  badge.textContent = label;
  return badge;
}

function formatTaskSchedule(task) {
  if (task.resetMode === 'flexible') return '';
  if (task.oneTime || task.resetMode === 'one-time') return 'One-time';
  if (task.resetMode === 'daily') return 'Daily';
  if (task.resetMode === 'interval') return formatResetTime(task.resetValue);
  if (task.resetMode === 'time' && task.resetValue) return `@${formatTimeOfDay(task.resetValue)}`;
  if (task.resetMode === 'days' && task.resetDays?.length) {
    const scheduleTime = task.resetTime ? formatTimeOfDay(task.resetTime) : '';
    return `${formatResetDays(task.resetDays, task.resetWeekInterval || 1)}${scheduleTime ? ` @${scheduleTime}` : ''}`;
  }
  if (!task.resetMode) return 'Not recorded';
  return '';
}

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

function formatTimeOfDay(value) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value || '');
  if (!match) return 'Not set';

  const time = new Date();
  time.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return time.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

render();

// Toggle theme functionality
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

if (localStorage.getItem('theme') === 'night') {
  document.body.classList.add('night-mode');
}
updateThemeBtnIcon();

