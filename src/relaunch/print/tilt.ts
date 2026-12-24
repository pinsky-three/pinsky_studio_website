// The browser supplies a fused orientation. Only relative tilt matters here.
type Axes = {x:number[], y:number[], z:number[]}
const rad=Math.PI/180
function axes(a:number,b:number,g:number):Axes {
  const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cg=Math.cos(g),sg=Math.sin(g)
  // Columns of Rz(alpha) Rx(beta) Ry(gamma). Using vectors avoids jumps at 0/360.
  return {
    x:[ca*cg-sa*sb*sg,sa*cg+ca*sb*sg,-cb*sg],
    y:[-sa*cb,ca*cb,sb],
    z:[ca*sg+sa*sb*cg,sa*sg-ca*sb*cg,cb*cg]
  }
}
const dot=(a:number[],b:number[])=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const limit=(value:number)=>Math.max(-.5,Math.min(.5,value))

export function setupTilt(button:HTMLButtonElement, status:HTMLElement, stage:HTMLElement,
                          render:(x:number,y:number,moving:boolean)=>void){
  const Orientation=window.DeviceOrientationEvent as (typeof DeviceOrientationEvent & {
    requestPermission?:()=>Promise<string>
  }) | undefined
  if(!Orientation || !window.isSecureContext ||
     !(navigator.maxTouchPoints || matchMedia('(pointer: coarse)').matches))return
  button.hidden=false
  const label=button.querySelector('span')!
  const original=label.textContent
  let reference:Axes|undefined
  let active=false,visible=true,request=0,timeout=0,frame=0,notice=0
  let x=0,y=0,toX=0,toY=0,last=0

  function update(now:number){
    frame=0
    if(!active||!visible)return
    const dt=Math.min(65,now-last)
    if(dt<28){frame=requestAnimationFrame(update);return}
    last=now
    const k=1-Math.exp(-dt/75)
    x+=(toX-x)*k
    y+=(toY-y)*k
    const moving=Math.hypot(toX-x,toY-y)>.002
    render(x,y,moving)
    if(moving)frame=requestAnimationFrame(update)
  }
  function orient(e:DeviceOrientationEvent){
    if(!active || !visible || e.beta==null || e.gamma==null ||
       !Number.isFinite(e.beta) || !Number.isFinite(e.gamma))return
    const current=axes((e.alpha||0)*rad,e.beta*rad,e.gamma*rad)
    if(!reference){
      reference=current
      clearTimeout(timeout)
      button.removeAttribute('aria-busy')
      return
    }
    const angle=(screen.orientation?.angle ?? window.orientation ?? 0)*rad
    const dx=dot(current.z,reference.x),dy=-dot(current.z,reference.y)
    toX=limit(dx*Math.cos(angle)+dy*Math.sin(angle))
    toY=limit(dy*Math.cos(angle)-dx*Math.sin(angle))
    if(!frame && Math.hypot(toX-x,toY-y)>.007)frame=requestAnimationFrame(update)
  }
  function recenter(){
    reference=undefined
    x=y=toX=toY=0
    cancelAnimationFrame(frame)
    frame=0
    render(0,0,false)
  }
  function suspend(){
    clearTimeout(timeout)
    window.removeEventListener('deviceorientation',orient)
    recenter()
  }
  function stop(message=''){
    request++
    active=false
    suspend()
    button.setAttribute('aria-pressed','false')
    button.removeAttribute('aria-busy')
    label.textContent=original
    clearTimeout(notice)
    status.textContent=message
    if(message)notice=window.setTimeout(()=>{status.textContent=''},6000)
  }
  function listen(){
    window.addEventListener('deviceorientation',orient)
    timeout=window.setTimeout(()=>stop(button.dataset.unavailable),4000)
  }
  button.addEventListener('click',async()=>{
    if(active || button.hasAttribute('aria-busy')){stop();return}
    const id=++request
    status.textContent=''
    button.setAttribute('aria-busy','true')
    try{
      // Safari requires the request directly inside this user gesture.
      const result=Orientation?.requestPermission ? await Orientation.requestPermission() : 'granted'
      if(id!==request)return
      if(result!=='granted'){stop(button.dataset.denied);return}
      active=true
      label.textContent=button.dataset.stop!
      button.setAttribute('aria-pressed','true')
      if(visible)listen()
    }catch{
      if(id===request)stop(button.dataset.unavailable)
    }
  })

  if(typeof IntersectionObserver!=='undefined'){
    new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting===visible)return
      visible=entry.isIntersecting
      if(active)visible?listen():suspend()
    }).observe(stage)
  }
  const rotate=()=>{if(active)recenter()}
  screen.orientation?.addEventListener?.('change',rotate)
  window.addEventListener('orientationchange',rotate)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  window.addEventListener('pagehide',()=>stop())
  return {stop,recenter}
}
