import * as THREE from 'three';

export const gpu = { shaderSrgb: false };

export const SRGB_KEY = 'darmixista:srgb';

export const srgb = <T extends THREE.Texture>(t: T): T => {
  t.colorSpace = gpu.shaderSrgb ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  return t;
};

const DECODE = `
vec4 dxIn(vec4 c) {
  return vec4(mix(c.rgb * 0.0773993808, pow(c.rgb * 0.9478672986 + 0.0521327014, vec3(2.4)), step(0.04045, c.rgb)), c.a);
}
`;

const PASS = `
vec4 dxIn(vec4 c) {
  return c;
}
`;

function srgbMipsWork(gl: WebGL2RenderingContext) {
  const W = 256;
  const H = 256;
  const levels = 9;
  const tex = gl.createTexture();
  const fb = gl.createFramebuffer();
  try {
    while (gl.getError() !== gl.NO_ERROR);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, levels, gl.SRGB8_ALPHA8, W, H);
    const px = new Uint8Array(W * H * 4);
    for (let i = 0; i < px.length; i += 4) {
      px[i] = 200;
      px[i + 1] = 110;
      px[i + 2] = 60;
      px[i + 3] = 255;
    }
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    const check = (level: number) => {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, level);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return true;
      const out = new Uint8Array(4);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, out);
      return Math.abs(out[0] - 200) < 16 && Math.abs(out[1] - 110) < 16 && Math.abs(out[2] - 60) < 16 && out[3] > 200;
    };
    const ok = check(2) && check(5) && check(levels - 1);
    return ok && gl.getError() === gl.NO_ERROR;
  } catch {
    return false;
  } finally {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.deleteFramebuffer(fb);
    gl.deleteTexture(tex);
  }
}

export function setupColor(renderer: THREE.WebGLRenderer) {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const android = /Android/i.test(navigator.userAgent);
  let saved = false;
  try {
    saved = localStorage.getItem(SRGB_KEY) === '1';
  } catch {}
  gpu.shaderSrgb = android || saved || !srgbMipsWork(gl);
  renderer.resetState();
  if (!THREE.ShaderChunk.common.includes('vec4 dxIn(')) {
    THREE.ShaderChunk.common += gpu.shaderSrgb ? DECODE : PASS;
    THREE.ShaderChunk.map_fragment = THREE.ShaderChunk.map_fragment.replace(
      'vec4 sampledDiffuseColor = texture2D( map, vMapUv );',
      '#ifdef DX_RAW\n\tvec4 sampledDiffuseColor = texture2D( map, vMapUv );\n#else\n\tvec4 sampledDiffuseColor = dxIn( texture2D( map, vMapUv ) );\n#endif',
    );
    THREE.ShaderChunk.emissivemap_fragment = THREE.ShaderChunk.emissivemap_fragment.replace(
      'vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );',
      'vec4 emissiveColor = dxIn( texture2D( emissiveMap, vEmissiveMapUv ) );',
    );
  }
  return gpu.shaderSrgb;
}
