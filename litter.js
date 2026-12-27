(() => {
  'use strict';

  // One shared material and one vertex-coloured mesh per item, even with the
  // thin moulding rings, coloured labels and folds in the plastic.
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true, flatShading: true, roughness: 0.54,
    side: THREE.DoubleSide
  });
  const models = new Map();
  const ice = 0xade9ff, clear = 0xe3faff, ridge = 0x63c8ee;
  const blue = 0x1159e8, navy = 0x193bac, white = 0xfcffff;
  const mint = 0x47d76e, green = 0x11b054, dark = 0x087944;
  const cream = 0xfff2c1, metal = 0xc8d6e0, steel = 0x758ea4;

  function build(type) {
    const vertices = [], colors = [], tint = new THREE.Color();
    function triangle(a, b, c, color) {
      vertices.push(...a, ...b, ...c);
      tint.setHex(color);
      for (let i = 0; i < 3; i++) colors.push(tint.r, tint.g, tint.b);
    }
    function quad(a, b, c, d, color) {
      triangle(a, b, c, color);
      triangle(a, c, d, color);
    }

    // Turn a cross-section around X. Each entry gives the axial position,
    // radius and colour up to the next ring. Dimensions are in millimetres.
    function lathe(profile) {
      const sides = 12;
      const rings = profile.map(([x, r]) => Array.from({ length: sides }, (_, i) => {
        const a = i * 2 * Math.PI / sides;
        const along = typeof x === 'function' ? x(a) : x;
        return [along / 1000, r * Math.cos(a) / 1000, r * Math.sin(a) / 1000];
      }));
      for (let k = 1; k < rings.length; k++) {
        const l = rings[k - 1], r = rings[k], color = profile[k - 1][2];
        for (let i = 0; i < sides; i++) {
          const j = (i + 1) % sides;
          if (profile[k - 1][1]) triangle(l[i], l[j], r[j], color);
          if (profile[k][1]) triangle(l[i], r[j], r[i], color);
        }
      }
    }

    if (type === 'bottle') {
      const wave = offset => a => offset + 17 * Math.sin(2 * a);
      lathe([
        [-318, 0, ridge], [-325, 84, ice], [-303, 117.5, clear],
        [-275, 117.5, ridge], [-264, 103, ice], [-251, 116, clear],
        [-219, 116, ridge], [-207, 103, ice], [-194, 116, ice],
        [-164, 116, ridge], [-153, 106, clear], [-143, 116, white],
        [-117, 116, blue], [wave(-66), 116, white], [wave(-29), 116, blue],
        [44, 116, white], [66, 116, ridge], [77, 104, ice],
        [90, 116, clear], [117, 116, ridge], [127, 104, ice],
        [140, 116, ice], [173, 112, clear], [222, 75, ice],
        [240, 49, ridge], [254, 49, navy], [255, 61, blue],
        [314, 61, 0x4485ff], [325, 54, blue], [325, 0]
      ]);
    } else if (type === 'green') {
      lathe([
        [-304, 0, dark], [-310, 87, dark], [-292, 112.5, green],
        [-254, 112.5, mint], [-242, 106, green], [-218, 106, cream],
        [-198, 107, 0xffac2f], [-183, 107, cream], [-53, 107, 0xffac2f],
        [-38, 107, cream], [-19, 107, green], [30, 107, mint],
        [65, 101, green], [135, 53, mint], [161, 46, green],
        [251, 46, dark], [259, 55, 0xffac2f], [300, 55, 0xffdb60],
        [310, 45, 0xffb32b], [310, 0]
      ]);
    } else if (type === 'can') {
      const red = 0xf32636, wave = offset => a => offset + 85 * Math.sin(a + 0.3);
      lathe([
        [-213, 0, steel], [-215, 82, metal], [-230, 97, white],
        [-230, 107, metal], [-210, 109, 0xbd1326], [-188, 127.5, red],
        [wave(-63), 127.5, white], [wave(6), 127.5, red],
        [wave(32), 127.5, 0xffbc54], [wave(52), 127.5, red],
        [180, 127.5, 0xd81d32], [207, 109, metal], [212, 118, white],
        [230, 118, metal], [230, 98, steel], [217, 98, metal], [217, 0]
      ]);
      // Recessed lid, opening and raised silver pull tab.
      quad([.218, -.044, -.03], [.218, -.044, .03],
        [.218, -.081, .023], [.218, -.081, -.023], 0x354657);
      quad([.22, -.034, -.022], [.22, -.034, .022],
        [.22, .053, .031], [.22, .053, -.031], steel);
      quad([.221, -.03, -.019], [.221, -.03, .019],
        [.221, .046, .024], [.221, .046, -.024], white);
    } else if (type === 'bag') {
      // Uneven inflated panels, with independent creases at each edge.
      const folds = [
        [[-237,12,-109],[-158,25,-72],[-76,18,-99],[9,30,-53],[88,20,-99],[157,14,-68],[238,9,-111]],
        [[-272,8,-21],[-197,54,-27],[-111,34,-4],[-19,68,-15],[116,43,3],[194,56,-27],[267,9,-16]],
        [[-290,14,117],[-184,38,84],[-116,65,136],[19,78,102],[97,55,145],[205,29,82],[290,11,152]],
        [[-267,9,238],[-203,41,203],[-125,29,216],[-30,49,188],[115,36,232],[182,44,201],[273,8,249]],
        [[-239,6,255],[-157,11,245],[-85,8,263],[6,12,252],[122,7,257],[211,5,270],[250,7,254]]
      ];
      const shades = [white, 0xe6f2ff, 0xf6fbff, 0xd6e6f6, 0xf1f6ff];
      const point = ([x, y, z]) => [x / 1000, y / 1000, z / 1000];
      const bottom = ([x, y, z]) => [x, -y * .68, z];
      const rows = folds.map(row => row.map(point));
      for (let j = 1; j < rows.length; j++) {
        const u = rows[j - 1], v = rows[j];
        for (let i = 1; i < u.length; i++) {
          const a = u[i - 1], b = v[i - 1], c = v[i], d = u[i];
          triangle(a, b, c, shades[(i + 2 * j) % 5]);
          triangle(a, c, d, shades[(3 * i + j) % 5]);
          quad(bottom(d), bottom(c), bottom(b), bottom(a), 0xc2d6eb);
          if (i === 1) quad(a, bottom(a), bottom(b), b, 0xc2d6eb);
          if (i === u.length - 1) quad(c, bottom(c), bottom(d), d, 0xc2d6eb);
          if (j === 1) quad(d, bottom(d), bottom(a), a, 0xc2d6eb);
          if (j === rows.length - 1) quad(b, bottom(b), bottom(c), c, 0xc2d6eb);
        }
      }
      // Each handle is an open loop with a water-visible centre.
      for (const side of [-1, 1]) {
        const outer = [[248,22,-63],[246,34,-211],[207,38,-264],
          [111,29,-270],[63,42,-222],[58,27,-63]];
        const inner = [[193,22,-63],[191,28,-186],[177,38,-210],
          [141,36,-215],[120,31,-191],[119,29,-63]];
        const handle = ([x, y, z]) => point([side * x, y, z]);
        for (let i = 1; i < outer.length; i++) {
          const a = handle(outer[i - 1]), b = handle(outer[i]);
          const c = handle(inner[i]), d = handle(inner[i - 1]);
          quad(a, b, c, d, i % 2 ? 0xeff7ff : white);
          const below = ([x, y, z]) => [x, y - .023, z];
          quad(a, below(a), below(b), b, 0xc4d6e7);
          quad(c, below(c), below(d), d, 0xc4d6e7);
          quad(below(d), below(c), below(b), below(a), 0xc4d6e7);
        }
      }
    } else {
      throw new TypeError('Unknown litter type: ' + type);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    return geometry;
  }

  window.createLitter = function createLitter(type) {
    if (!models.has(type)) models.set(type, build(type));
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(models.get(type), material);
    mesh.castShadow = true;
    group.name = type;
    group.add(mesh);
    return group;
  };
})();
