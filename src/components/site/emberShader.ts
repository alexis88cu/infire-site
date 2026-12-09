/** Fullscreen fire field. One quad, no library. Returns a cleanup function, or null if WebGL is unavailable. */

const VERT = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG = `
precision mediump float;
uniform vec2 u_res;
uniform float u_time;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res.xy;
  vec2 p = (uv - 0.5) * vec2(u_res.x / u_res.y, 1.0);
  float t = u_time;

  float rise = -t * 0.11;
  float w1 = fbm(p * 1.25 + vec2(0.0, rise));
  float w2 = fbm(p * 1.7 + vec2(4.2, -rise * 0.6) + w1 * 1.15);
  vec2 q = p * 1.55 + vec2(w1, w2) * 0.85;
  float n = fbm(q + vec2(0.0, rise * 1.4));
  float n2 = fbm(q * 1.8 - vec2(t * 0.05, rise));

  float heat = clamp(n * 0.62 + n2 * 0.38, 0.0, 1.0);
  heat *= mix(0.28, 1.0, smoothstep(0.05, 0.95, uv.y));

  vec3 col = mix(vec3(0.035, 0.02, 0.018), vec3(0.38, 0.045, 0.02), smoothstep(0.18, 0.62, heat));
  col = mix(col, vec3(0.92, 0.28, 0.05), smoothstep(0.42, 0.78, n));
  col = mix(col, vec3(1.0, 0.72, 0.34), smoothstep(0.68, 0.96, n2) * 0.75);

  float vig = smoothstep(1.25, 0.2, length((uv - vec2(0.5, 0.45)) * vec2(1.15, 1.05)));
  col *= mix(0.35, 1.0, vig);

  float grain = (hash(gl_FragCoord.xy + fract(t * 13.7)) - 0.5) * 0.07;
  col += grain;

  gl_FragColor = vec4(col, 1.0);
}
`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function mountEmber(canvas: HTMLCanvasElement): (() => void) | null {
  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return null;

  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;

  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

  const attrib = gl.getAttribLocation(program, 'a_pos');
  gl.enableVertexAttribArray(attrib);
  gl.vertexAttribPointer(attrib, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(program);

  const uRes = gl.getUniformLocation(program, 'u_res');
  const uTime = gl.getUniformLocation(program, 'u_time');

  let raf = 0;
  let running = true;
  let last = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    const scale = 0.62;
    const w = Math.max(1, Math.floor(canvas.clientWidth * dpr * scale));
    const h = Math.max(1, Math.floor(canvas.clientHeight * dpr * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (!running) return;
    if (now - last < 33) return;
    last = now;
    resize();
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, now * 0.001);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };

  const sync = () => {
    running = !document.hidden;
  };

  const io = new IntersectionObserver(([entry]) => {
    running = entry.isIntersecting && !document.hidden;
  });
  io.observe(canvas);
  document.addEventListener('visibilitychange', sync);
  resize();
  raf = requestAnimationFrame(frame);

  return () => {
    running = false;
    cancelAnimationFrame(raf);
    io.disconnect();
    document.removeEventListener('visibilitychange', sync);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}

