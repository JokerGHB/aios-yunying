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
export const tencentMeetingAppUrl = meetingCode => {
  const code = String(meetingCode || '').trim()
  return code ? `wemeet://page/invite?meeting_code=${encodeURIComponent(code)}` : ''
}

function extractJsonObjects(text) {
  const source = String(text || '')
  const objects = []
  for (let index = 0; index < source.length; index++) {
    if (source[index] !== '{') continue
    let depth = 0
    for (let end = index; end < source.length; end++) {
      if (source[end] === '{') depth++
      else if (source[end] === '}') depth--
      if (depth !== 0) continue
      try { objects.push(JSON.parse(source.slice(index, end + 1))) } catch {}
      break
    }
  }
  return objects
}

export function formatSyncError(error) {
  const raw = String(error?.message || error || '').trim()
  if (!raw) return '同步失败，请稍后重试'
  const blobs = extractJsonObjects(raw)
  const texts = [raw, ...blobs.map(item => JSON.stringify(item))]
  const provider = blobs.find(item => item?.error?.code || item?.error_info || item?.message || item?.error_code) || blobs[0]
  const providerMessage = String(
    provider?.error_info?.message
    || provider?.error?.message
    || provider?.message
    || provider?.error?.body
    || ''
  )
  const haystack = `${raw}\n${providerMessage}\n${texts.join('\n')}`
  if (/500246|使用次数已达上限|MCP\/CLI/.test(haystack)) {
    return '今日腾讯会议 MCP 调用次数已用完，明天 0 点会恢复；也可在腾讯会议购买 AI Pro 提升额度'
  }
  if (/invalid_input|Action input does not match|additionalProperties/.test(haystack)) {
    return '会议同步参数不匹配，请更新工作台后重试'
  }
  if (/not_connected|暂无会议账号|无可用连接|connection.*not found/i.test(haystack)) {
    return '尚未连接腾讯会议账号，请先在 EasyWork 连接器中授权'
  }
  if (/Failed to fetch|NetworkError|ECONN|超时|timeout/i.test(haystack)) {
    return '网络异常，暂时无法同步腾讯会议'
  }
  if (providerMessage && !/[{[]/.test(providerMessage) && providerMessage.length < 120) return providerMessage
  if (!/[{[]/.test(raw) && raw.length < 120) return raw
  return '腾讯会议同步失败，请稍后重试'
}

export function createMeetingHub({ root, api, getPlans, render, refreshPlans, meetingClient = createTencentMeetingClient() }) {
  let connections = [], selectedConnection = '', meetings = [], syncStatus = 'idle', syncError = '', lastSyncedAt = '', reminderState = { version: 1, days: {} }
  let closed = false, syncing = null, reminderTimer = null, reminderOpen = false, summaryOpen = false, dialogs = new Set()

  const merged = () => mergeMeetings(getPlans(), meetings)
  const todayMeetings = () => getTodayMeetings(merged())
  const saveState = async state => {
    reminderState = state
    try { await api.saveMeetingReminderState?.(state) } catch (error) { console.error('无法保存会议提醒状态', error) }
  }
  const renderMarkup = () => {
    const today = todayMeetings()
    const upcoming = merged().filter(item => item.startAt && new Date(item.startAt).getTime() > Date.now()).slice(0, 12)
    const connectionStatus = syncStatus === 'loading'
      ? '正在同步'
      : syncStatus === 'error'
        ? '同步失败'
        : syncStatus === 'ready'
          ? (connections.length ? '已同步' : '暂无会议账号')
          : '未加载'
    const syncButtonLabel = syncStatus === 'loading' ? '同步中…' : syncStatus === 'idle' ? '加载会议' : syncStatus === 'error' ? '重试同步' : '刷新会议'
    const options = connections.map(connection => `<option value="${escapeHtml(connection.key)}" ${connection.key === selectedConnection ? 'selected' : ''}>${escapeHtml(connection.displayName || connection.name || connection.connectionName || connection.key)}</option>`).join('')
    const card = meeting => `<article class="remote-meeting"><div><strong>${escapeHtml(meeting.title)}</strong><small>${escapeHtml(timeLabel(meeting))}${meeting.endAt ? ` - ${escapeHtml(timeLabel({ startAt: meeting.endAt }))}` : ''}${meeting.meetingCode ? ` · 会议号 ${escapeHtml(meeting.meetingCode)}` : ''}${meeting.status ? ` · ${escapeHtml(meeting.status)}` : ''}</small></div><div class="remote-meeting-actions">${meetingUrl(meeting) ? `<button data-meeting-join="${escapeHtml(meeting.id)}">打开腾讯会议</button>` : '<button disabled title="请先提交腾讯会议链接">请先提交会议链接</button>'}${meeting.meetingCode ? `<button data-meeting-copy="${escapeHtml(meeting.id)}">复制会议号</button>` : ''}${meeting.source === 'tencent' && !getPlans().some(plan => plan.meetingId && plan.meetingId === meeting.id) ? `<button data-meeting-add="${escapeHtml(meeting.id)}">加入日历</button>` : ''}</div></article>`
    const emptyText = syncStatus === 'idle'
      ? '点击「加载会议」才会同步腾讯会议，打开页面不会自动请求'
      : syncStatus === 'loading'
        ? '正在从腾讯会议同步…'
        : syncStatus === 'error'
          ? '同步失败，可点击「重试同步」'
          : '今天没有已同步会议'
    const list = today.length
      ? `<h3>今天 · ${today.length} 场</h3>${today.map(card).join('')}`
      : `<p class="meeting-hub-empty">${escapeHtml(emptyText)}</p>`
    const upcomingMarkup = upcoming.some(item => !today.includes(item))
      ? `<h3>即将参加</h3>${upcoming.filter(item => !today.includes(item)).map(card).join('')}`
      : ''
    return `<section class="meeting-hub" aria-label="腾讯会议"><div class="meeting-hub-head"><div><h2>腾讯会议</h2><small>${escapeHtml(connectionStatus)}${lastSyncedAt ? ` · 更新于 ${escapeHtml(new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit' }).format(new Date(lastSyncedAt)))}` : ''}</small>${syncError ? `<p class="meeting-hub-error">${escapeHtml(syncError)}</p>` : ''}</div><div class="meeting-hub-controls">${connections.length > 1 ? `<select aria-label="腾讯会议账号" data-meeting-connection>${options}</select>` : ''}<button data-meeting-sync ${syncStatus === 'loading' ? 'disabled' : ''}>${escapeHtml(syncButtonLabel)}</button></div></div><div class="meeting-hub-list">${list}${upcomingMarkup}</div></section>`
  }

  const showDialog = (title, body, actions) => new Promise(resolve => {
    const dialog = document.createElement('dialog')
    dialog.className = 'meeting-alert-dialog'
    dialog.innerHTML = `<form method="dialog"><h2>${escapeHtml(title)}</h2>${body}<div class="dialog-actions">${actions}</div></form>`
    document.body.append(dialog); dialogs.add(dialog)
    dialog.addEventListener('click', event => {
      const join = event.target.closest('[data-summary-join]')
      if (join) { event.preventDefault(); const meeting = merged().find(item => item.id === join.dataset.summaryJoin); if (meeting) openMeeting(meeting) }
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
  const openMeeting = async meeting => {
    const url = meetingUrl(meeting)
    if (url) return openJoinUrl(url)
    const appUrl = tencentMeetingAppUrl(meeting?.meetingCode)
    if (!appUrl) return
    // A custom protocol cannot be reliably probed from a browser: Chromium
    // often reports success even when no desktop handler is installed. Assign
    // it as the direct result of the click, then give the user a visible
    // fallback instead of silently doing nothing.
    try {
      // The calendar runs inside the workbench iframe. Navigate the top level
      // browsing context so the desktop protocol handler is invoked outside
      // the iframe instead of being treated as an iframe navigation.
      const targetWindow = window.top || window
      targetWindow.location.href = appUrl
      await new Promise(resolve => setTimeout(resolve, 900))
    } catch {}
    await showDialog('正在打开腾讯会议', `<p>如果客户端没有自动启动，请先安装并登录腾讯会议，然后重新点击“打开腾讯会议”。</p><p>也可以复制会议号 <strong>${escapeHtml(meeting.meetingCode)}</strong>，在腾讯会议中选择“加入会议”。</p>`, '<button value="copy" class="primary">复制会议号</button><button value="close">关闭</button>').then(action => {
      if (action === 'copy') return copyToClipboard(meeting.meetingCode, '会议号')
    })
  }
  const maybeShowSummary = async () => {
    if (closed || summaryOpen || syncStatus === 'idle') return
    const summary = getTodaySummary(merged(), reminderState)
    if (!summary.shouldShow) return
    summaryOpen = true
    const body = `<p>今天有 ${summary.meetings.length} 场会议</p><ul>${summary.meetings.map(meeting => `<li>${escapeHtml(timeLabel(meeting))} · ${escapeHtml(meeting.title || '会议')}${meeting.joinUrl || meeting.meetingCode ? ` <button type="button" data-summary-join="${escapeHtml(meeting.id)}">打开腾讯会议</button>` : ''}</li>`).join('')}</ul>`
    const action = await showDialog('今日会议', body, '<button value="today-muted">今天不再提醒</button><button value="dismiss" class="primary">知道了</button>')
    summaryOpen = false
    let next = markSummaryShown(reminderState, summary.date)
    if (action === 'today-muted') for (const meeting of summary.meetings) next = muteMeetingForToday(next, summary.date, meeting.meetingId || meeting.id || meeting.title)
    await saveState(next)
  }
  const maybeShowDueReminder = async () => {
    if (closed || reminderOpen || summaryOpen || syncStatus === 'idle') return
    const due = getDueMeetingReminders(merged(), reminderState)[0]
    if (!due) return
    const date = localDateKey()
    reminderOpen = true
    await saveState(markReminderShown(reminderState, date, due.meetingId, due.kind))
    const title = due.kind === 'start' ? '会议开始' : due.kind === 'snooze' ? '会议提醒' : `会议将在 ${due.minutes} 分钟后开始`
    const action = await showDialog(title, `<p>${escapeHtml(due.meeting.title || '会议')}</p><p>${escapeHtml(timeLabel(due.meeting))}${due.meeting.meetingCode ? ` · 会议号 ${escapeHtml(due.meeting.meetingCode)}` : ''}</p>`, `${due.meeting.joinUrl || due.meeting.meetingCode ? `<button value="join">打开腾讯会议</button>` : ''}<button value="snooze">稍后 10 分钟</button><button value="mute">今天不再提醒</button><button value="dismiss" class="primary">关闭</button>`)
    if (action === 'join' && (due.meeting.joinUrl || due.meeting.meetingCode)) await openMeeting(due.meeting)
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
    })().catch(error => { syncStatus = 'error'; syncError = formatSyncError(error) }).finally(() => { syncing = null; render(); tickReminders() })
    return syncing
  }
  const onClick = event => {
    const target = event.target.closest('button')
    if (!target) return
    if (target.dataset.meetingSync !== undefined) sync()
    if (target.dataset.meetingJoin) { const meeting = merged().find(item => item.id === target.dataset.meetingJoin); if (meeting) openMeeting(meeting) }
    if (target.dataset.meetingCopy) { const meeting = merged().find(item => item.id === target.dataset.meetingCopy); if (meeting?.meetingCode) void copyToClipboard(meeting.meetingCode, '会议号') }
    if (target.dataset.meetingAdd) {
      const meeting = meetings.find(item => item.id === target.dataset.meetingAdd)
      if (meeting) api.createPlan({ type: 'meeting', title: meeting.title, date: meeting.startAt ? localDateKey(meeting.startAt) : '', time: meeting.startAt ? timeLabel(meeting) : '', meetingCode: meeting.meetingCode, meetingId: meeting.id, joinUrl: meeting.joinUrl, source: 'tencent', syncStatus: 'linked' }).then(refreshPlans || render).catch(error => alert(error.message))
    }
  }
  const onChange = event => {
    if (event.target.matches('[data-meeting-connection]')) {
      selectedConnection = event.target.value
      try { localStorage.setItem('yunying.tencentMeetingConnection', selectedConnection) } catch {}
      if (syncStatus !== 'idle') sync()
      else render()
    }
  }
  const onVisibility = () => { if (document.visibilityState === 'visible') tickReminders() }
  const start = async () => {
    try { reminderState = await api.getMeetingReminderState?.() || reminderState } catch (error) { console.error('无法读取会议提醒状态', error) }
    root.addEventListener('click', onClick)
    root.addEventListener('change', onChange)
    document.addEventListener('visibilitychange', onVisibility)
    reminderTimer = setInterval(tickReminders, 30_000)
    render()
    await tickReminders()
  }
  const destroy = () => {
    closed = true; clearInterval(reminderTimer)
    root.removeEventListener('click', onClick); root.removeEventListener('change', onChange)
    document.removeEventListener('visibilitychange', onVisibility)
    for (const dialog of dialogs) { if (dialog.open) dialog.close(); dialog.remove() }
  }
  return { markup: renderMarkup, start, destroy, refreshReminders: tickReminders, openMeeting, resolveMeetingCode: code => meetingClient.getMeetingByCode(code, { connectionId: selectedConnection }) }
}
