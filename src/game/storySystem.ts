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
      return SPECIES_ABILITIES.hyper_torpedo;
    case "catfish":
    case "emperor":
    case "whale_shark":
    case "sturgeon_king":
    case "beluga_fish":
    case "sunfish":
    case "sterlet_gold":
      return SPECIES_ABILITIES.deep_vortex;
    case "clownfish":
    case "mandarin":
    case "idol":
    default:
      return SPECIES_ABILITIES.reef_call;
  }
}

export interface StoryProgressSnapshot {
  chapterIndex: number; // 0..5
  pearlsEver: number;
  talkedVillageNpc: boolean;
  visitedSubmarineBay: boolean;
  bottlesFound: number;
  homeBuilt: boolean;
  sleptInHome: boolean;
  dungeonChestsOpenedEver: number;
  leviathanCrystalsFound: number;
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
    title: "Зов Лагуны",
    lore: "Старожилы Рыбьей Деревушки ищут смелую рыбку — собери 5 жемчужин и загляни на Ярмарку.",
    rewardPearls: 15,
    rewardXp: 45,
  },
  {
    roman: "II",
    title: "След Жёлтой Субмарины",
    lore: "На юго-востоке лежит пропавшая подлодка. Осмотри Бухту Субмарины и найди 2 бутылки с записками.",
    rewardPearls: 25,
    rewardXp: 65,
  },
  {
    roman: "III",
    title: "Уютная Гавань",
    lore: "Настоящему исследователю нужен свой угол: построй Подводный Дом и выспись в кровати-ракушке.",
    rewardPearls: 35,
    rewardXp: 85,
  },
  {
    roman: "IV",
    title: "Испытание Загадок",
    lore: "Древний портал у Деревушки ведёт в Подземелье Загадок. Победи стражей и открой сундук с сокровищами!",
    rewardPearls: 45,
    rewardXp: 110,
  },
  {
    roman: "V",
    title: "Сердце Левиафана",
    lore: "Отправься через Атлас Мира в экспедицию «Каньон Древнего Левиафана» и собери 5 призматических кристаллов!",
    rewardPearls: 100,
    rewardXp: 220,
  },
];

export function evaluateStoryProgress(
  snap: StoryProgressSnapshot
): StoryChapterEvaluation {
  const idx = Math.max(0, Math.min(5, snap.chapterIndex));

  if (idx >= 5) {
    return {
      hud: {
        chapterIndex: 5,
        totalChapters: 5,
        chapterRoman: "★",
        title: "Хранитель Океана",
        lore: "Ты пробудил Сердце Левиафана и стал легендой всех трёх карт! Исследуй глубины свободно.",
        objectiveText: "Сюжетная кампания завершена — открыта аура Чемпиона!",
        progress: 5,
        target: 5,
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
  } else if (idx === 2) {
    progress = (snap.homeBuilt ? 1 : 0) + (snap.sleptInHome ? 1 : 0);
    target = 2;
    objectiveText = !snap.homeBuilt
      ? "Собери ресурсы и построй Подводный Дом у Деревушки"
      : "Зайди в свой Подводный Дом и поспи в ракушке";
    waypoint = {
      label: "Твой Дом",
      x: -18,
      z: 88,
      targetMap: "main_ocean",
      targetRegionId: "fish_village",
      color: "#34d399",
    };
  } else if (idx === 3) {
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
      totalChapters: 5,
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
