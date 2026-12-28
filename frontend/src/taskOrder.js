const TASK_ORDER_KEY = 'pomodoro-task-order'

export function saveTaskOrder(tasks) {
  localStorage.setItem(TASK_ORDER_KEY, JSON.stringify(tasks.map((task) => task.id)))
}

// Tasks without a saved position go to the end.
export function applySavedOrder(tasks) {
  let ids = []
  try {
    const saved = JSON.parse(localStorage.getItem(TASK_ORDER_KEY))
    if (Array.isArray(saved)) ids = saved
  } catch {
    return tasks
  }

  const position = (task) => {
    const index = ids.indexOf(task.id)
    return index === -1 ? ids.length : index
  }
  return [...tasks].sort((a, b) => position(a) - position(b))
}

export function moveTask(tasks, taskId, toIndex) {
  const fromIndex = tasks.findIndex((task) => task.id === taskId)
  if (fromIndex === -1 || fromIndex === toIndex || toIndex < 0 || toIndex >= tasks.length) {
    return tasks
  }

  const next = [...tasks]
  const [moved] = next.splice(fromIndex, 1)
  next.splice(toIndex, 0, moved)
  return next
}
