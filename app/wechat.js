const esc = (s='') => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export async function mountWechat(root, api) {
  let article, timer, saving=Promise.resolve(), dirty=false, disposed=false, reviewing=false
  const list = await api.listArticles(), items = Array.isArray(list) ? list : list.articles || []
  article = items.length ? await api.getArticle(items[0].id) : await api.createArticle()
  root.innerHTML = `<div class="wechat-layout"><section class="wechat-panel"><div class="wechat-header"><div class="wechat-heading"><div><h1>文章编辑预览</h1><span id="save-status">已保存</span></div><select id="article-select" aria-label="选择文章"></select></div><div class="wechat-actions"><button id="new-article">新建文章</button><button id="save-article">保存草稿</button><button id="export-current">导出当前编辑</button><button id="exports">导出生成版本</button><button id="add-calendar">加入今日计划</button><button id="copy-current">复制全文</button><button id="preview" class="primary">手机预览</button></div></div><div class="wechat-toolbar"><button data-command="bold" title="加粗"><b>B</b></button><button data-command="italic" title="斜体"><i>I</i></button><button data-block="h1" title="一级标题">H1</button><button data-block="h2" title="二级标题">H2</button><button data-block="blockquote">引用</button><button data-command="createLink">链接</button><button data-command="undo" title="撤销">撤销</button><button data-command="redo" title="重做">重做</button><button id="insert-image">插入图片</button><input id="image-file" type="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden><button id="open-ai">AI 协助</button></div><input id="article-title" class="article-title" placeholder="文章标题" aria-label="文章标题"><div id="editor" class="article-editor" contenteditable="true" data-placeholder="在这里开始写作，也可以通过 AI 协助创作。" aria-label="文章正文"></div></section></div>`
  const editor=root.querySelector('#editor'), title=root.querySelector('#article-title'), status=root.querySelector('#save-status'), select=root.querySelector('#article-select')
  const live = document.createElement('section')
  live.className = 'generation-preview'
  live.hidden = true
  live.setAttribute('aria-label', '文章生成预览')
  live.innerHTML = `<div class="generation-bar"><div class="generation-heading"><span class="generation-indicator" aria-hidden="true"></span><div><strong>AI 文章预览</strong><span class="generation-status" role="status" aria-atomic="true">正在准备</span></div></div><div class="generation-progress-wrap"><progress class="generation-progress" max="100" value="0" role="progressbar" aria-label="文章生成进度" aria-valuetext="正在准备"></progress><span class="generation-progress-label">0%</span></div><div class="generation-candidate-actions" hidden><button type="button" data-candidate-apply>应用到当前文章</button><button type="button" data-candidate-replace>替换全文</button><button type="button" data-candidate-defer>稍后处理</button></div><button type="button" class="generation-switch">返回编辑</button></div><div class="generation-paper"><div class="generation-content"><div class="generation-placeholder">正在准备文章</div></div></div>`
  root.querySelector('.wechat-panel').append(live)
  const liveContent = live.querySelector('.generation-content'), liveStatus = live.querySelector('.generation-status'), generationProgress = live.querySelector('.generation-progress'), generationProgressLabel = live.querySelector('.generation-progress-label'), switchView = live.querySelector('.generation-switch')
  let liveVisible = false, liveTask = '', liveSuppressed = '', handledLiveTask = '', activeCandidate = null, pollingGeneration = false
  const candidateActions = live.querySelector('.generation-candidate-actions')
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  async function withRetry(task, attempts = 3, delayMs = 400) {
    let lastError
    for (let attempt = 0; attempt < attempts; attempt++) {
      try { return await task(attempt) } catch (error) {
        lastError = error
        if (attempt < attempts - 1) await sleep(delayMs * (attempt + 1))
      }
    }
    throw lastError
  }
  function setLiveVisible(visible) {
    liveVisible = visible
    live.classList.toggle('generation-preview-collapsed', !visible)
    live.querySelector('.generation-paper').hidden = !visible
    switchView.textContent = visible ? '返回编辑' : '查看生成进度'
    switchView.setAttribute('aria-expanded', String(visible))
    title.hidden = visible
    editor.hidden = visible
  }
  switchView.onclick = () => { liveSuppressed = liveVisible ? liveTask : ''; setLiveVisible(!liveVisible) }
  candidateActions.querySelector('[data-candidate-apply]').onclick = async () => {
    if (!activeCandidate) return
    try {
      article = await withRetry(() => api.applyAIDraft(activeCandidate.id).then(result => result.article), 3, 500)
      handledLiveTask = activeCandidate.taskId || activeCandidate.id; activeCandidate = null; candidateActions.hidden = true; display(); live.hidden = true; setLiveVisible(false); status.textContent = '已回写到左侧'
    } catch (error) { alert(`回写失败，已重试仍未成功：${error.message}`) }
  }
  candidateActions.querySelector('[data-candidate-replace]').onclick = async () => {
    if (!activeCandidate || !confirm('确认替换当前文章？系统会保留替换前版本。')) return
    try {
      await save()
      article = await withRetry(() => api.replaceWithAIDraft(activeCandidate.id, article.version || 0).then(result => result.article), 3, 500)
      handledLiveTask = activeCandidate.taskId || activeCandidate.id; activeCandidate = null; candidateActions.hidden = true; display(); live.hidden = true; setLiveVisible(false); status.textContent = '已替换并回写到左侧'
    } catch (error) { alert(`回写失败，已重试仍未成功：${error.message}`) }
  }
  candidateActions.querySelector('[data-candidate-defer]').onclick = () => {
    if (!activeCandidate) return
    deferredDrafts.add(activeCandidate.id); handledLiveTask = activeCandidate.taskId || activeCandidate.id; activeCandidate = null; candidateActions.hidden = true; live.hidden = true; setLiveVisible(false)
  }
  const showList = () => { const all=[article,...items.filter(x=>x.id!==article.id)]; select.innerHTML=all.map(a=>`<option value="${esc(a.id)}">${esc(a.title||'未命名文章')}</option>`).join('');select.value=article.id }
  let theme = article.theme || '#4f6ef7'
  const notificationButton = document.createElement('button'); notificationButton.type='button'; notificationButton.id='generate-forward-notice'; notificationButton.textContent='一键生成转发通知'; root.querySelector('.wechat-toolbar').append(notificationButton)
  const display = () => { title.value=article.title||'';editor.innerHTML=article.html||'';theme=article.theme||'#4f6ef7';editor.style.setProperty('--article-theme',theme);dirty=false;status.textContent='已保存';showList() }
  const save = async () => { clearTimeout(timer);if(!dirty)return saving;const id=article.id, html=editor.innerHTML, name=title.value.trim()||'未命名文章', chosenTheme=theme, expectedVersion=article.version||0;saving=saving.catch(()=>{}).then(async()=>{status.textContent='保存中';const updated=await api.saveArticle(id,{title:name,html,theme:chosenTheme,expectedVersion});if(article.id===id){article={...article,...updated};dirty=editor.innerHTML!==html||title.value.trim()!==name;status.textContent=dirty?'未保存':'已保存';showList()}}).catch(e=>{status.textContent=`保存失败：${e.message}`;throw e});return saving }
  const changed = () => {dirty=true;status.textContent='未保存';clearTimeout(timer);timer=setTimeout(()=>save().catch(()=>{}),700)}
  notificationButton.onclick=()=>{
    const articleTitle=title.value.trim()||'未命名文章'
    const plainText=new DOMParser().parseFromString(editor.innerHTML,'text/html').body.textContent.replace(/\s+/g,' ').trim()
    const excerpt=plainText ? `\n${plainText.slice(0,100)}${plainText.length>100?'…':''}` : ''
    const dialog=document.createElement('dialog');dialog.className='calendar-dialog'
    dialog.innerHTML='<h2>转发通知</h2><textarea aria-label="转发通知内容" rows="5"></textarea><div class="dialog-actions"><button type="button" data-close>关闭</button><button type="button" class="primary" data-copy>复制通知</button></div>'
    dialog.querySelector('textarea').value=`推荐阅读：《${articleTitle}》${excerpt}\n欢迎转发分享。`
    dialog.querySelector('[data-close]').onclick=()=>dialog.close()
    dialog.querySelector('[data-copy]').onclick=async()=>{const field=dialog.querySelector('textarea');try{await navigator.clipboard.writeText(field.value)}catch{field.focus();field.select();document.execCommand('copy')}status.textContent='转发通知已复制';dialog.close()}
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});root.append(dialog);dialog.showModal()
  }
  title.addEventListener('input',changed);editor.addEventListener('input',changed)
  root.querySelector('.wechat-toolbar').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;editor.focus();if(b.dataset.command){let value=null;if(b.dataset.command==='createLink'){value=prompt('输入链接地址');if(!value)return;if(!/^https?:\/\//i.test(value)){alert('请输入以 http:// 或 https:// 开头的链接');return}}document.execCommand(b.dataset.command,false,value);changed()}if(b.dataset.block){document.execCommand('formatBlock',false,b.dataset.block);changed()}})
  root.querySelector('#save-article').onclick=()=>save().catch(e=>alert(e.message))
  root.querySelector('#export-current').onclick=async()=>{try{await save();const blob=new Blob([editor.innerHTML],{type:'text/html;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`${(title.value.trim()||'公众号文章').replace(/[\\/:*?"<>|]/g,'_')}_当前编辑.html`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch(e){alert(e.message)}}
  const clearCandidatePreview = () => { activeCandidate=null;candidateActions.hidden=true;live.hidden=true;setLiveVisible(false) }
  root.querySelector('#new-article').onclick=async()=>{try{await save();clearCandidatePreview();items.unshift(article);article=await api.createArticle();display()}catch(e){alert(e.message)}}
  select.onchange=async()=>{try{const id=select.value;await save();clearCandidatePreview();items.push(article);article=await api.getArticle(id);display()}catch(e){alert(e.message);select.value=article.id}}
  root.querySelector('#open-ai').onclick=()=>api.openAI()
  const copyArticle=async body=>{
    try {
      const clone=body.cloneNode(true),source=[body,...body.querySelectorAll('*')],target=[clone,...clone.querySelectorAll('*')]
      const properties=['color','background-color','font-size','font-weight','font-style','line-height','text-align','text-decoration','margin','padding','border-left','max-width','height','font-family']
      source.forEach((node,i)=>{const css=getComputedStyle(node);properties.forEach(key=>target[i].style.setProperty(key,css.getPropertyValue(key)))})
      await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([clone.innerHTML],{type:'text/html'}),'text/plain':new Blob([body.innerText],{type:'text/plain'})})])
      alert('已复制全文')
    } catch {
      const range=document.createRange(), selection=window.getSelection()
      range.selectNodeContents(body);selection.removeAllRanges();selection.addRange(range)
      let copied=false
      try { copied=document.execCommand('copy') } catch {}
      if(copied){selection.removeAllRanges();alert('已复制全文')}
      else alert('正文已选中，请使用 Ctrl+C 或 Command+C 复制')
    }
  }
  root.querySelector('#copy-current').onclick=async()=>{try{await save();await copyArticle(editor)}catch(e){alert(e.message)}}
  root.querySelector('#exports').onclick=async()=>{try{const versions=await api.listExports(article.id);if(!versions.length){alert('尚无 AI 生成版本');return}const dialog=document.createElement('dialog');dialog.className='calendar-dialog';dialog.innerHTML=`<h2>导出生成版本</h2><p>这些文件来自 AI 生成时的版本，不包含之后的手工修改。</p><select aria-label="选择生成版本">${versions.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('')}</select><div class="dialog-actions">${[['markdown','原稿'],['html','排版 HTML'],['preview','预览 HTML'],['json','article.json']].map(([k,label])=>`<button data-kind="${k}">${label}</button>`).join('')}<button data-close>关闭</button></div>`;dialog.querySelector('[data-close]').onclick=()=>dialog.close();dialog.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{const a=document.createElement('a');a.href=api.exportUrl(article.id,dialog.querySelector('select').value,b.dataset.kind);a.click()});dialog.onclose=()=>dialog.remove();root.append(dialog);dialog.showModal()}catch(e){alert(e.message)}}
  root.querySelector('#insert-image').onclick=()=>root.querySelector('#image-file').click()
  const insertImage=async file=>{if(!file)return;try{const result=await api.uploadAsset(article.id,file);editor.focus();document.execCommand('insertImage',false,result.url);changed()}catch(err){alert(err.message)}}
  root.querySelector('#image-file').onchange=async e=>{await insertImage(e.target.files[0]);e.target.value=''}
  editor.addEventListener('dragover',e=>e.preventDefault());editor.addEventListener('drop',e=>{if(e.dataTransfer.files.length){e.preventDefault();insertImage(e.dataTransfer.files[0])}})
  root.querySelector('#add-calendar').onclick=async()=>{try{await save();const d=new Date(), date=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;await api.addToCalendar({date,title:`推文：${article.title}`,type:'article',articleId:article.id});alert('已加入今日计划')}catch(e){alert(e.message)}}
  root.querySelector('#preview').onclick=async()=>{
    try{
      await save()
      const dialog=document.createElement('dialog')
      dialog.className='phone-preview-dialog'
      dialog.innerHTML=`<div class="phone-preview-stage"><div class="phone-preview-tools"><fieldset class="preview-mode"><legend class="sr-only">预览主题</legend><label><input type="radio" name="preview-mode" value="light" checked><span>浅色</span></label><label><input type="radio" name="preview-mode" value="dark"><span>深色</span></label></fieldset><button class="copy-article" data-copy>复制全文</button></div><div class="phone-shell"><div class="phone-screen" data-mode="light"><div class="phone-nav"><button type="button" data-close aria-label="返回文章编辑">‹</button></div><div class="phone-scroll"><article class="phone-article"></article></div></div></div></div>`
      const screen=dialog.querySelector('.phone-screen'), body=dialog.querySelector('.phone-article')
      body.innerHTML=editor.innerHTML
      screen.style.setProperty('--article-theme',theme||'#4f6ef7')
      dialog.querySelectorAll('input[name="preview-mode"]').forEach(input=>input.addEventListener('change',()=>{if(input.checked)screen.dataset.mode=input.value}))
      dialog.querySelector('[data-close]').onclick=()=>dialog.close()
      dialog.querySelector('[data-copy]').onclick=()=>copyArticle(body)
      dialog.onclose=()=>dialog.remove()
      root.append(dialog)
      dialog.showModal()
    }catch(e){alert(e.message)}
  }
  const deferredDrafts=new Set()
  async function pollGeneration() {
    if (activeCandidate) return
    if (pollingGeneration) return
    pollingGeneration = true
    const articleId = article.id
    try {
      const current = await api.getGenerationPreview(articleId)
      if (disposed || article.id !== articleId) return
      if (!current) { live.hidden = true; setLiveVisible(false); liveTask = ''; return }
      if (current.id === handledLiveTask) { live.hidden = true; setLiveVisible(false); return }
      if (current.id !== liveTask) { liveTask = current.id; liveSuppressed = ''; setLiveVisible(!dirty && !editor.innerHTML.trim()) }
      live.hidden = false
      live.dataset.state = current.status
      liveStatus.textContent = ({ preparing: '正在准备创作', writing: '正在撰写文章', formatting: '正在生成正式排版', complete: '文章已生成', failed: '生成失败', interrupted: '生成已中断' })[current.status] || '正在准备'
      const progressByStatus = { preparing: 15, writing: 45, formatting: 80, complete: 100, failed: 100, interrupted: 100 }
      generationProgress.value = progressByStatus[current.status] || 0
      generationProgressLabel.textContent = `${generationProgress.value}%`
      generationProgress.setAttribute('aria-valuetext', liveStatus.textContent)
      generationProgress.hidden = ['failed', 'interrupted'].includes(current.status)
      generationProgressLabel.hidden = generationProgress.hidden
      const fields = Array.isArray(current.fields) ? current.fields : []
      const colors = { onlygreen:'#007C7E', 'green-fishing':'#059669', 'red-white':'#DC2626', 'graphite-minimal':'#52525B', '留白禅意':'#4A5D52', 'green-review':'#059669', 'olive-notes':'#1E1F23', 'silver-blue':'#3E6E9E', 'deep-blue-tech':'#0B3D91', 'theme-mist-slate':'#4A5B6B', 'theme-cinnabar-paper':'#9E2B25', 'theme-electric-indigo':'#2F35A8', 'theme-dusty-rose':'#8E4C60', 'theme-tundra-clay':'#6A5A3C', 'theme-dusty-plum':'#4B2E52', 'theme-cyber-neon':'#FF2E88', 'theme-sakura':'#D96C86' }
      live.style.setProperty('--generation-accent', colors[fields.find(field => field.kind === 'theme')?.text] || '#235e49')
      const markup = fields.filter(field => ['title', 'summary', 'heading', 'text'].includes(field.kind) && typeof field.text === 'string').map(field => {
        const tag = field.kind === 'title' ? 'h1' : field.kind === 'heading' ? 'h2' : 'p'
        const cls = field.kind === 'summary' ? ' class="generation-summary"' : ''
        return `<${tag}${cls}>${esc(field.text)}</${tag}>`
      }).join('')
      const next = markup || `<div class="generation-placeholder">${esc(current.message || '正在准备文章内容')}</div>`
      if (liveContent.innerHTML !== next) liveContent.innerHTML = next
      if (liveSuppressed === liveTask && liveVisible) setLiveVisible(false)
    } catch (error) { console.error('无法获取文章生成状态', error) } finally { pollingGeneration = false }
  }
  async function pollDraft() {
    if(disposed||reviewing)return
    try {
      const targetArticleId=article.id
      const drafts=await withRetry(() => api.getAIDrafts(targetArticleId), 3, 300)
      if(disposed||reviewing||article.id!==targetArticleId||!drafts.length)return
      const draft=[...drafts].reverse().find(item=>!deferredDrafts.has(item.id));if(!draft)return
      // Same format candidate already mounted: skip remount so iframe scroll is preserved.
      if(draft.kind==='format'&&activeCandidate?.id===draft.id)return
      reviewing=true
      const parsed=new DOMParser().parseFromString(draft.html,'text/html')
      parsed.querySelectorAll('script,iframe,object,embed,link,meta,base').forEach(n=>n.remove())
      parsed.querySelectorAll('*').forEach(node=>[...node.attributes].forEach(attr=>{if(/^on/i.test(attr.name)||/javascript:/i.test(attr.value)||(['src','href','xlink:href'].includes(attr.name.toLowerCase())&&!/^(https?:|data:image\/|\/api\/dsh-yunying-workbench\/asset)/i.test(attr.value)))node.removeAttribute(attr.name)}))
      const html=parsed.body.innerHTML
      if (draft.kind === 'format') {
        activeCandidate = { ...draft, html }
        live.hidden = false
        live.dataset.state = 'complete'
        liveStatus.textContent = '排版 HTML 已回写，可预览后应用到左侧'
        generationProgress.value = 100
        generationProgressLabel.textContent = '100%'
        generationProgress.setAttribute('aria-valuetext', liveStatus.textContent)
        const frame = document.createElement('iframe')
        frame.className = 'generation-frame'
        frame.title = '公众号排版 HTML 候选预览'
        frame.setAttribute('sandbox', 'allow-same-origin')
        frame.srcdoc = `<!doctype html>${parsed.documentElement.outerHTML}`
        liveContent.replaceChildren(frame)
        candidateActions.hidden = false
        const hasCurrentContent = dirty || !!(article.html || '')
        candidateActions.querySelector('[data-candidate-apply]').hidden = hasCurrentContent
        candidateActions.querySelector('[data-candidate-replace]').hidden = !hasCurrentContent
        setLiveVisible(true)
        status.textContent = '收到排版结果，请确认回写'
        reviewing = false
        return
      }
      if(!dirty&&article.id===draft.articleId&&!editor.innerHTML.trim()&&(article.version||0)===draft.baseVersion){
        try{
          article=await withRetry(() => api.applyAIDraft(draft.id).then(result=>result.article), 3, 500)
          display();handledLiveTask=draft.id;setLiveVisible(false);live.hidden=true;status.textContent='已自动回写到左侧';reviewing=false;return
        }catch(error){
          console.warn('自动显示生成结果失败，将转为人工确认',error)
          status.textContent=`自动回写失败，请手动确认：${error.message}`
        }
      }
      const isEdit=draft.kind==='edit',dialog=document.createElement('dialog');dialog.className='phone-dialog';dialog.innerHTML=isEdit?'<div class="preview-head"><b>AI 修改建议</b><div><button data-defer>稍后处理</button><button data-discard>放弃</button><button data-apply-edit>确认应用</button></div></div><div class="phone-view"><article></article></div>':'<div class="preview-head"><b>AI 生成结果</b><div><button data-defer>稍后处理</button><button data-discard>放弃</button><button data-create>新建文章</button><button data-replace>替换全文</button></div></div><div class="phone-view"><article></article></div>'
      dialog.querySelector('article').innerHTML=html
      const copyButton=document.createElement('button');copyButton.type='button';copyButton.textContent='复制全文';copyButton.onclick=()=>copyArticle(dialog.querySelector('article'));dialog.querySelector('.preview-head > div').prepend(copyButton)
      const finish=async mode=>{try{if(mode==='replace'&&!confirm('确认替换当前文章？系统会保留替换前版本。'))return;if(mode==='replace'){await save();article=await withRetry(() => api.replaceWithAIDraft(draft.id,article.version||0).then(result=>result.article), 3, 500);display()}else if(mode==='apply-edit'){if(!confirm('确认应用 AI 修改？当前版本会保存在历史记录中。'))return;await save();article=await withRetry(() => api.applyAIEdit(draft.id,article.version||0).then(result=>result.article), 3, 500);display()}else if(mode==='create'){await save();items.unshift(article);article=await withRetry(() => api.createArticleFromAIDraft(draft.id), 3, 500);display()}else await withRetry(() => api.dismissAIDraft(draft.id), 3, 300);handledLiveTask=draft.id;live.hidden=true;setLiveVisible(false);dialog.close()}catch(e){alert(`回写失败，已重试仍未成功：${e.message}`)}}
      dialog.querySelector('[data-defer]').onclick=()=>{deferredDrafts.add(draft.id);dialog.close()};dialog.querySelector('[data-discard]').onclick=()=>finish(null);dialog.querySelector('[data-create]')?.addEventListener('click',()=>finish('create'));dialog.querySelector('[data-replace]')?.addEventListener('click',()=>finish('replace'));dialog.querySelector('[data-apply-edit]')?.addEventListener('click',()=>finish('apply-edit'))
      dialog.onclose=()=>{dialog.remove();reviewing=false};root.append(dialog);dialog.showModal()
    } catch(e){console.error('无法获取 AI 文章',e);status.textContent=`拉取回写结果失败：${e.message}`}
  }
  display(); await pollDraft(); await pollGeneration();const interval=setInterval(pollDraft,2000), generationInterval=setInterval(pollGeneration,800)
  return async()=>{if(disposed)return;await save();disposed=true;clearInterval(interval);clearInterval(generationInterval)}
}
