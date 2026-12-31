/* The circuit board at the top of the page, rendered in 3D with three.js.
   The projects and internships are ordinary links in the page. This file builds a board
   with a part for each one, prints its name on it, and keeps the real link on top of it,
   so the mouse, the keyboard and screen readers all use the same links. */
{
  const board = $(".board");
  const lens = $(".lens");
  const links = $$(".part", board);

  /* ---------- Loading ---------- */
  const showStill = () => {
    board.classList.remove("loading", "live");
    board.classList.add("still");
  };
  const load = (src) => new Promise((resolve, reject) => {
    const script = document.createElement("script");
    Object.assign(script, { src, onload: resolve, onerror: reject });
    document.head.append(script);
  });
  board.classList.remove("still");
  board.classList.add("loading");
  Promise.all([
    load("assets/vendor/three.min.js"),
    document.fonts.load('700 40px "Barlow Semi Condensed"'),
    document.fonts.load('400 40px "Barlow"'),
    document.fonts.load('600 40px "Barlow"'),
  ]).then(() => start(window.THREE)).catch(showStill);

  /* ---------- Where everything goes ----------
     Units are arbitrary: a project chip is about 3 wide. x is right, y is up the board. */
  const LAYOUTS = {
    wide: {
      width: 12.6, height: 10.7, tilt: -0.5, turn: 0.1,
      chip: [3.35, 1.8], can: [2.75, 1.3], lens: [0, 0.9],
      spots: { countersign: [-4, 3.3], relieflink: [4, 3.3], migration: [-4, -1.5], dashcam: [4, -1.5], noviga: [-1.75, -4.15], rapidise: [1.75, -4.15] },
      tall: [[-5.45, 0.9], [-4.55, 0.9]], coils: [[-3.75, 0.9]],
      small: [[3.75, 0.9, "Python"], [4.75, 0.9, "React"], [5.65, 0.9, "C++"]],
      crystals: [[0, 3.05]], leds: [[-0.75, 3.8], [0, 3.8], [0.75, 3.8]], header: [-4.75, -4.2], usb: [4.6, -5], name: [0, 4.65, 0.44],
    },
    narrow: {
      width: 7, height: 11.8, tilt: -0.42, turn: 0.045,
      chip: [3.05, 1.7], can: [2.8, 1.3], lens: [0, 1.3],
      spots: { countersign: [-1.72, 3.95], relieflink: [1.72, 3.95], migration: [-1.72, -1.4], dashcam: [1.72, -1.4], noviga: [-1.72, -4.2], rapidise: [1.72, -4.2] },
      tall: [[-2.75, 1.75], [-2.75, 0.85]], coils: [[-1.75, 1.3]],
      small: [[1.8, 1.3, ""]], crystals: [[2.75, 1.75]], leds: [[2.75, 1], [2.75, 0.65]], name: [0, -5.45, 0.34],
    },
  };
  const NAMES = {
    countersign: ["Countersign"], relieflink: ["ReliefLink"], migration: ["Zero-Downtime", "Migration"],
    dashcam: ["Dashcam Tester"], noviga: ["Noviga"], rapidise: ["Rapidise"],
  };

  // The same "random" board every time
  const randomFrom = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // Leave a pin straight, turn 45 degrees, then run straight to the target
  const route = (sx, sy, ex, ey, stub) => {
    const up = Math.sign(ey - sy);
    const side = Math.sign(ex - sx) || 1;
    const across = Math.abs(ex - sx);
    const along = Math.max(0, Math.abs(ey - sy) - stub);
    const slant = Math.min(across, along);
    const turn = sy + up * stub;
    return [[sx, sy], [sx, turn], [sx + side * slant, turn + up * slant], [ex, ey]];
  };

  const start = (THREE) => {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute("aria-hidden", "true");
    board.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(24, 1, 1, 100);
    const SHARP = renderer.capabilities.getMaxAnisotropy();

    /* ---------- A photo studio for the metal to reflect ---------- */
    {
      const studio = new THREE.Scene();
      const panel = (color, power, w, h, x, y, z) => {
        const light = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
        light.position.set(x, y, z);
        light.lookAt(0, 0, 0);
        studio.add(light);
      };
      studio.add(new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), new THREE.MeshBasicMaterial({ color: "#17151a", side: THREE.BackSide })));
      panel("#fffaf2", 5.5, 16, 5, -5, 16, 7);
      panel("#ffffff", 7, 3, 16, 14, 5, 7);
      panel("#fbf6ee", 4.5, 3, 14, -15, 0, 6);
      panel("#dfe4ff", 2.2, 18, 3, 0, -13, 9);
      panel("#ffffff", 1.1, 5, 5, 4, 3, 18);
      const maker = new THREE.PMREMGenerator(renderer);
      scene.environment = maker.fromScene(studio, 0.025).texture;
      maker.dispose();
    }
    const key = new THREE.DirectionalLight("#fff8ee", 3);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.015;
    key.shadow.radius = 4;
    scene.add(key, key.target);
    const rim = new THREE.DirectionalLight("#cfd6ff", 0.7);
    rim.position.set(6, 9, 3);
    scene.add(rim);

    /* ---------- Materials ---------- */
    const materials = [];
    const make = (options, Type = THREE.MeshStandardMaterial) => {
      const material = new Type(options);
      material.userData.shine = options.envMapIntensity ?? 1;
      materials.push(material);
      return material;
    };
    const canvasOf = (width, height) => Object.assign(document.createElement("canvas"), { width, height });
    const textureOf = (canvas, colour = false) => {
      const texture = new THREE.CanvasTexture(canvas);
      if (colour) texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = SHARP;
      return texture;
    };
    // Fine grain, so plastic doesn't look like glass
    const grain = (() => {
      const canvas = canvasOf(256, 256);
      const context = canvas.getContext("2d");
      const image = context.createImageData(256, 256);
      const random = randomFrom(7);
      for (let i = 0; i < image.data.length; i += 4) {
        image.data[i] = image.data[i + 1] = image.data[i + 2] = 110 + random() * 90;
        image.data[i + 3] = 255;
      }
      context.putImageData(image, 0, 0);
      const texture = textureOf(canvas);
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(1.4, 1.4);
      return texture;
    })();
    const epoxy = make({ color: "#121113", roughness: 0.5, bumpMap: grain, bumpScale: 0.35, envMapIntensity: 0.62 });
    const tin = make({ color: "#dcdddc", metalness: 1, roughness: 0.27 });
    const nickel = make({ color: "#cfd0d0", metalness: 1, roughness: 0.34, bumpMap: grain, bumpScale: 0.08, envMapIntensity: 1.15 });
    const anodised = make({ color: "#17161a", metalness: 0.7, roughness: 0.34 });
    const plastic = make({ color: "#0b0b0d", roughness: 0.46, bumpMap: grain, bumpScale: 0.25, envMapIntensity: 0.7 });
    const ceramic = make({ color: "#ffffff", roughness: 0.55 });
    const aluminium = make({ color: "#dcdad6", metalness: 1, roughness: 0.3 });
    const fibre = make({ color: "#8f8a55", roughness: 0.8 });
    const ledMaterial = make({ color: "#f4fff6", roughness: 0.35, emissive: "#8dffa8", emissiveIntensity: 1 });

    /* ---------- Shapes ---------- */
    const roundedShape = (w, h, r) => {
      const [x, y] = [w / 2, h / 2];
      const shape = new THREE.Shape();
      shape.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0)
        .lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2)
        .lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI)
        .lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
      return shape;
    };
    // A block with softened edges. Real edges always catch a little light.
    const block = (w, h, d, r = 0.05, bevel = 0.035) => new THREE.ExtrudeGeometry(roundedShape(w - bevel * 2, h - bevel * 2, r), {
      depth: d - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 6,
    }).translate(0, 0, bevel);
    const mesh = (geometry, material, x = 0, y = 0, z = 0) => {
      const item = new THREE.Mesh(geometry, material);
      item.position.set(x, y, z);
      item.castShadow = item.receiveShadow = true;
      return item;
    };
    const tube = (points, material, segments = 72) => mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments).rotateX(Math.PI / 2), material);
    const many = (geometry, material, places, colours) => {
      const group = new THREE.InstancedMesh(geometry, material, places.length);
      group.castShadow = group.receiveShadow = true;
      const matrix = new THREE.Matrix4();
      places.forEach(({ x, y, z = 0, turn = 0, flip = false }, i) => {
        matrix.makeRotationZ(turn + (flip ? Math.PI : 0)).setPosition(x, y, z);
        group.setMatrixAt(i, matrix);
        if (colours) group.setColorAt(i, new THREE.Color(colours[i]));
      });
      return group;
    };
    // A chip's leg seen from the side: out of the body, down, and flat on the board
    const legShape = (() => {
      const shape = new THREE.Shape();
      const outline = [[0, 0.2], [0.09, 0.2], [0.13, 0.17], [0.17, 0.06], [0.2, 0.045], [0.32, 0.045], [0.32, 0], [0.18, 0], [0.13, 0.03], [0.09, 0.14], [0.07, 0.155], [0, 0.155]];
      outline.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
      return new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false }).translate(0, 0, -0.06).rotateX(Math.PI / 2).rotateZ(Math.PI / 2);
    })();
    const PITCH = 0.25;
    const legsAcross = (width) => {
      const count = Math.floor((width - 0.35) / PITCH);
      return Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * PITCH);
    };

    /* ---------- Printing ---------- */
    const print = (width, height, draw, options) => {
      const scale = 300;
      const canvas = canvasOf(Math.round(width * scale), Math.round(height * scale));
      const context = canvas.getContext("2d");
      context.scale(scale, scale);
      context.textBaseline = "alphabetic";
      draw(context);
      const item = new THREE.Mesh(new THREE.PlaneGeometry(width, height), make({ map: textureOf(canvas, true), transparent: true, polygonOffset: true, polygonOffsetFactor: -2, ...options }));
      item.receiveShadow = true;
      return item;
    };
    const label = (id, width, height, ink, narrow) => (context) => {
      const lines = NAMES[id];
      const note = $(`#part-${id} .part-note`).textContent;
      const pad = 0.2;
      const room = width - pad * 2;
      let size = narrow ? 0.54 : 0.56;
      const fit = () => { context.font = `700 ${size}px "Barlow Semi Condensed"`; return Math.max(...lines.map((line) => context.measureText(line).width)) <= room; };
      while (!fit()) size -= 0.01;
      const small = narrow ? 0.335 : 0.3;
      const total = lines.length * size * 0.95 + small * 1.1;
      let y = (height - total) / 2 + size * 0.78;
      context.fillStyle = ink;
      for (const line of lines) {
        context.fillText(line, pad, y);
        y += size * 0.95;
      }
      context.font = `400 ${small}px "Barlow"`;
      context.globalAlpha = 0.86;
      context.fillText(note, pad, y - size * 0.95 + small * 1.22);
    };

    /* ---------- Building one board ---------- */
    let world, layout, parts, iris, eye, boardTop, small, narrowNow;
    const clock = { value: 0 };
    const boosts = { value: new Array(6).fill(0) };
    const signalPower = { value: 1 };

    const build = (narrow) => {
      if (world) {
        scene.remove(world);
        world.traverse((item) => {
          item.geometry?.dispose();
          for (const material of [item.material].flat()) for (const name of ["map", "roughnessMap", "bumpMap"]) {
            if (material?.[name] && material[name] !== grain) material[name].dispose();
          }
        });
      }
      layout = LAYOUTS[narrow ? "narrow" : "wide"];
      const { width: W, height: H } = layout;
      const [lensX, lensY] = layout.lens;
      const random = randomFrom(narrow ? 21 : 5);
      world = new THREE.Group();
      parts = [];
      small = [];

      /* What takes up room, on a fine grid */
      const CELL = 0.11;
      const columns = Math.floor(W / CELL);
      const rows = Math.floor(H / CELL);
      const taken = new Uint8Array(columns * rows);
      const cell = (x, y) => [Math.round((x + W / 2) / CELL), Math.round((y + H / 2) / CELL)];
      const inside = (c, r) => c > 2 && r > 2 && c < columns - 3 && r < rows - 3;
      const area = (x, y, w, h, use) => {
        const [c0, r0] = cell(x - w / 2, y - h / 2);
        const [c1, r1] = cell(x + w / 2, y + h / 2);
        for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (use(c, r) === false) return false;
        return true;
      };
      const take = (x, y, w, h) => area(x, y, w, h, (c, r) => { if (r >= 0 && c >= 0 && r < rows && c < columns) taken[r * columns + c] = 1; });
      const free = (x, y, w, h) => area(x, y, w, h, (c, r) => inside(c, r) && !taken[r * columns + c]);

      const pads = []; // [x, y, w, h] in bare solder
      const shades = [[lensX, lensY, 2.15, 2.15]]; // soft shade where a part meets the board
      const buses = [];
      const [chipW, chipH] = layout.chip;
      const [canW, canH] = layout.can;

      links.forEach((link, index) => {
        const id = link.id.slice(5);
        const [x, y] = layout.spots[id];
        const isCan = id === "noviga" || id === "rapidise";
        const [w, h] = isCan ? [canW, canH] : [chipW, chipH];
        const group = new THREE.Group();
        group.position.set(x, y, 0);
        const height = isCan ? 0.34 : 0.4;
        if (isCan) {
          // A metal shield can, folded over the edge and soldered down
          group.add(mesh(block(w, h, height, 0.1, 0.05), nickel));
          group.add(mesh(block(w + 0.1, h + 0.1, 0.07, 0.12, 0.02), tin));
          pads.push([x, y, w + 0.3, h + 0.3]);
        } else {
          group.add(mesh(block(w, h, height - 0.06, 0.05, 0.05), epoxy, 0, 0, 0.06));
          const legs = legsAcross(w);
          group.add(many(legShape, tin, legs.flatMap((lx) => [{ x: lx, y: h / 2 - 0.02 }, { x: lx, y: -h / 2 + 0.02, flip: true }])));
          for (const lx of legs) for (const side of [1, -1]) pads.push([x + lx, y + side * (h / 2 + 0.25), 0.16, 0.32]);
          const dot = mesh(new THREE.CircleGeometry(0.075, 24), plastic, -w / 2 + 0.2, h / 2 - 0.2, height + 0.002);
          group.add(dot);
        }
        const ink = isCan ? "#1a171c" : "#f3f3ef";
        const top = print(w, h, label(id, w, h, ink, narrow), isCan ? { roughness: 0.7, metalness: 0 } : { roughness: 0.6, emissive: "#f3f3ef", emissiveIntensity: 0.16 });
        if (!isCan) top.material.emissiveMap = top.material.map;
        top.position.z = height + 0.004;
        group.add(top);
        world.add(group);
        shades.push([x, y, w + 0.2, h + 0.2]);
        take(x, y, w + 0.35, h + (isCan ? 0.35 : 0.9));

        // Wide copper traces from this part to the camera
        const side = Math.sign(x) || 1;
        const above = y > lensY;
        const lanes = Array.from({ length: isCan ? (narrow ? 2 : 3) : 4 }, (_, i) => {
          if (isCan) return narrow
            ? route(side * (0.75 + i * 0.2), y + h / 2 + 0.1, side * (0.08 + i * 0.13), lensY - 0.8, 0.3)
            : route(side * (1.2 + i * 0.25), y + h / 2 + 0.1, side * (0.2 + i * 0.2), lensY - 0.8, 0.35);
          const legs = legsAcross(w);
          const sx = x - side * legs[legs.length - 1 - i];
          const sy = y + (above ? -1 : 1) * (h / 2 + 0.3);
          return narrow
            ? route(sx, sy, -(-side) * (0.36 + i * 0.16), lensY + (above ? 0.8 : -0.8), 0.18)
            : route(sx, sy, side * 0.8, lensY + (above ? 1 : -1) * (0.76 - i * 0.18), 0.12);
        });
        buses.push(lanes);
        for (const lane of lanes) for (let i = 1; i < lane.length; i++) {
          const [[ax, ay], [bx, by]] = [lane[i - 1], lane[i]];
          const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / 0.08) || 1;
          for (let s = 0; s <= steps; s++) take(ax + (bx - ax) * s / steps, ay + (by - ay) * s / steps, 0.2, 0.2);
        }
        parts.push({ link, group, index, w, h, height, lift: 0, goal: 0, drop: 0 });
      });
      take(lensX, lensY, 2.3, 2.3);

      /* The camera in the middle */
      {
        const unit = new THREE.Group();
        unit.position.set(lensX, lensY, 0);
        unit.add(mesh(block(2.05, 2.05, 0.34, 0.16, 0.05), plastic));
        for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          unit.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 24).rotateX(Math.PI / 2), tin, sx * 0.84, sy * 0.84, 0.355));
          unit.add(mesh(new THREE.BoxGeometry(0.13, 0.025, 0.01), plastic, sx * 0.84, sy * 0.84, 0.382));
        }
        unit.add(tube([[0.96, 0.3], [0.96, 0.55], [0.92, 0.6], [0.86, 0.6], [0.86, 0.95], [0.82, 1], [0.7, 1], [0.66, 0.96], [0.6, 0.72], [0.56, 0.7], [0.56, 0.4]], anodised));
        unit.add(tube([[0.83, 0.985], [0.82, 1.02], [0.75, 1.02], [0.74, 0.985]], aluminium));
        for (let i = 0; i < 3; i++) unit.add(tube([[0.862, 0.68 + i * 0.08], [0.878, 0.695 + i * 0.08], [0.862, 0.71 + i * 0.08]], anodised));
        const floor = mesh(new THREE.CircleGeometry(0.6, 48), make({ color: "#050406", roughness: 0.3 }), 0, 0, 0.4);
        eye = new THREE.Group();
        eye.add(mesh(new THREE.SphereGeometry(0.36, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.45), make({ color: "#120a1c", roughness: 0.06, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessRange: [180, 380], envMapIntensity: 1.5 }, THREE.MeshPhysicalMaterial), 0, 0, 0.42));
        iris = Array.from({ length: 8 }, (_, i) => {
          const blade = mesh(new THREE.PlaneGeometry(0.9, 1.5).translate(0.45, 0, 0), make({ color: "#2a272d", metalness: 0.8, roughness: 0.38, side: THREE.DoubleSide }), 0, 0, 0.62 + i * 0.004);
          const holder = new THREE.Group();
          holder.rotation.z = (i / 8) * Math.PI * 2;
          holder.add(blade);
          unit.add(holder);
          return blade;
        });
        // The blades are bigger than the barrel, so cut off what would stick out of it
        for (const blade of iris) {
          blade.castShadow = false;
          blade.userData.opening = { value: 0.4 };
          blade.material.onBeforeCompile = (shader) => {
            shader.uniforms.opening = blade.userData.opening;
            shader.vertexShader = shader.vertexShader
              .replace("#include <common>", "#include <common>\nuniform float opening; varying vec2 vAt;")
              .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = position.xy + vec2(opening, 0.0);");
            shader.fragmentShader = shader.fragmentShader
              .replace("#include <common>", "#include <common>\nvarying vec2 vAt;")
              .replace("void main() {", "void main() {\nif (length(vAt) > 0.6) discard;");
          };
        }
        const R = 1.35;
        const angle = Math.asin(0.67 / R);
        const glass = new THREE.Mesh(
          new THREE.SphereGeometry(R, 56, 20, 0, Math.PI * 2, 0, angle).rotateX(Math.PI / 2).translate(0, 0, -R * Math.cos(angle) + 0.9),
          make({ color: "#000000", roughness: 0.02, metalness: 0, ior: 1.7, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [250, 420], blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, envMapIntensity: 1.3 }, THREE.MeshPhysicalMaterial),
        );
        unit.add(floor, eye, glass);
        world.add(unit);
      }

      /* Everything else that makes a board look like a board */
      const marks = []; // white printing: [text, x, y]
      for (const [x, y] of layout.tall) {
        const can = new THREE.Group();
        can.position.set(x, y, 0);
        can.add(mesh(block(0.78, 0.78, 0.1, 0.12, 0.02), plastic));
        can.add(tube([[0.35, 0.08], [0.36, 0.14], [0.33, 0.17], [0.36, 0.2], [0.36, 0.78], [0.33, 0.82], [0, 0.82]], aluminium));
        const mark = new THREE.Shape().absarc(0, 0, 0.325, 0.35 * Math.PI, 1.05 * Math.PI);
        can.add(mesh(new THREE.ShapeGeometry(mark), plastic, 0, 0, 0.823));
        world.add(can);
        small.push(can);
        shades.push([x, y, 0.8, 0.8]);
        pads.push([x, y - 0.42, 0.18, 0.2], [x, y + 0.42, 0.18, 0.2]);
        take(x, y, 1, 1);
      }
      for (const [x, y] of layout.coils) {
        const coil = new THREE.Group();
        coil.position.set(x, y, 0);
        coil.add(mesh(block(0.8, 0.8, 0.34, 0.1, 0.05), make({ color: "#39363a", roughness: 0.75, bumpMap: grain, bumpScale: 1 })));
        world.add(coil);
        small.push(coil);
        shades.push([x, y, 0.85, 0.85]);
        pads.push([x - 0.4, y, 0.2, 0.6], [x + 0.4, y, 0.2, 0.6]);
        take(x, y, 1.05, 0.95);
      }
      for (const [x, y, text] of layout.small) {
        const chip = new THREE.Group();
        chip.position.set(x, y, 0);
        chip.add(mesh(block(0.8, 0.8, 0.2, 0.03, 0.025), epoxy));
        if (text) {
          const top = print(0.8, 0.8, (context) => {
            context.fillStyle = "#ecece8";
            context.textAlign = "center";
            context.font = '600 0.23px "Barlow"';
            context.fillText(text, 0.4, 0.48);
          }, { roughness: 0.7 });
          top.position.z = 0.203;
          chip.add(top);
        }
        chip.add(mesh(new THREE.CircleGeometry(0.035, 16), tin, -0.29, 0.29, 0.203));
        world.add(chip);
        small.push(chip);
        shades.push([x, y, 0.85, 0.85]);
        for (let i = -2; i <= 2; i++) for (const side of [-1, 1]) pads.push([x + i * 0.14, y + side * 0.42, 0.08, 0.14], [x + side * 0.42, y + i * 0.14, 0.14, 0.08]);
        take(x, y, 1.05, 1.05);
      }
      for (const [x, y] of layout.crystals) {
        const can = mesh(block(0.86, 0.36, 0.24, 0.16, 0.05), nickel, x, y);
        world.add(can);
        small.push(can);
        shades.push([x, y, 0.9, 0.4]);
        take(x, y, 1.05, 0.6);
      }
      for (const [x, y] of layout.leds) {
        const led = new THREE.Group();
        led.position.set(x, y, 0);
        led.add(mesh(new THREE.BoxGeometry(0.3, 0.17, 0.05).translate(0, 0, 0.025), tin));
        led.add(mesh(block(0.2, 0.17, 0.13, 0.03, 0.02), ledMaterial));
        world.add(led);
        small.push(led);
        pads.push([x, y, 0.42, 0.2]);
        take(x, y, 0.55, 0.35);
      }
      if (layout.header) {
        const [x, y] = layout.header;
        const pins = [];
        for (let c = 0; c < 8; c++) for (const r of [-0.13, 0.13]) pins.push({ x: (c - 3.5) * 0.26, y: r });
        const header = new THREE.Group();
        header.position.set(x, y, 0);
        header.add(mesh(block(2.1, 0.54, 0.24, 0.03, 0.02), plastic));
        header.add(many(new THREE.BoxGeometry(0.075, 0.075, 0.8).translate(0, 0, 0.4), tin, pins));
        world.add(header);
        small.push(header);
        shades.push([x, y, 2.1, 0.55]);
        take(x, y, 2.35, 0.8);
      }
      if (layout.usb) {
        const [x, y] = layout.usb;
        const shell = roundedShape(1, 0.34, 0.16);
        shell.holes.push(roundedShape(0.92, 0.26, 0.125));
        const port = new THREE.Group();
        port.position.set(x, y, 0);
        port.add(mesh(new THREE.ExtrudeGeometry(shell, { depth: 0.85, bevelEnabled: false, curveSegments: 10 }).rotateX(Math.PI / 2).translate(0, 0.42, 0.17), tin));
        port.add(mesh(new THREE.BoxGeometry(0.66, 0.7, 0.07), plastic, 0, 0, 0.17));
        port.add(mesh(new THREE.BoxGeometry(0.95, 0.05, 0.3), tin, 0, 0.38, 0.17));
        world.add(port);
        small.push(port);
        shades.push([x, y, 1.05, 0.9]);
        pads.push([x - 0.55, y, 0.16, 0.35], [x + 0.55, y, 0.16, 0.35]);
        take(x, y, 1.35, 1.1);
      }
      const holes = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => [a * (W / 2 - 0.42), b * (H / 2 - 0.42)]);
      for (const [x, y] of holes) take(x, y, 0.75, 0.75);
      {
        const [x, y, size] = layout.name;
        take(x, y, size * 6.5, size * 1.2);
      }

      /* Rows of tiny resistors and capacitors wherever there's room */
      const bodies = [];
      const shades2 = [];
      for (let tries = 0, groups = 0; tries < 1500 && groups < (narrow ? 26 : 44); tries++) {
        const upright = random() < 0.5;
        const count = 2 + Math.floor(random() * 4);
        const x = Math.round((random() - 0.5) * W / CELL) * CELL;
        const y = Math.round((random() - 0.5) * H / CELL) * CELL;
        const long = count * 0.28;
        if (!free(x, y, upright ? long : 0.5, upright ? 0.5 : long)) continue;
        take(x, y, upright ? long + 0.1 : 0.6, upright ? 0.6 : long + 0.1);
        const colour = ["#8d7050", "#a08260", "#141316", "#141316"][Math.floor(random() * 4)];
        for (let i = 0; i < count; i++) {
          const along = (i - (count - 1) / 2) * 0.28;
          const [px, py] = upright ? [x + along, y] : [x, y + along];
          bodies.push({ x: px, y: py, turn: upright ? Math.PI / 2 : 0, colour });
          for (const end of [-0.14, 0.14]) pads.push(upright ? [px, py + end, 0.19, 0.15] : [px + end, py, 0.15, 0.19]);
          shades2.push([px, py, upright ? 0.17 : 0.34, upright ? 0.34 : 0.17]);
        }
        marks.push([`${colour === "#141316" ? "R" : "C"}${groups + 1}`, upright ? x - long / 2 - 0.02 : x, upright ? y + 0.29 : y + long / 2 + 0.05]);
        groups++;
      }
      const tiny = [
        many(new THREE.BoxGeometry(0.2, 0.155, 0.13).translate(0, 0, 0.075), ceramic, bodies, bodies.map((body) => body.colour)),
        many(new THREE.BoxGeometry(0.07, 0.165, 0.14).translate(-0.125, 0, 0.075), tin, bodies),
        many(new THREE.BoxGeometry(0.07, 0.165, 0.14).translate(0.125, 0, 0.075), tin, bodies),
      ];
      const tinyGroup = new THREE.Group();
      tinyGroup.add(...tiny);
      world.add(tinyGroup);
      small.push(tinyGroup);

      /* Thin traces that wander at 45 degrees until something is in the way, ending in vias */
      const traces = [];
      const vias = [];
      const STEPS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
      const open = (c, r) => inside(c, r) && !taken[r * columns + c];
      for (let tries = 0; tries < 2600; tries++) {
        let c = 3 + Math.floor(random() * (columns - 6));
        let r = 3 + Math.floor(random() * (rows - 6));
        if (!open(c, r)) continue;
        let way = Math.floor(random() * 4) * 2;
        const path = [[c, r]];
        const limit = 12 + random() * 60;
        taken[r * columns + c] = 1;
        while (path.length < limit) {
          const options = [way, random() < 0.5 ? way + 1 : way + 7, way + 1, way + 7].map((w) => w % 8);
          if (random() < 0.06) options.unshift(options[1]);
          const next = options.find((w) => {
            const [dc, dr] = STEPS[w];
            // Don't slip diagonally between two traces
            return open(c + dc, r + dr) && !(dc && dr && taken[r * columns + c + dc] && taken[(r + dr) * columns + c]);
          });
          if (next === undefined) break;
          way = next;
          c += STEPS[way][0];
          r += STEPS[way][1];
          taken[r * columns + c] = 1;
          path.push([c, r]);
        }
        if (path.length < 5) continue;
        const points = path.map(([pc, pr]) => [pc * CELL - W / 2, pr * CELL - H / 2]);
        traces.push(points);
        vias.push(points[0], points.at(-1));
      }

      /* ---------- Painting the board: colour, roughness and metal, height, signals ---------- */
      const PX = narrow ? 230 : 190;
      const layer = () => {
        const canvas = canvasOf(Math.round(W * PX), Math.round(H * PX));
        const context = canvas.getContext("2d");
        context.setTransform(PX, 0, 0, -PX, canvas.width / 2, canvas.height / 2);
        context.lineJoin = context.lineCap = "round";
        return context;
      };
      const [colour, finish, relief, signal] = [layer(), layer(), layer(), layer()];
      const both = (style, action) => [colour, finish, relief].forEach((context, i) => {
        if (!style[i]) return;
        context.fillStyle = context.strokeStyle = style[i];
        action(context);
      });
      // [colour, "rough and metal", height]
      const surface = (hex, rough, metal, height) => [hex, `rgb(0,${Math.round(rough * 255)},${Math.round(metal * 255)})`, height === undefined ? null : `rgb(${height},${height},${height})`];
      // Green solder mask: darkest over bare board, lighter where there's copper underneath
      const GAP = surface("#043d20", 0.46, 0, 90);
      const COPPER = surface("#06522b", 0.4, 0, 120);
      const TRACE = surface("#0f7440", 0.36, 0, 145);
      TRACE[1] = TRACE[1].replace("rgb(0", "rgb(255"); // red marks the copper that carries pulses, with smooth edges
      const TIN = surface("#dcdedd", 0.27, 1, 140);
      const INK = surface("#f1f2ec", 0.7, 0, 140);
      const line = (points, width) => (context) => {
        context.lineWidth = width;
        context.beginPath();
        points.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
        context.stroke();
      };
      const box = ([x, y, w, h], grow = 0) => (context) => {
        context.beginPath();
        context.roundRect(x - w / 2 - grow, y - h / 2 - grow, w + grow * 2, h + grow * 2, 0.025 + grow);
        context.fill();
      };
      const disc = (x, y, r) => (context) => {
        context.beginPath();
        context.arc(x, y, r, 0, Math.PI * 2);
        context.fill();
      };

      both(COPPER, (context) => context.fillRect(-W / 2, -H / 2, W, H));
      for (const trace of traces) both(GAP, line(trace, 0.1));
      for (const [x, y] of vias) both(GAP, disc(x, y, 0.085));
      for (const pad of pads) both(GAP, box(pad, 0.045));
      for (const lanes of buses) for (const lane of lanes) both(GAP, line(lane, 0.17));
      for (const trace of traces) both(TRACE, line(trace, 0.045));
      for (const [x, y] of vias) {
        both(TIN, disc(x, y, 0.052));
        both(surface("#050505", 0.9, 0, 0), disc(x, y, 0.024));
      }
      for (const lanes of buses) for (const lane of lanes) both(TRACE, line(lane, 0.09));
      for (const pad of pads) both(TIN, box(pad));
      for (const [x, y] of holes) {
        both(GAP, disc(x, y, 0.36));
        both(TIN, disc(x, y, 0.32));
      }
      // Stitching vias around the edge
      for (let x = -W / 2 + 0.9; x < W / 2 - 0.8; x += 0.34) for (const y of [-H / 2 + 0.13, H / 2 - 0.13]) {
        both(TIN, disc(x, y, 0.045));
        both(surface("#050505", 0.9, 0, 0), disc(x, y, 0.02));
      }
      const write = (text, x, y, size, style, weight = 600, family = "Barlow", align = "left") => both(style, (context) => {
        context.save();
        context.translate(x, y);
        context.scale(1, -1);
        context.font = `${weight} ${size}px "${family}"`;
        context.textAlign = align;
        context.fillText(text, 0, 0);
        context.restore();
      });
      for (const [text, x, y] of marks) write(text, x, y, 0.14, INK);
      write("Faishal Imtiaz", layout.name[0], layout.name[1] - 0.12, layout.name[2], INK, 700, "Barlow Semi Condensed", "center");
      // A white outline around the lens
      both(INK, (context) => {
        context.lineWidth = 0.022;
        context.strokeRect(lensX - 1.1, lensY - 1.1, 2.2, 2.2);
      });
      // Soft shade where things touch the board
      colour.save();
      colour.shadowColor = "rgba(0,0,0,0.85)";
      colour.shadowBlur = 0.16 * PX;
      colour.fillStyle = "#000";
      for (const shade of shades) box(shade)(colour);
      colour.shadowBlur = 0.05 * PX;
      for (const shade of shades2) box(shade)(colour);
      colour.restore();

      // Signals: red says how far along the copper, green says which part, blue says there's copper here
      signal.fillStyle = "#000";
      signal.fillRect(-W / 2, -H / 2, W, H);
      signal.lineCap = "round";
      buses.forEach((lanes, bus) => lanes.forEach((lane) => {
        const total = lane.reduce((sum, [x, y], i) => sum + (i ? Math.hypot(x - lane[i - 1][0], y - lane[i - 1][1]) : 0), 0);
        let gone = 0;
        for (let i = 1; i < lane.length; i++) {
          const [[ax, ay], [bx, by]] = [lane[i - 1], lane[i]];
          const length = Math.hypot(bx - ax, by - ay);
          const steps = Math.ceil(length / 0.02);
          for (let s = 0; s < steps; s++) {
            const [t0, t1] = [s / steps, Math.min(1, (s + 1.6) / steps)];
            signal.strokeStyle = `rgb(${Math.round(((gone + length * t0) / total) * 255)},${bus * 40 + 20},255)`;
            line([[ax + (bx - ax) * t0, ay + (by - ay) * t0], [ax + (bx - ax) * t1, ay + (by - ay) * t1]], 0.13)(signal);
          }
          gone += length;
        }
      }));

      const signals = textureOf(signal.canvas);
      signals.minFilter = signals.magFilter = THREE.NearestFilter;
      signals.generateMipmaps = false;
      const finishes = textureOf(finish.canvas);
      const topMaterial = make({ map: textureOf(colour.canvas, true), roughnessMap: finishes, metalnessMap: finishes, roughness: 1, metalness: 1, bumpMap: textureOf(relief.canvas), bumpScale: 0.9, envMapIntensity: 0.5 });
      topMaterial.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, { signals: { value: signals }, clock, boosts, signalPower });
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform sampler2D signals; uniform float clock; uniform float boosts[6]; uniform float signalPower;")
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            vec4 mark = texture2D(signals, vMapUv);
            if (mark.b > 0.5) {
              int bus = int(floor(mark.g * 255.0 / 40.0));
              float boost = boosts[bus];
              // A short pulse with a tail. Every other part sends towards the lens, the rest listen.
              float at = mod(float(bus), 2.0) < 0.5 ? mark.r : 1.0 - mark.r;
              float head = fract(clock * 0.28 + float(bus) * 0.37) * 1.7 - 0.2;
              float behind = head - at;
              float pulse = behind > 0.0 ? exp(-behind * 9.0) : exp(behind * 60.0);
              totalEmissiveRadiance += vec3(0.5, 1.0, 0.66) * (pulse * 0.75 * signalPower + boost * 0.3) * texelRoughness.r;
            }`);
      };

      const outline = roundedShape(W, H, 0.42);
      for (const [x, y] of holes) outline.holes.push(new THREE.Path().absarc(x, y, 0.19, 0, Math.PI * 2, true));
      const face = new THREE.ShapeGeometry(outline, 24);
      const at = face.attributes.position;
      const uv = face.attributes.uv;
      for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / W + 0.5, at.getY(i) / H + 0.5);
      boardTop = mesh(face, topMaterial);
      boardTop.castShadow = false;
      const core = mesh(new THREE.ExtrudeGeometry(outline, { depth: 0.2, bevelEnabled: false, curveSegments: 24 }), [plastic, fibre], 0, 0, -0.202);
      world.add(boardTop, core);
      scene.add(world);
      narrowNow = narrow;
      world.traverse((item) => { if (item.isMesh) item.frustumCulled = false; });
    };

    /* ---------- Camera and size ---------- */
    let width = 0;
    let height = 0;
    let sharpness = 2;
    const corner = new THREE.Vector3();
    const pose = (tilt, turn) => {
      world.rotation.set(tilt, 0, turn);
      world.updateMatrixWorld(true);
    };
    // Move the camera back until the whole board fits, then centre it
    const frame = () => {
      pose(layout.tilt, layout.turn);
      camera.aspect = width / height;
      camera.clearViewOffset();
      let distance = 24;
      let bounds;
      for (let i = 0; i < 8; i++) {
        camera.position.set(0, 0, distance);
        camera.updateMatrixWorld(true);
        camera.updateProjectionMatrix();
        bounds = [Infinity, -Infinity, Infinity, -Infinity];
        for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.2, 0.3]) {
          corner.set(x * layout.width, y * layout.height, z).applyMatrix4(world.matrixWorld).project(camera);
          bounds = [Math.min(bounds[0], corner.x), Math.max(bounds[1], corner.x), Math.min(bounds[2], corner.y), Math.max(bounds[3], corner.y)];
        }
        distance *= Math.max((bounds[1] - bounds[0]) / (narrowNow ? 1.93 : 1.95), (bounds[3] - bounds[2]) / 1.88);
      }
      camera.setViewOffset(width, height, ((bounds[0] + bounds[1]) / 4) * width, (-(bounds[2] + bounds[3]) / 4) * height, width, height);
    };
    const resize = () => {
      if (board.clientWidth === width && board.clientHeight === height) return;
      width = board.clientWidth;
      height = board.clientHeight;
      const narrow = width / height < 0.98;
      if (!world || narrow !== narrowNow) build(narrow);
      renderer.setPixelRatio(Math.min(devicePixelRatio, sharpness));
      renderer.setSize(width, height, false);
      frame();
      place();
      wake();
    };

    // Keep each link over its part
    const cover = (element, x, y, w, h, z) => {
      let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
      for (const a of [-0.5, 0.5]) for (const b of [-0.5, 0.5]) {
        corner.set(x + a * w, y + b * h, z).applyMatrix4(world.matrixWorld).project(camera);
        const [px, py] = [(corner.x + 1) / 2 * width, (1 - corner.y) / 2 * height];
        [x0, x1, y0, y1] = [Math.min(x0, px), Math.max(x1, px), Math.min(y0, py), Math.max(y1, py)];
      }
      element.style.width = `${(x1 - x0).toFixed(1)}px`;
      element.style.height = `${(y1 - y0).toFixed(1)}px`;
      element.style.transform = `translate(${x0.toFixed(1)}px, ${y0.toFixed(1)}px)`;
    };
    const place = () => {
      for (const { link, group, w, h, height: top } of parts) cover(link, group.position.x, group.position.y, w, h, top);
      cover(lens, ...layout.lens, 1.9, 1.9, 0.8);
    };

    /* ---------- State that eases towards a goal ---------- */
    const view = { tilt: 0, turn: 0, x: 0, y: 0, light: page.dataset.theme === "dark" ? 0 : 1, open: 0.4 };
    const goal = { ...view };
    let assembled = motion.on ? 0 : 1; // seconds since it started building itself, or 1 when it's done
    let began = 0;
    const BUILD = 2.6;
    const springOut = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(t * 9) * (1 - t));
    const easeOut = (t) => 1 - (1 - clamp(0, t, 1)) ** 3;

    const applyLight = () => {
      const k = view.light;
      for (const material of materials) material.envMapIntensity = material.userData.shine * (0.26 + 0.74 * k);
      key.intensity = 0.45 + 1.7 * k;
      rim.intensity = 0.35 + 0.35 * k;
      renderer.toneMappingExposure = 1.05;
      ledMaterial.emissiveIntensity = 3.2 - 2 * k;
      signalPower.value = motion.on ? 1.7 - 0.7 * k : 0;
    };

    const draw = (time) => {
      const seconds = time / 1000;
      clock.value = seconds;
      applyLight();
      // While it builds itself: the board swings up, then the parts drop onto it
      const t = assembled === 1 ? BUILD : seconds - began;
      if (t >= BUILD) assembled = 1;
      const rise = easeOut(t / 1.5);
      const sway = motion.on ? Math.sin(seconds * 0.45) * 0.025 : 0;
      pose(
        layout.tilt + view.tilt + view.y * 0.06 - (1 - rise) * 0.85,
        layout.turn + view.turn + view.x * 0.05 + sway + (1 - rise) * 0.7,
      );
      world.position.y = (1 - rise) * -2;
      world.position.z = (1 - rise) * -6;
      parts.forEach((part, i) => {
        const landed = springOut((t - 0.75 - i * 0.12) / 0.8);
        part.group.position.z = (1 - landed) * 5 + part.lift;
        part.group.visible = t > 0.7 + i * 0.12;
      });
      small.forEach((item, i) => {
        const landed = easeOut((t - 0.5 - i * 0.05) / 0.6);
        item.position.z = (1 - landed) * 3;
        item.visible = landed > 0;
      });
      const openness = view.open * easeOut((t - 1.6) / 0.8);
      for (const blade of iris) {
        blade.position.x = openness;
        blade.userData.opening.value = openness;
      }
      eye.position.set(view.x * 0.07, view.y * -0.07, 0);
      // The light drifts, so reflections slide along the metal
      key.position.set(-5 + view.x * 3 + (motion.on ? Math.sin(seconds * 0.3) * 1.5 : 0), 7 - view.y * 2, 13);
      place();
      renderer.render(scene, camera);
    };

    const ease = () => {
      let left = 0;
      const go = (object, name, to, speed) => {
        const gap = to - object[name];
        object[name] = Math.abs(gap) < 0.0005 || !motion.on ? to : object[name] + gap * speed;
        left += Math.abs(to - object[name]);
      };
      for (const name of ["tilt", "turn", "x", "y"]) go(view, name, goal[name], 0.08);
      go(view, "light", goal.light, 0.07);
      go(view, "open", goal.open, 0.2);
      parts.forEach((part, i) => {
        go(part, "lift", part.goal * 0.3, 0.16);
        const boost = { value: boosts.value[i] };
        go(boost, "value", part.goal, 0.16);
        boosts.value[i] = boost.value;
      });
      return left;
    };

    /* ---------- The loop. It sleeps when there's nothing to see. ---------- */
    let running = false;
    let onScreen = true;
    let last = 0;
    let slow = 0;
    let before = 0; // how slow it was before the last drop in sharpness
    let sharper = sharpness;
    let settled = false;
    let frames = 0;
    const loop = (time) => {
      const left = ease();
      draw(time);
      // If this device can't keep up, draw fewer pixels
      const took = time - last;
      last = time;
      if (motion.on && took < 200 && ++frames > 20) {
        slow = slow * 0.95 + took * 0.05;
        if (frames > 60 && slow > 23 && !settled) {
          if (before && slow > before * 0.9) {
            // Drawing less didn't help, so the screen itself is slow (battery saver does this). Stay sharp.
            sharpness = sharper;
            settled = true;
          } else {
            before = slow;
            sharper = sharpness;
            sharpness = Math.max(0.9, Math.min(sharpness, devicePixelRatio) * 0.7);
            settled = sharpness === sharper;
          }
          renderer.setPixelRatio(Math.min(devicePixelRatio, sharpness));
          frames = 0;
          slow = 0;
        }
      }
      if (onScreen && !document.hidden && (motion.on || left > 0)) requestAnimationFrame(loop);
      else running = false;
    };
    const wake = () => {
      if (running || !onScreen) return;
      running = true;
      last = performance.now();
      requestAnimationFrame(loop);
    };
    new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; wake(); }).observe(board);
    document.addEventListener("visibilitychange", wake);
    document.addEventListener("motionchange", () => {
      assembled = 1;
      Object.assign(goal, { tilt: 0, turn: 0, x: 0, y: 0 });
      wake();
    });
    new MutationObserver(() => {
      goal.light = page.dataset.theme === "dark" ? 0 : 1;
      wake();
    }).observe(page, { attributes: true, attributeFilter: ["data-theme"] });

    /* ---------- Pointing, turning and pressing ---------- */
    for (const [i, link] of links.entries()) {
      link.draggable = false;
      const raise = (up) => { parts[i].goal = up ? 1 : 0; wake(); };
      link.addEventListener("pointerenter", (event) => { if (event.pointerType !== "touch") raise(true); });
      link.addEventListener("pointerleave", () => raise(link.matches(":focus-visible")));
      link.addEventListener("focus", () => { if (link.matches(":focus-visible")) raise(true); });
      link.addEventListener("blur", () => raise(false));
    }
    $(".hero").addEventListener("pointermove", (event) => {
      if (!motion.on || event.pointerType === "touch") return;
      const box = board.getBoundingClientRect();
      goal.x = clamp(-1, ((event.clientX - box.left) / box.width) * 2 - 1, 1);
      goal.y = clamp(-1, ((event.clientY - box.top) / box.height) * 2 - 1, 1);
    });
    $(".hero").addEventListener("pointerleave", () => Object.assign(goal, { x: 0, y: 0 }));

    let grip = null;
    let turned = false;
    let homeward;
    board.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      grip = { x: event.clientX, y: event.clientY, tilt: goal.tilt, turn: goal.turn };
      turned = false;
    });
    board.addEventListener("pointermove", (event) => {
      if (!grip) return;
      const [dx, dy] = [event.clientX - grip.x, event.clientY - grip.y];
      if (!turned && Math.hypot(dx, dy) < 6) return;
      if (!turned) {
        turned = true;
        board.setPointerCapture(event.pointerId);
        board.classList.add("turning");
      }
      clearTimeout(homeward);
      goal.turn = clamp(-1.1, grip.turn + dx * 0.004, 1.1);
      goal.tilt = clamp(-0.55, grip.tilt + dy * 0.004, 0.4);
      wake();
    });
    const release = () => {
      grip = null;
      if (!turned) return;
      board.classList.remove("turning");
      // It turns back after a while, so the names are easy to read again
      homeward = setTimeout(() => { Object.assign(goal, { tilt: 0, turn: 0 }); wake(); }, 2500);
    };
    board.addEventListener("pointerup", release);
    board.addEventListener("pointercancel", release);
    // Letting go after turning the board isn't a click
    board.addEventListener("click", (event) => {
      if (!turned) return;
      event.preventDefault();
      event.stopPropagation();
      turned = false;
    }, true);

    lens.addEventListener("click", () => {
      if (!motion.on) return lights.flip(lens);
      goal.open = 0;
      setTimeout(() => {
        lights.flip(lens);
        goal.open = 0.4;
      }, 260);
    });
    lens.addEventListener("pointerenter", () => { goal.open = 0.5; wake(); });
    lens.addEventListener("pointerleave", () => { goal.open = 0.4; wake(); });

    renderer.domElement.addEventListener("webglcontextlost", showStill);
    board.classList.remove("loading");
    board.classList.add("live");
    resize();
    began = performance.now() / 1000;
    new ResizeObserver(resize).observe(board);
  };
}
