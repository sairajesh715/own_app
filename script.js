const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

let width, height;
let mouse = { x: -1000, y: -1000 };

// Configuration
const config = {
    segmentCount: 40,
    segmentSpacing: 8,
    snakeSpeed: 3.5,
    turnSpeed: 0.1,
    repelRadius: 250,
    repelForce: 0.2,
    baseColor: 180, // Hue
    colorSpeed: 0.5,
    particleCount: 50
};

class Particle {
    constructor(x, y, hue) {
        this.x = x;
        this.y = y;
        this.hue = hue;
        this.size = Math.random() * 3 + 1;
        this.speedX = (Math.random() - 0.5) * 1;
        this.speedY = (Math.random() - 0.5) * 1;
        this.life = 1.0;
        this.decay = Math.random() * 0.02 + 0.01;
    }

    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        this.life -= this.decay;
    }

    draw(ctx) {
        ctx.fillStyle = `hsla(${this.hue}, 100%, 70%, ${this.life})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

class Snake {
    constructor() {
        this.segments = [];
        this.angle = Math.random() * Math.PI * 2;
        this.colorHue = config.baseColor;
        this.particles = [];

        // Head position
        this.head = { x: width / 2, y: height / 2 };

        // Initialize segments
        for (let i = 0; i < config.segmentCount; i++) {
            this.segments.push({
                x: width / 2 - i * config.segmentSpacing,
                y: height / 2
            });
        }
    }

    update() {
        // 1. Calculate desired direction (random wander + wall avoidance)
        this.angle += (Math.random() - 0.5) * 0.3;

        // Wall avoidance
        const margin = 100;
        if (this.head.x < margin) this.angle += 0.15;
        if (this.head.x > width - margin) this.angle += 0.15;
        if (this.head.y < margin) this.angle += 0.15;
        if (this.head.y > height - margin) this.angle += 0.15;

        // 2. Mouse Repulsion
        const dx = this.head.x - mouse.x;
        const dy = this.head.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        let vx = Math.cos(this.angle) * config.snakeSpeed;
        let vy = Math.sin(this.angle) * config.snakeSpeed;

        if (dist < config.repelRadius) {
            const repelAngle = Math.atan2(dy, dx);
            const force = (1 - dist / config.repelRadius) * config.snakeSpeed * 3;

            vx += Math.cos(repelAngle) * force;
            vy += Math.sin(repelAngle) * force;

            // Smoothly adjust angle towards new velocity vector
            const targetAngle = Math.atan2(vy, vx);
            // Simple ease towards target angle could work, or just set it
            this.angle = targetAngle;

            // Panic color shift
            this.colorHue += 2;
        }

        // Move head
        this.head.x += Math.cos(this.angle) * config.snakeSpeed;
        this.head.y += Math.sin(this.angle) * config.snakeSpeed;

        // Wrap around (just in case)
        if (this.head.x < 0) this.head.x = width;
        if (this.head.x > width) this.head.x = 0;
        if (this.head.y < 0) this.head.y = height;
        if (this.head.y > height) this.head.y = 0;

        // 3. Update Segments (Inverse Kinematics)
        this.dragSegment(0, this.head.x, this.head.y);
        for (let i = 0; i < this.segments.length - 1; i++) {
            this.dragSegment(i + 1, this.segments[i].x, this.segments[i].y);
        }

        // Color cycling
        this.colorHue += config.colorSpeed;

        // Add particles occasionally
        if (Math.random() < 0.3) {
            this.particles.push(new Particle(this.head.x, this.head.y, this.colorHue));
        }

        // Update particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            this.particles[i].update();
            if (this.particles[i].life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }

    dragSegment(i, xin, yin) {
        const dx = xin - this.segments[i].x;
        const dy = yin - this.segments[i].y;
        const angle = Math.atan2(dy, dx);

        this.segments[i].x = xin - Math.cos(angle) * config.segmentSpacing;
        this.segments[i].y = yin - Math.sin(angle) * config.segmentSpacing;
    }

    draw() {
        // Draw glow
        ctx.shadowBlur = 15;
        ctx.shadowColor = `hsl(${this.colorHue}, 100%, 50%)`;

        // Draw segments as a continuous line with varying width
        ctx.beginPath();
        if (this.segments.length > 0) {
            ctx.moveTo(this.segments[0].x, this.segments[0].y);
            for (let i = 1; i < this.segments.length - 2; i++) {
                const xc = (this.segments[i].x + this.segments[i + 1].x) / 2;
                const yc = (this.segments[i].y + this.segments[i + 1].y) / 2;
                ctx.quadraticCurveTo(this.segments[i].x, this.segments[i].y, xc, yc);
            }
            if (this.segments.length > 2) {
                const n = this.segments.length - 1;
                ctx.quadraticCurveTo(
                    this.segments[n - 1].x, this.segments[n - 1].y,
                    this.segments[n].x, this.segments[n].y
                );
            }
        }

        ctx.strokeStyle = `hsl(${this.colorHue}, 90%, 60%)`;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Draw circles at joints for "robotic" or segmented look (optional, adds texture)
        // Let's keep it clean for "stunning abstract", but maybe a brighter head

        // Head
        ctx.fillStyle = `hsl(${this.colorHue}, 100%, 80%)`;
        ctx.shadowBlur = 30;
        ctx.beginPath();
        ctx.arc(this.head.x, this.head.y, 5, 0, Math.PI * 2);
        ctx.fill();

        // Draw Particles
        ctx.shadowBlur = 10;
        for (let p of this.particles) {
            p.draw(ctx);
        }

        ctx.shadowBlur = 0;
    }
}

let snake;

function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    if (!snake) snake = new Snake();
}

function loop() {
    requestAnimationFrame(loop);

    // Trail effect using semi-transparent fill
    ctx.fillStyle = 'rgba(5, 5, 5, 0.25)';
    ctx.fillRect(0, 0, width, height);

    snake.update();
    snake.draw();
}

window.addEventListener('mousemove', e => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
});

window.addEventListener('resize', resize);

resize();
loop();
