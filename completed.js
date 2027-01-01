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
catTitleRow.className = 'd-flex align-items-center mb-2';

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
      appendScheduleDetails(details, getTaskWithSchedule(task));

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

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'btn btn-sm btn-danger completed-task-delete';
      deleteBtn.textContent = 'X';

      deleteBtn.addEventListener('click', () => {
        completedTasks = completedTasks.filter(
          (t) => !(t.task === task.task && t.completedAt === task.completedAt && t.category === task.category)
        );
        localStorage.setItem('completedTasks', JSON.stringify(completedTasks));
        render();
      });

      // Flex alignment for timestamp
      li.appendChild(details);
      li.appendChild(timestamp);
      li.appendChild(deleteBtn);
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

function appendScheduleDetails(container, task) {
  if (task.resetMode === 'flexible') return;

  const schedule = document.createElement('small');
  schedule.className = 'completed-task-schedule';

  if (task.oneTime || task.resetMode === 'one-time') {
    schedule.textContent = 'One-time';
    container.appendChild(schedule);
    if (task.resetMode === 'one-time' && task.resetValue) {
      const time = document.createElement('small');
      time.className = 'completed-task-schedule';
      time.textContent = `@${formatTimeOfDay(task.resetValue)}`;
      container.appendChild(time);
    }
    return;
  }

  if (!task.resetMode) {
    schedule.textContent = 'Not recorded';
    container.appendChild(schedule);
    return;
  }

  if (task.resetMode === 'days') {
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const days = Array.isArray(task.resetDays)
      ? task.resetDays.filter(day => Number.isInteger(day) && day >= 0 && day < dayNames.length)
      : [];
    const completedDate = new Date(task.completedAt);
    const completedDay = Number.isNaN(completedDate.getTime()) ? null : completedDate.getDay();
    const includesCompletedDay = days.includes(completedDay);

    schedule.appendChild(document.createTextNode('Specific days: '));
    days.forEach((day, index) => {
      if (index > 0) schedule.appendChild(document.createTextNode(', '));
      if (day === completedDay) {
        const highlightedDay = document.createElement('strong');
        highlightedDay.textContent = dayNames[day];
        schedule.appendChild(highlightedDay);
      } else {
        schedule.appendChild(document.createTextNode(dayNames[day]));
      }
    });

    const weekInterval = Number(task.resetWeekInterval);
    if (weekInterval > 1) {
      const startDate = formatDateOnly(task.resetStartDate);
      schedule.appendChild(document.createTextNode(
        ` · Every ${weekInterval} weeks${startDate ? ` (starting ${startDate})` : ''}`
      ));
    }

    if (days.length > 1 && completedDay !== null && !includesCompletedDay) {
      schedule.appendChild(document.createTextNode(' · Completed '));
      const completedDayLabel = document.createElement('strong');
      completedDayLabel.textContent = dayNames[completedDay];
      schedule.appendChild(completedDayLabel);
    }
  } else if (task.resetMode === 'interval') {
    schedule.textContent = `Interval: ${formatInterval(task.resetValue)}`;
  } else if (task.resetMode === 'time') {
    schedule.textContent = `Time of Day: ${formatTimeOfDay(task.resetValue)}`;
  } else if (task.resetMode === 'daily') {
    schedule.textContent = 'Daily';
  } else {
    schedule.textContent = 'Not recorded';
  }

  container.appendChild(schedule);
  if (task.resetMode === 'days' && task.resetTime) {
    const time = document.createElement('small');
    time.className = 'completed-task-schedule';
    time.textContent = `@${formatTimeOfDay(task.resetTime)}`;
    container.appendChild(time);
  }
}

function formatInterval(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return 'Not set';
  if (ms % 86400000 === 0) return `${ms / 86400000} ${ms === 86400000 ? 'day' : 'days'}`;
  if (ms % 3600000 === 0) {
    const hours = ms / 3600000;
    return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  }
  if (ms % 60000 === 0) {
    const minutes = ms / 60000;
    return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
  }
  return `${ms} ms`;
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

function formatDateOnly(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!match) return '';

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(0);
  date.setFullYear(year, month, day);
  date.setHours(0, 0, 0, 0);
  if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) return '';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}


render();

// Toggle theme functionality
const themeBtn = document.getElementById('toggleThemeBtn');
function updateThemeBtnText() {
  themeBtn.textContent = document.body.classList.contains('night-mode') ? 'Day' : 'Night';
}
themeBtn.addEventListener('click', () => {
  document.body.classList.toggle('night-mode');
  localStorage.setItem('theme', document.body.classList.contains('night-mode') ? 'night' : 'day');
  updateThemeBtnText();
});

if (localStorage.getItem('theme') === 'night') {
  document.body.classList.add('night-mode');
}
updateThemeBtnText();

