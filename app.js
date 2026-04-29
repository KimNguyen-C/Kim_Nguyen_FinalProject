class Reminder {
  constructor(id, title, category, dueDate, notes, completed) {
    this.id = id;
    this.title = title;
    this.category = category || "General";
    this.dueDate = dueDate;
    this.notes = notes || "";
    this.completed = Number(completed);
  }

  getFormattedDate() {
    if (!this.dueDate) return "No due date";

    const date = new Date(this.dueDate);
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  }

  getStatusText() {
    return this.completed ? "Mark Incomplete" : "Mark Complete";
  }

  toggleStatus() {
    return this.completed ? 0 : 1;
  }
}

class StudentUser {
  constructor(name, preferredLanguage) {
    this.name = name;
    
  }

  updateLanguage(newLanguage) {
    this.preferredLanguage = newLanguage;
  }

  getProfileText() {
    return `Language preference: ${this.preferredLanguage}`;
  }
}

const taskForm = document.getElementById('taskForm');
const resetBtn = document.getElementById('resetBtn');
const taskList = document.getElementById('taskList');
const successBanner = document.getElementById('successBanner');
const taskCount = document.getElementById('taskCount');
const nextReminder = document.getElementById('nextReminder');
const emptyState = document.getElementById('emptyState');

const state = {
  tasks: [],
  user: new StudentUser('Kim Nguyen', 'English')
};

function showBanner(message, type = 'success') {
  successBanner.textContent = message;
  successBanner.className = `success-banner ${type}`;
  setTimeout(() => {
    successBanner.textContent = '';
    successBanner.className = 'success-banner';
  }, 2500);
}



function updateStats(tasks) {
  taskCount.textContent = tasks.length;

  const upcoming = tasks
    .filter((task) => task.dueDate)
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

  if (upcoming.length === 0) {
    nextReminder.textContent = 'No upcoming task';
  } else {
    nextReminder.textContent = `${upcoming[0].title} — ${upcoming[0].getFormattedDate()}`;
  }
}

function renderTasks(tasks) {
  taskList.innerHTML = '';

  if (tasks.length === 0) {
    emptyState.style.display = 'block';
    return;
  }

  emptyState.style.display = 'none';

  tasks.forEach((task) => {
    const taskCard = document.createElement('div');
    taskCard.className = 'task-item';
    taskCard.innerHTML = `
      <div class="task-meta">
        <h3>${task.title}</h3>
        <span class="task-category">${task.category || 'General'}</span>
      </div>
      <div class="task-details">
        <p>${task.notes || ''}</p>
        <p class="task-due">Due: ${task.getFormattedDate()}</p>
      </div>
      <div class="task-actions">
        <button class="btn-secondary complete-btn" data-id="${task.id}">${task.getStatusText()}</button>
        <button class="btn-secondary delete-btn" data-id="${task.id}">Delete</button>
      </div>
    `;

    if (task.completed) {
      taskCard.classList.add('task-completed');
    }

    taskList.appendChild(taskCard);
  });
}

async function loadTasks() {
  try {
    const response = await fetch('/api/tasks');
    const tasks = await response.json();

state.tasks = tasks.map((task) => {
  return new Reminder(
    task.id,
    task.title,
    task.category,
    task.dueDate,
    task.notes,
    task.completed
  );
});

renderTasks(state.tasks);
updateStats(state.tasks);
  } catch (error) {
    showBanner('Unable to load tasks.', 'error');
    console.error(error);
  }
}

async function saveTask(formData) {
  try {
    const response = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to save task');
    }

    const savedTask = await response.json();
    showBanner('Task saved successfully.');

    if (formData.phoneNumber) {
      try {
        const smsResponse = await fetch('/api/send-sms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phoneNumber: formData.phoneNumber,
            message: `Reminder: ${formData.title}${formData.dueDate ? ' due ' + formData.dueDate : ''}`
          })
        });

        if (!smsResponse.ok) {
          const smsError = await smsResponse.json();
          throw new Error(smsError.error || 'Unable to send SMS reminder.');
        }

        showBanner('Task saved and SMS reminder sent.');
      } catch (error) {
        showBanner(error.message, 'error');
        console.error('SMS failed:', error);
      }
    }

    taskForm.reset();
    loadTasks();
    return savedTask;
  } catch (error) {
    showBanner(error.message, 'error');
    console.error(error);
  }
}

async function updateTaskCompletion(id, completed) {
  try {
    const response = await fetch(`/api/tasks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed })
    });

    if (!response.ok) {
      throw new Error('Unable to update task status');
    }

    await response.json();
    loadTasks();
  } catch (error) {
    showBanner(error.message, 'error');
    console.error(error);
  }
}

async function deleteTask(id) {
  try {
    const response = await fetch(`/api/tasks/${id}`, {
      method: 'DELETE'
    });

    if (!response.ok) {
      throw new Error('Unable to delete task');
    }

    await response.json();
    showBanner('Task deleted.');
    loadTasks();
  } catch (error) {
    showBanner(error.message, 'error');
    console.error(error);
  }
}

function getFormData() {
  return {
    title: document.getElementById('title').value.trim(),
    category: document.getElementById('category').value,
    dueDate: document.getElementById('dueDate').value,
    phoneNumber: document.getElementById('phoneNumber').value.trim(),
    notes: document.getElementById('priority').value,
    completed: Number(document.getElementById('completed').value)
  };
}

function initializeEvents() {
  taskForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = getFormData();

    if (!data.title) {
      showBanner('Please enter a task title.', 'error');
      return;
    }

    saveTask(data);
  });

  resetBtn.addEventListener('click', () => {
    taskForm.reset();
    showBanner('Form cleared.');
  });

  taskList.addEventListener('click', (event) => {
    const target = event.target;
    const id = target.dataset.id;

    if (!id) return;

    if (target.classList.contains('complete-btn')) {
      const task = state.tasks.find((item) => String(item.id) === id);
      if (task) {
        updateTaskCompletion(id, task.toggleStatus());
      }
    }

    if (target.classList.contains('delete-btn')) {
      deleteTask(id);
    }
  });
}

window.addEventListener('DOMContentLoaded', () => {
  document.getElementById("studentName").textContent = state.user.name;
  document.getElementById("studentLanguage").textContent = state.user.getProfileText();

  initializeEvents();
  loadTasks();

  gsap.from(".card", {
    opacity: 0,
    y: 30,
    duration: 0.7,
    stagger: 0.15,
    ease: "power2.out"
  });
});
