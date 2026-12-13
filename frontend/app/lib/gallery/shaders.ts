// GLSL for the cards inside a space and for the portal (the window onto a space).

/**
 * The gallery's art: every figure is shown at rest as a print halftone, a grid
 * of square ink dots on the card's light grey, each dot's size set by how
 * much ink the figure has in that patch, inked in the room's colour (or the
 * figure's own colour where it has one), near-black where the ink is heaviest.
 * Hovering resolves it, cell by cell, into the crisp figure.
 */
const artChunk = /* glsl */ `
  uniform vec3 uGlow;     // the room's ink colour, sRGB
  uniform vec3 uBase;     // the card's own light surface, sRGB

  float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

  // The figure printed on the card: its white paper takes the card's grey, its ink stays.
  vec3 onCard(vec3 c) { return c * uBase; }

  // How much ink a patch carries, 0..1. Thin lines barely darken a whole cell, so they're lifted to still print as a dotted line.
  float inkOf(vec3 card) {
    return pow(clamp((luma(uBase) - luma(card)) / luma(uBase) * 2.3, 0.0, 1.0), 0.65);
  }

  // A cell's dot colour: the room's ink, taking the figure's own hue where it's coloured, near-black where heaviest.
  vec3 dotColour(vec3 card, float v) {
    float chroma = max(card.r, max(card.g, card.b)) - min(card.r, min(card.g, card.b));
    vec3 col = mix(uGlow, card * 0.8, clamp(chroma * 2.5, 0.0, 1.0) * 0.7);
    return mix(col, vec3(0.11), smoothstep(0.75, 1.0, v) * 0.45);
  }
`

/**
 * Breaking a card into pixels: the card is cut into a grid of square cells, and
 * each cell breaks away at its own moment of the scatter (p, 0..1): a sweep
 * from the side nearest the card you're stepping into, roughened by noise. The
 * card hides a cell exactly when that cell's particle starts to fly, so the
 * card crumbles into its own pixels. Shared by both shaders so they agree.
 */
const scatterChunk = /* glsl */ `
  uniform float uScatter; // 0 = whole, 1 = every cell gone
  uniform vec2 uGrid;     // cells across, down
  uniform vec2 uSweep;    // unit direction (in the card's uv) the break-up travels

  float cellProgress(vec2 cell) {
    vec2 c = (cell + 0.5) / uGrid - 0.5;
    float sweep = clamp(dot(c, uSweep) + 0.5, 0.0, 1.0);
    float noise = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
    float start = 0.55 * (0.6 * sweep + 0.4 * noise); // every cell has started by 0.55, so all are gone by 1
    return clamp((uScatter - start) / 0.45, 0.0, 1.0);
  }
`

/** Card: a flat textured plane. */
export const cardVertex = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const cardFragment = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uOpacity;
  uniform float uRadius;  // corner radius / card width
  uniform float uAspect;  // card width / height
  uniform vec2 uUvScale;  // the part of the texture the card shows (a level flying in uses a corner of the screen-sized target)
  uniform float uArt;     // 1: a figure (drawn as pixel art); 0: a live picture of a level, shown as it is
  uniform float uResolve; // 0: halftone dots, 1: the crisp figure
  uniform vec2 uDots;     // halftone cells across, down
  uniform float uDotLod;  // mip level that averages one halftone cell
  varying vec2 vUv;
  ${artChunk}
  ${scatterChunk}

  void main() {
    if (uScatter > 0.0 && cellProgress(floor(vUv * uGrid)) > 0.0) discard; // that cell is flying now
    vec2 uv = vUv * uUvScale;
    vec3 col;
    if (uArt > 0.5) {
      vec3 crisp = onCard(texture2D(uTexture, uv).rgb);
      vec2 cell = floor(vUv * uDots);
      vec3 avg = onCard(textureLod(uTexture, (cell + 0.5) / uDots * uUvScale, uDotLod).rgb);
      float v = inkOf(avg);
      // A square dot whose area follows the ink, softened by one pixel.
      vec2 f = abs(fract(vUv * uDots) - 0.5);
      float half_ = 0.5 * sqrt(v) * 0.92;
      float d = max(f.x, f.y) - half_;
      float aa = fwidth(vUv.x * uDots.x);
      float dotMask = v > 0.06 ? 1.0 - smoothstep(-aa * 0.5, aa * 0.5, d) : 0.0;
      vec3 dither = mix(uBase, dotColour(avg, v), dotMask);
      // Resolve cell by cell in a random order; a cell flashes the room's colour as it turns.
      float h = hash(cell + 17.0);
      float turned = smoothstep(h, h + 0.06, uResolve * 1.06);
      float flash = (1.0 - abs(turned * 2.0 - 1.0)) * 0.3;
      // Too small for its dots to read (a card seen far off, or inside a picture): show the figure itself.
      float tiny = smoothstep(0.35, 0.7, aa);
      col = mix(mix(mix(dither, crisp, turned), uGlow, flash), crisp, tiny);
    } else {
      col = texture2D(uTexture, uv).rgb;
    }
    float a = 1.0;
    if (uRadius > 0.0) {
      // Rounded corners and a faint dark hairline at the edge.
      vec2 hs = vec2(uAspect, 1.0) * 0.5;
      vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
      float r = uRadius * uAspect;
      vec2 q = abs(p) - hs + r;
      float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
      float aa = fwidth(d);
      float edge = 1.0 - smoothstep(0.0, aa * 1.2, abs(d + aa * 1.2));
      col = mix(col, vec3(0.0), edge * 0.1 * smoothstep(0.0, 0.035, uRadius)); // fades with the corners as a card fills the screen
      a = 1.0 - smoothstep(-aa, aa, d);
    }
    gl_FragColor = vec4(col, a * uOpacity);
  }
`

/**
 * A card's pixels once they leave it: one square point per cell, coloured like
 * the card's art there. Two ways out: the scatter (every cell blown away from
 * the card you're stepping into) and the peel (a few bright pixels drifting off
 * a figure as hovering resolves it, settling back when you leave).
 */
export const particleVertex = /* glsl */ `
  uniform sampler2D uTexture;
  uniform vec2 uUvScale;
  uniform float uLod;       // mip level that averages one cell
  uniform float uArt;
  uniform float uPeel;      // 0..1, follows the card's resolve
  uniform vec3 uPush;       // world direction away from the focused card
  uniform float uCell;      // cell size, world units
  uniform float uPxPerUnit; // device px per world unit at distance 1
  uniform float uOpacity;
  attribute vec2 aCell;
  attribute vec3 aRand;
  varying vec4 vColor;
  ${artChunk}
  ${scatterChunk}

  void main() {
    vec2 uv = (aCell + 0.5) / uGrid;
    vec3 c = textureLod(uTexture, uv * uUvScale, uLod).rgb;
    vec3 card = uArt > 0.5 ? onCard(c) : c;
    float v = inkOf(card);
    vec4 wp = modelMatrix * vec4(uv - 0.5, 0.0, 1.0);
    float k;
    vec3 drift;
    float alpha;
    if (uScatter > 0.0) {
      k = cellProgress(aCell);
      drift = (uPush * (0.7 + 0.8 * aRand.x) + (aRand - 0.5) * vec3(1.4, 1.4, 1.0)) * 2.6;
      alpha = pow(1.0 - k, 1.3);
    } else {
      // Peel: only the inked cells, one in four, lift off as the card resolves.
      bool peels = aRand.z < 0.25 && v > 0.25;
      float start = aRand.y * 0.6;
      k = peels ? clamp((uPeel - start) / 0.4, 0.0, 1.0) : 0.0;
      drift = vec3((aRand.x - 0.5) * 0.5, 0.45 + 0.35 * aRand.x, 0.25);
      alpha = k * (1.0 - k) * 4.0; // rises, then fades as it drifts
    }
    float f = 1.0 - (1.0 - k) * (1.0 - k);
    wp.xyz += drift * f;
    vec4 mv = viewMatrix * wp;
    gl_Position = projectionMatrix * mv;
    gl_PointSize = k > 0.0 ? max(1.0, uCell * uPxPerUnit / -mv.z * (1.0 - 0.5 * k)) : 0.0;
    vec3 col = mix(card, dotColour(card, max(v, 0.5)), smoothstep(0.0, 0.4, k)); // pale pixels take the room's ink as they fly, so they show on white
    vColor = vec4(col, uOpacity * alpha);
  }
`

export const particleFragment = /* glsl */ `
  varying vec4 vColor;

  void main() {
    if (vColor.a < 0.004) discard;
    gl_FragColor = vColor; // square, like a pixel
  }
`

/**
 * Portal: a screen-space polygon that shows the space's render target at the
 * same screen position (gl_FragCoord / resolution), so the space appears to sit
 * behind the page and the polygon is just a window cut into it.
 *
 * gl_FragCoord sits on pixel centres, which are exactly the render target's
 * texel centres, so with uBlur = 0 the sample is an exact copy of the texel:
 * that is what makes the hand-off to direct rendering pixel-identical.
 */
export const portalVertex = /* glsl */ `
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const portalFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uRes;     // drawing-buffer size in device pixels
  uniform float uBlur;   // blur radius in device pixels

  // 12-tap Poisson disc: cheap soft blur, only used mid-transition.
  const vec2 DISC[12] = vec2[](
    vec2(-0.326, -0.406), vec2(-0.840, -0.074), vec2(-0.696,  0.457),
    vec2(-0.203,  0.621), vec2( 0.962, -0.195), vec2( 0.473, -0.480),
    vec2( 0.519,  0.767), vec2( 0.185, -0.893), vec2( 0.507,  0.064),
    vec2( 0.896,  0.412), vec2(-0.322, -0.933), vec2(-0.792, -0.598)
  );

  void main() {
    vec2 uv = gl_FragCoord.xy / uRes;
    vec4 c = texture2D(uMap, uv);
    if (uBlur > 0.01) {
      vec2 px = uBlur / uRes;
      for (int i = 0; i < 12; i++) c += texture2D(uMap, uv + DISC[i] * px);
      c /= 13.0;
    }
    gl_FragColor = c;
  }
`

/**
 * Thin lines (the regression line and residual ticks). A raw shader rather than
 * LineBasicMaterial: built-in materials convert colour only when drawing to the
 * screen, which would break the pixel-identical hand-off from the render target.
 */
export const lineVertex = /* glsl */ `
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const lineFragment = /* glsl */ `
  uniform vec3 uColor;   // sRGB, written out as-is like the card textures
  uniform float uOpacity;

  void main() {
    gl_FragColor = vec4(uColor, uOpacity);
  }
`
