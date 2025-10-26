document.addEventListener('DOMContentLoaded', () => {
    // 获取Canvas元素
    const canvas = document.getElementById('fireworksCanvas');
    const ctx = canvas.getContext('2d');
    const clearBtn = document.getElementById('clearBtn');
    const soundBtn = document.getElementById('soundBtn');
    
    // 简化Canvas尺寸设置，直接使用窗口尺寸以确保正确显示
    function resizeCanvas() {
        // 使用窗口尺寸直接设置Canvas
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        
        // 清除之前可能有的缩放变换
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        
        // 调整CSS样式
        canvas.style.width = window.innerWidth + 'px';
        canvas.style.height = window.innerHeight + 'px';
    }
    
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    // 存储所有烟花和粒子
    const fireworks = [];
    const particles = [];
    
    // 颜色数组
    const colors = [
        '#FF3366', // 粉红色
        '#33CCFF', // 蓝色
        '#FFCC00', // 黄色
        '#66FF99', // 绿色
        '#CC66FF', // 紫色
        '#FF6666', // 红色
        '#33FFCC', // 青色
        '#FF9933'  // 橙色
    ];
    
    // 音效控制
    let soundEnabled = true;
    let explosionSound = null;
    
    // 创建音效
    function createExplosionSound() {
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(100, audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(50, audioContext.currentTime + 0.3);
            
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
            
            oscillator.type = 'sine';
            
            explosionSound = {
                play: function() {
                    if (!audioContext) return;
                    
                    try {
                        // 恢复AudioContext（如果被暂停）
                        if (audioContext.state === 'suspended') {
                            audioContext.resume();
                        }
                        
                        const newOscillator = audioContext.createOscillator();
                        const newGainNode = audioContext.createGain();
                        
                        newOscillator.connect(newGainNode);
                        newGainNode.connect(audioContext.destination);
                        
                        newOscillator.frequency.setValueAtTime(100, audioContext.currentTime);
                        newOscillator.frequency.exponentialRampToValueAtTime(50, audioContext.currentTime + 0.3);
                        
                        newGainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
                        newGainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
                        
                        newOscillator.type = 'sine';
                        newOscillator.start();
                        newOscillator.stop(audioContext.currentTime + 0.3);
                    } catch (e) {
                        console.log('无法播放音效:', e);
                    }
                }
            };
        } catch (e) {
            console.log('浏览器不支持Web Audio API:', e);
        }
    }
    
    createExplosionSound();
    
    // 烟花类
    class Firework {
        constructor(x, y) {
            this.x = x;
            this.y = canvas.height; // 从底部发射
            // 确保目标Y坐标在画布有效区域内
            this.targetY = Math.min(Math.max(y, canvas.height * 0.1), canvas.height * 0.7);
            this.color = colors[Math.floor(Math.random() * colors.length)];
            this.size = Math.random() * 3 + 2;
            this.speed = Math.random() * 5 + 5;
            this.gravity = 0.1;
            this.velocity = -this.speed;
            this.exploded = false;
            this.trail = [];
        }
        
        update() {
            // 添加轨迹点
            this.trail.push({x: this.x, y: this.y, alpha: 1});
            if (this.trail.length > 20) {
                this.trail.shift();
            }
            
            // 更新位置
            this.velocity += this.gravity;
            this.y += this.velocity;
            
            // 检查是否到达目标位置或底部
            if (this.y <= this.targetY || this.velocity >= 0) {
                this.explode();
            }
        }
        
        explode() {
            this.exploded = true;
            
            // 播放音效
            if (soundEnabled && explosionSound) {
                explosionSound.play();
            }
            
            // 生成粒子
            const particleCount = Math.floor(Math.random() * 100) + 50;
            const sizeFactor = Math.random() * 1 + 0.5;
            
            for (let i = 0; i < particleCount; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = Math.random() * 6 + 2;
                const vx = Math.cos(angle) * speed;
                const vy = Math.sin(angle) * speed;
                const radius = Math.random() * 3 * sizeFactor + 1;
                const particleColor = this.color;
                
                particles.push(new Particle(
                    this.x,
                    this.y,
                    vx,
                    vy,
                    radius,
                    particleColor
                ));
            }
        }
        
        draw() {
            // 绘制轨迹
            for (let i = 0; i < this.trail.length; i++) {
                const trailPoint = this.trail[i];
                ctx.globalAlpha = trailPoint.alpha * 0.5;
                ctx.fillStyle = this.color;
                ctx.beginPath();
                ctx.arc(trailPoint.x, trailPoint.y, this.size * 0.5, 0, Math.PI * 2);
                ctx.fill();
                
                // 淡出轨迹
                this.trail[i].alpha -= 0.05;
            }
            
            // 绘制烟花头
            ctx.globalAlpha = 1;
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    // 粒子类
    class Particle {
        constructor(x, y, vx, vy, radius, color) {
            this.x = x;
            this.y = y;
            this.vx = vx;
            this.vy = vy;
            this.radius = radius;
            this.color = color;
            this.gravity = 0.1;
            this.friction = 0.95;
            this.alpha = 1;
            this.life = Math.random() * 50 + 50;
            this.currentLife = 0;
        }
        
        update() {
            this.vx *= this.friction;
            this.vy *= this.friction;
            this.vy += this.gravity;
            
            this.x += this.vx;
            this.y += this.vy;
            
            this.currentLife++;
            this.alpha = 1 - (this.currentLife / this.life);
        }
        
        draw() {
            ctx.globalAlpha = this.alpha;
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fill();
        }
        
        isDead() {
            return this.alpha <= 0;
        }
    }
    
    // 添加烟花
        function addFirework(x, y) {
            fireworks.push(new Firework(x, y));
        }
        
        // 清除所有烟花和粒子
        function clearAll() {
            fireworks.length = 0;
            particles.length = 0;
        }
        
        // 切换音效
        function toggleSound() {
            soundEnabled = !soundEnabled;
            soundBtn.textContent = soundEnabled ? '关闭音效' : '开启音效';
        }
        
        // 动画循环
        function animate() {
            // 清空画布
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            // 绘制和更新烟花
            for (let i = fireworks.length - 1; i >= 0; i--) {
                fireworks[i].update();
                fireworks[i].draw();
                
                if (fireworks[i].exploded) {
                    fireworks.splice(i, 1);
                }
            }
            
            // 绘制和更新粒子
            for (let i = particles.length - 1; i >= 0; i--) {
                particles[i].update();
                particles[i].draw();
                
                if (particles[i].isDead()) {
                    particles.splice(i, 1);
                }
            }
            
            requestAnimationFrame(animate);
        }
        
        let isAutoMode = false;
        let autoModeTimer = null;
        let autoFireworkTimer = null;
        
        // 随机添加烟花
        function addRandomFirework() {
            // 确保烟花在可见区域内生成
            const x = Math.random() * window.innerWidth * 0.8 + window.innerWidth * 0.1; // 左右各留10%边距
            // 确保烟花在画布中间偏上位置爆炸
            const y = Math.random() * window.innerHeight * 0.5 + window.innerHeight * 0.1; // 上半部分
            addFirework(x, y);
        }
        
        // 启动自动模式
        function startAutoMode() {
            if (isAutoMode) return;
            
            isAutoMode = true;
            
            // 立即生成一批烟花
            const initialCount = Math.floor(Math.random() * 5) + 3;
            for (let i = 0; i < initialCount; i++) {
                setTimeout(addRandomFirework, i * 200);
            }
            
            // 设置间隔随机生成烟花
            autoFireworkTimer = setInterval(() => {
                const count = Math.floor(Math.random() * 3) + 1;
                for (let i = 0; i < count; i++) {
                    setTimeout(addRandomFirework, i * 150);
                }
            }, 2000 + Math.random() * 3000); // 2-5秒间隔
            
            // 1分钟后停止自动模式
            autoModeTimer = setTimeout(() => {
                stopAutoMode();
            }, 60000);
        }
        
        // 停止自动模式
        function stopAutoMode() {
            if (!isAutoMode) return;
            
            isAutoMode = false;
            clearInterval(autoFireworkTimer);
            clearTimeout(autoModeTimer);
        }
        
        // 事件监听器 - 支持鼠标点击
        canvas.addEventListener('click', (e) => {
            e.preventDefault(); // 防止默认行为
            handleInteraction();
        });
        
        // 添加触摸事件支持 - 移动设备
        canvas.addEventListener('touchstart', (e) => {
            e.preventDefault(); // 防止触摸时的默认缩放行为
            handleInteraction();
        });
        
        // 处理交互（点击或触摸）
        function handleInteraction() {
            if (isAutoMode) {
                // 如果已经在自动模式，停止当前模式
                stopAutoMode();
            } else {
                // 启动自动模式
                startAutoMode();
            }
        }
    
    canvas.addEventListener('mousemove', (e) => {
        // 可以添加鼠标移动时的效果，例如粒子跟随等
    });
    
    clearBtn.addEventListener('click', clearAll);
    soundBtn.addEventListener('click', toggleSound);
    
    // 开始动画
    animate();
    
    // 自动发射烟花（可选功能）
    function autoLaunchFireworks() {
        const x = Math.random() * canvas.width;
        const y = Math.random() * canvas.height * 0.6 + canvas.height * 0.1;
        addFirework(x, y);
        
        // 随机间隔发射
        setTimeout(autoLaunchFireworks, Math.random() * 5000 + 2000);
    }
    
    // 启动自动发射（可选）
    // autoLaunchFireworks();
});