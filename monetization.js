// ============================================
// MONETIZATION & ADVERTISING SYSTEM
// Independent module, loosely coupled with game
// ============================================

// ============================================
// CONFIGURATION
// ============================================
const MonetizationConfig = {
    // Ad frequency
    interstitialAfterDeaths: 3,
    bannerIntervalMinutes: 5,
    interstitialCooldownMs: 180000, // 插屏冷却：3分钟
    interstitialGlobalCapMs: 600000, // 全局兜底：10分钟最多一次
    adLoadTimeMin: 0,
    adLoadTimeMax: 3000,
    skipAdDelay: 5000,
    upgradePromptCooldownMs: 300000, // 升级提示冷却：5分钟
    
    // Shop items
    skins: {
        cryingCat: { id: 'cryingCat', name: '哭泣猫', nameEn: 'Crying Cat', icon: '😿', price: 0, earningsBonus: 0, autoCollect: false, owned: true },
        hardworkingDog: { id: 'hardworkingDog', name: '勤劳狗', nameEn: 'Hardworking Dog', icon: '🐕', price: 0.99, earningsBonus: 0.1, autoCollect: false, owned: false },
        moneyDragon: { id: 'moneyDragon', name: '金钱龙', nameEn: 'Money Dragon', icon: '🐉', price: 4.99, earningsBonus: 0.25, autoCollect: true, owned: false }
    },
    
    // Trial duration (seconds)
    trialDuration: 30,
    
    // Monetization prompts
    removeAdsPrice: 2.99,
    upgradePromptThreshold: 10.00
};

// 简单翻译助手，读取全局语言模式
const monTr = (zh, en) => {
    try {
        const mode = window?.getLanguageMode?.() || 'bilingual';
        return mode === 'en' ? en : `${zh} / ${en}`;
    } catch {
        return `${zh} / ${en}`;
    }
};

// ============================================
// CLASS: AdManager
// ============================================
class AdManager {
    constructor() {
        this.deathCount = 0;
        this.lastBannerTime = Date.now();
        this.lastInterstitialTime = 0;
        this.lastGlobalInterstitialTime = this.loadSetting('lastGlobalInterstitialTime', 0);
        this.adsRemoved = this.loadSetting('adsRemoved', false);
        this.gameInstance = null;
        this.initAdContainer();
    }

    // Initialize ad container
    initAdContainer() {
        if (!document.getElementById('adContainer')) {
            const adContainer = document.createElement('div');
            adContainer.id = 'adContainer';
            adContainer.className = 'ad-container';
            adContainer.innerHTML = `
                <div class="ad-content">
                    <div class="ad-header">
                        <span class="ad-label">${monTr('测试广告', 'Test Ad')}</span>
                        <button class="ad-skip" id="adSkipBtn" disabled>${monTr('跳过', 'Skip')} (5)</button>
                    </div>
                    <div class="ad-body">
                        <div class="ad-loading">
                            <div class="ad-spinner"></div>
                            <p>${monTr('加载中...', 'Loading...')}</p>
                        </div>
                        <div class="ad-display" style="display: none;">
                            <div class="ad-message">
                                <h3>${monTr('支持开发者', 'Support the Developer')}</h3>
                                <p>${monTr('感谢您的支持！', 'Thank you for your support!')}</p>
                                <p class="ad-disclaimer">${monTr('此广告为测试广告，仅用于演示目的', 'This is a test ad for demo purposes')}</p>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(adContainer);
        }
    }

    // Link game instance
    linkGame(gameInstance) {
        this.gameInstance = gameInstance;
    }

    // Show interstitial ad
    async showInterstitial() {
        if (this.adsRemoved) return Promise.resolve();
        
        this.deathCount++;
        if (this.deathCount < MonetizationConfig.interstitialAfterDeaths) {
            return Promise.resolve();
        }

        const now = Date.now();
        const cooldownOk = now - this.lastInterstitialTime >= MonetizationConfig.interstitialCooldownMs;
        const globalOk = now - this.lastGlobalInterstitialTime >= MonetizationConfig.interstitialGlobalCapMs;
        if (!cooldownOk) {
            return Promise.resolve();
        }
        if (!globalOk) {
            return Promise.resolve();
        }

        this.deathCount = 0;
        this.lastInterstitialTime = now;
        this.lastGlobalInterstitialTime = now;
        this.saveSetting('lastGlobalInterstitialTime', this.lastGlobalInterstitialTime);
        return this.displayAd('interstitial');
    }

    // Show banner ad
    checkBannerAd() {
        if (this.adsRemoved) return;
        
        const now = Date.now();
        const elapsed = (now - this.lastBannerTime) / 1000 / 60; // minutes
        
        if (elapsed >= MonetizationConfig.bannerIntervalMinutes) {
            this.showBanner();
            this.lastBannerTime = now;
        }
    }

    // Show banner ad
    showBanner() {
        const banner = document.querySelector('.ad-placeholder');
        if (banner) {
            banner.innerHTML = `
                <p class="ad-banner-text">${monTr('支持开发者 | 测试广告', 'Support Developer | Test Ad')}</p>
                <button class="ad-close-banner" onclick="this.parentElement.innerHTML='<p>${monTr('广告位', 'Ad spot')}</p>'">×</button>
            `;
        }
    }

    // Display ad
    async displayAd(type = 'interstitial') {
        return new Promise((resolve) => {
            const container = document.getElementById('adContainer');
            const skipBtn = document.getElementById('adSkipBtn');
            let skipTimer = MonetizationConfig.skipAdDelay / 1000;
            let skipInterval;

            container.classList.add('active');
            
            // Simulate ad loading
            const loadTime = MonetizationConfig.adLoadTimeMin + 
                           Math.random() * (MonetizationConfig.adLoadTimeMax - MonetizationConfig.adLoadTimeMin);
            
            setTimeout(() => {
                document.querySelector('.ad-loading').style.display = 'none';
                document.querySelector('.ad-display').style.display = 'block';
                
                // Enable skip button countdown
                skipInterval = setInterval(() => {
                    skipTimer--;
                    skipBtn.textContent = `${monTr('跳过', 'Skip')} (${skipTimer})`;
                    if (skipTimer <= 0) {
                        skipBtn.disabled = false;
                        skipBtn.textContent = monTr('跳过', 'Skip');
                        clearInterval(skipInterval);
                    }
                }, 1000);
            }, loadTime);

            // Skip button handler
            skipBtn.onclick = () => {
                this.closeAd();
                clearInterval(skipInterval);
                resolve();
            };

            // Auto close after skip delay
            setTimeout(() => {
                if (container.classList.contains('active')) {
                    skipBtn.disabled = false;
                    skipBtn.onclick();
                }
            }, MonetizationConfig.skipAdDelay + loadTime);
        });
    }

    // Close ad
    closeAd() {
        const container = document.getElementById('adContainer');
        container.classList.remove('active');
        document.querySelector('.ad-loading').style.display = 'block';
        document.querySelector('.ad-display').style.display = 'none';
        document.getElementById('adSkipBtn').disabled = true;
        document.getElementById('adSkipBtn').textContent = `${monTr('跳过', 'Skip')} (5)`;
    }

    // Show reward video option
    async showRewardVideo(rewardType = 'revive') {
        return new Promise((resolve) => {
            const confirmed = confirm(monTr(
                `观看广告以获得${rewardType === 'revive' ? '复活' : '双倍收益'}？\n\n（测试广告）`,
                `Watch an ad to get ${rewardType === 'revive' ? 'a revive' : 'double earnings'}?\n\n(Test ad)`
            ));
            if (confirmed) {
                this.displayAd('reward').then(() => {
                    resolve(true);
                });
            } else {
                resolve(false);
            }
        });
    }

    // Remove ads
    removeAds() {
        this.adsRemoved = true;
        this.saveSetting('adsRemoved', true);
        alert(monTr('感谢您的支持！广告已移除。', 'Thank you! Ads removed.'));
    }

    // Load setting
    loadSetting(key, defaultValue) {
        try {
            const value = localStorage.getItem(`monetization_${key}`);
            return value ? JSON.parse(value) : defaultValue;
        } catch {
            return defaultValue;
        }
    }

    // Save setting
    saveSetting(key, value) {
        try {
            localStorage.setItem(`monetization_${key}`, JSON.stringify(value));
        } catch (e) {
            console.error('Failed to save setting:', e);
        }
    }
}

// ============================================
// CLASS: ShopManager
// ============================================
class ShopManager {
    constructor() {
        this.ownedSkins = this.loadOwnedSkins();
        this.currentSkin = this.loadSetting('currentSkin', 'cryingCat');
        this.trialActive = false;
        this.trialEndTime = 0;
        this.initShop();
    }

    // Initialize shop
    initShop() {
        this.updateShopDisplay();
        this.setupShopEvents();
    }

    // Load owned skins
    loadOwnedSkins() {
        try {
            const owned = localStorage.getItem('monetization_ownedSkins');
            return owned ? JSON.parse(owned) : ['cryingCat'];
        } catch {
            return ['cryingCat'];
        }
    }

    // Save owned skins
    saveOwnedSkins() {
        try {
            localStorage.setItem('monetization_ownedSkins', JSON.stringify(this.ownedSkins));
        } catch (e) {
            console.error('Failed to save owned skins:', e);
        }
    }

    // Load setting
    loadSetting(key, defaultValue) {
        try {
            const value = localStorage.getItem(`monetization_${key}`);
            return value ? JSON.parse(value) : defaultValue;
        } catch {
            return defaultValue;
        }
    }

    // Save setting
    saveSetting(key, value) {
        try {
            localStorage.setItem(`monetization_${key}`, JSON.stringify(value));
        } catch (e) {
            console.error('Failed to save setting:', e);
        }
    }

    // Purchase skin
    purchaseSkin(skinId, virtualCurrency) {
        const skin = MonetizationConfig.skins[skinId];
        if (!skin) return false;

        if (this.ownedSkins.includes(skinId)) {
            this.equipSkin(skinId);
            return true;
        }

        if (virtualCurrency >= skin.price) {
            this.ownedSkins.push(skinId);
            this.saveOwnedSkins();
            this.equipSkin(skinId);
            return true;
        }

        return false;
    }

    // Try skin (trial)
    trySkin(skinId) {
        if (this.trialActive) return false;
        
        this.trialActive = true;
        this.trialEndTime = Date.now() + MonetizationConfig.trialDuration * 1000;
        this.equipSkin(skinId);
        
        setTimeout(() => {
            if (this.trialActive && !this.ownedSkins.includes(skinId)) {
                this.equipSkin('cryingCat');
                this.trialActive = false;
                alert(monTr('试用时间已到！购买皮肤以继续使用。', 'Trial ended! Buy the skin to keep using it.'));
            }
        }, MonetizationConfig.trialDuration * 1000);

        return true;
    }

    // Equip skin
    equipSkin(skinId) {
        if (!this.ownedSkins.includes(skinId) && !this.trialActive) {
            return false;
        }
        this.currentSkin = skinId;
        this.saveSetting('currentSkin', skinId);
        return true;
    }

    // Get current skin bonuses
    getSkinBonuses() {
        if (this.trialActive && Date.now() > this.trialEndTime) {
            this.trialActive = false;
            this.equipSkin('cryingCat');
        }

        const skin = MonetizationConfig.skins[this.currentSkin];
        return {
            earningsBonus: skin ? skin.earningsBonus : 0,
            autoCollect: skin ? skin.autoCollect : false
        };
    }

    // Update shop display
    updateShopDisplay() {
        const shopGrid = document.getElementById('shopGrid');
        if (!shopGrid) return;

        shopGrid.innerHTML = '';
        
        Object.values(MonetizationConfig.skins).forEach(skin => {
            const owned = this.ownedSkins.includes(skin.id);
            const isCurrent = this.currentSkin === skin.id;
            const nameText = monTr(skin.name, skin.nameEn || skin.name);
            const bonusText = skin.earningsBonus > 0 ? monTr(`+${(skin.earningsBonus * 100).toFixed(0)}% 收益`, `+${(skin.earningsBonus * 100).toFixed(0)}% earnings`) : '';
            const autoCollectText = skin.autoCollect ? monTr('自动收集', 'Auto collect') : '';
            
            const item = document.createElement('div');
            item.className = `skin-item ${owned ? 'owned' : ''} ${isCurrent ? 'selected' : ''}`;
            item.dataset.skin = skin.id;
            
            item.innerHTML = `
                <div class="skin-icon" style="background: ${skin.id === 'cryingCat' ? '#ff6b6b' : skin.id === 'hardworkingDog' ? '#4ecdc4' : '#f9ca24'};">
                    ${skin.icon}
                </div>
                <div class="skin-name">${nameText}</div>
                ${skin.earningsBonus > 0 ? `<div class="skin-bonus">${bonusText}</div>` : ''}
                ${skin.autoCollect ? `<div class="skin-bonus">${autoCollectText}</div>` : ''}
                <div class="skin-price ${skin.price === 0 ? 'free' : 'paid'}">
                    ${skin.price === 0 ? monTr('免费', 'Free') : `$${skin.price.toFixed(2)}`}
                </div>
                ${owned ? 
                    `<button class="purchase-btn owned">${isCurrent ? monTr('已装备', 'Equipped') : monTr('装备', 'Equip')}</button>` :
                    `<button class="purchase-btn">${monTr('购买', 'Buy')}</button>
                     <button class="trial-btn">${monTr('试用30秒', '30s Trial')}</button>`
                }
            `;
            
            shopGrid.appendChild(item);
        });
    }

    // Setup shop events
    setupShopEvents() {
        const shopGrid = document.getElementById('shopGrid');
        if (!shopGrid) return;

        shopGrid.addEventListener('click', (e) => {
            const skinItem = e.target.closest('.skin-item');
            if (!skinItem) return;

            const skinId = skinItem.dataset.skin;
            const skin = MonetizationConfig.skins[skinId];

            if (e.target.classList.contains('purchase-btn')) {
                if (this.ownedSkins.includes(skinId)) {
                    this.equipSkin(skinId);
                    this.updateShopDisplay();
                } else {
                    // Trigger purchase flow (would integrate with payment system)
                    const virtualCurrency = window.gameInstance?.earnings || 0;
                    if (this.purchaseSkin(skinId, virtualCurrency)) {
                        alert(monTr(`购买成功！已装备 ${skin.name}`, `Purchased! Equipped ${skin.name}`));
                        this.updateShopDisplay();
                    } else {
                        alert(monTr(`虚拟货币不足！需要 $${skin.price.toFixed(2)}`, `Not enough virtual currency! Need $${skin.price.toFixed(2)}`));
                    }
                }
            } else if (e.target.classList.contains('trial-btn')) {
                if (this.trySkin(skinId)) {
                    alert(monTr(`开始试用 ${skin.name}，持续30秒！`, `Trial started: ${skin.name}, lasts 30s!`));
                    this.updateShopDisplay();
                }
            }
        });
    }
}

// ============================================
// CLASS: EarningsStats
// ============================================
class EarningsStats {
    constructor() {
        this.hourlyData = this.loadHourlyData();
        this.totalEarnings = this.loadSetting('totalEarnings', 0);
        this.initStatsDisplay();
    }

    // Load hourly data
    loadHourlyData() {
        try {
            const data = localStorage.getItem('monetization_hourlyData');
            return data ? JSON.parse(data) : [];
        } catch {
            return [];
        }
    }

    // Save hourly data
    saveHourlyData() {
        try {
            localStorage.setItem('monetization_hourlyData', JSON.stringify(this.hourlyData));
        } catch (e) {
            console.error('Failed to save hourly data:', e);
        }
    }

    // Load setting
    loadSetting(key, defaultValue) {
        try {
            const value = localStorage.getItem(`monetization_${key}`);
            return value ? JSON.parse(value) : defaultValue;
        } catch {
            return defaultValue;
        }
    }

    // Save setting
    saveSetting(key, value) {
        try {
            localStorage.setItem(`monetization_${key}`, JSON.stringify(value));
        } catch (e) {
            console.error('Failed to save setting:', e);
        }
    }

    // Update earnings
    updateEarnings(earnings) {
        this.totalEarnings += earnings;
        this.saveSetting('totalEarnings', this.totalEarnings);
        
        const hour = new Date().getHours();
        if (!this.hourlyData[hour]) {
            this.hourlyData[hour] = 0;
        }
        this.hourlyData[hour] += earnings;
        this.saveHourlyData();
    }

    // Draw hourly chart
    drawHourlyChart(canvas) {
        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        const maxValue = Math.max(...this.hourlyData, 1);

        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = '#00ff00';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';

        const barWidth = width / 24;
        this.hourlyData.forEach((value, hour) => {
            const barHeight = (value / maxValue) * (height - 20);
            ctx.fillRect(hour * barWidth, height - barHeight - 10, barWidth - 2, barHeight);
            ctx.fillText(hour.toString(), hour * barWidth + barWidth / 2, height);
        });
    }

    // Initialize stats display
    initStatsDisplay() {
        // Stats display would be added to UI
    }
}

// ============================================
// CLASS: ShareManager
// ============================================
class ShareManager {
    // Generate share text
    generateShareText(earnings, score) {
        return monTr(
            `我在 Meme Office Escape 中赚取了 $${earnings.toFixed(2)}，得分 ${score}！快来挑战我吧！`,
            `I earned $${earnings.toFixed(2)} and scored ${score} in Meme Office Escape!`
        );
    }

    // Generate share image
    async generateShareImage(canvas, score, earnings) {
        return new Promise((resolve) => {
            const shareCanvas = document.createElement('canvas');
            shareCanvas.width = 800;
            shareCanvas.height = 600;
            const ctx = shareCanvas.getContext('2d');
            const scoreLabel = monTr('得分', 'Score');
            const earnLabel = monTr('收益', 'Earnings');

            // Background
            ctx.fillStyle = '#0f0f23';
            ctx.fillRect(0, 0, shareCanvas.width, shareCanvas.height);

            // Game screenshot
            ctx.drawImage(canvas, 50, 50, 700, 350);

            // Score and earnings overlay
            ctx.fillStyle = '#00ff00';
            ctx.font = 'bold 32px "Press Start 2P", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`${scoreLabel}: ${score}`, shareCanvas.width / 2, 450);
            ctx.fillText(`${earnLabel}: $${earnings.toFixed(2)}`, shareCanvas.width / 2, 500);
            ctx.fillText('Meme Office Escape', shareCanvas.width / 2, 550);

            shareCanvas.toBlob((blob) => {
                resolve(blob);
            });
        });
    }

    // Share to clipboard
    async shareToClipboard(text, imageBlob) {
        try {
            if (navigator.clipboard && window.ClipboardItem && imageBlob) {
                const item = new ClipboardItem({ 'image/png': imageBlob });
                await navigator.clipboard.write([item]);
                return true;
            } else if (navigator.clipboard) {
                await navigator.clipboard.writeText(text);
                return true;
            }
        } catch (e) {
            console.error('Share failed:', e);
        }
        return false;
    }

    // Share via Web Share API
    async shareViaAPI(text, imageBlob) {
        if (!navigator.share) return false;

        try {
            const files = imageBlob ? [new File([imageBlob], 'share.png', { type: 'image/png' })] : [];
            await navigator.share({
                title: 'Meme Office Escape',
                text: text,
                files: files
            });
            return true;
        } catch (e) {
            return false;
        }
    }
}

// ============================================
// CLASS: SocialProof
// ============================================
class SocialProof {
    constructor() {
        this.leaderboard = this.loadLeaderboard();
        this.globalEarnings = this.loadSetting('globalEarnings', 125000.50);
        this.updateSocialDisplay();
    }

    // Load leaderboard
    loadLeaderboard() {
        try {
            const data = localStorage.getItem('monetization_leaderboard');
            return data ? JSON.parse(data) : this.generateMockLeaderboard();
        } catch {
            return this.generateMockLeaderboard();
        }
    }

    // Generate mock leaderboard
    generateMockLeaderboard() {
        return [
            { name: '玩家A', earnings: 1250.50 },
            { name: '玩家B', earnings: 980.25 },
            { name: '玩家C', earnings: 750.00 },
            { name: '玩家D', earnings: 620.75 },
            { name: '玩家E', earnings: 500.00 }
        ];
    }

    // Update leaderboard
    updateLeaderboard(name, earnings) {
        this.leaderboard.push({ name, earnings });
        this.leaderboard.sort((a, b) => b.earnings - a.earnings);
        this.leaderboard = this.leaderboard.slice(0, 10);
        
        try {
            localStorage.setItem('monetization_leaderboard', JSON.stringify(this.leaderboard));
        } catch (e) {
            console.error('Failed to save leaderboard:', e);
        }
    }

    // Load setting
    loadSetting(key, defaultValue) {
        try {
            const value = localStorage.getItem(`monetization_${key}`);
            return value ? JSON.parse(value) : defaultValue;
        } catch {
            return defaultValue;
        }
    }

    // Update social display
    updateSocialDisplay() {
        const topEarner = this.leaderboard[0];
        if (topEarner) {
            // Update UI elements if they exist
            const topEarnerEl = document.getElementById('topEarner');
            if (topEarnerEl) {
                topEarnerEl.textContent = monTr(
                    `今日最高: ${topEarner.name} - $${topEarner.earnings.toFixed(2)}`,
                    `Top Earner: ${topEarner.name} - $${topEarner.earnings.toFixed(2)}`
                );
            }
        }

        const globalEarningsEl = document.getElementById('globalEarnings');
        if (globalEarningsEl) {
            globalEarningsEl.textContent = monTr(
                `全球总收益: $${this.globalEarnings.toFixed(2)}`,
                `Global Earnings: $${this.globalEarnings.toFixed(2)}`
            );
        }
    }
}

// ============================================
// CLASS: MonetizationManager (Main)
// ============================================
class MonetizationManager {
    constructor() {
        this.adManager = new AdManager();
        this.shopManager = new ShopManager();
        this.earningsStats = new EarningsStats();
        this.shareManager = new ShareManager();
        this.socialProof = new SocialProof();
        this.gameInstance = null;
        this.consecutiveDays = this.loadConsecutiveDays();
        this.lastUpgradePromptTime = 0;
        this.suppressPromptsThisRun = false; // 本局不再弹出升级/商店提示
        this.setupMonetizationPrompts();
    }

    // Link game instance
    linkGame(gameInstance) {
        this.gameInstance = gameInstance;
        this.adManager.linkGame(gameInstance);
        window.gameInstance = gameInstance; // For shop access
        // 重开一局时清空本局抑制
        if (this.gameInstance) {
            const originalStart = this.gameInstance.start.bind(this.gameInstance);
            this.gameInstance.start = (...args) => {
                this.suppressPromptsThisRun = false;
                return originalStart(...args);
            };
        }
    }

    // Handle game death
    onGameDeath() {
        // Show remove ads prompt after first death
        if (this.gameInstance && this.gameInstance.score === 0) {
            setTimeout(() => {
                this.showRemoveAdsPrompt();
            }, 1000);
        }

        // Show interstitial ad
        this.adManager.showInterstitial().then(() => {
            // Offer reward video for revive
            if (this.gameInstance) {
                setTimeout(() => {
                    this.adManager.showRewardVideo('revive').then((watched) => {
                        if (watched && this.gameInstance) {
                            this.gameInstance.restart();
                        }
                    });
                }, 500);
            }
        });
    }

    // Check earnings threshold prompts
    checkEarningsThreshold(earnings) {
        if (this.suppressPromptsThisRun) return;
        if (earnings >= MonetizationConfig.upgradePromptThreshold && this.canShowUpgradePrompt()) {
            this.showUpgradePrompt();
        }
    }

    canShowUpgradePrompt() {
        const now = Date.now();
        return now - this.lastUpgradePromptTime >= MonetizationConfig.upgradePromptCooldownMs;
    }

    // Show remove ads prompt
    showRemoveAdsPrompt() {
        if (this.adManager.adsRemoved) return;
        
        const confirmed = confirm(monTr(
            `移除所有广告仅需 $${MonetizationConfig.removeAdsPrice} 虚拟货币！\n\n（此为虚拟货币交易，仅用于演示）\n\n是否购买？`,
            `Remove all ads for $${MonetizationConfig.removeAdsPrice} virtual currency.\n\n(Demo-only virtual currency)\n\nPurchase now?`
        ));
        
        if (confirmed) {
            const virtualCurrency = this.gameInstance?.earnings || 0;
            if (virtualCurrency >= MonetizationConfig.removeAdsPrice) {
                this.adManager.removeAds();
            } else {
                alert(monTr(`虚拟货币不足！需要 $${MonetizationConfig.removeAdsPrice.toFixed(2)}`, `Not enough virtual currency! Need $${MonetizationConfig.removeAdsPrice.toFixed(2)}`));
            }
        }
    }

    // Show upgrade prompt
    showUpgradePrompt() {
        this.lastUpgradePromptTime = Date.now();
        const confirmed = confirm(monTr(
            `恭喜！您的收益已达到 $${MonetizationConfig.upgradePromptThreshold.toFixed(2)}！\n\n升级皮肤以获得更多收益加成！\n\n是否前往商店？`,
            `Congrats! Your earnings reached $${MonetizationConfig.upgradePromptThreshold.toFixed(2)}.\n\nUpgrade a skin for more earnings bonus.\n\nGo to shop?`
        ));
        
        if (confirmed) {
            document.getElementById('skinShopBtn')?.click();
        }
    }

    // Check consecutive login
    checkConsecutiveLogin() {
        const lastLogin = this.loadSetting('lastLogin', 0);
        const today = new Date().toDateString();
        const lastLoginDate = new Date(lastLogin).toDateString();

        if (lastLoginDate !== today) {
            if (lastLoginDate === new Date(Date.now() - 86400000).toDateString()) {
                this.consecutiveDays++;
            } else {
                this.consecutiveDays = 1;
            }
            this.saveSetting('lastLogin', Date.now());
            this.saveSetting('consecutiveDays', this.consecutiveDays);
            
            if (this.consecutiveDays > 1) {
                alert(monTr(`连续登录 ${this.consecutiveDays} 天！获得奖励！`, `Logged in ${this.consecutiveDays} days in a row! Reward granted!`));
            }
        }
    }

    // Load consecutive days
    loadConsecutiveDays() {
        return this.loadSetting('consecutiveDays', 0);
    }

    // Load setting
    loadSetting(key, defaultValue) {
        try {
            const value = localStorage.getItem(`monetization_${key}`);
            return value ? JSON.parse(value) : defaultValue;
        } catch {
            return defaultValue;
        }
    }

    // Save setting
    saveSetting(key, value) {
        try {
            localStorage.setItem(`monetization_${key}`, JSON.stringify(value));
        } catch (e) {
            console.error('Failed to save setting:', e);
        }
    }

    // Setup monetization prompts
    setupMonetizationPrompts() {
        // Check consecutive login on load
        this.checkConsecutiveLogin();
    }

    // 本局关闭提示
    setSuppressPrompts(flag) {
        this.suppressPromptsThisRun = flag;
    }

    // Get skin bonuses
    getSkinBonuses() {
        return this.shopManager.getSkinBonuses();
    }

    // Share earnings
    async shareEarnings(score, earnings) {
        const text = this.shareManager.generateShareText(earnings, score);
        const canvas = document.getElementById('gameCanvas');
        const imageBlob = await this.shareManager.generateShareImage(canvas, score, earnings);
        
        // Try Web Share API first
        if (!await this.shareManager.shareViaAPI(text, imageBlob)) {
            // Fallback to clipboard
            if (await this.shareManager.shareToClipboard(text, imageBlob)) {
                    alert(monTr('分享内容已复制到剪贴板！', 'Share content copied to clipboard!'));
            } else {
                    prompt(monTr('复制以下文本分享:', 'Copy text to share:'), text);
            }
        }
    }
}

// ============================================
// EXPORT
// ============================================
window.MonetizationManager = MonetizationManager;
window.MonetizationConfig = MonetizationConfig;


