// Which card template to open first: cards.html#zaproszenie opens the invitation.
export function modeFromHash(hash,names){
  return /^#zaproszenie$/i.test(hash)&&names.includes('Zaproszenie')?'Zaproszenie':names[0]
}
