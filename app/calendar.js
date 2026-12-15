import { createMeetingHub } from './meeting-hub.js'

const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const dateKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const taskId = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : `task-${Date.now()}-${Math.random().toString(16).slice(2)}`)
const PLAN_CATEGORIES = [
  { type: 'article', label: '推文', icon: '📝', unit: '篇' },
  { type: 'video', label: '视频', icon: '🎬', unit: '条' },
  { type: 'live', label: '直播 / 活动', icon: '🔴', unit: '场' },
  { type: 'meeting', label: '运营会议', icon: '📅', unit: '场' },
  { type: 'other', label: '其他', icon: '📌', unit: '项' },
]

export async function mountCalendar(root, api) {
  let selected = dateKey(new Date()), current = new Date(), plans = [], closed = false, meetingHub = null
  const expanded = new Set()
  const meetingTasks = plan => Array.isArray(plan?.tasks) ? plan.tasks : []
  const activeTasks = plan => meetingTasks(plan).filter(task => !task.done)
  const meetingUrl = plan => plan?.joinUrl || plan?.meetingUrl || (/^https?:\/\//i.test(plan?.location || '') ? plan.location : '')
  const refresh = async () => { const result = await api.getPlans(); plans = Array.isArray(result) ? result : result.plans || []; render() }
  const run = async fn => { try { await fn(); await refresh() } catch (error) { alert(error.message) } }

  function edit(plan = {}) {
    const dialog = document.createElement('dialog'); dialog.className = 'calendar-dialog'
    const initialDate = plan.id ? (plan.date || '') : selected
    const typeOptions = PLAN_CATEGORIES.map(({ type, label }) => `<option value="${type}">${label}</option>`).join('')
    const legacyUrl = /^https?:\/\//i.test(plan.location || '') ? plan.location : ''
    dialog.innerHTML = `<form method="dialog"><h2>${plan.id ? '编辑计划' : '新增计划'}</h2><label>日期（可选）<input name="date" type="date" value="${esc(initialDate)}"></label><label>时间（可选）<input name="time" type="time" value="${esc(plan.time || '')}"></label><label>类型<select name="type">${typeOptions}</select></label><label>名称<input name="title" value="${esc(plan.title || '')}" required maxlength="200"></label><label>地点（可选）<input name="location" value="${esc(legacyUrl ? '' : plan.location || '')}" maxlength="300"></label><div class="meeting-fields"><label>会议链接（必填，填写后才能打开）<input name="meetingUrl" type="url" value="${esc(plan.meetingUrl || legacyUrl)}" maxlength="300" placeholder="https://meeting.tencent.com/..." required></label><label>会议号（可选）<input name="meetingCode" value="${esc(plan.meetingCode || '')}" maxlength="80"></label><label>结束时间（可选）<input name="endTime" type="time" value="${esc(plan.endTime || '')}"></label></div><label>参与人（可选）<input name="participants" value="${esc(plan.participants || '')}" maxlength="300"></label><label>备注（可选）<textarea name="notes" maxlength="1000">${esc(plan.notes || '')}</textarea></label><div class="dialog-actions"><button value="cancel" formnovalidate>取消</button><button value="save" class="primary">保存</button></div></form>`
    const form = dialog.querySelector('form'), type = dialog.querySelector('[name=type]'), fields = dialog.querySelector('.meeting-fields'), meetingUrlInput = dialog.querySelector('[name=meetingUrl]')
    type.value = plan.type || 'article'
    const toggleFields = () => { fields.hidden = type.value !== 'meeting'; meetingUrlInput.required = type.value === 'meeting' }
    toggleFields(); type.addEventListener('change', toggleFields)
    root.append(dialog)
    dialog.addEventListener('close', () => {
      if (dialog.returnValue === 'save') {
        const data = Object.fromEntries(new FormData(form)); data.tasks = plan.tasks || []
        if (data.type === 'meeting' && !data.meetingUrl.trim()) { dialog.remove(); alert('请先填写腾讯会议链接，提交后才能打开会议'); return }
        if (data.date) { selected = data.date; current = new Date(`${selected}T12:00:00`); api.setCalendarContext?.(selected).catch(() => {}) }
        if (data.type !== 'meeting') { delete data.meetingUrl; delete data.meetingCode; delete data.endTime }
        const save = async () => {
          if (data.type === 'meeting' && data.meetingCode && !data.joinUrl) {
            try {
              const resolved = await meetingHub?.resolveMeetingCode(data.meetingCode)
              if (resolved) { data.joinUrl = resolved.joinUrl || ''; data.meetingId = resolved.id || ''; data.meetingCode = resolved.meetingCode || data.meetingCode }
            } catch (error) { console.warn('无法通过会议号查询腾讯会议', error) }
          }
          return plan.id ? api.updatePlan(plan.id, data, plan.version) : api.createPlan(data)
        }
        run(save)
      }
      dialog.remove()
    })
    dialog.showModal()
  }

  function meetingCard(plan) {
    const tasks = meetingTasks(plan), done = tasks.filter(task => task.done).length, open = expanded.has(plan.id), link = meetingUrl(plan)
    return `<article class="meeting-card ${open ? 'is-open' : ''}"><div class="meeting-head"><button class="meeting-toggle" data-toggle="${esc(plan.id)}" aria-expanded="${open}">${open ? '▾' : '▸'}</button><div class="meeting-title"><strong>📅 ${esc(plan.title)}</strong><small>${esc(plan.time || '时间未设置')}${plan.endTime ? ` - ${esc(plan.endTime)}` : ''} · ${done}/${tasks.length} 项已完成</small></div><div class="meeting-actions">${link || plan.meetingCode ? `<button data-local-join="${esc(plan.id)}">打开腾讯会议</button>` : ''}<button data-add-task="${esc(plan.id)}">＋ 待办</button><button data-edit="${esc(plan.id)}">编辑</button><button data-delete="${esc(plan.id)}">删除</button></div></div>${open ? `<ul class="task-list">${tasks.map(task => `<li><label><input type="checkbox" data-task="${esc(plan.id)}" data-task-id="${esc(task.id)}" ${task.done ? 'checked' : ''}><span class="${task.done ? 'done' : ''}">${esc(task.title)}</span></label><button data-edit-task="${esc(plan.id)}" data-task-id="${esc(task.id)}">编辑</button></li>`).join('') || '<li class="muted">暂无待办</li>'}<li><button class="add-task-link" data-add-task="${esc(plan.id)}">＋ 添加待办</button></li></ul>` : ''}</article>`
  }

  function render() {
    const y = current.getFullYear(), m = current.getMonth(), first = new Date(y, m, 1).getDay(), count = new Date(y, m + 1, 0).getDate()
    const monthly = plans.filter(plan => plan.date?.startsWith(`${y}-${String(m + 1).padStart(2, '0')}`)), dayPlans = plans.filter(plan => plan.date === selected), unassigned = plans.filter(plan => !plan.date), meetings = dayPlans.filter(plan => plan.type === 'meeting'), other = dayPlans.filter(plan => plan.type !== 'meeting')
    const icons = Object.fromEntries(PLAN_CATEGORIES.map(({ type, icon }) => [type, icon])), labels = Object.fromEntries(PLAN_CATEGORIES.map(({ type, label }) => [type, label])), weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'], today = dateKey(new Date())
    const stats = PLAN_CATEGORIES.map(({ type, label, unit }) => { const n = monthly.filter(p => p.type === type).length; return `<div class="overview-row"><span class="type-icon type-${type}">${icons[type]}</span><div><strong>${label}</strong><small>本月 ${n} ${unit} · 占比 ${monthly.length ? Math.round(n / monthly.length * 100) : 0}%</small></div></div>` }).join('') + `<div class="overview-row"><span class="type-icon type-done">✅</span><div><strong>已完成</strong><small>${monthly.filter(plan => plan.done).length} / ${monthly.length} 项已完成</small></div></div>`
    const quickInsert = PLAN_CATEGORIES.map(({ type, label, icon }) => `<button type="button" data-quick="${type}">${icon} 新建${type === 'other' ? '其他事项' : `${label}计划`}</button>`).join('')
    const selectedDate = new Date(`${selected}T12:00:00`)
    const visibleTodoPlans = plans.filter(plan => activeTasks(plan).length && (!plan.date || plan.date >= today))
    const taskSection = `<section class="all-todos"><div class="agenda-head"><div><h2>待办列表</h2><span>所有计划中尚未完成的待办事项</span></div></div>${visibleTodoPlans.length ? visibleTodoPlans.map(plan => `<div class="todo-group"><div class="todo-group-head"><strong>${esc(plan.title)}</strong><small>${esc(plan.date || '待安排日期')}</small><button type="button" data-add-task="${esc(plan.id)}">＋ 待办</button></div><ul class="task-list">${activeTasks(plan).map(task => `<li><label><input type="checkbox" data-task="${esc(plan.id)}" data-task-id="${esc(task.id)}"><span>${esc(task.title)}</span></label><button type="button" data-edit-task="${esc(plan.id)}" data-task-id="${esc(task.id)}">编辑</button></li>`).join('')}</ul></div>`).join('') : '<p class="side-empty">暂无待办，可在计划中添加</p>'}</section>`
    const unassignedMarkup = unassigned.length ? `<section class="day-agenda unassigned-agenda"><div class="agenda-head"><div><h2>待安排日期</h2><span>${unassigned.length} 项未设置日期</span></div></div><div class="agenda-list">${unassigned.filter(plan => plan.type === 'meeting').map(meetingCard).join('')}${unassigned.filter(plan => plan.type !== 'meeting').map(plan => `<div class="plan-row"><span>${esc(plan.title)}</span><small>日期未设置</small><div><button data-add-task="${esc(plan.id)}">＋ 待办</button><button data-edit="${esc(plan.id)}">编辑</button><button data-delete="${esc(plan.id)}">删除</button></div></div>`).join('')}</div></section>` : ''
    root.innerHTML = `<div class="calendar-layout"><section class="calendar-panel calendar-main"><div class="calendar-header"><div class="calendar-heading"><h1>📅 ${y}年${m + 1}月 · 运营排期</h1><span>选择日期查看计划</span></div><div class="calendar-controls"><button data-action="prev">‹ 上月</button><b>${y}年${m + 1}月</b><button data-action="next">下月 ›</button><button data-action="today">今天</button><button data-action="new" class="primary">＋ 插入计划</button></div></div>${meetingHub ? meetingHub.markup() : ''}<div class="calendar-week">${weekdays.map(day => `<b>${day}</b>`).join('')}</div><div class="calendar-grid">${Array.from({ length: first }, () => '<div class="calendar-empty"></div>').join('')}${Array.from({ length: count }, (_, i) => { const key = dateKey(new Date(y, m, i + 1)), items = plans.filter(plan => plan.date === key); return `<button class="calendar-day ${key === selected ? 'selected' : ''} ${key === today ? 'today' : ''}" data-date="${key}"><strong>${i + 1} <small>${weekdays[new Date(y, m, i + 1).getDay()]}</small>${key === today ? ' <em>今天</em>' : ''}</strong>${items.slice(0, 3).map(plan => `<span class="plan-chip type-${esc(plan.type)} ${plan.done ? 'done' : ''}" title="${esc(plan.title)}">${plan.done ? '✓' : icons[plan.type] || icons.other} ${esc(plan.title)}${plan.time ? ` · ${esc(plan.time)}` : ''}</span>`).join('')}${items.length > 3 ? `<small>＋${items.length - 3} 条</small>` : ''}${!items.length ? '<span class="day-empty">点击安排计划</span>' : ''}</button>` }).join('')}</div>${taskSection}${unassignedMarkup}</section><aside class="calendar-side"><section class="calendar-panel side-section"><div class="side-head"><h2>📌 ${selectedDate.getMonth() + 1}月${selectedDate.getDate()}日${selected === today ? '（今天）' : ''}计划</h2><button data-action="new">＋ 新建</button></div><div class="side-list">${meetings.map(meetingCard).join('')}${other.map(plan => `<div class="side-plan"><span class="type-icon type-${esc(plan.type)}">${icons[plan.type] || icons.other}</span><div class="side-plan-info"><label><input type="checkbox" data-done="${esc(plan.id)}" ${plan.done ? 'checked' : ''}><strong class="${plan.done ? 'done' : ''}">${esc(plan.title)}${plan.time ? ` · ${esc(plan.time)}` : ''}</strong></label><small>${labels[plan.type] || labels.other} · ${plan.done ? '已完成' : '待执行'}</small></div><div class="side-plan-actions"><button data-add-task="${esc(plan.id)}">＋ 待办</button><button data-edit="${esc(plan.id)}">编辑</button><button data-delete="${esc(plan.id)}">删除</button></div></div>`).join('')}${!dayPlans.length ? '<p class="side-empty">当天暂无排期，点击「＋ 插入计划」添加</p>' : ''}</div></section><section class="calendar-panel side-section"><div class="side-head"><h2>📊 本月排期概览</h2></div><div class="side-list">${stats}<div class="overview-extra">未设日期 ${unassigned.length} 项</div></div></section><section class="calendar-panel side-section"><div class="side-head"><h2>⚡ 快捷插入</h2></div><div class="quick-plans">${quickInsert}</div></section></aside></div>`
  }

  const promptTask = (plan, task = {}) => {
    const dialog = document.createElement('dialog'); dialog.className = 'calendar-dialog'
    dialog.innerHTML = `<form method="dialog"><h2>${task.id ? '修改待办' : '添加待办'}</h2><label>待办内容<input name="title" value="${esc(task.title || '')}" maxlength="200" required autofocus></label><div class="dialog-actions"><button value="cancel" formnovalidate>取消</button><button value="save" class="primary">保存</button></div></form>`
    const form = dialog.querySelector('form'); root.append(dialog)
    dialog.addEventListener('close', () => {
      if (dialog.returnValue === 'save') {
        const title = new FormData(form).get('title')?.toString().trim()
        if (title) {
          const tasks = meetingTasks(plan).map(item => item.id === task.id ? { ...item, title } : item)
          if (!task.id) tasks.push({ id: taskId(), title, done: false })
          run(() => api.updatePlan(plan.id, { tasks }, plan.version))
        }
      }
      dialog.remove()
    })
    dialog.showModal()
  }
  const onClick = e => {
    const target = e.target.closest('button'); if (!target) return
    if (target.dataset.date) { selected = target.dataset.date; api.setCalendarContext?.(selected).catch(() => {}); render() }
    if (target.dataset.action === 'prev') { current = new Date(current.getFullYear(), current.getMonth() - 1, 1); render() }
    if (target.dataset.action === 'next') { current = new Date(current.getFullYear(), current.getMonth() + 1, 1); render() }
    if (target.dataset.action === 'today') { current = new Date(); selected = dateKey(current); api.setCalendarContext?.(selected).catch(() => {}); render() }
    if (target.dataset.action === 'new') { e.preventDefault(); edit(); return }
    if (target.dataset.quick) { e.preventDefault(); edit({ type: target.dataset.quick }); return }
    if (target.dataset.toggle) { expanded.has(target.dataset.toggle) ? expanded.delete(target.dataset.toggle) : expanded.add(target.dataset.toggle); render() }
    if (target.dataset.addTask) { e.preventDefault(); const plan = plans.find(item => item.id === target.dataset.addTask); if (plan) promptTask(plan); return }
    if (target.dataset.editTask) { e.preventDefault(); const plan = plans.find(item => item.id === target.dataset.editTask), task = plan && meetingTasks(plan).find(item => item.id === target.dataset.taskId); if (plan && task) promptTask(plan, task); return }
    if (target.dataset.edit) edit(plans.find(plan => plan.id === target.dataset.edit))
    if (target.dataset.localJoin) { const plan = plans.find(item => item.id === target.dataset.localJoin); if (plan && meetingUrl(plan)) meetingHub?.openMeeting(plan); else if (plan) alert('请先编辑计划并填写腾讯会议链接') }
    if (target.dataset.localCopy) {
      const plan = plans.find(item => item.id === target.dataset.localCopy)
      if (plan?.meetingCode) Promise.resolve().then(() => navigator.clipboard.writeText(plan.meetingCode)).catch(() => window.prompt('请复制会议号', plan.meetingCode))
    }
    if (target.dataset.delete) { const plan = plans.find(item => item.id === target.dataset.delete), message = meetingTasks(plan || {}).length ? `删除“${plan.title}”及其 ${meetingTasks(plan).length} 条待办？此操作无法通过日历撤销。` : '确定删除这条计划吗？'; if (confirm(message)) run(() => api.deletePlan(target.dataset.delete)) }
  }
  const onChange = e => {
    if (e.target.dataset.done) { const plan = plans.find(item => item.id === e.target.dataset.done); run(() => api.updatePlan(plan.id, { done: e.target.checked }, plan.version)) }
    if (e.target.dataset.task) { const plan = plans.find(item => item.id === e.target.dataset.task), tasks = meetingTasks(plan).map(task => task.id === e.target.dataset.taskId ? { ...task, done: e.target.checked } : task); run(() => api.updatePlan(plan.id, { tasks }, plan.version)) }
  }

  root.addEventListener('click', onClick); root.addEventListener('change', onChange)
  await api.setCalendarContext?.(selected).catch(() => {})
  await refresh()
  meetingHub = createMeetingHub({ root, api, getPlans: () => plans, refreshPlans: refresh, render })
  render()
  await meetingHub.start()
  let lastSignature = JSON.stringify(plans.map(plan => [plan.id, plan.version, plan.updatedAt, plan.tasks?.length]))
  const interval = setInterval(async () => {
    if (closed) return
    try {
      const result = await api.getPlans(), next = Array.isArray(result) ? result : result.plans || [], signature = JSON.stringify(next.map(plan => [plan.id, plan.version, plan.updatedAt, plan.tasks?.length]))
      if (signature !== lastSignature) { lastSignature = signature; plans = next; if (!document.querySelector('dialog[open]')) render() }
    } catch (error) { console.error('无法刷新日历', error) }
  }, 3000)
  return () => { closed = true; clearInterval(interval); meetingHub?.destroy(); root.removeEventListener('click', onClick); root.removeEventListener('change', onChange) }
}
