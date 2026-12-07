// Direct Higgsfield video & image proxy assets for Cave Ostara
const CF_BASE = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/';

const proxyStill = (file: string, width = 1920): string =>
  `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(CF_BASE + file)}&w=${width}&q=85`;

export const VIDEOS = {
  v1: `${CF_BASE}hf_20261207_101100_be181c71-43a7-49fb-9163-74f738ce90b0.mp4`,
  v2: `${CF_BASE}hf_20261207_101106_06ae99a9-ec0e-4c96-a16c-732b1b7be740.mp4`,
  v3: `${CF_BASE}hf_20261207_101115_c5e37ed3-30ee-4cbb-aa8e-8ce0c85928b7.mp4`,
} as const;

export const STILLS = {
  p1: proxyStill('hf_20261207_100602_f6aa3c5b-8b20-43d7-bb29-bcbc21d50734.png'),
  p2: proxyStill('hf_20261207_101008_887ccbed-ae6e-4b1d-b420-4ecac16f72d8.png'),
  p2e: proxyStill('hf_20261207_100827_d2632668-9a7d-406c-b337-b6bf1a029ac4.png'),
  p3: proxyStill('hf_20261207_100834_3b223815-0126-4e4c-b443-b35393ccab6b.png'),
  p3e: proxyStill('hf_20261207_100612_9b2499f5-9b04-4921-978c-6268d672717f.png'),
  // Smaller width stills for fast shop cutout extraction
  p1Shop: proxyStill('hf_20261207_100602_f6aa3c5b-8b20-43d7-bb29-bcbc21d50734.png', 960),
  p2Shop: proxyStill('hf_20261207_101008_887ccbed-ae6e-4b1d-b420-4ecac16f72d8.png', 960),
  p2eShop: proxyStill('hf_20261207_100827_d2632668-9a7d-406c-b337-b6bf1a029ac4.png', 960),
  p3Shop: proxyStill('hf_20261207_100834_3b223815-0126-4e4c-b443-b35393ccab6b.png', 960),
  p3eShop: proxyStill('hf_20261207_100612_9b2499f5-9b04-4921-978c-6268d672717f.png', 960),
} as const;

export const GENERATED_IMAGES = {
  giftVault: '/src/assets/images/cheese_gift_vault_1796674218663.jpg',
} as const;

const VERT_SRC = `
attribute vec2 p;
varying vec2 uv;
void main() {
  uv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision mediump float;
varying vec2 uv;
uniform sampler2D A;
uniform sampler2D B;
uniform float m;
const vec3 K = vec3(.012, .675, .26);
vec4 key(vec3 c) {
  float d = c.g - max(c.r, c.b);
  float a = 1. - smoothstep(.07, .25, d);
  vec3 f = a > .004 ? clamp((c - (1. - a) * K) / a, 0., 1.) : vec3(0.);
  f.g = min(f.g, max(f.r, f.b));
  return vec4(f * a, a);
}
void main() {
  vec4 a = key(texture2D(A, uv).rgb), b = key(texture2D(B, uv).rgb);
  float e = step(.004, uv.x) * step(uv.x, .996) * step(.004, uv.y) * step(uv.y, .996);
  gl_FragColor = mix(a, b, m) * e;
}
`;

export type KeySource = HTMLVideoElement | HTMLImageElement | null;

export class ChromaKeyer {
  private canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext | null;
  private texA: WebGLTexture | null = null;
  private texB: WebGLTexture | null = null;
  private locM: WebGLUniformLocation | null = null;
  private ready = false;

  constructor(canvas: HTMLCanvasElement, preserveDrawingBuffer = false) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer,
    });
    this.gl = gl;
    if (!gl) return;

    const vs = this.compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = this.compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    const locP = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(locP);
    gl.vertexAttribPointer(locP, 2, gl.FLOAT, false, 0, 0);

    this.texA = this.makeTex(0);
    this.texB = this.makeTex(1);

    gl.uniform1i(gl.getUniformLocation(prog, 'A'), 0);
    gl.uniform1i(gl.getUniformLocation(prog, 'B'), 1);
    this.locM = gl.getUniformLocation(prog, 'm');

    gl.clearColor(0, 0, 0, 0);
    this.ready = true;
  }

  private compile(type: number, src: string): WebGLShader | null {
    const gl = this.gl;
    if (!gl) return null;
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  private makeTex(unit: number): WebGLTexture | null {
    const gl = this.gl;
    if (!gl) return null;
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // Seed 1x1 green pixel so texture is complete before first upload
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGB,
      1,
      1,
      0,
      gl.RGB,
      gl.UNSIGNED_BYTE,
      new Uint8Array([3, 172, 66])
    );
    return t;
  }

  public resizeToDisplay(): void {
    const gl = this.gl;
    if (!gl || !this.ready) return;
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  private isSourceReady(src: KeySource): src is HTMLVideoElement | HTMLImageElement {
    if (!src) return false;
    if (src instanceof HTMLVideoElement) {
      return src.readyState >= 2 && src.videoWidth > 0;
    }
    return src.complete && src.naturalWidth > 0;
  }

  public draw(srcA: KeySource, srcB: KeySource = null, mixVal = 0): boolean {
    const gl = this.gl;
    if (!gl || !this.ready) return false;

    const aOk = this.isSourceReady(srcA);
    const bOk = this.isSourceReady(srcB);
    if (!aOk && !bOk) return false;

    const effectiveA = aOk ? srcA : srcB!;
    const effectiveB = bOk ? srcB : effectiveA;
    const effectiveMix = bOk && aOk ? mixVal : 0;

    try {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.texA);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, effectiveA);

      if (effectiveMix > 0.001) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, this.texB);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, effectiveB);
      }

      gl.uniform1f(this.locM, effectiveMix);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return true;
    } catch {
      return false;
    }
  }

  public destroy(): void {
    const gl = this.gl;
    if (!gl) return;
    if (this.texA) gl.deleteTexture(this.texA);
    if (this.texB) gl.deleteTexture(this.texB);
    this.ready = false;
  }
}

// Shared cache for transparent PNG cutouts of chroma-green stills used in the Boutique Shop
const cutoutCache = new Map<string, Promise<string>>();

export function getKeyedStillDataUrl(url: string): Promise<string> {
  const existing = cutoutCache.get(url);
  if (existing) return existing;

  const promise = new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = Math.min(img.naturalWidth, 960);
        const h = Math.round((img.naturalHeight / img.naturalWidth) * w);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const keyer = new ChromaKeyer(canvas, true);
        const ok = keyer.draw(img, null, 0);
        const dataUrl = ok ? canvas.toDataURL('image/png') : '';
        keyer.destroy();
        resolve(dataUrl);
      } catch {
        resolve('');
      }
    };
    img.onerror = () => resolve('');
    img.src = url;
  });

  cutoutCache.set(url, promise);
  return promise;
}
