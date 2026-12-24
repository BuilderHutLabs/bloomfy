// The couple in the boat, drawn as backlit silhouettes. Units: the storyboard's, y up is negative,
// the water line is y = 0, the gunwale about y = -44, the seats y = -27. Each figure is one
// continuous outline from the crown over the face, neck and chest down into the boat and back up.

export const SHE = {
 head: [-49, -108],
 hip: [-56, -28],
 collar: -89,     // skin above this line (face and neck), coat below
 upper: 7.2, fore: 5.6,
 shapes: [
  // body and head in one line: forehead, nose, lips, chin, a slender neck, chest, coat, back, nape
  'M-50 -119.4 C-45 -119.6 -41.4 -117.2 -40.6 -113.4 C-40.2 -111.6 -39.4 -110.6 -39.2 -109.6' +
  ' C-38.4 -108.2 -37.4 -107.2 -36.9 -106.2 C-36.7 -105.6 -37.3 -105.1 -38.3 -105 C-38.1 -104.5 -37.8 -104.1 -38 -103.7' +
  ' C-38.5 -103.3 -38.9 -103.2 -38.8 -102.9 C-38.3 -102.5 -38.3 -101.9 -38.8 -101.4 C-39.2 -100.2 -39.4 -99.3 -40.2 -98.6' +
  ' C-41.4 -97.8 -43 -97.6 -44 -97.2 C-44.4 -95.6 -44.2 -93.4 -43.4 -91.6 C-42.4 -89.6 -40.8 -88.4 -39.6 -86.6' +
  ' C-37.8 -84.4 -36.8 -81.8 -37.6 -79 C-38.4 -76.6 -40.2 -74.4 -40.6 -71.2 C-41 -66 -40.4 -58 -40.8 -50 L-41 12 L-73 12 L-72 -40' +
  ' C-70.6 -52 -67.6 -62 -66.6 -72 C-66 -80 -66.4 -84.4 -65 -87.4 C-63 -90.4 -59 -91.4 -56.4 -93.2 C-55.2 -94.6 -55.2 -96.6 -55.8 -98.4' +
  ' C-58.6 -100.4 -60.4 -104 -60.4 -108.4 C-60.4 -114.6 -56 -119.2 -50 -119.4 Z',
  // long hair over the back of the head, falling in a soft wave behind the shoulder
  'M-50.4 -121 C-57.4 -121.4 -63 -116.6 -62.8 -109 C-62.6 -102.6 -64.6 -97.4 -67.4 -92 C-69.8 -87.4 -70 -81.6 -67.4 -76.4' +
  ' C-66.4 -78.6 -65.2 -80.4 -64.6 -83 C-63 -86.6 -60.6 -89.6 -59.4 -93.6 C-58.6 -97 -58.6 -100.6 -57.6 -104.4' +
  ' C-56.2 -109.6 -52 -113 -46.4 -113.6 C-43.6 -113.8 -41.6 -114.8 -41.2 -116.4 C-43.2 -119.6 -46.6 -120.8 -50.4 -121 Z',
 ],
}

export const HE = {
 head: [51, -114],
 hip: [57, -28],
 collar: -94.5,
 upper: 8.4, fore: 6.6,
 shapes: [
  'M51.2 -125.4 C45.8 -125.4 42.2 -122.6 41.4 -118.6 C41 -116.8 40.2 -115.8 40 -114.8 C39 -113.2 37.8 -112.2 37.2 -111.2' +
  ' C37 -110.6 37.6 -110.1 38.8 -109.9 C38.6 -109.4 38.3 -109 38.5 -108.6 C39 -108.3 39.4 -108.2 39.3 -107.9' +
  ' C38.8 -107.4 38.8 -106.8 39.3 -106.3 C39.6 -105.2 39.6 -104 40.2 -103 C41 -101.8 42.8 -101.2 44.6 -100.8' +
  ' C45.2 -99.2 45.4 -97.8 45 -96.6 C44.6 -95.2 43.6 -94.2 42.2 -93.4 C41 -92.6 40.4 -91.6 40.2 -90.2' +
  ' C39.4 -88 38.8 -83.6 39.2 -78.6 C39.6 -73.6 40.4 -69.6 40.2 -64 C40 -58 39.8 -50 40 -42 L40 12 L74 12 L74.5 -40' +
  ' C75 -52 75.8 -64 75.6 -74 C75.4 -82 74.6 -87.4 71.6 -90.6 C68.6 -93.6 65 -94.6 62.4 -96 C61.4 -97.4 61 -99.4 61.2 -101.6' +
  ' C62.8 -104 63.6 -107.4 63.4 -111.4 C63.2 -119.6 58.2 -125.4 51.2 -125.4 Z',
  // short, slightly tousled hair
  'M51.4 -127.2 C44.8 -127.4 40.6 -123.4 40.8 -119.2 C43.2 -121.4 46.8 -122 50.6 -121 C54.6 -122.2 58.4 -120.6 60.2 -117.2' +
  ' C61.6 -114.4 62.2 -111.6 61.8 -108 C63.6 -110.2 65 -113.4 64.8 -117.4 C64.6 -120 63.4 -122.4 61.6 -124.2' +
  ' C62.4 -125.2 62.2 -126.4 61 -126.6 C59.6 -126.8 58.8 -126.2 58 -126 C56.2 -127.6 53.8 -127.4 51.4 -127.2 Z',
 ],
}

// arm = [shoulder, control, elbow, control, hand]
export const POSE = {
 light: [[[-54, -86], [-54, -76], [-50, -67], [-36, -71], [-17, -77]], [[58, -89], [58, -78], [54, -68], [37, -73], [17, -79]]],
 raise: [[[-54, -88], [-47, -97], [-36, -105], [-26, -121], [-15, -137]], [[58, -91], [51, -100], [40, -108], [28, -123], [15, -138]]],
 // after letting go: they reach across and hold hands over the middle of the boat
 hold: [[[-54, -86], [-49, -77], [-37, -71], [-21, -70], [-5, -68]], [[58, -89], [53, -80], [41, -74], [25, -72], [6, -69]]],
}

const cache = new Map()
const path = d => cache.get(d) || cache.set(d, new Path2D(d)).get(d)

// lean (degrees, positive towards the middle of the boat) and breath (a fraction) move the whole figure
export function posed(c, fig, lean, breath, draw) {
 const [hx, hy] = fig.hip, dir = fig.hip[0] < 0 ? 1 : -1
 c.save(); c.translate(hx, hy); c.rotate(dir * lean * Math.PI / 180); c.scale(1, 1 + breath); c.translate(-hx, -hy)
 draw(); c.restore()
}

export function drawFigure(c, fig, arm, widthScale = 1) {
 for (const d of fig.shapes) c.fill(path(d))
 c.lineCap = c.lineJoin = 'round'
 const up = fig.upper * widthScale, fo = fig.fore * widthScale
 c.lineWidth = up; c.beginPath(); c.moveTo(...arm[0]); c.quadraticCurveTo(...arm[1], ...arm[2]); c.stroke()
 c.lineWidth = fo; c.beginPath(); c.moveTo(...arm[2]); c.quadraticCurveTo(...arm[3], ...arm[4]); c.stroke()
 c.beginPath(); c.ellipse(arm[4][0], arm[4][1], fo * .48, fo * .62, 0, 0, 7); c.fill()
}

// The same figure drawn part by part, each in its own paint: the coat, the face and neck above the collar,
// the hair, the sleeves and the hands. Used for the colours and for the height map that gives them volume.
export function drawParts(c, fig, arm, col, widthScale = 1.05) {
 const body = path(fig.shapes[0])
 c.fillStyle = col.coat; c.fill(body)
 c.save(); c.clip(body); c.fillStyle = col.skin; c.fillRect(-300, -400, 600, 400 + fig.collar); c.restore()
 if (fig.shapes[1]) { c.fillStyle = col.hair; c.fill(path(fig.shapes[1])) }
 c.lineCap = c.lineJoin = 'round'
 const up = fig.upper * widthScale, fo = fig.fore * widthScale
 c.strokeStyle = col.sleeve
 c.lineWidth = up; c.beginPath(); c.moveTo(...arm[0]); c.quadraticCurveTo(...arm[1], ...arm[2]); c.stroke()
 c.lineWidth = fo; c.beginPath(); c.moveTo(...arm[2]); c.quadraticCurveTo(...arm[3], ...arm[4]); c.stroke()
 c.fillStyle = col.hand; c.beginPath(); c.ellipse(arm[4][0], arm[4][1], fo * .48, fo * .62, 0, 0, 7); c.fill()
}
