let mouseX = 0, mouseY = 0, targetAngleX = 0, targetAngleY = 0, currentAngleX = 0, currentAngleY = 0;
let buscandoEnInternet = false;

// OJO: Seguimiento ocular del cursor
window.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX - window.innerWidth / 2) / (window.innerWidth / 2);
    mouseY = (e.clientY - window.innerHeight / 2) / (window.innerHeight / 2);
    targetAngleY = mouseX * 0.8; targetAngleX = mouseY * 0.5;
});

// --- CANVAS Y GRÁFICOS TRIDIMENSIONALES ---
const canvas = document.getElementById('brain-canvas'); const ctx = canvas.getContext('2d');
let points = []; let pulses = [];

function resizeCanvas() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
window.addEventListener('resize', resizeCanvas); resizeCanvas();

// Distribución geométrica de las neuronas
for (let i = 0; i < 500; i++) {
    let u = Math.random() * Math.PI * 2; let v = Math.random() * Math.PI - Math.PI/2;
    let r = 160 * (1 + 0.18 * Math.sin(u*3) * Math.cos(v*3));
    let x = r * Math.cos(v) * Math.cos(u); let y = r * Math.sin(v) * 1.1; let z = r * Math.cos(v) * Math.sin(u) * 0.8;
    if(x > 0) x += 12; else x -= 12;
    points.push({x: x, y: y, z: z});
}

function drawBrain() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let cx = canvas.width / 2 - 100; let cy = canvas.height / 2;

    currentAngleY += (targetAngleY - currentAngleY) * 0.05;
    currentAngleX += (targetAngleX - currentAngleX) * 0.05;

    let cosY = Math.cos(currentAngleY); let sinY = Math.sin(currentAngleY);
    let cosX = Math.cos(currentAngleX); let sinX = Math.sin(currentAngleX);

    let chancePulse = buscandoEnInternet ? 0.98 : 0.25;
    if (Math.random() < chancePulse && points.length > 0) {
        let p1 = points[Math.floor(Math.random() * points.length)];
        let p2 = points[Math.floor(Math.random() * points.length)];
        pulses.push({start: p1, end: p2, progress: 0, speed: buscandoEnInternet ? 0.15 : 0.05});
    }

    ctx.lineWidth = buscandoEnInternet ? 2.5 : 1.5;
    for(let i = pulses.length-1; i >= 0; i--) {
        let p = pulses[i]; p.progress += p.speed;
        let x1 = p.start.x * cosY - p.start.z * sinY; let x2 = p.end.x * cosY - p.end.z * sinY;
        let y1 = p.start.y * cosX - (p.start.z * cosY + p.start.x * sinY) * sinX;
        let y2 = p.end.y * cosX - (p.end.z * cosY + p.end.x * sinY) * sinX;
        
        ctx.strokeStyle = buscandoEnInternet ? 'rgba(255, 215, 0, '+ (1 - p.progress) +')' : 'rgba(112, 0, 255, '+ (1 - p.progress) +')';
        ctx.beginPath(); ctx.moveTo(x1 + cx, y1 + cy); ctx.lineTo(x1 + (x2 - x1) * p.progress + cx, y1 + (y2 - y1) * p.progress + cy); ctx.stroke();
        if(p.progress >= 1) pulses.splice(i, 1);
    }

    for (let p of points) {
        let xRot = p.x * cosY - p.z * sinY; let zRot = p.z * cosY + p.x * sinY;
        let yRot = p.y * cosX - zRot * sinX; let depth = p.y * sinX + zRot * cosX;
        let scale = (depth + 300) / 300;

        ctx.fillStyle = buscandoEnInternet ? `rgb(${Math.floor(255*scale)}, ${Math.floor(215*scale)}, 0)` : `rgb(0, ${Math.floor(200*scale)}, 255)`;
        ctx.beginPath(); ctx.arc(xRot + cx, yRot + cy, Math.max(0.5, (buscandoEnInternet ? 2.5 : 1.8) * scale), 0, Math.PI * 2); ctx.fill();
    }

    requestAnimationFrame(drawBrain);
}

// --- AUDIO: OÍDO Y BOCA NATURAL ---
let reconocimiento; let escuchando = false;
if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
    reconocimiento = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
    reconocimiento.lang = 'es-ES';
    reconocimiento.onstart = () => { escuchando = true; document.getElementById('mic-btn').className = 'listening'; };
    reconocimiento.onresult = (e) => { document.getElementById('user-input').value = e.results.transcript; processInput(); };
    reconocimiento.onend = () => { escuchando = false; document.getElementById('mic-btn').className = ''; };
}
function toggleHearing() { if(escuchando) reconocimiento.stop(); else reconocimiento.start(); }

function hablar(texto) {
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(texto.replace(/[*•\[\]:\(\)]/g, ''));
        u.lang = 'es-ES'; u.rate = 1.0; u.pitch = 0.9;
        window.speechSynthesis.speak(u);
    }
}

// --- CONEXIÓN AL BACKEND GLOBAL ---
async function processInput() {
    const inputField = document.getElementById('user-input');
    const prompt = inputField.value.trim();
    if (!prompt) return;

    addMessage(prompt, 'user');
    inputField.value = '';

    buscandoEnInternet = true;
    addMessage("Rastreando bases de datos globales e indexando información viva...", "internet");
    updateUI(99, 290, 85);

    try {
        const response = await fetch('http://localhost:3000/api/ask', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt: prompt })
        });
        
        const data = await response.json();
        
        buscandoEnInternet = false;
        addMessage(data.reply, 'brain');
        hablar(data.reply);
        updateUI(20, 60, 0);

    } catch (error) {
        buscandoEnInternet = false;
        let errMsg = "Error de enlace neuronal. Ejecuta el servidor en la consola.";
        addMessage(errMsg, 'brain'); hablar(errMsg);
        updateUI(10, 30, 0);
    }
}

function addMessage(text, sender) {
    const t = document.getElementById('chat-timeline'); const m = document.createElement('div');
    m.className = `msg ${sender}`; m.innerText = text; t.appendChild(m); t.scrollTop = t.scrollHeight;
}

function updateUI(frontal, sinapsis, netSpeed) {
    document.getElementById('val-frontal').innerText = frontal + '%';
    document.getElementById('bar-frontal').style.width = frontal + '%';
    document.getElementById('val-sinapsis').innerText = sinapsis + ' Hz';
    document.getElementById('bar-sinapsis').style.width = (sinapsis/300*100) + '%';
    document.getElementById('val-internet').innerText = netSpeed + ' GB/s';
    document.getElementById('bar-internet').style.width = (netSpeed/100*100) + '%';
}

drawBrain();
