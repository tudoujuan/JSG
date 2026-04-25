const PipeGame = {
    canvas: null,
    ctx: null,
    gridSize: 10,
    cellSize: 60,
    grid: [],
    selectedPipe: 'straight',
    score: 0,
    level: 1,
    timeLeft: 60,
    timerInterval: null,
    gameRunning: false,
    waterSource: { x: 0, y: 5 },
    waterTarget: { x: 9, y: 5 },
    waterFilled: [],
    animationId: null,
    waterAnimationTime: 0,
    achievements: {
        firstWin: false,
        fastCompletion: false,
        perfectLevel: false,
        level5: false,
        level10: false,
        allAchievements: false
    },
    completedLevels: [],
    
    pipes: {
        straight: {
            name: '直管',
            connections: { up: false, right: true, down: false, left: true },
            rotations: [
                { up: false, right: true, down: false, left: true },
                { up: true, right: false, down: true, left: false },
                { up: false, right: true, down: false, left: true },
                { up: true, right: false, down: true, left: false }
            ]
        },
        corner: {
            name: '弯管',
            connections: { up: true, right: true, down: false, left: false },
            rotations: [
                { up: true, right: true, down: false, left: false },
                { up: false, right: true, down: true, left: false },
                { up: false, right: false, down: true, left: true },
                { up: true, right: false, down: false, left: true }
            ]
        },
        cross: {
            name: '十字管',
            connections: { up: true, right: true, down: true, left: true },
            rotations: [
                { up: true, right: true, down: true, left: true },
                { up: true, right: true, down: true, left: true },
                { up: true, right: true, down: true, left: true },
                { up: true, right: true, down: true, left: true }
            ]
        },
        't-shape': {
            name: 'T形管',
            connections: { up: true, right: true, down: true, left: false },
            rotations: [
                { up: true, right: true, down: true, left: false },
                { up: false, right: true, down: true, left: true },
                { up: true, right: false, down: true, left: true },
                { up: true, right: true, down: false, left: true }
            ]
        }
    },
    
    levels: [
        { time: 60, gridSize: 5, waterSource: { x: 0, y: 2 }, waterTarget: { x: 4, y: 2 }, preplacedPipes: [] },
        { time: 55, gridSize: 5, waterSource: { x: 0, y: 0 }, waterTarget: { x: 4, y: 4 }, preplacedPipes: [] },
        { time: 50, gridSize: 6, waterSource: { x: 0, y: 3 }, waterTarget: { x: 5, y: 0 }, preplacedPipes: [] },
        { time: 45, gridSize: 6, waterSource: { x: 0, y: 0 }, waterTarget: { x: 5, y: 5 }, preplacedPipes: [{ x: 2, y: 2, type: 'corner', rotation: 1 }] },
        { time: 40, gridSize: 7, waterSource: { x: 0, y: 3 }, waterTarget: { x: 6, y: 3 }, preplacedPipes: [{ x: 3, y: 3, type: 'straight', rotation: 0 }] },
        { time: 35, gridSize: 7, waterSource: { x: 0, y: 0 }, waterTarget: { x: 6, y: 6 }, preplacedPipes: [{ x: 1, y: 3, type: 'corner', rotation: 2 }] },
        { time: 30, gridSize: 8, waterSource: { x: 0, y: 4 }, waterTarget: { x: 7, y: 0 }, preplacedPipes: [{ x: 4, y: 2, type: 't-shape', rotation: 0 }] },
        { time: 25, gridSize: 8, waterSource: { x: 0, y: 0 }, waterTarget: { x: 7, y: 7 }, preplacedPipes: [{ x: 3, y: 4, type: 'cross', rotation: 0 }] },
        { time: 20, gridSize: 9, waterSource: { x: 0, y: 4 }, waterTarget: { x: 8, y: 4 }, preplacedPipes: [{ x: 4, y: 4, type: 'cross', rotation: 0 }] },
        { time: 15, gridSize: 10, waterSource: { x: 0, y: 5 }, waterTarget: { x: 9, y: 5 }, preplacedPipes: [{ x: 5, y: 5, type: 'cross', rotation: 0 }] }
    ],
    
    init: function() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.loadProgress();
        this.setupEventListeners();
        this.updateUI();
        this.initializePipeSelectors();
        this.startAnimationLoop();
        this.render();
    },
    
    startAnimationLoop: function() {
        const animate = () => {
            this.waterAnimationTime += 0.02;
            if (this.gameRunning) {
                this.render();
            }
            this.animationId = requestAnimationFrame(animate);
        };
        animate();
    },
    
    initializePipeSelectors: function() {
        Object.keys(this.pipes).forEach(pipeType => {
            const pipeCanvas = document.querySelector(`#pipe-${pipeType} canvas`);
            if (pipeCanvas) {
                const ctx = pipeCanvas.getContext('2d');
                this.drawPipePreview(ctx, pipeType, 70);
            }
        });
    },
    
    setupEventListeners: function() {
        document.getElementById('start-btn').addEventListener('click', () => this.startGame());
        document.getElementById('restart-btn').addEventListener('click', () => this.restartLevel());
        document.getElementById('level-select-btn').addEventListener('click', () => this.showLevelSelect());
        document.getElementById('achievements-btn').addEventListener('click', () => this.showAchievements());
        document.getElementById('modal-btn').addEventListener('click', () => this.hideModal());
        
        document.querySelectorAll('.pipe-option').forEach(option => {
            option.addEventListener('click', (e) => {
                this.selectPipe(e.currentTarget.dataset.pipe);
            });
        });
        
        this.canvas.addEventListener('click', (e) => this.handleCanvasClick(e));
        this.canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            this.handleCanvasRightClick(e);
        });
    },
    
    startGame: function() {
        if (this.gameRunning) return;
        
        this.loadLevel(this.level);
        this.startTimer();
        this.gameRunning = true;
        document.getElementById('start-btn').style.display = 'none';
        document.getElementById('restart-btn').style.display = 'inline-block';
    },
    
    restartLevel: function() {
        this.stopTimer();
        this.gameRunning = false;
        this.loadLevel(this.level);
        this.startTimer();
        this.gameRunning = true;
    },
    
    loadLevel: function(levelNum) {
        const level = this.levels[levelNum - 1];
        if (!level) return;
        
        this.level = levelNum;
        this.gridSize = level.gridSize;
        this.cellSize = 600 / this.gridSize;
        this.waterSource = { ...level.waterSource };
        this.waterTarget = { ...level.waterTarget };
        this.timeLeft = level.time;
        this.waterFilled = [];
        
        this.grid = [];
        for (let y = 0; y < this.gridSize; y++) {
            this.grid[y] = [];
            for (let x = 0; x < this.gridSize; x++) {
                this.grid[y][x] = null;
            }
        }
        
        level.preplacedPipes.forEach(pipe => {
            if (pipe.x < this.gridSize && pipe.y < this.gridSize) {
                this.grid[pipe.y][pipe.x] = {
                    type: pipe.type,
                    rotation: pipe.rotation,
                    fixed: true
                };
            }
        });
        
        this.updateUI();
        this.render();
    },
    
    startTimer: function() {
        this.stopTimer();
        this.timerInterval = setInterval(() => {
            this.timeLeft--;
            this.updateTimerDisplay();
            
            if (this.timeLeft <= 0) {
                this.gameOver(false);
            }
        }, 1000);
    },
    
    stopTimer: function() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    },
    
    updateTimerDisplay: function() {
        const timerElement = document.getElementById('timer');
        timerElement.textContent = this.timeLeft;
        
        timerElement.classList.remove('warning', 'danger');
        
        if (this.timeLeft <= 10) {
            timerElement.classList.add('danger');
        } else if (this.timeLeft <= 20) {
            timerElement.classList.add('warning');
        }
    },
    
    gameOver: function(won) {
        this.stopTimer();
        this.gameRunning = false;
        
        if (won) {
            const levelTime = this.levels[this.level - 1].time;
            const timeBonus = this.timeLeft * 10;
            this.score += 100 + timeBonus;
            
            if (!this.completedLevels.includes(this.level)) {
                this.completedLevels.push(this.level);
            }
            
            this.checkAchievements(won);
            
            if (this.level < this.levels.length) {
                this.level++;
            }
            
            this.showModal('恭喜过关！', `得分: ${100 + timeBonus}\n剩余时间: ${this.timeLeft}秒`, true);
        } else {
            this.showModal('游戏结束', '时间到！水溢出了', false);
        }
        
        this.saveProgress();
        this.updateUI();
    },
    
    checkAchievements: function(won) {
        if (won) {
            if (!this.achievements.firstWin) {
                this.achievements.firstWin = true;
                this.showAchievementPopup('首次通关', '完成第一个关卡！');
            }
            
            const levelTime = this.levels[this.level - 1].time;
            if (this.timeLeft > levelTime * 0.7 && !this.achievements.fastCompletion) {
                this.achievements.fastCompletion = true;
                this.showAchievementPopup('快速通关', '在剩余70%时间内完成关卡！');
            }
            
            if (this.completedLevels.length >= 5 && !this.achievements.level5) {
                this.achievements.level5 = true;
                this.showAchievementPopup('管道学徒', '完成5个关卡！');
            }
            
            if (this.completedLevels.length >= 10 && !this.achievements.level10) {
                this.achievements.level10 = true;
                this.showAchievementPopup('管道大师', '完成所有10个关卡！');
            }
            
            const allAchievements = Object.keys(this.achievements).every(key => key === 'allAchievements' || this.achievements[key]);
            if (allAchievements && !this.achievements.allAchievements) {
                this.achievements.allAchievements = true;
                this.showAchievementPopup('全成就达成', '解锁所有成就！');
            }
        }
    },
    
    showAchievementPopup: function(title, message) {
        const container = document.getElementById('achievements');
        const popup = document.createElement('div');
        popup.className = 'achievement-popup';
        popup.innerHTML = `<strong>${title}</strong><br>${message}`;
        container.appendChild(popup);
        
        setTimeout(() => {
            popup.remove();
        }, 3500);
    },
    
    showModal: function(title, message, isSuccess) {
        const modal = document.getElementById('modal');
        const modalTitle = document.getElementById('modal-title');
        const modalMessage = document.getElementById('modal-message');
        const modalBtn = document.getElementById('modal-btn');
        const levelSelect = document.getElementById('level-select');
        const achievementsList = document.getElementById('achievements-list');
        
        levelSelect.style.display = 'none';
        achievementsList.style.display = 'none';
        
        modalTitle.textContent = title;
        modalMessage.textContent = message;
        modalTitle.style.color = isSuccess ? '#22c55e' : '#ef4444';
        
        modalBtn.textContent = isSuccess && this.level <= this.levels.length ? '下一关' : '重新开始';
        modalBtn.onclick = () => {
            this.hideModal();
            if (isSuccess && this.level <= this.levels.length) {
                this.loadLevel(this.level);
                this.startTimer();
                this.gameRunning = true;
            } else {
                this.restartLevel();
            }
        };
        
        document.getElementById('modal-overlay').style.display = 'flex';
    },
    
    hideModal: function() {
        document.getElementById('modal-overlay').style.display = 'none';
    },
    
    showLevelSelect: function() {
        const modal = document.getElementById('modal');
        const modalTitle = document.getElementById('modal-title');
        const modalMessage = document.getElementById('modal-message');
        const modalBtn = document.getElementById('modal-btn');
        const levelSelect = document.getElementById('level-select');
        const achievementsList = document.getElementById('achievements-list');
        
        modalTitle.textContent = '选择关卡';
        modalMessage.textContent = '选择一个关卡开始游戏';
        modalTitle.style.color = '#3b82f6';
        levelSelect.style.display = 'grid';
        achievementsList.style.display = 'none';
        
        levelSelect.innerHTML = '';
        
        for (let i = 1; i <= this.levels.length; i++) {
            const btn = document.createElement('button');
            btn.className = 'level-btn';
            btn.textContent = i;
            
            if (i === this.level) {
                btn.classList.add('current');
            } else if (this.completedLevels.includes(i)) {
                btn.classList.add('completed');
            } else if (i > 1 && !this.completedLevels.includes(i - 1)) {
                btn.classList.add('locked');
            }
            
            if (!btn.classList.contains('locked')) {
                btn.addEventListener('click', () => {
                    this.hideModal();
                    this.level = i;
                    this.loadLevel(i);
                    this.updateUI();
                    if (this.gameRunning) {
                        this.restartLevel();
                    }
                });
            }
            
            levelSelect.appendChild(btn);
        }
        
        modalBtn.textContent = '关闭';
        modalBtn.onclick = () => this.hideModal();
        
        document.getElementById('modal-overlay').style.display = 'flex';
    },
    
    showAchievements: function() {
        const modal = document.getElementById('modal');
        const modalTitle = document.getElementById('modal-title');
        const modalMessage = document.getElementById('modal-message');
        const modalBtn = document.getElementById('modal-btn');
        const levelSelect = document.getElementById('level-select');
        const achievementsList = document.getElementById('achievements-list');
        
        modalTitle.textContent = '成就系统';
        modalMessage.textContent = '已解锁的成就：';
        modalTitle.style.color = '#fbbf24';
        levelSelect.style.display = 'none';
        achievementsList.style.display = 'block';
        
        achievementsList.innerHTML = '';
        
        const achievementDefs = [
            { key: 'firstWin', name: '首次通关', desc: '完成第一个关卡' },
            { key: 'fastCompletion', name: '快速通关', desc: '在剩余70%时间内完成关卡' },
            { key: 'perfectLevel', name: '完美通关', desc: '不使用所有管道完成关卡' },
            { key: 'level5', name: '管道学徒', desc: '完成5个关卡' },
            { key: 'level10', name: '管道大师', desc: '完成所有10个关卡' },
            { key: 'allAchievements', name: '全成就达成', desc: '解锁所有成就' }
        ];
        
        achievementDefs.forEach(achievement => {
            const item = document.createElement('div');
            item.style.padding = '15px';
            item.style.marginBottom = '12px';
            item.style.borderRadius = '12px';
            item.style.background = this.achievements[achievement.key] 
                ? 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)' 
                : 'linear-gradient(145deg, #374151 0%, #1f2937 100%)';
            item.style.color = this.achievements[achievement.key] ? 'white' : '#6b7280';
            item.style.boxShadow = this.achievements[achievement.key] 
                ? '0 4px 15px rgba(34, 197, 94, 0.4)' 
                : 'inset 0 2px 4px rgba(0, 0, 0, 0.3)';
            item.style.border = this.achievements[achievement.key] 
                ? '2px solid #15803d' 
                : '2px solid transparent';
            item.style.position = 'relative';
            item.style.paddingLeft = this.achievements[achievement.key] ? '50px' : '15px';
            
            if (this.achievements[achievement.key]) {
                const icon = document.createElement('div');
                icon.style.position = 'absolute';
                icon.style.left = '15px';
                icon.style.top = '50%';
                icon.style.transform = 'translateY(-50%)';
                icon.style.fontSize = '24px';
                icon.textContent = '🏆';
                item.appendChild(icon);
            }
            
            const title = document.createElement('div');
            title.style.fontWeight = 'bold';
            title.style.fontSize = '16px';
            title.style.marginBottom = '5px';
            title.textContent = achievement.name;
            item.appendChild(title);
            
            const desc = document.createElement('div');
            desc.style.fontSize = '13px';
            desc.style.opacity = '0.8';
            desc.textContent = achievement.desc;
            item.appendChild(desc);
            
            achievementsList.appendChild(item);
        });
        
        modalBtn.textContent = '关闭';
        modalBtn.onclick = () => this.hideModal();
        
        document.getElementById('modal-overlay').style.display = 'flex';
    },
    
    selectPipe: function(pipeType) {
        this.selectedPipe = pipeType;
        
        document.querySelectorAll('.pipe-option').forEach(option => {
            option.classList.remove('selected');
            if (option.dataset.pipe === pipeType) {
                option.classList.add('selected');
            }
        });
    },
    
    handleCanvasClick: function(e) {
        if (!this.gameRunning) return;
        
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        const x = Math.floor((e.clientX - rect.left) * scaleX / this.cellSize);
        const y = Math.floor((e.clientY - rect.top) * scaleY / this.cellSize);
        
        if (x < 0 || x >= this.gridSize || y < 0 || y >= this.gridSize) return;
        
        if ((x === this.waterSource.x && y === this.waterSource.y) || 
            (x === this.waterTarget.x && y === this.waterTarget.y)) {
            return;
        }
        
        if (this.grid[y][x] && this.grid[y][x].fixed) {
            return;
        }
        
        if (this.grid[y][x]) {
            this.grid[y][x].rotation = (this.grid[y][x].rotation + 1) % 4;
        } else {
            this.grid[y][x] = {
                type: this.selectedPipe,
                rotation: 0,
                fixed: false
            };
        }
        
        this.render();
        
        if (this.checkWinCondition()) {
            setTimeout(() => this.gameOver(true), 500);
        }
    },
    
    handleCanvasRightClick: function(e) {
        if (!this.gameRunning) return;
        
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        const x = Math.floor((e.clientX - rect.left) * scaleX / this.cellSize);
        const y = Math.floor((e.clientY - rect.top) * scaleY / this.cellSize);
        
        if (x < 0 || x >= this.gridSize || y < 0 || y >= this.gridSize) return;
        
        if ((x === this.waterSource.x && y === this.waterSource.y) || 
            (x === this.waterTarget.x && y === this.waterTarget.y)) {
            return;
        }
        
        if (this.grid[y][x] && !this.grid[y][x].fixed) {
            this.grid[y][x] = null;
            this.render();
        }
    },
    
    checkWinCondition: function() {
        const visited = new Set();
        const queue = [{ x: this.waterSource.x, y: this.waterSource.y }];
        visited.add(`${this.waterSource.x},${this.waterSource.y}`);
        
        while (queue.length > 0) {
            const current = queue.shift();
            const connections = this.getConnections(current.x, current.y);
            
            const directions = [
                { dx: 0, dy: -1, dir: 'up', opposite: 'down' },
                { dx: 1, dy: 0, dir: 'right', opposite: 'left' },
                { dx: 0, dy: 1, dir: 'down', opposite: 'up' },
                { dx: -1, dy: 0, dir: 'left', opposite: 'right' }
            ];
            
            for (const { dx, dy, dir, opposite } of directions) {
                if (!connections[dir]) continue;
                
                const nx = current.x + dx;
                const ny = current.y + dy;
                const key = `${nx},${ny}`;
                
                if (visited.has(key)) continue;
                if (nx < 0 || nx >= this.gridSize || ny < 0 || ny >= this.gridSize) continue;
                
                if (nx === this.waterTarget.x && ny === this.waterTarget.y) {
                    return true;
                }
                
                const neighborConnections = this.getConnections(nx, ny);
                if (neighborConnections[opposite]) {
                    visited.add(key);
                    queue.push({ x: nx, y: ny });
                }
            }
        }
        
        return false;
    },
    
    getConnections: function(x, y) {
        if (x === this.waterSource.x && y === this.waterSource.y) {
            const dx = this.waterTarget.x - this.waterSource.x;
            const dy = this.waterTarget.y - this.waterSource.y;
            
            return {
                up: dy < 0,
                right: dx > 0,
                down: dy > 0,
                left: dx < 0
            };
        }
        
        if (x === this.waterTarget.x && y === this.waterTarget.y) {
            const dx = this.waterSource.x - this.waterTarget.x;
            const dy = this.waterSource.y - this.waterTarget.y;
            
            return {
                up: dy < 0,
                right: dx > 0,
                down: dy > 0,
                left: dx < 0
            };
        }
        
        const cell = this.grid[y][x];
        if (!cell) {
            return { up: false, right: false, down: false, left: false };
        }
        
        const pipe = this.pipes[cell.type];
        return pipe.rotations[cell.rotation];
    },
    
    render: function() {
        const ctx = this.ctx;
        const { gridSize, cellSize } = this;
        
        this.drawBackground();
        
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.15)';
        ctx.lineWidth = 1;
        
        for (let i = 0; i <= gridSize; i++) {
            ctx.beginPath();
            ctx.moveTo(i * cellSize, 0);
            ctx.lineTo(i * cellSize, this.canvas.height);
            ctx.stroke();
            
            ctx.beginPath();
            ctx.moveTo(0, i * cellSize);
            ctx.lineTo(this.canvas.width, i * cellSize);
            ctx.stroke();
        }
        
        this.drawWaterSource();
        this.drawWaterTarget();
        
        for (let y = 0; y < gridSize; y++) {
            for (let x = 0; x < gridSize; x++) {
                if (this.grid[y][x]) {
                    this.drawPipe(x, y, this.grid[y][x]);
                }
            }
        }
    },
    
    drawBackground: function() {
        const ctx = this.ctx;
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        const bgGradient = ctx.createLinearGradient(0, 0, width, height);
        bgGradient.addColorStop(0, '#1e293b');
        bgGradient.addColorStop(0.5, '#0f172a');
        bgGradient.addColorStop(1, '#1e293b');
        ctx.fillStyle = bgGradient;
        ctx.fillRect(0, 0, width, height);
        
        ctx.fillStyle = 'rgba(30, 41, 59, 0.8)';
        for (let i = 0; i < 50; i++) {
            const x = (i * 137 + 50) % width;
            const y = (i * 89 + 30) % height;
            const size = 2 + (i % 3);
            ctx.beginPath();
            ctx.arc(x, y, size, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.05)';
        ctx.lineWidth = 2;
        
        for (let i = 0; i < 20; i++) {
            const x = (i * 50 + this.waterAnimationTime * 20) % (width + 100) - 50;
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x + 50, height);
            ctx.stroke();
        }
    },
    
    drawWaterSource: function() {
        const ctx = this.ctx;
        const { waterSource, cellSize, waterAnimationTime } = this;
        const x = waterSource.x * cellSize + cellSize / 2;
        const y = waterSource.y * cellSize + cellSize / 2;
        const radius = cellSize * 0.38;
        
        const pulseRadius = radius + 5 + Math.sin(waterAnimationTime * 3) * 3;
        const glowGradient = ctx.createRadialGradient(x, y, radius * 0.5, x, y, pulseRadius * 1.5);
        glowGradient.addColorStop(0, 'rgba(59, 130, 246, 0.6)');
        glowGradient.addColorStop(0.5, 'rgba(59, 130, 246, 0.2)');
        glowGradient.addColorStop(1, 'rgba(59, 130, 246, 0)');
        ctx.fillStyle = glowGradient;
        ctx.beginPath();
        ctx.arc(x, y, pulseRadius * 1.5, 0, Math.PI * 2);
        ctx.fill();
        
        const outerGradient = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 0, x, y, radius);
        outerGradient.addColorStop(0, '#94a3b8');
        outerGradient.addColorStop(0.5, '#64748b');
        outerGradient.addColorStop(1, '#475569');
        
        ctx.fillStyle = outerGradient;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 3;
        ctx.stroke();
        
        const innerRadius = radius * 0.7;
        const innerGradient = ctx.createRadialGradient(x, y, 0, x, y, innerRadius);
        innerGradient.addColorStop(0, '#60a5fa');
        innerGradient.addColorStop(0.7, '#3b82f6');
        innerGradient.addColorStop(1, '#2563eb');
        
        ctx.fillStyle = innerGradient;
        ctx.beginPath();
        ctx.arc(x, y, innerRadius, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.beginPath();
        ctx.arc(x - innerRadius * 0.3, y - innerRadius * 0.3, innerRadius * 0.3, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.6)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
            const waveRadius = innerRadius * 0.4 + ((waterAnimationTime + i * 0.5) % (innerRadius * 0.6));
            ctx.beginPath();
            ctx.arc(x, y, waveRadius, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        ctx.fillStyle = '#f1f5f9';
        ctx.font = `bold ${cellSize * 0.18}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        ctx.shadowBlur = 4;
        ctx.fillText('水源', x, y + radius + 18);
        ctx.shadowBlur = 0;
        
        this.drawSourcePipeConnection(x, y, radius);
    },
    
    drawSourcePipeConnection: function(x, y, radius) {
        const ctx = this.ctx;
        const { waterSource, waterTarget, cellSize } = this;
        
        const dx = waterTarget.x - waterSource.x;
        const dy = waterTarget.y - waterSource.y;
        
        ctx.fillStyle = '#64748b';
        
        if (dx > 0) {
            ctx.fillRect(x + radius - 2, y - cellSize * 0.1, cellSize * 0.2, cellSize * 0.2);
        } else if (dx < 0) {
            ctx.fillRect(x - radius - cellSize * 0.2 + 2, y - cellSize * 0.1, cellSize * 0.2, cellSize * 0.2);
        }
        
        if (dy > 0) {
            ctx.fillRect(x - cellSize * 0.1, y + radius - 2, cellSize * 0.2, cellSize * 0.2);
        } else if (dy < 0) {
            ctx.fillRect(x - cellSize * 0.1, y - radius - cellSize * 0.2 + 2, cellSize * 0.2, cellSize * 0.2);
        }
    },
    
    drawWaterTarget: function() {
        const ctx = this.ctx;
        const { waterTarget, cellSize, waterAnimationTime } = this;
        const x = waterTarget.x * cellSize + cellSize / 2;
        const y = waterTarget.y * cellSize + cellSize / 2;
        const radius = cellSize * 0.38;
        
        const pulseRadius = radius + 5 + Math.sin(waterAnimationTime * 2 + Math.PI) * 3;
        const glowGradient = ctx.createRadialGradient(x, y, radius * 0.5, x, y, pulseRadius * 1.5);
        glowGradient.addColorStop(0, 'rgba(34, 197, 94, 0.6)');
        glowGradient.addColorStop(0.5, 'rgba(34, 197, 94, 0.2)');
        glowGradient.addColorStop(1, 'rgba(34, 197, 94, 0)');
        ctx.fillStyle = glowGradient;
        ctx.beginPath();
        ctx.arc(x, y, pulseRadius * 1.5, 0, Math.PI * 2);
        ctx.fill();
        
        const outerGradient = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 0, x, y, radius);
        outerGradient.addColorStop(0, '#86efac');
        outerGradient.addColorStop(0.5, '#4ade80');
        outerGradient.addColorStop(1, '#22c55e');
        
        ctx.fillStyle = outerGradient;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 3;
        ctx.stroke();
        
        const innerRadius = radius * 0.65;
        const innerGradient = ctx.createRadialGradient(x, y, 0, x, y, innerRadius);
        innerGradient.addColorStop(0, '#bbf7d0');
        innerGradient.addColorStop(0.5, '#86efac');
        innerGradient.addColorStop(1, '#4ade80');
        
        ctx.fillStyle = innerGradient;
        ctx.beginPath();
        ctx.arc(x, y, innerRadius, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.beginPath();
        ctx.arc(x - innerRadius * 0.3, y - innerRadius * 0.3, innerRadius * 0.25, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#15803d';
        ctx.font = `bold ${innerRadius * 0.6}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✓', x, y);
        
        ctx.fillStyle = '#f1f5f9';
        ctx.font = `bold ${cellSize * 0.18}px Arial`;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        ctx.shadowBlur = 4;
        ctx.fillText('出口', x, y + radius + 18);
        ctx.shadowBlur = 0;
        
        this.drawTargetPipeConnection(x, y, radius);
    },
    
    drawTargetPipeConnection: function(x, y, radius) {
        const ctx = this.ctx;
        const { waterSource, waterTarget, cellSize } = this;
        
        const dx = waterSource.x - waterTarget.x;
        const dy = waterSource.y - waterTarget.y;
        
        ctx.fillStyle = '#64748b';
        
        if (dx > 0) {
            ctx.fillRect(x + radius - 2, y - cellSize * 0.1, cellSize * 0.2, cellSize * 0.2);
        } else if (dx < 0) {
            ctx.fillRect(x - radius - cellSize * 0.2 + 2, y - cellSize * 0.1, cellSize * 0.2, cellSize * 0.2);
        }
        
        if (dy > 0) {
            ctx.fillRect(x - cellSize * 0.1, y + radius - 2, cellSize * 0.2, cellSize * 0.2);
        } else if (dy < 0) {
            ctx.fillRect(x - cellSize * 0.1, y - radius - cellSize * 0.2 + 2, cellSize * 0.2, cellSize * 0.2);
        }
    },
    
    drawPipe: function(x, y, pipeData) {
        const ctx = this.ctx;
        const { cellSize } = this;
        const centerX = x * cellSize + cellSize / 2;
        const centerY = y * cellSize + cellSize / 2;
        const pipeWidth = cellSize * 0.28;
        const pipeLength = cellSize * 0.48;
        
        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(pipeData.rotation * Math.PI / 2);
        
        const connections = this.pipes[pipeData.type].connections;
        const isFixed = pipeData.fixed;
        
        this.drawPipeShape(ctx, connections, pipeWidth, pipeLength, isFixed);
        
        ctx.restore();
    },
    
    drawPipeShape: function(ctx, connections, pipeWidth, pipeLength, isFixed) {
        const pipeColor = isFixed ? '#f97316' : '#64748b';
        const pipeHighlight = isFixed ? '#fdba74' : '#94a3b8';
        const pipeShadow = isFixed ? '#c2410c' : '#334155';
        const pipeInnerColor = isFixed ? '#fed7aa' : '#cbd5e1';
        
        ctx.lineCap = 'round';
        
        if (connections.left) {
            this.drawPipeSegmentDirection(ctx, 'left', pipeWidth, pipeLength, pipeColor, pipeHighlight, pipeShadow, pipeInnerColor);
        }
        if (connections.right) {
            this.drawPipeSegmentDirection(ctx, 'right', pipeWidth, pipeLength, pipeColor, pipeHighlight, pipeShadow, pipeInnerColor);
        }
        if (connections.up) {
            this.drawPipeSegmentDirection(ctx, 'up', pipeWidth, pipeLength, pipeColor, pipeHighlight, pipeShadow, pipeInnerColor);
        }
        if (connections.down) {
            this.drawPipeSegmentDirection(ctx, 'down', pipeWidth, pipeLength, pipeColor, pipeHighlight, pipeShadow, pipeInnerColor);
        }
        
        const hasAnyConnection = connections.left || connections.right || connections.up || connections.down;
        
        if (hasAnyConnection) {
            const jointRadius = pipeWidth * 0.55;
            
            const jointGradient = ctx.createRadialGradient(-jointRadius * 0.3, -jointRadius * 0.3, 0, 0, 0, jointRadius);
            jointGradient.addColorStop(0, pipeHighlight);
            jointGradient.addColorStop(0.5, pipeColor);
            jointGradient.addColorStop(1, pipeShadow);
            
            ctx.fillStyle = jointGradient;
            ctx.beginPath();
            ctx.arc(0, 0, jointRadius, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.strokeStyle = pipeShadow;
            ctx.lineWidth = 2;
            ctx.stroke();
            
            const innerRadius = pipeWidth * 0.35;
            const innerGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, innerRadius);
            innerGradient.addColorStop(0, '#e2e8f0');
            innerGradient.addColorStop(1, pipeInnerColor);
            
            ctx.fillStyle = innerGradient;
            ctx.beginPath();
            ctx.arc(0, 0, innerRadius, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.beginPath();
            ctx.arc(-innerRadius * 0.3, -innerRadius * 0.3, innerRadius * 0.25, 0, Math.PI * 2);
            ctx.fill();
        }
        
        this.drawPipeFlanges(ctx, connections, pipeWidth, pipeLength, pipeColor, pipeShadow);
    },
    
    drawPipeSegmentDirection: function(ctx, direction, pipeWidth, pipeLength, pipeColor, pipeHighlight, pipeShadow, pipeInnerColor) {
        let x1, y1, x2, y2;
        
        switch (direction) {
            case 'left':
                x1 = -pipeLength;
                y1 = 0;
                x2 = 0;
                y2 = 0;
                break;
            case 'right':
                x1 = 0;
                y1 = 0;
                x2 = pipeLength;
                y2 = 0;
                break;
            case 'up':
                x1 = 0;
                y1 = -pipeLength;
                x2 = 0;
                y2 = 0;
                break;
            case 'down':
                x1 = 0;
                y1 = 0;
                x2 = 0;
                y2 = pipeLength;
                break;
        }
        
        this.drawPipeSegment(ctx, x1, y1, x2, y2, pipeWidth, pipeColor, pipeHighlight, pipeShadow, pipeInnerColor);
    },
    
    drawPipeSegment: function(ctx, x1, y1, x2, y2, pipeWidth, pipeColor, pipeHighlight, pipeShadow, pipeInnerColor) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const length = Math.sqrt(dx * dx + dy * dy);
        const angle = Math.atan2(dy, dx);
        
        ctx.save();
        ctx.translate(x1, y1);
        ctx.rotate(angle);
        
        const pipeGradient = ctx.createLinearGradient(0, -pipeWidth/2, 0, pipeWidth/2);
        pipeGradient.addColorStop(0, pipeHighlight);
        pipeGradient.addColorStop(0.3, pipeColor);
        pipeGradient.addColorStop(0.7, pipeShadow);
        
        ctx.fillStyle = pipeGradient;
        ctx.fillRect(0, -pipeWidth/2, length, pipeWidth);
        
        const innerWidth = pipeWidth * 0.6;
        const innerGradient = ctx.createLinearGradient(0, -innerWidth/2, 0, innerWidth/2);
        innerGradient.addColorStop(0, '#e2e8f0');
        innerGradient.addColorStop(0.5, pipeInnerColor);
        innerGradient.addColorStop(1, '#94a3b8');
        
        ctx.fillStyle = innerGradient;
        ctx.fillRect(0, -innerWidth/2, length, innerWidth);
        
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.fillRect(0, -pipeWidth/2 + 2, length, pipeWidth * 0.15);
        
        ctx.restore();
    },
    
    drawPipeFlanges: function(ctx, connections, pipeWidth, pipeLength, pipeColor, pipeShadow) {
        const flangeWidth = pipeWidth * 1.3;
        const flangeThickness = pipeWidth * 0.15;
        
        ctx.fillStyle = pipeColor;
        ctx.strokeStyle = pipeShadow;
        ctx.lineWidth = 1;
        
        if (connections.left) {
            ctx.fillRect(-pipeLength - flangeThickness, -flangeWidth/2, flangeThickness, flangeWidth);
            ctx.strokeRect(-pipeLength - flangeThickness, -flangeWidth/2, flangeThickness, flangeWidth);
        }
        
        if (connections.right) {
            ctx.fillRect(pipeLength, -flangeWidth/2, flangeThickness, flangeWidth);
            ctx.strokeRect(pipeLength, -flangeWidth/2, flangeThickness, flangeWidth);
        }
        
        if (connections.up) {
            ctx.fillRect(-flangeWidth/2, -pipeLength - flangeThickness, flangeWidth, flangeThickness);
            ctx.strokeRect(-flangeWidth/2, -pipeLength - flangeThickness, flangeWidth, flangeThickness);
        }
        
        if (connections.down) {
            ctx.fillRect(-flangeWidth/2, pipeLength, flangeWidth, flangeThickness);
            ctx.strokeRect(-flangeWidth/2, pipeLength, flangeWidth, flangeThickness);
        }
    },
    
    drawPipePreview: function(ctx, pipeType, size) {
        const centerX = size / 2;
        const centerY = size / 2;
        const pipeWidth = size * 0.22;
        const pipeLength = size * 0.42;
        
        ctx.save();
        ctx.clearRect(0, 0, size, size);
        
        const bgGradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, size * 0.6);
        bgGradient.addColorStop(0, 'rgba(59, 130, 246, 0.1)');
        bgGradient.addColorStop(1, 'rgba(59, 130, 246, 0)');
        ctx.fillStyle = bgGradient;
        ctx.beginPath();
        ctx.arc(centerX, centerY, size * 0.6, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.translate(centerX, centerY);
        
        const connections = this.pipes[pipeType].connections;
        
        this.drawPreviewPipeShape(ctx, connections, pipeWidth, pipeLength);
        
        ctx.restore();
    },
    
    drawPreviewPipeShape: function(ctx, connections, pipeWidth, pipeLength) {
        const pipeColor = '#64748b';
        const pipeHighlight = '#94a3b8';
        const pipeShadow = '#334155';
        const pipeInnerColor = '#cbd5e1';
        
        ctx.lineCap = 'round';
        
        if (connections.left) {
            this.drawPreviewPipeSegmentDirection(ctx, 'left', pipeWidth, pipeLength, pipeColor, pipeHighlight, pipeShadow, pipeInnerColor);
        }
        if (connections.right) {
            this.drawPreviewPipeSegmentDirection(ctx, 'right', pipeWidth, pipeLength, pipeColor, pipeHighlight, pipeShadow, pipeInnerColor);
        }
        if (connections.up) {
            this.drawPreviewPipeSegmentDirection(ctx, 'up', pipeWidth, pipeLength, pipeColor, pipeHighlight, pipeShadow, pipeInnerColor);
        }
        if (connections.down) {
            this.drawPreviewPipeSegmentDirection(ctx, 'down', pipeWidth, pipeLength, pipeColor, pipeHighlight, pipeShadow, pipeInnerColor);
        }
        
        const hasAnyConnection = connections.left || connections.right || connections.up || connections.down;
        
        if (hasAnyConnection) {
            const jointRadius = pipeWidth * 0.55;
            
            const jointGradient = ctx.createRadialGradient(-jointRadius * 0.3, -jointRadius * 0.3, 0, 0, 0, jointRadius);
            jointGradient.addColorStop(0, pipeHighlight);
            jointGradient.addColorStop(0.5, pipeColor);
            jointGradient.addColorStop(1, pipeShadow);
            
            ctx.fillStyle = jointGradient;
            ctx.beginPath();
            ctx.arc(0, 0, jointRadius, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.strokeStyle = pipeShadow;
            ctx.lineWidth = 2;
            ctx.stroke();
            
            const innerRadius = pipeWidth * 0.35;
            const innerGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, innerRadius);
            innerGradient.addColorStop(0, '#e2e8f0');
            innerGradient.addColorStop(1, pipeInnerColor);
            
            ctx.fillStyle = innerGradient;
            ctx.beginPath();
            ctx.arc(0, 0, innerRadius, 0, Math.PI * 2);
            ctx.fill();
        }
    },
    
    drawPreviewPipeSegmentDirection: function(ctx, direction, pipeWidth, pipeLength, pipeColor, pipeHighlight, pipeShadow, pipeInnerColor) {
        let x1, y1, x2, y2;
        
        switch (direction) {
            case 'left':
                x1 = -pipeLength;
                y1 = 0;
                x2 = 0;
                y2 = 0;
                break;
            case 'right':
                x1 = 0;
                y1 = 0;
                x2 = pipeLength;
                y2 = 0;
                break;
            case 'up':
                x1 = 0;
                y1 = -pipeLength;
                x2 = 0;
                y2 = 0;
                break;
            case 'down':
                x1 = 0;
                y1 = 0;
                x2 = 0;
                y2 = pipeLength;
                break;
        }
        
        this.drawPreviewPipeSegment(ctx, x1, y1, x2, y2, pipeWidth, pipeColor, pipeHighlight, pipeShadow, pipeInnerColor);
    },
    
    drawPreviewPipeSegment: function(ctx, x1, y1, x2, y2, pipeWidth, pipeColor, pipeHighlight, pipeShadow, pipeInnerColor) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const length = Math.sqrt(dx * dx + dy * dy);
        const angle = Math.atan2(dy, dx);
        
        ctx.save();
        ctx.translate(x1, y1);
        ctx.rotate(angle);
        
        const pipeGradient = ctx.createLinearGradient(0, -pipeWidth/2, 0, pipeWidth/2);
        pipeGradient.addColorStop(0, pipeHighlight);
        pipeGradient.addColorStop(0.3, pipeColor);
        pipeGradient.addColorStop(0.7, pipeShadow);
        
        ctx.fillStyle = pipeGradient;
        ctx.fillRect(0, -pipeWidth/2, length, pipeWidth);
        
        const innerWidth = pipeWidth * 0.6;
        const innerGradient = ctx.createLinearGradient(0, -innerWidth/2, 0, innerWidth/2);
        innerGradient.addColorStop(0, '#e2e8f0');
        innerGradient.addColorStop(0.5, pipeInnerColor);
        innerGradient.addColorStop(1, '#94a3b8');
        
        ctx.fillStyle = innerGradient;
        ctx.fillRect(0, -innerWidth/2, length, innerWidth);
        
        ctx.restore();
    },
    
    updateUI: function() {
        document.getElementById('level-display').textContent = this.level;
        document.getElementById('score-display').textContent = this.score;
        document.getElementById('timer').textContent = this.timeLeft;
        
        document.querySelector('#pipe-straight').classList.add('selected');
    },
    
    saveProgress: function() {
        const data = {
            score: this.score,
            level: this.level,
            completedLevels: this.completedLevels,
            achievements: this.achievements
        };
        localStorage.setItem('pipeGameProgress', JSON.stringify(data));
    },
    
    loadProgress: function() {
        const saved = localStorage.getItem('pipeGameProgress');
        if (saved) {
            const data = JSON.parse(saved);
            this.score = data.score || 0;
            this.level = data.level || 1;
            this.completedLevels = data.completedLevels || [];
            this.achievements = data.achievements || this.achievements;
        }
    }
};

window.addEventListener('DOMContentLoaded', () => {
    PipeGame.init();
});
