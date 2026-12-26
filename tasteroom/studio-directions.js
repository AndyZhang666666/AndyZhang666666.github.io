// The portfolio imports the original six-entry catalog from directions.js.
// Only the standalone studio opts into new editions and proof layers.
import {DIRECTIONS as portfolio,directionSvg as legacySvg,layoutStatus as legacyLayout} from './directions.js?v=6.1';
import {artworkLayout,artworkSvg} from './artwork.js?v=6.1';
import {editions} from './editions.js?v=6.1';
export {balancedLines,fit,measure} from './directions.js?v=6.1';

export const DIRECTIONS={...portfolio,...editions};
const useBoard=room=>room.artwork||Object.hasOwn(editions,room.canvas.artDirection);
export function layoutStatus(room,content){
 return useBoard(room)?artworkLayout(room,content):legacyLayout(room,content);
}
export function directionSvg(room,content){
 return useBoard(room)?artworkSvg(room,content,DIRECTIONS[room.canvas.artDirection]||portfolio.swiss):legacySvg(room,content);
}
