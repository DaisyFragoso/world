// import Model from "./Model.js";
// Shaders

// Input: an array of points comes from javascript.
// In this example, think of this array as the variable a_Position;
// Q: Why a_Position is not an array?
// A: Because the GPU process every vertex in parallel
// The language that we use to write the shaders is called GLSL

// Output: sends "an array of points" to the rasterizer.
var VERTEX_SHADER = `
    precision mediump float;

    attribute vec3 a_Position;
    attribute vec3 a_Color;
    attribute vec2 a_UV;

    varying vec3 v_Color;
    varying vec2 v_UV;

    uniform mat4 u_ModelMatrix;
    uniform mat4 u_viewMatrix;
    uniform mat4 u_projectionMatrix;


    void main() {
        v_Color = a_Color;
        v_UV = a_UV;
        gl_Position = u_projectionMatrix * u_viewMatrix * u_ModelMatrix * vec4(a_Position, 1.0); 
  }
`;

var FRAGMENT_SHADER = `
    precision mediump float;

    // varying vec3 v_Color;
    varying vec2 v_UV;

    uniform sampler2D u_Sampler0;
    uniform sampler2D u_Sampler1;
    uniform sampler2D u_Sampler2;
    uniform sampler2D u_Sampler3;
    uniform int u_texIndex;

    uniform float u_texColorWeight; // 0 = base only, 1 = texture only
    uniform vec4  u_baseColor;      // base color to blend with

    void main() {
        vec4 texColor;
        if (u_texIndex == 0) {
            texColor = texture2D(u_Sampler0, v_UV);
        } else if (u_texIndex == 1) {
            texColor = texture2D(u_Sampler1, v_UV);
        } else if (u_texIndex == 2){
            texColor = texture2D(u_Sampler2, v_UV);
        } else {
            texColor = texture2D(u_Sampler3, v_UV); 
        }

        gl_FragColor = (1.0 - u_texColorWeight) * u_baseColor
                    + u_texColorWeight * texColor;
        }
`;

let u_texColorWeight = null;
let u_baseColor = null;
let u_texIndex = null;
let u_Sampler0 = null;
let u_Sampler1 = null;
let u_Sampler2 = null;
let u_Sampler3 = null;

let skyFaces = [];   // sky blocks

let texBlock = null;  // texture object for block.jpg
let texSand = null;
let texWhiteSand = null;
let texSky = null;

//static camel 
let g_legSwing = 0;
let g_neckAngle = 0;
let g_neck2Angle = 0;
let g_headAngle = 0;
let g_snot = 0;

let camelPosX = 0;
let camelPosZ = 0;
let camelYawDeg = 0;

//world map 
const WORLD_SIZE = 32;

//  use HTML sliders to set this variable
GlobalRotation = 0;
shapes = [];

//state game 
let g_dead = false;
let g_win = false;

//dragon 
let dragon1Collected = false;
let dragon2Collected = false;
let dragon1 = null;
let dragon2 = null;
const dragon1Pos = { x: 16, y: 1.0, z: 3 };
const dragon2Pos = { x: 27, y: 1.0, z: 28 };

let fpsLast = performance.now();
let fpsFrames = 0;
let fpsValue = 0;

function updateFPS() {
  fpsFrames++;
  const now = performance.now();
  const dt = now - fpsLast;

  // update about 4x per second
  if (dt >= 250) {
    fpsValue = (fpsFrames * 1000) / dt;
    fpsFrames = 0;
    fpsLast = now;

    const el = document.getElementById("fps");
    if (el) el.textContent = "FPS: " + fpsValue.toFixed(1);
  }
}

function showStatus(text) {
  const el = document.getElementById("msg");
  if (el) el.textContent = text;
}

function resetGame() {
  g_dead = false;
  g_win = false;
  dragon1Collected = false;
  dragon2Collected = false;
  showStatus("");
}

//loads texture jpg
function loadTextureToUnit(gl, url, textureUnit, onDone) {
  const tex = gl.createTexture();
  const img = new Image();
  img.src = url;

  img.onload = () => {
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);

    gl.activeTexture(textureUnit);
    gl.bindTexture(gl.TEXTURE_2D, tex);

    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);

    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);

    onDone(tex);
  };
}

function loadWorld(){
    let loaded = 0;

  loadTextureToUnit(gl, "textures/block.jpg", gl.TEXTURE0, (t) => {
    texBlock = t;
    loaded++;
    if (loaded === 4){
        buildWorld();
        animate();
    }
  });

  loadTextureToUnit(gl, "textures/sand.jpg", gl.TEXTURE1, (t) => {
    texSand = t;
    loaded++;
    if (loaded === 4){
        buildWorld();
        animate();
    }
  });
  loadTextureToUnit(gl, "textures/whiteSand.jpg", gl.TEXTURE2, (t) => {
    texWhiteSand = t;
    loaded++;
    if (loaded === 4){
        buildWorld();
        animate();
    }
  });
  loadTextureToUnit(gl, "textures/sky.jpg", gl.TEXTURE3, (t) => {
    texSky = t;
    loaded++;
    if (loaded === 4){
        buildWorld();
        animate();
    }
  });

  u_Sampler0 = gl.getUniformLocation(gl.program, "u_Sampler0");
  u_Sampler1 = gl.getUniformLocation(gl.program, "u_Sampler1");
  u_Sampler2 = gl.getUniformLocation(gl.program, "u_Sampler2");
  u_Sampler3 = gl.getUniformLocation(gl.program, "u_Sampler3");
  gl.uniform1i(u_Sampler0, 0); // texture0
  gl.uniform1i(u_Sampler1, 1); // texture1
  gl.uniform1i(u_Sampler2, 2); // texture2
  gl.uniform1i(u_Sampler3, 3); // NEW

}

function mapToWorld(pos) {
  return {
    x: pos.x - WORLD_SIZE / 2,
    y: pos.y ?? 0.0,
    z: pos.z - WORLD_SIZE / 2,
  };
}

function renderDragons() {
  if (!dragon1 || !dragon2) return;

  gl.uniform1f(u_texColorWeight, 0.0);

  if (!dragon1Collected) {
    const p1 = mapToWorld(dragon1Pos);
    dragon1.matrix.setIdentity();
    dragon1.matrix.translate(p1.x, 0, p1.z);
    dragon1.matrix.scale(0.1, 0.1, 0.1);
    gl.uniform4f(u_baseColor, 1, 0, 0, 1);
    dragon1.render(gl, gl.program);
  }

  if (!dragon2Collected) {
    const p2 = mapToWorld(dragon2Pos);
    dragon2.matrix.setIdentity();
    dragon2.matrix.translate(p2.x, 0, p2.z);
    dragon2.matrix.scale(0.1, 0.1, 0.1);
    gl.uniform4f(u_baseColor, 0, 0, 1, 1);
    dragon2.render(gl, gl.program);
  }

  gl.uniform1f(u_texColorWeight, 1.0);
}

function isNearDragon(mapPos, radius = 1.5) {
  const p = mapToWorld(mapPos); 
  const px = camera.eye.elements[0];
  const pz = camera.eye.elements[2];

  const dx = px - p.x;
  const dz = pz - p.z;

  return Math.sqrt(dx * dx + dz * dz) < radius;
}

function checkCamelCollision() {
  // camera position
  const px = camera.eye.elements[0];
  const py = camera.eye.elements[1];
  const pz = camera.eye.elements[2];

  // camel position
  const cx = camelPosX;
  const cy = 0.2;     // camelWorld translate y
  const cz = camelPosZ;

  const dx = px - cx;
  const dy = py - cy;
  const dz = pz - cz;

  const dist = Math.sqrt(dx*dx + dy*dy + dz*dz);

  return dist < 1.0;
}

function applyObstaclePreset() {
  const set = (x, z, h) => { worldMap[z][x] = h; };

  set(22, 23, 1);
  set(21, 24, 2);
  set(24, 23, 2);
  set(25, 12, 4);
  set(25,  8, 2);
  set(24,  5, 2);
  set( 9,  9, 1);
  set( 8,  8, 2);
  set( 8,  6, 1);
  set( 9,  6, 1);
  set( 9,  5, 1);
  set( 5, 17, 1);
  set( 6, 17, 2);
  set( 5, 20, 1);
  set( 3, 23, 1);
  set( 3, 24, 1);
  set(11, 25, 2);
  set( 9, 26, 1);
  set( 7, 26, 1);
  set( 6, 26, 2);
  set(18, 14, 1);
  set(17, 14, 1);
  set(17, 15, 2);
  set(17, 17, 2);
  set(17, 21, 1);
}

//find the the cell in front of player to remove/add 'block'
function raycastBlock(maxDist = 6, step = 0.1) {
  const f = camera._forward(); 
  const ex = camera.eye.elements[0];
  const ey = camera.eye.elements[1];
  const ez = camera.eye.elements[2];

  let bestPlace = null;

  for (let t = 0; t <= maxDist; t += step) {
    const wx = ex + f.elements[0] * t;
    const wy = ey + f.elements[1] * t;
    const wz = ez + f.elements[2] * t;

    const gx = Math.floor(wx + WORLD_SIZE / 2);
    const gz = Math.floor(wz + WORLD_SIZE / 2);

    if (gx < 0 || gx >= WORLD_SIZE || gz < 0 || gz >= WORLD_SIZE) return null;

    const colH = worldMap[gz][gx];
    const gy = Math.floor(wy + 0.7);

    const placeY = Math.max(0, gy);
    bestPlace = { x: gx, y: placeY, z: gz };

    if (gy >= 0 && gy < colH) {
      return { hit: { x: gx, y: gy, z: gz }, place: bestPlace };
    }
  }

  return { hit: null, place: bestPlace };
}

function removeBlock() {
    const res = raycastBlock();
    if (!res || !res.hit) return;

    const { x, z } = res.hit;
    worldMap[z][x] = Math.max(0, worldMap[z][x] - 1);
    buildWorld();
}

function addBlock() {
   const res = raycastBlock();
  if (!res || !res.place) return;

  const { x, z } = res.place;  

  console.log("add place:", res.place, "oldH:", worldMap[z][x]);

  worldMap[z][x] = Math.min(4, worldMap[z][x] + 1);

  console.log("newH:", worldMap[z][x]);

  buildWorld();
}

function updateCamelMotion(g_seconds) {
  const radius = 6.0;
  const speed = 0.25;

  // position along a circle
  camelPosX = -radius * Math.cos(g_seconds * speed);
  camelPosZ = -radius * Math.sin(g_seconds * speed);

  // face direction of travel (tangent)
  camelYawDeg = - (g_seconds * speed) * (180 / Math.PI) + 90;
}

function renderCamelInWorld() {
    // camel colors, not textures)
    gl.uniform1f(u_texColorWeight, 1.0);

    const camelWorld = new Matrix4();
    camelWorld.translate(camelPosX, 0.2, camelPosZ);  // ground-ish
    camelWorld.rotate(camelYawDeg, 0, 1, 0);
    camelWorld.scale(1.0, 1.0, 1.0); 


    renderCamel(camelWorld);
    gl.uniform1f(u_texColorWeight, 1.0);

}

function animate(){
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    let u_viewMatrix = gl.getUniformLocation(gl.program, "u_viewMatrix");
    gl.uniformMatrix4fv(u_viewMatrix, false, camera.viewMatrix.elements);

    let u_projectionMatrix = gl.getUniformLocation(gl.program, "u_projectionMatrix");
    gl.uniformMatrix4fv(u_projectionMatrix, false, camera.projectionMatrix.elements);


    if (skyFaces.length) {
        gl.depthMask(false);
        gl.disable(gl.CULL_FACE);

        for (const f of skyFaces) draw(f);

        gl.depthMask(true);
        }

    for (let s of shapes) draw(s);
    

    const g_seconds = performance.now() / 1000;
    // walk cycle 
    g_legSwing  = 25 * Math.sin(g_seconds * 3.0);
    g_neckAngle = 10 * Math.sin(g_seconds * 1.5);
    g_neck2Angle = 3 + 10 * Math.sin(g_seconds * 1.5);
    g_headAngle = 3 + 10 * Math.sin(g_seconds * 1.5);
    g_snot = 10 * Math.sin(g_seconds * 1.5);
    updateCamelMotion(g_seconds);

    // if you're dead, freeze player
    if (!g_dead && checkCamelCollision()) { 
        g_dead = true; showStatus("You died! :( Press T to restart."); 
    }
    if (!g_dead && !g_win) {
        if (!dragon1Collected && isNearDragon(dragon1Pos)) {
            dragon1Collected = true;
            showStatus("Got dragon 1!");
        }
        if (!dragon2Collected && isNearDragon(dragon2Pos)) {
            dragon2Collected = true;
            showStatus("Got dragon 2!");
        }

        if (dragon1Collected && dragon2Collected) {
            g_win = true;
            showStatus("You got both dragons! You win! Press T to restart.");
        }
    }
    renderCamelInWorld();
    renderDragons();

    updateFPS();
    requestAnimationFrame(animate);

}

// heights hardcode js 2d array  -4height
const worldMap = (() => {
  const m = Array.from({ length: WORLD_SIZE }, () => Array(WORLD_SIZE).fill(0));

  // border walls (height 4)
  for (let i = 0; i < WORLD_SIZE; i++) {
    m[0][i] = 4;
    m[WORLD_SIZE - 1][i] = 4;
    m[i][0] = 4;
    m[i][WORLD_SIZE - 1] = 4;
  }

  return m;
})();

applyObstaclePreset();

function buildWorld() {
    skyFaces = [];
    shapes.length = 0;

    //Ground: one huge flattened cube (tex sand = 1) 
    const ground = new cube();
    ground.isTextured = true;
    ground.texIndex = 1; // sand.jpg

    // center world around origin:
    ground.translate(-WORLD_SIZE / 2, -0.75, -WORLD_SIZE / 2);
    ground.scale(WORLD_SIZE, 0.1, WORLD_SIZE);
    shapes.push(ground);

    const sky = new cube();
    sky.isTextured = true;
    // sky.skyColor = [0.3, 0.6, 0.95, 1.0];
    sky.texIndex = 3; // sky.jpg
    
    const pad = 1.0;
    sky.rotateX(270);
    sky.translate(-WORLD_SIZE / 2 - pad, -0.75, -WORLD_SIZE / 2 - pad);
    sky.scale(WORLD_SIZE + pad * 2, 40, WORLD_SIZE + pad * 2);

    skyFaces.push(sky);

    ///  Walls from 32x32 map (tex whiteSand = 2) ----
    for (let z = 0; z < WORLD_SIZE; z++) {
        for (let x = 0; x < WORLD_SIZE; x++) {
            const h = worldMap[z][x]; // 0..4

            for (let y = 0; y < h; y++) {
                const w = new cube();
                w.isTextured = true;
                w.texIndex = 2; // whiteSand.jpg
                // w.rotateY(90);
                w.rotateX(270);
                // w.rotateZ(90);
                w.translate(x - WORLD_SIZE/2, y - 0.7, z - WORLD_SIZE/2);
                w.scale(1, 1, 1);

                shapes.push(w);
            }
        }
    }
}

function draw(geometry) {
  geometry.modelMatrix.setIdentity();
  geometry.modelMatrix.multiply(geometry.translationMatrix);
  geometry.modelMatrix.multiply(geometry.rotationMatrix);
  geometry.modelMatrix.multiply(geometry.scaleMatrix);

  gl.uniformMatrix4fv(gl.program.u_ModelMatrix, false, geometry.modelMatrix.elements);

  if (geometry.isTextured) {
    gl.uniform1f(u_texColorWeight, 1.0);
    gl.uniform4f(u_baseColor, 1, 1, 1, 1);
    gl.uniform1i(u_texIndex, geometry.texIndex ?? 0);
  } else {
    gl.uniform1f(u_texColorWeight, 0.0);
    const c = geometry.skyColor ?? [0.3, 0.8, 0.3, 1.0];
    gl.uniform4f(u_baseColor, c[0], c[1], c[2], c[3]);
  }

  gl.bufferData(gl.ARRAY_BUFFER, geometry.vertices, gl.STATIC_DRAW);
  gl.drawArrays(gl.TRIANGLES, 0, geometry.vertices.length / 8);

  geometry.modelMatrix.setIdentity();
}

function keydown(ev) {
    const k = ev.key.toLowerCase();

    if (k === 't') { resetGame(); return; }
    if (g_dead) return;

    if (k === 'w') camera.moveForward();
    else if (k === 's') camera.moveBackwards();
    else if (k === 'a') camera.moveLeft();
    else if (k === 'd') camera.moveRight();
    else if (k === 'q') camera.panLeft();
    else if (k === 'e') camera.panRight();
    else if (k === 'f') addBlock();      //add block
    else if (k === 'r') removeBlock(); //remove block

    // animate();
}

function main() {
  const canvas = document.getElementById("webgl");

  // WebGL context
  gl = getWebGLContext(canvas);
  if (!gl) {
    console.log("Failed to get WebGL context.");
    return -1;
  }

  // GL state
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.clearDepth(1.0);
  gl.clearColor(0.0, 0.0, 0.0, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  // Shaders
  if (!initShaders(gl, VERTEX_SHADER, FRAGMENT_SHADER)) {
    console.log("Failed to compile and load shaders.");
    return -1;
  }

  //  Cache uniform locations once 
  gl.program.u_ModelMatrix     = gl.getUniformLocation(gl.program, "u_ModelMatrix");
  gl.program.u_viewMatrix      = gl.getUniformLocation(gl.program, "u_viewMatrix");
  gl.program.u_projectionMatrix= gl.getUniformLocation(gl.program, "u_projectionMatrix");

  u_texColorWeight = gl.getUniformLocation(gl.program, "u_texColorWeight");
  u_baseColor      = gl.getUniformLocation(gl.program, "u_baseColor");
  u_texIndex       = gl.getUniformLocation(gl.program, "u_texIndex");

  if (!gl.program.u_ModelMatrix || !gl.program.u_viewMatrix || !gl.program.u_projectionMatrix ||
      !u_texColorWeight || !u_baseColor || !u_texIndex) {
    console.log("One or more uniforms not found. Check shader names.");
    return -1;
  }

  // Default material state
  gl.uniform1f(u_texColorWeight, 1.0);
  gl.uniform4f(u_baseColor, 1, 1, 1, 1);
  gl.uniform1i(u_texIndex, 0);

  // One shared interleaved buffer for ALL draws (cubes + models) 
  const vertexBuffer = gl.createBuffer();
  if (!vertexBuffer) {
    console.log("Can't create buffer");
    return -1;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);

  // Attributes (pos(3), color(3), uv(2)) = stride 8 floats
  const FLOAT_SIZE = Float32Array.BYTES_PER_ELEMENT;
  const stride = 8 * FLOAT_SIZE;

  const a_Position = gl.getAttribLocation(gl.program, "a_Position");
  gl.vertexAttribPointer(a_Position, 3, gl.FLOAT, false, stride, 0);
  gl.enableVertexAttribArray(a_Position);

  const a_Color = gl.getAttribLocation(gl.program, "a_Color");
  gl.vertexAttribPointer(a_Color, 3, gl.FLOAT, false, stride, 3 * FLOAT_SIZE);
  gl.enableVertexAttribArray(a_Color);

  const a_UV = gl.getAttribLocation(gl.program, "a_UV");
  gl.vertexAttribPointer(a_UV, 2, gl.FLOAT, false, stride, 6 * FLOAT_SIZE);
  gl.enableVertexAttribArray(a_UV);

  // Camera
  camera = new Camera(canvas.width / canvas.height, 0.5, 500);

  // Mouse drag look
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  canvas.addEventListener("mousedown", (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
  });

  window.addEventListener("mouseup", () => (dragging = false));

  window.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    camera.panByMouseDelta(dx, dy);
  });

  // Keyboard
  document.onkeydown = (ev) => keydown(ev);

  // Models
  dragon1 = new Model(gl, "dragon.obj");
  dragon2 = new Model(gl, "dragon.obj");

  loadWorld();

  return 0;
}