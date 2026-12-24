import {gestures,onPaper} from './gestures'
import {setupTilt} from './tilt'
import {wallPreview} from './wall'
import type {Camera,renderer} from './renderer'

const room = document.querySelector<HTMLElement>('.print-room')
if (room) mount(room)

function mount(room:HTMLElement) {
  const get=<T extends HTMLElement>(selector:string)=>room.querySelector<T>(selector)!
  const choices=[...room.querySelectorAll<HTMLAnchorElement>('.print-thumbs a')]
  const proof=get('figure'), container=get('.print-view'), modal=get<HTMLDialogElement>('.proof-viewer')
  const canvas=get<HTMLCanvasElement>('canvas'), poster=get<HTMLImageElement>('.proof-stage img')
  const nav=get('.print-nav'), name=get('#print-name'), email=get<HTMLAnchorElement>('[data-buy]')
  const chatLinks=room.querySelectorAll<HTMLAnchorElement>('.print-order')
  const flat=get<HTMLAnchorElement>('.flat-art'), share=get('button.print-share')
  const link=get<HTMLInputElement>('.print-url'), expand=get('button.proof-expand')
  const tools=get('.proof-tools'), caption=get('.proof figcaption')
  const detail=get('.proof-detail'), hint=get('.proof-hint')
  const frameButton=get<HTMLButtonElement>('.proof-frame'),pages=get('.proof-pages')
  const counter=get('.proof-pages span')
  const compare=get('.compare-print')
  const dragHint=hint.textContent, shareText=share.textContent
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const rest={yaw:.17,pitch:.40,zoom:1,x:0,y:0,front:0}
  const camera={...rest}
  const handoff=new URL(location.href).searchParams.get('wall')
  const startFramed=handoff==='1'||handoff==='unavailable'
  let wall=startFramed?1:0, sceneFrame=0
  frameButton.dataset.framed=String(startFramed)
  const entry=room.dataset.viewerEntry
  const initial=Number(entry ?? new URL(location.href).searchParams.get('print'))-1
  let index=choices[initial]?initial:0
  const previewWall=wallPreview(proof,()=>choices[index],paint)
  let staticOnly=false
  const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n))
  let tiltX=0,tiltY=0
  const tilt=setupTilt(proof,reduced,(x,y,moving)=>{
    tiltX=x
    tiltY=y
    paint(moving)
  })
  let engine:ReturnType<typeof renderer>=null
  let version=0, pending=0, copyTimer=0, ready=false

  function syncLocation(){
    const choice=choices[index]
    const url=new URL(location.href)
    url.searchParams.delete('wall')
    const target=new URL(modal.open?choice.dataset.viewer!:choice.dataset.url!)
    url.pathname=target.pathname
    url.hash=''
    if(modal.open)url.searchParams.delete('print')
    else url.searchParams.set('print',String(index+1))
    // Keep incoming campaign parameters, but never include them in copied links.
    if(url.href!==location.href)history.replaceState(history.state,'',url)
    const lang=document.querySelector<HTMLAnchorElement>('a[hreflang]')
    if(lang){
      const query=new URLSearchParams(url.search)
      query.set('print',String(index+1))
      lang.search=query.toString()
      lang.hash=''
    }
    document.title='Grid Deformations · '+name.textContent+' · Pinsky Three'
  }

  // The four full drawings and their static proofs remain available without WebGL.
  function select(i:number,navigate=true) {
    const choice=choices[i]
    index=i
    previewWall.update(staticOnly)
    for(const a of choices){
      if (a===choice) a.setAttribute('aria-current','true')
      else a.removeAttribute('aria-current')
    }
    name.textContent=choice.getAttribute('aria-label')
    counter.textContent=(i+1)+' / '+choices.length
    counter.setAttribute('aria-label',name.textContent!)
    email.href=choice.dataset.order!
    for(const a of chatLinks)a.href=choice.dataset.chat!
    flat.href=choice.href
    poster.src=choice.dataset.proof!
    poster.alt=choice.querySelector('img')!.alt
    link.hidden=true
    link.value=choice.dataset.viewer!
    share.textContent=shareText
    if(navigate)syncLocation()
    if(engine)void loadPaper(i)
  }

  nav.hidden=share.hidden=false
  const step=(offset:number)=>select((index+offset+choices.length)%choices.length)
  for(const group of [nav,pages]){
    group.firstElementChild!.addEventListener('click',()=>step(-1))
    group.lastElementChild!.addEventListener('click',()=>step(1))
  }
  choices.forEach((a,i)=>{
    a.addEventListener('click',e=>{
      if(e.metaKey||e.altKey||e.ctrlKey||e.shiftKey)return
      e.preventDefault()
      if(index!==i)select(i)
    })
    a.addEventListener('keydown',e=>{
      if (e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault()
        step(e.key==='ArrowLeft'?-1:1)
        choices[index].focus()
      }
    })
  })
  share.addEventListener('click',async()=>{
    const url=link.value
    try{
      await navigator.clipboard.writeText(url)
      if(url!==link.value)return
      share.textContent=share.dataset.copied!
      clearTimeout(copyTimer)
      copyTimer=window.setTimeout(()=>{share.textContent=shareText},2300)
    } catch {
      link.hidden=false
      link.focus()
      link.select()
    }
  })
  select(index,false)

  const openLabel=expand.getAttribute('aria-label')!
  proof.addEventListener('keydown',()=>proof.classList.remove('quiet'))
  if(typeof modal.showModal==='function')expand.hidden=false
  function openViewer(fromTap:boolean){
    container.style.height=proof.offsetHeight+'px'
    modal.append(proof)
    expand.setAttribute('aria-label',expand.dataset.close!)
    canvas.setAttribute('aria-describedby','viewer-help')
    modal.showModal()
    expand.focus({preventScroll:true})
    syncLocation()
    // Story visits open the full-viewport dialog without requesting permissions.
    if(fromTap && navigator.maxTouchPoints && document.fullscreenEnabled && proof.requestFullscreen){
      proof.requestFullscreen({navigationUI:'hide'}).catch(()=>{})
    }
  }
  expand.addEventListener('click',()=>{
    if(modal.open)modal.close()
    else openViewer(true)
  })
  document.addEventListener('fullscreenchange',()=>{
    if(modal.open && !document.fullscreenElement && !document.hidden && !proof.querySelector('.wall-sheet[open]'))modal.close()
  })
  modal.addEventListener('close',()=>{
    previewWall.close()
    if(document.fullscreenElement===proof)document.exitFullscreen().catch(()=>{})
    clearGestures()
    proof.classList.remove('quiet')
    canvas.setAttribute('aria-describedby','print-name')
    container.append(proof)
    container.style.height=''
    expand.setAttribute('aria-label',openLabel)
    expand.focus({preventScroll:true})
    syncLocation()
    paint()
  })

  function fallback(){
    version++
    ready=false
    engine=null
    cancelAnimationFrame(pending)
    cancelAnimationFrame(sceneFrame)
    sceneFrame=0
    wall=Number(frameButton.dataset.framed==='true')
    tilt?.setEnabled(false)
    proof.classList.remove('quiet')
    compare.hidden=canvas.hidden=tools.hidden=true
    staticOnly=true
    previewWall.update(true)
  }
  // The handoff panel shows the framed model without modifying the user's
  // tabletop, orbit or zoom. Closing it restores the previous view.
  const framing=()=>previewWall.showing?1:wall
  function fit(){
    const scale=1-.235*framing()
    if(!modal.open)return scale
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w || !h)return scale
    // Center the entire sheet between the controls. Tapping to hide them
    // shouldn't change the size of the drawing under the visitor's fingers.
    if(!caption.offsetHeight)return scale*1.07
    const rail=tools.offsetHeight>tools.offsetWidth
    const areaWidth=rail?w-2*(w-caption.offsetLeft):w
    const areaHeight=rail?h:h-2*caption.offsetHeight
    return scale*clamp(Math.min(areaWidth*1.33,areaHeight*1.11)/Math.min(w,h),.7,1.33)
  }
  function view(base=fit()):Camera{
    const pose=previewWall.showing?rest:camera
    const frame=framing()
    const motion=(1-pose.front)*(1-.34*frame)/Math.sqrt(pose.zoom)
    return {
      ...pose,wall:frame,
      zoom:Math.min(5.5,base+pose.zoom-1),
      yaw:clamp(pose.yaw+.08*frame+tiltX*motion*1.18,-.9,.9),
      pitch:clamp(pose.pitch-.345*frame+tiltY*motion,-.64,1.01)
    }
  }
  let dragFrame=0
  function paint(moving=false){
    cancelAnimationFrame(dragFrame)
    dragFrame=0
    if(ready && engine && !sceneFrame)engine.draw(view(),moving)
  }
  // Two fingers can produce several pointer events in a single display frame.
  function paintDrag(){
    if(!sceneFrame && !dragFrame)dragFrame=requestAnimationFrame(()=>paint(true))
  }
  async function loadPaper(i:number){
    const ticket=++version
    ready=false
    const preview=choices[i].querySelector('img')!
    const art=new Image()
    art.src=choices[i].href
    function show(image:HTMLImageElement){
      if(ticket!==version||!engine)return
      engine.setArt(image,i)
      ready=true
      if(staticOnly){
        staticOnly=false
        previewWall.update()
      }
      tilt?.setEnabled(true)
      compare.hidden=tools.hidden=canvas.hidden=false
      paint()
      canvas.style.visibility='visible'
    }
    // Use the gallery image as a temporary texture. The new selection can
    // already be tilted, framed and zoomed while the full scan downloads.
    if(preview.complete && preview.naturalWidth)show(preview)
    else{
      canvas.style.visibility='hidden'
      preview.decode().then(()=>{if(!ready)show(preview)}).catch(()=>{})
    }
    try{
      await art.decode()
      show(art)
    }catch{
      if(ticket===version && !ready)fallback()
    }
  }
  async function init(){
    try{
      const {renderer}=await import('./renderer')
      engine=renderer(canvas,()=>{if(framing()>0)paint()})
      if(engine)await loadPaper(index)
      else fallback()
    } catch { fallback() }
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()})
  canvas.addEventListener('webglcontextrestored',init)
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>paint()).observe(get('.proof-stage'))
  else window.addEventListener('resize',()=>paint())

  // Keep redraws demand-driven. The last frame uses the full display resolution.
  function animate(changes:Partial<typeof rest>){
    cancelAnimationFrame(pending)
    const from={...camera}, start=performance.now()
    const tick=(now:number)=>{
      const t=reduced.matches?1:Math.min(1,Math.max(0,(now-start)/340))
      for(const k of Object.keys(changes) as (keyof typeof rest)[]){
        camera[k]=from[k]+(changes[k]!-from[k])*(1-(1-t)**3)
      }
      paint(t<1)
      if(t<1)pending=requestAnimationFrame(tick)
    }
    pending=requestAnimationFrame(tick)
  }
  function macro(enabled:boolean){
    if(canvas.classList.contains('macro')===enabled)return
    canvas.classList.toggle('macro',enabled)
    detail.setAttribute('aria-pressed',String(enabled))
    hint.textContent=enabled?hint.dataset.move!:dragHint
  }
  function zoom(enabled:boolean,reset=false,front=false){
    macro(enabled)
    if(reset)tilt?.recenter()
    if(front)animate({...rest,front:1,yaw:0,pitch:0})
    else animate(enabled?{zoom:3.25,pitch:.72,yaw:.28,x:0,y:.085,front:0}:rest)
  }
  // Scene progress drives both the camera and the material shader. Keep it
  // independent of pan and zoom so an interrupted gesture never leaves half a frame.
  function setFramed(framed:boolean){
    frameButton.dataset.framed=String(framed)
    const start=performance.now(),from=wall,to=Number(framed)
    cancelAnimationFrame(sceneFrame)
    const duration=820*Math.sqrt(Math.abs(to-from))
    const tick=(now:number)=>{
      const t=reduced.matches || !duration?1:clamp((now-start)/duration,0,1)
      wall=t===1?to:from+(to-from)*t*t*t*(10+t*(6*t-15))
      sceneFrame=t<1?requestAnimationFrame(tick):0
      // Use the latest tilt and zoom in this one draw, even while both change.
      if(ready && engine)engine.draw(view(),t<1)
    }
    sceneFrame=requestAnimationFrame(tick)
  }
  frameButton.addEventListener('click',()=>{
    if(camera.front || camera.zoom!==1 || canvas.classList.contains('macro'))zoom(false)
    setFramed(frameButton.dataset.framed!=='true')
  })
  detail.addEventListener('click',()=>zoom(!canvas.classList.contains('macro')))
  get('.proof-reset').addEventListener('click',()=>zoom(false,true))
  compare.addEventListener('click',()=>{
    select(1)
    setFramed(false)
    zoom(false,true,true)
    if(matchMedia('(max-width:800px)').matches)proof.scrollIntoView({block:'center'})
    else get('.print-photo').scrollIntoView({block:'start'})
  })
  function move(dx:number,dy:number,moving=false){
    cancelAnimationFrame(pending)
    if(canvas.classList.contains('macro')){
      camera.x=clamp(camera.x-dx*.53,-.31,.31)
      camera.y=clamp(camera.y+dy*.60,-.44,.44)
    }else{
      camera.front=0
      camera.yaw=clamp(camera.yaw-dx*2.7,-.9,.9)
      camera.pitch=clamp(camera.pitch+dy*2.5,-.64,1.01)
    }
    if(moving)paintDrag()
    else paint()
  }
  const clearGestures=gestures(canvas,{
    expanded:()=>modal.open,
    expand:()=>{if(!expand.hidden)expand.click()},
    zoomed:()=>canvas.classList.contains('macro'),
    move:(dx,dy)=>move(dx,dy,true),
    end:()=>paint(),
    tap(){
      if(!modal.open)return
      if(proof.classList.toggle('quiet'))canvas.focus({preventScroll:true})
    },
    doubleTap(point){
      if(!modal.open)return
      if(canvas.classList.contains('macro')){zoom(false);return}
      const p=onPaper(point,canvas.getBoundingClientRect(),view())
      macro(true)
      animate({zoom:3.25,x:clamp(camera.x+p.x,-.31,.31),y:clamp(camera.y+p.y,-.44,.44)})
    },
    pinch(from,to,ratio){
      cancelAnimationFrame(pending)
      const rect=canvas.getBoundingClientRect()
      const min=fit()
      const before=view(min)
      const next=clamp(before.zoom*ratio,min,5.5)
      if(next<=min){
        camera.zoom=1
        camera.x=camera.y=0
        macro(false)
      }else{
        const a=onPaper(from,rect,before)
        const b=onPaper(to,rect,{...before,zoom:next})
        camera.zoom=1+next-min
        camera.x=clamp(camera.x+a.x-b.x,-.31,.31)
        camera.y=clamp(camera.y+a.y-b.y,-.44,.44)
        macro(true)
      }
      paintDrag()
    }
  })
  canvas.addEventListener('keydown',e=>{
    switch(e.key){
      case 'Enter':case ' ':
        if(expand.hidden)return
        if(modal.open)proof.classList.toggle('quiet')
        else expand.click()
        e.stopPropagation()
        break
      case 'ArrowLeft':move(-.075,0);break
      case 'ArrowRight':move(.075,0);break
      case 'ArrowUp':move(0,-.075);break
      case 'ArrowDown':move(0,.075);break
      case '+':case '=':zoom(true);break
      case '-':zoom(false);break
      case '0':zoom(false,true);break
      default:return
    }
    e.preventDefault()
  })
  if(entry && !expand.hidden)openViewer(false)
  if(startFramed && !expand.hidden)previewWall.open(handoff==='unavailable')
  void init()
}
