/* =====================================================================
   One Swap — the quiz table (SVG artwork, spin animation, sound)
   Presentation only. The table never decides anything: the board and its
   sector are chosen by the engine first, then the pointer is animated to it.
   ===================================================================== */
var QuizTable = (function () {
  'use strict'
  var C = 300                // centre of the 600×600 viewBox
  var SECTOR = 36            // 10 sectors × 36°
  var ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

  function polar(r, deg) {   // 0° points up, clockwise positive
    var a = (deg - 90) * Math.PI / 180
    return [(C + r * Math.cos(a)).toFixed(2), (C + r * Math.sin(a)).toFixed(2)]
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') }

  /** A ring-shaped wedge between two radii, used for sector highlights. */
  function wedge(r1, r2, a1, a2) {
    var p1 = polar(r2, a1), p2 = polar(r2, a2), p3 = polar(r1, a2), p4 = polar(r1, a1)
    return 'M' + p1 + 'A' + r2 + ' ' + r2 + ' 0 0 1 ' + p2 + 'L' + p3 + 'A' + r1 + ' ' + r1 + ' 0 0 0 ' + p4 + 'Z'
  }
  /** Arc path for curved sector labels; lower-half labels run the other way so they stay upright. */
  function labelArc(r, centre, span) {
    var lower = centre > 90 && centre < 270
    if (!lower) { var a = polar(r, centre - span), b = polar(r, centre + span); return 'M' + a + 'A' + r + ' ' + r + ' 0 0 1 ' + b }
    var r2 = r + 9, c = polar(r2, centre + span), d = polar(r2, centre - span)
    return 'M' + c + 'A' + r2 + ' ' + r2 + ' 0 0 0 ' + d
  }

  function artwork(topics) {
    var defs = '<defs>' +
      '<radialGradient id="qtWood" r=".5"><stop offset=".88" stop-color="#1b0f07"/><stop offset=".915" stop-color="#4a2814"/><stop offset=".945" stop-color="#7a4424"/><stop offset=".965" stop-color="#4f2a14"/><stop offset=".985" stop-color="#2c170a"/><stop offset="1" stop-color="#150b05"/></radialGradient>' +
      '<linearGradient id="qtBrass" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#7c5a2a"/><stop offset=".22" stop-color="#e9cd92"/><stop offset=".45" stop-color="#a27c3f"/><stop offset=".7" stop-color="#d9b877"/><stop offset="1" stop-color="#6f4f22"/></linearGradient>' +
      '<radialGradient id="qtFelt" cx=".42" cy=".36" r=".7"><stop stop-color="#1d6a51"/><stop offset=".55" stop-color="#12513d"/><stop offset="1" stop-color="#08291f"/></radialGradient>' +
      '<radialGradient id="qtGlass" cx=".45" cy=".3" r=".75"><stop stop-color="#163b31"/><stop offset=".75" stop-color="#081d17"/><stop offset="1" stop-color="#040f0c"/></radialGradient>' +
      '<linearGradient id="qtPaper" x2=".35" y2="1"><stop stop-color="#fbf4e3"/><stop offset="1" stop-color="#d9c398"/></linearGradient>' +
      '<radialGradient id="qtWax" cx=".35" cy=".3" r=".8"><stop stop-color="#b04a3e"/><stop offset=".5" stop-color="#762c27"/><stop offset="1" stop-color="#3e1210"/></radialGradient>' +
      '<filter id="qtGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .07 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>' +
      '<filter id="qtShadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".55"/></filter>' +
      // One envelope, drawn once and reused ten times.
      '<g id="qtEnvelope"><rect x="-27" y="-17" width="54" height="36" rx="1.5" fill="#000" opacity=".35" transform="translate(1.5 2.5)"/>' +
      '<rect x="-27" y="-18" width="54" height="36" rx="1.5" fill="url(#qtPaper)" stroke="#a88d5e" stroke-width=".8"/>' +
      '<path d="M-27 18 0 -2 27 18" fill="none" stroke="#b9a073" stroke-width=".8"/>' +
      '<path d="M-27 -18 0 4 27 -18Z" fill="#efe2c4" stroke="#a88d5e" stroke-width=".8"/>' +
      '<circle cy="4" r="6.2" fill="url(#qtWax)"/><circle cy="4" r="4" fill="none" stroke="#c9705f" stroke-width=".6" opacity=".8"/></g>' +
      '</defs>'

    var art = '<circle cx="300" cy="300" r="298" fill="url(#qtWood)"/>' +
      '<circle cx="300" cy="300" r="281" fill="none" stroke="url(#qtBrass)" stroke-width="2.2"/>' +
      '<circle cx="300" cy="300" r="276" fill="#0b1712"/>' +
      '<circle cx="300" cy="300" r="271" fill="url(#qtFelt)"/>' +
      '<circle cx="300" cy="300" r="271" fill="#fff" filter="url(#qtGrain)"/>' +
      '<circle cx="300" cy="300" r="266" fill="none" stroke="#ba9653" stroke-opacity=".55" stroke-width=".8"/>'

    // Fine scale around the rim: 100 ticks, every fifth longer.
    for (var t = 0; t < 100; t++) {
      var a = t * 3.6, o = polar(266, a), i = polar(t % 5 ? 261 : 256, a)
      art += '<line x1="' + o[0] + '" y1="' + o[1] + '" x2="' + i[0] + '" y2="' + i[1] + '" stroke="#ba9653" stroke-opacity=".6" stroke-width="' + (t % 5 ? .7 : 1.2) + '"/>'
    }
    topics.forEach(function (topic, k) {
      var centre = k * SECTOR
      art += '<path class="qt-sector" data-sector="' + k + '" d="' + wedge(142, 252, centre - 18, centre + 18) + '"/>'
      // Engraved divider: a dark groove with a brass highlight beside it.
      var p = polar(252, centre + 18), q = polar(142, centre + 18)
      art += '<line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q[0] + '" y2="' + q[1] + '" stroke="#04140f" stroke-width="2"/>' +
             '<line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q[0] + '" y2="' + q[1] + '" stroke="#ba9653" stroke-opacity=".7" stroke-width=".8" transform="translate(.8 .8)"/>'
      var pos = polar(200, centre)
      art += '<g transform="translate(' + pos + ') rotate(' + centre + ')"><use href="#qtEnvelope"/></g>'
      art += '<path id="qtArc' + k + '" d="' + labelArc(232, centre, 17) + '" fill="none"/>' +
             '<text class="qt-label" data-label="' + k + '"><textPath href="#qtArc' + k + '" startOffset="50%" text-anchor="middle">' + ROMAN[k] + ' · ' + esc(topic.name.toUpperCase()) + '</textPath></text>'
    })
    art += '<circle cx="300" cy="300" r="252" fill="none" stroke="#ba9653" stroke-opacity=".45" stroke-width=".8"/>' +
           '<circle cx="300" cy="300" r="142" fill="none" stroke="#ba9653" stroke-opacity=".45" stroke-width=".8"/>'

    // The pointer is a brass rotor ring around the medallion with a needle:
    // it turns around the centre so the target stays readable.
    var pointer = '<g id="qtPointer" filter="url(#qtShadow)">' +
      '<circle cx="300" cy="300" r="131" fill="none" stroke="url(#qtBrass)" stroke-width="9"/>' +
      '<circle cx="300" cy="300" r="131" fill="none" stroke="#3a250f" stroke-width=".8" stroke-dasharray="1 5.85"/>' +
      '<path d="M289 172 L300 118 L311 172 Z" fill="#762c27" stroke="url(#qtBrass)" stroke-width="2.2" stroke-linejoin="round" transform="translate(0 -2)"/>' +
      '<path d="M300 120 L300 162" stroke="#e1c28a" stroke-width="1" opacity=".7"/>' +
      '<circle cx="300" cy="166" r="6.5" fill="url(#qtBrass)" stroke="#3a250f" stroke-width=".8"/>' +
      '<path d="M293 432 h14 l-3 11 h-8 Z" fill="url(#qtBrass)" stroke="#3a250f" stroke-width=".8"/></g>'

    var medallion = '<circle cx="300" cy="300" r="122" fill="#0a0f0c"/>' +
      '<circle cx="300" cy="300" r="119" fill="url(#qtGlass)" stroke="url(#qtBrass)" stroke-width="3"/>' +
      '<circle cx="300" cy="300" r="108" fill="none" stroke="#ba9653" stroke-opacity=".45" stroke-width=".8"/>' +
      '<path d="M268 238h24l8-6 8 6h24M268 362h24l8 6 8-6h24" fill="none" stroke="#ba9653" stroke-opacity=".7" stroke-width="1.2"/>' +
      '<g id="qtOwl" transform="translate(261.6 226) scale(1.6)">' + OWL_PATHS + '</g>' +
      '<text id="qtHubLabel" x="300" y="268" text-anchor="middle" class="qt-hub-label"></text>' +
      '<text id="qtHubValue" x="300" y="318" text-anchor="middle" class="qt-hub-value"></text>' +
      '<text id="qtHubUnit" x="300" y="347" text-anchor="middle" class="qt-hub-unit"></text>'

    return '<svg viewBox="0 0 600 600" role="img" aria-hidden="true" focusable="false">' + defs + art + medallion + pointer + '</svg>'
  }

  // Original owl emblem (also used in the header and the award seal).
  var OWL_PATHS = '<g fill="none" stroke="#e1c28a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">' +
    '<path d="M8 14 13 5l7 6q4-2 8 0l7-6 5 9q4 13-3 23-6 8-13 8T11 37Q4 27 8 14Z"/>' +
    '<circle cx="17.5" cy="20" r="6"/><circle cx="30.5" cy="20" r="6"/>' +
    '<circle cx="17.5" cy="20" r="2" fill="#e1c28a"/><circle cx="30.5" cy="20" r="2" fill="#e1c28a"/>' +
    '<path d="M24 25l-2.4 3.4L24 32l2.4-3.6Z" fill="#e1c28a"/><path d="M17 37q7 4 14 0M19.5 33q4.5 2.4 9 0"/></g>'

  /**
   * Spin easing with real momentum: velocity ramps up linearly during the
   * first 14% of the time, then decays quadratically to zero. Integrating
   * that velocity gives the position curve below (continuous, no jerk at the
   * hand-over), normalised so position(1) = 1.
   */
  var ACCEL = .14
  function spinProgress(t) {
    if (t <= 0) return 0
    if (t >= 1) return 1
    var total = ACCEL / 2 + (1 - ACCEL) / 3
    if (t < ACCEL) return (t * t / (2 * ACCEL)) / total
    var u = (t - ACCEL) / (1 - ACCEL)
    return (ACCEL / 2 + (1 - ACCEL) * (1 - Math.pow(1 - u, 3)) / 3) / total
  }

  function create(container, topics, sound) {
    container.innerHTML = artwork(topics)
    var svg = container.firstChild, pointer = svg.querySelector('#qtPointer')
    var angle = 18, job = 0
    function setAngle(a) {
      angle = a
      pointer.setAttribute('transform', 'rotate(' + a.toFixed(3) + ' 300 300)')
      container.setAttribute('data-angle', String(Math.round(((a % 360) + 360) % 360)))
    }
    function highlight(k) {
      svg.querySelectorAll('.qt-sector').forEach(function (el) { el.classList.toggle('on', +el.getAttribute('data-sector') === k) })
      svg.querySelectorAll('.qt-label').forEach(function (el) { el.classList.toggle('on', +el.getAttribute('data-label') === k) })
      container.setAttribute('data-sector', k < 0 ? '' : String(k))
    }
    /** Centre medallion text. value=null shows the owl instead. */
    function setHub(label, value, unit) {
      var v = svg.querySelector('#qtHubValue')
      svg.querySelector('#qtHubLabel').textContent = value === null ? '' : label
      v.textContent = value === null ? '' : value
      // Scale the number so long values (e.g. $2,050,000,000) still fit the dial.
      v.setAttribute('font-size', String(Math.min(54, Math.floor(330 / Math.max(5, String(value || '').length)))))
      svg.querySelector('#qtHubUnit').textContent = value === null ? label : unit
      svg.querySelector('#qtOwl').style.display = value === null ? '' : 'none'
      svg.querySelector('#qtHubUnit').setAttribute('y', value === null ? '334' : '347')
    }
    /** Rest the pointer exactly on sector k (no animation). */
    function point(k) { job++; setAngle(k * SECTOR); highlight(k) }
    function idle() { job++; setAngle(18); highlight(-1) }

    /**
     * Animate to sector k, then call done() exactly once.
     * Safety nets: reduced motion skips the animation; a timer finishes the
     * spin even if animation frames never arrive (background tab, errors).
     */
    function spinTo(k, opts) {
      var id = ++job, finished = false, reduced = opts && opts.reduced
      var duration = 2600, start = angle
      var base = start + 1260 // at least 3.5 full turns before landing
      var end = base + ((((k * SECTOR) - base) % 360) + 360) % 360
      var lastSector = Math.floor((start + 18) / SECTOR)
      highlight(-1)
      function finish() {
        if (finished) return
        finished = true
        if (id === job) { setAngle(k * SECTOR); highlight(k); if (!reduced) sound.chime() }
        if (opts && opts.done) opts.done(id === job)
      }
      if (reduced) { finish(); return }
      var t0 = null
      setTimeout(finish, duration + 700)
      function frame(now) {
        if (finished || id !== job) return
        try {
          if (t0 === null) t0 = now
          var t = Math.min(1, (now - t0) / duration)
          setAngle(start + (end - start) * spinProgress(t))
          var s = Math.floor((angle + 18) / SECTOR)
          if (s !== lastSector) { lastSector = s; sound.tick() } // click as the needle passes a divider
          if (t < 1) requestAnimationFrame(frame); else finish()
        } catch (e) { finish() }
      }
      try { requestAnimationFrame(frame) } catch (e) { finish() }
    }
    idle()
    return { point: point, idle: idle, spinTo: spinTo, setHub: setHub, highlight: highlight }
  }

  /* ---------- Synthesised sound (off by default, no audio files) ---------- */
  function createSound() {
    var ctx = null, on = false, lastTick = 0
    function tone(freq, start, dur, vol, type) {
      if (!on || !ctx) return
      var o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + start
      o.type = type || 'sine'; o.frequency.value = freq
      g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0001, at + dur)
      o.connect(g); g.connect(ctx.destination); o.start(at); o.stop(at + dur + .02)
    }
    return {
      get on() { return on },
      /** Must be called from a click so browsers allow audio. Returns false if unsupported. */
      set: function (value) {
        var AC = window.AudioContext || window.webkitAudioContext
        if (value && !AC) return false
        if (value && !ctx) ctx = new AC()
        if (ctx && ctx.state === 'suspended') ctx.resume()
        on = !!value
        return true
      },
      tick: function () {
        if (!ctx) return
        var now = ctx.currentTime; if (now - lastTick < .03) return; lastTick = now
        tone(2100, 0, .018, .035, 'triangle')
      },
      chime: function () { tone(784, 0, .9, .05); tone(1175, .09, 1.1, .035); tone(1568, .18, 1.2, .018) },
      award: function () { tone(659, 0, .7, .04); tone(988, .15, .9, .035); tone(1319, .3, 1.3, .025) }
    }
  }

  return { create: create, createSound: createSound, spinProgress: spinProgress, OWL_PATHS: OWL_PATHS, SECTOR: SECTOR }
})()
