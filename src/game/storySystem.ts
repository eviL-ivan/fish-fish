import {
  FishSkinId,
  SpeciesAbilityDef,
  StoryChapterHudState,
} from "./types";

export const SPECIES_ABILITIES: Record<SpeciesAbilityDef["id"], SpeciesAbilityDef> = {
  puffer_puff: {
    id: "puffer_puff",
    name: "Колючий Шар",
    desc: "Раздутие в 1.75× с шипами: рвёт крючки и отбрасывает врагов!",
    cooldown: 11,
    duration: 4.5,
    color: "#fbbf24",
  },
  abyss_flash: {
    id: "abyss_flash",
    name: "Вспышка Бездны",
    desc: "Биолюминесцентная волна: подсвечивает секреты и бьёт врагов рядом!",
    cooldown: 10,
    duration: 2.2,
    color: "#c084fc",
  },
  hyper_torpedo: {
    id: "hyper_torpedo",
    name: "Гипер-Торпеда",
    desc: "Сверхскоростной гидро-прорыв без траты выносливости на 3.5 сек!",
    cooldown: 12,
    duration: 3.5,
    color: "#38bdf8",
  },
  deep_vortex: {
    id: "deep_vortex",
    name: "Вихрь Глубин",
    desc: "Водный магнит 6 сек: притягивает жемчуг, бутылки и ресурсы дома!",
    cooldown: 13,
    duration: 6.0,
    color: "#34d399",
  },
  reef_call: {
    id: "reef_call",
    name: "Зов Рифа",
    desc: "Восстанавливает 100% сил, +25 HP в подземелье и ускоряет стаю!",
    cooldown: 11,
    duration: 4.0,
    color: "#fb7185",
  },
};

export function getSpeciesAbility(skin: FishSkinId): SpeciesAbilityDef {
  switch (skin) {
    case "puffer":
    case "royal_puffer":
    case "blobfish":
    case "stonefish":
      return SPECIES_ABILITIES.puffer_puff;
    case "angler":
    case "neon":
    case "seadragon":
    case "lionfish":
    case "electric_eel":
    case "moray_eel":
    case "neon_tetra":
    case "stingray_void":
    case "abyss_titan":
    case "leviathan_dragon":
    case "chimera_1000":
    case "crystal_ray":
    case "magma_eel":
      return SPECIES_ABILITIES.abyss_flash;
    case "hammerhead":
    case "swordfish":
    case "bluetang":
    case "great_white":
    case "orca":
    case "barracuda":
    case "tuna_bolt":
    case "sawfish":
    case "narwhal":
    case "manta_ray":
    case "flying_fish":
    case "pike_hunter":
    case "cyber_hammer":
    case "emerald_pike":
    case "arctic_char":
    case "golden_dorado":
      return SPECIES_ABILITIES.hyper_torpedo;
    case "catfish":
    case "emperor":
    case "whale_shark":
    case "sturgeon_king":
    case "beluga_fish":
    case "sunfish":
    case "sterlet_gold":
    case "miner_goby":
    case "forest_carp":
    case "pearl_barbel":
      return SPECIES_ABILITIES.deep_vortex;
    case "clownfish":
    case "mandarin":
    case "idol":
    case "jade_koi":
    default:
      return SPECIES_ABILITIES.reef_call;
  }
}

export interface StoryProgressSnapshot {
  chapterIndex: number; // 0..10
  pearlsEver: number;
  talkedVillageNpc: boolean;
  visitedSubmarineBay: boolean;
  bottlesFound: number;
  homeBuilt: boolean;
  sleptInHome: boolean;
  dungeonChestsOpenedEver: number;
  leviathanCrystalsFound: number;
  herbsGatheredEver: number;
  oresMinedEver: number;
  forgeCraftsEver: number;
  rareSalesEver: number;
  ownedRealEstateCount: number;
  hotelStaysEver: number;
  claimedClanChallengesCount: number;
  growthStage: number;
  maxDepthReached: number;
}

export interface StoryChapterEvaluation {
  hud: StoryChapterHudState;
  justCompletedChapterIndex: number | null;
  rewardPearls: number;
  rewardXp: number;
  completionTitle: string;
}

const CHAPTER_META = [
  {
    roman: "I",
    title: "Зов Рыбьей Деревушки",
    lore: "Добро пожаловать в Fish Fish Live! Собери 5 жемчужин в Лагуне и поболтай с жителями Рыбьей Деревушки.",
    rewardPearls: 18,
    rewardXp: 50,
  },
  {
    roman: "II",
    title: "Дары Изумрудного Леса",
    lore: "На юго-западе шумит Подводный Лес. Отправься туда и собери 3 пучка лесных водорослей или янтаря!",
    rewardPearls: 24,
    rewardXp: 65,
  },
  {
    roman: "III",
    title: "Золотая Жила и Кузница",
    lore: "В восточных шахтах добывают железную и золотую руду. Добудь 3 руды и выкуй первое улучшение в Кузнице!",
    rewardPearls: 32,
    rewardXp: 85,
  },
  {
    roman: "IV",
    title: "Рыбья Недвижимость",
    lore: "Продай редкие находки Скупщику в городе и приобрети свой первый объект рыбьей недвижимости!",
    rewardPearls: 40,
    rewardXp: 100,
  },
  {
    roman: "V",
    title: "Уютная Гавань и Отель",
    lore: "Построй собственный Подводный Дом у Деревушки или отдохни в Жемчужном Гранд-Отеле, чтобы набраться сил.",
    rewardPearls: 45,
    rewardXp: 115,
  },
  {
    roman: "VI",
    title: "След Жёлтой Субмарины",
    lore: "На юго-востоке покоится пропавшая субмарина. Осмотри Бухту Субмарины и найди 2 бутылки с записками.",
    rewardPearls: 45,
    rewardXp: 120,
  },
  {
    roman: "VII",
    title: "Испытание Подземелья",
    lore: "Древний портал у Деревушки ведёт в Подземелье Загадок. Победи стражей и открой сундук с сокровищами!",
    rewardPearls: 55,
    rewardXp: 140,
  },
  {
    roman: "VIII",
    title: "Слава Клана и Эволюция",
    lore: "Выполни хотя бы 1 Клановое Испытание и вырасти до 2-й стадии эволюции в окне Города и Кланов!",
    rewardPearls: 70,
    rewardXp: 175,
  },
  {
    roman: "IX",
    title: "Погружение на 1000 метров",
    lore: "В Северо-Западной Обсидиановой Шахте дно уходит на глубину 1000 метров! Спустись ниже 650м и найди мифрил.",
    rewardPearls: 95,
    rewardXp: 220,
  },
  {
    roman: "X",
    title: "Сердце Левиафана",
    lore: "Отправься через Атлас Мира в «Каньон Древнего Левиафана» и собери 5 призматических кристаллов!",
    rewardPearls: 150,
    rewardXp: 350,
  },
];

const TOTAL_CHAPTERS = CHAPTER_META.length;

export function evaluateStoryProgress(
  snap: StoryProgressSnapshot
): StoryChapterEvaluation {
  const idx = Math.max(0, Math.min(TOTAL_CHAPTERS, snap.chapterIndex));

  if (idx >= TOTAL_CHAPTERS) {
    return {
      hud: {
        chapterIndex: TOTAL_CHAPTERS,
        totalChapters: TOTAL_CHAPTERS,
        chapterRoman: "★",
        title: "Легенда Fish Fish Live",
        lore: "Ты прошёл все 10 глав, покорил глубину 1000м и стал легендой всех деревень и кланов океана!",
        objectiveText: "Вся сюжетная кампания пройдена — исследуй океан и строй империю!",
        progress: TOTAL_CHAPTERS,
        target: TOTAL_CHAPTERS,
        rewardPearls: 0,
        rewardXp: 0,
        completedCampaign: true,
        waypoint: null,
      },
      justCompletedChapterIndex: null,
      rewardPearls: 0,
      rewardXp: 0,
      completionTitle: "",
    };
  }

  const meta = CHAPTER_META[idx];
  let progress = 0;
  let target = 1;
  let objectiveText = "";
  let waypoint: StoryChapterHudState["waypoint"] = null;

  if (idx === 0) {
    const pCount = Math.min(5, snap.pearlsEver);
    progress = pCount + (snap.talkedVillageNpc ? 1 : 0);
    target = 6;
    objectiveText =
      pCount < 5
        ? `Собери жемчужины (${pCount}/5) и поговори с жителем Деревушки`
        : "Поговори с любым жителем в Рыбьей Деревушке";
    waypoint = {
      label: "Рыбья Деревушка",
      x: 42,
      z: 148,
      targetMap: "main_ocean",
      targetRegionId: "fish_village",
      color: "#fbbf24",
    };
  } else if (idx === 1) {
    progress = Math.min(3, snap.herbsGatheredEver);
    target = 3;
    objectiveText = `Собери лесные травы/янтарь в Изумрудном Лесу (${progress}/3)`;
    waypoint = {
      label: "Изумрудный Лес",
      x: -440,
      z: 440,
      targetMap: "main_ocean",
      targetRegionId: "emerald_forest",
      color: "#10b981",
    };
  } else if (idx === 2) {
    const oreCount = Math.min(3, snap.oresMinedEver);
    const forgeDone = snap.forgeCraftsEver >= 1 ? 1 : 0;
    progress = oreCount + forgeDone;
    target = 4;
    objectiveText =
      oreCount < 3
        ? `Добудь руду в Шахтах Золотой Жилы (${oreCount}/3) и загляни в Кузницу`
        : "Выкуй любой предмет в Кузнице (меню Город)";
    waypoint = {
      label: "Шахты Золотой Жилы",
      x: 460,
      z: 320,
      targetMap: "main_ocean",
      targetRegionId: "gold_mine_town",
      color: "#f59e0b",
    };
  } else if (idx === 3) {
    const sold = snap.rareSalesEver >= 1 ? 1 : 0;
    const owned = snap.ownedRealEstateCount >= 1 ? 1 : 0;
    progress = sold + owned;
    target = 2;
    objectiveText =
      sold === 0
        ? "Продай ресурс Скупщику редких вещей и купи 1 Недвижимость"
        : "Купи любой объект рыбьей недвижимости (вкладка Недвижимость)";
    waypoint = {
      label: "Скупщик и Агентство",
      x: 42,
      z: 148,
      targetMap: "main_ocean",
      targetRegionId: "fish_village",
      color: "#38bdf8",
    };
  } else if (idx === 4) {
    const builtOrHotel = snap.homeBuilt || snap.hotelStaysEver >= 1 ? 1 : 0;
    const rested = snap.sleptInHome || snap.hotelStaysEver >= 1 ? 1 : 0;
    progress = builtOrHotel + rested;
    target = 2;
    objectiveText =
      "Построй Подводный Дом (или отдохни в Гранд-Отеле Жемчужного Курорта)";
    waypoint = {
      label: "Жемчужный Курорт",
      x: -180,
      z: 620,
      targetMap: "main_ocean",
      targetRegionId: "pearl_resort",
      color: "#f472b6",
    };
  } else if (idx === 5) {
    const bCount = Math.min(2, snap.bottlesFound);
    progress = (snap.visitedSubmarineBay ? 1 : 0) + bCount;
    target = 3;
    objectiveText = !snap.visitedSubmarineBay
      ? "Посети Бухту Затонувшей Субмарины и найди 2 бутылки"
      : `Найди бутылки с записками (${bCount}/2)`;
    waypoint = {
      label: "Бухта Субмарины",
      x: 325,
      z: 270,
      targetMap: "main_ocean",
      targetRegionId: "submarine_bay",
      color: "#eab308",
    };
  } else if (idx === 6) {
    progress = Math.min(1, snap.dungeonChestsOpenedEver);
    target = 1;
    objectiveText = "Войди в портал Подземелья и открой сундук с сокровищами";
    waypoint = {
      label: "Портал Подземелья",
      x: 74,
      z: 152,
      targetMap: "main_ocean",
      targetRegionId: "fish_village",
      color: "#a855f7",
    };
  } else if (idx === 7) {
    const trialDone = snap.claimedClanChallengesCount >= 1 ? 1 : 0;
    const evoDone = snap.growthStage >= 2 ? 1 : 0;
    progress = trialDone + evoDone;
    target = 2;
    objectiveText =
      trialDone === 0
        ? "Выполни 1 Клановое Испытание и эволюционируй до 2-й стадии"
        : "Эволюционируй рыбу до 2-й стадии (вкладка Броня и Эволюция)";
    waypoint = {
      label: "Штаб Кланов",
      x: -760,
      z: 180,
      targetMap: "main_ocean",
      targetRegionId: "port_coral",
      color: "#fb923c",
    };
  } else if (idx === 8) {
    progress = Math.min(650, Math.floor(snap.maxDepthReached));
    target = 650;
    objectiveText = `Погрузись в Обсидиановую Бездну 1000м (рекорд: ${progress}/650м)`;
    waypoint = {
      label: "Обсидиановые Шахты 1000м",
      x: -820,
      z: -820,
      targetMap: "main_ocean",
      targetRegionId: "obsidian_mine_1000",
      color: "#818cf8",
    };
  } else {
    progress = Math.min(5, snap.leviathanCrystalsFound);
    target = 5;
    objectiveText = `Собери призматические кристаллы в Каньоне Левиафана (${progress}/5)`;
    waypoint = {
      label: "Каньон Левиафана",
      x: 0,
      z: -12,
      targetMap: "leviathan_canyon",
      color: "#c084fc",
    };
  }

  const completedNow = progress >= target;

  return {
    hud: {
      chapterIndex: idx,
      totalChapters: TOTAL_CHAPTERS,
      chapterRoman: meta.roman,
      title: meta.title,
      lore: meta.lore,
      objectiveText,
      progress,
      target,
      rewardPearls: meta.rewardPearls,
      rewardXp: meta.rewardXp,
      completedCampaign: false,
      waypoint,
    },
    justCompletedChapterIndex: completedNow ? idx : null,
    rewardPearls: completedNow ? meta.rewardPearls : 0,
    rewardXp: completedNow ? meta.rewardXp : 0,
    completionTitle: completedNow ? `Глава ${meta.roman}: ${meta.title}` : "",
  };
}
