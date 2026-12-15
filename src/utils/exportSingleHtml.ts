import { LANDMARKS, OVERVIEW_CAMERA } from '../data/landmarks';

export function downloadStandaloneHtml() {
  const landmarksJson = JSON.stringify(LANDMARKS);
  const overviewJson = JSON.stringify(OVERVIEW_CAMERA);

  const htmlContent = `<!doctype html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>แผนที่ชีววิถี 3 มิติ — ศูนย์การเรียนรู้เศรษฐกิจพอเพียง</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@400;500;600;700&family=Prompt:wght@500;600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; font-family: 'Noto Sans Thai', sans-serif; background: #8be0f0; }
    #canvas-wrap { position: fixed; inset: 0; }
    #labels { position: fixed; inset: 0; pointer-events: none; overflow: hidden; z-index: 10; }
    .label-btn {
      position: absolute; top: 0; left: 0; pointer-events: auto; cursor: pointer;
      padding: 4px 10px; border-radius: 8px; border: 1px solid rgba(4, 120, 87, 0.25);
      background: rgba(255, 255, 255, 0.94); color: #1e293b; font-size: 12px; font-weight: 600;
      font-family: inherit; white-space: nowrap; box-shadow: 0 3px 10px rgba(0,0,0,0.14);
      transition: background 0.15s, color 0.15s;
    }
    .label-btn:hover { background: #059669; color: #fff; }
    .label-btn.active { background: #f59e0b; color: #0f172a; border-color: #fde68a; z-index: 20; }
    .hud-top {
      position: fixed; top: 14px; left: 14px; right: 14px; z-index: 30;
      display: flex; align-items: center; justify-content: space-between; pointer-events: none;
    }
    .hud-card {
      pointer-events: auto; background: rgba(255,255,255,0.94); color: #0f172a;
      border: 1px solid rgba(15,23,42,0.1); border-radius: 12px; padding: 10px 14px;
      box-shadow: 0 8px 24px rgba(15,23,42,0.12);
    }
    .hud-left {
      position: fixed; top: 76px; left: 14px; bottom: 14px; width: 265px; z-index: 25;
      display: flex; flex-direction: column; gap: 8px;
    }
    .hud-right {
      position: fixed; top: 76px; right: 14px; width: 220px; z-index: 25;
    }
    .list-scroll { overflow-y: auto; flex: 1; display: flex; flex-direction: column; gap: 4px; margin-top: 6px; }
    .loc-btn {
      width: 100%; text-align: left; padding: 7px 10px; border-radius: 8px; border: none;
      background: transparent; cursor: pointer; font-family: inherit; font-size: 13px; color: #1e293b;
    }
    .loc-btn:hover { background: #f1f5f9; }
    .loc-btn.active { background: #059669; color: #fff; font-weight: 600; }
    .btn {
      padding: 6px 12px; border-radius: 8px; border: 1px solid rgba(15,23,42,0.12);
      background: #fff; color: #0f172a; cursor: pointer; font-family: inherit; font-size: 12px; font-weight: 600;
    }
    .btn:hover { background: #f8fafc; }
    .preset-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 8px; }
    .info-bar {
      position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%); z-index: 30;
      max-width: 520px; width: calc(100% - 32px); display: none;
    }
    body.night .hud-card { background: rgba(15,23,42,0.92); color: #f8fafc; border-color: rgba(255,255,255,0.14); }
    body.night .loc-btn { color: #e2e8f0; }
    body.night .loc-btn:hover { background: rgba(255,255,255,0.08); }
    body.night .btn { background: #1e293b; color: #f8fafc; border-color: rgba(255,255,255,0.14); }
    body.night .label-btn { background: rgba(15,23,42,0.92); color: #fef3c7; border-color: rgba(251,191,36,0.35); }
    body.night .label-btn.active { background: #f59e0b; color: #0f172a; }
  </style>
  <script type="importmap">
    {
      "imports": {
        "three": "https://unpkg.com/three@0.187.0/build/three.module.js",
        "three/addons/": "https://unpkg.com/three@0.187.0/examples/jsm/"
      }
    }
  </script>
</head>
<body>
  <div id="canvas-wrap"></div>
  <div id="labels"></div>

  <div class="hud-top">
    <div class="hud-card" style="font-family:'Prompt',sans-serif;font-weight:700;font-size:15px;">
      ศูนย์การเรียนรู้เศรษฐกิจพอเพียง — แผนที่ชีววิถี 3 มิติ
    </div>
    <div class="hud-card" style="display:flex;gap:8px;">
      <button id="btn-labels" class="btn">ซ่อนป้ายชื่อ</button>
      <button id="btn-overview" class="btn">ภาพรวม 360°</button>
    </div>
  </div>

  <div class="hud-card hud-left">
    <div style="font-weight:700;font-size:14px;">สถานที่ทั้งหมด (${LANDMARKS.length})</div>
    <div id="loc-list" class="list-scroll"></div>
  </div>

  <div class="hud-card hud-right">
    <div style="font-weight:700;font-size:14px;">เวลา กลางวัน / กลางคืน</div>
    <div id="time-readout" style="font-size:13px;margin:6px 0;font-weight:600;">12:30 น. · กลางวัน</div>
    <input id="time-slider" type="range" min="0" max="24" step="0.25" value="12.5" style="width:100%;" />
    <div class="preset-grid">
      <button class="btn" data-hour="7.5">เช้า</button>
      <button class="btn" data-hour="12.5">กลางวัน</button>
      <button class="btn" data-hour="17.75">เย็น</button>
      <button class="btn" data-hour="21.5">กลางคืน</button>
    </div>
  </div>

  <div id="info-bar" class="hud-card info-bar">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
      <div>
        <div id="info-title" style="font-weight:700;font-size:16px;"></div>
        <div id="info-zone" style="font-size:12px;opacity:0.75;"></div>
      </div>
      <button id="info-close" class="btn">ปิด</button>
    </div>
    <p id="info-desc" style="font-size:13px;margin:8px 0 0;line-height:1.5;"></p>
  </div>

  <script type="module">
    import * as THREE from 'three';
    import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
    import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

    const LANDMARKS = ${landmarksJson};
    const OVERVIEW = ${overviewJson};

    const wrap = document.getElementById('canvas-wrap');
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    wrap.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x8be0f0);
    scene.fog = new THREE.FogExp2(0x8be0f0, 0.0052);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.45;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 260);
    camera.position.set(...OVERVIEW.position);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...OVERVIEW.target);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.minDistance = 6;
    controls.maxDistance = 88;

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x528a4e, 0.85);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff5db, 1.85);
    sun.position.set(28, 42, 24);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const d = 44;
    sun.shadow.camera.left = -d; sun.shadow.camera.right = d;
    sun.shadow.camera.top = d; sun.shadow.camera.bottom = -d;
    scene.add(sun);

    // Ground & campus lawn
    const ground = new THREE.Mesh(new THREE.CircleGeometry(180, 48).rotateX(-Math.PI/2), new THREE.MeshStandardMaterial({ color: 0x7ec876, roughness: 0.94, flatShading: true }));
    ground.receiveShadow = true;
    scene.add(ground);

    const emissiveMats = [];
    const nightLights = [];
    function regEmissive(color, nightColor, maxInt) {
      const m = new THREE.MeshStandardMaterial({ color, emissive: 0x000000, emissiveIntensity: 0, roughness: 0.3, flatShading: true });
      emissiveMats.push({ m, nightColor: new THREE.Color(nightColor), maxInt });
      return m;
    }
    function addLamp(x, z) {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.6, 6), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.4 }));
      pole.position.y = 1.3;
      const bulb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), regEmissive(0xfef08a, 0xffb74d, 3));
      bulb.position.y = 2.65;
      const pl = new THREE.PointLight(0xffb84d, 0, 12, 1.8);
      pl.position.y = 2.6;
      g.add(pole, bulb, pl);
      g.position.set(x, 0, z);
      scene.add(g);
      nightLights.push({ pl, maxInt: 3.2 });
    }
    [[-2.5, 18.2], [2.5, 18.2], [-2.6, 6.2], [2.6, 6.2], [-10, 10.5], [-19, 8], [-12, -10.8], [13, -10.8], [24, -10.8]].forEach(([x,z]) => addLamp(x, z));

    const winMat = regEmissive(0x334155, 0xffcf70, 2.5);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x9c6234, roughness: 0.85, flatShading: true });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.78, flatShading: true });
    const roofGreen = new THREE.MeshStandardMaterial({ color: 0x4d9b6a, roughness: 0.55, flatShading: true });
    const roofOrange = new THREE.MeshStandardMaterial({ color: 0xea6a2a, roughness: 0.6, flatShading: true });
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x22b8cf, roughness: 0.15, transparent: true, opacity: 0.86, flatShading: true });

    // Build stylized low-poly representations for each landmark
    const clickables = [];
    LANDMARKS.forEach((item) => {
      const g = new THREE.Group();
      g.position.set(...item.position);
      if (item.id.includes('pond') || item.id === 'canal') {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(item.id === 'canal' ? 4.5 : 2.3, item.id === 'canal' ? 4.5 : 2.3, 0.2, 10), waterMat);
        w.position.y = 0.1;
        if (item.id === 'canal') w.scale.set(2.4, 1, 0.6);
        g.add(w);
      } else if (item.id.includes('tree') || item.id.includes('fence') && item.id === 'tamarind-fence') {
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 2.8, 6), woodMat);
        tr.position.y = 1.4;
        const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(1.7, 0), leafMat);
        cr.position.y = 3.8;
        g.add(tr, cr);
      } else if (item.id === 'pink-arch') {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.45, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.6, flatShading: true }));
        arch.position.y = 2.0;
        g.add(arch);
      } else if (item.id === 'cottage' || item.id === 'nursery' || item.id === 'microbe-bank' || item.id === 'mushroom-farm' || item.id === 'gazebo' || item.id === 'restroom' || item.id === 'chicken-coop') {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.0, 2.8), new THREE.MeshStandardMaterial({ color: item.id === 'restroom' ? 0x2b82c9 : 0xfef3c7, roughness: 0.8, flatShading: true }));
        wall.position.y = 1.0;
        const rf = new THREE.Mesh(new THREE.ConeGeometry(2.7, 1.6, 4), item.id === 'cottage' ? roofOrange : roofGreen);
        rf.position.y = 2.8; rf.rotation.y = Math.PI / 4;
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.14), winMat);
        win.position.set(0.6, 1.2, 1.42);
        const pl = new THREE.PointLight(0xffcf70, 0, 11, 1.8);
        pl.position.set(0, 1.8, 2.0);
        nightLights.push({ pl, maxInt: 2.8 });
        g.add(wall, rf, win, pl);
      } else {
        const box = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.7, 2.2), woodMat);
        box.position.y = 0.35;
        const top = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), new THREE.MeshStandardMaterial({ color: item.accentColor, roughness: 0.7, flatShading: true }));
        top.position.y = 1.05;
        g.add(box, top);
      }
      g.traverse((o) => { o.userData.landmarkId = item.id; if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      scene.add(g);
      clickables.push(g);
    });

    // UI + Labels + Fly-To
    const labelsDiv = document.getElementById('labels');
    const locList = document.getElementById('loc-list');
    const labelMap = new Map();
    const listBtnMap = new Map();
    let selectedId = null;
    let showLabels = true;
    const goal = { active: false, pos: new THREE.Vector3(...OVERVIEW.position), target: new THREE.Vector3(...OVERVIEW.target) };

    function selectLandmark(item) {
      selectedId = item ? item.id : null;
      listBtnMap.forEach((b, id) => b.classList.toggle('active', id === selectedId));
      labelMap.forEach((b, id) => b.classList.toggle('active', id === selectedId));
      const infoBar = document.getElementById('info-bar');
      if (item) {
        goal.target.set(item.position[0], item.position[1] + 1.5, item.position[2]);
        goal.pos.set(item.position[0] + item.cameraOffset[0], item.position[1] + item.cameraOffset[1], item.position[2] + item.cameraOffset[2]);
        goal.active = true;
        document.getElementById('info-title').textContent = item.name;
        document.getElementById('info-zone').textContent = item.zoneLabel;
        document.getElementById('info-desc').textContent = item.description;
        infoBar.style.display = 'block';
      } else {
        infoBar.style.display = 'none';
      }
    }

    LANDMARKS.forEach((item) => {
      const lb = document.createElement('button');
      lb.className = 'label-btn';
      lb.textContent = item.name;
      lb.onclick = () => selectLandmark(item);
      labelsDiv.appendChild(lb);
      labelMap.set(item.id, lb);

      const mb = document.createElement('button');
      mb.className = 'loc-btn';
      mb.textContent = item.name;
      mb.onclick = () => selectLandmark(item);
      locList.appendChild(mb);
      listBtnMap.set(item.id, mb);
    });

    document.getElementById('btn-labels').onclick = (e) => {
      showLabels = !showLabels;
      e.target.textContent = showLabels ? 'ซ่อนป้ายชื่อ' : 'แสดงป้ายชื่อ';
    };
    document.getElementById('btn-overview').onclick = () => {
      selectLandmark(null);
      goal.pos.set(...OVERVIEW.position);
      goal.target.set(...OVERVIEW.target);
      goal.active = true;
    };
    document.getElementById('info-close').onclick = () => selectLandmark(null);
    controls.addEventListener('start', () => { goal.active = false; });

    let timeHour = 12.5;
    const timeSlider = document.getElementById('time-slider');
    const timeReadout = document.getElementById('time-readout');
    function updateTimeDisplay(h) {
      timeHour = h;
      timeSlider.value = String(h);
      const hh = Math.floor(h).toString().padStart(2, '0');
      const mm = Math.round((h % 1) * 60).toString().padStart(2, '0');
      const period = h >= 6 && h < 11 ? 'เช้า' : h >= 11 && h < 16.5 ? 'กลางวัน' : h >= 16.5 && h < 19 ? 'เย็น' : 'กลางคืน';
      timeReadout.textContent = hh + ':' + mm + ' น. · ' + period;
      document.body.classList.toggle('night', h < 6 || h >= 18);
    }
    timeSlider.oninput = (e) => updateTimeDisplay(parseFloat(e.target.value));
    document.querySelectorAll('[data-hour]').forEach((b) => {
      b.onclick = () => updateTimeDisplay(parseFloat(b.dataset.hour));
    });

    const raycaster = new THREE.Raycaster();
    const ptr = new THREE.Vector2();
    renderer.domElement.addEventListener('pointerup', (e) => {
      ptr.x = (e.clientX / window.innerWidth) * 2 - 1;
      ptr.y = -(e.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(ptr, camera);
      const hits = raycaster.intersectObjects(clickables, true);
      if (hits.length) {
        let o = hits[0].object;
        while (o && !o.userData.landmarkId) o = o.parent;
        const found = LANDMARKS.find((l) => l.id === o?.userData.landmarkId);
        if (found) selectLandmark(found);
      }
    });

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    const clock = new THREE.Clock();
    const proj = new THREE.Vector3();
    function animate() {
      requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.1);
      const ang = ((timeHour - 6) / 24) * Math.PI * 2;
      const sinE = Math.sin(ang);
      const nf = THREE.MathUtils.clamp(1 - (sinE + 0.15) / 0.4, 0, 1);
      const sky = new THREE.Color(0x8be0f0).lerp(new THREE.Color(0x0b162c), nf);
      scene.background.copy(sky);
      scene.fog.color.copy(sky);
      sun.intensity = THREE.MathUtils.lerp(1.9, 0.5, nf);
      hemi.intensity = THREE.MathUtils.lerp(0.9, 0.35, nf);
      const lamp = THREE.MathUtils.smoothstep(nf, 0.2, 0.85);
      emissiveMats.forEach((e) => { e.m.emissive.copy(e.nightColor); e.m.emissiveIntensity = lamp * e.maxInt; });
      nightLights.forEach((n) => { n.pl.intensity = lamp * n.maxInt; });

      if (goal.active) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, goal.pos.x, 5.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, goal.pos.y, 5.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, goal.pos.z, 5.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, goal.target.x, 5.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, goal.target.y, 5.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, goal.target.z, 5.5, dt);
        if (camera.position.distanceTo(goal.pos) < 0.08) goal.active = false;
      }
      controls.update();
      renderer.render(scene, camera);

      LANDMARKS.forEach((item) => {
        const el = labelMap.get(item.id);
        if (!showLabels) { el.style.opacity = '0'; return; }
        proj.set(item.position[0], item.position[1] + item.labelOffsetY, item.position[2]).project(camera);
        if (proj.z > 1 || proj.z < -1) { el.style.opacity = '0'; return; }
        const sx = (proj.x * 0.5 + 0.5) * window.innerWidth;
        const sy = (-proj.y * 0.5 + 0.5) * window.innerHeight;
        el.style.opacity = '1';
        el.style.transform = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0) translate(-50%,-100%)';
      });
    }
    animate();
  </script>
</body>
</html>`;

  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'sufficiency-economy-3d-map.html';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
