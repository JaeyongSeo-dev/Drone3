class BakeryMatchMaster {
  constructor() {
    // 이미지 파일 사용
    this.ITEM_IMAGES = [
      'icon_hamburger.png',
      'icon_sandwich.png',
      'icon_hot_coffee.png',
      'icon_ice_coffee.png',
      'icon_cola.png',
      'icon_soda.png',
      'icon_orange_juice.png',
      'icon_water.png',
      'icon_melon_soda.png',
      'icon_cream_cake.png',
      'icon_choco_cake.png',
      'icon_strawberry_cake.png',
      'icon_choco_cookie.png',
      'icon_choco_frappuccino.png',
      'icon_strawberry_frappuccino.png'
    ];
    
    // 이미지 또는 이모지 사용 (이미지 우선)
    this.useImages = true;
    this.BAKERY_ITEMS = this.useImages ? this.ITEM_IMAGES : ['🥐', '🍔', '🥪', '☕', '🧊', '🥤', '🧃', '💧', '🍰', '🎂', '🍫', '🍓', '🍈', '🥤', '🍪'];
    
    // 기본 설정 (스테이지별로 덮어씀)
    this.settings = {
      timeLimit: 120,
      totalMatches: 20,
      bakeryVariety: 5,
      trayCount: 9,
      comboWindow: 5
    };
    
    this.gameState = {
      trays: [],
      deck: [],
      matchesMade: 0,
      combo: 0,
      timeRemaining: 0,
      isPlaying: false,
      selectedItem: null,
      draggedItem: null,
      lastMatchTime: 0
    };
    
    this.timerId = null;
    this.comboTimerId = null;
  }
  
  init() {
    this.setupEventListeners();
    this.loadSettings();
    this.loadCurrentStage();
    this.resetGame();
  }

  loadCurrentStage() {
    const stageConfig = stageManager.getStageConfig(stageManager.getCurrentStage());
    this.applyStageConfig(stageConfig);
    this.updateStageDisplay();
  }

  applyStageConfig(stageConfig) {
    // CSV의 itemVariety 값이 너무 클 수 있으므로 조정
    const maxItems = this.BAKERY_ITEMS.length;
    const adjustedItemVariety = Math.min(stageConfig.itemVariety, maxItems);
    
    this.settings = {
      timeLimit: stageConfig.timeLimit,
      totalMatches: stageConfig.targetMatches,
      bakeryVariety: adjustedItemVariety,
      trayCount: stageConfig.totalTrayCount,
      comboWindow: 5, // 기본값 유지
      // 새로운 설정들
      trays3Slots: stageConfig.trays3Slots,
      trays1Slot: stageConfig.trays1Slot,
      lockedTrays: stageConfig.lockedTrays,
      frozenItems: stageConfig.frozenItems,
      mysteryItems: stageConfig.mysteryItems
    };
  }

  updateStageDisplay() {
    const currentStageElement = document.getElementById('current-stage');
    if (currentStageElement) {
      currentStageElement.textContent = stageManager.getCurrentStage();
    }
  }
  
  setupEventListeners() {
    document.getElementById('settings-btn').addEventListener('click', () => this.showSettings());
    document.getElementById('save-settings').addEventListener('click', () => this.saveSettings());
    document.getElementById('cancel-settings').addEventListener('click', () => this.hideSettings());
    
    // 스테이지 관련 이벤트 리스너
    document.getElementById('stage-btn').addEventListener('click', () => this.showStageSelect());
    document.getElementById('close-stage-modal').addEventListener('click', () => this.hideStageSelect());
    
    const sliders = document.querySelectorAll('.setting-item input[type="range"]');
    sliders.forEach(slider => {
      slider.addEventListener('input', (e) => {
        const valueSpan = document.getElementById(e.target.id + '-value');
        valueSpan.textContent = e.target.value;
      });
    });
    
    document.addEventListener('dragover', (e) => e.preventDefault());
    document.addEventListener('drop', (e) => e.preventDefault());
    
    // 모바일 터치 이벤트 최적화
    document.addEventListener('touchmove', (e) => {
      if (e.target.closest('.bakery-item')) {
        e.preventDefault();
      }
    }, { passive: false });
    
    // 화면 크기 변경 감지
    window.addEventListener('resize', () => {
      this.adjustForMobile();
    });
    
    this.adjustForMobile();
  }
  
  adjustForMobile() {
    const isMobile = window.innerWidth <= 768;
    const isSmallMobile = window.innerWidth <= 480;
    
    if (isMobile) {
      document.body.classList.add('mobile');
      if (isSmallMobile) {
        document.body.classList.add('small-mobile');
      }
    } else {
      document.body.classList.remove('mobile', 'small-mobile');
    }
  }
  
  loadSettings() {
    const saved = localStorage.getItem('bakery-settings');
    if (saved) {
      this.settings = JSON.parse(saved);
      this.updateSettingsUI();
    }
  }
  
  updateSettingsUI() {
    document.getElementById('time-limit').value = this.settings.timeLimit;
    document.getElementById('time-limit-value').textContent = this.settings.timeLimit;
    document.getElementById('total-matches').value = this.settings.totalMatches;
    document.getElementById('total-matches-value').textContent = this.settings.totalMatches;
    document.getElementById('bbq-variety').value = this.settings.bakeryVariety;
    document.getElementById('bbq-variety-value').textContent = this.settings.bakeryVariety;
    document.getElementById('grill-count').value = this.settings.trayCount;
    document.getElementById('grill-count-value').textContent = this.settings.trayCount;
    document.getElementById('combo-window').value = this.settings.comboWindow;
    document.getElementById('combo-window-value').textContent = this.settings.comboWindow;
  }
  
  showSettings() {
    document.getElementById('settings-modal').classList.remove('hidden');
  }
  
  hideSettings() {
    document.getElementById('settings-modal').classList.add('hidden');
  }

  showStageSelect() {
    this.renderStageGrid();
    document.getElementById('stage-modal').classList.remove('hidden');
  }

  hideStageSelect() {
    document.getElementById('stage-modal').classList.add('hidden');
  }

  renderStageGrid() {
    const stageGrid = document.getElementById('stage-grid');
    stageGrid.innerHTML = '';

    const maxStage = stageManager.getMaxStage();
    const currentStage = stageManager.getCurrentStage();
    const maxUnlockedStage = stageManager.getMaxUnlockedStage();

    for (let stage = 1; stage <= maxStage; stage++) {
      const stageItem = document.createElement('div');
      stageItem.className = 'stage-item';
      
      if (stage <= maxUnlockedStage) {
        if (stage === currentStage) {
          stageItem.className += ' current';
        } else {
          stageItem.className += ' unlocked';
        }
        stageItem.addEventListener('click', () => this.selectStage(stage));
      } else {
        stageItem.className += ' locked';
      }

      const stageConfig = stageManager.getStageConfig(stage);
      
      stageItem.innerHTML = `
        <div class="stage-number">Stage ${stage}</div>
        ${stage <= maxUnlockedStage ? 
          `<div class="stage-difficulty">${stageConfig.difficulty || 'Normal'}</div>` :
          `<div class="stage-lock">🔒</div>`
        }
      `;

      stageGrid.appendChild(stageItem);
    }
  }

  selectStage(stage) {
    if (stageManager.setCurrentStage(stage)) {
      this.loadCurrentStage();
      this.resetGame();
      this.hideStageSelect();
    }
  }
  
  saveSettings() {
    this.settings = {
      timeLimit: parseInt(document.getElementById('time-limit').value),
      totalMatches: parseInt(document.getElementById('total-matches').value),
      bakeryVariety: parseInt(document.getElementById('bbq-variety').value),
      trayCount: parseInt(document.getElementById('grill-count').value),
      comboWindow: parseInt(document.getElementById('combo-window').value)
    };
    
    localStorage.setItem('bakery-settings', JSON.stringify(this.settings));
    this.hideSettings();
    this.resetGame();
  }
  
  resetGame() {
    this.stopTimer();
    
    this.gameState = {
      trays: [],
      deck: [],
      matchesMade: 0,
      combo: 0,
      timeRemaining: this.settings.timeLimit,
      isPlaying: false,
      selectedItem: null,
      draggedItem: null,
      lastMatchTime: 0
    };
    
    this.initializeDeck();
    this.initializeTrays();
    this.renderBoard();
    this.updateUI();
  }
  
  initializeDeck() {
    // 방어 코드: 아이템 종류가 목표 매치 수보다 많으면 목표 매치 수만큼만 사용
    const maxItemVariety = Math.min(this.settings.bakeryVariety, this.settings.totalMatches);
    const items = this.BAKERY_ITEMS.slice(0, maxItemVariety);
    this.gameState.deck = [];
    
    // 필요한 아이템 수 계산
    // 목표 매치 수 × 3 = 총 필요한 아이템
    const totalItemsNeeded = this.settings.totalMatches * 3;
    
    // 각 종류별로 생성할 아이템 수 (3의 배수로 조정)
    const baseItemsPerType = Math.floor(totalItemsNeeded / items.length);
    const adjustedItemsPerType = Math.floor(baseItemsPerType / 3) * 3; // 3의 배수로 조정
    
    // 아이템 리스트 생성
    const allItems = [];
    let totalCreated = 0;
    
    items.forEach((item, index) => {
      // 각 종류별로 3의 배수개씩 생성
      let countForThisType = adjustedItemsPerType;
      
      // 마지막 종류는 나머지를 모두 담당 (3의 배수 유지)
      if (index === items.length - 1) {
        const remaining = totalItemsNeeded - totalCreated;
        countForThisType = Math.floor(remaining / 3) * 3;
      }
      
      for (let i = 0; i < countForThisType; i++) {
        allItems.push(item);
      }
      totalCreated += countForThisType;
    });
    
    // 부족한 수만큼 추가 (각 종류별로 3개씩)
    while (allItems.length < totalItemsNeeded) {
      items.forEach(item => {
        if (allItems.length < totalItemsNeeded) {
          for (let i = 0; i < 3; i++) {
            if (allItems.length < totalItemsNeeded) {
              allItems.push(item);
            }
          }
        }
      });
    }
    
    // 섞기
    this.gameState.deck = allItems.sort(() => Math.random() - 0.5);
    
    // 디버깅: 각 종류별 개수 확인
    const itemCounts = {};
    allItems.forEach(item => {
      itemCounts[item] = (itemCounts[item] || 0) + 1;
    });
    
    console.log(`게임에 필요한 아이템 ${allItems.length}개 생성 완료`);
    console.log('아이템별 개수:', itemCounts);
  }
  
  initializeTrays() {
    this.gameState.trays = [];
    
    // 모든 트레이 초기화
    for (let i = 0; i < this.settings.trayCount; i++) {
      this.gameState.trays.push({
        id: i,
        slots: [null, null, null],
        preview: [],
        previewPositions: []
      });
    }
    
    // 1단계: 모든 트레이에 최소 1개의 슬롯 아이템 보장
    this.gameState.trays.forEach(tray => {
      if (this.gameState.deck.length > 0) {
        const firstPos = Math.floor(Math.random() * 3); // 0, 1, 2 중 랜덤
        tray.slots[firstPos] = {
          item: this.gameState.deck.shift(),
          id: `${tray.id}-${firstPos}`
        };
      }
    });
    
    // 2단계: 남은 아이템들을 추가 배치
    this.gameState.trays.forEach(tray => {
      // 추가로 0~2개 더 배치할 수 있는지 확인
      const availablePositions = [0, 1, 2].filter(pos => !tray.slots[pos]);
      const maxAdditional = Math.min(availablePositions.length, 2); // 최대 2개 추가
      const additionalCount = Math.floor(Math.random() * (maxAdditional + 1)); // 0~maxAdditional개
      const selectedPositions = availablePositions.sort(() => Math.random() - 0.5).slice(0, additionalCount);
      
      selectedPositions.forEach(pos => {
        if (this.gameState.deck.length > 0) {
          tray.slots[pos] = {
            item: this.gameState.deck.shift(),
            id: `${tray.id}-${pos}`
          };
        }
      });
    });
    
    // 3단계: Preview 아이템 배치
    this.gameState.trays.forEach(tray => {
      // Preview에 1~3개 추가 (덱에 아이템이 있을 때만)
      const maxPreview = Math.min(3, this.gameState.deck.length);
      const previewCount = maxPreview > 0 ? Math.floor(Math.random() * maxPreview) + 1 : 0;
      
      for (let i = 0; i < previewCount && this.gameState.deck.length > 0; i++) {
        tray.preview.push(this.gameState.deck.shift());
      }
    });
    
    // 각 그릴의 preview 위치 설정 및 자동 매치 방지
    this.gameState.trays.forEach(tray => {
      // Preview 위치 설정
      if (tray.preview.length > 0) {
        tray.previewPositions = [0, 1, 2].sort(() => Math.random() - 0.5).slice(0, tray.preview.length);
      }
      
      // 슬롯의 자동 매치 방지
      const filledSlots = tray.slots.filter(s => s !== null);
      if (filledSlots.length === 3 && 
          filledSlots[0].item === filledSlots[1].item && 
          filledSlots[1].item === filledSlots[2].item) {
        
        // 아이템 종류가 1개뿐이면 슬롯 수를 줄여서 자동 매치 방지
        if (maxItemVariety === 1) {
          // 마지막 슬롯을 비우기
          const nonNullIndices = tray.slots.map((s, i) => s !== null ? i : -1).filter(i => i !== -1);
          const lastIndex = nonNullIndices[nonNullIndices.length - 1];
          const removedItem = tray.slots[lastIndex].item;
          tray.slots[lastIndex] = null;
          
          // 제거된 아이템을 덱에 다시 넣기
          this.gameState.deck.push(removedItem);
        } else {
          // 마지막 슬롯을 다른 아이템으로 교체
          const nonNullIndices = tray.slots.map((s, i) => s !== null ? i : -1).filter(i => i !== -1);
          const lastIndex = nonNullIndices[nonNullIndices.length - 1];
          
          // 다른 그릴에서 다른 아이템 찾기
          for (let otherTray of this.gameState.trays) {
            if (otherTray === tray) continue;
            
            for (let i = 0; i < 3; i++) {
              if (otherTray.slots[i] && otherTray.slots[i].item !== filledSlots[0].item) {
                // 아이템 교체
                const temp = tray.slots[lastIndex].item;
                tray.slots[lastIndex].item = otherTray.slots[i].item;
                otherTray.slots[i].item = temp;
                return; // 교체 완료하면 바로 종료
              }
            }
          }
        }
      }
      
      // Preview의 자동 매치 방지
      if (tray.preview.length === 3) {
        this.preventAutoMatch(tray.preview);
      }
    });
    
    console.log('그릴 초기화 완료:', this.gameState.trays.map(g => ({
      slots: g.slots.filter(s => s).length,
      preview: g.preview.length
    })));
  }
  
  renderBoard() {
    const board = document.getElementById('game-board');
    board.innerHTML = '';
    
    this.gameState.trays.forEach(tray => {
      const trayElement = this.createTrayElement(tray);
      board.appendChild(trayElement);
    });
  }
  
  createTrayElement(tray) {
    const trayDiv = document.createElement('div');
    trayDiv.className = 'tray';
    trayDiv.dataset.trayId = tray.id;
    
    const mainDiv = document.createElement('div');
    mainDiv.className = 'tray-main';
    
    tray.slots.forEach((slot, index) => {
      const slotDiv = document.createElement('div');
      slotDiv.className = 'slot' + (slot ? ' filled' : '');
      slotDiv.dataset.slotIndex = index;
      
      if (slot) {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'bakery-item';
        
        // 이미지 또는 이모지 표시
        if (this.useImages) {
          const img = document.createElement('img');
          img.src = `src/images/${slot.item}`;
          img.alt = slot.item;
          img.className = 'item-image';
          itemDiv.appendChild(img);
        } else {
          itemDiv.textContent = slot.item;
        }
        
        itemDiv.draggable = true;
        itemDiv.dataset.itemId = slot.id;
        itemDiv.dataset.itemType = slot.item;
        
        itemDiv.addEventListener('dragstart', (e) => this.handleDragStart(e, tray.id, index));
        itemDiv.addEventListener('dragend', (e) => this.handleDragEnd(e));
        itemDiv.addEventListener('click', (e) => this.handleItemClick(e, tray.id, index));
        
        // 모바일 터치 이벤트
        itemDiv.addEventListener('touchstart', (e) => this.handleTouchStart(e), { passive: true });
        itemDiv.addEventListener('touchend', (e) => this.handleTouchEnd(e, tray.id, index), { passive: false });
        
        slotDiv.appendChild(itemDiv);
      }
      
      slotDiv.addEventListener('dragover', (e) => this.handleDragOver(e));
      slotDiv.addEventListener('drop', (e) => this.handleDrop(e, tray.id, index));
      slotDiv.addEventListener('dragleave', (e) => this.handleDragLeave(e));
      slotDiv.addEventListener('click', () => this.handleSlotClick(tray.id, index));
      
      mainDiv.appendChild(slotDiv);
    });
    
    trayDiv.appendChild(mainDiv);
    
    // Preview 영역은 항상 표시
    const previewDiv = document.createElement('div');
    previewDiv.className = 'preview-area';
    
    const previewLabel = document.createElement('span');
    previewLabel.className = 'preview-label';
    previewLabel.textContent = 'Next:';
    previewDiv.appendChild(previewLabel);
    
    const previewItems = document.createElement('div');
    previewItems.className = 'preview-items';
    
    // 위치별 preview 표시 (3개 슬롯 표시)
    for (let pos = 0; pos < 3; pos++) {
      const slotDiv = document.createElement('div');
      slotDiv.className = 'preview-slot';
      
      // 이 위치에 올라올 아이템 찾기
      const itemIndex = tray.previewPositions ? tray.previewPositions.indexOf(pos) : -1;
      
      if (itemIndex !== -1 && tray.preview[itemIndex]) {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'preview-item';
        
        // 이미지 또는 이모지 표시
        if (this.useImages) {
          const img = document.createElement('img');
          img.src = `src/images/${tray.preview[itemIndex]}`;
          img.alt = tray.preview[itemIndex];
          img.className = 'preview-image';
          itemDiv.appendChild(img);
        } else {
          itemDiv.textContent = tray.preview[itemIndex];
        }
        
        slotDiv.appendChild(itemDiv);
      } else {
        // 빈 슬롯 표시
        slotDiv.classList.add('empty');
      }
      
      previewItems.appendChild(slotDiv);
    }
    
    previewDiv.appendChild(previewItems);
    trayDiv.appendChild(previewDiv);
    
    return trayDiv;
  }
  
  handleDragStart(e, trayId, slotIndex) {
    const tray = this.gameState.trays[trayId];
    const slot = tray.slots[slotIndex];
    
    if (!slot) return;
    
    this.gameState.draggedItem = {
      trayId,
      slotIndex,
      item: slot.item
    };
    
    e.target.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    
    if (!this.gameState.isPlaying) {
      this.startGame();
    }
  }
  
  handleDragEnd(e) {
    e.target.classList.remove('dragging');
    document.querySelectorAll('.slot').forEach(slot => {
      slot.classList.remove('droppable');
    });
    document.querySelectorAll('.tray').forEach(tray => {
      tray.classList.remove('highlight');
    });
    this.gameState.draggedItem = null;
  }
  
  handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    
    const slot = e.target.closest('.slot');
    const tray = e.target.closest('.tray');
    
    if (slot && !slot.querySelector('.bakery-item')) {
      slot.classList.add('droppable');
    }
    
    if (tray) {
      tray.classList.add('highlight');
    }
  }
  
  handleDragLeave(e) {
    const slot = e.target.closest('.slot');
    if (slot) {
      slot.classList.remove('droppable');
    }
  }
  
  handleDrop(e, trayId, slotIndex) {
    e.preventDefault();
    
    const targetTray = this.gameState.trays[trayId];
    const targetSlot = targetTray.slots[slotIndex];
    
    if (targetSlot || !this.gameState.draggedItem) return;
    
    const sourceTray = this.gameState.trays[this.gameState.draggedItem.trayId];
    
    targetTray.slots[slotIndex] = {
      item: this.gameState.draggedItem.item,
      id: `${trayId}-${slotIndex}`
    };
    
    sourceTray.slots[this.gameState.draggedItem.slotIndex] = null;
    
    // 먼저 빈 그릴을 즉시 채우기
    this.checkAndRefillEmptyTrays();
    this.checkForMatch(trayId);
    
    // checkAndRefillEmptyTrays에서 이미 렌더링했으면 스킵
    if (!this.gameState.trays.some(g => g.slots.every(s => !s) && g.preview.length > 0)) {
      this.renderBoard();
    }
    
    this.checkGameState();
  }
  
  handleTouchStart(e) {
    this.touchStartTime = Date.now();
    this.touchStartElement = e.target;
  }
  
  handleTouchEnd(e, trayId, slotIndex) {
    e.preventDefault();
    
    const touchDuration = Date.now() - this.touchStartTime;
    if (touchDuration < 200 && this.touchStartElement === e.target) {
      this.handleItemClick(e, trayId, slotIndex);
    }
  }
  
  handleItemClick(e, trayId, slotIndex) {
    e.stopPropagation();
    
    const tray = this.gameState.trays[trayId];
    const slot = tray.slots[slotIndex];
    
    if (!slot) return;
    
    if (!this.gameState.isPlaying) {
      this.startGame();
    }
    
    if (this.gameState.selectedItem) {
      const prevElement = document.querySelector(`[data-item-id="${this.gameState.selectedItem.id}"]`);
      if (prevElement) {
        prevElement.classList.remove('selected');
      }
    }
    
    this.gameState.selectedItem = {
      trayId,
      slotIndex,
      item: slot.item,
      id: slot.id
    };
    
    e.target.classList.add('selected');
  }
  
  handleSlotClick(trayId, slotIndex) {
    if (!this.gameState.selectedItem) return;
    
    const targetTray = this.gameState.trays[trayId];
    const targetSlot = targetTray.slots[slotIndex];
    
    if (targetSlot) return;
    
    const sourceTray = this.gameState.trays[this.gameState.selectedItem.trayId];
    
    targetTray.slots[slotIndex] = {
      item: this.gameState.selectedItem.item,
      id: `${trayId}-${slotIndex}`
    };
    
    sourceTray.slots[this.gameState.selectedItem.slotIndex] = null;
    
    this.gameState.selectedItem = null;
    
    // 먼저 빈 그릴을 즉시 채우기
    this.checkAndRefillEmptyTrays();
    this.checkForMatch(trayId);
    
    // checkAndRefillEmptyTrays에서 이미 렌더링했으면 스킵
    if (!this.gameState.trays.some(g => g.slots.every(s => !s) && g.preview.length > 0)) {
      this.renderBoard();
    }
    
    this.checkGameState();
  }
  
  checkForMatch(trayId) {
    const tray = this.gameState.trays[trayId];
    
    if (tray.slots.every(slot => slot && slot.item === tray.slots[0].item)) {
      this.handleMatch(trayId);
    }
  }
  
  preventAutoMatch(items) {
    // 3개 아이템이 모두 같은지 확인하고 방지
    if (items.length === 3 && items[0] && items[1] && items[2] &&
        items[0] === items[1] && items[1] === items[2]) {
      // deck에서 다른 아이템을 찾아서 교체
      const currentItem = items[2];
      
      // deck에서 다른 종류의 아이템 찾기
      const deckIndex = this.gameState.deck.findIndex(item => item !== currentItem);
      
      if (deckIndex !== -1) {
        // deck의 다른 아이템과 교체
        const temp = this.gameState.deck[deckIndex];
        this.gameState.deck[deckIndex] = items[2];
        items[2] = temp;
      }
      // deck에 다른 아이템이 없으면 그대로 둠 (게임 끝 무렵)
    }
    return items;
  }
  
  checkAndRefillEmptyTrays() {
    let needsRender = false;
    const refilledTrays = [];  // 실제로 리필된 그릴의 ID를 저장
    
    this.gameState.trays.forEach((tray, trayId) => {
      // 3개 슬롯이 모두 비어있는지 확인
      if (tray.slots.every(slot => !slot)) {
        // preview에 아이템이 있으면 슬롯으로 이동
        if (tray.preview.length > 0) {
          // Preview의 모든 아이템을 사용 (실제 개수만큼)
          const itemCount = tray.preview.length;
          
          // 미리 정해진 위치 사용
          const positions = tray.previewPositions || [0, 1, 2].slice(0, itemCount);
          
          // preview 아이템들 (모두 사용)
          const selectedItems = [...tray.preview];
          
          // 3개가 모두 같은 아이템이 되지 않도록 방지 (3개일 경우만)
          if (itemCount === 3) {
            this.preventAutoMatch(selectedItems);
          }
          
          // 선택된 위치에 아이템 배치
          positions.forEach((pos, idx) => {
            if (selectedItems[idx]) {
              tray.slots[pos] = {
                item: selectedItems[idx],
                id: `${trayId}-${pos}`
              };
            }
          });
          
          // preview를 비우고 새로운 아이템 1~3개 추가
          tray.preview = [];
          const newPreviewCount = Math.floor(Math.random() * 3) + 1;
          
          // 새 preview가 올라갈 위치 미리 결정
          tray.previewPositions = [0, 1, 2].sort(() => Math.random() - 0.5).slice(0, newPreviewCount);
          
          for (let i = 0; i < newPreviewCount; i++) {
            if (this.gameState.deck.length > 0) {
              tray.preview.push(this.gameState.deck.shift());
            }
            // Deck이 비었으면 더 이상 추가하지 않음
          }
          
          refilledTrays.push(trayId);  // 리필된 그릴 ID 저장
          needsRender = true;
        }
      }
    });
    
    // 변경사항이 있으면 한 번만 렌더링
    if (needsRender) {
      this.renderBoard();
      
      // 리필된 그릴의 아이템에만 애니메이션 적용
      requestAnimationFrame(() => {
        refilledTrays.forEach(trayId => {
          const trayElement = document.querySelector(`[data-tray-id="${trayId}"]`);
          if (trayElement) {
            const newItems = trayElement.querySelectorAll('.bakery-item');
            newItems.forEach(item => item.classList.add('appear-in'));
          }
        });
      });
    }
  }
  
  handleMatch(trayId) {
    const tray = this.gameState.trays[trayId];
    
    const trayElement = document.querySelector(`[data-tray-id="${trayId}"]`);
    const items = trayElement.querySelectorAll('.bakery-item');
    items.forEach(item => item.classList.add('match-out'));
    
    setTimeout(() => {
      // 슬롯을 비우기
      tray.slots = [null, null, null];
      
      // Preview의 모든 아이템을 사용
      const itemCount = tray.preview.length;
      
      // 미리 정해진 위치 사용
      const positions = tray.previewPositions || [0, 1, 2].slice(0, itemCount);
      
      // preview 아이템들 (모두 사용)
      const selectedItems = [...tray.preview];
      
      // 3개가 모두 같은 아이템이 되지 않도록 방지 (3개일 경우만)
      if (itemCount === 3) {
        this.preventAutoMatch(selectedItems);
      }
      
      // 선택된 위치에 아이템 배치
      positions.forEach((pos, idx) => {
        if (selectedItems[idx]) {
          tray.slots[pos] = {
            item: selectedItems[idx],
            id: `${trayId}-${pos}`
          };
        }
      });
      
      // preview를 비우고 새로운 아이템 1~3개 추가
      tray.preview = [];
      const newPreviewCount = Math.floor(Math.random() * 3) + 1;
      
      // 새 preview가 올라갈 위치 미리 결정
      tray.previewPositions = [0, 1, 2].sort(() => Math.random() - 0.5).slice(0, newPreviewCount);
      
      for (let i = 0; i < newPreviewCount; i++) {
        if (this.gameState.deck.length > 0) {
          tray.preview.push(this.gameState.deck.shift());
        }
        // Deck이 비었으면 더 이상 추가하지 않음
      }
      
      // 새 preview가 3개면 자동 매치 방지
      if (tray.preview.length === 3) {
        this.preventAutoMatch(tray.preview);
      }
      
      this.gameState.matchesMade++;
      
      const now = Date.now();
      if (now - this.gameState.lastMatchTime < this.settings.comboWindow * 1000) {
        this.gameState.combo++;
        this.showCombo();
      } else {
        this.gameState.combo = 1;
      }
      this.gameState.lastMatchTime = now;
      
      this.renderBoard();
      this.updateUI();
      
      const newItems = document.querySelector(`[data-tray-id="${trayId}"]`).querySelectorAll('.bakery-item');
      newItems.forEach(item => item.classList.add('appear-in'));
      
      if (this.gameState.matchesMade >= this.settings.totalMatches) {
        this.endGame(true);
      }
    }, 500);
  }
  
  showCombo() {
    if (this.gameState.combo > 1) {
      const popup = document.getElementById('combo-popup');
      popup.textContent = `x${this.gameState.combo} COMBO!`;
      popup.classList.remove('hidden');
      
      clearTimeout(this.comboTimerId);
      this.comboTimerId = setTimeout(() => {
        popup.classList.add('hidden');
      }, 2000);
    }
  }
  
  checkGameState() {
    const emptySlots = this.gameState.trays.reduce((count, tray) => {
      return count + tray.slots.filter(slot => !slot).length;
    }, 0);
    
    // 빈 슬롯이 적을 때 교착상태 확인
    if (emptySlots <= 3) {
      // 현재 보드의 모든 아이템 개수 확인
      const itemCounts = {};
      this.gameState.trays.forEach(tray => {
        tray.slots.forEach(slot => {
          if (slot) {
            itemCounts[slot.item] = (itemCounts[slot.item] || 0) + 1;
          }
        });
        // Preview 아이템도 포함
        tray.preview.forEach(item => {
          itemCounts[item] = (itemCounts[item] || 0) + 1;
        });
      });
      
      // 덱의 아이템도 포함
      this.gameState.deck.forEach(item => {
        itemCounts[item] = (itemCounts[item] || 0) + 1;
      });
      
      // 3개 이상 매치 가능한 아이템이 있는지 확인
      const canMatch = Object.values(itemCounts).some(count => count >= 3);
      
      // 추가 검증: 실제로 매치를 만들 수 있는지 확인
      if (!canMatch || !this.canMakeAnyMove()) {
        this.endGame(false, 'deadlock');
      }
    }
  }

  canMakeAnyMove() {
    // 빈 슬롯이 있으면 항상 이동 가능
    const emptySlots = this.gameState.trays.reduce((count, tray) => {
      return count + tray.slots.filter(slot => !slot).length;
    }, 0);
    
    if (emptySlots > 0) return true;
    
    // 빈 슬롯이 없으면 매치 가능한 트레이가 있는지 확인
    return this.gameState.trays.some(tray => {
      const filledSlots = tray.slots.filter(s => s !== null);
      if (filledSlots.length === 3) {
        // 3개가 모두 같은 아이템인지 확인
        return filledSlots[0].item === filledSlots[1].item && filledSlots[1].item === filledSlots[2].item;
      }
      return false;
    });
  }
  
  startGame() {
    if (this.gameState.isPlaying) return;
    
    this.gameState.isPlaying = true;
    this.gameState.timeRemaining = this.settings.timeLimit;
    
    this.timerId = setInterval(() => {
      this.gameState.timeRemaining--;
      this.updateTimer();
      
      if (this.gameState.timeRemaining <= 0) {
        this.endGame(false, 'timeout');
      }
    }, 1000);
  }
  
  stopTimer() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }
  
  updateTimer() {
    const minutes = Math.floor(this.gameState.timeRemaining / 60);
    const seconds = this.gameState.timeRemaining % 60;
    const display = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    
    const timerElement = document.getElementById('timer');
    timerElement.textContent = display;
    
    if (this.gameState.timeRemaining <= 10) {
      timerElement.classList.add('warning');
    } else {
      timerElement.classList.remove('warning');
    }
  }
  
  updateUI() {
    const progressFill = document.getElementById('progress-fill');
    const progressText = document.getElementById('progress-text');
    
    const percentage = (this.gameState.matchesMade / this.settings.totalMatches) * 100;
    progressFill.style.width = `${percentage}%`;
    progressText.textContent = `${this.gameState.matchesMade} / ${this.settings.totalMatches}`;
    
    this.updateTimer();
  }
  
  nextStageOrRestart() {
    // onStageComplete에서 이미 스테이지가 증가했으므로 현재 스테이지 설정 로드
    this.loadCurrentStage();
    this.resetGame();
    document.getElementById('modal-overlay').classList.add('hidden');
  }

  endGame(won, reason = '') {
    this.stopTimer();
    this.gameState.isPlaying = false;
    
    // 스테이지 진행도 업데이트 전에 현재 스테이지 번호 저장
    const completedStage = stageManager.getCurrentStage();
    const maxStage = stageManager.getMaxStage();
    
    // 스테이지 진행도 업데이트
    stageManager.onStageComplete(won);
    
    const modal = document.getElementById('modal-overlay');
    const content = document.getElementById('modal-content');
    
    let html = '';
    
    if (won) {
      const isLastStage = completedStage >= maxStage;
      html = `
        <div class="modal-icon">🏆</div>
        <h2>Stage ${completedStage} 클리어!</h2>
        <div class="modal-message">${isLastStage ? '모든 스테이지를 완료했습니다!' : '다음 스테이지가 해금되었습니다!'}</div>
        <div class="modal-score">최종 점수: ${this.gameState.matchesMade} 매치</div>
        <div class="modal-score">최고 콤보: x${this.gameState.combo}</div>
      `;
    } else if (reason === 'timeout') {
      html = `
        <div class="modal-icon">⏰</div>
        <h2>시간 초과!</h2>
        <div class="modal-message">시간이 다 되었습니다</div>
        <div class="modal-score">완료한 매치: ${this.gameState.matchesMade} / ${this.settings.totalMatches}</div>
      `;
    } else {
      html = `
        <div class="modal-icon">😢</div>
        <h2>게임 오버</h2>
        <div class="modal-message">더 이상 움직일 수 없습니다</div>
        <div class="modal-score">완료한 매치: ${this.gameState.matchesMade} / ${this.settings.totalMatches}</div>
      `;
    }
    
    html += `
      <div class="modal-buttons">
        <button class="btn btn-primary" onclick="game.nextStageOrRestart();">${won && completedStage < maxStage ? '다음 스테이지' : '다시 시작'}</button>
      </div>
    `;
    
    content.innerHTML = html;
    modal.classList.remove('hidden');
  }
}

const game = new BakeryMatchMaster();
document.addEventListener('DOMContentLoaded', () => {
  game.init();
});