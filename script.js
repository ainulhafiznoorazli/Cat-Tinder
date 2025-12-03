class PawsPreferences {
    constructor() {
        this.currentCatIndex = 0;
        this.totalCats = 15;
        this.likedCats = [];
        this.catIds = [];
        this.currentCat = null;
        
        this.catCard = document.getElementById('cat-card');
        this.catImage = document.getElementById('cat-image');
        this.loadingSpinner = document.getElementById('loading-spinner');
        this.progressFill = document.getElementById('progress-fill');
        this.progressText = document.getElementById('progress-text');
        this.likeBtn = document.getElementById('like-btn');
        this.dislikeBtn = document.getElementById('dislike-btn');
        this.mainScreen = document.getElementById('main-screen');
        this.resultsScreen = document.getElementById('results-screen');
        this.restartBtn = document.getElementById('restart-btn');
        this.likedCount = document.getElementById('liked-count');
        this.totalCount = document.getElementById('total-count');
        this.likedCatsGrid = document.getElementById('liked-cats-grid');
        this.emptyState = document.getElementById('empty-state');
        this.resultsTitle = document.getElementById('results-title');
        
        this.init();
    }
    
    async init() {
        await this.loadCatIds();
        this.loadNextCat();
        this.setupEventListeners();
        this.setupSwipeEvents();
    }
    
    async loadCatIds() {
        try {
            this.loadingSpinner.style.display = 'flex';
            this.loadingSpinner.innerHTML = '<i class="fas fa-paw fa-spin"></i> Loading cats...';
            
            const response = await fetch('https://cataas.com/api/cats?limit=30');
            
            if (!response.ok) {
                throw new Error(`API error: ${response.status}`);
            }
            
            const cats = await response.json();
            
            if (!cats || cats.length === 0) {
                throw new Error('No cats found from API');
            }
            
            this.catIds = cats.map(cat => cat._id).slice(0, this.totalCats);
            
        } catch (error) {
            console.error('Error loading cat IDs:', error);
            this.catIds = Array.from({length: this.totalCats}, (_, i) => `fallback-${i}-${Date.now()}`);
        }
    }
    
    setupEventListeners() {
        this.likeBtn.addEventListener('click', () => this.handleLike());
        this.dislikeBtn.addEventListener('click', () => this.handleDislike());
        this.restartBtn.addEventListener('click', () => this.restartApp());
        
        document.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight') this.handleLike();
            if (e.key === 'ArrowLeft') this.handleDislike();
            if (e.key === 'Enter' && this.mainScreen.classList.contains('active')) {
                this.handleLike();
            }
            if (e.key === 'Escape' && this.mainScreen.classList.contains('active')) {
                this.handleDislike();
            }
        });
    }
    
    setupSwipeEvents() {
        let startX, startY;
        let isSwiping = false;
        
        this.catCard.addEventListener('touchstart', (e) => {
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
            isSwiping = true;
            this.catCard.style.transition = 'none';
        });
        
        this.catCard.addEventListener('touchmove', (e) => {
            if (!isSwiping) return;
            
            const currentX = e.touches[0].clientX;
            const currentY = e.touches[0].clientY;
            const diffX = currentX - startX;
            const diffY = currentY - startY;
            
            if (Math.abs(diffX) > Math.abs(diffY)) {
                e.preventDefault();
                this.catCard.style.transform = `translateX(${diffX}px) rotate(${diffX * 0.1}deg)`;
                const swipeIndicator = diffX > 0 ? 
                    document.querySelector('.swipe-indicator.right') : 
                    document.querySelector('.swipe-indicator.left');
                document.querySelectorAll('.swipe-indicator').forEach(ind => ind.style.opacity = '0');
                swipeIndicator.style.opacity = Math.min(Math.abs(diffX) / 100, 0.9).toString();
            }
        });
        
        this.catCard.addEventListener('touchend', (e) => {
            if (!isSwiping) return;
            
            isSwiping = false;
            const endX = e.changedTouches[0].clientX;
            const diffX = endX - startX;
            
            this.catCard.style.transition = 'transform 0.3s ease';
            this.catCard.style.transform = '';
            document.querySelectorAll('.swipe-indicator').forEach(ind => ind.style.opacity = '0');
            
            if (Math.abs(diffX) > 100) {
                if (diffX > 0) {
                    this.handleLike();
                } else {
                    this.handleDislike();
                }
            }
        });
        
        let mouseDown = false;
        let mouseStartX;
        
        this.catCard.addEventListener('mousedown', (e) => {
            mouseDown = true;
            mouseStartX = e.clientX;
            this.catCard.style.transition = 'none';
        });
        
        document.addEventListener('mousemove', (e) => {
            if (!mouseDown) return;
            
            const diffX = e.clientX - mouseStartX;
            this.catCard.style.transform = `translateX(${diffX}px) rotate(${diffX * 0.1}deg)`;
            const swipeIndicator = diffX > 0 ? 
                document.querySelector('.swipe-indicator.right') : 
                document.querySelector('.swipe-indicator.left');
            document.querySelectorAll('.swipe-indicator').forEach(ind => ind.style.opacity = '0');
            swipeIndicator.style.opacity = Math.min(Math.abs(diffX) / 100, 0.9).toString();
        });
        
        document.addEventListener('mouseup', (e) => {
            if (!mouseDown) return;
            
            mouseDown = false;
            const diffX = e.clientX - mouseStartX;
            this.catCard.style.transition = 'transform 0.3s ease';
            this.catCard.style.transform = '';
            document.querySelectorAll('.swipe-indicator').forEach(ind => ind.style.opacity = '0');
            
            if (Math.abs(diffX) > 100) {
                if (diffX > 0) {
                    this.handleLike();
                } else {
                    this.handleDislike();
                }
            }
        });
    }
    
    async loadNextCat() {
        if (this.currentCatIndex >= this.totalCats) {
            this.showResults();
            return;
        }
        
        this.loadingSpinner.style.display = 'flex';
        this.loadingSpinner.innerHTML = '<i class="fas fa-paw fa-spin"></i>';
        this.catImage.style.opacity = '0.5';
        
        try {
            const catId = this.catIds[this.currentCatIndex];
            let catUrl;
            
            if (catId.startsWith('fallback-')) {
                catUrl = `https://cataas.com/cat?width=400&height=400&cache=${this.currentCatIndex}`;
            } else {
                catUrl = `https://cataas.com/cat/${catId}?width=400&height=400`;
            }
            
            const loaded = await this.preloadImage(catUrl);
            
            if (!loaded) {
                throw new Error('Failed to load cat image');
            }
            
            this.catImage.src = catUrl;
            this.catImage.onload = () => {
                this.loadingSpinner.style.display = 'none';
                this.catImage.style.opacity = '1';
            };
            
            this.currentCat = {
                id: catId,
                url: catUrl,
                index: this.currentCatIndex
            };
            
            this.updateProgress();
            
        } catch (error) {
            console.error('Error loading cat image:', error);
            const fallbackUrl = `https://cataas.com/cat?width=400&height=400&cache=fallback-${this.currentCatIndex}`;
            this.catImage.src = fallbackUrl;
            this.currentCat = {
                id: `error-fallback-${this.currentCatIndex}`,
                url: fallbackUrl,
                index: this.currentCatIndex
            };
            this.loadingSpinner.style.display = 'none';
            this.catImage.style.opacity = '1';
            this.updateProgress();
        }
    }
    
    preloadImage(url) {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve(true);
            img.onerror = () => resolve(false);
            img.src = url;
        });
    }
    
    updateProgress() {
        const progress = ((this.currentCatIndex) / this.totalCats) * 100;
        this.progressFill.style.width = `${progress}%`;
        this.progressText.textContent = `${this.currentCatIndex}/${this.totalCats}`;
    }
    
    handleLike() {
        if (this.currentCat) {
            const likedCat = {
                ...this.currentCat,
                likedAt: new Date().toISOString(),
                position: this.currentCatIndex + 1
            };
            this.likedCats.push(likedCat);
        }
        this.animateSwipe('right');
        this.currentCatIndex++;
        setTimeout(() => this.loadNextCat(), 300);
    }
    
    handleDislike() {
        this.animateSwipe('left');
        this.currentCatIndex++;
        setTimeout(() => this.loadNextCat(), 300);
    }
    
    animateSwipe(direction) {
        const translateX = direction === 'right' ? '200%' : '-200%';
        const rotate = direction === 'right' ? '30deg' : '-30deg';
        this.catCard.style.transition = 'transform 0.3s ease';
        this.catCard.style.transform = `translateX(${translateX}) rotate(${rotate})`;
        setTimeout(() => {
            this.catCard.style.transition = 'none';
            this.catCard.style.transform = '';
        }, 300);
    }
    
    showResults() {
        this.likedCount.textContent = this.likedCats.length;
        this.totalCount.textContent = this.totalCats;
        
        if (this.likedCats.length === 0) {
            this.resultsTitle.textContent = "No Cats Liked 😿";
        } else if (this.likedCats.length === this.totalCats) {
            this.resultsTitle.textContent = "You Love All Cats! 🎉";
        } else if (this.likedCats.length > this.totalCats / 2) {
            this.resultsTitle.textContent = "You're a Cat Lover! 😻";
        } else {
            this.resultsTitle.textContent = "You're Picky About Cats! 🧐";
        }
        
        this.likedCatsGrid.innerHTML = '';
        
        if (this.likedCats.length > 0) {
            this.emptyState.style.display = 'none';
            this.likedCats.forEach((cat, index) => {
                const catItem = document.createElement('div');
                catItem.className = 'liked-cat-item';
                catItem.setAttribute('data-cat-id', cat.id);
                
                const img = document.createElement('img');
                img.src = cat.url;
                img.alt = `Liked cat #${cat.position}`;
                img.loading = 'lazy';
                img.onerror = function() {
                    this.src = `https://cataas.com/cat?${cat.id}&width=200&height=200`;
                };
                
                const badge = document.createElement('div');
                badge.className = 'cat-badge';
                badge.textContent = `#${cat.position}`;
                badge.style.cssText = `
                    position: absolute;
                    top: 8px;
                    left: 8px;
                    background: rgba(255, 107, 107, 0.9);
                    color: white;
                    width: 24px;
                    height: 24px;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 12px;
                    font-weight: bold;
                `;
                
                catItem.appendChild(img);
                catItem.appendChild(badge);
                this.likedCatsGrid.appendChild(catItem);
            });
        } else {
            this.emptyState.style.display = 'block';
        }
        
        setTimeout(() => {
            this.mainScreen.classList.remove('active');
            this.resultsScreen.classList.add('active');
            this.resultsScreen.style.animation = 'fadeIn 0.5s ease';
        }, 100);
    }
    
    async restartApp() {
        this.currentCatIndex = 0;
        this.likedCats = [];
        this.currentCat = null;
        this.catImage.src = '';
        this.catImage.style.opacity = '0.5';
        this.loadingSpinner.style.display = 'flex';
        this.loadingSpinner.innerHTML = '<i class="fas fa-paw fa-spin"></i> Loading new cats...';
        this.progressFill.style.width = '0%';
        this.progressText.textContent = '0/15';
        this.likedCatsGrid.innerHTML = '';
        await this.loadCatIds();
        this.resultsScreen.classList.remove('active');
        this.mainScreen.classList.add('active');
        this.resultsScreen.style.animation = '';
        setTimeout(() => {
            this.loadNextCat();
        }, 300);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new PawsPreferences();
});

const style = document.createElement('style');
style.textContent = `
    @keyframes fadeIn {
        from {
            opacity: 0;
            transform: translateY(20px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
    
    .liked-cat-item {
        position: relative;
        border-radius: 10px;
        overflow: hidden;
        aspect-ratio: 1;
        box-shadow: 0 3px 10px rgba(0, 0, 0, 0.1);
        transition: transform 0.3s ease;
    }
    
    .liked-cat-item:hover {
        transform: scale(1.05);
        z-index: 1;
    }
    
    .liked-cat-item img {
        width: 100%;
        height: 100%;
        object-fit: cover;
    }
`;
document.head.appendChild(style);