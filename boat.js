/* Robot thu gom rác. The local bow points along +Z, and y=0 is the waterline. */
(() => {
  'use strict';
  const T = window.THREE;
  const PI = Math.PI;
  const white = 0xf8fcff, silver = 0xb5cddd, steel = 0x607e92;
  const navy = 0x123650, ink = 0x082238, blue = 0x1b6188;
  const yellow = 0xffca16, amber = 0xf69709, orange = 0xff650e;
  const beltBlue = 0x00ac96, beltDark = 0x037d79, beltEdge = 0x58e4c6;
  const rollerY = 0.014, rollerZ = 1.443, rise = 0.704, run = 1.777;
  const angle = Math.atan2(rise, run), length = Math.hypot(rise, run);
  const sin = Math.sin(angle), cos = Math.cos(angle), radius = 0.067;
  const beltY = (s, h) => rollerY + s * sin + h * cos;
  const beltZ = (s, h) => rollerZ - s * cos + h * sin;

  // Positions are local to the boat. The same arc and landing places drive
  // the main view, the cutaway and the lightweight canvas renderer.
  function carriedPose(item) {
    const {slot,progress:t,offset,type} = item;
    const side = slot%2 ? 1 : -1, row = Math.floor(slot%6/2), layer = Math.floor(slot/6);
    const lift = Math.min(1,t/.8), drop = Math.max(0,(t-.8)/.2);
    const air = Math.min(1,drop/.84), settle = Math.max(0,(drop-.84)/.16);
    const travel = 1-(1-drop)**1.45;
    const across = offset*(1-lift) + side*.135*lift;
    const landingX = side*.293 + .009*Math.sin(slot*5);
    const landingZ = -.639 - row*.298 + .008*Math.cos(slot*4);
    const landingY = .423 + (type==='bag' ? .086 : type==='can' ? .111 : .101) + layer*.217;
    const top = beltY(length*lift,radius)+.127;
    const rear = beltZ(length*lift,radius);
    const impact = .023*Math.sin(PI*settle);
    const scale = 1-.14*lift;
    return {
      x:across+(landingX-across)*travel,
      y:top+(landingY-top)*air*air+.16*air*(1-air)+impact,
      z:rear+(landingZ-rear)*travel,
      pitch:angle*(1-travel)+.43*Math.sin(PI*drop),
      yaw:item.angle*.17*(1-travel)+(.09*Math.sin(1.5+slot*3.8)+(slot%3===1 ? PI : 0))*travel,
      roll:.12*side*Math.sin(PI*drop),
      scale, depth:type==='bag' ? scale-.40*travel : scale,
      height:type==='bag' ? scale+.69*travel : scale
    };
  }
  // Looking aft from the bow (+Z), the lens is on the left, the LED on the right.
  // Share the same mounting points and colours with the top-down canvas view.
  const fittings = window.boatFittings = Object.freeze({
    panelTilt: PI / 6, hingeZ: -1.51, panelLength: 0.875,
    lens: Object.freeze({x:-0.684, y:1.034, z:-0.121, down:6*PI/180, fov:70}),
    carriedPose,
    stripX: 0.856, stripY: 0.72, stripZ: -0.334,
    stripLength: 0.90, stripLean: 20 * PI / 180,
    colours: Object.freeze({ off:'#eee9d8', white:'#ffffff', red:'#ff2922',
      green:'#1cff62', blue:'#246fff', yellow:'#ffdf16' }),
    count: n => Number.isInteger(n) && n >= 1 && n <= 3200 ? n : 9
  });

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
    return { add, box, cylinder, side, mesh };
  }

  window.createBoat = function createBoat() {
    const group = new T.Group();
    group.name = 'Thuyền thu gom rác';
    const finish = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, metalness: 0.06 });
    const chassis = batch();
    const { box, cylinder, side } = chassis;
    const wheels = [];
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

      // Conveyor guides and upper bearing blocks.
      along(steel, 0.078, 0.125, length + 0.032, sign * 0.597, length / 2, -0.006);
      along(white, 0.076, 0.049, length + 0.02, sign * 0.597, length / 2, 0.08);
      for (const s of [0.10, length * 0.5, length - 0.10]) {
        along(steel, 0.029, 0.01, 0.037, sign * 0.597, s, 0.107);
      }
      const {stripY: hubY, stripZ: hubZ} = fittings;
      box(navy, 0.189, 0.062, 0.245, x, 0.535, hubZ);
      box(orange, 0.155, 0.208, 0.184, x, 0.645, hubZ);
      cylinder(orange, 0.122, 0.214, sign * 0.718, hubY, hubZ, 'x', 24);
      if (sign === Math.sign(fittings.stripX)) {
        // The orange end plate carries the foot of the upright LED channel.
        cylinder(orange, 0.12, 0.031, sign*0.837, hubY, hubZ, 'x', 24);
        for (const offset of [-0.067, 0.067]) {
          cylinder(silver, 0.013, 0.009, sign*0.855, hubY-0.055, hubZ+offset, 'x', 8);
        }
      } else {
        cylinder(navy, 0.081, 0.019, sign*0.832, hubY, hubZ);
        cylinder(silver, 0.045, 0.026, sign*0.84, hubY, hubZ, 'x', 6);
      }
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

    // Open the entire solar assembly about its stern hinge. Local +Z runs
    // from the hinge to the raised edge of the lid, next to the conveyor.
    const {panelTilt:tilt, hingeZ, panelLength} = fittings;
    const hingeY = 0.804, panel = batch();
    function lid(c, w, h, d, x, y, z) {
      panel.box(c, w, h, d, x, y, z + panelLength / 2);
    }
    lid(white, 1.536, 0.075, panelLength, 0, 0, 0);
    lid(navy, 1.457, 0.043, 0.803, 0, 0.046, 0);
    lid(0x8ebddb, 1.373, 0.01, 0.727, 0, 0.071, 0);
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 4; j++) {
        const tint = [0x134683, 0x194f89, 0x143e77, 0x154883][(i + j * 3) % 4];
        lid(tint, 0.16, 0.008, 0.17, 0.17 * (i - 3.5), 0.079, 0.18 * (j - 1.5));
      }
    }
    const solarPanel = panel.mesh('Tấm pin năng lượng mặt trời', finish);
    solarPanel.position.set(0, hingeY, hingeZ);
    solarPanel.rotation.x = -tilt;
    group.add(solarPanel);
    for (const sign of [1, -1]) {
      cylinder(steel, 0.046, 0.214, sign * 0.475, hingeY, hingeZ);
      cylinder(silver, 0.05, 0.111, sign * 0.475, hingeY, hingeZ);
      // Slim metal stays run from the bin rim to the underside of the panel.
      const x = sign * 0.699, y0 = 0.759, z0 = -1.058;
      const y1 = hingeY + 0.747 * Math.sin(tilt) - 0.038 * Math.cos(tilt);
      const z1 = hingeZ + 0.747 * Math.cos(tilt) + 0.038 * Math.sin(tilt);
      box(steel, 0.033, Math.hypot(y1-y0,z1-z0), 0.031,
        x, (y0+y1)/2, (z0+z1)/2, Math.atan2(z1-z0,y1-y0));
      cylinder(silver, 0.036, 0.068, x, y0, z0);
      cylinder(navy, 0.029, 0.056, x, y1, z1);
    }
    // Locate the housing and the optical viewpoint from the same glass surface.
    const {x:cx,y:cy,z:cz,down,fov} = fittings.lens;
    box(navy, 0.109, 0.193, 0.096, cx, cy-0.126, cz-0.216);
    box(orange, 0.269, 0.251, 0.237, cx, cy+0.001, cz-0.216);
    box(0xff8f1b, 0.289, 0.045, 0.276, cx, cy+0.126, cz-0.201);
    cylinder(ink, 0.104, 0.074, cx, cy, cz-0.074, 'z');
    cylinder(steel, 0.081, 0.024, cx, cy, cz-0.030, 'z');
    cylinder(ink, 0.064, 0.019, cx, cy, cz-0.017, 'z');
    cylinder(0x27c3fc, 0.029, 0.01, cx, cy, cz-0.005, 'z');
    cylinder(white, 0.014, 0.01, cx+0.020, cy+0.021, cz+0.002, 'z', 8);
    const onboard = new T.PerspectiveCamera(fov,4/3,0.055,65);
    onboard.name = 'Mắt camera';
    onboard.position.set(cx,cy,cz);
    onboard.rotation.set(-down,PI,0,'YXZ');
    onboard.layers.enable(1);
    group.add(onboard);
    // A single orange U-channel rises from the outboard face of the upper
    // roller housing. Its local Y axis leans forward toward the bow.
    const strip = new T.Group();
    strip.name = 'Thanh LED phải nhìn từ mũi';
    const {stripX, stripY, stripZ, stripLength, stripLean} = fittings;
    strip.position.set(stripX, stripY, stripZ);
    const outboard=Math.sign(stripX);
    strip.rotation.set(stripLean, outboard*PI / 5, 0);
    const channel = batch();
    channel.box(orange, 0.112, stripLength, 0.024, 0, stripLength/2, 0);
    for (const side of [-1, 1]) {
      channel.box(orange, 0.014, stripLength, 0.026, side*0.049, stripLength/2, 0.024);
    }
    channel.box(orange, 0.09, 0.014, 0.026, 0, stripLength-0.007, 0.024);
    channel.box(orange, 0.09, 0.08, 0.026, 0, 0.04, 0.024);
    channel.cylinder(silver, 0.016, 0.009, 0, 0.032, 0.04, 'z', 8);
    channel.box(white, 0.052, 0.025, 0.029, 0, 0.083, 0.031);
    strip.add(channel.mesh('Nẹp cam của thanh LED', finish));
    const socket = strip.localToWorld(new T.Vector3(0,0.082,0.045));
    const lead = new T.CatmullRomCurve3([
      socket, new T.Vector3(outboard*0.919,0.749,-0.294), new T.Vector3(outboard*0.901,0.687,-0.410),
      new T.Vector3(outboard*0.831,0.656,-0.481), new T.Vector3(outboard*0.743,0.663,-0.507)
    ]);
    chassis.add(new T.TubeGeometry(lead,18,0.009,6,false),0x14191d,0,0,0);
    group.add(chassis.mesh('Thân thuyền', finish));

    const start = 0.094, span = stripLength-start-0.017, mid = start + span/2;
    const pcb = new T.MeshStandardMaterial({roughness:0.7, color:0x11181b});
    const ribbon = new T.Mesh(new T.BoxGeometry(0.079,span,0.008),pcb);
    ribbon.name = 'Mạch LED';
    ribbon.position.set(0,mid,0.016);
    strip.add(ribbon);
    const cores = new T.MeshBasicMaterial();
    const leds = new T.InstancedMesh(new T.BoxGeometry(1,1,1),cores,3200);
    leds.name = 'Dải LED RGB';
    leds.count = 0;
    strip.add(leds);
    const pixels = new Uint8Array(32 * 128 * 4);
    for (let y=0;y<128;y++) for (let x=0;x<32;x++) {
      const side = (x-15.5)/15.5, end = Math.max(0,Math.abs(y-63.5)-53.5)/10;
      const opacity = Math.max(0,1-Math.hypot(side,end)) ** 2;
      pixels.set([255,255,255,Math.round(255*opacity)],(y*32+x)*4);
    }
    const halo = new T.DataTexture(pixels,32,128);
    halo.magFilter = T.LinearFilter;
    halo.needsUpdate = true;
    const glow = new T.Mesh(new T.PlaneGeometry(0.36, span + 0.18),
      new T.MeshBasicMaterial({map:halo,side:T.DoubleSide,transparent:true,opacity:0.62,
        depthWrite:false,blending:T.AdditiveBlending}));
    glow.position.set(0,mid,0.038);
    // Keep the coloured spill visible from the side, even at grazing angles.
    const sideGlow = new T.Mesh(glow.geometry,glow.material);
    sideGlow.rotation.y = PI/2;
    glow.add(sideGlow);
    strip.add(glow);
    group.add(strip);
    let lastColour;
    function setStrip(colour, count) {
      const n = fittings.count(count);
      if (leds.count !== n) {
        const step = span/n, matrix = new T.Matrix4();
        matrix.makeScale(0.052,Math.min(0.052,0.72*step),0.013);
        for(let i=0;i<n;i++)leds.setMatrixAt(i,matrix.setPosition(0,start+(i+0.5)*step,0.0265));
        leds.count=n;
        leds.instanceMatrix.needsUpdate=true;
        leds.computeBoundingSphere();
      }
      if (lastColour===colour) return;
      lastColour=colour;
      const lit = colour!=='off';
      pcb.emissive.set(fittings.colours[colour] || fittings.colours.white);
      pcb.emissiveIntensity = lit ? 0.16 : 0;
      cores.color.copy(pcb.emissive);
      if (lit) cores.color.lerp(new T.Color(0xffffff),0.18);
      glow.material.color.copy(pcb.emissive);
      glow.visible=lit;
    }

    const arc = radius * PI, loop = 2 * (length + arc);
    let phase = 0.165;
    function update(dt, left, right, belt, light, rgb, ledCount) {
      wheels[0].rotation.x += left * dt * 8;
      wheels[1].rotation.x += right * dt * 8;
      setStrip(light ? rgb || 'white' : 'off', ledCount);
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
    update(0, 0, 0, false, false);
    return { group, update, strip, solarPanel, onboard };
  };
})();
