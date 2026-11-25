import { createTencentMeetingClient, mergeMeetings } from './tencent-meeting.js'
import { getDueMeetingReminders, getTodayMeetings, getTodaySummary, localDateKey, markReminderShown, markSummaryShown, muteMeetingForToday, snoozeMeetingReminder } from './meeting-reminders.js'

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]))
const dateAtOffset = (date, days) => {
  const value = new Date(`${date}T12:00:00+08:00`)
  value.setUTCDate(value.getUTCDate() + days)
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(value)
}
const timeLabel = meeting => {
  const value = meeting.startAt || (meeting.date && meeting.time ? `${meeting.date}T${meeting.time}:00+08:00` : '')
  if (!value) return '时间未设置'
  return new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(value))
}
const meetingUrl = meeting => meeting?.joinUrl || meeting?.meetingUrl || (/^https?:\/\//i.test(meeting?.location || '') ? meeting.location : '')

export function createMeetingHub({ root, api, getPlans, render, refreshPlans, meetingClient = createTencentMeetingClient() }) {
  let connections = [], selectedConnection = '', meetings = [], syncStatus = 'idle', syncError = '', lastSyncedAt = '', reminderState = { version: 1, days: {} }
  let closed = false, syncing = null, syncTimer = null, reminderTimer = null, reminderOpen = false, summaryOpen = false, dialogs = new Set()

  const merged = () => mergeMeetings(getPlans(), meetings)
  const todayMeetings = () => getTodayMeetings(merged())
  const saveState = async state => {
    reminderState = state
    try { await api.saveMeetingReminderState?.(state) } catch (error) { console.error('无法保存会议提醒状态', error) }
  }
  const renderMarkup = () => {
    const today = todayMeetings()
    const upcoming = merged().filter(item => item.startAt && new Date(item.startAt).getTime() > Date.now()).slice(0, 12)
    const connectionStatus = syncStatus === 'loading' ? '正在同步' : syncStatus === 'error' ? '连接异常' : connections.length ? '已连接' : syncStatus === 'ready' ? '暂无会议账号' : '未同步'
    const options = connections.map(connection => `<option value="${escapeHtml(connection.key)}" ${connection.key === selectedConnection ? 'selected' : ''}>${escapeHtml(connection.displayName || connection.name || connection.connectionName || connection.key)}</option>`).join('')
    const card = meeting => `<article class="remote-meeting"><div><strong>${escapeHtml(meeting.title)}</strong><small>${escapeHtml(timeLabel(meeting))}${meeting.endAt ? ` - ${escapeHtml(timeLabel({ startAt: meeting.endAt }))}` : ''}${meeting.meetingCode ? ` · 会议号 ${escapeHtml(meeting.meetingCode)}` : ''}${meeting.status ? ` · ${escapeHtml(meeting.status)}` : ''}</small></div><div class="remote-meeting-actions">${meeting.joinUrl ? `<button data-meeting-join="${escapeHtml(meeting.id)}">进入会议</button>` : meeting.meetingCode ? `<button data-meeting-copy="${escapeHtml(meeting.id)}">复制会议号</button>` : '<button disabled title="连接器未提供入会链接或会议号">无法进入</button>'}${meeting.source === 'tencent' && !getPlans().some(plan => plan.meetingId && plan.meetingId === meeting.id) ? `<button data-meeting-add="${escapeHtml(meeting.id)}">加入日历</button>` : ''}</div></article>`
    return `<section class="meeting-hub" aria-label="腾讯会议"><div class="meeting-hub-head"><div><h2>腾讯会议</h2><small>${escapeHtml(connectionStatus)}${lastSyncedAt ? ` · 更新于 ${escapeHtml(new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit' }).format(new Date(lastSyncedAt)))}` : ''}${syncError ? ` · ${escapeHtml(syncError)}` : ''}</small></div><div class="meeting-hub-controls">${connections.length > 1 ? `<select aria-label="腾讯会议账号" data-meeting-connection>${options}</select>` : ''}<button data-meeting-sync ${syncStatus === 'loading' ? 'disabled' : ''}>刷新会议</button></div></div><div class="meeting-hub-list">${today.length ? `<h3>今天 · ${today.length} 场</h3>${today.map(card).join('')}` : '<p class="meeting-hub-empty">今天没有已同步会议</p>'}${upcoming.some(item => !today.includes(item)) ? `<h3>即将参加</h3>${upcoming.filter(item => !today.includes(item)).map(card).join('')}` : ''}</div></section>`
  }

  const showDialog = (title, body, actions) => new Promise(resolve => {
    const dialog = document.createElement('dialog')
    dialog.className = 'meeting-alert-dialog'
    dialog.innerHTML = `<form method="dialog"><h2>${escapeHtml(title)}</h2>${body}<div class="dialog-actions">${actions}</div></form>`
    document.body.append(dialog); dialogs.add(dialog)
    dialog.addEventListener('click', event => {
      const join = event.target.closest('[data-summary-join]')
      if (join) { event.preventDefault(); const meeting = merged().find(item => item.id === join.dataset.summaryJoin); if (meeting?.joinUrl) openJoinUrl(meeting.joinUrl) }
      const copy = event.target.closest('[data-summary-copy]')
      if (copy) {
        event.preventDefault()
        const meeting = merged().find(item => item.id === copy.dataset.summaryCopy)
        if (meeting?.meetingCode) void copyToClipboard(meeting.meetingCode, '会议号')
      }
    })
    dialog.addEventListener('close', () => { dialogs.delete(dialog); dialog.remove(); resolve(dialog.returnValue) }, { once: true })
    dialog.showModal()
  })
  const copyToClipboard = async (value, label) => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
        await navigator.clipboard.writeText(value)
        return true
      }
    } catch {}
    await showDialog(`复制${label}`, `<p>请手动复制${label}：</p><input readonly value="${escapeHtml(value)}">`, '<button value="close" class="primary">关闭</button>')
    return false
  }
  const openJoinUrl = async url => {
    if (!/^https?:\/\//i.test(url || '')) return
    const opened = window.open(url, '_blank', 'noopener')
    if (!opened) {
      const action = await showDialog('无法自动打开会议', `<p>复制会议链接后在浏览器中打开：</p><input readonly value="${escapeHtml(url)}">`, '<button value="copy" data-copy-url>复制链接</button><button value="close">关闭</button>')
      if (action === 'copy') await copyToClipboard(url, '会议链接')
    }
  }
  const maybeShowSummary = async () => {
    if (closed || summaryOpen) return
    const summary = getTodaySummary(merged(), reminderState)
    if (!summary.shouldShow) return
    summaryOpen = true
    const body = `<p>今天有 ${summary.meetings.length} 场会议</p><ul>${summary.meetings.map(meeting => `<li>${escapeHtml(timeLabel(meeting))} · ${escapeHtml(meeting.title || '会议')}${meeting.joinUrl ? ` <button type="button" data-summary-join="${escapeHtml(meeting.id)}">进入会议</button>` : meeting.meetingCode ? ` <button type="button" data-summary-copy="${escapeHtml(meeting.id)}">复制会议号</button>` : ''}</li>`).join('')}</ul>`
    const action = await showDialog('今日会议', body, '<button value="today-muted">今天不再提醒</button><button value="dismiss" class="primary">知道了</button>')
    summaryOpen = false
    let next = markSummaryShown(reminderState, summary.date)
    if (action === 'today-muted') for (const meeting of summary.meetings) next = muteMeetingForToday(next, summary.date, meeting.meetingId || meeting.id || meeting.title)
    await saveState(next)
  }
  const maybeShowDueReminder = async () => {
    if (closed || reminderOpen || summaryOpen) return
    const due = getDueMeetingReminders(merged(), reminderState)[0]
    if (!due) return
    const date = localDateKey()
    reminderOpen = true
    await saveState(markReminderShown(reminderState, date, due.meetingId, due.kind))
    const title = due.kind === 'start' ? '会议开始' : due.kind === 'snooze' ? '会议提醒' : `会议将在 ${due.minutes} 分钟后开始`
    const action = await showDialog(title, `<p>${escapeHtml(due.meeting.title || '会议')}</p><p>${escapeHtml(timeLabel(due.meeting))}${due.meeting.meetingCode ? ` · 会议号 ${escapeHtml(due.meeting.meetingCode)}` : ''}</p>`, `${due.meeting.joinUrl ? `<button value="join">进入会议</button>` : ''}<button value="snooze">稍后 10 分钟</button><button value="mute">今天不再提醒</button><button value="dismiss" class="primary">关闭</button>`)
    if (action === 'join' && due.meeting.joinUrl) await openJoinUrl(due.meeting.joinUrl)
    if (action === 'snooze') await saveState(snoozeMeetingReminder(reminderState, date, due.meetingId))
    if (action === 'mute') await saveState(muteMeetingForToday(reminderState, date, due.meetingId))
    reminderOpen = false
  }
  const tickReminders = async () => { await maybeShowSummary(); await maybeShowDueReminder() }

  const sync = async () => {
    if (syncing) return syncing
    syncStatus = 'loading'; syncError = ''; render()
    syncing = (async () => {
      const connectionResult = await meetingClient.getConnections()
      connections = connectionResult.connections || []
      selectedConnection = connectionResult.selectedConnection?.key || selectedConnection
      if (connectionResult.status === 'error') throw connectionResult.error || Error('连接器暂不可用')
      if (!selectedConnection) { meetings = []; syncStatus = 'ready'; lastSyncedAt = new Date().toISOString(); return }
      const today = localDateKey(), from = `${today}T00:00:00+08:00`, to = `${dateAtOffset(today, 7)}T00:00:00+08:00`
      const result = await meetingClient.listMeetings({ from, to, connectionId: selectedConnection })
      meetings = result.meetings || []; syncStatus = 'ready'; lastSyncedAt = new Date().toISOString()
    })().catch(error => { syncStatus = 'error'; syncError = error?.message || '连接器暂不可用' }).finally(() => { syncing = null; render(); tickReminders() })
    return syncing
  }
  const onClick = event => {
    const target = event.target.closest('button')
    if (!target) return
    if (target.dataset.meetingSync !== undefined) sync()
    if (target.dataset.meetingJoin) { const meeting = merged().find(item => item.id === target.dataset.meetingJoin); if (meeting?.joinUrl) openJoinUrl(meeting.joinUrl) }
    if (target.dataset.meetingCopy) { const meeting = merged().find(item => item.id === target.dataset.meetingCopy); if (meeting?.meetingCode) void copyToClipboard(meeting.meetingCode, '会议号') }
    if (target.dataset.meetingAdd) {
      const meeting = meetings.find(item => item.id === target.dataset.meetingAdd)
      if (meeting) api.createPlan({ type: 'meeting', title: meeting.title, date: meeting.startAt ? localDateKey(meeting.startAt) : '', time: meeting.startAt ? timeLabel(meeting) : '', meetingCode: meeting.meetingCode, meetingId: meeting.id, joinUrl: meeting.joinUrl, source: 'tencent', syncStatus: 'linked' }).then(refreshPlans || render).catch(error => alert(error.message))
    }
  }
  const onChange = event => {
    if (event.target.matches('[data-meeting-connection]')) { selectedConnection = event.target.value; try { localStorage.setItem('yunying.tencentMeetingConnection', selectedConnection) } catch {}; sync() }
  }
  const onVisibility = () => { if (document.visibilityState === 'visible') { sync(); tickReminders() } }
  const start = async () => {
    try { reminderState = await api.getMeetingReminderState?.() || reminderState } catch (error) { console.error('无法读取会议提醒状态', error) }
    root.addEventListener('click', onClick)
    root.addEventListener('change', onChange)
    document.addEventListener('visibilitychange', onVisibility)
    syncTimer = setInterval(sync, 5 * 60_000)
    reminderTimer = setInterval(tickReminders, 30_000)
    await sync()
    await tickReminders()
  }
  const destroy = () => {
    closed = true; clearInterval(syncTimer); clearInterval(reminderTimer)
    root.removeEventListener('click', onClick); root.removeEventListener('change', onChange)
    document.removeEventListener('visibilitychange', onVisibility)
    for (const dialog of dialogs) { if (dialog.open) dialog.close(); dialog.remove() }
  }
  return { markup: renderMarkup, start, destroy, refreshReminders: tickReminders, openMeeting: meeting => openJoinUrl(meetingUrl(meeting)), resolveMeetingCode: code => meetingClient.getMeetingByCode(code, { connectionId: selectedConnection }) }
}
