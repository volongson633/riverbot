/* Robot thu gom rác. The local bow points along +Z, and y=0 is the waterline. */
(() => {
  'use strict';
  const T = window.THREE;
  const PI = Math.PI;
  const white = 0xf8fcff, silver = 0xb5cddd, steel = 0x607e92;
  const navy = 0x123650, ink = 0x082238, blue = 0x1b6188;
  const yellow = 0xffca16, amber = 0xf69709, orange = 0xff650e;
  const beltBlue = 0x00ac96, beltDark = 0x037d79, beltEdge = 0x58e4c6;

  // Batch the fixed parts of each assembly into one vertex-coloured mesh.
  function batch() {
    const positions = [], colors = [];
    const v = new T.Vector3(), color = new T.Color();
    const cube = new T.BoxGeometry(1, 1, 1);
    function add(geometry, hex, x, y, z, rx = 0, ry = 0, rz = 0, w = 1, h = 1, d = 1) {
      const matrix = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz));
      matrix.scale(v.set(w, h, d)).setPosition(x, y, z);
      const { index, attributes: { position } } = geometry;
      color.setHex(hex);
      const count = index ? index.count : position.count;
      for (let i = 0; i < count; i++) {
        v.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(matrix);
        positions.push(v.x, v.y, v.z);
        colors.push(color.r, color.g, color.b);
      }
    }
    function box(c, w, h, d, x, y, z, rx, ry, rz) {
      add(cube, c, x, y, z, rx, ry, rz, w, h, d);
    }
    function cylinder(c, r, length, x, y, z, axis = 'x', sides = 12) {
      const shape = new T.CylinderGeometry(r, r, length, sides);
      add(shape, c, x, y, z, axis === 'z' ? PI / 2 : 0, 0, axis === 'x' ? PI / 2 : 0);
    }
    // An outline in side elevation, with a small chamfer to catch the sunlight.
    function side(c, width, x, points, bevel = 0) {
      const shape = new T.Shape(points.map(([z, y]) => new T.Vector2(-z, y)));
      const solid = new T.ExtrudeGeometry(shape, {
        depth: width - 2 * bevel, bevelEnabled: !!bevel,
        bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1
      });
      add(solid, c, x - width / 2 + bevel, 0, 0, 0, PI / 2);
    }
    function mesh(name, material) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      g.computeVertexNormals();
      const m = new T.Mesh(g, material);
      m.name = name;
      m.castShadow = m.receiveShadow = true;
      return m;
    }
    return { box, cylinder, side, mesh };
  }

  window.createBoat = function createBoat() {
    const group = new T.Group();
    group.name = 'Thuyền thu gom rác';
    const finish = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, metalness: 0.06 });
    const chassis = batch();
    const { box, cylinder, side } = chassis;
    const bulbs = batch();
    const wheels = [];
    const rollerY = 0.014, rollerZ = 1.443, rise = 0.704, run = 1.777;
    const angle = Math.atan2(rise, run), length = Math.hypot(rise, run);
    const sin = Math.sin(angle), cos = Math.cos(angle), radius = 0.067;
    const beltY = (s, h) => rollerY + s * sin + h * cos;
    const beltZ = (s, h) => rollerZ - s * cos + h * sin;
    function along(c, w, h, d, x, s, offset) {
      box(c, w, h, d, x, beltY(s, offset), beltZ(s, offset), angle);
    }

    // Rear flotation block and the open pocket just behind the upper roller.
    box(navy, 1.50, 0.18, 1.60, 0, -0.032, -0.733);
    box(white, 1.54, 0.31, 1.58, 0, 0.193, -0.738);
    box(navy, 1.57, 0.045, 1.54, 0, 0.36, -0.752);
    box(ink, 1.34, 0.08, 1.21, 0, 0.382, -0.905);
    box(white, 1.52, 0.355, 0.1, 0, 0.554, -1.489);
    box(white, 1.52, 0.045, 0.11, 0, 0.744, -1.489);
    box(steel, 1.54, 0.065, 0.06, 0, 0.487, -1.523);
    box(navy, 0.5, 0.135, 0.04, 0, 0.593, -1.533);
    for (let j = -2; j <= 2; j++) box(steel, 0.036, 0.085, 0.014, 0.078 * j, 0.59, -1.554);

    for (const sign of [1, -1]) {
      const x = sign * 0.716;
      side(navy, 0.19, x, [
        [-1.505, -0.128], [1.375, -0.128], [1.524, -0.025], [1.524, 0.064], [-1.505, 0.064]
      ], 0.014);
      side(white, 0.184, x, [
        [-1.502, 0.07], [1.52, 0.07], [1.52, 0.139], [1.417, 0.185], [0.54, 0.214],
        [0.31, 0.26], [0.16, 0.35], [0.014, 0.487], [-0.11, 0.515], [-1.502, 0.515]
      ], 0.017);
      // Rub strip, bow bumper and amber identification marks.
      box(blue, 0.009, 0.034, 2.99, sign * 0.81, 0.107, -0.005);
      box(navy, 0.185, 0.102, 0.047, x, 0.088, 1.529);
      for (let j = 0; j < 3; j++) {
        box(orange, 0.01, 0.126, 0.048, sign * 0.81, 0.32, -0.145 - j * 0.099, -0.34);
      }
      box(white, 0.116, 0.24, 1.067, sign * 0.695, 0.626, -0.979);
      box(silver, 0.036, 0.17, 0.389, sign * 0.636, 0.621, -0.561);
      box(white, 0.116, 0.036, 0.42, sign * 0.695, 0.744, -0.565);
      box(navy, 0.119, 0.094, 0.072, sign * 0.694, 0.669, -1.523);
      box(0xff4936, 0.088, 0.051, 0.014, sign * 0.694, 0.667, -1.564);

      // Exposed side paddle: eight folded blades on an orange hub.
      const paddle = batch();
      paddle.cylinder(amber, 0.111, 0.265, 0, 0, 0);
      paddle.cylinder(yellow, 0.18, 0.024, -sign * 0.116, 0, 0);
      for (let j = 0; j < 8; j++) {
        const a = j * PI / 4;
        paddle.box(yellow, 0.232, 0.255, 0.028, 0, 0.196 * Math.cos(a), 0.196 * Math.sin(a), a);
        paddle.box(amber, 0.226, 0.037, 0.047, 0, 0.309 * Math.cos(a), 0.309 * Math.sin(a), a);
      }
      paddle.cylinder(orange, 0.10, 0.039, sign * 0.136, 0, 0);
      paddle.cylinder(navy, 0.057, 0.026, sign * 0.158, 0, 0, 'x', 8);
      paddle.cylinder(silver, 0.034, 0.02, sign * 0.175, 0, 0, 'x', 6);
      const wheel = paddle.mesh(sign > 0 ? 'Guồng trái' : 'Guồng phải', finish);
      wheel.position.set(sign * 0.97, 0.148, -1.028);
      cylinder(navy, 0.125, 0.109, sign * 0.847, wheel.position.y, wheel.position.z);
      group.add(wheel);
      wheels.push(wheel);

      // Conveyor guides, upper bearing blocks and twin bow lamps.
      along(steel, 0.078, 0.125, length + 0.032, sign * 0.597, length / 2, -0.006);
      along(white, 0.076, 0.049, length + 0.02, sign * 0.597, length / 2, 0.08);
      for (const s of [0.10, length * 0.5, length - 0.10]) {
        along(steel, 0.029, 0.01, 0.037, sign * 0.597, s, 0.107);
      }
      box(navy, 0.189, 0.062, 0.245, x, 0.535, -0.334);
      box(orange, 0.155, 0.208, 0.184, x, 0.645, -0.334);
      cylinder(orange, 0.122, 0.214, sign * 0.718, 0.72, -0.334);
      cylinder(navy, 0.081, 0.019, sign * 0.832, 0.72, -0.334);
      cylinder(silver, 0.045, 0.026, sign * 0.84, 0.72, -0.334, 'x', 6);
      box(navy, 0.166, 0.126, 0.156, x, 0.217, 1.34);
      box(silver, 0.151, 0.10, 0.03, x, 0.217, 1.422);
      bulbs.box(white, 0.122, 0.074, 0.021, x, 0.217, 1.44);
      bulbs.box(white, 0.098, 0.012, 0.053, x, 0.282, 1.373);
    }

    // Turquoise mesh and its return path around the rollers.
    along(beltDark, 1.116, 0.124, length, 0, length / 2, -0.006);
    along(beltBlue, 1.116, 0.016, length, 0, length / 2, radius - 0.008);
    for (const s of [0, length]) {
      cylinder(beltBlue, radius, 1.125, 0, beltY(s, 0), beltZ(s, 0));
      for (const sign of [1, -1]) {
        cylinder(white, 0.083, 0.081, sign * 0.599, beltY(s, 0), beltZ(s, 0));
      }
    }
    for (const sign of [1, -1]) {
      along(beltEdge, 0.021, 0.005, length, sign * 0.531, length / 2, radius);
    }
    for (let j = -5; j <= 5; j++) along(0x11bcab, 0.009, 0.003, length, j * 0.093, length / 2, radius);
    const cleat = batch();
    cleat.box(amber, 1.038, 0.036, 0.057, 0, 0.016, 0);
    cleat.box(yellow, 1.035, 0.021, 0.059, 0, 0.035, 0);
    for (let j = 0; j < 6; j++) cleat.box(yellow, 0.108, 0.077, 0.041, (j - 2.5) * 0.18, 0.068, 0.003);
    const bar = cleat.mesh('Gờ băng tải', finish);
    const bars = Array.from({ length: 6 }, () => bar.clone());
    group.add(...bars);

    // Solar lid tilts slightly toward the bow. Grid lines are recessed silver.
    const tilt = 0.135;
    function lid(c, w, h, d, x, y, z) {
      box(c, w, h, d, x, 0.821 + y * Math.cos(tilt) - z * Math.sin(tilt),
        -1.105 + z * Math.cos(tilt) + y * Math.sin(tilt), tilt);
    }
    lid(white, 1.536, 0.075, 0.875, 0, 0, 0);
    lid(navy, 1.457, 0.043, 0.803, 0, 0.046, 0);
    lid(0x8ebddb, 1.373, 0.01, 0.727, 0, 0.071, 0);
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 4; j++) {
        const tint = [0x134683, 0x194f89, 0x143e77, 0x154883][(i + j * 3) % 4];
        lid(tint, 0.16, 0.008, 0.17, 0.17 * (i - 3.5), 0.079, 0.18 * (j - 1.5));
      }
    }
    for (const sign of [1, -1]) {
      cylinder(steel, 0.042, 0.214, sign * 0.475, 0.762, -0.663);
      cylinder(silver, 0.046, 0.111, sign * 0.475, 0.762, -0.663);
    }
    // Orange front-facing camera enclosure with a rubber lens hood.
    box(navy, 0.109, 0.193, 0.096, 0.684, 0.908, -0.337);
    box(orange, 0.269, 0.251, 0.237, 0.684, 1.035, -0.337);
    box(0xff8f1b, 0.289, 0.045, 0.276, 0.684, 1.16, -0.322);
    cylinder(ink, 0.104, 0.074, 0.684, 1.034, -0.195, 'z');
    cylinder(steel, 0.081, 0.024, 0.684, 1.034, -0.151, 'z');
    cylinder(ink, 0.064, 0.019, 0.684, 1.034, -0.138, 'z');
    cylinder(0x27c3fc, 0.029, 0.01, 0.684, 1.034, -0.126, 'z');
    cylinder(white, 0.014, 0.01, 0.704, 1.055, -0.119, 'z', 8);
    box(navy, 0.109, 0.041, 0.117, -0.712, 0.843, -0.334);
    cylinder(0x35ff95, 0.041, 0.058, -0.712, 0.891, -0.334, 'y', 8);
    group.add(chassis.mesh('Thân thuyền', finish));

    const lampMaterial = new T.MeshStandardMaterial({ roughness: 0.38, color: 0x98dce7, emissive: 0xffe399 });
    const lamps = bulbs.mesh('Đèn mũi thuyền', lampMaterial);
    lamps.castShadow = false;
    group.add(lamps);
    const pixels = new Uint8Array(64 * 64 * 4);
    for (let i = 0; i < 64 * 64; i++) {
      const r = Math.hypot(i % 64 - 31.5, Math.floor(i / 64) - 31.5) / 32;
      pixels.set([255, 243, 188, 255 * Math.max(0, 1 - r) ** 2.4], i * 4);
    }
    const halo = new T.DataTexture(pixels, 64, 64);
    halo.magFilter = T.LinearFilter;
    halo.needsUpdate = true;
    const glow = new T.SpriteMaterial({ map: halo, depthWrite: false, blending: T.AdditiveBlending });
    const lights = new T.Group();
    for (const sign of [-1, 1]) {
      const sprite = new T.Sprite(glow);
      sprite.position.set(sign * 0.716, 0.245, 1.476);
      sprite.scale.setScalar(0.73);
      lights.add(sprite);
    }
    group.add(lights);

    const arc = radius * PI, loop = 2 * (length + arc);
    let phase = 0.165;
    function update(dt, left, right, belt, light, time) {
      wheels[0].rotation.x += left * dt * 8;
      wheels[1].rotation.x += right * dt * 8;
      lights.visible = !!light;
      lampMaterial.emissiveIntensity = light ? 2 : 0;
      if (belt) phase = (phase + length * dt / 1.25) % loop;
      for (let i = 0; i < bars.length; i++) {
        const m = bars[i];
        const p = (phase + i * loop / bars.length) % loop;
        let s, a;
        if (p < length) {
          s = p;
          a = 0;
        } else if (p < length + arc) {
          s = length;
          a = (p - length) / radius;
        } else if (p < 2 * length + arc) {
          s = 2 * length + arc - p;
          a = PI;
        } else {
          s = 0;
          a = PI + (p - 2 * length - arc) / radius;
        }
        m.rotation.x = angle - a;
        m.position.set(0, beltY(s, 0) + radius * Math.cos(m.rotation.x),
          beltZ(s, 0) + radius * Math.sin(m.rotation.x));
      }
    }
    function beltAt(t) {
      const progress = T.MathUtils.clamp(t, 0, 1);
      const s = length * Math.min(progress / 0.8, 1);
      const drop = Math.max(0, (progress - 0.8) / 0.2);
      return new T.Vector3(0, beltY(s, radius) + 0.105 * drop - 0.448 * drop ** 2,
        beltZ(s, radius) - 0.246 * drop);
    }
    update(0, 0, 0, false, false, 0);
    return { group, update, beltAt };
  };
})();
