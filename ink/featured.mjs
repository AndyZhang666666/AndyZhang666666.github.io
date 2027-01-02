// Printed exhibits. The site's own details, ranking, scoring and transfer logic
// stay in charge. These marks are decorative, and read the same DOM state.
const section = document.getElementById('selected')
const page = document.documentElement
const systemMotion = matchMedia('(prefers-reduced-motion:reduce)')
const fine = matchMedia('(hover:hover) and (pointer:fine)')
const reduced = () => systemMotion.matches || page.dataset.motion === 'reduce' ||
  page.hasAttribute('data-presentation') || document.hidden

function mark(group, className, svg) {
  const span = document.createElement('span')
  span.className = className
  span.setAttribute('aria-hidden', 'true')
  span.innerHTML = '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" focusable="false">'+svg+'</svg>'
  group?.append(span)
}

function finishPrint(sheet) {
  const cover = sheet.querySelector('summary')
  const art = cover.querySelector('.print-art')
  switch (sheet.dataset.sheet) {
    case 'taste': {
      const fans = Array.from({length:28}, (_,n) => '<path d="M48.5 0h3L50 49Z" transform="rotate('+n*360/28+' 50 50)"/>')
      mark(art, 'ed-wheel', '<g fill="currentColor">'+fans.join('')+'</g>')
      break
    }
    case 'trust':
      sheet.querySelector('.proof-connector path')?.setAttribute('pathLength','1')
      mark(art.querySelector('.proof-score'), 'ed-pencil', '<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path pathLength="1" d="M43 16 C76 6 95 41 85 63 S29 97 11 66 S27 11 61 11 Q80 12 89 24 M28 86 L78 81"/></g>')
      break
    case 'next-screen':
      for (const frame of art.querySelectorAll('.print-six>span')) {
        const id = frame.querySelector('b').textContent
        const source = sheet.querySelector('[data-next-id="'+Number(id)+'"]')
        if (source?.dataset.camping === 'true') mark(frame, 'ed-frame', '<path d="M15 76L51 19l34 57H15Z" fill="currentColor"/><path d="M39 76L51 50l10 26" fill="#1c211b"/>')
      }
      break
    case 'bundles': {
      const rim = Array.from({length:60}, (_,n) => '<path d="M50 3v'+(n%5===0?6:4)+'" transform="rotate('+n*6+' 50 50)"/>')
      mark(art, 'ed-coin', '<circle cx="50" cy="50" r="49" stroke-width="1.6" stroke="currentColor" fill="#ffda67"/><circle cx="50" cy="50" r="38" stroke="currentColor" stroke-width=".8" fill="none"/><g stroke="currentColor" stroke-width=".8">'+rim.join('')+'</g><path fill="currentColor" d="M29 45L48 27H56V65H62V71H36V65H44V41L33 50ZM68 45l3 6 6 2-6 2-3 6-2-6-6-2 6-2zM25 48l2 5 4 2-4 2-2 4-1-4-4-2 4-2Z"/>')
      break
    }
  }
  // The photo, text and ink stay independent; no pointer position reads
  // until a pointer is actually over this cover.
  let frame = 0
  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
    art.style.removeProperty('--dx')
    art.style.removeProperty('--dy')
  }
  cover.addEventListener('pointermove', event => {
    if (sheet.open || !fine.matches || reduced() || frame || event.pointerType === 'touch') return
    frame = requestAnimationFrame(() => {
      frame = 0
      const r = cover.getBoundingClientRect()
      if (!r.width || !r.height || sheet.open) return
      art.style.setProperty('--dx', (16*((event.clientX-r.left)/r.width-.5)).toFixed(2)+'px')
      art.style.setProperty('--dy', (12*((event.clientY-r.top)/r.height-.5)).toFixed(2)+'px')
    })
  }, {passive:true})
  cover.addEventListener('pointerleave', stop)
  sheet.addEventListener('toggle', stop)
}
function bindFeedback(root) {
  const ease = 'cubic-bezier(.16,.83,.17,1)'
  const animate = (el, steps, time=360) => {
    if (!el?.animate || reduced()) return
    el.getAnimations().filter(a=>a.id==='ed-print').forEach(a=>a.cancel())
    el.animate(steps, {duration:time, easing:ease, id:'ed-print'})
  }
  root.addEventListener('click', e => {
    const button = e.target.closest('button')
    if (button?.disabled || !button || reduced()) return
    const panel = button.closest('.showcase-panel')
    if (!panel) return
    if (button.hasAttribute('data-taste-direction')) {
      const canvas = panel.querySelector('[data-taste-canvas]')
      animate(canvas,[{rotate:'-2deg',scale:'.976'},{rotate:'.9deg',offset:.62},{rotate:'0deg',scale:'1'}],510)
    }
    if (button.hasAttribute('data-eval-review')) {
      animate(panel.querySelector('[data-eval-verdict]'),[{rotate:'-7deg',scale:'1.5',opacity:.45},{rotate:'0deg',scale:'1',opacity:1}],250)
    }
    if (button.matches('[data-next-choice],[data-next-scene],[data-next-undo]')) {
      animate(panel.querySelector('[data-next-count]'),[{translate:'0 .18em',opacity:.45},{translate:'0 0',opacity:1}])
    }
  })
  const slider = root.querySelector('[data-bundle-slider]')
  if (slider) {
    const sign = root.querySelector('[data-bundle-sign]')
    let last = sign.dataset.bundleSign
    new MutationObserver(()=>{
      if (last===sign.dataset.bundleSign) return
      last=sign.dataset.bundleSign
      animate(sign.querySelector('[data-bundle-net]'),[{scale:'.93',translate:'0 .16em'},{scale:'1',translate:'0 0'}],300)
    }).observe(sign,{attributes:true,attributeFilter:['data-bundle-sign']})
  }
}
if (section) {
  section.querySelectorAll('.print-sheet').forEach(finishPrint)
  bindFeedback(section)
}
