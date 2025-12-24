// ============================================
// GAME ENGINE - Object-Oriented Endless Runner
// ============================================

// Canvas setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
let languageMode = 'bilingual'; // 'bilingual' | 'en'
window.languageMode = languageMode;
window.getLanguageMode = () => languageMode;

// 简单翻译助手：根据语言模式返回文本
function tr(zh, en) {
    return languageMode === 'en' ? en : `${zh} / ${en}`;
}

// ============================================
// 资源加载器 (Asset Loader)
// ============================================
class AssetLoader {
    constructor() {
        this.images = {};
        this.loaded = false;
        this.loadProgress = 0;
        this.totalAssets = 0;
    }

    // 加载所有资源
    async loadAll() {
        const assets = [
            { key: 'player-cat', path: 'assets/player-cat.png' },
            { key: 'player-dog', path: 'assets/player-dog.png' },
            { key: 'player-dragon', path: 'assets/player-dragon.png' },
            { key: 'obs-email', path: 'assets/obs-email.png' },
            { key: 'obs-meeting', path: 'assets/obs-meeting.png' },
            { key: 'obs-deadline', path: 'assets/obs-deadline.png' },
            { key: 'coin', path: 'assets/coin.png' }
        ];

        this.totalAssets = assets.length;
        const loadPromises = assets.map(asset => this.loadImage(asset.key, asset.path));
        
        try {
            await Promise.all(loadPromises);
            this.loaded = true;
            console.log('所有资源加载完成');
        } catch (error) {
            console.error('资源加载失败:', error);
            // 即使加载失败也继续游戏（使用占位符）
            this.loaded = true;
        }
    }

    // 加载单个图片
    loadImage(key, path) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                this.images[key] = img;
                this.loadProgress++;
                resolve(img);
            };
            img.onerror = () => {
                console.warn(`图片加载失败: ${path}，将使用占位符`);
                this.images[key] = null;
                this.loadProgress++;
                resolve(null);
            };
            img.src = path;
        });
    }

    // 获取图片
    getImage(key) {
        return this.images[key] || null;
    }
}

// 全局资源加载器
const assetLoader = new AssetLoader();

// ============================================
// 音效管理器 (Sound Manager)
// ============================================
class SoundManager {
    constructor() {
        this.sounds = {};
        this.enabled = true;
        this.bgmEnabled = true;
        this.bgmVolume = 0.3; // 背景音乐音量（30%）
        this.sfxVolume = 0.5; // 音效音量（50%）
        this.loadSettings();
    }

    // 从localStorage加载设置
    loadSettings() {
        try {
            this.enabled = localStorage.getItem('sfxEnabled') !== 'false';
            this.bgmEnabled = localStorage.getItem('bgmEnabled') !== 'false';
            const sfxVol = localStorage.getItem('sfxVolume');
            const bgmVol = localStorage.getItem('bgmVolume');
            if (sfxVol) this.sfxVolume = parseFloat(sfxVol);
            if (bgmVol) this.bgmVolume = parseFloat(bgmVol);
        } catch (e) {
            console.warn('加载音效设置失败:', e);
        }
    }

    // 保存设置到localStorage
    saveSettings() {
        try {
            localStorage.setItem('sfxEnabled', this.enabled);
            localStorage.setItem('bgmEnabled', this.bgmEnabled);
            localStorage.setItem('sfxVolume', this.sfxVolume);
            localStorage.setItem('bgmVolume', this.bgmVolume);
        } catch (e) {
            console.warn('保存音效设置失败:', e);
        }
    }

    // 加载单个音效
    async loadSound(name, path) {
        return new Promise((resolve, reject) => {
            const audio = new Audio(path);
            audio.preload = 'auto';
            audio.oncanplaythrough = () => resolve(audio);
            audio.onerror = () => {
                console.warn(`音效加载失败: ${path}`);
                resolve(null); // 即使失败也继续
            };
            this.sounds[name] = audio;
        });
    }

    // 加载所有音效
    async loadAll() {
        const soundFiles = [
            // 这里使用 .wav + .mp3 混合格式：效果完全没问题
            { name: 'jump', path: 'assets/sounds/jump.wav' },
            { name: 'coin', path: 'assets/sounds/coin.wav' },
            { name: 'hit', path: 'assets/sounds/hit.wav' },
            { name: 'gameover', path: 'assets/sounds/gameover.wav' },
            // 背景音乐使用 mp3（你现在的文件格式）
            { name: 'bgm', path: 'assets/sounds/bgm.mp3' },
            { name: 'click', path: 'assets/sounds/click.wav' },
            { name: 'highscore', path: 'assets/sounds/highscore.wav' }
        ];

        try {
            await Promise.all(soundFiles.map(sound => this.loadSound(sound.name, sound.path)));
            console.log('音效加载完成');
        } catch (error) {
            console.warn('部分音效加载失败:', error);
        }
    }

    // 播放音效
    play(name, volume = null) {
        if (!this.enabled) return;
        
        const sound = this.sounds[name];
        if (!sound) {
            // 静默失败，不显示警告（音效文件可能不存在）
            return;
        }

        try {
            // 创建新的音频实例（允许多次播放）
            const audio = sound.cloneNode();
            audio.volume = volume !== null ? volume : this.sfxVolume;
            audio.play().catch(e => {
                // 静默处理播放失败（可能是用户未交互）
            });
        } catch (e) {
            // 静默处理错误
        }
    }

    // 播放背景音乐
    playBGM() {
        if (!this.bgmEnabled) return;
        
        const bgm = this.sounds['bgm'];
        if (!bgm) return;

        try {
            bgm.loop = true;
            bgm.volume = this.bgmVolume;
            bgm.play().catch(e => {
                // 需要用户交互后才能播放
                console.log('背景音乐需要用户交互后才能播放');
            });
        } catch (e) {
            // 静默处理错误
        }
    }

    // 停止背景音乐
    stopBGM() {
        const bgm = this.sounds['bgm'];
        if (bgm) {
            bgm.pause();
            bgm.currentTime = 0;
        }
    }

    // 切换音效开关
    toggleSFX() {
        this.enabled = !this.enabled;
        this.saveSettings();
        this.updateSFXButton();
        return this.enabled;
    }

    // 切换背景音乐开关
    toggleBGM() {
        this.bgmEnabled = !this.bgmEnabled;
        this.saveSettings();
        this.updateBGMButton();
        
        if (this.bgmEnabled) {
            this.playBGM();
        } else {
            this.stopBGM();
        }
        return this.bgmEnabled;
    }

    // 更新音效按钮显示
    updateSFXButton() {
        const btn = document.getElementById('toggleSFX');
        if (btn) {
            btn.textContent = this.enabled ? '🔊' : '🔇';
            btn.title = this.enabled ? '音效：开' : '音效：关';
        }
    }

    // 更新背景音乐按钮显示
    updateBGMButton() {
        const btn = document.getElementById('toggleBGM');
        if (btn) {
            btn.textContent = this.bgmEnabled ? '🎵' : '🔇';
            btn.title = this.bgmEnabled ? '背景音乐：开' : '背景音乐：关';
        }
    }

    // 初始化按钮显示
    initButtons() {
        this.updateSFXButton();
        this.updateBGMButton();
    }
}

// 全局音效管理器
const soundManager = new SoundManager();

// Responsive canvas sizing
function resizeCanvas() {
    if (window.innerWidth <= 768) {
        canvas.style.width = '100%';
        canvas.style.height = 'auto';
    } else {
        canvas.width = 800;
        canvas.height = 400;
    }
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// ============================================
// CLASS: Player
// ============================================
class Player {
    constructor(x, y, skin = 'cat') {
        this.x = x;
        this.y = y;
        this.baseWidth = 60;  // 基础体型，兼顾清晰度与灵活度
        this.baseHeight = 60;
        this.width = this.baseWidth;
        this.height = this.baseHeight;
        this.velocityY = 0;
        this.isJumping = false;
        this.jumpCount = 0;      // 当前已跳次数（用于二段跳）
        this.maxJumps = 2;       // 最大跳跃次数
        this.isSliding = false;  // 滑铲状态
        this.slideDuration = 35; // 滑铲持续帧数（约0.6s）
        this.slideTimer = 0;
        this.slideHeight = 38;   // 滑铲时降低碰撞箱
        this.color = '#ff6b6b';
        this.speed = 5;
        this.groundY = canvas.height - 70; // 调整地面位置以适应角色尺寸
        this.skin = skin; // 'cat', 'dog', 'dragon'
    }

    // 设置皮肤
    setSkin(skin) {
        this.skin = skin;
    }

    jump() {
        // 滑铲中跳跃会先结束滑铲
        if (this.isSliding) {
            this.endSlide();
        }

        // 二段跳：允许在空中再按一次
        if (this.jumpCount < this.maxJumps) {
            this.isJumping = true;
            this.jumpCount++;
            this.velocityY = -12; // 维持较平滑的跳跃高度
            soundManager.play('jump'); // 播放跳跃音效
        }
    }

    // 开启滑铲
    slide() {
        // 只允许在地面开启滑铲
        if (this.isSliding) return;
        if (this.isJumping) return;

        this.isSliding = true;
        this.slideTimer = this.slideDuration;
        this.height = this.slideHeight;
        // 让脚保持贴地
        this.y = this.groundY - this.height;
        soundManager.play('click'); // 用点击音代替滑铲音
    }

    // 结束滑铲，恢复体型
    endSlide() {
        this.isSliding = false;
        this.height = this.baseHeight;
        this.y = Math.min(this.y, this.groundY - this.height);
    }

    update() {
        // 应用重力（只控制竖直方向，不再让角色自动向右跑出屏幕）
        this.velocityY += 0.5;
        this.y += this.velocityY;
        
        // Ground collision
        if (this.y + this.height >= this.groundY) {
            this.y = this.groundY - this.height;
            this.velocityY = 0;
            this.isJumping = false;
            this.jumpCount = 0; // 落地重置跳跃次数
        }

        // 滑铲计时
        if (this.isSliding) {
            this.slideTimer--;
            this.height = this.slideHeight;
            this.y = this.groundY - this.height;
            if (this.slideTimer <= 0) {
                this.endSlide();
            }
        } else {
            // 确保高度恢复
            this.height = this.baseHeight;
        }
    }

    draw() {
        // 根据皮肤获取图片
        const skinMap = {
            'cat': 'player-cat',
            'dog': 'player-dog',
            'dragon': 'player-dragon',
            'default': 'player-cat'
        };
        
        const imageKey = skinMap[this.skin] || 'player-cat';
        const img = assetLoader.getImage(imageKey);
        
        if (img) {
            // 绘制图片
            ctx.drawImage(img, this.x, this.y, this.width, this.height);
        } else {
            // 占位符（如果图片未加载）
            ctx.fillStyle = this.color;
            ctx.fillRect(this.x, this.y, this.width, this.height);
            
            // 绘制眼睛（meme face）
            ctx.fillStyle = '#fff';
            ctx.fillRect(this.x + 8, this.y + 10, 8, 8);
            ctx.fillRect(this.x + 24, this.y + 10, 8, 8);
            ctx.fillStyle = '#000';
            ctx.fillRect(this.x + 10, this.y + 12, 4, 4);
            ctx.fillRect(this.x + 26, this.y + 12, 4, 4);
        }
    }

    getBounds() {
        return { x: this.x, y: this.y, width: this.width, height: this.height };
    }
}

// ============================================
// CLASS: Obstacle
// ============================================
class Obstacle {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.width = 45;  // 平衡尺寸：既清晰又不会太笨重
        this.height = 45; // 平衡尺寸：既清晰又不会太笨重
        this.type = type; // 0: email, 1: meeting, 2: deadline
        this.speed = 5;
        this.active = true;
    }

    update() {
        this.x -= this.speed;
        if (this.x + this.width < 0) {
            this.active = false;
        }
    }

    draw() {
        // 根据类型获取图片
        const typeMap = {
            0: 'obs-email',    // 邮件
            1: 'obs-meeting',  // 会议
            2: 'obs-deadline'  // 截止日期
        };
        
        const imageKey = typeMap[this.type];
        const img = assetLoader.getImage(imageKey);
        
        if (img) {
            // 绘制图片
            ctx.drawImage(img, this.x, this.y, this.width, this.height);
        } else {
            // 占位符（如果图片未加载）
            const icons = ['📧', '📅', '⏰'];
            ctx.fillStyle = '#ff4757';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            ctx.font = '20px Arial';
            ctx.fillText(icons[this.type], this.x + 5, this.y + 22);
        }
    }

    getBounds() {
        return { x: this.x, y: this.y, width: this.width, height: this.height };
    }
}

// ============================================
// CLASS: Coin
// ============================================
class Coin {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 35;  // 平衡尺寸：既清晰又不会太笨重
        this.height = 35; // 平衡尺寸：既清晰又不会太笨重
        this.speed = 5;
        this.active = true;
        this.rotation = 0;
    }

    update() {
        this.x -= this.speed;
        this.rotation += 0.2;
        if (this.x + this.width < 0) {
            this.active = false;
        }
    }

    draw() {
        ctx.save();
        ctx.translate(this.x + this.width/2, this.y + this.height/2);
        ctx.rotate(this.rotation);
        
        const img = assetLoader.getImage('coin');
        
        if (img) {
            // 绘制图片（带旋转）
            ctx.drawImage(img, -this.width/2, -this.height/2, this.width, this.height);
        } else {
            // 占位符（如果图片未加载）
            ctx.fillStyle = '#ffd700';
            ctx.beginPath();
            ctx.arc(0, 0, this.width/2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffed4e';
            ctx.font = '16px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('💰', 0, 5);
        }
        
        ctx.restore();
    }

    getBounds() {
        return { x: this.x, y: this.y, width: this.width, height: this.height };
    }
}

// ============================================
// CLASS: Particle (for effects)
// ============================================
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 4;
        this.vy = (Math.random() - 0.5) * 4;
        this.life = 30;
        this.color = color;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life--;
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, 3, 3);
    }
}

// ============================================
// CLASS: FloatingText
// ============================================
class FloatingText {
    constructor(x, y, text, color = '#00ff00') {
        this.x = x;
        this.y = y;
        this.text = text;
        this.color = color;
        this.life = 60;
        this.alpha = 1;
    }

    update() {
        this.y -= 2;
        this.life--;
        this.alpha = this.life / 60;
    }

    draw() {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.font = 'bold 16px "Press Start 2P", monospace';
        ctx.fillText(this.text, this.x, this.y);
        ctx.restore();
    }
}

// ============================================
// CLASS: Game (Main Game Engine)
// ============================================
class Game {
    constructor() {
        this.state = 'start'; // start, playing, gameover
        // 默认使用cat皮肤，后续会根据商店选择更新
        // 调整初始位置以适应角色尺寸（60x60）
        this.player = new Player(50, canvas.height - 130, 'cat');
        this.obstacles = [];
        this.coins = [];
        this.particles = [];
        this.floatingTexts = [];
        this.score = 0;
        this.earnings = 0;
        this.highScore = this.loadHighScore();
        this.totalPlays = this.loadStat('totalPlays', 0);
        this.totalScore = this.loadStat('totalScore', 0);
        this.obstacleTimer = 0;
        this.coinTimer = 0;
        this.baseSpeed = 10; // 提高初始速度，让游戏节奏更快更刺激
        this.screenShake = 0;
        this.doubleEarnings = false;
        this.doubleEarningsTimer = 0;
        this.lastScoreUpdate = 0;
        this.lastEarningsUpdate = 0;
        this.milestoneConfig = [
            { id: 'score-500', type: 'score', threshold: 500, message: '里程碑：分数500 / Milestone: Score 500', reward: 'double-earnings-10s' },
            { id: 'score-1000', type: 'score', threshold: 1000, message: '里程碑：分数1000 / Milestone: Score 1000', reward: 'double-earnings-10s' },
            { id: 'earn-10', type: 'earnings', threshold: 10, message: '收益破$10！/ Earnings $10 reached!', reward: 'double-earnings-10s' },
            { id: 'earn-20', type: 'earnings', threshold: 20, message: '收益破$20！/ Earnings $20 reached!', reward: 'double-earnings-15s' }
        ];
        this.reachedMilestones = new Set();
        this.milestoneTimeout = null;
        this.paused = false; // 是否被弹窗/广告暂停
        this.pauseReasons = new Set(); // 记录暂停来源
        this.promptSuppressUntil = 0; // 用于抑制重复弹窗（例如关店后立即再提示）
        
        // Object pools
        this.obstaclePool = [];
        this.coinPool = [];
        this.particlePool = [];
        
        // Monetization system
        this.monetizationManager = null;
        
        this.setupEventListeners();
    }

    // Load high score from localStorage
    loadHighScore() {
        try {
            return parseInt(localStorage.getItem('memeOfficeHighScore') || '0');
        } catch (e) {
            return 0;
        }
    }

    // Load statistics
    loadStat(key, defaultValue) {
        try {
            return parseInt(localStorage.getItem(`memeOffice_${key}`) || defaultValue);
        } catch (e) {
            return defaultValue;
        }
    }

    // Save high score
    saveHighScore() {
        try {
            if (this.score > this.highScore) {
                this.highScore = this.score;
                localStorage.setItem('memeOfficeHighScore', this.highScore.toString());
                // 注意：高分音效在gameOver中播放，避免重复
            }
            this.totalPlays++;
            this.totalScore += this.score;
            localStorage.setItem('memeOffice_totalPlays', this.totalPlays.toString());
            localStorage.setItem('memeOffice_totalScore', this.totalScore.toString());
        } catch (e) {
            console.error('Failed to save stats:', e);
        }
    }

    // AABB Collision Detection
    checkCollision(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }

    // Create obstacle from pool or new
    createObstacle() {
        let obstacle = this.obstaclePool.find(o => !o.active);
        if (!obstacle) {
            const type = Math.floor(Math.random() * 3);
            // 调整障碍物生成位置以适应尺寸（45x45）
            const y = canvas.height - 115 - Math.random() * 50;
            obstacle = new Obstacle(canvas.width, y, type);
            this.obstaclePool.push(obstacle);
        } else {
            obstacle.x = canvas.width;
                obstacle.y = canvas.height - 115 - Math.random() * 50;
            obstacle.type = Math.floor(Math.random() * 3);
            obstacle.active = true;
        }
        obstacle.speed = this.baseSpeed + Math.floor(this.score / 100) * 0.2;
        return obstacle;
    }

    // Create coin from pool or new
    createCoin() {
        let coin = this.coinPool.find(c => !c.active);
        if (!coin) {
            // 调整硬币生成位置以适应尺寸（35x35）
            const y = canvas.height - 105 - Math.random() * 150;
            coin = new Coin(canvas.width, y);
            this.coinPool.push(coin);
        } else {
            coin.x = canvas.width;
                coin.y = canvas.height - 105 - Math.random() * 150;
            coin.active = true;
        }
        coin.speed = this.baseSpeed;
        return coin;
    }

    // Create particle effect
    createParticles(x, y, color, count = 10) {
        for (let i = 0; i < count; i++) {
            this.particles.push(new Particle(x, y, color));
        }
    }

    // Start game
    start() {
        // 无论当前状态如何，都重置为进行中
        this.state = 'playing';
        this.score = 0;
        this.earnings = 0;
        
        // 获取当前皮肤（如果有货币化系统）
        const currentSkin = this.monetizationManager?.shopManager?.currentSkin || 'cryingCat';
        const skinMap = { 'cryingCat': 'cat', 'hardworkingDog': 'dog', 'moneyDragon': 'dragon' };
        const skin = skinMap[currentSkin] || 'cat';
        // 调整位置以适应角色尺寸（60x60）
        this.player = new Player(50, canvas.height - 130, skin);
        
        this.obstacles = [];
        this.coins = [];
        this.particles = [];
        this.floatingTexts = [];
        this.obstacleTimer = 0;
        this.coinTimer = 0;
        this.baseSpeed = 10; // 提高初始速度，让游戏节奏更快更刺激
        this.screenShake = 0;
        this.doubleEarnings = false;
        this.doubleEarningsTimer = 0;
        this.lastScoreUpdate = Date.now();
        this.lastEarningsUpdate = Date.now();
        this.reachedMilestones = new Set(); // 重置里程碑记录
        if (this.milestoneTimeout) {
            clearTimeout(this.milestoneTimeout);
            this.milestoneTimeout = null;
        }
        this.paused = false;
        this.pauseReasons.clear();
        this.promptSuppressUntil = 0;
        this.updateDisplay();
        // 播放背景音乐
        soundManager.playBGM();
    }

    // Game over
    gameOver() {
        if (this.state === 'playing') {
            this.state = 'gameover';
            const wasNewHighScore = this.score > this.highScore;
            this.saveHighScore();
            this.screenShake = 20;
            this.createParticles(this.player.x + this.player.width/2, 
                                this.player.y + this.player.height/2, '#ff0000', 20);
            
            // 播放碰撞音效
            soundManager.play('hit');
            // 停止背景音乐
            soundManager.stopBGM();
            // 延迟播放游戏结束音效
            setTimeout(() => {
                soundManager.play('gameover');
                // 如果是新最高分，播放高分音效
                if (wasNewHighScore) {
                    setTimeout(() => soundManager.play('highscore'), 500);
                }
            }, 300);
            
            // Trigger monetization on death
            if (this.monetizationManager) {
                this.monetizationManager.onGameDeath();
            }
        }
    }

    // Restart game
    restart() {
        // 始终重启游戏（包括 start / playing / gameover）
        this.start();
    }

    // Update game loop
    update() {
        // 遇到遮挡性弹窗（商店/里程碑/广告/年龄确认）自动暂停
        if (this.hasBlockingOverlay()) {
            this.pause('overlay');
        } else {
            this.resume('overlay');
        }

        if (this.paused) return;
        if (this.state !== 'playing') return;

        // Update player
        this.player.update();

        // Update double earnings timer
        if (this.doubleEarnings) {
            this.doubleEarningsTimer--;
            if (this.doubleEarningsTimer <= 0) {
                this.doubleEarnings = false;
            }
        }

        // Update score (base +10 per second)
        const now = Date.now();
        if (now - this.lastScoreUpdate > 100) {
            this.score += 1;
            this.lastScoreUpdate = now;
        }

        // Update earnings
        if (now - this.lastEarningsUpdate > 1000) {
            const baseEarnings = this.score / 100;
            const fluctuation = (Math.random() - 0.5) * 0.6;
            const multiplier = this.doubleEarnings ? 2 : 1;
            
            // Apply skin bonuses
            let skinMultiplier = 1;
            if (this.monetizationManager) {
                const bonuses = this.monetizationManager.getSkinBonuses();
                skinMultiplier = 1 + bonuses.earningsBonus;
            }
            
            this.earnings = (baseEarnings + fluctuation) * multiplier * skinMultiplier;
            this.lastEarningsUpdate = now;
            
            // Check earnings threshold for monetization prompts
            if (this.monetizationManager && !this.isPromptSuppressed()) {
                this.monetizationManager.checkEarningsThreshold(this.earnings);
            }
        }

        // 里程碑检测
        this.checkMilestones();

        // Generate obstacles
        this.obstacleTimer++;
        if (this.obstacleTimer > 120 - Math.min(Math.floor(this.score / 50), 50)) {
            this.obstacles.push(this.createObstacle());
            this.obstacleTimer = 0;
        }

        // Generate coins
        this.coinTimer++;
        if (this.coinTimer > 180) {
            this.coins.push(this.createCoin());
            this.coinTimer = 0;
        }

        // Update obstacles
        this.obstacles.forEach(obstacle => {
            obstacle.update();
            if (!obstacle.active) {
                this.obstacles.splice(this.obstacles.indexOf(obstacle), 1);
            } else {
                // Check collision
                if (this.checkCollision(this.player.getBounds(), obstacle.getBounds())) {
                    this.gameOver();
                }
            }
        });

        // Update coins
        this.coins.forEach(coin => {
            coin.update();
            if (!coin.active) {
                this.coins.splice(this.coins.indexOf(coin), 1);
            } else {
                // Auto-collect coins if skin has auto-collect feature (magnet effect)
                if (this.monetizationManager) {
                    const bonuses = this.monetizationManager.getSkinBonuses();
                    if (bonuses.autoCollect && coin.x < this.player.x + 150) {
                        // Move coin towards player
                        const dx = this.player.x - coin.x;
                        const dy = this.player.y - coin.y;
                        const distance = Math.sqrt(dx * dx + dy * dy);
                        if (distance > 0) {
                            coin.x += (dx / distance) * 3;
                            coin.y += (dy / distance) * 3;
                        }
                    }
                }
                
                // Check collection
                if (this.checkCollision(this.player.getBounds(), coin.getBounds())) {
                    coin.active = false;
                    this.score += 10;
                    soundManager.play('coin'); // 播放收集硬币音效
                    this.floatingTexts.push(new FloatingText(coin.x, coin.y, '+10', '#ffd700'));
                    this.createParticles(coin.x + coin.width/2, coin.y + coin.height/2, '#ffd700', 8);
                    
                    // Random power-up (double earnings)
                    if (Math.random() < 0.1) {
                        this.doubleEarnings = true;
                        this.doubleEarningsTimer = 1800; // 30 seconds at 60fps
                        this.floatingTexts.push(new FloatingText(this.player.x, this.player.y - 20, '2X EARNINGS!', '#00ffff'));
                    }
                }
            }
        });

        // Update particles
        this.particles = this.particles.filter(p => {
            p.update();
            return p.life > 0;
        });

        // Update floating texts
        this.floatingTexts = this.floatingTexts.filter(ft => {
            ft.update();
            return ft.life > 0;
        });

        // Update screen shake
        if (this.screenShake > 0) {
            this.screenShake--;
        }

        // Update display
        this.updateDisplay();
    }

    // Draw game
    draw() {
        // Screen shake offset
        const shakeX = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;
        const shakeY = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;
        
        ctx.save();
        ctx.translate(shakeX, shakeY);

        // Clear canvas
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw ground
        // 调整地面绘制位置以适应角色尺寸
        const groundHeight = 70;
        ctx.fillStyle = '#8b4513';
        ctx.fillRect(0, canvas.height - groundHeight, canvas.width, groundHeight);
        ctx.fillStyle = '#90ee90';
        ctx.fillRect(0, canvas.height - groundHeight, canvas.width, 5);

        if (this.state === 'start') {
            // Start screen
            ctx.fillStyle = '#00ff00';
            ctx.font = 'bold 24px "Press Start 2P", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('MEME OFFICE ESCAPE', canvas.width / 2, canvas.height / 2 - 40);
            ctx.font = 'bold 16px "Press Start 2P", monospace';
            ctx.fillText(tr('按空格开始', 'Press Space to start'), canvas.width / 2, canvas.height / 2);
            ctx.fillText(tr(`最高分: ${this.highScore}`, `High Score: ${this.highScore}`), canvas.width / 2, canvas.height / 2 + 30);
        } else if (this.state === 'playing') {
            // Draw game objects
            this.player.draw();
            this.obstacles.forEach(o => o.draw());
            this.coins.forEach(c => c.draw());
            this.particles.forEach(p => p.draw());
            this.floatingTexts.forEach(ft => ft.draw());

            // Draw double earnings indicator
            if (this.doubleEarnings) {
                ctx.fillStyle = '#00ffff';
                ctx.font = 'bold 12px "Press Start 2P", monospace';
                ctx.fillText('2X EARNINGS', 10, 30);
            }
        } else if (this.state === 'gameover') {
            // Game over screen
            ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#00ff00';
            ctx.font = 'bold 24px "Press Start 2P", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(tr('游戏结束!', 'Game Over!'), canvas.width / 2, canvas.height / 2 - 60);
            ctx.font = 'bold 16px "Press Start 2P", monospace';
            ctx.fillText(tr(`分数: ${this.score}`, `Score: ${this.score}`), canvas.width / 2, canvas.height / 2 - 20);
            ctx.fillText(tr(`最高分: ${this.highScore}`, `High Score: ${this.highScore}`), canvas.width / 2, canvas.height / 2 + 10);
            ctx.fillText(tr('按 R 键重启', 'Press R to restart'), canvas.width / 2, canvas.height / 2 + 40);
        }

        ctx.restore();
    }

    // Update display UI
    updateDisplay() {
        const scoreEl = document.getElementById('score');
        const earningsEl = document.getElementById('earnings');
        
        if (scoreEl) {
            if (this.score > parseInt(scoreEl.textContent)) {
                scoreEl.classList.add('score-update');
                setTimeout(() => scoreEl.classList.remove('score-update'), 500);
            }
            scoreEl.textContent = this.score;
        }
        
        if (earningsEl) {
            if (this.earnings > parseFloat(earningsEl.textContent.replace('$', ''))) {
                earningsEl.classList.add('earnings-update');
                setTimeout(() => earningsEl.classList.remove('earnings-update'), 600);
            }
            earningsEl.textContent = '$' + this.earnings.toFixed(2);
        }
    }

    // 检查并触发里程碑
    checkMilestones() {
        this.milestoneConfig.forEach(m => {
            if (this.reachedMilestones.has(m.id)) return;
            if (m.type === 'score' && this.score >= m.threshold) {
                this.handleMilestone(m);
            } else if (m.type === 'earnings' && this.earnings >= m.threshold) {
                this.handleMilestone(m);
            }
        });
    }

    // 处理里程碑奖励与提示
    handleMilestone(milestone) {
        this.reachedMilestones.add(milestone.id);
        this.floatingTexts.push(new FloatingText(this.player.x, this.player.y - 20, milestone.message, '#00ff00'));
        this.createParticles(this.player.x + this.player.width/2, this.player.y + this.player.height/2, '#00ff00', 15);
        this.showMilestoneBanner(milestone.message);
        this.showMilestonePrompt(milestone.message);
        soundManager.play('highscore'); // 复用高分音效做提示

        // 简单奖励：给一次短时双倍收益
        if (milestone.reward === 'double-earnings-10s') {
            this.doubleEarnings = true;
            this.doubleEarningsTimer = Math.max(this.doubleEarningsTimer, 600); // 约10秒
        } else if (milestone.reward === 'double-earnings-15s') {
            this.doubleEarnings = true;
            this.doubleEarningsTimer = Math.max(this.doubleEarningsTimer, 900); // 约15秒
        }
    }

    // 显示顶部里程碑条
    showMilestoneBanner(text) {
        const banner = document.getElementById('milestoneBanner');
        if (!banner) return;
        banner.textContent = text;
        banner.classList.add('active');
        if (this.milestoneTimeout) clearTimeout(this.milestoneTimeout);
        this.milestoneTimeout = setTimeout(() => {
            banner.classList.remove('active');
        }, 2500);
    }

    // 弹窗抑制工具：避免刚关闭就再次弹出
    setPromptSuppression(ms = 3000) {
        this.promptSuppressUntil = Date.now() + ms;
    }

    isPromptSuppressed() {
        return Date.now() < this.promptSuppressUntil;
    }

    // 弹出里程碑弹窗并暂停
    showMilestonePrompt(text) {
        const prompt = document.getElementById('milestonePrompt');
        const msg = document.getElementById('milestonePromptText');
        if (!prompt) return;
        if (msg) msg.textContent = text;
        prompt.classList.add('active');
        this.pause('milestone');
    }

    // Setup event listeners
    setupEventListeners() {
        // Keyboard controls
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                e.preventDefault();
                if (this.state === 'start') {
                    this.start();
                } else if (this.state === 'playing') {
                    this.player.jump();
                }
            } else if (e.code === 'KeyR') {
                e.preventDefault();
                // R 键在任意状态下都可以重启一局
                this.restart();
            } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
                e.preventDefault();
                if (this.state === 'playing') {
                    this.player.slide();
                }
            }
        });

        // Touch controls (debounced)
        let touchDebounce = false;
        const handleTouch = (e) => {
            e.preventDefault();
            if (touchDebounce) return;
            touchDebounce = true;
            setTimeout(() => { touchDebounce = false; }, 100);
            
            if (this.state === 'start') {
                this.start();
            } else if (this.state === 'playing') {
                this.player.jump();
            }
        };

        canvas.addEventListener('touchstart', handleTouch);
        document.getElementById('jumpBtn')?.addEventListener('touchstart', handleTouch);
        document.getElementById('slideBtn')?.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (this.state === 'playing') {
                this.player.slide();
            }
        });
        document.getElementById('restartBtn')?.addEventListener('touchstart', () => {
            // 移动端重启按钮也总是可以重启
            this.restart();
        });
    }

    // 判定是否存在需要暂停的覆盖层
    hasBlockingOverlay() {
        const shopActive = document.getElementById('shopModal')?.classList.contains('active');
        const milestoneActive = document.getElementById('milestonePrompt')?.classList.contains('active');
        const adActive = document.querySelector('.ad-container.active');
        const ageNotice = document.getElementById('ageNotice');
        const ageActive = ageNotice && ageNotice.style.display !== 'none';
        return !!(shopActive || milestoneActive || adActive || ageActive);
    }

    // 暂停游戏（记录原因，避免误恢复）
    pause(reason = 'general') {
        this.pauseReasons.add(reason);
        this.paused = true;
    }

    // 恢复游戏（移除对应原因，全部清空后恢复）
    resume(reason = 'general') {
        if (this.pauseReasons.has(reason)) {
            this.pauseReasons.delete(reason);
        }
        if (this.pauseReasons.size === 0) {
            this.paused = false;
        }
    }

    // Main game loop
    loop() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.loop());
    }
}

// ============================================
// INITIALIZE GAME
// ============================================
let game;

// Shop & milestone UI
const shopModal = document.getElementById('shopModal');
const shopCloseBtn = document.getElementById('shopCloseBtn');
const shopGrid = document.getElementById('shopGrid');
const milestonePrompt = document.getElementById('milestonePrompt');
const milestonePromptText = document.getElementById('milestonePromptText');
const milestoneGoShopBtn = document.getElementById('milestoneGoShop');
const milestoneContinueBtn = document.getElementById('milestoneContinue');
const langToggleBtn = document.getElementById('langToggleBtn');
const loadingTextEl = document.getElementById('loadingText');
const shareBtnEl = document.getElementById('shareBtn');
const suppressBtnEl = document.getElementById('suppressPromptsBtn');
const milestoneTitleEl = document.getElementById('milestoneTitle');

const langTextMap = {
    loading: { zh: '加载中...', en: 'Loading...' },
    milestoneTitle: { zh: '里程碑达成！', en: 'Milestone reached!' },
    milestonePrompt: { zh: '要去商店看看吗？', en: 'Visit shop?' },
    milestoneGoShop: { zh: '去商店', en: 'Go to Shop' },
    milestoneContinue: { zh: '继续', en: 'Continue' },
    shareBtn: { zh: '分享成绩', en: 'Share Score' },
    suppressOn: { zh: '本局不再提示', en: 'No more prompts' },
    suppressOff: { zh: '已关闭本局提示', en: 'Prompts disabled this run' },
    langBilingual: { zh: '语言: 双语', en: 'Language: Bilingual' },
    langEN: { zh: '语言: 英文', en: 'Language: English' }
};

function applyLanguageModeUI() {
    const setText = (el, key) => {
        if (!el) return;
        const entry = langTextMap[key];
        if (!entry) return;
        el.textContent = tr(entry.zh, entry.en);
    };

    setText(loadingTextEl, 'loading');
    setText(milestoneTitleEl, 'milestoneTitle');
    setText(milestonePromptText, 'milestonePrompt');
    setText(milestoneGoShopBtn, 'milestoneGoShop');
    setText(milestoneContinueBtn, 'milestoneContinue');
    setText(shareBtnEl, 'shareBtn');

    if (suppressBtnEl) {
        const suppressed = game?.monetizationManager?.suppressPromptsThisRun;
        const key = suppressed ? 'suppressOff' : 'suppressOn';
        suppressBtnEl.textContent = tr(langTextMap[key].zh, langTextMap[key].en);
        suppressBtnEl.classList.toggle('active', !!suppressed);
    }

    if (langToggleBtn) {
        const key = languageMode === 'en' ? 'langEN' : 'langBilingual';
        langToggleBtn.textContent = tr(langTextMap[key].zh, langTextMap[key].en);
    }
}
const skinData = {
    default: { color: '#ff6b6b', price: 0, owned: true },
    blue: { color: '#4ecdc4', price: 5.00, owned: false },
    purple: { color: '#6c5ce7', price: 10.00, owned: false },
    gold: { color: '#f9ca24', price: 20.00, owned: false }
};
let currentSkin = 'default';

// 统一关闭函数：商店/里程碑/广告都一并关闭并恢复游戏
function closeAllOverlays() {
    if (milestonePrompt?.classList.contains('active')) {
        milestonePrompt.classList.remove('active');
        game?.resume('milestone');
    }
    if (shopModal?.classList.contains('active')) {
        shopModal.classList.remove('active');
        game?.resume('shop');
    }
    const ad = document.querySelector('.ad-container.active');
    if (ad) {
        ad.classList.remove('active');
        game?.resume('overlay');
    }
    game?.resume('overlay');
    game?.setPromptSuppression(4000); // 关闭后4秒内不再弹“是否前往商店”类提示
}

function closeShopModal() {
    closeAllOverlays();
}

document.getElementById('skinShopBtn')?.addEventListener('click', () => {
    shopModal?.classList.add('active');
    game?.pause('shop');
});

shopCloseBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    closeShopModal();
});

// 点击遮罩关闭
shopModal?.addEventListener('click', (e) => {
    if (e.target === shopModal) {
        closeShopModal();
    }
});

// 防止点击内容区冒泡到遮罩
shopGrid?.parentElement?.addEventListener('click', (e) => e.stopPropagation());

// Milestone prompt buttons
milestoneContinueBtn?.addEventListener('click', () => {
    closeAllOverlays();
});

milestoneGoShopBtn?.addEventListener('click', () => {
    milestonePrompt?.classList.remove('active');
    game?.resume('milestone');
    shopModal?.classList.add('active');
    game?.pause('shop');
});

// 键盘 ESC 关闭商店
document.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
        closeAllOverlays();
    }
});

// Share button
document.getElementById('shareBtn')?.addEventListener('click', () => {
    if (game && game.monetizationManager) {
        game.monetizationManager.shareEarnings(game.score, game.earnings);
    } else {
        const shareText = tr(
            `我在 Meme Office Escape 中获得了 ${game.score} 分，赚取了 $${game.earnings.toFixed(2)}！快来挑战吧！`,
            `I scored ${game.score} and earned $${game.earnings.toFixed(2)} in Meme Office Escape! Challenge me!`
        );
        if (navigator.share) {
            navigator.share({ title: 'Meme Office Escape', text: shareText, url: window.location.href })
                .catch(err => console.log(tr('分享失败:', 'Share failed:'), err));
        } else {
            navigator.clipboard?.writeText(shareText).then(() => alert(tr('成绩已复制到剪贴板！', 'Copied to clipboard!')))
                .catch(() => prompt(tr('复制以下文本分享:', 'Copy text to share:'), shareText));
        }
    }
});

// Initialize on load
window.addEventListener('load', async () => {
    // 显示加载动画
    const loadingEl = document.getElementById('loading');
    const loadingText = loadingEl?.querySelector('p');
    
    // 加载资源
    if (loadingText) loadingText.textContent = tr('加载资源中...', 'Loading assets...');
    await Promise.all([
        assetLoader.loadAll(),
        soundManager.loadAll() // 同时加载音效
    ]);
    
    setTimeout(() => {
        if (loadingEl) loadingEl.style.display = 'none';
        const gameContainer = document.getElementById('gameContainer');
        if (gameContainer) gameContainer.style.display = 'flex';
        
        // Initialize monetization system
        const monetizationManager = new MonetizationManager();
        
        // Initialize game
        game = new Game();
        game.monetizationManager = monetizationManager;
        monetizationManager.linkGame(game);
        
        // 初始化音效按钮
        soundManager.initButtons();

        // 本局不再提示按钮
        const suppressBtn = document.getElementById('suppressPromptsBtn');
        suppressBtn?.addEventListener('click', () => {
            const newState = !(monetizationManager.suppressPromptsThisRun);
            monetizationManager.setSuppressPrompts(newState);
            applyLanguageModeUI();
            soundManager.play('click');
        });

        // 语言切换按钮
        langToggleBtn?.addEventListener('click', () => {
            languageMode = languageMode === 'en' ? 'bilingual' : 'en';
            window.languageMode = languageMode;
            applyLanguageModeUI();
            soundManager.play('click');
        });
        
        // 添加音效控制按钮事件监听
        document.getElementById('toggleSFX')?.addEventListener('click', () => {
            soundManager.toggleSFX();
            soundManager.play('click'); // 播放点击音效
        });
        
        document.getElementById('toggleBGM')?.addEventListener('click', () => {
            soundManager.toggleBGM();
            soundManager.play('click'); // 播放点击音效
        });
        
        // 监听皮肤变更，更新玩家皮肤
        if (monetizationManager.shopManager) {
            const originalEquipSkin = monetizationManager.shopManager.equipSkin.bind(monetizationManager.shopManager);
            monetizationManager.shopManager.equipSkin = function(skinId) {
                originalEquipSkin(skinId);
                if (game && game.player) {
                    const skinMap = { 'cryingCat': 'cat', 'hardworkingDog': 'dog', 'moneyDragon': 'dragon' };
                    game.player.setSkin(skinMap[skinId] || 'cat');
                }
            };
        }
        
        // Check banner ads periodically
        setInterval(() => {
            if (game && game.monetizationManager) {
                game.monetizationManager.adManager.checkBannerAd();
            }
        }, 60000); // Check every minute
        
        // 初始应用语言模式
        applyLanguageModeUI();

        // 设置支持开发者按钮链接（itch.io）
        // ============================================
        // 配置区域：请替换为你的itch.io游戏页面链接
        // ============================================
        const ITCH_IO_LINK = 'https://yourusername.itch.io/meme-office-escape'; // ⬅️ 替换这里！
        // ============================================
        
        const supportDevBtn = document.getElementById('supportDevBtn');
        if (supportDevBtn) {
            supportDevBtn.href = ITCH_IO_LINK;
            // 如果链接还是占位符，先隐藏按钮
            if (ITCH_IO_LINK.includes('yourusername')) {
                supportDevBtn.style.display = 'none';
                console.log('⚠️ 支持开发者按钮已隐藏，请在game.js中设置ITCH_IO_LINK');
            } else {
                // 保存到localStorage，供隐私政策页面使用
                localStorage.setItem('itchIoLink', ITCH_IO_LINK);
            }
        }

        // 显示footer（包含隐私政策链接）
        const footer = document.querySelector('.game-footer');
        if (footer) {
            footer.style.display = 'block';
        }

        game.loop();
    }, 500);
});
