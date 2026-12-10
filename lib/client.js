window.__ModuleLoader__.load({
  id: 'dsh-yunying-workbench',
  factory: (require) => {
    const React = require('react')
    const h = React.createElement
    const NS = 'dsh-yunying-workbench'
    const zh = { title: '内容运营工作台', description: '运营日历、公众号创作与内容管理' }
    const en = { title: 'Content Operations Workbench', description: 'Calendar, WeChat article creation, and content management' }
    const css = `.contentWorkbench{display:flex;flex:1;min-height:0;min-width:0;height:100%;background:var(--dsw-alias-bg-layer-1)}.contentWorkbenchFrame{width:100%;height:100%;border:0;min-width:0;min-height:0;flex:1}.contentWorkbenchDock{flex:0 0 auto;display:flex;flex-direction:column;width:min(400px,40%);min-width:260px;min-height:0;border-left:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);overflow:hidden}.contentWorkbenchDock[hidden],.contentWorkbenchDockFill[hidden]{display:none!important}.contentWorkbenchDockFill{display:flex;flex-direction:column;flex:1 1 auto;min-height:0;min-width:0}.contentWorkbenchSession{display:flex;flex-direction:column;gap:12px;padding:18px;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary);overflow:auto}.contentWorkbenchSession h2{margin:0;font-size:14px;line-height:22px;color:var(--dsw-alias-label-primary)}.contentWorkbenchSession p{margin:0}.contentWorkbenchSessionRow{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.contentWorkbenchSession button,.contentWorkbenchSession select{max-width:100%;box-sizing:border-box;padding:5px 10px;font:inherit;font-size:12px;line-height:20px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md)}.contentWorkbenchSession button{cursor:pointer}.contentWorkbenchSession button:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}.contentWorkbenchSession button:disabled{cursor:default;opacity:.5}.contentWorkbenchSession button[data-primary]{color:#fff;background:var(--dsw-alias-state-business-primary);border-color:transparent}.contentWorkbenchSession :focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}.contentWorkbenchError{color:var(--dsw-alias-state-error-primary)}@media(max-width:900px){.contentWorkbench{flex-direction:column}.contentWorkbenchDock{width:100%;min-width:0;max-height:42%;border-left:0;border-top:1px solid var(--dsw-alias-border-l2)}}`
    function apply(ctx) {
      ctx.effect(() => {
        if (typeof ctx.locale?.register === 'function') ctx.locale.register(NS, { zh, en })
      }, 'content-workbench: dictionaries')
      if (typeof document !== 'undefined' && !document.querySelector('[data-content-workbench-style]')) {
        const style = document.createElement('style')
        style.dataset.contentWorkbenchStyle = 'true'
        style.textContent = css
        document.head.appendChild(style)
      }
      function Panel({ service, entry, conversation }) {
        const [open, setOpen] = React.useState(false)
        const [sessionError, setSessionError] = React.useState('')
        const [startingSession, setStartingSession] = React.useState(false)
        const [workspaceList, setWorkspaceList] = React.useState([])
        const [workspaceId, setWorkspaceId] = React.useState('')
        const frame = React.useRef(null)
        const syncTheme = () => {
          const element = frame.current?.parentElement
          if (!element) return
          const color = getComputedStyle(element).backgroundColor.match(/[\d.]+/g)
          const dark = color && color.length >= 3 ? (Number(color[0]) * 299 + Number(color[1]) * 587 + Number(color[2]) * 114) / 1000 < 128 : window.matchMedia('(prefers-color-scheme: dark)').matches
          frame.current?.contentWindow?.postMessage({ channel: 'dsh-yunying-workbench', type: 'theme', dark }, window.location.origin)
        }
        React.useEffect(() => {
          const observer = new MutationObserver(syncTheme)
          observer.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['class', 'style', 'data-theme', 'data-color-scheme'] })
          const media = window.matchMedia('(prefers-color-scheme: dark)')
          media.addEventListener('change', syncTheme)
          syncTheme()
          return () => { observer.disconnect(); media.removeEventListener('change', syncTheme) }
        }, [])
        React.useEffect(() => {
          const handler = async (event) => {
            if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow || event.data?.channel !== 'dsh-yunying-workbench') return
            if (event.data.type === 'toggle-ai') setOpen((value) => !value)
            if (event.data.type === 'open-ai') setOpen(true)
            if (event.data.type === 'close-ai') setOpen(false)
            if (event.data.type === 'video-prompt') {
              setOpen(true)
              const reply = (error) => frame.current?.contentWindow?.postMessage({ channel: 'dsh-yunying-workbench', type: 'video-prompt-result', requestId: event.data.requestId, error }, window.location.origin)
              let submission
              try {
                const sessionId = service?.currentSession?.()
                if (!sessionId || service?.state?.sessionBindings?.[sessionId] !== entry?.id) throw new Error('请先在右侧创建关联工作台的 AI 会话，然后重新生成')
                const session = service?.ctx?.sessions?.binding?.(sessionId)?.session
                if (!session?.prompt || !session?.beginSubmission) throw new Error('DSH 会话尚未就绪，请稍后重试')
                const text = event.data.text
                if (typeof text !== 'string' || !text || text.length > 5000) throw new Error('创作请求无效')
                submission = session.beginSubmission({ mode: 'queue', text, attachments: [] })
                const result = await session.prompt([{ type: 'text', text }], 'queue', undefined, submission.requestId)
                if (!result?.ok) throw new Error(result?.error?.message || 'DSH 未接受创作请求')
                reply('')
              } catch (error) {
                submission?.abandon()
                reply(error instanceof Error ? error.message : String(error))
              }
            }
          }
          window.addEventListener('message', handler)
          return () => window.removeEventListener('message', handler)
        }, [service, entry])
        React.useEffect(() => {
          frame.current?.contentWindow?.postMessage({ channel: 'dsh-yunying-workbench', type: 'ai-state', open }, window.location.origin)
        }, [open])
        let hasSession = false
        try {
          const sessionId = typeof service?.currentSession === 'function' ? service.currentSession() : null
          hasSession = !!sessionId && service?.state?.sessionBindings?.[sessionId] === entry?.id
        } catch { /* Session service may still be starting. */ }
        React.useEffect(() => {
          if (!open || hasSession) return
          try {
            const snapshot = service?.ctx?.workspaces?.list?.getSnapshot?.()
            const items = Array.isArray(snapshot?.items) ? snapshot.items : []
            const visible = items.filter((item) => typeof service?.workspaceVisible !== 'function' || service.workspaceVisible(item.workspaceId, entry?.id))
            setWorkspaceList(visible)
            setWorkspaceId((current) => visible.some((item) => item.workspaceId === current) ? current : visible[0]?.workspaceId || '')
          } catch {
            setWorkspaceList([])
            setWorkspaceId('')
          }
        }, [open, hasSession, service, entry])
        const startSession = async (existing) => {
          if (startingSession) return
          setStartingSession(true)
          setSessionError('')
          try {
            if (existing) {
              if (!workspaceId || typeof service?.newSession !== 'function') throw new Error('DSH 当前会话服务不可用。')
              await service.newSession(workspaceId)
            } else {
              if (typeof service?.newWorkspaceSession !== 'function') throw new Error('DSH 当前会话服务不可用。')
              await service.newWorkspaceSession()
            }
          } catch (error) {
            setSessionError(error instanceof Error ? error.message : String(error))
          } finally {
            setStartingSession(false)
          }
        }
        return h('div', { className: 'contentWorkbench' },
          h('iframe', { ref: frame, className: 'contentWorkbenchFrame', src: '/api/dsh-yunying-workbench/app/index.html?v=meeting-fix-20261202', title: '内容运营工作台', onLoad: syncTheme }),
          h('aside', { className: 'contentWorkbenchDock', hidden: !open, 'aria-label': 'AI 协助' },
            conversation ? h('div', { className: 'contentWorkbenchDockFill', hidden: !hasSession }, conversation) : null,
            !hasSession ? h('div', { className: 'contentWorkbenchSession' },
              h('h2', null, 'AI 协助'),
              h('p', null, '创建关联本工作台的会话后，可以通过聊天安排运营计划和创作公众号文章。'),
              sessionError ? h('p', { role: 'alert', className: 'contentWorkbenchError' }, sessionError) : null,
              h('div', { className: 'contentWorkbenchSessionRow' },
                h('button', { type: 'button', 'data-primary': true, disabled: startingSession, onClick: () => startSession(false) }, startingSession ? '正在创建会话…' : '选择资料位置并开始会话'),
                workspaceList.length ? h('span', { className: 'contentWorkbenchSessionRow' },
                  h('select', { 'aria-label': '工作区', value: workspaceId, disabled: startingSession, onChange: (event) => setWorkspaceId(event.target.value) }, workspaceList.map((item) => h('option', { key: item.workspaceId, value: item.workspaceId }, item.title || item.workspaceId))),
                  h('button', { type: 'button', disabled: startingSession || !workspaceId, onClick: () => startSession(true) }, '在此工作区开始会话')) : h('span', null, '还没有可用工作区，请先选择资料位置新建一个。'))) : null))
      }
      ctx.effect(() => {
        if (typeof ctx.desktopWorkbenches?.register !== 'function') return
        const dispose = ctx.desktopWorkbenches.register({
          title: '内容运营工作台', titleEn: 'Content Operations Workbench', panelTitle: '内容运营工作台',
          // Must match the market catalog id aios/dsh-yunying-workbench.
          repository: 'https://github.com/aios/dsh-yunying-workbench',
          description: '运营日历、公众号创作与内容管理', category: '效率', customFrame: true
        }, Panel)
        // Installing a market package does not necessarily add it to the
        // user's visible/pinned workbench list. Do that once registration has
        // established the canonical repository identity.
        const add = ctx.desktopWorkbenches.add
        let disposed = false
        if (typeof add === 'function') {
          const ensureAdded = async () => {
            for (let attempt = 0; attempt < 40 && !disposed; attempt++) {
              try {
                await add.call(ctx.desktopWorkbenches, 'aios/dsh-yunying-workbench')
                return
              } catch {
                await new Promise((resolve) => setTimeout(resolve, 500))
              }
            }
          }
          void ensureAdded()
        }
        return () => {
          disposed = true
          dispose?.()
        }
      }, 'dsh-yunying-workbench: registration')
    }
    return { apply, inject: ['desktopWorkbenches', 'locale'] }
  }
})
