/** Gestionnaire à poser sur onPointerMove d'une carte `.spotlight` : le reflet doré suit le pointeur. */
export function spotlightMove(event) {
  const box = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty('--sx', `${event.clientX - box.left}px`);
  event.currentTarget.style.setProperty('--sy', `${event.clientY - box.top}px`);
}
