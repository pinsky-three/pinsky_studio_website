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

export function setupTilt(proof:HTMLElement, reduced:MediaQueryList,
                          render:(x:number,y:number,moving:boolean)=>void){
  const Orientation=window.DeviceOrientationEvent as (typeof DeviceOrientationEvent & {
    requestPermission?:()=>Promise<string>
  }) | undefined
  if(!Orientation || !window.isSecureContext ||
     !(navigator.maxTouchPoints || matchMedia('(pointer: coarse)').matches))return
  let reference:Axes|undefined
  let access=Orientation.requestPermission?'prompt':'granted'
  let enabled=false,visible=true,listening=false,frame=0
  let x=0,y=0,toX=0,toY=0,last=0

  function update(now:number){
    frame=0
    if(!listening)return
    const dt=Math.min(65,now-last)
    if(dt<22){frame=requestAnimationFrame(update);return}
    last=now
    const k=1-Math.exp(-dt/95)
    x+=(toX-x)*k
    y+=(toY-y)*k
    const moving=Math.hypot(toX-x,toY-y)>.002
    render(x,y,moving)
    if(moving)frame=requestAnimationFrame(update)
  }
  function orient(e:DeviceOrientationEvent){
    if(!listening || e.beta==null || e.gamma==null ||
       !Number.isFinite(e.beta) || !Number.isFinite(e.gamma))return
    const current=axes((e.alpha||0)*rad,e.beta*rad,e.gamma*rad)
    if(!reference){reference=current;return}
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
  function sync(){
    const next=enabled && visible && !document.hidden && !reduced.matches && access==='granted'
    if(listening===next)return
    listening=next
    if(next)window.addEventListener('deviceorientation',orient)
    else{
      window.removeEventListener('deviceorientation',orient)
      recenter()
    }
  }
  // Some browsers require transient activation. Ask once on a viewer action,
  // before a fullscreen request can consume it. Never ask on scroll or purchase.
  if(Orientation.requestPermission){
    proof.addEventListener('click',async event=>{
      if(access!=='prompt' || !enabled || reduced.matches)return
      const el=event.target as Element
      if(!el.closest('canvas,.proof-tools button,.print-view .proof-expand'))return
      access='pending'
      try{access=await Orientation.requestPermission!()}
      catch{access='denied'}
      sync()
    },true)
  }
  if(typeof IntersectionObserver!=='undefined'){
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting
      sync()
    }).observe(proof.querySelector('.proof-stage')!)
  }
  const rotate=()=>{if(listening)recenter()}
  screen.orientation?.addEventListener?.('change',rotate)
  window.addEventListener('orientationchange',rotate)
  reduced.addEventListener?.('change',sync)
  document.addEventListener('visibilitychange',sync)
  window.addEventListener('pagehide',()=>{visible=false;sync()})
  window.addEventListener('pageshow',()=>{visible=true;sync()})
  return {setEnabled(on:boolean){enabled=on;sync()},recenter}
}
