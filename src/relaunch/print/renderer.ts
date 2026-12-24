import mount from './mount.json'
import material from './paper.glsl?raw'
import gallery from './gallery.glsl?raw'

// A tileable relief field. Fine threads sit across the grain of the stock.
// Mipmaps average out the normal perturbations when viewed from a distance.
function paperRelief() {
  const side = 512, data = new Float32Array(side * side)
  let seed = 137
  const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296)
  const at = (x:number, y:number) => (y & 511)*side + (x & 511)
  for (let i=0; i<data.length; i++) data[i]=(random()+random()-1)*.36
  for (let j=0; j<13500; j++) {
    const x=random()*side, y=random()*side, a=random()*Math.PI, height=(random()-.48)*.63
    const vx=Math.cos(a), vy=Math.sin(a), length=2+random()*12
    for (let i=0; i<length; i++) {
      const px=x+vx*i, py=y+vy*i
      const fx=px-Math.floor(px), fy=py-Math.floor(py), d=height*Math.sin(Math.PI*i/length)
      for(let v=0;v<=1;v++) for(let u=0;u<=1;u++)
        data[at(Math.floor(px)+u,Math.floor(py)+v)]+=d*(u?fx:1-fx)*(v?fy:1-fy)
    }
  }
  const pixels=new Uint8ClampedArray(data.length*4)
  for(let y=0;y<side;y++) for(let x=0;x<side;x++){
    const i=at(x,y)*4
    pixels[i]=128+(data[at(x-1,y)]-data[at(x+1,y)])*146
    pixels[i+1]=128+(data[at(x,y-1)]-data[at(x,y+1)])*146
    pixels[i+2]=128+data[at(x,y)]*240
    pixels[i+3]=255
  }
  return new Uint8Array(pixels.buffer)
}

const vertex = `#version 300 es
void main(){
  vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2);
  gl_Position = vec4(p*2.-1.,0.,1.);
}`

export interface Camera {
  yaw:number; pitch:number; wall:number; zoom:number; x:number; y:number; front:number
}

export function renderer(canvas:HTMLCanvasElement, refresh:()=>void) {
  const gl=canvas.getContext('webgl2',{alpha:false,depth:false,stencil:false,antialias:false})
  if (!gl) return null
  const program=gl.createProgram()!
  const fragment=material.replace('#include "gallery.glsl"',gallery)
  for (const [kind, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const) {
    const shader=gl.createShader(kind)!
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader)||'Shader')
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)||'Link')
  gl.useProgram(program)
  const uniform=(name:string)=>gl.getUniformLocation(program,name)
  const resolution=uniform('resolution'),orbit=uniform('orbit'),target=uniform('target')
  const printScale=uniform('printScale')
  const zoom=uniform('zoom'),wall=uniform('wall'),front=uniform('front')
  // One world unit is the height of the sheet, including in the gallery.
  const [pw,ph]=mount.paper
  const [width,height,depth]=mount.frame
  gl.uniform2f(uniform('halfSheet'),pw/(2*ph),.5)
  gl.uniform2f(uniform('rim'),width/(2*ph),height/(2*ph))
  gl.uniform1f(uniform('railWidth'),mount.rail/ph)
  gl.uniform1f(uniform('faceZ'),depth/(2*ph))
  gl.uniform1i(uniform('art'),0)
  gl.uniform1i(uniform('fibre'),1)
  const textures=[gl.createTexture(),gl.createTexture()]
  gl.activeTexture(gl.TEXTURE1)
  gl.bindTexture(gl.TEXTURE_2D,textures[1])
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,512,512,0,gl.RGBA,gl.UNSIGNED_BYTE,paperRelief())
  gl.generateMipmap(gl.TEXTURE_2D)
  // Neutral one-pixel samples let the first print render immediately, even
  // on a connection too slow to load the scanned surfaces.
  for(const [unit,name,pixel] of [[2,'walnut',[128,128,128,255]],[3,'plaster',[128,128,255,255]]] as const){
    const texture=gl.createTexture()
    gl.uniform1i(uniform(name),unit)
    gl.activeTexture(gl.TEXTURE0+unit)
    gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(pixel))
    const sample=new Image()
    sample.onload=()=>{
      if(!gl.isTexture(texture))return
      gl.activeTexture(gl.TEXTURE0+unit)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sample)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.activeTexture(gl.TEXTURE0)
      refresh()
    }
    sample.src='/art/'+name+'.webp'
  }
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D,textures[0])
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  const anisotropic=gl.getExtension('EXT_texture_filter_anisotropic')
  if(anisotropic)gl.texParameterf(gl.TEXTURE_2D,anisotropic.TEXTURE_MAX_ANISOTROPY_EXT,
     Math.min(8,gl.getParameter(anisotropic.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  return {
    setArt(image:HTMLImageElement, index:number){
      // Fit each inked area to the margins of the physical proof.
      // Keep the drawing's aspect ratio and retain every mark.
      gl.uniform1f(printScale,mount.inkScale[index])
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
      gl.generateMipmap(gl.TEXTURE_2D)
    },
    draw(camera:Camera,moving=false){
      const w=canvas.clientWidth, h=canvas.clientHeight
      if(!w||!h)return
      const quality=Math.min(window.devicePixelRatio||1,2.25,(moving?850:1800)/Math.max(w,h))
      const width=Math.round(w*quality),height=Math.round(h*quality)
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
      gl.viewport(0,0,width,height)
      gl.uniform2f(resolution,width,height)
      gl.uniform2f(orbit,camera.yaw,camera.pitch)
      gl.uniform2f(target,camera.x,camera.y)
      gl.uniform1f(zoom,camera.zoom)
      gl.uniform1f(wall,camera.wall)
      gl.uniform1f(front,camera.front)
      gl.drawArrays(gl.TRIANGLES,0,3)
    }
  }
}
