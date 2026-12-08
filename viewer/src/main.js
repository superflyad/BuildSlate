import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import "./style.css";

const colors = {
  exterior: 0x99a8bd,
  display: 0x182d42,
  power: 0xe5b861,
  pcb: 0x3dba9b,
  camera: 0xaa85dd,
  audio: 0x83a7db,
  thermal: 0xee806d,
  compute: 0x6ca6fa,
  memory: 0x8797ee,
  storage: 0xc38bca,
  radio: 0x62c9c1,
  deferred: 0x7d8799,
};
const labels = {
  exterior: "Exterior",
  display: "Display",
  power: "Power",
  pcb: "Circuit board",
  camera: "Camera",
  audio: "Audio",
  thermal: "Thermal",
  compute: "Compute",
  memory: "Memory",
  storage: "Storage",
  radio: "Radio",
  deferred: "Deferred",
};
const groups = Object.keys(labels);
const requestedTab = new URLSearchParams(window.location.search).get("tab");
const requestedModel = new URLSearchParams(window.location.search).get("model");
const state = {
  assembly: null,
  assets: null,
  proof: null,
  proofs: null,
  hardware: null,
  model: "concept",
  selected: null,
  search: "",
  activeGroup: null,
  shell: true,
  glass: true,
  displayLayers: true,
  thermalLayers: true,
  keepouts: false,
  deferred: false,
  proofConflicts: false,
  explode: 0,
  isolated: null,
  section: { enabled: false, axis: "x", fraction: 0.5 },
  immersive: false,
  preview: false,
  view: "iso",
  tab: ["inspect", "program", "proof", "hardware"].includes(requestedTab)
    ? requestedTab
    : "inspect",
};
const meshes = new Map();
const baseZ = new Map();
let modelRoot = null;
const keepoutMeshes = [];
const viewport = document.querySelector("#viewport");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101d2b);
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 3000);
camera.up.set(0, 0, 1);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.localClippingEnabled = true;
viewport.append(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 8;
controls.maxDistance = 1600;
controls.target.set(90, 47.5, 4.75);
camera.position.set(250, -185, 145);
controls.update();
scene.add(new THREE.HemisphereLight(0xdceaff, 0x263b51, 1.6));
const keyLight = new THREE.DirectionalLight(0xfff2da, 2.6);
keyLight.position.set(80, -50, 180);
scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0x8dbbff, 1.5);
rimLight.position.set(-120, 150, 80);
scene.add(rimLight);
const fillLight = new THREE.DirectionalLight(0xe4eeff, 0.7);
fillLight.position.set(180, 140, -50);
scene.add(fillLight);
const ground = new THREE.GridHelper(280, 14, 0x385067, 0x23374a);
ground.rotation.x = Math.PI / 2;
ground.position.set(90, 47.5, -8);
scene.add(ground);
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const hoverCard = document.querySelector("#hover-card");
let selectionBox = null;
const sectionPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 90);
const sectionGuide = new THREE.Group();
const sectionFace = new THREE.Mesh(
  new THREE.BufferGeometry(),
  new THREE.MeshBasicMaterial({
    color: 0x75c2d8,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
    side: THREE.DoubleSide,
  }),
);
const sectionEdge = new THREE.LineLoop(
  new THREE.BufferGeometry(),
  new THREE.LineBasicMaterial({ color: 0x75c2d8 }),
);
sectionGuide.add(sectionFace, sectionEdge);
sectionGuide.visible = false;
scene.add(sectionGuide);

function makePhoneScreen() {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 590;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 1200, 590);
  ctx.fillStyle = "#030b17";
  ctx.beginPath();
  ctx.roundRect(0, 0, 1200, 590, 46);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(20, 20, 1160, 550, 35);
  ctx.clip();
  const background = ctx.createLinearGradient(0, 0, 1200, 590);
  background.addColorStop(0, "#143d66");
  background.addColorStop(0.5, "#172a5d");
  background.addColorStop(1, "#0a1837");
  ctx.fillStyle = background;
  ctx.fillRect(20, 20, 1160, 550);
  const glow = ctx.createRadialGradient(780, 160, 20, 780, 160, 550);
  glow.addColorStop(0, "#63bdc088");
  glow.addColorStop(1, "#63bdc000");
  ctx.fillStyle = glow;
  ctx.fillRect(20, 20, 1160, 550);
  ctx.fillStyle = "#7ed3cf25";
  ctx.beginPath();
  ctx.moveTo(390, 590);
  ctx.bezierCurveTo(620, 140, 950, 480, 1200, 90);
  ctx.lineTo(1200, 590);
  ctx.fill();
  ctx.fillStyle = "#c2a7f521";
  ctx.beginPath();
  ctx.moveTo(580, 590);
  ctx.bezierCurveTo(840, 260, 940, 430, 1200, 270);
  ctx.lineTo(1200, 590);
  ctx.fill();
  ctx.fillStyle = "#e8f6ff";
  ctx.font = "600 24px system-ui";
  ctx.fillText("9:41", 60, 68);
  ctx.font = "500 18px system-ui";
  ctx.fillText("TUE 8 DEC", 1030, 66);
  ctx.font = "600 22px system-ui";
  ctx.fillText("SLATE", 60, 160);
  ctx.font = "300 91px system-ui";
  ctx.fillText("Make room", 55, 258);
  ctx.fillText("for more.", 55, 352);
  ctx.font = "400 23px system-ui";
  ctx.fillStyle = "#bcd9ec";
  ctx.fillText("A clearer view of everything that matters.", 62, 402);
  ctx.fillStyle = "#ffffff1c";
  ctx.beginPath();
  ctx.roundRect(812, 130, 295, 205, 27);
  ctx.fill();
  ctx.strokeStyle = "#ffffff4d";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#dceefa";
  ctx.font = "600 19px system-ui";
  ctx.fillText("TODAY", 846, 174);
  ctx.font = "300 67px system-ui";
  ctx.fillText("72°", 842, 257);
  ctx.font = "400 18px system-ui";
  ctx.fillText("A bright start", 849, 301);
  const apps = [
    ["Calls", "#66ceb6", "◖"],
    ["Messages", "#8da9fa", "●"],
    ["Camera", "#d6a4ef", "◎"],
    ["Photos", "#f5bc81", "✦"],
    ["Files", "#89bbf2", "▣"],
  ];
  apps.forEach(([label, color, glyph], index) => {
    const x = 65 + index * 122;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, 468, 66, 66, 17);
    ctx.fill();
    ctx.fillStyle = "#142842";
    ctx.font = "600 38px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(glyph, x + 33, 515);
    ctx.fillStyle = "#e7f4fb";
    ctx.font = "500 16px system-ui";
    ctx.fillText(label, x + 33, 556);
  });
  ctx.textAlign = "left";
  ctx.fillStyle = "#d9eefa99";
  ctx.font = "600 16px system-ui";
  ctx.fillText("ILLUSTRATIVE INTERFACE", 844, 518);
  ctx.restore();
  ctx.fillStyle = "#020814";
  ctx.beginPath();
  ctx.roundRect(550, 23, 100, 19, 10);
  ctx.fill();
  ctx.fillStyle = "#19354d";
  ctx.beginPath();
  ctx.arc(630, 32, 5, 0, Math.PI * 2);
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(169, 83),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      toneMapped: false,
    }),
  );
  mesh.position.set(90, 47.5, 9.56);
  mesh.visible = false;
  mesh.raycast = () => {};
  scene.add(mesh);
  return mesh;
}
const phoneScreen = makePhoneScreen();
function makePresentationDetails() {
  const details = new THREE.Group();
  const rearCanvas = document.createElement("canvas");
  rearCanvas.width = 1200;
  rearCanvas.height = 633;
  const rear = rearCanvas.getContext("2d");
  const finish = rear.createLinearGradient(0, 0, 1200, 633);
  finish.addColorStop(0, "#526980");
  finish.addColorStop(0.48, "#31465f");
  finish.addColorStop(1, "#192b41");
  rear.fillStyle = finish;
  rear.beginPath();
  rear.roundRect(0, 0, 1200, 633, 38);
  rear.fill();
  rear.save();
  rear.beginPath();
  rear.roundRect(0, 0, 1200, 633, 38);
  rear.clip();
  rear.strokeStyle = "#b0c8dc24";
  rear.lineWidth = 110;
  rear.beginPath();
  rear.moveTo(-90, 550);
  rear.bezierCurveTo(300, 490, 720, 310, 1290, 100);
  rear.stroke();
  rear.fillStyle = "#e0ebf4";
  rear.font = "600 47px system-ui";
  rear.fillText("SLATE", 76, 540);
  rear.font = "500 19px system-ui";
  rear.fillStyle = "#c3d7e8";
  rear.fillText("POCKET v1R  ·  VISUAL CONCEPT", 78, 578);
  rear.restore();
  const rearTexture = new THREE.CanvasTexture(rearCanvas);
  rearTexture.colorSpace = THREE.SRGBColorSpace;
  rearTexture.anisotropy = Math.min(
    renderer.capabilities.getMaxAnisotropy(),
    8,
  );
  const rearSurface = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 95),
    new THREE.MeshBasicMaterial({
      map: rearTexture,
      transparent: true,
      toneMapped: false,
      side: THREE.DoubleSide,
    }),
  );
  rearSurface.position.set(90, 47.5, -0.08);
  rearSurface.rotation.y = Math.PI;
  details.add(rearSurface);
  const island = new THREE.Shape();
  island.moveTo(-21, -10);
  island.lineTo(21, -10);
  island.quadraticCurveTo(25, -10, 25, -6);
  island.lineTo(25, 6);
  island.quadraticCurveTo(25, 10, 21, 10);
  island.lineTo(-21, 10);
  island.quadraticCurveTo(-25, 10, -25, 6);
  island.lineTo(-25, -6);
  island.quadraticCurveTo(-25, -10, -21, -10);
  const panel = new THREE.Mesh(
    new THREE.ShapeGeometry(island),
    new THREE.MeshPhysicalMaterial({
      color: 0x314962,
      metalness: 0.58,
      roughness: 0.28,
      clearcoat: 0.7,
      side: THREE.DoubleSide,
    }),
  );
  panel.position.set(112, 78, -0.18);
  details.add(panel);
  for (const x of [99, 114]) {
    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(4.1, 48),
      new THREE.MeshPhysicalMaterial({
        color: 0x070e19,
        metalness: 0.3,
        roughness: 0.12,
        side: THREE.DoubleSide,
      }),
    );
    lens.position.set(x, 78, -0.26);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(4.5, 0.55, 12, 48),
      new THREE.MeshStandardMaterial({
        color: 0xb3c5d2,
        metalness: 0.85,
        roughness: 0.2,
      }),
    );
    ring.position.set(x, 78, -0.3);
    const glint = new THREE.Mesh(
      new THREE.CircleGeometry(0.9, 24),
      new THREE.MeshBasicMaterial({ color: 0x4d819c, side: THREE.DoubleSide }),
    );
    glint.position.set(x + 1.2, 79.2, -0.32);
    details.add(lens, ring, glint);
  }
  const flash = new THREE.Mesh(
    new THREE.CircleGeometry(2.4, 32),
    new THREE.MeshBasicMaterial({ color: 0xffe6b9, side: THREE.DoubleSide }),
  );
  flash.position.set(131, 78, -0.26);
  details.add(flash);
  for (const y of [27, 48]) {
    const button = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 13, 1.3),
      new THREE.MeshStandardMaterial({
        color: 0x8195a7,
        metalness: 0.8,
        roughness: 0.27,
      }),
    );
    button.position.set(180, y, 5.1);
    details.add(button);
  }
  details.visible = false;
  scene.add(details);
  return details;
}
const presentationDetails = makePresentationDetails();

function resize() {
  const { width, height } = viewport.getBoundingClientRect();
  if (!width || !height) return;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  if (state.assembly && state.view) setView(state.view);
}
new ResizeObserver(resize).observe(viewport);
function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();

function esc(text) {
  return String(text ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
function textBox(box) {
  return `${box[3]} × ${box[4]} × ${box[5]} mm`;
}
function memoryBoard(study, side, module = null) {
  const [width, height] = study.board_outline_mm;
  const existing = side === "component" ? study.component_side_placements : [];
  const packages = study.placements.filter((item) => item.side === side);
  const rect = (item, className, label) => {
    const [x, y, length, breadth] = item.rect_mm;
    return `<g><title>${esc(item.id.replaceAll("_", " "))}</title><rect class="${className}" x="${esc(x)}" y="${esc(y)}" width="${esc(length)}" height="${esc(breadth)}"/>${label ? `<text x="${esc(x + length / 2)}" y="${esc(y + breadth / 2)}" dominant-baseline="central" text-anchor="middle">${esc(label)}</text>` : ""}</g>`;
  };
  const moduleRect = module
    ? `<g><title>5G reference module outline</title><rect class="modem-part" x="${esc(module[0])}" y="${esc(module[1])}" width="${esc(module[2])}" height="${esc(module[3])}"/><text x="${esc(module[0] + module[2] / 2)}" y="${esc(module[1] + module[3] / 2)}" dominant-baseline="central" text-anchor="middle">5G</text></g>`
    : "";
  return `<figure class="memory-board"><figcaption>${side === "component" ? "Component side" : "Reverse side"}</figcaption><svg role="img" aria-label="${side === "component" ? "Four reference memory packages beside existing planning blocks" : module ? "Four reference memory packages and a 5G outline on the reverse board side" : "Four reference memory packages on the reverse board side"}" viewBox="0 0 ${esc(width)} ${esc(height)}"><rect class="board-outline" x="0" y="0" width="${esc(width)}" height="${esc(height)}"/>${existing.map((item) => rect(item, "existing-part", item.id === "compute_soc" ? "SoC" : item.id === "storage_ufs_1tb_reference" ? "UFS" : "")).join("")}${packages.map((item) => rect(item, "memory-part", "16")).join("")}${moduleRect}</svg></figure>`;
}
function sourceLink(reference) {
  const path = reference.split("#", 1)[0];
  return `https://github.com/superflyad/BuildSlate/blob/main/${path.split("/").map(encodeURIComponent).join("/")}`;
}
function filteredParts() {
  return state.assembly.parts.filter(
    (p) =>
      (!state.activeGroup || p.group === state.activeGroup) &&
      (!state.search ||
        `${p.label} ${p.group} ${p.id}`.toLowerCase().includes(state.search)),
  );
}
function renderGroups() {
  const counts = Object.fromEntries(
    groups.map((group) => [
      group,
      state.assembly.parts.filter((p) => p.group === group).length,
    ]),
  );
  document.querySelector("#groups").innerHTML = groups
    .filter((g) => counts[g])
    .map(
      (group) =>
        `<button class="group-item ${state.activeGroup === group ? "selected" : ""}" data-group="${group}" type="button"><span class="swatch" style="--swatch:#${colors[group].toString(16).padStart(6, "0")}"></span><span>${labels[group]}</span><span class="group-count">${counts[group]}</span></button>`,
    )
    .join("");
  document.querySelectorAll("[data-group]").forEach((button) =>
    button.addEventListener("click", () => {
      state.activeGroup =
        state.activeGroup === button.dataset.group
          ? null
          : button.dataset.group;
      state.isolated = null;
      updateVisibility();
      renderGroups();
      renderParts();
      renderDetail();
    }),
  );
}
function renderParts() {
  const parts = filteredParts();
  document.querySelector("#part-count").textContent = `${parts.length} parts`;
  document.querySelector("#parts").innerHTML =
    parts
      .map(
        (p) =>
          `<button class="part-item ${state.selected === p.id ? "selected" : ""}" data-part="${p.id}" type="button"><span class="part-color" style="--swatch:#${colors[p.group].toString(16).padStart(6, "0")}"></span><span class="part-copy"><strong>${esc(p.label)}</strong><small>${esc(labels[p.group])} · ${esc(p.evidence_class.replaceAll("_", " "))}</small></span>${p.active ? "" : '<span class="part-deferred">OFF</span>'}</button>`,
      )
      .join("") || '<p class="empty-list">No components match.</p>';
  document
    .querySelectorAll("[data-part]")
    .forEach((button) =>
      button.addEventListener("click", () => selectPart(button.dataset.part)),
    );
}
function renderDetail() {
  const part = state.assembly.parts.find((p) => p.id === state.selected);
  if (!part) return;
  const proof =
    state.model !== "assembly"
      ? state.proof.parts.find((item) => item.id === part.id)
      : null;
  document.querySelector("#part-detail").className = "detail-body";
  document.querySelector("#part-detail").innerHTML = `
    <div class="eyebrow">${esc(labels[part.group])} / ${esc(part.id)}</div>
    <div class="detail-title-row"><h2>${esc(part.label)}</h2><span class="swatch large" style="--swatch:#${colors[part.group].toString(16).padStart(6, "0")}"></span></div>
    <div class="detail-status">${part.active ? "In current planning model" : "Deferred from current build"}</div>
    <div class="detail-actions">
      <button type="button" data-detail-action="focus">Focus part</button>
      <button type="button" data-detail-action="isolate" aria-pressed="${state.isolated === part.id}">${state.isolated === part.id ? "Show assembly" : "Isolate part"}</button>
    </div>
    <div class="section-heading">Geometry</div>
    <div class="property"><span>Envelope</span><strong>${textBox(part.box_mm)}</strong></div>
    <div class="property"><span>Origin (x, y, z)</span><strong>${part.box_mm.slice(0, 3).join(", ")} mm</strong></div>
    <div class="property"><span>Geometry type</span><strong>${esc((part.shape || "box").replaceAll("_", " "))}</strong></div>
    ${
      proof
        ? `<div class="property"><span>BREP volume</span><strong>${proof.volume_mm3.toLocaleString()} mm³</strong></div>
    <div class="property"><span>Topology</span><strong>${proof.faces} faces · ${proof.edges} edges</strong></div>
    <div class="property"><span>Integrity checks</span><strong>${Object.values(proof.checks).filter(Boolean).length}/${Object.keys(proof.checks).length} passed</strong></div>
    <div class="property"><span>Solid intersections</span><strong>${proof.interference_ids.length}</strong></div>
    <div class="property"><span>Contacts and gaps ≤0.5 mm</span><strong>${proof.nominal_gap_ids.length}</strong></div>
    <div class="property"><span>Camera path findings</span><strong>${proof.optical_path_ids.length}</strong></div>
    <div class="property"><span>Keepout conflicts</span><strong>${proof.keepout_ids.length}</strong></div>
    ${proof.nominal_gap_ids.length ? `<p class="detail-note">Nominally near: ${esc(proof.nominal_gap_ids.join(", "))}</p>` : ""}
    ${proof.keepout_ids.length ? `<p class="detail-note">Reserved regions: ${esc(proof.keepout_ids.join(", "))}</p>` : ""}
    ${proof.reservation_conflict_ids.length ? `<p class="detail-note">Reservation overlap: ${esc(proof.reservation_conflict_ids.join(", "))}</p>` : ""}`
        : ""
    }
    <div class="section-heading">Engineering basis</div>
    <div class="property"><span>Evidence class</span><strong>${esc(part.evidence_class.replaceAll("_", " "))}</strong></div>
    <div class="source-path"><span>Source</span><a href="${sourceLink(part.source)}" target="_blank" rel="noopener noreferrer"><code>${esc(part.source)}</code></a></div>
    ${part.geometry_source ? `<div class="source-path"><span>Geometry basis · ${esc(part.geometry_evidence_class.replaceAll("_", " "))}</span><a href="${sourceLink(part.geometry_source)}" target="_blank" rel="noopener noreferrer"><code>${esc(part.geometry_source)}</code></a></div>` : ""}
    ${part.notes ? `<div class="detail-note">${esc(part.notes.replaceAll("_", " "))}</div>` : ""}
    <p class="detail-caveat">${esc(state.assembly.caveat)}</p>`;
}
function proofPartButton(id) {
  const proofModel = state.model === "assembly" ? "concept" : state.model;
  const part = state.assets[proofModel].data.parts.find(
    (item) => item.id === id,
  );
  return `<button type="button" class="proof-part" data-proof-part="${esc(id)}">${esc(part?.label || id)}</button>`;
}
function renderProof() {
  const proof = state.proof;
  const summary = proof.summary;
  const proofModel = state.model === "assembly" ? "concept" : state.model;
  const proofTitles = {
    concept: "Baseline concept",
    memory8: "Eight-package reference",
    compact8: "Compact eight-package reference",
    phonefit: "Rejected phone layout",
    compactphone: "Compact memory and modem outline",
    usbfit: "USB connector outline",
    batteryfit: "Battery pack conflict",
  };
  const proofFiles = {
    concept: "proof.json",
    memory8: "memory-8x16-proof.json",
    compact8: "memory-8x16-compact-proof.json",
    phonefit: "phone-fit-conflict-proof.json",
    compactphone: "phone-fit-compact-outline-proof.json",
    usbfit: "usb4525-outline-proof.json",
    batteryfit: "lp4473109-pack-outline-proof.json",
  };
  document.querySelector("#proof-method").textContent =
    `${proofTitles[proofModel]} · ${proof.method}`;
  const rawLink = document.querySelector("#proof-raw-link");
  rawLink.href = `${import.meta.env.BASE_URL}${proofFiles[proofModel]}`;
  rawLink.textContent = `${proofTitles[proofModel]} proof JSON`;
  document.querySelector("#proof-summary").innerHTML = [
    [
      "Solids checked",
      `${summary.parts_checked}/${state.assets[proofModel].data.parts.length}`,
    ],
    ["STEP round trip", summary.step_roundtrip_passed ? "PASS" : "FAIL"],
    ["Integrity", summary.integrity_passed ? "PASS" : "FAIL"],
    ["Solid intersections", summary.interferences],
    ["Nominal contacts", summary.nominal_contacts],
    ["Gaps ≤0.5 mm", summary.small_nominal_gaps],
    ["Camera path conflicts", summary.optical_model_conflicts],
    ["Keepout conflicts", summary.keepout_conflicts],
    ["Reservation overlaps", summary.reservation_conflicts],
    ["Stack failures", summary.stack_failures],
    ["Unverified parts", summary.unverified_parts],
  ]
    .map(
      ([label, value]) =>
        `<div><strong>${value}</strong><span>${label}</span></div>`,
    )
    .join("");
  const memoryStudy = proof.memory_study;
  document.querySelector("#proof-memory-study").innerHTML =
    (memoryStudy
      ? `<div class="gate-item"><strong>Eight-package outline</strong><span>${esc(memoryStudy.status.replaceAll("_", " "))} · ${esc(memoryStudy.minimum_screened_planar_gap_mm)} mm minimum screened planar gap</span></div><div class="gate-item"><strong>PCB stack screen</strong><span>${esc(memoryStudy.floorplan_board_thickness_mm)} mm provisional floorplan and ${esc(memoryStudy.mechanical_board_height_mm)} mm mechanical board · ${esc(memoryStudy.stack_issues.join("; ") || "internal geometry aligned; fabricator review required")}</span></div>`
      : "") +
    (proof.phone_extension
      ? `<div class="gate-item"><strong>Phone layout rejected</strong><span>Expanded board ${esc(proof.phone_extension.board_global_box_mm[3])} × ${esc(proof.phone_extension.minimum_whole_mm_board_width)} mm; board conflicts: ${esc(proof.phone_extension.board_3d_conflicts.join(", "))}; module conflicts: ${esc(proof.phone_extension.module_3d_conflicts.join(", "))}. Inspect the solid intersections below.</span></div>`
      : "");
  document.querySelector("#proof-intersections").innerHTML =
    proof.intersections
      .filter((item) => item.kind === "interference")
      .map(
        (item) =>
          `<div class="proof-item">${proofPartButton(item.first)}<span>↔</span>${proofPartButton(item.second)}<small>${item.volume_mm3} mm³ overlap</small></div>`,
      )
      .join("") ||
    '<p class="muted">No positive volume intersections at nominal concept positions. Tolerances and flex routing are not modeled.</p>';
  const gapItem = (item) =>
    `<div class="proof-item">${proofPartButton(item.first)}<span>↔</span>${proofPartButton(item.second)}<small>${item.kind === "contact" ? "nominal contact" : `${item.distance_mm.toFixed(3)} mm nominal gap`}</small></div>`;
  const smallGaps = proof.nominal_gaps
    .filter((item) => item.kind === "small_gap")
    .sort((first, second) => first.distance_mm - second.distance_mm);
  const contacts = proof.nominal_gaps.filter((item) => item.kind === "contact");
  document.querySelector("#proof-nominal-gaps").innerHTML =
    `<details class="coverage-item" open><summary><strong>Gaps through 0.5 mm</strong><span class="coverage-tag">${smallGaps.length}</span></summary><div class="proof-list">${smallGaps.map(gapItem).join("") || '<p class="muted">No small nominal gaps.</p>'}</div></details>` +
    `<details class="coverage-item"><summary><strong>Nominal contacts</strong><span class="coverage-tag">${contacts.length}</span></summary><div class="proof-list">${contacts.map(gapItem).join("") || '<p class="muted">No nominal contacts.</p>'}</div></details>`;
  document.querySelector("#proof-optical-paths").innerHTML = proof.optical_paths
    .map(
      (item) =>
        `<div class="proof-item">${proofPartButton(item.camera_id)}<span>↔</span>${proofPartButton(item.blocking_part_id)}<small>${item.solid_overlap_mm3} mm³ of the nominal pupil prism intersects the concept solid (${item.pupil_prism_overlap_percent}%). Modeled aperture radial margin ${item.aperture_radial_margin_mm} mm. Supplier optical construction and physical performance are unverified.</small></div>`,
    )
    .join("");
  document.querySelector("#proof-reservations").innerHTML = proof.intersections
    .filter((item) => item.kind === "reservation_conflict")
    .map(
      (item) =>
        `<div class="proof-item">${proofPartButton(item.first)}<span>↔</span>${proofPartButton(item.second)}<small>${item.volume_mm3} mm³ reserved volume</small></div>`,
    )
    .join("");
  document.querySelector("#proof-keepouts").innerHTML = proof.keepout_conflicts
    .map(
      (item) =>
        `<div class="proof-item">${proofPartButton(item.part_id)}<small>${esc(item.keepout_id.replaceAll("_", " "))} · ${item.overlap_area_mm2} mm²</small></div>`,
    )
    .join("");
  document.querySelector("#proof-zones").innerHTML = proof.zones
    .map(
      (zone) =>
        `<div class="proof-zone"><strong>${esc(zone.id.replaceAll("_", " "))}</strong><span class="proof-status ${esc(zone.status)}">${esc(zone.status)}</span><small>${zone.total_mm.toFixed(2)} mm · ${zone.margin_mm.toFixed(2)} mm margin</small></div>`,
    )
    .join("");
  document.querySelector("#proof-roles").innerHTML = proof.roles
    .map(
      (role) => `<details class="coverage-item">
        <summary><strong>${esc(role.id.replaceAll("_", " "))}</strong><span class="coverage-tag">${role.missing_evidence.length} gaps</span></summary>
        <p>Geometry integrity ${role.geometry_integrity_passed ? "passed" : "failed"} · ${role.keepout_count} keepout findings · ${esc(role.source_representation)} source representation</p>
        <div class="coverage-parts">${role.part_ids.map(proofPartButton).join("")}</div>
        <p>Still needed:</p><ul class="proof-unknowns">${role.missing_evidence.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
      </details>`,
    )
    .join("");
  document.querySelector("#proof-caveat").textContent =
    `${proof.caveat} ${state.assets[proofModel].data.caveat}`;
}
function renderHardware() {
  const report = state.hardware;
  const design = report.requirements.filter(
    (item) => item.stage === "design_release",
  );
  const evt0 = report.requirements.filter(
    (item) => item.stage === "functional_evt0",
  );
  const phone = report.requirements.filter(
    (item) => item.stage === "phone_function",
  );
  document.querySelector("#hardware-summary").innerHTML = [
    ["Design release", report.design_release],
    ["Functional EVT0", report.functional_evt0],
    ["Working phone", report.phone_function],
    ["Schematic ERC", design.find((item) => item.id === "erc_report").status],
    ["Routed PCB DRC", design.find((item) => item.id === "routed_pcb").status],
    ["Power design proof", report.power_safety.status],
    ["Thermal design proof", report.thermal_release.status],
    ["RF design proof", report.rf_release.status],
    ["Interconnect pin map", report.interconnect_release.status],
    ["Public platform fit", report.platform_fit.status],
    ["Display active-area fit", report.display_fit.status],
    ["Storage integration", report.storage_fit.integration_status],
    ["Battery integration", report.battery_fit.integration_status],
    ["USB port to board", report.usb_fit.status],
    ["5G reference outline", report.cellular_reference_fit.status],
    ["128 GB memory package", report.memory_package_fit.integration_status],
    ["Firmware bundle integrity", report.firmware_bundle.status],
    [
      "Camera model paths",
      `${state.proof.summary.optical_model_conflicts}/${state.proof.optical_paths.length} modeled obstructions; unqualified`,
    ],
    [
      "Selected roles",
      `${report.selected_roles.filter((item) => item.selected).length}/${report.selected_roles.length}`,
    ],
    [
      "Evidence records",
      `${report.requirements.filter((item) => item.status === "accepted").length}/${report.requirements.length}`,
    ],
  ]
    .map(
      ([label, value]) =>
        `<div><strong class="hardware-status">${esc(value.replaceAll("_", " "))}</strong><span>${label}</span></div>`,
    )
    .join("");
  const platform = report.platform_fit;
  const memoryBus = report.memory_package_fit.bus_topology_screen;
  const obsolete32 = report.memory_package_fit.obsolete_32gb_reference;
  const compact16 = report.memory_package_fit.compact_16gb_reference;
  const adataUnits = report.memory_package_fit.adata_unit_reconciliation;
  const oemEvidence = (item) =>
    item.observed_oem_memory_gb === null
      ? "no reviewed OEM configuration"
      : `<a href="${esc(item.observed_oem_source)}" target="_blank" rel="noopener noreferrer">${esc(item.observed_oem_product)}${item.observed_oem_product_sku ? ` ${esc(item.observed_oem_product_sku)}` : ""}: ${esc(item.observed_oem_memory_gb)} GB</a> (${item.observed_oem_memory_placement === "unspecified" ? "package placement unpublished" : esc(item.observed_oem_memory_placement.replaceAll("_", " "))})${item.observed_oem_service_source ? ` · <a href="${esc(item.observed_oem_service_source)}" target="_blank" rel="noopener noreferrer">HP board ${esc(item.observed_oem_board_spare_part)}</a>` : ""}${item.physical_package_source ? ` · <a href="${esc(item.physical_package_source)}" target="_blank" rel="noopener noreferrer">physical package analysis</a>` : ""}`;
  document.querySelector("#hardware-platforms").innerHTML =
    `<div class="gate-item"><strong>Decision</strong><span>${esc(platform.decision)}</span></div>` +
    `<div class="gate-item"><strong>Closest reviewed X2 OEM configuration</strong><span>${esc(platform.largest_reviewed_x2_oem_part)} with ${esc(platform.largest_reviewed_x2_oem_memory_gb)} GB system memory; ${esc(platform.remaining_to_memory_floor_gb)} GB short of Slate's 128 GB floor. This is a laptop board, not a Slate phone design.</span></div>` +
    platform.reviewed_external_128gb_oem_configurations
      .map(
        (item) =>
          `<div class="gate-item"><strong>Configured 128 GB laptop reference</strong><span><a href="${esc(item.source)}" target="_blank" rel="noopener noreferrer">${esc(item.product)} ${esc(item.product_sku)}</a> lists ${esc(item.memory_gb)} GB with ${esc(item.part)}. This establishes a retail laptop configuration, not a selected Slate compute package, memory topology, or phone integration.</span></div>`,
      )
      .join("") +
    platform.candidates
      .map(
        (item) =>
          `<div class="gate-item"><strong>${esc(item.id.replaceAll("_", " "))}</strong><span>${item.public_maximum_memory_gb} GB public maximum · ${item.public_configured_memory_gb === null ? "no configured capacity in platform brief" : `${item.public_configured_memory_gb} GB brief configuration`} · ${oemEvidence(item)} · ${item.integrated_phone_path ? "integrated phone path" : "no integrated phone path"} · <a href="${esc(item.source)}" target="_blank" rel="noopener noreferrer">source</a></span></div>`,
      )
      .join("") +
    platform.candidates
      .filter((item) => item.module_outline_mm !== null)
      .map((item) => {
        const height =
          item.module_height_mm === null
            ? ""
            : `${esc(item.module_height_mm)} mm module height ${item.module_height_fits_body ? "fits within" : `is ${esc(item.module_height_over_body_mm)} mm beyond`} the ${esc(platform.slate_external_thickness_mm)} mm external body before carrier and cooling. `;
        const mass =
          item.module_nominal_mass_g === null
            ? ""
            : `${esc(item.module_nominal_mass_g)} g nominal module mass; its published lower tolerance bound leaves ${esc(item.device_mass_remaining_at_module_min_g)} g under Slate's ${esc(platform.slate_device_mass_ceiling_g)} g whole-device ceiling. `;
        const topology =
          item.published_memory_arrangement === null
            ? ""
            : `Manufacturer module memory: ${esc(item.published_memory_arrangement.package_count)} × ${esc(item.published_memory_arrangement.package_capacity_gb)} GB LPDDR5X packages on a ${esc(item.published_memory_arrangement.module_bus_width_bits)}-bit bus. This does not disclose an X2 channel/rank map. `;
        const power = `${esc(item.published_power_lower_bound_w)} W ${item.published_power_lower_bound_basis === "tdp_range" ? "published TDP" : "advertised power"} lower bound, ${esc(item.published_power_lower_bound_over_slate_w)} W relative to Slate's ${esc(platform.slate_sustained_screen_w)} W sustained screen. `;
        const stock =
          item.stock_power_modes_w === null
            ? ""
            : `Documented stock modes ${esc(item.stock_power_modes_w.join("/"))} W; the lowest is ${esc(item.minimum_stock_mode_over_slate_w)} W above Slate's screen. <a href="${esc(item.stock_modes_source)}" target="_blank" rel="noopener noreferrer">Mode guide</a>. `;
        const detailed =
          item.detailed_datasheet_source === null
            ? ""
            : `<a href="${esc(item.detailed_datasheet_source)}" target="_blank" rel="noopener noreferrer">Detailed datasheet ${esc(item.detailed_datasheet_revision)}</a>. `;
        return `<div class="gate-item"><strong>${esc(item.id.replaceAll("_", " "))} physical screen</strong><span>${esc(item.module_outline_mm.join(" × "))} mm bare module face · ${item.module_outline_fits_body_face ? "fits the outer body face" : "exceeds the outer body face"} (${esc(platform.slate_body_face_mm.join(" × "))} mm) · ${item.module_outline_fits_current_board_face ? "fits" : `exceeds by ${esc(item.module_over_current_board_mm.join(" × "))} mm`} the current ${esc(platform.slate_current_board_face_mm.join(" × "))} mm PCB face. ${item.module_outline_fits_with_battery_reference ? "A nonoverlapping position exists" : "No nonoverlapping position exists"} with the current raw-cell battery reference inside the ${esc(platform.slate_internal_boundary_mm.slice(2).join(" × "))} mm internal boundary. ${height}${mass}${topology}${power}${stock}These screens exclude carrier, connector, cooling, and clearance; power figures are published bounds or modes, not measured draw. ${detailed}<a href="${esc(item.source)}" target="_blank" rel="noopener noreferrer">Manufacturer specification</a></span></div>`;
      })
      .join("");
  document.querySelector("#hardware-parts").innerHTML =
    `<div class="gate-item"><strong>Incoming physical inspection</strong><span>Current B00 upper limits: ${esc(report.evt0_campaign.incoming_inspection_limits.length_mm)} × ${esc(report.evt0_campaign.incoming_inspection_limits.width_mm)} × ${esc(report.evt0_campaign.incoming_inspection_limits.thickness_mm)} mm external dimensions and ${esc(report.evt0_campaign.incoming_inspection_limits.mass_g)} g whole-device mass. ${report.evt0_campaign.missing_tests.includes("B00") ? "No B00 pass is credited to the current campaign." : "A B00 objective pass is credited to the current campaign."} An oversized result is a physical failure; a reported pass is rejected. <a href="https://github.com/superflyad/BuildSlate/blob/main/validation/evt0/README.md" target="_blank" rel="noopener noreferrer">Inspection contract</a></span></div>` +
    `<div class="gate-item"><strong>Released part set</strong><span>${esc(report.part_selection.status)}${report.part_selection.errors.length ? ` · ${esc(report.part_selection.errors.join("; "))}` : ""} · <a href="https://github.com/superflyad/BuildSlate/blob/main/docs/engineering/selected_bom_proof.md" target="_blank" rel="noopener noreferrer">Selection proof</a></span></div>` +
    `<div class="gate-item"><strong>Platform reference and memory map</strong><span>${esc(report.platform_reference.status)} · ${report.platform_reference.status === "pass" ? `${esc(report.platform_reference.memory_package_count)} memory packages · ${esc(report.platform_reference.memory_channel_width_bits)} controller data bits · ${report.platform_reference.memory_placement === "board" ? `${esc(report.platform_reference.memory_data_lane_count)} board data lanes and ${esc(report.platform_reference.memory_rank_select_count)} rank selects checked against the electrical netlist` : "on-package internal wiring requires supplier evidence"}` : esc(report.platform_reference.errors.join("; "))}</span></div>` +
    `<div class="gate-item"><strong>Power design proof</strong><span>${esc(report.power_safety.status)} · ${esc(report.power_safety.errors.join("; "))}</span></div>` +
    `<div class="gate-item"><strong>Thermal design proof</strong><span>${esc(report.thermal_release.status)} · ${esc(report.thermal_release.errors.join("; "))}</span></div>` +
    `<div class="gate-item"><strong>RF design proof</strong><span>${esc(report.rf_release.status)} · ${esc(report.rf_release.errors.join("; "))}</span></div>` +
    `<div class="gate-item"><strong>Interconnect pin map</strong><span>${esc(report.interconnect_release.status)} · ${esc(report.interconnect_release.errors.join("; "))}</span></div>` +
    `<div class="gate-item"><strong>Firmware bundle integrity</strong><span>${esc(report.firmware_bundle.status)} · ${esc(report.firmware_bundle.errors.join("; "))}</span></div>` +
    `<div class="gate-item"><strong>Assembly procedure proof</strong><span>${esc(report.assembly_procedure.status)} · ${esc(report.assembly_procedure.errors.join("; "))} · <a href="https://github.com/superflyad/BuildSlate/blob/main/docs/engineering/build_procedure_proof.md" target="_blank" rel="noopener noreferrer">release contract</a></span></div>` +
    `<div class="gate-item"><strong>First-power safety proof</strong><span>${esc(report.bench_safety.status)} · ${esc(report.bench_safety.errors.join("; "))}</span></div>` +
    `<div class="gate-item"><strong>1 TB UFS candidate</strong><span>${esc(report.storage_fit.manufacturer_part_number)} · ${esc(report.storage_fit.package_mm.join(" × "))} mm · ${esc(report.storage_fit.outline_fit)} outline fit · ${esc(report.storage_fit.board_boundary_clearance_mm)} mm board-edge clearance · <a href="${esc(report.storage_fit.source)}" target="_blank" rel="noopener noreferrer">manufacturer brief</a></span></div>` +
    `<div class="gate-item"><strong>Storage integration blockers</strong><span>${esc(report.storage_fit.rails.map((rail) => `${rail.id}: ${rail.status} (${rail.required_voltage_v.join("–")} V)`).join("; "))} · ${esc(report.storage_fit.missing_design_evidence.join("; "))}</span></div>` +
    `<div class="gate-item"><strong>Battery candidate geometry</strong><span>${esc(report.battery_fit.product)} cell box ${esc(report.battery_fit.cell_box_volume_mm3)} mm³ versus ${esc(report.battery_fit.complete_pack_allocation_mm3)} mm³ complete-pack allocation; concept pack envelope ${esc(report.battery_fit.concept_pack_envelope_mm3)} mm³. <a href="${esc(report.battery_fit.source)}" target="_blank" rel="noopener noreferrer">Manufacturer listing</a></span></div>` +
    `<div class="gate-item"><strong>Battery sourcing</strong><span>${esc(report.battery_fit.supplier_path_finding)} The listed cell remains a geometry benchmark; no Slate pack is selected. <a href="${esc(report.battery_fit.supplier_path_source)}" target="_blank" rel="noopener noreferrer">Enovix filing</a></span></div>` +
    `<div class="gate-item"><strong>Battery charge evidence</strong><span>No published charge limit for this cell. The listed ${esc(report.battery_fit.public_discharge_category)} band is for continuous discharge. ${esc(report.battery_fit.missing_design_evidence.join("; "))}</span></div>` +
    `<div class="gate-item"><strong>Drawing-based 6 Ah pack rejected</strong><span>LiPol ${esc(report.battery_fit.lipol_pack_screen.mpn)} is a published ${esc(report.battery_fit.lipol_pack_screen.pack_body_mm.join(" × "))} mm pack body with PCM, ${esc(report.battery_fit.lipol_pack_screen.nominal_body_over_allocation_mm3)} mm³ above the entire current pack allocation. At the existing tray origin it intersects the board, camera, speaker, and other planning solids. Its specified ${esc(report.battery_fit.lipol_pack_screen.maximum_charge_current_a)} A charge limit permits at most ${esc(report.battery_fit.lipol_pack_screen.maximum_charge_power_at_specified_voltage_w)} W at the PDF's ${esc(report.battery_fit.lipol_pack_screen.maximum_charge_voltage_v)} V limit; ${esc(report.battery_fit.lipol_pack_screen.maximum_continuous_discharge_current_a)} A at nominal voltage is ${esc(report.battery_fit.lipol_pack_screen.nominal_discharge_power_w)} W, below the ${esc(report.battery_fit.lipol_pack_screen.slate_sustained_compute_screen_w)} W compute screen before other loads. The PCM trip band is ${esc(report.battery_fit.lipol_pack_screen.pcm_overcurrent_detection_a.join("–"))} A and no NTC is listed. The product page's ${esc(report.battery_fit.lipol_pack_screen.website_listed_charge_voltage_v)} V listing conflicts with the PDF's ${esc(report.battery_fit.lipol_pack_screen.maximum_charge_voltage_v)} V. <a href="?model=batteryfit&tab=proof">Inspect CAD collisions</a> · <a href="${esc(report.battery_fit.lipol_pack_screen.drawing_source)}" target="_blank" rel="noopener noreferrer">manufacturer drawing</a></span></div>` +
    `<div class="gate-item"><strong>USB port interconnect</strong><span>The assumed port and main board are ${esc(report.usb_fit.minimum_box_separation_mm)} mm apart. Their clear corridor at board height is only ${esc(report.usb_fit.current_clear_corridor_width_mm)} mm wide; a full-port-width carrier crosses the pack envelope by ${esc(report.usb_fit.full_width_carrier_battery_envelope_overlap_mm.join(" × "))} mm. Shifting the port to the board edge would miss the current frame aperture by ${esc(report.usb_fit.shifted_port_frame_aperture_overrun_mm)} mm. These are assumed envelopes, not a routed or mounted connector. ${esc(report.usb_fit.candidate_mpn)} is a public candidate for a ${esc(report.usb_fit.candidate_pcb_thickness_mm)} mm PCB. Its detailed specification limits operation to ${esc(report.usb_fit.maximum_operating_voltage_v)} V and the product page lists ${esc(report.usb_fit.maximum_connector_current_a)} A. The ${esc(report.usb_fit.wired_charge_target_w)} W headline reaches their arithmetic ceiling and is not approved. <a href="${esc(report.usb_fit.source)}" target="_blank" rel="noopener noreferrer">Product page</a> · <a href="${esc(report.usb_fit.rating_source)}" target="_blank" rel="noopener noreferrer">detailed specification</a></span></div>` +
    `<div class="gate-item"><strong>Drawing-based USB outline</strong><span>The public ${esc(report.usb_fit.gct_candidate_outline.mpn)} drawing envelope leaves ${esc(report.usb_fit.gct_candidate_outline.board_gap_y_mm)} mm to the main board and ${esc(report.usb_fit.gct_candidate_outline.board_overlap_x_mm)} mm of shared width. Centering its ${esc(report.usb_fit.gct_candidate_outline.box_mm[5])} mm profile in the current frame opening overruns the aperture by ${esc(report.usb_fit.gct_candidate_outline.frame_aperture_vertical_overrun_mm.join(" / "))} mm below / above. The STEP is an editable bounding envelope; shell stakes make this a conservative collision screen, not a released connector model. <a href="?model=usbfit&tab=proof">Inspect the CAD study</a> · <a href="${esc(report.usb_fit.gct_candidate_outline.source)}" target="_blank" rel="noopener noreferrer">manufacturer listing</a> · <a href="${esc(report.usb_fit.gct_candidate_outline.drawing_source)}" target="_blank" rel="noopener noreferrer">manufacturer drawing</a></span></div>` +
    `<div class="gate-item"><strong>Display geometry conflict</strong><span>Target ${esc(report.display_fit.target_diagonal_in)} in ${esc(report.display_fit.target_aspect_ratio)} needs an active rectangle of ${esc(report.display_fit.target_active_mm.join(" × "))} mm. The body is ${esc(report.display_fit.device_face_mm.join(" × "))} mm and the CAD display reserve is ${esc(report.display_fit.cad_display_reserve_mm.join(" × "))} mm. The active short side exceeds the body by ${esc(report.display_fit.short_side_overrun_mm.device_face)} mm and the reserve by ${esc(report.display_fit.short_side_overrun_mm.cad_reserve)} mm. ${esc(report.display_fit.resolution_px.join(" × "))} pixels are ${esc(report.display_fit.resolution_aspect_ratio)}, not the declared ${esc(report.display_fit.target_aspect_ratio)}. Design release stays blocked. <a href="https://github.com/superflyad/BuildSlate/blob/main/docs/engineering/display_geometry_fit.md" target="_blank" rel="noopener noreferrer">Geometry proof</a></span></div>` +
    `<div class="gate-item"><strong>Drawing-based display candidate rejected</strong><span>${esc(report.display_fit.drawing_candidate.supplier)} ${esc(report.display_fit.drawing_candidate.part_number)} is a ${esc(report.display_fit.drawing_candidate.diagonal_in)} in ${esc(report.display_fit.drawing_candidate.pixel_aspect_ratio)} touch AMOLED. Its published ${esc(report.display_fit.drawing_candidate.panel_outline_mm.join(" × "))} mm panel outline exceeds the CAD reserve by ${esc(report.display_fit.drawing_candidate.nominal_short_side_reserve_overrun_mm)} mm on the short side. It also misses the approved 7.5 in 16:10 format. The A0 specification is preliminary; flex, tolerances, and integration remain unqualified. No display is selected. <a href="${esc(report.display_fit.drawing_candidate.source)}" target="_blank" rel="noopener noreferrer">Manufacturer specification</a></span></div>` +
    `<div class="gate-item"><strong>Second display drawing also blocked</strong><span>${esc(report.display_fit.drawing_alternative.supplier)} ${esc(report.display_fit.drawing_alternative.part_number)} has a ${esc(report.display_fit.drawing_alternative.panel_outline_mm.slice(0, 2).join(" × "))} mm panel planform. Its short side exceeds the current display reserve by ${esc(report.display_fit.drawing_alternative.nominal_short_side_reserve_overrun_mm)} mm nominally and ${esc(report.display_fit.drawing_alternative.worst_case_short_side_reserve_overrun_mm)} mm at the published panel limit. The ${esc(report.display_fit.drawing_alternative.panel_outline_mm[2])} mm profile excludes the full flex and component region. Its 7 in 16:9 format requires an approved product change; no display is selected. <a href="${esc(report.display_fit.drawing_alternative.source)}" target="_blank" rel="noopener noreferrer">Manufacturer drawing</a></span></div>` +
    `<div class="gate-item"><strong>128 GB memory geometry</strong><span>${esc(report.memory_package_fit.planning_sites)} assumed 32 GB sites; exact public ${esc(report.memory_package_fit.public_reference_part)} is ${esc(report.memory_package_fit.public_reference_capacity_gb)} GB and ${esc(report.memory_package_fit.public_reference_package_mm.join(" × "))} mm. It needs ${esc(report.memory_package_fit.required_public_reference_packages)} packages for 128 GB; the current sites fit neither its outline nor height. These separate memory boxes do not represent the observed X2 48 GB memory-on-package configuration. <a href="${esc(report.memory_package_fit.source)}" target="_blank" rel="noopener noreferrer">Manufacturer part</a></span></div>` +
    `<div class="gate-item"><strong>Compact 16 GB memory outline</strong><span>Micron ${esc(compact16.part_number)} is cataloged as ${esc(compact16.public_part_status.replaceAll("_", " "))}: ${esc(compact16.package_mm.join(" × "))} mm, 561 balls, x64. Rotated, its outline fits each current 14 × 10 mm planning site, but its body is ${esc(compact16.nominal_height_over_existing_blocks_mm)} mm above the modeled height. Eight packages total 128 GB and need ${esc(compact16.additional_package_sites_required)} added sites. The two-sided outline study has ${esc(compact16.placement_study.minimum_screened_planar_gap_mm)} mm minimum screened planar gap; eight independent x64 links need ${esc(compact16.independent_bus_width_bits)} data bits, beyond the X2 bus. Procurement, shared-channel support, routing, and boot are unverified. This part is not selected, and the current 3D memory variant depicts a different package. <a href="${esc(compact16.source)}" target="_blank" rel="noopener noreferrer">Micron catalog</a> · <a href="https://github.com/superflyad/BuildSlate/blob/main/docs/engineering/memory_package_fit.md" target="_blank" rel="noopener noreferrer">Geometry proof</a></span></div>` +
    adataUnits.parts
      .map(
        (item) =>
          `<div class="gate-item"><strong>ADATA ${esc(item.part_number)} unit check</strong><span>The <a href="${esc(item.source_us)}" target="_blank" rel="noopener noreferrer">US listing</a> labels this ${esc(item.us_labeled_capacity_gb)} GB, but its ${esc(item.organization)} organization is ${esc(item.uk_labeled_density_gbit)} Gb = ${esc(item.reconciled_package_capacity_gb)} GB, matching the <a href="${esc(item.source_uk)}" target="_blank" rel="noopener noreferrer">UK listing</a>. Four packages provide ${esc(item.four_package_capacity_gb)} GB. ${esc(item.packages_for_target)} packages would be needed arithmetically for 128 GB, and their independent x32 lanes would require ${esc(item.independent_data_width_bits)} data bits. The ${esc(item.package_outline_mm.join(" × "))} mm outline does not fit the four planning sites. No X2 topology or procurement is qualified.</span></div>`,
      )
      .join("") +
    `<div class="gate-item"><strong>Exact 32 GB package rejected</strong><span>${esc(obsolete32.part_number)} is a ${esc(obsolete32.package_mm.join(" × "))} mm, ${esc(obsolete32.public_part_status)} Micron part. Four reach 128 GB by capacity, but none fit the current 14 × 10 mm sites. Four independent x64 connections need ${esc(obsolete32.independent_bus_width_bits)} data bits against the X2 Extreme's ${esc(memoryBus.controller_bus_width_bits)}-bit bus. This is not a selected part. <a href="${esc(obsolete32.source)}" target="_blank" rel="noopener noreferrer">Manufacturer status</a></span></div>` +
    `<div class="gate-item"><strong>128 GB bus topology</strong><span>Eight x${esc(memoryBus.public_reference_package_bus_width_bits)} packages would need ${esc(memoryBus.independent_connection_width_bits)} data bits if each had an independent host connection; the X2 Extreme lists ${esc(memoryBus.controller_bus_width_bits)} bits. A supplier-qualified shared-channel or other topology is required. <a href="${esc(memoryBus.controller_source)}" target="_blank" rel="noopener noreferrer">Controller brief</a></span></div>` +
    report.memory_package_fit.x2_controller_comparison
      .map(
        (item) =>
          `<div class="gate-item"><strong>${esc(item.part)} direct memory bus screen</strong><span>${esc(item.controller_bus_width_bits)}-bit controller · ${item.plans.map((plan) => `${esc(plan.package_count)} × ${esc(plan.package_capacity_gb)} GB x${esc(plan.package_bus_width_bits)} (${esc(plan.package_status)}): ${esc(plan.independent_host_width_bits)} bits, ${esc(plan.excess_over_controller_bits)} beyond the controller`).join("; ")}. These are arithmetic screens of reference packages, not supported X2 topologies. <a href="${esc(item.source)}" target="_blank" rel="noopener noreferrer">Qualcomm brief</a></span></div>`,
      )
      .join("") +
    `<div class="gate-item"><strong>Memory integration blockers</strong><span>${esc(report.memory_package_fit.missing_design_evidence.join("; "))}</span></div>` +
    `<div class="gate-item"><strong>Supplier package review</strong><span>${esc(report.part_selection.supplier_packages_unverified.join(", ") || "Verified")}</span></div>` +
    report.selected_roles
      .map(
        (item) =>
          `<div class="gate-item"><strong>${esc(item.id.replaceAll("_", " "))}</strong><span>${item.selected ? `Selected · ${esc(item.mpn)}` : `Selection required${item.reasons.length ? ` · ${esc(item.reasons.join("; "))}` : ""}`}</span></div>`,
      )
      .join("") +
    `<div class="gate-item"><strong>Cellular modem</strong><span>${report.cellular.selected ? "Selected" : esc(report.cellular.status.replaceAll("_", " "))}</span></div>`;
  const cellularFit = report.cellular_reference_fit;
  const cellularGeometry = Object.values(cellularFit.sides).some(
    (side) => side.outline_fits,
  )
    ? "has a nominal outline location on the board; integration remains unqualified"
    : "fits neither side of the current board";
  const cellularSummary = `A ${esc(cellularFit.package_mm.join(" × "))} mm ${esc(cellularFit.candidate)} 5G RedCap reference module ${cellularGeometry} with four larger 16 GB memory outlines per side and an assumed ${esc(cellularFit.assumed_nominal_package_clearance_mm)} mm gap. Voice is optional on this module. It is not selected. <a href="${esc(cellularFit.source)}" target="_blank" rel="noopener noreferrer">Manufacturer specification</a> · <a href="https://github.com/superflyad/BuildSlate/blob/main/docs/engineering/cellular_module_fit.md" target="_blank" rel="noopener noreferrer">Fit method</a>`;
  const boardExtension = cellularFit.reverse_board_extension;
  const boardExtensionSummary = `The first whole-millimeter reverse-side outline fit needs a ${esc(cellularFit.board_outline_mm[0])} × ${esc(boardExtension.minimum_whole_mm_board_width)} mm board, ${esc(boardExtension.increase_from_current_board_mm)} mm wider than the current board. The expanded board intersects the ${esc(boardExtension.board_3d_conflicts.join(", ").replaceAll("_placeholder", "").replaceAll("_concept", "").replaceAll("_", " "))}; the module itself intersects the ${esc(boardExtension.module_3d_conflicts.join(", ").replaceAll("_placeholder", "").replaceAll("_", " "))}. <a href="?model=phonefit&tab=proof">Inspect the 3D collision study</a>. This is not a released phone layout.`;
  const compactPhone = report.cellular_compact_memory_fit;
  const compactPlacement = compactPhone.reverse_board_extension;
  const compactSummary = `Shifted ${esc(compactPhone.memory_reference_part)} outlines leave a reverse-side location for the same ${esc(compactPhone.candidate)} module on the existing ${esc(compactPhone.board_outline_mm.slice(0, 2).join(" × "))} mm board. Its local origin is ${esc(compactPlacement.module_local_origin_mm.join(", "))} mm, with a ${esc(compactPhone.assumed_nominal_package_clearance_mm)} mm assumed planar rule and ${esc(compactPlacement.module_bottom_to_rear_cover_mm)} mm nominal rear-cover gap. The full CAD reports ${esc(state.proofs.compactphone.summary.interferences)} positive-volume intersections. <a href="?model=compactphone&tab=proof">Inspect the 3D proof</a>. The modem, 128 GB controller map, routing, RF, power, and tolerance fit are unqualified.`;
  const modemDocs = compactPhone.supplier_design_documents;
  const modemDocsSummary = `Quectel lists <a href="${esc(modemDocs.hardware_design.url)}" target="_blank" rel="noopener noreferrer">Hardware Design v${esc(modemDocs.hardware_design.revision)}</a> and <a href="${esc(modemDocs.reference_design.url)}" target="_blank" rel="noopener noreferrer">Reference Design v${esc(modemDocs.reference_design.revision)}</a>. Both require login; their contents and mounting tolerances have not been reviewed.`;
  document
    .querySelector("#hardware-parts")
    .insertAdjacentHTML(
      "beforeend",
      `<div class="gate-item"><strong>Larger memory and 5G outline</strong><span>${cellularSummary}</span></div><div class="gate-item"><strong>Larger memory board expansion conflict</strong><span>${boardExtensionSummary}</span></div><div class="gate-item"><strong>Compact memory and 5G outline</strong><span>${compactSummary}</span></div><div class="gate-item"><strong>Modem supplier design files</strong><span>${modemDocsSummary}</span></div>`,
    );
  const study = report.memory_package_fit.eight_package_study;
  const compactStudy =
    report.memory_package_fit.compact_16gb_reference.placement_study;
  document.querySelector("#hardware-memory-layout").innerHTML =
    `<p class="muted">Larger reference: eight ${esc(report.memory_package_fit.public_reference_capacity_gb)} GB outlines, ${esc(study.packages_per_side.component)} on the component side and ${esc(study.packages_per_side.reverse)} on the reverse. Minimum screened planar gap ${esc(study.minimum_screened_planar_gap_mm)} mm under an assumed ${esc(study.assumed_planar_clearance_mm)} mm rule.</p>` +
    `<p><a href="?model=memory8&tab=hardware">Open the 3D eight-package model</a></p>` +
    `<div class="memory-board-grid">${memoryBoard(study, "component")}${memoryBoard(study, "reverse")}</div>` +
    `<p class="muted">Compact reference: ${esc(compactStudy.packages_per_side.component)} packages on the component side and ${esc(compactStudy.packages_per_side.reverse)} shifted packages on the reverse. Minimum screened planar gap ${esc(compactStudy.minimum_screened_planar_gap_mm)} mm under the same assumed rule.</p>` +
    `<p><a href="?model=compactphone&tab=proof">Open the compact memory and 5G model</a></p>` +
    `<div class="memory-board-grid">${memoryBoard(compactStudy, "component")}${memoryBoard(compactStudy, "reverse", [...compactPlacement.module_local_origin_mm, ...compactPlacement.module_global_box_mm.slice(3, 5)])}</div>` +
    `<p class="detail-caveat">The floorplan and mechanical model use the same provisional ${esc(study.floorplan_board_thickness_mm)} mm board thickness. Fabrication and two-sided assembly remain unreviewed. ${esc(memoryBus.caveat)} ${esc(study.caveat)} <a href="https://github.com/superflyad/BuildSlate/blob/main/${esc(study.source)}" target="_blank" rel="noopener noreferrer">Larger study coordinates</a> · <a href="https://github.com/superflyad/BuildSlate/blob/main/${esc(compactStudy.source)}" target="_blank" rel="noopener noreferrer">Compact study coordinates</a></p>`;
  const campaign = report.evt0_campaign;
  const group = campaign.coherent_evidence_group;
  document.querySelector("#hardware-campaign").innerHTML = `
    <div class="gate-item"><strong>Campaign gate</strong><span>${esc(campaign.gate.replaceAll("_", " "))}</span></div>
    <div class="gate-item"><strong>128 GB physical memory proof</strong><span>M20 requires a booted, serialized Slate unit: at least 96 GiB resident, full-byte verification, and a timed copy of that allocation. The raw copy rate must match the probe artifact. A one-pass copy rate does not certify DRAM bandwidth or long-term stability. <a href="https://github.com/superflyad/BuildSlate/blob/main/docs/engineering/compute_platform_decision.md#resident-memory-exercise" target="_blank" rel="noopener noreferrer">Test method</a></span></div>
    <div class="gate-item"><strong>Required tests on one unit</strong><span>${campaign.passing_required_tests}/${campaign.required_tests} passed${group ? ` · ${esc(group.unit_id)} / ${esc(group.build_id)}` : " · no unit evidence"}</span></div>
    <div class="gate-item"><strong>Missing or nonpassing tests</strong><span>${esc(campaign.missing_tests.join(", ") || "None")}</span></div>
    <div class="gate-item"><strong>Prerequisite gaps</strong><span>${esc(campaign.prerequisite_gaps.join(", ") || "None")}</span></div>`;
  for (const [selector, items] of [
    ["#hardware-design", design],
    ["#hardware-evt0", evt0],
    ["#hardware-phone", phone],
  ]) {
    document.querySelector(selector).innerHTML = items
      .map(
        (item) =>
          `<div class="gate-item"><strong>${esc(item.title)}</strong><span>${esc(item.status)}${item.reasons.length ? ` · ${esc(item.reasons.join("; "))}` : ""}</span></div>`,
      )
      .join("");
  }
  document
    .querySelector("#hardware-phone")
    .insertAdjacentHTML(
      "beforeend",
      `<div class="gate-item"><strong>Measured call sequence</strong><span>No Slate call log exists. A reviewed phone bundle must show ordered dial or ring and answer events before 30 seconds of uninterrupted connected samples no more than two seconds apart, with uplink and downlink audio counters advancing in every interval. Calling, data, radio-disable, and authorized emergency-lab results must bind to the same serialized EVT0 unit and released design. <a href="https://github.com/superflyad/BuildSlate/blob/main/docs/engineering/phone_function_proof.md" target="_blank" rel="noopener noreferrer">Phone proof contract</a></span></div>`,
    );
  document.querySelector("#hardware-caveat").textContent = report.caveat;
}
function renderCoverageItem(component) {
  const representedParts = (
    state.model === "assembly" ? component.part_ids : component.concept_part_ids
  )
    .map((id) => {
      const label =
        state.assembly.parts.find((part) => part.id === id)?.label || id;
      return `<button type="button" data-cover-part="${esc(id)}">${esc(label)}</button>`;
    })
    .join("");
  return `<details class="coverage-item">
    <summary><strong>${esc(component.id.replaceAll("_", " "))}</strong><span class="coverage-tag">${esc(component.representation)}</span></summary>
    <p>${esc(component.function)}</p>
    <div class="coverage-parts">${representedParts || "No geometry or placement"}</div>
    <code>${esc(component.source)}</code>
  </details>`;
}
function renderProgram() {
  const { summary, gates, blockers } = state.assembly;
  const summaryItems = [
    ["Verified", summary.verified],
    ["Available", summary.available_not_verified],
    ["Modeled", summary.modeled_not_verified],
    ["Blockers", summary.external_blockers],
  ];
  document.querySelector("#program-summary").innerHTML = summaryItems
    .map(
      ([label, value]) =>
        `<div><strong>${value}</strong><span>${label}</span></div>`,
    )
    .join("");
  const coverage = state.assembly.component_coverage;
  const counts = Object.fromEntries(
    ["box", "aggregate", "deferred", "unplaced"].map((kind) => [
      kind,
      coverage.filter((c) => c.representation === kind).length,
    ]),
  );
  document.querySelector("#coverage").innerHTML =
    `<p class="coverage-intro">${coverage.length} library roles · ${state.model !== "assembly" ? "all represented in concept CAD; source evidence status follows" : "source envelope status follows"} · ${counts.box} box modeled · ${counts.aggregate} aggregate · ${counts.deferred} deferred · ${counts.unplaced} unplaced</p>` +
    coverage.map(renderCoverageItem).join("");
  document.querySelector("#zones").innerHTML = Object.entries(
    state.assembly.zones,
  )
    .map(([id, zone]) => {
      const layers = zone.layers || zone.additional_layers || [];
      const total = layers.reduce(
        (sum, layer) => sum + Number(layer.thickness_mm || 0),
        0,
      );
      return `<details class="blocker-item"><summary>${esc(id.replaceAll("_", " "))}</summary><p>${zone.inherits ? `Additional layers on ${esc(zone.inherits.replaceAll("_", " "))}` : `${layers.length} layers · ${total.toFixed(2)} mm nominal sum`}</p><div class="zone-layers">${layers.map((layer) => `<div><span>${esc(layer.id.replaceAll("_", " "))}</span><strong>${layer.thickness_mm} mm</strong></div>`).join("")}</div></details>`;
    })
    .join("");
  document.querySelector("#gates").innerHTML = gates
    .map(
      (g) =>
        `<div class="gate-item"><strong>${esc(g.id.replaceAll("_", " "))}</strong><span>${esc(g.status.replaceAll("_", " "))}</span></div>`,
    )
    .join("");
  document.querySelector("#blockers").innerHTML = blockers
    .map(
      (b, i) =>
        `<details class="blocker-item"><summary><span>${i + 1}</span>${esc(b.id.replaceAll("_", " "))}</summary><p>${esc(b.missing_evidence)}</p><small>Next: ${esc(b.exact_next_action)}</small></details>`,
    )
    .join("");
}
function updateVisibility() {
  for (const part of state.assembly.parts) {
    const mesh = meshes.get(part.id);
    if (!mesh) continue;
    const proof =
      state.model !== "assembly"
        ? state.proof.parts.find((item) => item.id === part.id)
        : null;
    const highlight = state.proofConflicts && proof;
    const tint =
      highlight && proof.interference_ids.length
        ? 0xf16d55
        : highlight && proof.keepout_ids.length
          ? 0xe5a45c
          : highlight && proof.reservation_conflict_ids.length
            ? 0xb598e8
            : state.preview && part.id === "rear_cover"
              ? 0x24364c
              : state.preview && part.id === "cover_glass"
                ? 0x101b2b
                : part.id === "cover_glass"
                  ? 0x557b9f
                  : colors[part.group];
    mesh.material.color.setHex(tint);
    mesh.visible =
      (!state.isolated || part.id === state.isolated) &&
      (!state.activeGroup || part.group === state.activeGroup) &&
      (state.shell || part.group !== "exterior") &&
      (state.glass || part.id !== "cover_glass") &&
      (state.displayLayers || part.group !== "display") &&
      (state.thermalLayers || part.group !== "thermal") &&
      (state.deferred || part.active);
    const spread =
      {
        exterior: 2.8,
        display: 1.9,
        pcb: -0.5,
        compute: 0.7,
        memory: 0.9,
        storage: 0.8,
        power: -1.3,
        camera: -1.7,
        audio: -1.9,
        thermal: 1.1,
        radio: 0.6,
        deferred: -2.1,
      }[part.group] || 0;
    mesh.position.z = baseZ.get(part.id) + spread * state.explode * 9;
    mesh.material.opacity = state.preview
      ? part.group === "exterior" || part.group === "display"
        ? 1
        : 0.96
      : part.id === "cover_glass"
        ? part.id === state.selected
          ? 0.5
          : 0.1
        : part.group === "exterior"
          ? part.id === state.selected
            ? 0.8
            : 0.42
          : part.group === "display"
            ? 0.9
            : 1;
    mesh.material.transparent = mesh.material.opacity < 1;
    mesh.material.depthWrite = mesh.material.opacity >= 1;
    const edges = mesh.userData.featureEdges;
    if (edges) {
      edges.visible = mesh.visible && !state.preview;
      edges.material.opacity =
        part.id === state.selected
          ? 0.85
          : part.group === "exterior"
            ? 0.38
            : 0.55;
    }
  }
  keepoutMeshes.forEach((mesh) => {
    mesh.visible = state.keepouts && !state.isolated;
  });
  if (selectionBox) {
    selectionBox.visible = Boolean(meshes.get(state.selected)?.visible);
    selectionBox.update();
  }
}
function updateSection() {
  if (!state.assembly) return;
  const { axis, fraction, enabled } = state.section;
  const normal = {
    x: [-1, 0, 0],
    y: [0, -1, 0],
    z: [0, 0, -1],
  }[axis];
  sectionPlane.normal.set(...normal);
  const limit = {
    x: state.assembly.extent_mm.length,
    y: state.assembly.extent_mm.width,
    z: state.assembly.extent_mm.thickness,
  }[axis];
  const position = limit * fraction;
  sectionPlane.constant = position;
  const e = state.assembly.extent_mm;
  const corners = {
    x: [
      [position, 0, 0],
      [position, e.width, 0],
      [position, e.width, e.thickness],
      [position, 0, e.thickness],
    ],
    y: [
      [0, position, 0],
      [e.length, position, 0],
      [e.length, position, e.thickness],
      [0, position, e.thickness],
    ],
    z: [
      [0, 0, position],
      [e.length, 0, position],
      [e.length, e.width, position],
      [0, e.width, position],
    ],
  }[axis].map((corner) => new THREE.Vector3(...corner));
  sectionFace.geometry.dispose();
  sectionFace.geometry = new THREE.BufferGeometry().setFromPoints(corners);
  sectionFace.geometry.setIndex([0, 1, 2, 0, 2, 3]);
  sectionEdge.geometry.dispose();
  sectionEdge.geometry = new THREE.BufferGeometry().setFromPoints(corners);
  sectionGuide.visible = enabled;
  const planes = enabled ? [sectionPlane] : [];
  for (const mesh of [...meshes.values(), ...keepoutMeshes]) {
    mesh.material.clippingPlanes = planes;
    for (const child of mesh.children) child.material.clippingPlanes = planes;
  }
  if (selectionBox) selectionBox.material.clippingPlanes = planes;
  document.querySelector("#section-position").disabled = !enabled;
  document.querySelector("#section-value").textContent =
    `${axis.toUpperCase()} ${position.toFixed(1)} mm`;
  document.querySelectorAll("[data-section-axis]").forEach((button) => {
    button.classList.toggle("active", button.dataset.sectionAxis === axis);
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.sectionAxis === axis),
    );
  });
}
function revealPart(part) {
  if (state.activeGroup && state.activeGroup !== part.group) {
    state.activeGroup = null;
    renderGroups();
  }
  if (state.isolated && state.isolated !== part.id) state.isolated = null;
  if (
    state.search &&
    !`${part.label} ${part.group} ${part.id}`
      .toLowerCase()
      .includes(state.search)
  ) {
    state.search = "";
    document.querySelector("#part-search").value = "";
  }
  if (part.group === "exterior") state.shell = true;
  if (part.id === "cover_glass") state.glass = true;
  if (part.group === "display") state.displayLayers = true;
  if (part.group === "thermal") state.thermalLayers = true;
  if (!part.active) state.deferred = true;
  document.querySelector("#shell-toggle").checked = state.shell;
  document.querySelector("#glass-toggle").checked = state.glass;
  document.querySelector("#display-toggle").checked = state.displayLayers;
  document.querySelector("#thermal-toggle").checked = state.thermalLayers;
  document.querySelector("#deferred-toggle").checked = state.deferred;
}
function selectPart(id) {
  const part = state.assembly.parts.find((p) => p.id === id);
  if (!part) return;
  revealPart(part);
  state.selected = id;
  state.tab = "inspect";
  setTab();
  renderParts();
  renderDetail();
  updateVisibility();
  if (selectionBox) {
    scene.remove(selectionBox);
    selectionBox.geometry.dispose();
    selectionBox.material.dispose();
  }
  const mesh = meshes.get(id);
  if (mesh) {
    selectionBox = new THREE.BoxHelper(mesh, 0xffd47b);
    selectionBox.material.depthTest = false;
    selectionBox.material.clippingPlanes = state.section.enabled
      ? [sectionPlane]
      : [];
    scene.add(selectionBox);
  }
}
function focusSelected() {
  const mesh = meshes.get(state.selected);
  if (!mesh) return;
  const bounds = new THREE.Box3().setFromObject(mesh);
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const direction = camera.position.clone().sub(controls.target).normalize();
  const distance = Math.max(25, size.length() * 2.4);
  controls.target.copy(center);
  camera.position.copy(center).addScaledVector(direction, distance);
  controls.update();
  state.view = null;
  document
    .querySelectorAll("[data-view]")
    .forEach((button) => button.classList.remove("active"));
}
function setImmersive(enabled) {
  state.immersive = enabled;
  document.querySelector("#app").classList.toggle("immersive", enabled);
  const button = document.querySelector("#immersive-view");
  button.textContent = enabled ? "Exit expanded view" : "Expand view";
  button.setAttribute("aria-pressed", String(enabled));
  resize();
}
function setPreview(enabled) {
  state.preview = enabled;
  document.querySelector("#app").classList.toggle("preview", enabled);
  document.querySelector("#phone-preview").textContent = enabled
    ? "Engineering view"
    : "Phone preview";
  document.querySelector(".stage-kicker").textContent = enabled
    ? "VISUAL CONCEPT"
    : "INTERACTIVE MODEL";
  phoneScreen.visible = enabled;
  presentationDetails.visible = enabled;
  ground.visible = !enabled;
  if (enabled) {
    state.activeGroup = null;
    state.isolated = null;
    state.search = "";
    state.shell = true;
    state.glass = true;
    state.displayLayers = true;
    state.thermalLayers = true;
    state.explode = 0;
    state.keepouts = false;
    state.deferred = false;
    state.proofConflicts = false;
    state.section.enabled = false;
    document.querySelector("#part-search").value = "";
    for (const id of [
      "shell-toggle",
      "glass-toggle",
      "display-toggle",
      "thermal-toggle",
    ])
      document.querySelector(`#${id}`).checked = true;
    document.querySelector("#explode").value = "0";
    document.querySelector("#explode-value").textContent = "0%";
    document.querySelector("#section-toggle").checked = false;
    for (const id of ["keepouts-toggle", "deferred-toggle", "proof-toggle"])
      document.querySelector(`#${id}`).checked = false;
    renderGroups();
    renderParts();
  }
  updateVisibility();
  updateSection();
  if (selectionBox) selectionBox.visible = !enabled;
  resize();
  setView(enabled ? "preview" : "iso");
}
function setTab() {
  for (const tab of ["inspect", "program", "proof", "hardware"]) {
    document
      .querySelector(`#tab-${tab}`)
      .classList.toggle("active", state.tab === tab);
    document
      .querySelector(`#tab-${tab}`)
      .setAttribute("aria-selected", String(state.tab === tab));
    document
      .querySelector(`#${tab}-panel`)
      .classList.toggle("hidden", state.tab !== tab);
  }
}
function setView(view) {
  const extent = state.assembly?.extent_mm || {
    length: 180,
    width: 95,
    thickness: 9.5,
  };
  const target = new THREE.Vector3(
    extent.length / 2,
    extent.width / 2,
    extent.thickness / 2,
  );
  const direction = new THREE.Vector3(
    ...{
      iso: [160, -175, 125],
      preview: [0, -25, 240],
      front: [0, 0, 240],
      rear: [0, 0, -240],
      side: [250, 0, 0],
    }[view],
  ).normalize();
  const verticalFov = THREE.MathUtils.degToRad(camera.fov);
  const horizontalFov =
    2 * Math.atan(Math.tan(verticalFov / 2) * camera.aspect);
  const radius = Math.hypot(extent.length, extent.width, extent.thickness) / 2;
  const presentationFit =
    state.preview && ["preview", "front", "rear"].includes(view);
  const distance = presentationFit
    ? Math.max(
        extent.width /
          (2 * Math.tan(verticalFov / 2) * (camera.aspect < 1.4 ? 0.9 : 0.78)),
        extent.length /
          (2 *
            Math.tan(horizontalFov / 2) *
            (camera.aspect < 1.4 ? 0.9 : 0.78)),
      )
    : (radius / Math.sin(Math.min(verticalFov, horizontalFov) / 2)) *
      (camera.aspect < 1.4 ? 0.96 : 0.78);
  camera.up.set(
    0,
    view === "front" || view === "rear" || view === "preview" ? 1 : 0,
    view === "front" || view === "rear" || view === "preview" ? 0 : 1,
  );
  camera.position.copy(target).addScaledVector(direction, distance);
  controls.target.copy(target);
  controls.update();
  state.view = view;
  document.querySelector(".preview-caption span").textContent =
    view === "rear"
      ? "VISUAL CONCEPT · ILLUSTRATIVE EXTERIOR"
      : "VISUAL CONCEPT · ILLUSTRATIVE INTERFACE";
  document
    .querySelectorAll("[data-view]")
    .forEach((button) =>
      button.classList.toggle("active", button.dataset.view === view),
    );
}
controls.addEventListener("start", () => {
  state.view = null;
});
function makeKeepouts() {
  for (const zone of state.assembly.keepouts) {
    const r = zone.rectangle_mm;
    const geometry = new THREE.BoxGeometry(r.length, r.width, 0.22);
    const material = new THREE.MeshBasicMaterial({
      color: 0xfa9b63,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(r.x + r.length / 2, r.y + r.width / 2, 7.8);
    scene.add(mesh);
    keepoutMeshes.push(mesh);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geometry),
      new THREE.LineBasicMaterial({
        color: 0xf2ae7e,
        transparent: true,
        opacity: 0.7,
      }),
    );
    mesh.add(edges);
  }
}
function partAtPointer(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.set(
    ((event.clientX - rect.left) / rect.width) * 2 - 1,
    -((event.clientY - rect.top) / rect.height) * 2 + 1,
  );
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(
    [...meshes.values()].filter((mesh) => mesh.visible),
    false,
  );
  return hits[0]?.object.userData.partId;
}
renderer.domElement.addEventListener("pointermove", (event) => {
  const id = partAtPointer(event);
  const part = state.assembly?.parts.find((item) => item.id === id);
  hoverCard.hidden = !part;
  renderer.domElement.style.cursor = part ? "pointer" : "grab";
  if (!part) return;
  hoverCard.innerHTML = `<strong>${esc(part.label)}</strong><span>${esc(labels[part.group])} · ${esc(part.evidence_class.replaceAll("_", " "))}</span><small>${esc(part.box_mm.slice(3).join(" × "))} mm · Click to inspect</small>`;
  hoverCard.style.left = `${Math.min(event.offsetX + 18, viewport.clientWidth - hoverCard.offsetWidth - 12)}px`;
  hoverCard.style.top = `${Math.max(12, event.offsetY - hoverCard.offsetHeight - 14)}px`;
});
renderer.domElement.addEventListener("pointerleave", () => {
  hoverCard.hidden = true;
});
renderer.domElement.addEventListener("click", (event) => {
  const id = partAtPointer(event);
  if (id) {
    if (state.preview) setPreview(false);
    selectPart(id);
  }
});
document.querySelector("#part-search").addEventListener("input", (event) => {
  state.search = event.target.value.trim().toLowerCase();
  renderParts();
});
document.querySelector("#show-all").addEventListener("click", () => {
  state.activeGroup = null;
  state.isolated = null;
  state.search = "";
  document.querySelector("#part-search").value = "";
  updateVisibility();
  renderGroups();
  renderParts();
  renderDetail();
});
document
  .querySelector("#fit-model")
  .addEventListener("click", () => setView("iso"));
document.querySelector("#phone-preview").addEventListener("click", () => {
  if (!state.preview && state.model !== "concept") displayModel("concept");
  setPreview(!state.preview);
});
document.querySelector("#reveal-internals").addEventListener("click", () => {
  if (state.preview) setPreview(false);
  state.glass = false;
  state.displayLayers = false;
  state.thermalLayers = false;
  state.explode = 0.65;
  document.querySelector("#glass-toggle").checked = false;
  document.querySelector("#display-toggle").checked = false;
  document.querySelector("#thermal-toggle").checked = false;
  document.querySelector("#explode").value = "65";
  document.querySelector("#explode-value").textContent = "65%";
  updateVisibility();
});
document.querySelector("#immersive-view").addEventListener("click", () => {
  setImmersive(!state.immersive);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && state.immersive) setImmersive(false);
});
document.querySelector("#part-detail").addEventListener("click", (event) => {
  const action = event.target.closest("[data-detail-action]")?.dataset
    .detailAction;
  if (action === "focus") focusSelected();
  if (action === "isolate") {
    state.isolated = state.isolated === state.selected ? null : state.selected;
    updateVisibility();
    renderDetail();
  }
});
document.querySelector("#coverage").addEventListener("click", (event) => {
  const id = event.target.closest("[data-cover-part]")?.dataset.coverPart;
  if (id) selectPart(id);
});
document.querySelector("#proof-panel").addEventListener("click", (event) => {
  const id = event.target.closest("[data-proof-part]")?.dataset.proofPart;
  if (!id) return;
  if (state.model === "assembly") displayModel("concept");
  selectPart(id);
});
document.querySelector("#explode").addEventListener("input", (event) => {
  state.explode = Number(event.target.value) / 100;
  document.querySelector("#explode-value").textContent =
    `${event.target.value}%`;
  updateVisibility();
});
for (const [id, key] of [
  ["shell-toggle", "shell"],
  ["glass-toggle", "glass"],
  ["display-toggle", "displayLayers"],
  ["thermal-toggle", "thermalLayers"],
  ["keepouts-toggle", "keepouts"],
  ["deferred-toggle", "deferred"],
  ["proof-toggle", "proofConflicts"],
])
  document.querySelector(`#${id}`).addEventListener("change", (event) => {
    state[key] = event.target.checked;
    updateVisibility();
  });
document
  .querySelector("#section-toggle")
  .addEventListener("change", (event) => {
    state.section.enabled = event.target.checked;
    updateSection();
  });
document
  .querySelector("#section-position")
  .addEventListener("input", (event) => {
    state.section.fraction = Number(event.target.value) / 100;
    updateSection();
  });
document.querySelectorAll("[data-section-axis]").forEach((button) =>
  button.addEventListener("click", () => {
    state.section.axis = button.dataset.sectionAxis;
    updateSection();
  }),
);
document
  .querySelectorAll("[data-view]")
  .forEach((button) =>
    button.addEventListener("click", () => setView(button.dataset.view)),
  );
for (const tab of ["inspect", "program", "proof", "hardware"])
  document.querySelector(`#tab-${tab}`).addEventListener("click", () => {
    state.tab = tab;
    setTab();
  });

function displayModel(model) {
  if (state.preview && model !== "concept") setPreview(false);
  hoverCard.hidden = true;
  for (const [id, mesh] of meshes) mesh.position.z = baseZ.get(id);
  if (modelRoot) scene.remove(modelRoot);
  if (selectionBox) {
    scene.remove(selectionBox);
    selectionBox.geometry.dispose();
    selectionBox.material.dispose();
    selectionBox = null;
  }
  meshes.clear();
  baseZ.clear();
  state.model = model;
  state.proofConflicts =
    model === "phonefit" || model === "usbfit" || model === "batteryfit";
  document.querySelector("#proof-toggle").checked = state.proofConflicts;
  state.proof = state.proofs[model === "assembly" ? "concept" : model];
  state.assembly = state.assets[model].data;
  state.selected = null;
  state.isolated = null;
  state.activeGroup = null;
  const gltf = state.assets[model].gltf;
  gltf.scene.traverse((object) => {
    if (!object.isMesh) return;
    const id =
      object.parent?.userData?.part_id ||
      object.userData.part_id ||
      object.parent?.name ||
      object.name;
    const part = state.assembly.parts.find((p) => p.id === id);
    if (!part) return;
    object.userData.partId = id;
    if (!object.userData.buildslateMaterial) {
      const isGlass = id === "cover_glass";
      const isFrame = part.group === "exterior" && !isGlass;
      const isBoard = part.group === "pcb";
      const isSilicon = ["compute", "memory", "storage"].includes(part.group);
      object.material = new THREE.MeshPhysicalMaterial({
        color: isGlass ? 0x557b9f : colors[part.group],
        metalness: isFrame ? 0.68 : isSilicon ? 0.18 : 0.04,
        roughness: isGlass ? 0.2 : isFrame ? 0.32 : isBoard ? 0.76 : 0.48,
        clearcoat: isGlass ? 0.8 : isBoard ? 0.2 : 0,
        clearcoatRoughness: isGlass ? 0.12 : 0.4,
        flatShading: model === "assembly",
        side: THREE.DoubleSide,
      });
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(object.geometry, 28),
        new THREE.LineBasicMaterial({
          color: isGlass ? 0x9ec8e9 : isBoard ? 0x9cffe5 : 0xd5e3f1,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        }),
      );
      edges.raycast = () => {};
      object.add(edges);
      object.userData.featureEdges = edges;
      object.userData.buildslateMaterial = true;
    }
    meshes.set(id, object);
    baseZ.set(id, object.position.z);
  });
  modelRoot = gltf.scene;
  scene.add(modelRoot);
  if (meshes.size !== state.assembly.parts.length) {
    throw new Error(
      `expected ${state.assembly.parts.length} part meshes, found ${meshes.size}`,
    );
  }
  updateVisibility();
  updateSection();
  renderGroups();
  renderParts();
  renderProgram();
  renderProof();
  renderHardware();
  setTab();
  document.querySelector("#proof-toggle").disabled = model === "assembly";
  document.querySelector("#model-part-count").textContent =
    state.assembly.parts.length;
  document.querySelector("#geometry-label").textContent =
    model === "assembly" ? "source envelopes" : "concept solids";
  document.querySelector("#model-basis").textContent =
    model === "concept"
      ? "Editable assumptions and source geometry"
      : model === "memory8"
        ? "Eight reference packages · stack and topology unresolved"
        : model === "compact8"
          ? "Compact Micron outlines · height and topology unresolved"
          : model === "phonefit"
            ? "Rejected modem layout · four measured solid collisions"
            : model === "compactphone"
              ? "Compact memory and modem outlines · electronics unqualified"
              : model === "usbfit"
                ? "GCT drawing envelope · port and frame collision screen"
                : model === "batteryfit"
                  ? "6 Ah pack drawing · body and power conflict screen"
                  : "Traceable source planning envelopes";
  document.querySelector("#part-detail").className = "detail-placeholder";
  document.querySelector("#part-detail").innerHTML =
    '<div class="detail-icon">◇</div><h2>Select a component</h2><p>Inspect geometry, evidence, and its source.</p>';
  document.querySelectorAll("[data-model]").forEach((button) => {
    button.classList.toggle("active", button.dataset.model === model);
    button.setAttribute("aria-pressed", String(button.dataset.model === model));
  });
  const e = state.assembly.extent_mm;
  document.querySelector("#extent").textContent =
    `${e.length} × ${e.width} × ${e.thickness}`;
  resize();
}
document
  .querySelectorAll("[data-model]")
  .forEach((button) =>
    button.addEventListener("click", () => displayModel(button.dataset.model)),
  );
try {
  const proofResponse = await fetch(`${import.meta.env.BASE_URL}proof.json`);
  if (!proofResponse.ok)
    throw new Error(`proof data: HTTP ${proofResponse.status}`);
  const memoryProofResponse = await fetch(
    `${import.meta.env.BASE_URL}memory-8x16-proof.json`,
  );
  if (!memoryProofResponse.ok)
    throw new Error(`memory CAD proof: HTTP ${memoryProofResponse.status}`);
  const compactProofResponse = await fetch(
    `${import.meta.env.BASE_URL}memory-8x16-compact-proof.json`,
  );
  if (!compactProofResponse.ok)
    throw new Error(
      `compact memory CAD proof: HTTP ${compactProofResponse.status}`,
    );
  const phoneProofResponse = await fetch(
    `${import.meta.env.BASE_URL}phone-fit-conflict-proof.json`,
  );
  if (!phoneProofResponse.ok)
    throw new Error(`phone CAD proof: HTTP ${phoneProofResponse.status}`);
  const compactPhoneProofResponse = await fetch(
    `${import.meta.env.BASE_URL}phone-fit-compact-outline-proof.json`,
  );
  if (!compactPhoneProofResponse.ok)
    throw new Error(
      `compact phone CAD proof: HTTP ${compactPhoneProofResponse.status}`,
    );
  const usbProofResponse = await fetch(
    `${import.meta.env.BASE_URL}usb4525-outline-proof.json`,
  );
  if (!usbProofResponse.ok)
    throw new Error(`USB CAD proof: HTTP ${usbProofResponse.status}`);
  const batteryProofResponse = await fetch(
    `${import.meta.env.BASE_URL}lp4473109-pack-outline-proof.json`,
  );
  if (!batteryProofResponse.ok)
    throw new Error(`battery CAD proof: HTTP ${batteryProofResponse.status}`);
  state.proofs = {
    concept: await proofResponse.json(),
    memory8: await memoryProofResponse.json(),
    compact8: await compactProofResponse.json(),
    phonefit: await phoneProofResponse.json(),
    compactphone: await compactPhoneProofResponse.json(),
    usbfit: await usbProofResponse.json(),
    batteryfit: await batteryProofResponse.json(),
  };
  const hardwareResponse = await fetch(
    `${import.meta.env.BASE_URL}hardware-readiness.json`,
  );
  if (!hardwareResponse.ok)
    throw new Error(`hardware status: HTTP ${hardwareResponse.status}`);
  state.hardware = await hardwareResponse.json();
  const loader = new GLTFLoader();
  const assets = await Promise.all(
    [
      ["concept", "concept"],
      ["memory8", "memory-8x16"],
      ["compact8", "memory-8x16-compact"],
      ["phonefit", "phone-fit-conflict"],
      ["compactphone", "phone-fit-compact-outline"],
      ["usbfit", "usb4525-outline"],
      ["batteryfit", "lp4473109-pack-outline"],
      ["assembly", "assembly"],
    ].map(async ([key, name]) => {
      const response = await fetch(`${import.meta.env.BASE_URL}${name}.json`);
      if (!response.ok)
        throw new Error(`${name} data: HTTP ${response.status}`);
      return [
        key,
        {
          data: await response.json(),
          gltf: await loader.loadAsync(
            `${import.meta.env.BASE_URL}${name}.gltf`,
          ),
        },
      ];
    }),
  );
  state.assets = Object.fromEntries(assets);
  state.assembly = state.assets.concept.data;
  makeKeepouts();
  displayModel(
    [
      "concept",
      "memory8",
      "compact8",
      "phonefit",
      "compactphone",
      "usbfit",
      "batteryfit",
      "assembly",
    ].includes(requestedModel)
      ? requestedModel
      : "concept",
  );
  if (!requestedTab && !requestedModel) setPreview(true);
} catch (error) {
  document
    .querySelector("#viewport")
    .insertAdjacentHTML(
      "beforeend",
      `<div class="load-error">Unable to load assembly: ${esc(error.message)}. Run the geometry generator and start the Vite server.</div>`,
    );
}
