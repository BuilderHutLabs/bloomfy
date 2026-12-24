// The film of Lampiony (lamp-film.js, untouched) with the look's own grade laid into its last pass.
import {makeFilm as lampFilm} from './lamp-film.js'
import {LOOK} from './gx-look.js'
export function makeFilm(renderer){
 const film=lampFilm(renderer)
 for(const [from,to] of LOOK.grade)film.finalMat.fragmentShader=film.finalMat.fragmentShader.replace(from,()=>to)
 return film
}
