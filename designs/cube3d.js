/* Live 3D cube player for the ZBLL trainer.
   Visual system inspired by “The Cube” by Bo Sehovac
   https://codepen.io/bsehovac/pen/EMyWVv
   CodePen public pens are MIT-licensed by default.
   RoundedBoxGeometry after pailhead/three-rounded-box (MIT).
   Three.js (MIT) — https://github.com/mrdoob/three.js/
   Stickerless cubies, start-the-alg orientation, cubelib-matching turn signs.
*/
(function () {

function RoundedBoxGeometry(size, radius, radiusSegments) {

  THREE.BufferGeometry.call(this);

  this.type = 'RoundedBoxGeometry';

  radiusSegments = !isNaN(radiusSegments) ? Math.max(1, Math.floor(radiusSegments)) : 1;

  var width, height, depth;

  width = height = depth = size;
  radius = size * radius;

  radius = Math.min(radius, Math.min(width, Math.min(height, Math.min(depth))) / 2);

  var edgeHalfWidth = width / 2 - radius;
  var edgeHalfHeight = height / 2 - radius;
  var edgeHalfDepth = depth / 2 - radius;

  this.parameters = {
    width: width,
    height: height,
    depth: depth,
    radius: radius,
    radiusSegments: radiusSegments };


  var rs1 = radiusSegments + 1;
  var totalVertexCount = rs1 * radiusSegments + 1 << 3;

  var positions = new THREE.BufferAttribute(new Float32Array(totalVertexCount * 3), 3);
  var normals = new THREE.BufferAttribute(new Float32Array(totalVertexCount * 3), 3);

  var
  cornerVerts = [],
  cornerNormals = [],
  normal = new THREE.Vector3(),
  vertex = new THREE.Vector3(),
  vertexPool = [],
  normalPool = [],
  indices = [];


  var
  lastVertex = rs1 * radiusSegments,
  cornerVertNumber = rs1 * radiusSegments + 1;


  doVertices();
  doFaces();
  doCorners();
  doHeightEdges();
  doWidthEdges();
  doDepthEdges();

  function doVertices() {

    var cornerLayout = [
    new THREE.Vector3(1, 1, 1),
    new THREE.Vector3(1, 1, -1),
    new THREE.Vector3(-1, 1, -1),
    new THREE.Vector3(-1, 1, 1),
    new THREE.Vector3(1, -1, 1),
    new THREE.Vector3(1, -1, -1),
    new THREE.Vector3(-1, -1, -1),
    new THREE.Vector3(-1, -1, 1)];


    for (var j = 0; j < 8; j++) {

      cornerVerts.push([]);
      cornerNormals.push([]);

    }

    var PIhalf = Math.PI / 2;
    var cornerOffset = new THREE.Vector3(edgeHalfWidth, edgeHalfHeight, edgeHalfDepth);

    for (var y = 0; y <= radiusSegments; y++) {

      var v = y / radiusSegments;
      var va = v * PIhalf;
      var cosVa = Math.cos(va);
      var sinVa = Math.sin(va);

      if (y == radiusSegments) {

        vertex.set(0, 1, 0);
        var vert = vertex.clone().multiplyScalar(radius).add(cornerOffset);
        cornerVerts[0].push(vert);
        vertexPool.push(vert);
        var norm = vertex.clone();
        cornerNormals[0].push(norm);
        normalPool.push(norm);
        continue;

      }

      for (var x = 0; x <= radiusSegments; x++) {

        var u = x / radiusSegments;
        var ha = u * PIhalf;
        vertex.x = cosVa * Math.cos(ha);
        vertex.y = sinVa;
        vertex.z = cosVa * Math.sin(ha);

        var vert = vertex.clone().multiplyScalar(radius).add(cornerOffset);
        cornerVerts[0].push(vert);
        vertexPool.push(vert);

        var norm = vertex.clone().normalize();
        cornerNormals[0].push(norm);
        normalPool.push(norm);

      }

    }

    for (var i = 1; i < 8; i++) {

      for (var j = 0; j < cornerVerts[0].length; j++) {

        var vert = cornerVerts[0][j].clone().multiply(cornerLayout[i]);
        cornerVerts[i].push(vert);
        vertexPool.push(vert);

        var norm = cornerNormals[0][j].clone().multiply(cornerLayout[i]);
        cornerNormals[i].push(norm);
        normalPool.push(norm);

      }

    }

  }

  function doCorners() {

    var flips = [
    true,
    false,
    true,
    false,
    false,
    true,
    false,
    true];


    var lastRowOffset = rs1 * (radiusSegments - 1);

    for (var i = 0; i < 8; i++) {

      var cornerOffset = cornerVertNumber * i;

      for (var v = 0; v < radiusSegments - 1; v++) {

        var r1 = v * rs1;
        var r2 = (v + 1) * rs1;

        for (var u = 0; u < radiusSegments; u++) {

          var u1 = u + 1;
          var a = cornerOffset + r1 + u;
          var b = cornerOffset + r1 + u1;
          var c = cornerOffset + r2 + u;
          var d = cornerOffset + r2 + u1;

          if (!flips[i]) {

            indices.push(a);
            indices.push(b);
            indices.push(c);

            indices.push(b);
            indices.push(d);
            indices.push(c);

          } else {

            indices.push(a);
            indices.push(c);
            indices.push(b);

            indices.push(b);
            indices.push(c);
            indices.push(d);

          }

        }

      }

      for (var u = 0; u < radiusSegments; u++) {

        var a = cornerOffset + lastRowOffset + u;
        var b = cornerOffset + lastRowOffset + u + 1;
        var c = cornerOffset + lastVertex;

        if (!flips[i]) {

          indices.push(a);
          indices.push(b);
          indices.push(c);

        } else {

          indices.push(a);
          indices.push(c);
          indices.push(b);

        }

      }

    }

  }

  function doFaces() {

    var a = lastVertex;
    var b = lastVertex + cornerVertNumber;
    var c = lastVertex + cornerVertNumber * 2;
    var d = lastVertex + cornerVertNumber * 3;

    indices.push(a);
    indices.push(b);
    indices.push(c);
    indices.push(a);
    indices.push(c);
    indices.push(d);

    a = lastVertex + cornerVertNumber * 4;
    b = lastVertex + cornerVertNumber * 5;
    c = lastVertex + cornerVertNumber * 6;
    d = lastVertex + cornerVertNumber * 7;

    indices.push(a);
    indices.push(c);
    indices.push(b);
    indices.push(a);
    indices.push(d);
    indices.push(c);

    a = 0;
    b = cornerVertNumber;
    c = cornerVertNumber * 4;
    d = cornerVertNumber * 5;

    indices.push(a);
    indices.push(c);
    indices.push(b);
    indices.push(b);
    indices.push(c);
    indices.push(d);

    a = cornerVertNumber * 2;
    b = cornerVertNumber * 3;
    c = cornerVertNumber * 6;
    d = cornerVertNumber * 7;

    indices.push(a);
    indices.push(c);
    indices.push(b);
    indices.push(b);
    indices.push(c);
    indices.push(d);

    a = radiusSegments;
    b = radiusSegments + cornerVertNumber * 3;
    c = radiusSegments + cornerVertNumber * 4;
    d = radiusSegments + cornerVertNumber * 7;

    indices.push(a);
    indices.push(b);
    indices.push(c);
    indices.push(b);
    indices.push(d);
    indices.push(c);

    a = radiusSegments + cornerVertNumber;
    b = radiusSegments + cornerVertNumber * 2;
    c = radiusSegments + cornerVertNumber * 5;
    d = radiusSegments + cornerVertNumber * 6;

    indices.push(a);
    indices.push(c);
    indices.push(b);
    indices.push(b);
    indices.push(c);
    indices.push(d);

  }

  function doHeightEdges() {

    for (var i = 0; i < 4; i++) {

      var cOffset = i * cornerVertNumber;
      var cRowOffset = 4 * cornerVertNumber + cOffset;
      var needsFlip = i & 1 === 1;

      for (var u = 0; u < radiusSegments; u++) {

        var u1 = u + 1;
        var a = cOffset + u;
        var b = cOffset + u1;
        var c = cRowOffset + u;
        var d = cRowOffset + u1;

        if (!needsFlip) {

          indices.push(a);
          indices.push(b);
          indices.push(c);
          indices.push(b);
          indices.push(d);
          indices.push(c);

        } else {

          indices.push(a);
          indices.push(c);
          indices.push(b);
          indices.push(b);
          indices.push(c);
          indices.push(d);

        }

      }

    }

  }

  function doDepthEdges() {

    var cStarts = [0, 2, 4, 6];
    var cEnds = [1, 3, 5, 7];

    for (var i = 0; i < 4; i++) {

      var cStart = cornerVertNumber * cStarts[i];
      var cEnd = cornerVertNumber * cEnds[i];

      var needsFlip = 1 >= i;

      for (var u = 0; u < radiusSegments; u++) {

        var urs1 = u * rs1;
        var u1rs1 = (u + 1) * rs1;

        var a = cStart + urs1;
        var b = cStart + u1rs1;
        var c = cEnd + urs1;
        var d = cEnd + u1rs1;

        if (needsFlip) {

          indices.push(a);
          indices.push(c);
          indices.push(b);
          indices.push(b);
          indices.push(c);
          indices.push(d);

        } else {

          indices.push(a);
          indices.push(b);
          indices.push(c);
          indices.push(b);
          indices.push(d);
          indices.push(c);

        }

      }

    }

  }

  function doWidthEdges() {

    var end = radiusSegments - 1;

    var cStarts = [0, 1, 4, 5];
    var cEnds = [3, 2, 7, 6];
    var needsFlip = [0, 1, 1, 0];

    for (var i = 0; i < 4; i++) {

      var cStart = cStarts[i] * cornerVertNumber;
      var cEnd = cEnds[i] * cornerVertNumber;

      for (var u = 0; u <= end; u++) {

        var a = cStart + radiusSegments + u * rs1;
        var b = cStart + (u != end ? radiusSegments + (u + 1) * rs1 : cornerVertNumber - 1);

        var c = cEnd + radiusSegments + u * rs1;
        var d = cEnd + (u != end ? radiusSegments + (u + 1) * rs1 : cornerVertNumber - 1);

        if (!needsFlip[i]) {

          indices.push(a);
          indices.push(b);
          indices.push(c);
          indices.push(b);
          indices.push(d);
          indices.push(c);

        } else {

          indices.push(a);
          indices.push(c);
          indices.push(b);
          indices.push(b);
          indices.push(c);
          indices.push(d);

        }

      }

    }

  }

  var index = 0;

  for (var i = 0; i < vertexPool.length; i++) {

    positions.setXYZ(
    index,
    vertexPool[i].x,
    vertexPool[i].y,
    vertexPool[i].z);


    normals.setXYZ(
    index,
    normalPool[i].x,
    normalPool[i].y,
    normalPool[i].z);


    index++;

  }

  this.setIndex(new THREE.BufferAttribute(new Uint16Array(indices), 1));
  this.addAttribute('position', positions);
  this.addAttribute('normal', normals);

}

RoundedBoxGeometry.prototype = Object.create(THREE.BufferGeometry.prototype);
RoundedBoxGeometry.constructor = RoundedBoxGeometry;

function RoundedPlaneGeometry(size, radius, depth) {

  var x, y, width, height;

  x = y = -size / 2;
  width = height = size;
  radius = size * radius;

  const shape = new THREE.Shape();

  shape.moveTo(x, y + radius);
  shape.lineTo(x, y + height - radius);
  shape.quadraticCurveTo(x, y + height, x + radius, y + height);
  shape.lineTo(x + width - radius, y + height);
  shape.quadraticCurveTo(x + width, y + height, x + width, y + height - radius);
  shape.lineTo(x + width, y + radius);
  shape.quadraticCurveTo(x + width, y, x + width - radius, y);
  shape.lineTo(x + radius, y);
  shape.quadraticCurveTo(x, y, x, y + radius);

  const geometry = new THREE.ExtrudeBufferGeometry(
  shape,
  { depth: depth, bevelEnabled: false, curveSegments: 3 });


  return geometry;

}

  const REDUCE = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const EASE_IO = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const QTURN = 600, HTURN = 800;

  /* Clockwise face turns = −n * 90° around the face's outward axis (cubelib). */
  const LAYERS = {
    R: { axis: 'x', pick: p => p >  0.2,  sign: -1 },
    L: { axis: 'x', pick: p => p < -0.2,  sign:  1 },
    U: { axis: 'y', pick: p => p >  0.2,  sign: -1 },
    D: { axis: 'y', pick: p => p < -0.2,  sign:  1 },
    F: { axis: 'z', pick: p => p >  0.2,  sign: -1 },
    B: { axis: 'z', pick: p => p < -0.2,  sign:  1 },
    r: { axis: 'x', pick: p => p > -0.15, sign: -1 },
    l: { axis: 'x', pick: p => p <  0.15, sign:  1 },
    u: { axis: 'y', pick: p => p > -0.15, sign: -1 },
    d: { axis: 'y', pick: p => p <  0.15, sign:  1 },
    f: { axis: 'z', pick: p => p > -0.15, sign: -1 },
    b: { axis: 'z', pick: p => p <  0.15, sign:  1 },
    M: { axis: 'x', pick: p => Math.abs(p) < 0.2, sign:  1 },
    E: { axis: 'y', pick: p => Math.abs(p) < 0.2, sign:  1 },
    S: { axis: 'z', pick: p => Math.abs(p) < 0.2, sign: -1 },
    x: { axis: 'x', pick: () => true, sign: -1 },
    y: { axis: 'y', pick: () => true, sign: -1 },
    z: { axis: 'z', pick: () => true, sign: -1 }
  };
  const PRE_ROTS = [
    '', 'y', 'y2', "y'",
    'x', 'x y', 'x y2', "x y'",
    'x2', 'x2 y', 'x2 y2', "x2 y'",
    "x'", "x' y", "x' y2", "x' y'",
    'z', 'z y', 'z y2', "z y'",
    "z'", "z' y", "z' y2", "z' y'"
  ];
  const COLOR_OF = { U: 'y', D: 'w', F: 'g', B: 'b', R: 'o', L: 'r' };
  const HINT = {
    D: { x: 0.46, y: 0 }, d: { x: 0.46, y: 0 }, E: { x: 0.34, y: 0 },
    B: { x: 0.14, y: 0.64 }, b: { x: 0.14, y: 0.64 },
    L: { x: 0.12, y: 0.5 }, l: { x: 0.12, y: 0.5 }, M: { x: 0.1, y: 0.36 },
    F: { x: 0.18, y: -0.06 }, f: { x: 0.18, y: -0.06 }, S: { x: 0.12, y: 0 }
  };

  function parseMove(t) {
    const m = String(t).match(/^([RLUDFBrludfbMESxyz])(2?)(')?$/);
    if (!m) return null;
    let n = m[2] ? 2 : 1;
    if (m[3]) n = (4 - n) % 4;
    return { f: m[1], n, tok: t };
  }
  function movesOf(alg) {
    return String(alg || '').split(/\s+/).filter(Boolean).map(parseMove).filter(Boolean);
  }
  function hexInt(h) {
    return parseInt(String(h).replace('#', ''), 16);
  }

  let currentPal = { y: '#FFE600', w: '#FFFFFF', r: '#E0202A', o: '#FF7A00', b: '#0060E8', g: '#00B844' };

  function stickerHexes() {
    const P = currentPal;
    return {
      U: hexInt(P.y), D: hexInt(P.w),
      F: hexInt(P.g), B: hexInt(P.b),
      R: hexInt(P.o), L: hexInt(P.r),
      P: 0xececec
    };
  }

  function makeWorld(host) {
    const scene = new THREE.Scene();
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);
    const camera = new THREE.PerspectiveCamera(10, 1, 0.1, 100);
    const lights = new THREE.Object3D();
    lights.add(new THREE.AmbientLight(0xffffff, 0.92));
    const key = new THREE.DirectionalLight(0xffffff, 0.26);
    const fill = new THREE.DirectionalLight(0xffffff, 0.06);
    key.position.set(1.5, 5, 3);
    fill.position.set(-1.5, -5, -3);
    lights.add(key, fill);
    scene.add(lights);

    const holder = new THREE.Object3D();
    const rig = new THREE.Object3D();
    const object = new THREE.Object3D();
    holder.add(rig);
    rig.add(object);
    scene.add(holder);

    const stage = { width: 1.85, height: 2.05 };
    function resize() {
      const w = host.clientWidth || 390, h = host.clientHeight || 400;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const fov = 10;
      camera.fov = fov;
      const aspect = stage.width / stage.height;
      const fovRad = fov * THREE.Math.DEG2RAD;
      let d = aspect < camera.aspect
        ? stage.height / 2 / Math.tan(fovRad / 2)
        : stage.width / camera.aspect / (2 * Math.tan(fovRad / 2));
      d *= 0.5;
      /* Higher elevation (more U, top slants toward the viewer);
         more frontal F, foreshortened R — easier to read side bars. */
      camera.position.set(d * 0.50, d * 1.64, d * 1.12);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
    }
    return { scene, renderer, camera, holder, rig, object, resize, host };
  }

  function faceColorMap(x, y, z) {
    return {
      xNeg: x === 0 ? 'L' : 'P',
      xPos: x === 2 ? 'R' : 'P',
      yNeg: y === 0 ? 'D' : 'P',
      yPos: y === 2 ? 'U' : 'P',
      zNeg: z === 0 ? 'B' : 'P',
      zPos: z === 2 ? 'F' : 'P'
    };
  }

  function paintGeometry(geo, map, colors) {
    const nrm = geo.attributes.normal;
    let col = geo.attributes.color;
    if (!col || col.count !== nrm.count) {
      col = new THREE.BufferAttribute(new Float32Array(nrm.count * 3), 3);
      if (geo.setAttribute) geo.setAttribute('color', col);
      else geo.addAttribute('color', col);
    }
    const c = new THREE.Color();
    for (let i = 0; i < nrm.count; i++) {
      const nx = nrm.getX(i), ny = nrm.getY(i), nz = nrm.getZ(i);
      const cand = [
        { w: Math.abs(nx), key: nx >= 0 ? map.xPos : map.xNeg },
        { w: Math.abs(ny), key: ny >= 0 ? map.yPos : map.yNeg },
        { w: Math.abs(nz), key: nz >= 0 ? map.zPos : map.zNeg }
      ];
      /* Wrap sticker color around rounded rims so interior plastic
         never shows as a seam on an exposed face. */
      const stickers = cand.filter(k => k.key !== 'P' && k.w > 0.02);
      let key;
      if (stickers.length) {
        stickers.sort((a, b) => b.w - a.w);
        key = stickers[0].key;
      } else {
        cand.sort((a, b) => b.w - a.w);
        key = cand[0].key;
      }
      c.setHex(colors[key]);
      col.setXYZ(i, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
  }

  function buildPieces(object) {
    const colors = stickerHexes();
    /* Solid stickerless cubies: each piece is a fully colored rounded box.
       Faces go to the edges (no dark plastic, no seams). Bodies slightly
       overlap so you cannot see inside. Interior sides are a light plastic. */
    const pitch = 1 / 3;
    /* Small real-stickerless rounding + enough overlap that rounded
       corners still close, so no background shows between cubies. */
    const pieceSize = pitch * 1.01;
    const proto = new RoundedBoxGeometry(pieceSize, 0.08, 4);
    const vcFlag = (typeof THREE.VertexColors === 'number') ? THREE.VertexColors : true;
    const faces = [
      { name: 'L', pos: [-1, 0, 0], rot: [0, -Math.PI / 2, 0] },
      { name: 'R', pos: [ 1, 0, 0], rot: [0,  Math.PI / 2, 0] },
      { name: 'D', pos: [0, -1, 0], rot: [ Math.PI / 2, 0, 0] },
      { name: 'U', pos: [0,  1, 0], rot: [-Math.PI / 2, 0, 0] },
      { name: 'B', pos: [0, 0, -1], rot: [0, Math.PI, 0] },
      { name: 'F', pos: [0, 0,  1], rot: [0, 0, 0] }
    ];
    const pieces = [];
    const first = -1;
    for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) {
      const piece = new THREE.Object3D();
      const px = first + x, py = first + y, pz = first + z;
      piece.position.set(px / 3, py / 3, pz / 3);
      const cmap = faceColorMap(x, y, z);
      const geo = proto.clone();
      paintGeometry(geo, cmap, colors);
      const mat = new THREE.MeshLambertMaterial({ vertexColors: vcFlag });
      const cube = new THREE.Mesh(geo, mat);
      piece.add(cube);
      const exposed = [];
      if (x === 0) exposed.push(faces[0]);
      if (x === 2) exposed.push(faces[1]);
      if (y === 0) exposed.push(faces[2]);
      if (y === 2) exposed.push(faces[3]);
      if (z === 0) exposed.push(faces[4]);
      if (z === 2) exposed.push(faces[5]);
      exposed.forEach(f => {
        const marker = new THREE.Object3D();
        marker.name = f.name;
        marker.rotation.set(f.rot[0], f.rot[1], f.rot[2]);
        piece.add(marker);
      });
      piece.userData.home = piece.position.clone();
      piece.userData.body = cube;
      piece.userData.cmap = cmap;
      object.add(piece);
      pieces.push(piece);
    }
    return pieces;
  }

  function paintPieces(pieces) {
    const colors = stickerHexes();
    pieces.forEach(p => {
      if (p.userData.body && p.userData.cmap) paintGeometry(p.userData.body.geometry, p.userData.cmap, colors);
    });
  }

  function axisVec(axis) {
    return new THREE.Vector3(axis === 'x' ? 1 : 0, axis === 'y' ? 1 : 0, axis === 'z' ? 1 : 0);
  }
  function layerOf(pieces, spec) {
    return pieces.filter(p => spec.pick(p.position[{ x: 'x', y: 'y', z: 'z' }[spec.axis]]));
  }
  function applyDelta(pieces, spec, delta) {
    const v = axisVec(spec.axis);
    layerOf(pieces, spec).forEach(p => {
      p.position.applyAxisAngle(v, delta);
      p.rotateOnWorldAxis(v, delta);
    });
  }
  function snapPieces(pieces) {
    const q = 1 / 3;
    pieces.forEach(p => {
      p.position.x = Math.round(p.position.x / q) * q;
      p.position.y = Math.round(p.position.y / q) * q;
      p.position.z = Math.round(p.position.z / q) * q;
    });
  }
  function slot(a) { return a < -0.15 ? 0 : a > 0.15 ? 2 : 1; }
  function extractNet(pieces) {
    const net = {};
    for (const f of 'UDFBRL') net[f] = [['?', '?', '?'], ['?', '?', '?'], ['?', '?', '?']];
    pieces.forEach(p => {
      p.children.forEach(ch => {
        const col = COLOR_OF[ch.name];
        if (!col) return;
        const n = new THREE.Vector3(0, 0, 1);
        n.applyQuaternion(ch.quaternion);
        n.applyQuaternion(p.quaternion);
        const sx = slot(p.position.x), sy = slot(p.position.y), sz = slot(p.position.z);
        if (n.y > 0.5) net.U[sz][sx] = col;
        else if (n.y < -0.5) net.D[2 - sz][sx] = col;
        else if (n.z > 0.5) net.F[2 - sy][sx] = col;
        else if (n.z < -0.5) net.B[2 - sy][sx] = col;
        else if (n.x > 0.5) net.R[2 - sy][sz] = col;
        else if (n.x < -0.5) net.L[2 - sy][sz] = col;
      });
    });
    return net;
  }
  function extractView(pieces) {
    const net = extractNet(pieces);
    return {
      U: net.U.map(row => row.slice()),
      F: [net.F[0][0], net.F[0][1], net.F[0][2]],
      R: [net.R[0][0], net.R[0][1], net.R[0][2]],
      L: [net.L[0][0], net.L[0][1], net.L[0][2]],
      B: [net.B[0][0], net.B[0][1], net.B[0][2]]
    };
  }
  function viewsEqual(a, b) {
    if (!a || !b) return false;
    const uOk = a.U.every((row, i) => row.every((s, j) => s === b.U[i][j]));
    return uOk && 'FRLB'.split('').every(f => a[f] && b[f] && a[f].every((s, i) => s === b[f][i]));
  }
  function isSolvedNet(net) {
    const seen = [];
    for (const f of 'UDFBRL') {
      const c = net[f][1][1];
      if (!c || c === '?' || net[f].some(row => row.some(s => s !== c))) return false;
      seen.push(c);
    }
    return new Set(seen).size === 6;
  }
  function f2lOkNet(net) {
    const d = net.D[1][1];
    if (!d || d === '?' || net.D.some(row => row.some(s => s !== d))) return false;
    for (const f of 'FRLB') {
      const c = net[f][1][1];
      if (!c || c === '?') return false;
      for (let r = 1; r < 3; r++)
        for (let k = 0; k < 3; k++)
          if (net[f][r][k] !== c) return false;
    }
    return true;
  }
  function readState(pieces) {
    const net = extractNet(pieces);
    const view = extractView(pieces);
    const U = view.U;
    const uc = U[1][1];
    return {
      view, net,
      solved: isSolvedNet(net),
      f2l: f2lOkNet(net),
      uAll: !!uc && U.every(row => row.every(s => s === uc)),
      uEdges: !!uc && [U[0][1], U[1][0], U[1][2], U[2][1]].every(s => s === uc),
      uCorners: [U[0][0], U[0][2], U[2][0], U[2][2]],
      uCenter: uc
    };
  }

  function tween(duration, ease, onUpdate) {
    return new Promise(resolve => {
      if (duration <= 0 || REDUCE) { onUpdate(1); resolve(); return; }
      const t0 = performance.now();
      function frame(now) {
        const p = Math.min(1, (now - t0) / duration);
        onUpdate(ease(p));
        if (p < 1) requestAnimationFrame(frame);
        else resolve();
      }
      requestAnimationFrame(frame);
    });
  }

  function createPlayer(host, opts) {
    opts = opts || {};
    const world = makeWorld(host);
    const pieces = buildPieces(world.object);
    world.resize();
    let raf = 0, dirty = true, playing = false, disposed = false, going = false;
    let step = 0, queue = [], caseRef = null, wantStep = null, stopPlay = false;
    const hint = { x: 0, y: 0 };
    const hintTarget = { x: 0, y: 0 };

    function render() {
      if (disposed) return;
      const rig = world.rig;
      rig.rotation.x += (hint.x - rig.rotation.x) * 0.12;
      rig.rotation.y += (hint.y - rig.rotation.y) * 0.12;
      if (Math.abs(hint.x - rig.rotation.x) > 0.0005 || Math.abs(hint.y - rig.rotation.y) > 0.0005) dirty = true;
      if (dirty) {
        world.renderer.render(world.scene, world.camera);
        dirty = false;
      }
      raf = requestAnimationFrame(render);
    }
    raf = requestAnimationFrame(render);
    function kick() { dirty = true; }

    function setHintFor(face, hold) {
      const h = HINT[face] || { x: 0, y: 0 };
      hintTarget.x = h.x; hintTarget.y = h.y;
      hint.x = h.x; hint.y = h.y;
      kick();
      if (!hold) {
        clearTimeout(setHintFor._t);
        setHintFor._t = setTimeout(() => {
          hint.x = 0; hint.y = 0;
          kick();
        }, (face && HINT[face]) ? 720 : 80);
      }
    }

    async function turn(mv, duration) {
      const spec = LAYERS[mv.f];
      if (!spec || !mv.n) return;
      const angle = spec.sign * mv.n * Math.PI / 2;
      const dur = duration == null ? (mv.n === 2 ? HTURN : QTURN) : duration;
      if (duration !== 0) setHintFor(mv.f);
      let last = 0;
      playing = true;
      await tween(REDUCE ? 0 : dur, EASE_IO, v => {
        applyDelta(pieces, spec, angle * (v - last));
        last = v;
        kick();
      });
      snapPieces(pieces);
      playing = false;
      kick();
    }

    async function applyAlg(list, animated, onStep) {
      for (let i = 0; i < list.length; i++) {
        if (onStep) onStep(i);
        await turn(list[i], animated ? undefined : 0);
      }
      if (onStep) onStep(list.length);
    }

    function rebuildPieces() {
      while (world.object.children.length) world.object.remove(world.object.children[0]);
      pieces.length = 0;
      buildPieces(world.object).forEach(p => pieces.push(p));
    }
    async function applyFromSolved(pre, setup) {
      rebuildPieces();
      if (pre) await applyAlg(movesOf(pre), false);
      if (setup) await applyAlg(movesOf(setup), false);
      snapPieces(pieces);
    }
    async function load(c, o) {
      o = o || {};
      caseRef = c;
      let aligned = false;
      const setup = c && c.setup;
      const want = c && c.view;
      if (want) {
        for (let i = 0; i < PRE_ROTS.length; i++) {
          await applyFromSolved(PRE_ROTS[i], setup);
          if (viewsEqual(extractView(pieces), want)) { aligned = true; break; }
        }
      }
      if (!aligned) await applyFromSolved('', setup);
      queue = movesOf(c && c.alg);
      step = 0;
      wantStep = null;
      kick();
      if (o.onLoad) o.onLoad();
    }

    async function play(onStep) {
      if (!queue.length) return;
      if (step >= queue.length) {
        await load(caseRef);
        if (onStep) onStep(0);
      }
      stopPlay = false;
      playing = true;
      while (step < queue.length) {
        if (stopPlay) break;
        if (onStep) onStep(step);
        await turn(queue[step]);
        step++;
        if (onStep) onStep(step);
      }
      playing = false;
      if (onStep) onStep(step);
    }

    async function playInstant() {
      await applyAlg(queue.slice(step), false);
      step = queue.length;
      kick();
    }

    async function goToMove(target, animated, onStep) {
      target = Math.max(0, Math.min(queue.length, target | 0));
      wantStep = target;
      if (going) return;
      going = true;
      stopPlay = true;
      while (wantStep != null && wantStep !== step) {
        const t = wantStep;
        wantStep = null;
        const live = animated !== false && !REDUCE;
        if (t > step) {
          while (step < t) {
            if (wantStep != null) break;
            if (onStep) onStep(step);
            await turn(queue[step], live ? undefined : 0);
            step++;
            if (onStep) onStep(step);
          }
        } else {
          while (step > t) {
            if (wantStep != null) break;
            step--;
            const mv = queue[step];
            if (onStep) onStep(step);
            await turn({ f: mv.f, n: (4 - mv.n) % 4 }, live ? undefined : 0);
            if (onStep) onStep(step);
          }
        }
      }
      going = false;
      playing = false;
      stopPlay = false;
      if (onStep) onStep(step);
    }

    async function stepBy(dir, onStep) {
      if (dir > 0) return goToMove(step + 1, true, onStep);
      return goToMove(step - 1, true, onStep);
    }

    async function reset() {
      stopPlay = true;
      wantStep = null;
      await load(caseRef);
      stopPlay = false;
    }

    function recenter() {
      world.holder.rotation.set(0, 0, 0);
      hint.x = hint.y = 0;
      hintTarget.x = hintTarget.y = 0;
      world.rig.rotation.set(0, 0, 0);
      kick();
    }

    /* orbit + double-tap recenter */
    let drag = null, lastTap = 0;
    const el = world.renderer.domElement;
    el.addEventListener('pointerdown', e => {
      if (e.button != null && e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, moved: false };
      el.setPointerCapture?.(e.pointerId);
    });
    el.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      drag.x = e.clientX; drag.y = e.clientY;
      world.holder.rotation.y += dx * 0.008;
      world.holder.rotation.x += dy * 0.008;
      kick();
    });
    function endDrag(e) {
      if (!drag) return;
      const moved = drag.moved;
      drag = null;
      if (!moved) {
        const now = performance.now();
        if (now - lastTap < 320) { recenter(); lastTap = 0; }
        else lastTap = now;
      }
    }
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);

    const onResize = () => { world.resize(); kick(); };
    window.addEventListener('resize', onResize);

    function setPalette(pal) {
      if (pal) currentPal = Object.assign({}, currentPal, pal);
      paintPieces(pieces);
      kick();
    }

    function dispose() {
      disposed = true;
      stopPlay = true;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      try {
        world.renderer.dispose();
        world.renderer.forceContextLoss && world.renderer.forceContextLoss();
        if (world.renderer.domElement && world.renderer.domElement.parentNode)
          world.renderer.domElement.parentNode.removeChild(world.renderer.domElement);
      } catch (e) {}
    }

    return {
      world, pieces, load, play, playInstant, goToMove, stepBy, reset, recenter, dispose, setPalette, kick,
      inspect: () => readState(pieces),
      get step() { return step; },
      get total() { return queue.length; },
      get playing() { return playing || going; },
      set stopPlay(v) { stopPlay = !!v; },
      get stopPlay() { return stopPlay; }
    };
  }

  async function verifyCases(cases) {
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-9999px;top:0;width:80px;height:80px;opacity:0;pointer-events:none;';
    document.body.appendChild(host);
    const player = createPlayer(host, {});
    const rows = [];
    for (let i = 0; i < cases.length; i++) {
      const c = cases[i];
      await player.load(c);
      const at0 = player.inspect();
      const ev = c.view;
      const viewMatch = viewsEqual(at0.view, ev);
      const sidesMatch = !!(ev && 'FRLB'.split('').every(f => at0.view[f] && ev[f] && at0.view[f].every((s, j) => s === ev[f][j])));
      const cornersMatch = !!(ev && at0.view.U[0][0] === ev.U[0][0] && at0.view.U[0][2] === ev.U[0][2] && at0.view.U[2][0] === ev.U[2][0] && at0.view.U[2][2] === ev.U[2][2]);
      await player.playInstant();
      const after = player.inspect();
      rows.push({
        id: c.id, viewMatch, sidesMatch, cornersMatch,
        uSameSpot: viewMatch, uAll: at0.uAll, uEdges: at0.uEdges,
        f2l: at0.f2l, solved: after.solved,
        view: at0.view, expected: ev
      });
    }
    player.dispose();
    if (host.parentNode) host.parentNode.removeChild(host);
    const pass = rows.filter(r => r.viewMatch && r.sidesMatch && r.cornersMatch && r.solved);
    const fail = rows.filter(r => !(r.viewMatch && r.sidesMatch && r.cornersMatch && r.solved));
    return {
      total: rows.length,
      pass: pass.length,
      fail: fail.length,
      viewMatch: rows.filter(r => r.viewMatch).length,
      sidesMatch: rows.filter(r => r.sidesMatch).length,
      cornersMatch: rows.filter(r => r.cornersMatch).length,
      uAll: rows.filter(r => r.uAll).length,
      uEdges: rows.filter(r => r.uEdges).length,
      f2l: rows.filter(r => r.f2l).length,
      solved: rows.filter(r => r.solved).length,
      failures: fail.slice(0, 20).map(r => ({ id: r.id, viewMatch: r.viewMatch, sidesMatch: r.sidesMatch, cornersMatch: r.cornersMatch, solved: r.solved, view: r.view, expected: r.expected })),
      rows
    };
  }

  window.Cube3D = { create: createPlayer, verify: verifyCases, setDefaultPalette(p){ currentPal = Object.assign({}, currentPal, p); } };
})();
