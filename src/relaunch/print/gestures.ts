import type { Camera } from './renderer'

type Point = {x:number; y:number}
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)
const center=(a:Point,b:Point)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})

// Intersect the camera ray with the plane of the paper. Mirror the perspective
// and roll in paper.glsl so a pinch follows the ink under both fingers.
export function onPaper(p:Point,rect:DOMRect,camera:Camera){
  const {yaw,pitch,front,zoom,wall}=camera
  const roll=(.181-.09*yaw)*(1-front)*(1-wall)
  const scale=1.255/(zoom*Math.min(rect.width,rect.height))
  const u=(p.x-rect.left-rect.width/2)*scale
  const v=(rect.top+rect.height/2-p.y)*scale
  const x=u*Math.cos(roll)-v*Math.sin(roll),y=u*Math.sin(roll)+v*Math.cos(roll)
  const d=(3.35+3.65*front+1.3*wall)/zoom
  const sa=Math.sin(yaw),ca=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch)
  const sx=sa*cp,sy=-sp,sz=ca*cp
  const t=d*sz/Math.max(.05,d*sz+sa*x-ca*sp*y)
  return {x:(d-d*t)*sx+t*(ca*x+sa*sp*y), y:(d-d*t)*sy+t*cp*y}
}

interface Handlers {
  expanded:()=>boolean
  expand:()=>void
  zoomed:()=>boolean
  move:(dx:number,dy:number)=>void
  pinch:(from:Point,to:Point,ratio:number)=>void
  end:()=>void
  tap:()=>void
  doubleTap:(point:Point)=>void
}

export function gestures(canvas:HTMLCanvasElement,actions:Handlers){
  const points=new Map<number,Point>()
  let tapOnly=false,dragging=false,canTap=false
  let tapTimer=0,firstTap:Point|undefined
  const cancelTap=()=>{
    clearTimeout(tapTimer)
    firstTap=undefined
  }
  function tap(p:Point){
    if(firstTap && distance(p,firstTap)<36){
      cancelTap()
      actions.doubleTap(p)
    }else{
      cancelTap()
      firstTap=p
      tapTimer=window.setTimeout(()=>{firstTap=undefined;actions.tap()},265)
    }
  }
  function clear(){
    cancelTap()
    points.clear()
    dragging=canTap=false
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||points.size>=2)return
    if(!actions.expanded()&&!e.isPrimary){clear();return}
    const pinch=points.size>0
    if(pinch)cancelTap()
    canTap=!pinch
    tapOnly=e.pointerType==='touch'&&!actions.expanded()
    dragging=pinch
    points.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(!tapOnly)canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove',e=>{
    const prev=points.get(e.pointerId)
    if(!prev)return
    const next={x:e.clientX,y:e.clientY}
    // Inline, leave the whole touch sequence to the browser. A scroll may
    // start horizontally or reverse direction before pointercancel arrives.
    if(tapOnly){
      if(distance(prev,next)>=8)clear()
      return
    }
    if(points.size===2){
      const other=[...points.values()].find(p=>p!==prev)!
      const before=distance(prev,other),after=distance(next,other)
      if(Math.min(before,after)>16)actions.pinch(center(prev,other),center(next,other),after/before)
    }else{
      const dx=next.x-prev.x,dy=next.y-prev.y
      if(!dragging){
        if(Math.hypot(dx,dy)<5)return
        canTap=false
        cancelTap()
        dragging=true
      }
      if(actions.expanded() && actions.zoomed()){
        actions.pinch(prev,next,1)
      }else{
        const size=Math.min(canvas.clientWidth,canvas.clientHeight)
        actions.move(dx/size,dy/size)
      }
    }
    points.set(e.pointerId,next)
  })
  function release(e:PointerEvent){
    const start=points.get(e.pointerId)
    if(!start)return
    points.delete(e.pointerId)
    const point={x:e.clientX,y:e.clientY}
    if(canTap && e.type==='pointerup' && distance(start,point)<8){
      if(actions.expanded())tap(point)
      else actions.expand()
    }
    canTap=false
    if(!points.size && dragging)actions.end()
  }
  canvas.addEventListener('pointerup',release)
  canvas.addEventListener('pointercancel',release)
  canvas.addEventListener('lostpointercapture',release)
  return clear
}
