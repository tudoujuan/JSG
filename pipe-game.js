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
        this.render();
    },
    
    initializePipeSelectors: function() {
        Object.keys(this.pipes).forEach(pipeType => {
            const pipeCanvas = document.querySelector(`#pipe-${pipeType} canvas`);
            if (pipeCanvas) {
                const ctx = pipeCanvas.getContext('2d');
                this.drawPipePreview(ctx, pipeType, 60);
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
        }, 3000);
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
        modalTitle.style.color = isSuccess ? '#4caf50' : '#f5576c';
        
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
        modalTitle.style.color = '#4facfe';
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
        modalTitle.style.color = '#ffd700';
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
            item.style.padding = '10px';
            item.style.marginBottom = '10px';
            item.style.borderRadius = '8px';
            item.style.background = this.achievements[achievement.key] ? '#4caf50' : '#e0e0e0';
            item.style.color = this.achievements[achievement.key] ? 'white' : '#666';
            item.innerHTML = `<strong>${achievement.name}</strong><br><small>${achievement.desc}</small>`;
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
        
        ctx.fillStyle = '#e3f2fd';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        ctx.strokeStyle = '#bbdefb';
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
    
    drawWaterSource: function() {
        const ctx = this.ctx;
        const { waterSource, cellSize } = this;
        const x = waterSource.x * cellSize + cellSize / 2;
        const y = waterSource.y * cellSize + cellSize / 2;
        const radius = cellSize * 0.4;
        
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
        gradient.addColorStop(0, '#64b5f6');
        gradient.addColorStop(1, '#1976d2');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#e3f2fd';
        ctx.font = `bold ${cellSize * 0.3}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('水源', x, y);
    },
    
    drawWaterTarget: function() {
        const ctx = this.ctx;
        const { waterTarget, cellSize } = this;
        const x = waterTarget.x * cellSize + cellSize / 2;
        const y = waterTarget.y * cellSize + cellSize / 2;
        const radius = cellSize * 0.4;
        
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
        gradient.addColorStop(0, '#ffcdd2');
        gradient.addColorStop(1, '#e53935');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#ffebee';
        ctx.font = `bold ${cellSize * 0.3}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('出口', x, y);
    },
    
    drawPipe: function(x, y, pipeData) {
        const ctx = this.ctx;
        const { cellSize } = this;
        const centerX = x * cellSize + cellSize / 2;
        const centerY = y * cellSize + cellSize / 2;
        const pipeWidth = cellSize * 0.3;
        const pipeLength = cellSize * 0.5;
        
        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(pipeData.rotation * Math.PI / 2);
        
        const connections = this.pipes[pipeData.type].connections;
        
        ctx.strokeStyle = pipeData.fixed ? '#ff9800' : '#795548';
        ctx.lineWidth = pipeWidth;
        ctx.lineCap = 'round';
        
        if (connections.left || connections.right) {
            ctx.beginPath();
            ctx.moveTo(-pipeLength, 0);
            ctx.lineTo(pipeLength, 0);
            ctx.stroke();
        }
        
        if (connections.up || connections.down) {
            ctx.beginPath();
            ctx.moveTo(0, -pipeLength);
            ctx.lineTo(0, pipeLength);
            ctx.stroke();
        }
        
        ctx.fillStyle = pipeData.fixed ? '#ffcc80' : '#a1887f';
        ctx.beginPath();
        ctx.arc(0, 0, pipeWidth * 0.3, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    },
    
    drawPipePreview: function(ctx, pipeType, size) {
        const centerX = size / 2;
        const centerY = size / 2;
        const pipeWidth = size * 0.2;
        const pipeLength = size * 0.4;
        
        ctx.save();
        ctx.clearRect(0, 0, size, size);
        ctx.translate(centerX, centerY);
        
        const connections = this.pipes[pipeType].connections;
        
        ctx.strokeStyle = '#795548';
        ctx.lineWidth = pipeWidth;
        ctx.lineCap = 'round';
        
        if (connections.left || connections.right) {
            ctx.beginPath();
            ctx.moveTo(-pipeLength, 0);
            ctx.lineTo(pipeLength, 0);
            ctx.stroke();
        }
        
        if (connections.up || connections.down) {
            ctx.beginPath();
            ctx.moveTo(0, -pipeLength);
            ctx.lineTo(0, pipeLength);
            ctx.stroke();
        }
        
        ctx.fillStyle = '#a1887f';
        ctx.beginPath();
        ctx.arc(0, 0, pipeWidth * 0.3, 0, Math.PI * 2);
        ctx.fill();
        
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
