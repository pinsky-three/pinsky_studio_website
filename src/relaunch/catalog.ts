import {gridSeries} from './print/series'
export type Language = 'es' | 'en'
export const text = (lang: Language) => (es: string, en: string) => lang === 'es' ? es : en
export const home = (lang: Language) => lang === 'es' ? '/' : '/en/'
export const instagram = 'https://www.instagram.com/pinsky_three/'
export const github = 'https://github.com/pinsky-three/'
export const email = 'bregy@minsky.cc'
export const mail = (subject: string) => 'mailto:' + email + '?subject=' + encodeURIComponent('Pinsky Three / ' + subject)

export function projects(lang: Language) {
  const t = text(lang)
  const drawings = [
    t('Trazo naranja con giros en ángulo recto', 'Orange line with right-angle turns'),
    t('Recorrido de líneas verdes y naranjas entre puntos', 'Green and orange lines joining dots'),
    t('Curvas en tinta oscura y ocre', 'Curves in dark and ochre ink'),
    t('Módulos densos en blanco y negro', 'Dense black and white modules'),
    t('Cuadrícula torcida sobre fondo amarillo', 'Twisted grid on a yellow ground'),
    t('Línea azul con curvas cada vez más amplias', 'Blue line in widening curves'),
    t('Recorrido naranja sobre una cuadrícula en perspectiva', 'Orange path on a grid in perspective'),
    t('Giros sueltos superpuestos en negro y ocre', 'Loose overlapping turns in black and ochre'),
    t('Contorno negro alrededor de un centro gris', 'Black outline around a grey centre'),
  ]
  return [
    {
      id: 'hilbert', title: 'Hilbert Evolution', signature: '= hilbert_evolution(9)',
      medium: t('Nueve dibujos', 'Nine drawings'),
      description: t('Bregy Malpartida dibuja nueve variaciones de la curva de Hilbert. Sigue la línea desde la primera cuadrícula naranja hasta que las esquinas se redondean.', 'Bregy Malpartida draws nine variations on the Hilbert curve. Follow the line from the first orange grid to the point where the corners turn into curves.'),
      line: t('¿Cuándo deja de parecer una cuadrícula?', 'When does it stop looking like a grid?'),
      note: t('Dibujé nueve variaciones de la curva de Hilbert. Al principio, cada giro forma una esquina. Al final, la línea se hincha y casi se toca. Me interesa el momento en que el ojo deja de contar cuadrados y empieza a seguir un cuerpo.', 'I drew nine variations of the Hilbert curve. Each turn starts as a corner. By the end the line swells and nearly touches itself. I’m interested in the moment the eye stops counting squares and starts following a body.'),
      images: drawings.map((alt,i) => ({file:'hilbert-'+(i+1)+'.jpg',alt})),
      repo: '', video: '', shortcode:'DAF1L6tRRPo',
    },
    {
      id:'cyclic', title:'Cyclic Automaton', signature:'= cyclic_automaton(2, 4, 4)',
      medium:t('Video generativo', 'Generative video'),
      description: t('Video de arte generativo de Bregy Malpartida. Un autómata celular de cuatro estados forma espirales en blanco y negro. Explora el código en Calab.', 'A generative video by Bregy Malpartida. A four-state cellular automaton creates black and white spirals. Explore the code in Calab.'),
      line:t('Cuatro estados y una espiral que nadie dibujó.', 'Four states and a spiral no one drew.'),
      note:t('Cada celda puede pasar por cuatro estados. Su vecindad y el azar intervienen en el cambio. Prueba seguir un solo punto. Después, mira la pantalla entera. La espiral aparece a esa distancia.', 'Each cell can cycle through four states. Its neighbours and chance both play a part in the change. Try following a single point. Then look at the whole screen. That’s the distance at which the spiral appears.'),
      images:[{file:'cyclic.jpg',alt:t('Espirales blancas y negras que se forman y se disuelven','Black and white spirals forming and dissolving')}],
      repo:'calab', video:'cyclic.mp4', uploaded:'2024-03-21T23:05:39Z', duration:'PT33.333S', shortcode:'C4yy3PUOUhn',
    },
    {
      id:'monotile',title:'Aperiodic Monotile',signature:'= aperiodic_monotile(3)',
      medium:t('Cuatro estudios de teselación','Four tiling studies'),
      description: t('Cuatro estudios de teselación aperiódica de Bregy Malpartida. Una sola pieza cubre el plano a base de giros y desplazamientos, sin reflejos.', 'Four aperiodic tiling studies by Bregy Malpartida. A single tile covers the plane with rotations and translations, without reflection.'),
      line:t('Una pieza que gira sin darse la vuelta.', 'One tile that turns without flipping.'),
      note:t('Me impuse una restricción al cubrir la hoja. Podía desplazar y girar la pieza, pero no reflejarla. El color ayuda a encontrar la misma silueta cuando ya cuesta distinguirla entre sus vecinas.', 'I gave myself a constraint as I filled the page. I could slide and rotate the tile, but I couldn’t reflect it. Colour helps you find the same silhouette as it disappears among its neighbours.'),
      images:[1,2,5,7].map((n,i)=>({file:'monotile-'+n+'.jpg',alt:[
        t('Piezas verdes y azules encajadas','Interlocking green and blue tiles'),
        t('Contornos de las piezas sobre papel blanco','Tile outlines on white paper'),
        t('Una franja de color entre los contornos','A strip of colour among the outlines'),
        t('Líneas de color que atraviesan la teselación','Coloured lines crossing the tiling')
      ][i]})),repo:'monotiling',video:'',shortcode:'DDotYQcxF1d',
    },
    {
      id:'deformations',title:'Conformal Deformations',signature:'= conformal_deformations_series',
      medium:t('Cuatro dibujos','Four drawings'),
      description: t('Cuatro dibujos de Bregy Malpartida exploran cómo la distancia entre líneas crea la ilusión de volumen en una superficie plana.', 'Four drawings by Bregy Malpartida explore how the spacing between contour lines creates the illusion of depth on a flat surface.'),
      line:t('Dibujar el espacio entre dos líneas.', 'Drawing the space between two lines.'),
      note:t('En estos dibujos me fijé en la distancia entre trazos. Donde las líneas se juntan, el papel parece hundirse. Donde se separan, una superficie plana empieza a tener relieve.', 'In these drawings I watched the distance between strokes. Where lines gather, the paper seems to sink. Where they part, a flat surface starts to rise.'),
      images:[1,2,3,4].map((n,i)=>({file:'deformations-'+n+'.jpg',alt:[
        t('Contornos irregulares que se anidan','Irregular nested outlines'),
        t('Líneas negras que caen en una curva','Black lines falling into a curve'),
        t('Líneas que giran y convergen en un eje','Lines turning and converging on an axis'),
        t('Contornos azules y ocres alrededor de dos centros','Blue and ochre contours around two centres')
      ][i]})),repo:'',video:'',shortcode:'DAXHRcePL7a',
    },
    {
      id:'llmca',title:'LLMCA',signature:'= llmca(0)',
      medium:t('Simulación con un modelo de lenguaje','Language model simulation'),
      description: t('En esta simulación de Bregy Malpartida, un modelo de lenguaje elige el color de cada píxel de un atardecer a partir de su memoria y sus vecinos.', 'In this simulation by Bregy Malpartida, a language model chooses each sunset pixel’s colour from the cell’s memory and its neighbours.'),
      line:t('Le pedí a cada píxel que fuera parte de un atardecer.', 'I asked each pixel to be part of a sunset.'),
      note:t('Cada celda recibe la misma consigna. Para elegir un color, un modelo de lenguaje consulta la memoria de la celda y lo que ocurre a su alrededor. Este es el primer ensayo de una serie de diez.', 'Every cell receives the same instruction. To choose a colour, a language model consults the cell’s memory and what’s happening around it. This is the first of ten experiments.'),
      images:[{file:'llmca.jpg',alt:t('Una cuadrícula de píxeles de colores en movimiento','A changing grid of coloured pixels')}],repo:'llmca',video:'llmca.mp4', uploaded:'2024-11-22T19:32:04Z', duration:'PT27.833S',shortcode:'DCr3woTyOV-',
    },
    gridSeries(t)
  ]
}

// These IDs are printed on the bilingual sheets in axioms/artifacts/conformal_twist_mapping.
// A process example is shared across the series. It is not a photograph of any of the works.
export function sheets(lang: Language) {
  const t = text(lang)
  return [
    { id:'685464e5-9d0f-4004-b3c7-a8f40c0f5962', number:1, motif:t('Una trama blanca gira dentro de un cuadrado.', 'A white grid twists inside a square.'),
      description:t('El borde permanece cuadrado. Dentro, una trama de segmentos blancos gira alrededor del centro. Sigue una línea desde la esquina hasta el punto en que se dobla.', 'The edge stays square. Inside, a mesh of white segments twists around the centre. Follow a line in from a corner to the point where it bends.') },
    { id:'121608e8-3418-4a95-8b02-cba2a6d7602c', number:2, motif:t('Las líneas se curvan en torno a un punto.', 'The grid bends around a single point.'),
      description:t('Un solo punto altera el trazado de toda la cuadrícula. Las líneas se arquean a su alrededor y forman una figura que recuerda a un campo magnético.', 'A single point alters the path of an entire grid. The lines arch around it and form a shape that recalls a magnetic field.') },
    { id:'fe5bb12f-29de-426a-ab42-6f6ec7ca8174', number:3, motif:t('Cuatro lóbulos se unen en el centro.', 'Four lobes meet at the centre.'),
      description:t('Cuatro lóbulos se encuentran alrededor de un centro. Si recorres el borde con la mirada, la misma curva parece volver desde una dirección distinta.', 'Four lobes meet around a centre. Follow the edge with your eye and the same curve seems to return from a different direction.') },
  ].map(work=>({...work,title:'Conformal Twist Mapping ('+work.number+')'}))
}
export type Project = ReturnType<typeof projects>[number]
export type Sheet = ReturnType<typeof sheets>[number]


export function portfolio(lang: Language) {
  return [
    {lang, path:'', item:undefined},
    ...projects(lang).map(item=>({lang, path:'work/'+item.id+'/', item})),
    ...sheets(lang).map(item=>({lang, path:'p/'+item.id+'/', item}))
  ]
}
