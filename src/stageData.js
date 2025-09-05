// 스테이지 데이터 관리
class StageDataManager {
  constructor() {
    this.stages = {};
    this.currentStage = 1;
    this.maxUnlockedStage = 1;
    this.loadStageData();
    this.loadProgress();
  }

  loadStageData() {
    // CSV 데이터를 기반으로 스테이지 설정
    this.stages = {
      1: {
        stage: 1,
        difficulty: 'Easy',
        timeLimit: 180,
        targetMatches: 1,
        totalTrayCount: 2,
        trays3Slots: 2,
        trays1Slot: 0,
        itemVariety: 1,
        lockedTrays: false,
        frozenItems: false,
        mysteryItems: false,
        notes: '튜토리얼'
      },
      2: {
        stage: 2,
        difficulty: 'Normal',
        timeLimit: 180,
        targetMatches: 3,
        totalTrayCount: 3,
        trays3Slots: 3,
        trays1Slot: 0,
        itemVariety: 3,
        lockedTrays: false,
        frozenItems: false,
        mysteryItems: false,
        notes: ''
      },
      3: {
        stage: 3,
        difficulty: 'Normal',
        timeLimit: 180,
        targetMatches: 6,
        totalTrayCount: 6,
        trays3Slots: 6,
        trays1Slot: 0,
        itemVariety: 5,
        lockedTrays: false,
        frozenItems: false,
        mysteryItems: false,
        notes: ''
      },
      4: {
        stage: 4,
        difficulty: 'Normal',
        timeLimit: 180,
        targetMatches: 10,
        totalTrayCount: 8,
        trays3Slots: 8,
        trays1Slot: 0,
        itemVariety: 9,
        lockedTrays: false,
        frozenItems: false,
        mysteryItems: false,
        notes: ''
      },
      5: {
        stage: 5,
        difficulty: 'Normal',
        timeLimit: 180,
        targetMatches: 15,
        totalTrayCount: 9,
        trays3Slots: 9,
        trays1Slot: 0,
        itemVariety: 12,
        lockedTrays: false,
        frozenItems: false,
        mysteryItems: false,
        notes: ''
      },
      6: {
        stage: 6,
        difficulty: 'Normal',
        timeLimit: 180,
        targetMatches: 20,
        totalTrayCount: 9,
        trays3Slots: 9,
        trays1Slot: 0,
        itemVariety: 15,
        lockedTrays: false,
        frozenItems: false,
        mysteryItems: false,
        notes: ''
      }
    };
  }

  getStageConfig(stage) {
    return this.stages[stage] || this.stages[1];
  }

  getCurrentStage() {
    return this.currentStage;
  }

  setCurrentStage(stage) {
    if (stage <= this.maxUnlockedStage) {
      this.currentStage = stage;
      this.saveProgress();
      return true;
    }
    return false;
  }

  unlockNextStage() {
    const maxStage = Math.max(...Object.keys(this.stages).map(Number));
    if (this.currentStage < maxStage) {
      this.maxUnlockedStage = Math.max(this.maxUnlockedStage, this.currentStage + 1);
    }
    this.saveProgress();
  }

  onStageComplete(success) {
    if (success) {
      this.unlockNextStage();
      const maxStage = Math.max(...Object.keys(this.stages).map(Number));
      
      // 마지막 스테이지가 아니면 다음 스테이지로 이동
      if (this.currentStage < maxStage) {
        this.currentStage++;
      }
      // 마지막 스테이지면 현재 스테이지 유지 (반복)
    }
    // 실패 시에는 현재 스테이지 유지
    this.saveProgress();
  }

  getMaxStage() {
    return Math.max(...Object.keys(this.stages).map(Number));
  }

  getMaxUnlockedStage() {
    return this.maxUnlockedStage;
  }

  saveProgress() {
    const progress = {
      currentStage: this.currentStage,
      maxUnlockedStage: this.maxUnlockedStage
    };
    localStorage.setItem('bakery-stage-progress', JSON.stringify(progress));
  }

  loadProgress() {
    const saved = localStorage.getItem('bakery-stage-progress');
    if (saved) {
      try {
        const progress = JSON.parse(saved);
        this.currentStage = progress.currentStage || 1;
        this.maxUnlockedStage = progress.maxUnlockedStage || 1;
      } catch (e) {
        console.warn('스테이지 진행도 로드 실패:', e);
      }
    }
  }

  resetProgress() {
    this.currentStage = 1;
    this.maxUnlockedStage = 1;
    this.saveProgress();
  }
}

// 전역 스테이지 매니저
const stageManager = new StageDataManager();