import type {text} from '../catalog'

export const viewerPath=(number:number)=>'3d/'+number+'/'

export function printChat(t:ReturnType<typeof text>,url:string,label?:string) {
  const work='Grid Deformations'+(label?' ('+label+')':'')
  const message=t(
    `¡Hola, Bregy! Quisiera comprar una impresión de ${work} en papel de algodón. ¿Qué tamaños y precios tienes? ¿Cuánto cuesta el envío?`,
    `Hi Bregy! I’d like to buy a cotton paper print of ${work}. What sizes and prices are available? How much is shipping?`
  )
  return 'https://wa.me/51957821858?text='+encodeURIComponent(message+'\n\n'+url)
}

// The print numbers follow the four slides. Scan timestamps aren't creation dates.
export function gridSeries(t:ReturnType<typeof text>) {
  return {
    id:'grid-deformations', title:'Grid Deformations', signature:'= grid_deformations(4)',
    medium:t('Impresiones en papel de algodón','Cotton paper prints'),
    description:t(
      'Cuatro dibujos de Bregy Malpartida. Explora cómo se curva una cuadrícula, gira cada impresión en 3D y consulta por las copias en papel de algodón.',
      'Four drawings by Bregy Malpartida. Explore a bending grid, turn each print in 3D and enquire about prints on cotton paper.'
    ),
    line:t('Una celda puede cambiar de forma sin cambiar de vecinas.', 'A cell can change shape and still have the same neighbors.'),
    note:t(
      'En estos cuatro dibujos exploro la relación entre la deformación local de una cuadrícula y la percepción de profundidad.',
      'In these four drawings I explore the relationship between the local deformation of a grid and our perception of depth.'
    ),
    observation:t(
      'En el primer dibujo basta seguir una fila de cuadros naranjas para ver cómo se curva el plano.',
      'In the first drawing, following a row of orange squares is enough to see the plane bend.'
    ),
    question:t('En el tercero, ¿el óvalo blanco se hunde en el papel o sobresale de él?', 'In the third, does the white oval sink into the page or rise out of it?'),
    images:[
      {file:'grid-1.jpg', name:t('Azul y naranja','Blue and orange'), alt:t('Una cuadrícula naranja y blanca se curva sobre el papel. Franjas azules la atraviesan en diagonal y un óvalo negro se abre desde el borde inferior izquierdo.', 'An orange and white grid curves across the paper. Blue bands cross it diagonally and a black oval opens up from the lower left edge.')},
      {file:'grid-2.jpg', name:t('Rojo y negro','Red and black'), alt:t('Una trama de cuadros rojos, naranjas y blancos se ondula alrededor de tres anillos negros. Arriba, un cubo blanco lleva una pequeña cuadrícula en una de sus caras.', 'A grid of red, orange and white squares ripples around three black rings. Above them, a white cube has a small grid on one face.')},
      {file:'grid-3.jpg', name:t('Verde y naranja','Green and orange'), alt:t('Franjas verdes y filas de cuadros naranjas se estrechan en torno a un óvalo blanco. Tres cajas delineadas en negro parecen flotar sobre la superficie curva.', 'Green bands and rows of orange squares narrow around a white oval. Three boxes outlined in black appear to float above the curved surface.')},
      {file:'grid-4.jpg', name:t('Amarillo y verde','Yellow and green'), alt:t('Cubos blancos y pequeños planos rojos se inclinan en distintas direcciones. Entre ellos, franjas amarillas, verdes y azules se pliegan alrededor de un óvalo rojo.', 'White cubes and small red planes tilt in different directions. Yellow, green and blue bands fold around a red oval between them.')}
    ],
    repo:'',video:'',shortcode:''
  }
}
