// Offline asset build on macOS. Lengths in the mount specification are millimeters.
// Only the existing public gallery scans and walnut grain go into these models.
import {execFileSync} from 'node:child_process'
import {copyFileSync,mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {Document,NodeIO} from '@gltf-transform/core'
import {validateBytes} from 'gltf-validator'
import {renderSVG} from 'uqr'
import sharp from 'sharp'
import mount from '../src/relaunch/print/mount.json' with {type:'json'}

const output=resolve('public/art/ar')
const [pw,ph]=mount.paper
const [width,height,depth]=mount.frame
const {rail}=mount
const innerX=width/2-rail,innerY=height/2-rail
const matZ=15, paperZ=21
const surface=(name,roughness)=>({name,roughness,points:[],uv:[],normals:[],indices:[]})
const frame=surface('Walnut',.48),mat=surface('Mount',.9),print=surface('Cotton',.86)
const surfaces=[frame,mat,print]
const round=x=>Number(x.toFixed(8))

// Counterclockwise quads. Flat normals keep the mitres crisp in both formats.
function quad(part,points,uv){
  const [a,b,c]=points
  const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i])
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
  const normal=n.map(x=>round(x/Math.hypot(...n)))
  const base=part.points.length
  for(let i=0;i<4;i++){
    part.points.push(points[i].map(x=>round(x/1000)))
    part.normals.push(normal)
    part.uv.push(uv[i].map(round))
  }
  part.indices.push(base,base+1,base+2,base,base+2,base+3)
}

const corners=(x,y,z)=>[[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]]
const faceUV=[[0,1],[1,1],[1,0],[0,0]]
// Sweep a beveled section around the frame. UVs follow the four lengths of
// wood and run across the lip into the recess without stretching the grain.
const profile=[[0,0,0],[0,depth-1,41],[1,depth,42],[rail-1,depth,54],
               [rail,depth-1,55],[rail,0,96],[0,0,110]]
for(let side=0;side<4;side++){
  const next=(side+1)%4
  for(let i=1;i<profile.length;i++){
    const [d1,z1,t1]=profile[i-1],[d2,z2,t2]=profile[i]
    const a=corners(width/2-d1,height/2-d1,z1)
    const b=corners(width/2-d2,height/2-d2,z2)
    const points=[a[side],a[next],b[next],b[side]]
    quad(frame,points,points.map((p,k)=>[.5+p[side%2]/660,.04+side*.23+(k<2?t1:t2)/620]))
  }
}
// Solid backing and a raised sheet, separated from the mount by a shadow gap.
function slab(part,x,y,back,front){
  const a=corners(x,y,back),b=corners(x,y,front)
  quad(part,b,faceUV)
  quad(part,[...a].reverse(),[[.05,.05],[.08,.05],[.08,.02],[.05,.02]])
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    quad(part,[a[i],a[j],b[j],b[i]],[[.1,.004],[.9,.004],[.9,.001],[.1,.001]])
  }
}
slab(mat,innerX,innerY,0,matZ)
slab(print,pw/2,ph/2,paperZ-.7,paperZ)

// Bake diffuse color only. Native AR supplies the room light and reflections.
async function pixels(w,h,sample,quality=92){
  const data=new Uint8ClampedArray(w*h*3)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    data.set(sample((x+.5)/w,(y+.5)/h,y*w+x),(y*w+x)*3)
  }
  return sharp(Buffer.from(data.buffer),{raw:{width:w,height:h,channels:3}})
    .jpeg({quality,chromaSubsampling:'4:4:4'}).toBuffer()
}
const grain=await sharp('public/art/walnut.webp').resize(1024,1024).greyscale().raw().toBuffer()
frame.image=await pixels(1024,1024,(_u,_v,i)=>{
  const tone=(grain[i]/128)**2.45
  return [.30,.135,.052].map(k=>255*(k*tone)**(1/2.2))
},87)
mat.image=await pixels(768,1024,(u,v)=>{
  const x=Math.abs((2*u-1)*innerX),y=Math.abs((2*v-1)*innerY)
  const edge=Math.min(innerX-x,innerY-y)
  const gap=Math.hypot(Math.max(x-pw/2,0),Math.max(y-ph/2,0))
  const ao=1-.2*Math.exp(-edge/6)-.15*Math.exp(-gap/3)
  return [242*ao,238*ao,231*ao]
})
async function ink(n){
  // Same scan coordinates and paper edge fade as paper.glsl. Preserve all marks.
  const scale=mount.inkScale[n-1]
  const w=1188,h=1680
  const sw=Math.round(h*.8*scale),sh=Math.round(h*scale)
  const scan=await sharp('public/art/grid-'+n+'.jpg').resize(sw,sh,{fit:'fill'}).removeAlpha().raw().toBuffer()
  return pixels(w,h,(u,v)=>{
    const sx=(u-.5)*w/sw,sy=(v-.5)*h/sh
    const border=Math.max(Math.abs(sx),Math.abs(sy))
    const t=Math.min(1,Math.max(0,(border-.446)/.047))
    const fade=t*t*(3-2*t)
    if(fade===1)return [252,250,246]
    const k=3*(Math.floor((sy+.5)*sh)*sw+Math.floor((sx+.5)*sw))
    return [252,250,246].map((value,c)=>scan[k+c]*(1-fade)+value*fade)
  },94)
}

async function android(name){
  const doc=new Document(),scene=doc.createScene(name),buffer=doc.createBuffer()
  doc.getRoot().setDefaultScene(scene)
  for(const s of surfaces){
    const accessor=(type,data)=>doc.createAccessor().setBuffer(buffer).setType(type).setArray(data)
    const image=doc.createTexture(s.name).setMimeType('image/jpeg').setImage(s.image)
    const material=doc.createMaterial(s.name).setBaseColorTexture(image)
      .setMetallicFactor(0).setRoughnessFactor(s.roughness)
    const geometry=doc.createPrimitive().setMaterial(material)
      .setAttribute('POSITION',accessor('VEC3',new Float32Array(s.points.flat())))
      .setAttribute('NORMAL',accessor('VEC3',new Float32Array(s.normals.flat())))
      .setAttribute('TEXCOORD_0',accessor('VEC2',new Float32Array(s.uv.flat())))
      .setIndices(accessor('SCALAR',new Uint16Array(s.indices)))
    scene.addChild(doc.createNode(s.name).setMesh(doc.createMesh(s.name).addPrimitive(geometry)))
  }
  const bytes=await new NodeIO().writeBinary(doc)
  const {issues}=await validateBytes(bytes)
  if(issues.numErrors || issues.numWarnings)throw Error(JSON.stringify(issues.messages))
  writeFileSync(join(output,name+'.glb'),bytes)
}

// Quick Look places the local base against its anchor. Rotate the upright
// glTF geometry by -90 degrees about X so the back is at Y=0 and faces +Y.
const baseDown=([x,y,z])=>[x,z,-y]
const tuples=rows=>rows.map(row=>'('+row.join(', ')+')').join(', ')
function usdPart(s){
  const positions=s.points.map(baseDown)
  const bound=fn=>[0,1,2].map(i=>fn(...positions.map(p=>p[i])))
  return `
    def Mesh "${s.name}" (
        prepend apiSchemas = ["MaterialBindingAPI"]
    ) {
        uniform token subdivisionScheme = "none"
        float3[] extent = [${tuples([bound(Math.min),bound(Math.max)])}]
        int[] faceVertexCounts = [${Array(s.indices.length/3).fill(3)}]
        int[] faceVertexIndices = [${s.indices}]
        point3f[] points = [${tuples(positions)}]
        normal3f[] normals = [${tuples(s.normals.map(baseDown))}] (interpolation = "vertex")
        texCoord2f[] primvars:st = [${tuples(s.uv.map(([u,v])=>[u,round(1-v)]))}] (interpolation = "vertex")
        rel material:binding = </Print/${s.name}Finish>
    }
    def Material "${s.name}Finish" {
        token outputs:surface.connect = </Print/${s.name}Finish/PBR.outputs:surface>
        def Shader "PBR" {
            uniform token info:id = "UsdPreviewSurface"
            color3f inputs:diffuseColor.connect = </Print/${s.name}Finish/Albedo.outputs:rgb>
            float inputs:metallic = 0
            float inputs:roughness = ${s.roughness}
            token outputs:surface
        }
        def Shader "UV" {
            uniform token info:id = "UsdPrimvarReader_float2"
            string inputs:varname = "st"
            float2 outputs:result
        }
        def Shader "Albedo" {
            uniform token info:id = "UsdUVTexture"
            asset inputs:file = @${s.name}.jpg@
            token inputs:sourceColorSpace = "sRGB"
            float2 inputs:st.connect = </Print/${s.name}Finish/UV.outputs:result>
            float3 outputs:rgb
        }
    }`
}

function apple(name){
  const dir=mkdtempSync(join(tmpdir(),'pinsky-ar-'))
  const run=(tool,...args)=>execFileSync(tool,args,{cwd:dir,stdio:'inherit'})
  try{
    const stage=`#usda 1.0
(
    defaultPrim = "Print"
    metersPerUnit = 1
    upAxis = "Y"
)
def Xform "Print" (
    prepend apiSchemas = ["Preliminary_AnchoringAPI"]
) {
    uniform token preliminary:anchoring:type = "plane"
    uniform token preliminary:planeAnchoring:alignment = "vertical"
${surfaces.map(usdPart).join('\n')}
}
`
    writeFileSync(join(dir,'print.usda'),stage)
    for(const s of surfaces)writeFileSync(join(dir,s.name+'.jpg'),s.image)
    run('usdcat','print.usda','-o','print.usdc')
    run('usdzip','print.usdz','print.usdc',...surfaces.map(s=>s.name+'.jpg'))
    run('usdchecker','--arkit','print.usdz')
    copyFileSync(join(dir,'print.usdz'),join(output,name+'.usdz'))
  }finally{rmSync(dir,{recursive:true,force:true})}
}

mkdirSync(output,{recursive:true})
for(let n=1;n<=4;n++){
  const name='grid-'+n+'-a3'
  print.image=await ink(n)
  await android(name)
  apple(name)
  for(const lang of ['es','en']){
    const url='https://pinsky.studio/'+(lang==='en'?'en/':'')+'3d/'+n+'/?wall=1'
    const svg=renderSVG(url,{ecc:'M',border:4,pixelSize:8})
    writeFileSync(join(output,`${name}-${lang}.svg`),svg)
  }
  console.log(name,'ready')
}
