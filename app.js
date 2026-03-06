import * as THREE from 'https://unpkg.com/three@0.164.1/build/three.module.js';

const canvasContainer = document.getElementById('hologram-canvas');
const chatLog = document.getElementById('chatLog');
const chatForm = document.getElementById('chatForm');
const messageInput = document.getElementById('messageInput');
const apiKeyInput = document.getElementById('apiKeyInput');
const submitButton = chatForm.querySelector('button');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060b1c);

const camera = new THREE.PerspectiveCamera(45, canvasContainer.clientWidth / canvasContainer.clientHeight, 0.1, 100);
camera.position.set(0, 1.4, 4.2);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(canvasContainer.clientWidth, canvasContainer.clientHeight);
canvasContainer.appendChild(renderer.domElement);

const hemiLight = new THREE.HemisphereLight(0x77ccff, 0x050b1a, 1.3);
scene.add(hemiLight);
const pointLight = new THREE.PointLight(0x60e6ff, 2, 20);
pointLight.position.set(2, 3, 2);
scene.add(pointLight);

const robot = new THREE.Group();
scene.add(robot);

const holoMaterial = new THREE.MeshPhysicalMaterial({
  color: 0x52deff,
  emissive: 0x0a90c2,
  emissiveIntensity: 1,
  transmission: 0.6,
  transparent: true,
  opacity: 0.72,
  roughness: 0.18,
  metalness: 0.9,
});

const head = new THREE.Mesh(new THREE.SphereGeometry(0.44, 32, 32), holoMaterial);
head.position.y = 1.3;
robot.add(head);

const eyeBar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.12), new THREE.MeshStandardMaterial({ color: 0xb6f1ff, emissive: 0x5fdfff, emissiveIntensity: 0.7 }));
eyeBar.position.set(0, 1.33, 0.34);
robot.add(eyeBar);

const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 1.1, 32), holoMaterial);
torso.position.y = 0.36;
robot.add(torso);

const ring = new THREE.Mesh(
  new THREE.TorusGeometry(0.9, 0.04, 16, 60),
  new THREE.MeshBasicMaterial({ color: 0x6be8ff, transparent: true, opacity: 0.8 })
);
ring.rotation.x = Math.PI / 2;
ring.position.y = -0.35;
robot.add(ring);

const floor = new THREE.Mesh(
  new THREE.CircleGeometry(1.7, 64),
  new THREE.MeshBasicMaterial({ color: 0x44c8ff, transparent: true, opacity: 0.2 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.74;
scene.add(floor);

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();
  robot.rotation.y = Math.sin(t * 0.45) * 0.25;
  robot.position.y = Math.sin(t * 1.5) * 0.05;
  ring.rotation.z += 0.015;
  ring.position.y = -0.35 + Math.sin(t * 1.2) * 0.08;
  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  const { clientWidth, clientHeight } = canvasContainer;
  camera.aspect = clientWidth / clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(clientWidth, clientHeight);
});

function appendMessage(text, who) {
  const div = document.createElement('div');
  div.className = `message ${who}`;
  div.textContent = text;
  chatLog.appendChild(div);
  chatLog.scrollTop = chatLog.scrollHeight;
}

appendMessage('Hello! I am HoloBot. Ask me anything — I can use OpenAI if you add an API key.', 'bot');

async function generateReply(userText) {
  const key = apiKeyInput.value.trim();
  if (!key) {
    return `I heard: "${userText}"\n\nTip: add an OpenAI API key above for live model answers.`;
  }

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are a friendly hologram robot assistant.' },
        { role: 'user', content: userText },
      ],
      temperature: 0.8,
    }),
  });

  if (!response.ok) {
    const errorPayload = await response.text();
    throw new Error(`OpenAI request failed (${response.status}): ${errorPayload}`);
  }

  const payload = await response.json();
  return payload.choices?.[0]?.message?.content?.trim() || 'I could not generate a response.';
}

chatForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const userText = messageInput.value.trim();
  if (!userText) return;

  appendMessage(userText, 'user');
  messageInput.value = '';

  submitButton.disabled = true;
  appendMessage('Thinking...', 'bot');
  const thinkingBubble = chatLog.lastElementChild;

  try {
    const reply = await generateReply(userText);
    thinkingBubble.textContent = reply;
  } catch (error) {
    thinkingBubble.textContent = `Error: ${error.message}`;
  } finally {
    submitButton.disabled = false;
  }
});
