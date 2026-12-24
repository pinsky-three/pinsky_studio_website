// The handoff runs only on a tap. Opening a Story, scanning a QR or switching
// drawings should never download a model or request access to the camera.
function platform(){
  const ua=navigator.userAgent
  const apple=/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints>1)
  const embedded=/Instagram|FBAN|FBAV|TikTok|Line\/|; wv\)/i.test(ua)
  if(apple){
    const supported=document.createElement('a').relList.supports?.('ar')
    return !embedded && supported?'quick-look':'safari'
  }
  if(/Android/i.test(ua))return embedded?'chrome':'scene-viewer'
  return 'desktop'
}

function sceneIntent(model:string,viewer:string){
  const params=new URLSearchParams({
    file:model, mode:'ar_preferred', enable_vertical_placement:'true', resizable:'false'
  })
  const fallback=encodeURIComponent(viewer+'?wall=unavailable')
  return 'intent://arvr.google.com/scene-viewer/1.2?'+params+
    '#Intent;scheme=https;package=com.google.android.googlequicksearchbox;'+
    'action=android.intent.action.VIEW;S.browser_fallback_url='+fallback+';end;'
}

export function wallPreview(proof:HTMLElement,selected:()=>HTMLAnchorElement,refresh:()=>void){
  const template=document.querySelector<HTMLTemplateElement>('#wall-template')!
  const entry=proof.querySelector<HTMLAnchorElement>('.wall-entry')!
  const tools=proof.querySelector<HTMLElement>('.proof-tools')!
  const caption=proof.querySelector('figcaption')!
  const route=platform()
  const native=route==='quick-look'||route==='scene-viewer'
  let panel:HTMLDialogElement|undefined
  const address=()=>selected().dataset.viewer!+'?wall=1'

  function open(unavailable=false){
    if(panel?.open || typeof HTMLDialogElement==='undefined')return
    const syncAddress=(show:boolean)=>{
      // Instagram's “Open in browser” forwards the current location.
      const locationURL=new URL(location.href)
      if(show)locationURL.searchParams.set('wall','1')
      else locationURL.searchParams.delete('wall')
      history.replaceState(history.state,'',locationURL)
    }
    let pending=0
    const choice=selected()
    const asset=choice.dataset.model!
    const sheet=template.content.firstElementChild!.cloneNode(true) as HTMLDialogElement
    const get=<T extends HTMLElement>(selector:string)=>sheet.querySelector<T>(selector)!
    const mode=unavailable?'unavailable':native?'native':route
    get('[data-route="'+mode+'"]').hidden=false
    get('#wall-art').textContent=choice.getAttribute('aria-label')
    get<HTMLImageElement>('.wall-thumb').src=choice.querySelector('img')!.currentSrc||choice.href
    if(mode==='desktop'){
      get<HTMLImageElement>('.wall-qr').src=asset+'-'+document.documentElement.lang.split('-')[0]+'.svg'
    }else if(mode==='native'){
      const launch=get<HTMLAnchorElement>('.wall-launch')
      launch.rel=entry.rel
      launch.href=entry.href
      launch.addEventListener('click',()=>{
        // The link remains a normal browser action. If a WebView ignores it,
        // keep the user in the viewer with a copyable link to try externally.
        clearTimeout(pending)
        pending=window.setTimeout(()=>{
          get(route==='quick-look'?'[data-route=safari]':'[data-route=chrome]').hidden=false
        },2500)
      })
    }
    const url=address()
    const copy=get<HTMLButtonElement>('.wall-copy')
    if(mode==='safari'||mode==='chrome')copy.classList.add('action')
    copy.addEventListener('click',async()=>{
      try{
        await navigator.clipboard.writeText(url)
        copy.textContent=copy.dataset.done!
      }catch{
        const input=get<HTMLInputElement>('input')
        input.value=url
        input.hidden=false
        input.select()
      }
    })
    get('.wall-close').addEventListener('click',()=>sheet.close())
    sheet.addEventListener('click',e=>{if(e.target===sheet)sheet.close()})
    // Browsers can group both dialogs when a Story opens them on the same
    // navigation. Escape should dismiss only the top layer.
    sheet.addEventListener('keydown',event=>{
      if(event.key!=='Escape')return
      event.preventDefault()
      event.stopPropagation()
      sheet.close()
    })
    // Resizing the stage also triggers the renderer's ResizeObserver.
    // Commit height changes on the next frame to avoid a resize loop in WebKit.
    const fitPanel=()=>{
      if(sheet.open)proof.style.setProperty('--wall-height',sheet.offsetHeight+'px')
    }
    const size=new ResizeObserver(()=>requestAnimationFrame(fitPanel))
    const leave=()=>{if(document.hidden && pending)sheet.close()}
    document.addEventListener('visibilitychange',leave)
    sheet.addEventListener('close',()=>{
      clearTimeout(pending)
      size.disconnect()
      proof.style.removeProperty('--wall-height')
      document.removeEventListener('visibilitychange',leave)
      sheet.remove()
      if(panel===sheet){
        panel=undefined
        syncAddress(false)
        refresh()
      }
    },{once:true})
    // Keep the dialog inside the fullscreen element on phones.
    proof.append(sheet)
    panel=sheet
    sheet.showModal()
    fitPanel()
    size.observe(sheet)
    syncAddress(true)
    refresh()
  }

  // Keep the user's tap on the native link so Safari and Android can launch
  // AR directly. Other browsers get the QR code or the external-browser guide.
  if(route==='quick-look')entry.rel='ar'
  if(!native && typeof HTMLDialogElement!=='undefined'){
    entry.setAttribute('aria-haspopup','dialog')
    entry.addEventListener('click',event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
      event.preventDefault()
      open()
    })
  }
  return {
    open,
    get showing(){return !!panel?.open},
    close(){panel?.close()},
    update(staticOnly=false){
      const choice=selected()
      const viewer=choice.dataset.viewer!
      const model=new URL(choice.dataset.model!,viewer).href
      if(route==='quick-look'){
        entry.href=model+'.usdz#allowsContentScaling=0&canonicalWebPageURL='+encodeURIComponent(address())
      }else if(route==='scene-viewer'){
        entry.href=sceneIntent(model+'.glb',viewer)
      }else{
        entry.href=address()
      }
      if(staticOnly)caption.append(entry)
      else if(entry.parentElement!==tools)tools.insertBefore(entry,tools.lastElementChild)
    }
  }
}
