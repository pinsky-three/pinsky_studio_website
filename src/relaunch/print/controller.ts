import {setupTilt} from './tilt'
import type {Camera,renderer} from './renderer'

const room = document.querySelector<HTMLElement>('.print-room')
if (room) mount(room)

function mount(room:HTMLElement) {
  const get=<T extends HTMLElement>(selector:string)=>room.querySelector<T>(selector)!
  const choices=[...room.querySelectorAll<HTMLAnchorElement>('.print-thumbs a')]
  const proof=get('figure'), container=get('.print-view'), modal=get<HTMLDialogElement>('dialog')
  const canvas=get<HTMLCanvasElement>('canvas'), poster=get<HTMLImageElement>('.proof-stage img')
  const nav=get('.print-nav'), name=get('#print-name'), buy=get<HTMLAnchorElement>('[data-buy]')
  const flat=get<HTMLAnchorElement>('.flat-art'), share=get('button.print-share')
  const link=get<HTMLInputElement>('.print-url'), expand=get('button.proof-expand')
  const tools=get('.proof-tools'), detail=get('.proof-detail'), hint=get('.proof-hint')
  const sun=get<HTMLInputElement>('input[type=range]')
  const compare=get('.compare-print')
  const dragHint=hint.textContent, shareText=share.textContent
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const rest={yaw:.17,pitch:.40,sun:.72,zoom:1,x:0,y:0,front:0}
  const camera:Camera={...rest}
  const params=new URL(location.href)
  const initial=Number(params.searchParams.get('print'))-1
  let index=choices[initial]?initial:0
  const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n))
  let tiltX=0,tiltY=0
  const tilt=setupTilt(get<HTMLButtonElement>('.proof-tilt'),get('.motion-status'),get('.proof-stage'),(x,y,moving)=>{
    tiltX=x
    tiltY=y
    paint(moving)
  })
  let engine:ReturnType<typeof renderer>=null
  let version=0, pending=0, copyTimer=0, ready=false

  // The four full drawings and their static proofs remain available without WebGL.
  function select(i:number,navigate=true) {
    const choice=choices[i]
    index=i
    for(const a of choices){
      if (a===choice) a.setAttribute('aria-current','true')
      else a.removeAttribute('aria-current')
    }
    name.textContent=choice.getAttribute('aria-label')
    buy.href=choice.dataset.order!
    flat.href=choice.href
    poster.src=choice.dataset.proof!
    poster.alt=choice.querySelector('img')!.alt
    link.hidden=true
    link.value=choice.dataset.url!
    share.textContent=shareText
    if(navigate){
      const url=new URL(location.href)
      url.hash=''
      url.searchParams.set('print',String(i+1))
      history.replaceState(history.state,'',url)
      const lang=document.querySelector<HTMLAnchorElement>('a[hreflang]')
      if(lang){lang.search=url.search;lang.hash=''}
    }
    if(engine)void loadPaper(i)
  }

  nav.hidden=share.hidden=false
  const step=(offset:number)=>select((index+offset+choices.length)%choices.length)
  nav.firstElementChild!.addEventListener('click',()=>step(-1))
  nav.lastElementChild!.addEventListener('click',()=>step(1))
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
  if(typeof modal.showModal==='function')expand.hidden=false
  expand.addEventListener('click',()=>{
    if(modal.open){modal.close();return}
    container.style.height=proof.offsetHeight+'px'
    modal.append(proof)
    expand.setAttribute('aria-label',expand.dataset.close!)
    modal.showModal()
    expand.focus({preventScroll:true})
  })
  modal.addEventListener('close',()=>{
    container.append(proof)
    container.style.height=''
    expand.setAttribute('aria-label',openLabel)
    expand.focus({preventScroll:true})
  })

  function fallback(){
    version++
    ready=false
    engine=null
    cancelAnimationFrame(pending)
    tilt?.stop()
    compare.hidden=canvas.hidden=tools.hidden=true
  }
  function paint(moving=false){
    if(!ready || !engine)return
    // The wider diagonal view fits a little closer in a tall, expanded viewer.
    const fit=modal.open?clamp(canvas.clientHeight/canvas.clientWidth,1,1.18):1
    const angle={
      ...camera,
      zoom:Math.max(fit,camera.zoom),
      yaw:clamp(camera.yaw+tiltX*1.28,-.9,.9),
      pitch:clamp(camera.pitch+tiltY,-.64,1.01)
    }
    engine.draw(angle,moving)
  }
  async function loadPaper(i:number){
    const ticket=++version
    ready=false
    canvas.style.visibility='hidden'
    const art=new Image()
    art.src=choices[i].href
    try{
      await art.decode()
      if(ticket!==version||!engine)return
      engine.setArt(art,i)
      ready=true
      compare.hidden=tools.hidden=canvas.hidden=false
      paint()
      canvas.style.visibility='visible'
    }catch{
      if(ticket===version)fallback()
    }
  }
  async function init(){
    try{
      const {renderer}=await import('./renderer')
      engine=renderer(canvas)
      if(engine)await loadPaper(index)
    } catch { fallback() }
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()})
  canvas.addEventListener('webglcontextrestored',init)
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>paint()).observe(get('.proof-stage'))
  else window.addEventListener('resize',()=>paint())

  // Keep redraws demand-driven. The last frame uses the full display resolution.
  function animate(changes:Partial<Camera>){
    cancelAnimationFrame(pending)
    const from={...camera}, start=performance.now()
    const tick=(now:number)=>{
      const t=reduced.matches?1:Math.min(1,Math.max(0,(now-start)/340))
      for(const k of Object.keys(changes) as (keyof Camera)[]){
        camera[k]=from[k]+(changes[k]!-from[k])*(1-(1-t)**3)
      }
      paint(t<1)
      if(t<1)pending=requestAnimationFrame(tick)
    }
    pending=requestAnimationFrame(tick)
  }
  function zoom(enabled:boolean,reset=false,front=false){
    const light=reset?rest.sun:Number(sun.value)/100
    sun.value=String(Math.round(light*100))
    canvas.classList.toggle('macro',enabled)
    if(front)tilt?.stop()
    else if(reset)tilt?.recenter()
    detail.setAttribute('aria-pressed',String(enabled))
    hint.textContent=enabled?hint.dataset.move!:dragHint
    if(front)animate({...rest,front:1,yaw:0,pitch:0})
    else animate(enabled?{zoom:3.25,pitch:.72,yaw:.28,x:0,y:.085,sun:light,front:0}:{...rest,sun:light})
  }
  detail.addEventListener('click',()=>zoom(!canvas.classList.contains('macro')))
  get('.proof-reset').addEventListener('click',()=>zoom(false,true))
  compare.addEventListener('click',()=>{
    select(1)
    zoom(false,true,true)
    if(matchMedia('(max-width:800px)').matches)proof.scrollIntoView({block:'center'})
    else get('.print-photo').scrollIntoView({block:'start'})
  })
  sun.addEventListener('input',()=>{
    cancelAnimationFrame(pending)
    camera.sun=Number(sun.value)/100
    paint(true)
  })
  sun.addEventListener('change',()=>paint())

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
    paint(moving)
  }
  // Inline, the browser always owns vertical scroll and pinch zoom. Only
  // commit a deliberate sideways gesture to the camera. The dialog is free orbit.
  let pointer=-1,x=0,y=0,sideways=false,deciding=false
  function release(){
    if(pointer===-1)return
    pointer=-1
    paint()
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary){release();return}
    if(e.button!==0)return
    x=e.clientX;y=e.clientY;pointer=e.pointerId
    sideways=deciding=e.pointerType==='touch'&&!modal.open
    if(!deciding)canvas.setPointerCapture(pointer)
  })
  canvas.addEventListener('pointermove',e=>{
    if(pointer!==e.pointerId)return
    const dx=e.clientX-x, dy=e.clientY-y
    if(deciding){
      if(Math.hypot(dx,dy)<12)return
      if(Math.abs(dx)<1.7*Math.abs(dy)){release();return}
      deciding=false
      canvas.setPointerCapture(pointer)
    }
    const scale=Math.min(canvas.clientWidth,canvas.clientHeight)
    move(dx/scale,sideways?0:dy/scale,true)
    x=e.clientX;y=e.clientY
  })
  for(const event of ['pointerup','pointercancel','lostpointercapture']){
    canvas.addEventListener(event,release)
  }
  canvas.addEventListener('keydown',e=>{
    switch(e.key){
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
  void init()
}
