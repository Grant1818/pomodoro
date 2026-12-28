import '../css/home.css'
import TaskCard from '../components/TaskCard'
import ProgressSummaryCard from '../components/ProgressSummaryCard'
import { projectFetch } from '../projectApi'
import TimerCard from '../components/TimerCard'
import {
  DEFAULT_BREAK_MINUTES,
  DEFAULT_WORK_MINUTES,
  getDefaultTimerState,
  minutesToSeconds,
} from '../components/timerState'
import { useCallback, useRef, useState } from 'react'
import '../css/redesign.css'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080').replace(/\/$/, '')

function getTaskProgress(task, timer, workSeconds) {
  const totalSeconds = task.estimatedPomodoros * workSeconds
  const remainingPomodoros = task.estimatedPomodoros - task.completedPomodoros
  if (remainingPomodoros <= 0) {
    return { doneSeconds: totalSeconds, totalSeconds, remainingMinutes: 0 }
  }

  // A break doesn't count towards the next pomodoro.
  const sessionSecondsLeft = timer?.mode === 'work' ? timer.secondsRemaining : workSeconds
  return {
    doneSeconds: task.completedPomodoros * workSeconds + Math.max(0, workSeconds - sessionSecondsLeft),
    totalSeconds,
    remainingMinutes: Math.ceil(sessionSecondsLeft / 60) + (remainingPomodoros - 1) * (workSeconds / 60),
  }
}

function Home() 
{
  const [tasks, setTasks] = useState([])
  // Which task the timer is currently targeting.
  const [selectedTaskId, setSelectedTaskId] = useState(null)
  // Per-task timer state: { [taskId]: { secondsRemaining, mode, isRunning } }
  const [taskTimers, setTaskTimers] = useState({})
  const [workDurationMinutes, setWorkDurationMinutes] = useState(DEFAULT_WORK_MINUTES)
  const [breakDurationMinutes, setBreakDurationMinutes] = useState(DEFAULT_BREAK_MINUTES)
  const completionInFlightRef = useRef(new Set())

  const hasValidManualSelection = selectedTaskId != null && tasks.some((task) => task.id === selectedTaskId)
  const effectiveSelectedTaskId = tasks.length === 1
    ? tasks[0].id
    : hasValidManualSelection
      ? selectedTaskId
      : null

  const workSeconds = minutesToSeconds(workDurationMinutes)

  const selectedTask = tasks.find((t) => t.id === effectiveSelectedTaskId) ?? null
  const [progressScope, setProgressScope] = useState('task')

  const handleSelectTask = useCallback((nextTaskId) => {
    setTaskTimers((prev) => {
      if (
        effectiveSelectedTaskId == null
        || nextTaskId == null
        || effectiveSelectedTaskId === nextTaskId
      ) {
        return prev
      }

      const currentTaskTimer = prev[effectiveSelectedTaskId]
      if (!currentTaskTimer || currentTaskTimer.mode !== 'break') {
        return prev
      }

      return {
        ...prev,
        [nextTaskId]: {
          ...currentTaskTimer,
        },
      }
    })

    setSelectedTaskId(nextTaskId)
  }, [effectiveSelectedTaskId])

  const tasksInScope = progressScope === 'all' ? tasks : selectedTask ? [selectedTask] : []
  const progress = tasksInScope.map((task) => getTaskProgress(task, taskTimers[task.id], workSeconds))
  const doneSeconds = progress.reduce((sum, item) => sum + item.doneSeconds, 0)
  const totalSeconds = progress.reduce((sum, item) => sum + item.totalSeconds, 0)
  const completionPercentage = totalSeconds ? Math.min(100, Math.round((doneSeconds / totalSeconds) * 100)) : 0
  const remainingMinutes = progress.reduce((sum, item) => sum + item.remainingMinutes, 0)

  let scopeDescription = selectedTask ? `Showing: ${selectedTask.name}` : ''
  if (progressScope === 'all' && tasks.length > 0) {
    scopeDescription = `Showing: all ${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'} combined`
  }

  // Called by TimerCard when a 25-minute work session ends for a task.
  const handlePomodoroComplete = useCallback(async (taskId) => {
    if (completionInFlightRef.current.has(taskId)) {
      return
    }

    completionInFlightRef.current.add(taskId)

    try {
      const response = await projectFetch(`${API_BASE_URL}/api/projects/${taskId}/completePomodoro`, {
        method: 'PUT',
      })
      if (response.ok) {
        await response.json()
        setTasks((prev) =>
          prev.map((t) =>
            t.id === taskId ? { ...t, completedPomodoros: t.completedPomodoros + 1 } : t,
          ),
        )
      }
    } catch (e) {
      console.error('Failed to record completed pomodoro', e)
    } finally {
      completionInFlightRef.current.delete(taskId)
    }
  }, [])

  return (
    <main className="home-page">
      <header className="workspace-header">
        <div className="workspace-header__brand"><span className="workspace-header__mark" aria-hidden="true"></span> POMODORO<span className="workspace-header__period">.</span></div>
        <span className="workspace-header__label">A LITTLE STRUCTURE. A LOT MORE FOCUS.</span>
      </header>
      <div className="home-page__content">
        <TimerCard
          selectedTaskId={effectiveSelectedTaskId}
          taskTimers={taskTimers}
          onTaskTimersChange={setTaskTimers}
          onPomodoroComplete={handlePomodoroComplete}
          workDurationMinutes={workDurationMinutes}
          breakDurationMinutes={breakDurationMinutes}
          onTimerSettingsSave={({ nextWorkMinutes, nextBreakMinutes }) => {
            setWorkDurationMinutes(nextWorkMinutes)
            setBreakDurationMinutes(nextBreakMinutes)
          }}
        />
        <TaskCard
          title="Tasks"
          buttonLabel="Add Task +"
          tasks={tasks}
          onTasksChange={setTasks}
          selectedTaskId={effectiveSelectedTaskId}
          onSelectTask={handleSelectTask}
          workDurationMinutes={workDurationMinutes}
        />
        <ProgressSummaryCard
          scope={progressScope}
          onScopeChange={setProgressScope}
          scopeDescription={scopeDescription}
          completionPercentage={completionPercentage}
          remainingMinutes={remainingMinutes}
          isTimerPaused={effectiveSelectedTaskId != null ? !(taskTimers[effectiveSelectedTaskId]?.isRunning ?? false) : true}
        />
      </div>
      <section className="focus-guide" aria-labelledby="focus-guide-title">
        <div className="focus-guide__heading">
          <p className="focus-guide__eyebrow">A SIMPLE WAY TO FOCUS</p>
          <h2 id="focus-guide-title">What is Pomodoro?</h2>
          <p>One task, one timer, one break at a time.</p>
        </div>
        <div className="focus-guide__steps">
          <div className="focus-guide__step">
            <span className="focus-guide__number">01</span>
            <h3>Work in intervals</h3>
            <p>Choose a task and focus for 25 minutes. That is one pomodoro.</p>
          </div>
          <div className="focus-guide__step">
            <span className="focus-guide__number">02</span>
            <h3>Take a break</h3>
            <p>Rest for 5 minutes, then repeat. After four pomodoros, take a longer break.</p>
          </div>
          <div className="focus-guide__step">
            <span className="focus-guide__number">03</span>
            <h3>Why it helps</h3>
            <p>Short breaks can reduce fatigue and help you recharge. The timing is a starting point, not a proven formula.</p>
          </div>
        </div>
      </section>
    </main>
  )
}

export default Home
