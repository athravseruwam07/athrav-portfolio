type Vector = number[];
const tau = 2 * Math.PI,
  { cos, sin, hypot, abs, max, min, sqrt } = Math;
const add = (a: Vector, b: Vector) => a.map((x, i) => x + b[i]),
  sub = (a: Vector, b: Vector) => a.map((x, i) => x - b[i]),
  mul = (a: Vector, b: number) => a.map((x) => x * b),
  unit = (a: Vector) => mul(a, 1 / (hypot(...a) || 1)),
  cross = ([a, b, c]: Vector, [x, y, z]: Vector) => [b * z - c * y, c * x - a * z, a * y - b * x];
export type ModelKey = 'glove' | 'bot';
const settings = { glove: [-0.19, 0.13, -0.3, 4.86], bot: [-0.81, 0.58, 0, 5.45] };
type Label = { text: string; point: Vector; x: number; y: number };
// Keep sampling deterministic across remounts. Each point stores position, normal, material and grain.
function build(key: ModelKey, samples: number) {
  let seed = 13213;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pts: number[] = [],
    step = settings[key][3] / samples;
  // Record contiguous slices so an assembly moves as a unit, without copying its points.
  const parts: { start: number; offset: Vector }[] = [];
  const guides: { anchor: Vector; from: Vector; to: Vector }[] = [];
  const labels: Label[] = [];
  function part(offset: Vector) {
    parts.push({ start: pts.length, offset });
  }
  function emit(p: Vector, n: Vector, v: number) {
    pts.push(...p, ...n, v, rand());
  }
  function rect(c: Vector, u: Vector, v: Vector, shade: number) {
    const n = unit(cross(u, v)),
      a = Math.ceil(hypot(...u) / step),
      b = Math.ceil(hypot(...v) / step);
    for (let i = 0; i < a; i++)
      for (let j = 0; j < b; j++) {
        const x = (i + rand()) / a - 0.5,
          y = (j + rand()) / b - 0.5;
        pts.push(
          c[0] + x * u[0] + y * v[0],
          c[1] + x * u[1] + y * v[1],
          c[2] + x * u[2] + y * v[2],
          ...n,
          shade,
          rand(),
        );
      }
  }
  function box(c: Vector, x: number, y: number, z: number, v = 1, rx = 0, ry = 0, rz = 0) {
    function rotate([a, b, d]: Vector) {
      let g = b * cos(rx) - d * sin(rx),
        h = d * cos(rx) + b * sin(rx),
        k = a * cos(ry) + h * sin(ry);
      return [k * cos(rz) - g * sin(rz), g * cos(rz) + k * sin(rz), h * cos(ry) - a * sin(ry)];
    }
    let axes = [
      [x, 0, 0],
      [0, y, 0],
      [0, 0, z],
    ].map(rotate);
    axes.forEach((d, i) => {
      for (let sign of [-1, 1])
        rect(add(c, mul(d, sign * 0.5)), mul(axes[(i + 1) % 3], sign), axes[(i + 2) % 3], v);
    });
  }
  function tube(a: Vector, b: Vector, r: number, v = 1, end = r, cap = true) {
    let diff = sub(b, a),
      d = unit(diff),
      u = unit(cross(d, abs(d[1]) < 0.92 ? [0, 1, 0] : [1, 0, 0])),
      w = cross(d, u);
    let steps = Math.ceil(hypot(...diff) / step),
      around = max(7, Math.ceil((tau * max(r, end)) / step));
    for (let i = 0; i < around; i++) {
      const t = ((i + rand()) * tau) / around,
        n = add(mul(u, cos(t)), mul(w, sin(t)));
      for (let j = 0; j < steps; j++) {
        const f = (j + rand()) / steps;
        emit(add(add(a, mul(diff, f)), mul(n, r + (end - r) * f)), n, v);
      }
    }
    if (cap)
      for (const [p, rad, k] of [
        [a, r, -1],
        [b, end, 1],
      ] as [Vector, number, number][])
        for (let j = 0; j < (Math.PI * rad * rad) / (step * step); j++) {
          let t = rand() * tau,
            len = sqrt(rand()) * rad;
          emit(add(p, add(mul(u, len * cos(t)), mul(w, len * sin(t)))), mul(d, k), v);
        }
  }
  function oval(p: Vector, x: number, y: number, z: number, v = 1) {
    const count = (4 * Math.PI * (x * y + y * z + x * z)) / (3 * step * step);
    for (let i = 0; i < count; i++) {
      let t = i * 2.39996323,
        a = (2 * i) / count - 1,
        r = sqrt(1 - a * a),
        b = cos(t) * r,
        c = sin(t) * r;
      emit(add(p, [a * x, b * y, c * z]), unit([a / x, b / y, c / z]), v);
    }
  }
  function wire(ps: Vector[], r: number, v = 1) {
    for (let i = 1; i < ps.length; i++) tube(ps[i - 1], ps[i], r, v, r, false);
  }
  function hoop(p: Vector, r: number, w: number, v = 1, k = 0) {
    const ring = (a: number, t: number) => {
      let x = r * cos(a),
        y = r * sin(a);
      return add(p, k === 0 ? [t, x, y] : k === 1 ? [x, t, y] : [x, y, t]);
    };
    for (let j = 0; j < (tau * r) / step; j++) {
      const a = (j * step) / r,
        n = unit(sub(ring(a, 0), p));
      for (let i = 0; i < w / step; i++)
        emit(ring(a + ((rand() - 0.5) * step) / r, (i + rand()) * step - w / 2), n, v);
    }
  }

  // Hardware geometry measured against the glove photo and Darwin demo.
  function cable(ps: Vector[], r: number, v: number) {
    const path = [];
    for (let i = 0; i < ps.length - 1; i++) {
      const a = ps[max(0, i - 1)],
        b = ps[i],
        c = ps[i + 1],
        d = ps[min(ps.length - 1, i + 2)];
      for (let j = 0; j < 9; j++) {
        let t = j / 9;
        path.push(
          b.map(
            (x, k) =>
              x +
              0.5 *
                t *
                (c[k] -
                  a[k] +
                  t * (2 * a[k] - 5 * x + 4 * c[k] - d[k] + t * (3 * x - a[k] - 3 * c[k] + d[k]))),
          ),
        );
      }
    }
    wire([...path, ps.at(-1)!], r, v);
  }
  if (key === 'glove') {
    const fabric = [0, 0, -1.35],
      harness = [0, 0, 0.05],
      controller = [0, 0, 1.7];
    labels.push(
      { text: 'flex sensors', point: add([-0.4, 1.49, 0.26], harness), x: 0.06, y: 0.19 },
      { text: 'esp32', point: add([0.014, -0.435, 0.59], controller), x: 0.35, y: 0.82 },
    );
    // One continuous knitted back, shaped at the knuckles and cuff.
    part(fabric);
    const bands = [
      [-2.13, 0.7, 0.293, -0.09],
      [-2.06, 0.74, 0.345, -0.085],
      [-1.6, 0.705, 0.323, -0.08],
      [-1.27, 0.75, 0.34, -0.065],
      [-0.95, 0.83, 0.37, -0.04],
      [-0.57, 0.907, 0.405, -0.019],
      [-0.12, 0.895, 0.365, 0.056],
      [0.38, 0.862, 0.315, 0.146],
      [0.72, 0.819, 0.26, 0.19],
      [0.89, 0.701, 0.206, 0.18],
    ];
    for (let i = 1; i < bands.length; i++) {
      const a = bands[i - 1],
        b = bands[i],
        num = Math.ceil((b[0] - a[0]) / step);
      for (let j = 0; j < num; j++)
        for (let k = 0; k < 248; k++) {
          let f = (j + rand()) / num,
            t = ((k + rand()) * tau) / 248,
            [y, w, h, x] = a.map((v, u) => v + f * (b[u] - v));
          const rib = 0.99 + 0.012 * sin(y * 37 + 2 * sin(t)) + (i < 4 ? 0.023 * cos(t * 46) : 0);
          let z = Math.sign(sin(t)) * Math.pow(abs(sin(t)), 0.68);
          emit(
            [x + w * rh(t) * rib, y, h * z * rib],
            unit([0.52 * cos(t), 0.045 * cos(y * 37), z]),
            i === 1 ? -4 : 0.62,
          );
        }
    }
    function rh(t: number) {
      return Math.sign(cos(t)) * Math.pow(abs(cos(t)), 0.8);
    }
    // The thumb is on the viewer's left when looking at the back of the right glove.
    const digits: [Vector, Vector, Vector, Vector, number][] = [
      [
        [-0.575, -0.86, -0.031],
        [-0.87, -0.34, -0.076],
        [-1.055, 0.13, -0.1],
        [-1.15, 0.605, -0.165],
        0.248,
      ],
      [
        [-0.486, 0.517, 0.02],
        [-0.435, 1.11, 0.042],
        [-0.351, 1.61, 0.02],
        [-0.27, 1.86, -0.02],
        0.217,
      ],
      [
        [-0.05, 0.678, 0.035],
        [0.026, 1.25, 0.039],
        [0.115, 1.769, 0.015],
        [0.155, 2.055, -0.01],
        0.218,
      ],
      [[0.375, 0.646, 0.014], [0.46, 1.175, 0.024], [0.538, 1.71, 0], [0.57, 1.944, -0.027], 0.21],
      [
        [0.75, 0.426, -0.04],
        [0.878, 0.86, -0.01],
        [0.986, 1.286, -0.03],
        [1.051, 1.57, -0.075],
        0.191,
      ],
    ];
    const ends: Vector[] = [];
    digits.forEach(([p, a, b, c, r], idx) => {
      part(fabric);
      let chain = [p, a, b, c],
        rads = [1.16, 1.01, 0.975, 0.949];
      for (let i = 0; i < 4; i++) {
        let v = r * rads[i];
        oval(chain[i], v, v, v * 0.97, 0.64);
        if (i) tube(chain[i - 1], chain[i], r * rads[i - 1], 0.64, v, false);
      }
      let foot = idx === 0 ? [-1.001, -0.386, 0.176] : add(a, [-0.053, -0.139, r + 0.017]);
      if (idx === 4) foot = [0.84, 0.515, 0.211];
      let tip = add(c, [idx === 0 ? -0.107 : 0.032, r * 0.79, r * 0.59]);
      const point = (t: number) => [
        foot[0] + (tip[0] - foot[0]) * t + (idx === 0 ? -0.03 : 0.023) * sin(t * Math.PI),
        foot[1] + (tip[1] - foot[1]) * t,
        foot[2] + (tip[2] - foot[2]) * t + 0.068 * sin(t * Math.PI),
      ];
      ends.push(foot);
      part(harness);
      guides.push({ anchor: point(0.75), from: fabric, to: harness });
      for (let j = 0; j < 44; j++) {
        let at = point((j + 0.5) / 44),
          d = sub(point((j + 1) / 44), point(j / 44)),
          u = unit([d[1], -d[0], 0]);
        rect(at, mul(u, 0.131), mul(d, 1.18), -4);
        if (j > 6 && j % 2 === 1) rect(add(at, [0, 0, 0.007]), mul(u, 0.086), mul(d, 1.12), 1.85);
        if (j < 7)
          for (let k of [-1, 1])
            rect(add(add(at, [0, 0, 0.012]), mul(u, k * 0.033)), mul(u, 0.029), mul(d, 1.15), 1.42);
      }
      for (let n of [-1, 1])
        tube(
          add(foot, [n * 0.031, 0.004, 0.006]),
          add(foot, [n * 0.032, -0.072, 0.034]),
          0.019,
          1.32,
        );
    });
    // Controller on a tan backing, shield, pin headers, resistors and USB lead.
    part(controller);
    for (const y of [-1.14, -0.19]) {
      guides.push({ anchor: [0.26, y, 0.38], from: fabric, to: controller });
    }
    box([0.02, -0.654, 0.407], 0.811, 1.391, 0.081, -4);
    box([0.012, -0.67, 0.478], 0.661, 1.226, 0.073, 0.24);
    box([0.014, -0.435, 0.558], 0.391, 0.387, 0.062, 1.32);
    box([0.018, -0.194, 0.55], 0.397, 0.113, 0.047, 0.255);
    for (let k of [-1, 1]) {
      for (let n = 0; n < 15; n++)
        oval([0.293 * k + 0.012, -0.221 - 0.066 * n, 0.564], 0.022, 0.025, 0.024, 1.55);
      for (let n of [-1, 1])
        oval([0.27 * k + 0.012, -0.672 + n * 0.553, 0.54], 0.033, 0.033, 0.018, -4);
      box([k * 0.174, -1.142, 0.562], 0.102, 0.102, 0.045, 1.22);
      oval([k * 0.174, -1.144, 0.587], 0.028, 0.027, 0.015, 0.12);
    }
    for (let n = 0; n < 17; n++)
      box(
        [-0.185 + 0.37 * rand(), -0.682 - 0.369 * rand(), 0.545],
        0.035 + rand() * 0.064,
        0.037,
        0.045,
        n % 3 ? 0.41 : 1.22,
      );
    box([0.01, -1.251, 0.59], 0.207, 0.195, 0.13, 1.36);
    box([0.01, -1.529, 0.59], 0.241, 0.381, 0.155, 1.5);
    cable(
      [
        [0.01, -1.71, 0.584],
        [0.013, -1.91, 0.59],
        [0.118, -2.313, 0.51],
      ],
      0.046,
      1.53,
    );
    part(harness);
    const pad = [0.48, -0.77, 0.575],
      left = [-0.937, -0.58, 0.535];
    cable(
      [ends[0], [-1.35, -0.712, 0.46], [-1.562, -0.728, 0.5], [-1.52, -0.52, 0.55], left],
      0.022,
      -2,
    );
    cable(
      [
        ends[0],
        [-1.199, 0.083, 0.32],
        [-1.33, 0.223, 0.285],
        [-1.302, -0.113, 0.385],
        [-1.503, -0.357, 0.469],
        left,
        pad,
      ],
      0.018,
      -2,
    );
    cable(
      [
        ends[1],
        [-0.482, 0.488, 0.329],
        [-0.67, 0.105, 0.449],
        [-0.526, -0.122, 0.602],
        [-0.084, -0.231, 0.772],
        pad,
      ],
      0.023,
      -2,
    );
    cable(
      [
        ends[2],
        [-0.114, 0.782, 0.33],
        [0.008, 0.526, 0.445],
        [-0.042, 0.179, 0.55],
        [-0.514, -0.512, 0.62],
      ],
      0.022,
      -2,
    );
    cable([ends[2], [-0.392, 0.455, 0.407], [-0.873, -0.019, 0.491], left], 0.017, -2);
    cable(
      [
        ends[3],
        [0.337, 0.612, 0.346],
        [-0.238, 0.514, 0.494],
        [-0.76, 0.131, 0.414],
        [-0.948, -0.345, 0.44],
        left,
      ],
      0.021,
      -2,
    );
    cable(
      [ends[3], [0.391, 0.473, 0.337], [0.064, 0.081, 0.51], [0.219, -0.38, 0.774], pad],
      0.021,
      -2,
    );
    cable(
      [
        ends[4],
        [0.595, 0.327, 0.339],
        [-0.23, 0.568, 0.429],
        [-0.69, 0.316, 0.352],
        [-0.677, -0.469, 0.441],
      ],
      0.022,
      -1,
    );
    cable([ends[4], [0.562, 0.059, 0.392], [0.515, -0.462, 0.49], pad], 0.023, -1);
    cable(
      [ends[1], [-0.668, 0.73, 0.25], [-1.434, 0.464, 0.313], [-1.706, -0.225, 0.354], left],
      0.019,
      -2,
    );
    for (let n = 0; n < 5; n++) {
      let center = [-0.341 - 0.053 * sin(n), -0.522 - n * 0.077, 0.631];
      cable(
        [
          [-0.29, -0.34 - n * 0.071, 0.562],
          [-0.568, -0.456 - n * 0.103, 0.605],
          [-0.698, -0.845 - n * 0.062, 0.514],
          center,
        ],
        0.016,
        -3,
      );
      tube(add(center, [-0.074, -0.028, 0]), add(center, [0.077, 0.026, 0]), 0.035, -4);
      tube(center, left, 0.009, 1.3);
    }
  }
  if (key === 'bot') {
    // Low rectangular base. Marker at the axle end, UNO by the cable end.
    const base = [0, -0.46, 0],
      marker = [0, 1.24, 0],
      boards = [0, 0.34, 0];
    labels.push(
      { text: 'aruco marker', point: add([-0.64, 0.28, -0.67], marker), x: 0.04, y: 0.14 },
      { text: 'arduino', point: add([-0.53, 0.05, 1.62], boards), x: 0.04, y: 0.7 },
    );
    part(base);
    box([0, -0.283, 0], 2.28, 0.107, 4.12, 0.37);
    box([0, -0.169, 0.073], 2.05, 0.093, 2.15, 0.49);
    for (let k of [-1, 1]) {
      let x = k * 1.408,
        y = -0.329,
        z = -0.973,
        r = 0.735;
      const wheel = [k * 0.94, base[1], 0];
      part(wheel);
      guides.push({ anchor: [k * 1.06, y, z], from: base, to: wheel });
      tube([x - 0.245, y, z], [x + 0.245, y, z], r, 0.3);
      for (let n = 0; n < 30; n++) {
        let a = (n * tau) / 30;
        for (let f of [-1, 1])
          box(
            [x + 0.125 * f, y + 0.743 * cos(a + f * 0.029), z + 0.743 * sin(a + f * 0.029)],
            0.224,
            0.061,
            0.112,
            0.5,
            a,
          );
      }
      for (let s of [-1, 1]) {
        const side = x + s * 0.252;
        tube([side, y, z], [side + s * 0.026, y, z], 0.539, -3);
        tube([side + s * 0.031, y, z], [side + s * 0.037, y, z], 0.446, -6);
        hoop([side + s * 0.059, y, z], 0.495, 0.119, -3);
        for (let n = 0; n < 5; n++) {
          let a = (n * tau) / 5 + 0.23;
          box(
            [side + s * 0.075, y + 0.283 * cos(a), z + 0.283 * sin(a)],
            0.121,
            0.406,
            0.082,
            -3,
            a,
          );
        }
        tube([side + s * 0.039, y, z], [side + s * 0.186, y, z], 0.144, -3);
      }
      part(base);
      box([k * 0.838, -0.541, -0.696], 0.425, 0.412, 1.33, -3);
      box([k * 0.838, -0.54, 0.098], 0.383, 0.348, 0.36, 0.87);
      box([k * 0.805, -0.12, 1.377], 0.19, 0.09, 0.34, -3);
      for (let j of [-1, 1])
        tube(
          [k * 0.574, -0.23, -1.235 + 0.537 * j],
          [k * 0.574, 0.243, -1.235 + 0.537 * j],
          0.04,
          0.72,
        );
    }
    for (const side of [-1, 1]) {
      guides.push({ anchor: [side * 0.574, 0.23, -1.235], from: base, to: marker });
      guides.push({ anchor: [side * 0.77, -0.11, 1.64], from: base, to: boards });
    }
    part(marker);
    box([0, 0.239, -1.186], 1.925, 0.046, 1.81, 1.58);
    box([0, 0.269, -1.186], 1.601, 0.016, 1.601, 0.04);
    // DICT_4X4_50, ID 7. The printed front points away from the USB cable.
    ['1100', '0100', '1111', '0010'].forEach((line, i) =>
      [...line].forEach((v, j) => {
        if (v === '1')
          rect(
            [0.267 * (i - 1.5), 0.291, -1.186 - 0.267 * (j - 1.5)],
            [0.267, 0, 0],
            [0, 0, -0.267],
            1.82,
          );
      }),
    );
    part(boards);
    box([0, 0.012, 0.197], 1.84, 0.225, 1.222, 1.29);
    for (let m of [-1, 1])
      for (let n = 0; n < 2; n++)
        box([0, 0.13, 0.197 + m * (0.487 + n * 0.048)], 1.71, 0.017, 0.013, n ? -1 : -2);
    for (let j = 0; j < 24; j++)
      for (let n = 0; n < 10; n++)
        box(
          [-0.8 + j * 0.069, 0.132, 0.196 + (n - 4.5) * 0.073 + (n > 4 ? 0.031 : -0.031)],
          0.028,
          0.009,
          0.023,
          0.265,
        );
    box([-0.133, 0.235, 0.159], 0.478, 0.047, 0.461, -2);
    box([-0.093, 0.283, 0.157], 0.143, 0.033, 0.149, 0.21);
    for (let s of [-1, 1])
      for (let n = 0; n < 7; n++)
        tube(
          [-0.307 + n * 0.061, 0.126, 0.162 + s * 0.192],
          [-0.307 + n * 0.061, 0.312, 0.162 + s * 0.192],
          0.017,
          1.32,
        );
    box([-0.042, -0.06, 1.42], 1.66, 0.1, 1.055, -5);
    for (let k of [-1, 1]) {
      box([0.013, 0.032, 1.426 + k * 0.443], 1.263, 0.125, 0.078, 0.275);
      for (let j = 0; j < 16; j++)
        box([-0.577 + j * 0.079, 0.106, 1.426 + k * 0.443], 0.031, 0.017, 0.039, 0.78);
    }
    box([0.002, 0.034, 1.636], 0.72, 0.095, 0.19, 0.21);
    for (let k = 0; k < 15; k++) box([-0.261 + 0.039 * k, 0.014, 1.514], 0.016, 0.053, 0.088, 1.12);
    box([-0.788, 0.069, 1.182], 0.303, 0.206, 0.235, 1.38);
    tube([-0.931, 0.079, 1.18], [-1.228, 0.079, 1.18], 0.086, 0.32);
    cable(
      [
        [-1.213, 0.079, 1.18],
        [-1.537, 0.151, 1.199],
        [-1.91, 0.12, 1.086],
        [-2.101, 0.099, 0.918],
      ],
      0.037,
      0.54,
    );
    for (let i = 0; i < 8; i++) {
      let x = -0.527 + i * 0.096,
        h = 0.955 + 0.196 * sin(i * 1.8);
      cable(
        [
          [x, 0.082, 0.982],
          [x - 0.046, 0.684, 0.936],
          [x + 0.043, h, 0.567],
          [x + 0.17, h - 0.082, 0.225],
          [x + 0.16, 0.299, 0.198],
        ],
        0.019,
        [-5, 0.68, -1, 1.24, -5, 0.42, -1, 0.47][i],
      );
    }
    for (let s of [-1, 1])
      cable(
        [
          [-0.572, 0.049, 1.782],
          [-0.875, 0.516, 1.41],
          [-0.615, 0.76, 0.632],
          [0.223, 0.636, 0.33],
          [0.978, 0.301, 0.255],
          [1.01, -0.411, -0.305],
        ],
        0.021,
        s === 1 ? -2 : 0.365,
      );
  }

  return { pts: new Float32Array(pts), parts, guides, labels };
}
const pigments = [
  [238, 240, 250],
  [69, 105, 255],
  [248, 66, 49],
  [255, 183, 39],
  [220, 164, 94],
  [34, 150, 184],
  [151, 83, 14],
];
function drawCloud(
  ctx: CanvasRenderingContext2D,
  { pts, parts, guides, labels }: ReturnType<typeof build>,
  key: ModelKey,
  frame: ImageData,
  depth: Float32Array,
  view: {
    yaw: number;
    pitch: number;
    zoom: number;
    day: boolean;
    spread: number;
    labelScale: number;
    labelOpacity: number;
  },
) {
  const { yaw, pitch, zoom, day, spread, labelScale, labelOpacity } = view;
  const { width: w, height: h, data } = frame;
  const [a, e, roll, bounds] = settings[key],
    A = cos(a + yaw),
    B = sin(a + yaw),
    C = cos(e + pitch),
    D = sin(e + pitch),
    E = cos(roll),
    F = sin(roll);
  const focal = ((min(h, w) * zoom) / bounds) * (key === 'bot' ? 1.1 : 1);
  const ax = E * A - F * D * B,
    ay = F * A + E * D * B,
    az = -C * B,
    bx = -F * C,
    by = E * C,
    bz = D,
    cx = E * B + F * D * A,
    cy = F * B - E * D * A,
    cz = C * A;
  const lightX = -ax * 0.39 + ay * 0.76 + az * 0.55,
    lightY = -bx * 0.39 + by * 0.76 + bz * 0.55,
    lightZ = -cx * 0.39 + cy * 0.76 + cz * 0.55;

  depth.fill(-99);
  data.fill(0);
  for (let p = 0; p < parts.length; p++) {
    const { start, offset } = parts[p];
    const end = parts[p + 1]?.start ?? pts.length;
    const dx = spread * offset[0],
      dy = spread * offset[1],
      dz = spread * offset[2];
    for (let i = start; i < end; i += 8) {
      const u = pts[i] + dx,
        v = pts[i + 1] + dy,
        o = pts[i + 2] + dz,
        z = az * u + bz * v + cz * o;
      const f = focal * (1 + z * 0.028);
      let x = (w * 0.5 + (ax * u + bx * v + cx * o) * f) | 0,
        y = (h * 0.5 - (ay * u + by * v + cy * o) * f) | 0;
      if (x < 1 || x >= w - 2 || y < 1 || y >= h - 2) continue;
      const idx = y * w + x;
      if (depth[idx] > z + 0.04) continue;
      let s = pts[i + 6],
        k = pts[i + 7],
        n = pts[i + 3] * lightX + pts[i + 4] * lightY + pts[i + 5] * lightZ;
      let intensity = 0.39 + 0.51 * max(0, n) + 0.058 * z + 0.34 * (k - 0.5);
      let col = s < 0 ? pigments[-s] : pigments[0],
        lit = min(1.19, max(0.075, s < 0 ? 0.47 + intensity * 0.72 : 0.069 + intensity * s));
      let r = col[0] * lit,
        g = col[1] * lit,
        b = col[2] * lit;

      let alpha = 0.66 + k * 0.34;
      if (s < 0) alpha = 1;
      if (day && s > 0) {
        r *= 0.73;
        g *= 0.74;
        b *= 0.79;
      }
      const reach = 2;
      for (let j = 0; j < reach; j++)
        for (let l = 0; l < reach; l++) {
          const id = idx + j * w + l;
          if (depth[id] > z) continue;
          depth[id] = z;
          const offset = id * 4;
          data[offset] = r;
          data[offset + 1] = g;
          data[offset + 2] = b;
          data[offset + 3] = 255 * alpha * (j + l === 2 ? 0.8 : 1);
        }
    }
  }
  ctx.putImageData(frame, 0, 0);
  if (!spread) return;
  // Project the guide lines with the same camera, behind the rotating components.
  const project = ([u, v, o]: Vector) => {
    const f = focal * (1 + (az * u + bz * v + cz * o) * 0.028);
    return [
      w * 0.5 + (ax * u + bx * v + cx * o) * f,
      h * 0.5 - (ay * u + by * v + cy * o) * f,
    ] as const;
  };
  ctx.save();
  ctx.globalCompositeOperation = 'destination-over';
  ctx.globalAlpha = 0.78 * spread;
  ctx.strokeStyle = day ? '#3554bf' : '#94abff';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  for (const { anchor, from, to } of guides) {
    ctx.moveTo(...project(add(anchor, mul(from, spread))));
    ctx.lineTo(...project(add(anchor, mul(to, spread))));
  }
  ctx.stroke();
  ctx.restore();
  if (labelOpacity <= 0) return;
  ctx.save();
  ctx.globalAlpha = labelOpacity;
  ctx.font = `${Math.round(11.5 * labelScale)}px "SFMono-Regular", Consolas, monospace`;
  ctx.textBaseline = 'middle';
  for (const { text, point, x, y } of labels) {
    const [px, py] = project(point);
    const side = px > x * w ? 1 : -1;
    const edge = x * w + (side === 1 ? ctx.measureText(text).width : 0) + side * 12;
    ctx.beginPath();
    ctx.moveTo(edge, y * h);
    ctx.lineTo((px + edge) / 2, y * h);
    ctx.lineTo(px, py);
    ctx.strokeStyle = day ? '#596385' : '#95a1c5';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, tau);
    ctx.fillStyle = '#3851dc';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = day ? '#424247' : '#c8c8cb';
    ctx.fillText(text, x * w, y * h);
  }
  ctx.restore();
}
export function mountModel(btn: HTMLButtonElement, key: ModelKey, entrance?: Animation) {
  const canvas = btn.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  // Include landscape phones without reducing detail in narrow desktop windows.
  const phone = matchMedia(
    '(pointer: coarse) and (max-width: 680px), (pointer: coarse) and (max-height: 500px)',
  );
  let points: ReturnType<typeof build>;
  let resolution = 0;
  const controller = new AbortController();
  const { signal } = controller;
  let day = false;
  let inspecting = false,
    progress = 0;
  let labelScale = 0;
  let hold: { x: number; y: number; a: number; b: number } | null = null;
  let turn: { at: number; yaw: number } | null = null;
  let resetTimer: number | null = null,
    depth: Float32Array,
    frame: ImageData;
  let yaw = 0,
    pitch = 0,
    zoom = 1,
    tx = 0,
    ty = 0,
    tz = 1,
    anim = 0,
    last = 0,
    ignore = false;
  function paint() {
    if (!frame) return;
    const spread = progress * progress * (3 - 2 * progress);
    const glove = key === 'glove';
    // Ease the annotations out while rotating, then back in near the home angle.
    const deviation = abs(yaw - Math.round(yaw / tau) * tau) + abs(pitch);
    const opacity = labelScale ? max(0, (progress - 0.75) * 4 - deviation * 5) : 0;
    drawCloud(ctx, points, key, frame, depth, {
      yaw: yaw + spread * (glove ? -0.87 : 0.34),
      pitch,
      zoom: zoom * (1 - spread * (glove ? 0.16 : 0.18)),
      day,
      spread,
      labelScale,
      labelOpacity: opacity,
    });
  }
  function size() {
    const aspect = btn.clientWidth / max(1, btn.clientHeight);
    if (!aspect || aspect > 5) return;
    const unit = phone.matches ? 350 : 526;
    if (unit !== resolution) {
      // Scale the number of samples with the canvas to preserve point spacing.
      points = build(key, Math.round((234 * unit) / 526));
      resolution = unit;
    }
    canvas.width = Math.round(unit * max(1, aspect));
    canvas.height = Math.round(unit * max(1, 1 / aspect));
    labelScale = unit === 526 && btn.clientWidth >= 290 ? canvas.width / btn.clientWidth : 0;
    frame = ctx.createImageData(canvas.width, canvas.height);
    depth = new Float32Array(canvas.width * canvas.height);
    paint();
  }
  const observer = new ResizeObserver(size);
  // Building the point cloud takes several frames. Let the wordmark finish
  // first unless the visitor is already moving on to the projects.
  if (entrance) {
    const pending = new AbortController();
    function start() {
      if (pending.signal.aborted) return;
      pending.abort();
      observer.observe(btn);
      if (!reduced.matches) btn.animate({ opacity: [0, 1] }, { duration: 220, easing: 'ease-out' });
    }
    signal.addEventListener('abort', () => pending.abort(), { once: true });
    window.addEventListener('scroll', start, { signal: pending.signal, passive: true });
    btn.addEventListener('pointerenter', start, { signal: pending.signal });
    btn.addEventListener('focus', start, { signal: pending.signal });
    entrance.finished.then(start, start);
  } else {
    observer.observe(btn);
  }
  phone.addEventListener('change', size, { signal });
  function draw(t: number) {
    anim = 0;
    const dt = min(65, max(1, t - last));
    last = t;
    const target = inspecting ? 1 : 0;
    const delta = reduced.matches ? 1 : dt / 530;
    progress += max(-delta, min(delta, target - progress));
    let amt = reduced.matches ? 1 : 1 - Math.exp(-dt / (hold ? 47 : 116));
    if (turn) {
      let f = min(1, max(0, (t - turn.at) / 1250));
      yaw = turn.yaw + (tau - turn.yaw) * (f * f * (3 - 2 * f));
      if (f === 1) {
        turn = null;
        tx = yaw = 0;
      }
    } else yaw += (tx - yaw) * amt;
    pitch += (ty - pitch) * amt;
    zoom += (tz - zoom) * amt;
    paint();
    if (turn || progress !== target || abs(tx - yaw) + abs(ty - pitch) + abs(tz - zoom) > 0.001)
      go();
  }
  function go() {
    if (!anim) anim = requestAnimationFrame(draw);
  }
  function restore() {
    if (resetTimer !== null) window.clearTimeout(resetTimer);
    resetTimer = null;
    if (turn) return;
    yaw -= Math.round(yaw / tau) * tau;
    tx = 0;
    ty = 0;
    tz = 1;
    go();
  }
  const card = btn.closest('article')!;
  card.addEventListener(
    'pointermove',
    (e) => {
      if (hold || turn || resetTimer || inspecting || e.pointerType !== 'mouse' || reduced.matches)
        return;
      const rect = card.getBoundingClientRect();
      tx = (e.clientX - rect.left) / rect.width - 0.5;
      ty = ((e.clientY - rect.top) / rect.height - 0.5) * 0.38;
      tz = 1.028;
      go();
    },
    { signal },
  );
  card.addEventListener(
    'pointerleave',
    (e) => {
      if (!hold && e.pointerType === 'mouse' && !resetTimer) restore();
    },
    { signal },
  );
  btn.onpointerdown = (e) => {
    if (e.button !== 0) return;
    if (resetTimer !== null) window.clearTimeout(resetTimer);
    resetTimer = null;
    turn = null;
    ignore = false;
    hold = { x: e.clientX, y: e.clientY, a: yaw, b: pitch };
    btn.setPointerCapture(e.pointerId);
  };
  btn.onpointermove = (e) => {
    if (!hold) return;
    let x = e.clientX - hold.x,
      y = e.clientY - hold.y;
    if (abs(x) + abs(y) < 4 && !ignore) return;
    ignore = true;
    tx = hold.a + (x * 4.3) / btn.clientWidth;
    ty = max(-1.25, min(1.25, hold.b + (y * 2.3) / btn.clientHeight));
    tz = 1.02;
    go();
  };
  function release() {
    if (!hold) return;
    hold = null;
    if (ignore && !reduced.matches) resetTimer = window.setTimeout(restore, 850);
  }
  btn.onpointerup = btn.onpointercancel = btn.onlostpointercapture = release;
  btn.onclick = (e) => {
    if (ignore && e.detail) {
      ignore = false;
      return;
    }
    if (resetTimer !== null) window.clearTimeout(resetTimer);
    resetTimer = null;
    ty = 0;
    tz = 1;
    if (reduced.matches) {
      tx += Math.PI / 4;
      go();
      return;
    }
    yaw -= Math.round(yaw / tau) * tau;
    turn = { at: performance.now(), yaw };
    go();
  };
  btn.onkeydown = (e) => {
    const k = e.key;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'Escape'].includes(k)) return;
    e.preventDefault();
    if (resetTimer !== null) window.clearTimeout(resetTimer);
    resetTimer = null;
    turn = null;
    if (k === 'Home' || k === 'Escape') return restore();
    tx += k === 'ArrowRight' ? 0.27 : k === 'ArrowLeft' ? -0.27 : 0;
    ty = max(-1.25, min(1.25, ty + (k === 'ArrowUp' ? -0.18 : k === 'ArrowDown' ? 0.18 : 0)));
    go();
  };
  btn.addEventListener(
    'blur',
    () => {
      if (!hold && !turn) restore();
    },
    { signal },
  );

  return {
    inspect(open: boolean) {
      if (open === inspecting) return;
      inspecting = open;
      if (!hold && !turn) restore();
      go();
    },
    setLight(light: boolean) {
      day = light;
      paint();
    },
    dispose() {
      controller.abort();
      observer.disconnect();
      cancelAnimationFrame(anim);
      if (resetTimer !== null) window.clearTimeout(resetTimer);
      btn.onpointerdown =
        btn.onpointermove =
        btn.onpointerup =
        btn.onpointercancel =
        btn.onlostpointercapture =
          null;
      btn.onclick = btn.onkeydown = null;
    },
  };
}
