/**
 * 코리요 캐릭터 stage 설정 (image 경로만 바꾸면 stage별 이미지 확장 가능)
 */
(function (global) {
  /** @type {{ min: number, max: number, label: string, description: string, image: string, icon: string }[]} */
  const CHARACTER_STAGES = [
    {
      min: 0,
      max: 20,
      label: "기업 정보 탐색",
      description: "기업의 기본 정보를 확인하고 있어요.",
      image: "/characters/koriyo.png",
      icon: "🔎",
    },
    {
      min: 20,
      max: 40,
      label: "수출 준비 점검",
      description: "제품과 수출 준비 상태를 점검하고 있어요.",
      image: "/characters/koriyo.png",
      icon: "📦",
    },
    {
      min: 40,
      max: 60,
      label: "시장 조사",
      description: "목표시장과 규제 정보를 확인하고 있어요.",
      image: "/characters/koriyo.png",
      icon: "🌏",
    },
    {
      min: 60,
      max: 80,
      label: "바이어 발굴 준비",
      description: "바이어 대응과 영업자료 준비도를 확인하고 있어요.",
      image: "/characters/koriyo.png",
      icon: "🤝",
    },
    {
      min: 80,
      max: 99,
      label: "무역 성공 임박",
      description: "수출 실행을 위한 마지막 준비 단계를 확인하고 있어요.",
      image: "/characters/koriyo.png",
      icon: "🚢",
    },
    {
      min: 100,
      max: 100,
      label: "수출 진단 완료",
      description: "기업 맞춤형 수출 진단 보고서를 만들 준비가 끝났어요.",
      image: "/characters/koriyo.png",
      icon: "🏁",
    },
  ];

  /**
   * @param {number} progressPercent
   * @returns {typeof CHARACTER_STAGES[0]}
   */
  function getCurrentStage(progressPercent) {
    const pct = Math.min(100, Math.max(0, Math.round(progressPercent)));
    if (pct >= 100) return CHARACTER_STAGES[CHARACTER_STAGES.length - 1];
    for (const stage of CHARACTER_STAGES) {
      if (pct >= stage.min && pct < stage.max) return stage;
    }
    return CHARACTER_STAGES[0];
  }

  global.CharacterStages = {
    CHARACTER_STAGES,
    getCurrentStage,
  };
})(typeof window !== "undefined" ? window : global);
