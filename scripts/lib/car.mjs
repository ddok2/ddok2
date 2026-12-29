// A side view of the Hyundai IONIQ 5 N, nose to the right. One unit is one centimetre.
// The origin is on the road, halfway along the car, so that it can be mirrored in place.
const BODY = { paint: '#86b4e0', light: '#a5cbef', shade: '#6896c8', orange: '#ea4a1f', glass: '#222b36', silver: '#aeb7c1' }
const LENGTH = 471
const HEIGHT = 158
export const WHEEL_RADIUS = 36
const AXLES = [85, 385]
/** From the middle of the car back to the rear axle. */
export const REAR_AXLE = LENGTH / 2 - AXLES[0]

const wheel = (x, { rubber }) => {
  const spokes = [0, 72, 144, 216, 288]
    .map(angle => `<path d="M-4 -5L-7 -25M4 -5L7 -25" transform="rotate(${angle})"/>`).join('')
  return `<g transform="translate(${x} ${HEIGHT - WHEEL_RADIUS})"><circle r="${WHEEL_RADIUS}" fill="${rubber}"/>` +
    `<circle r="28" fill="#0d1117"/><path d="M12 -19A22 22 0 0 1 22 5" fill="none" stroke="${BODY.orange}" stroke-width="7"/>` +
    `<g class="wheel"><circle r="27" fill="none" stroke="${BODY.silver}" stroke-width="2.5"/>` +
    `<g stroke="${BODY.silver}" stroke-width="3.4" stroke-linecap="round">${spokes}</g><circle r="6" fill="${BODY.silver}"/></g></g>`
}

const arch = x =>
  `<path fill="#0d1117" d="M${x - 38} 138A41 41 0 1 1 ${x + 38} 138Z"/>` +
  `<path fill="none" stroke="${BODY.light}" stroke-width="3" d="M${x - 40.3} 107A43 43 0 0 1 ${x + 40.3} 107"/>`

export const car = theme => {
  const { trim } = theme
  const shell =
    // Body, belt line and the diagonal crease across the doors
    `<path fill="${BODY.paint}" d="M8 128L4 104Q2 88 6 78L13 62Q16 55 23 49L58 18Q68 9 92 7Q170 0 218 3Q248 5 268 16L338 51Q402 55 440 67Q458 73 463 81L468 100L466 128Q465 137 456 138H20Q10 137 8 128Z"/>` +
    `<path fill="${BODY.shade}" d="M322 63L166 116H342Q340 88 322 63Z"/>` +
    `<path fill="none" stroke="${BODY.shade}" stroke-width="2.5" d="M26 64L322 60"/>` +
    `<path fill="none" stroke="${BODY.light}" stroke-width="3" d="M340 54Q402 58 438 70"/>` +
    // Glass, pillar, spoiler, mirror and door handles
    `<path fill="${BODY.glass}" d="M118 22Q172 12 238 14L250 18L306 51H104Q90 50 95 43ZM254 13L268 17L338 52H326Z"/>` +
    `<path stroke="${BODY.paint}" stroke-width="3" d="M196 13L200 51"/>` +
    `<path fill="${trim}" d="M34 19L72 7L98 7L57 25ZM292 45h20q5 0 5 5v4h-22z"/>` +
    `<path stroke="${BODY.shade}" stroke-width="4" stroke-linecap="round" d="M124 70h16M212 70h16"/>` +
    // Black lower body with the orange line
    `<path fill="${trim}" d="M122 118L348 114V138H122ZM4 104L42 110L46 138H20Q10 137 8 128ZM424 110L467 104L466 128Q465 137 456 138H422ZM430 76L464 82L467 97L438 95Z"/>` +
    `<path fill="${BODY.silver}" d="M426 101L440 99L433 138H421Z"/>` +
    `<path fill="${BODY.orange}" d="M124 108L142 138H124Z"/>` +
    `<path stroke="${BODY.orange}" stroke-width="4" d="M124 138H346M421 138H460M16 138H45"/>` +
    // Pixel lamps
    `<path fill="#d4242c" d="M9 77h8v8H7zM19 77h8v8h-8z"/>` +
    `<path class="lamp" fill="#ffffff" d="M439 81h9v9h-9zM452 83h9v9h-9z"/>` +
    // Reversing lamp
    `<path class="back" fill="#ffffff" d="M10 116h16v8H12z"/>`
  return `<g transform="translate(${-LENGTH / 2} ${-HEIGHT})"><g class="shell">${shell}${AXLES.map(arch).join('')}</g>${AXLES.map(x => wheel(x, theme)).join('')}</g>`
}
