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

  for (const [category, tasks] of Object.entries(grouped)) {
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
    ul.className = 'list-group';

    tasks.forEach((task) => {
      const li = document.createElement('li');
      li.className = 'list-group-item d-flex align-items-center';

      const taskText = document.createElement('span');
      taskText.textContent = task.task;

      const details = document.createElement('span');
      details.className = 'flex-grow-1 d-flex flex-column';
      details.appendChild(taskText);
      appendScheduleDetails(details, getTaskWithSchedule(task));

      const timestamp = document.createElement('span');
      timestamp.className = 'completed-task-time';
      const dateObj = new Date(task.completedAt);
      timestamp.textContent = dateObj.toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: getTimeFormat()
});

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'btn btn-sm btn-danger ms-3';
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
    oneTime: savedTask.oneTime
  };
}

function appendScheduleDetails(container, task) {
  const schedule = document.createElement('small');
  schedule.className = 'completed-task-schedule';
  const legacyOneTimePrefix = task.oneTime && task.resetMode !== 'one-time' ? 'One-time · ' : '';

  if (!task.resetMode) {
    schedule.textContent = 'Schedule: Not recorded';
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

    schedule.appendChild(document.createTextNode(`Schedule: ${legacyOneTimePrefix}Specific days: `));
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

    if (completedDay !== null && !includesCompletedDay) {
      schedule.appendChild(document.createTextNode(' · Completed '));
      const completedDayLabel = document.createElement('strong');
      completedDayLabel.textContent = dayNames[completedDay];
      schedule.appendChild(completedDayLabel);
    }
  } else if (task.resetMode === 'interval') {
    schedule.textContent = `Schedule: ${legacyOneTimePrefix}Interval: ${formatInterval(task.resetValue)}`;
  } else if (task.resetMode === 'time') {
    schedule.textContent = `Schedule: ${legacyOneTimePrefix}Time of Day: ${task.resetValue || 'Not set'}`;
  } else if (task.resetMode === 'daily') {
    schedule.textContent = 'Schedule: Daily';
  } else if (task.resetMode === 'one-time') {
    schedule.textContent = 'Schedule: One-time';
  } else {
    schedule.textContent = 'Schedule: Not recorded';
  }

  container.appendChild(schedule);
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

// Time format toggle
const timeFormatBtn = document.getElementById('toggleTimeFormatBtn');
function getTimeFormat() {
  return localStorage.getItem('timeFormat') === '24' ? false : true; // hour12: true for 12h, false for 24h
}
function updateTimeFormatBtnText() {
  timeFormatBtn.textContent = getTimeFormat() ? '24h' : '12h';
}
timeFormatBtn.addEventListener('click', () => {
  const current = localStorage.getItem('timeFormat');
  localStorage.setItem('timeFormat', current === '24' ? '12' : '24');
  updateTimeFormatBtnText();
  render();
});
updateTimeFormatBtnText();

