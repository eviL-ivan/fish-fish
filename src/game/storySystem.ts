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
  chapterIndex: number; // 0..15
  pearlsEver: number;
  talkedVillageNpc: boolean;
  maxFlockEver: number;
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
  ownedVehiclesCount: number;
  tournamentOrGuildWins: number;
  kingdomOwned: boolean;
  breachJumpsEver: number;
}

export interface StoryChapterEvaluation {
  hud: StoryChapterHudState;
  justCompletedChapterIndex: number | null;
  rewardPearls: number;
  rewardXp: number;
  completionTitle: string;
}

export interface StoryChapterMeta {
  roman: string;
  title: string;
  speakerName: string;
  speakerRole: string;
  speakerColor: string;
  dialogue: string;
  lore: string;
  rewardPearls: number;
  rewardXp: number;
}

export const STORY_CHAPTER_META: StoryChapterMeta[] = [
  {
    roman: "I",
    title: "Зов Рыбьей Деревушки",
    speakerName: "Сом-Старейшина Борис",
    speakerRole: "Мудрец Лагуны",
    speakerColor: "#fbbf24",
    dialogue: "«Просыпайся, малёк! Наш океан огромен: на юге шумят ярмарки, в глубине дремлют шахты 1000м. Собери 5 жемчужин и загляни в Рыбью Деревушку!»",
    lore: "Начало пути в Fish Fish Live: знакомство с Лагуной и жителями Рыбьей Деревушки.",
    rewardPearls: 18,
    rewardXp: 50,
  },
  {
    roman: "II",
    title: "Первый Косяк Друзей",
    speakerName: "Дельфин-Разведчик Рик",
    speakerRole: "Наставник стаи",
    speakerColor: "#38bdf8",
    dialogue: "«В открытом океане легче плавать командой! Подплывай к рыбкам поближе или зови их клавишей [G] — собери стаю хотя бы из 4 друзей!»",
    lore: "Освоение механики стаи: дружные рыбки всегда прикроют тебя в путешествии.",
    rewardPearls: 22,
    rewardXp: 60,
  },
  {
    roman: "III",
    title: "Дары Изумрудного Леса",
    speakerName: "Черепаха Луна",
    speakerRole: "Хранительница Леса",
    speakerColor: "#10b981",
    dialogue: "«На юго-западе раскинулся наш Изумрудный Лес. Среди подводных крон растут целебные водоросли и янтарь — собери 3 дара леса!»",
    lore: "Путешествие в подводные леса и сбор редких природных ресурсов.",
    rewardPearls: 26,
    rewardXp: 70,
  },
  {
    roman: "IV",
    title: "Золотая Жила и Кузница",
    speakerName: "Краб-Кузнец Молот",
    speakerRole: "Мастер Шахт",
    speakerColor: "#f59e0b",
    dialogue: "«Слышишь звон кирок? В восточном городке «Золотая Жила» полным-полно железа и золота! Добудь 3 руды и выкуй свой первый инструмент в Кузнице!»",
    lore: "Добыча руды в шахтах и первое кузнечное ремесло.",
    rewardPearls: 34,
    rewardXp: 85,
  },
  {
    roman: "V",
    title: "Ключи от Автопарка",
    speakerName: "Осьминог-Механик Турбо",
    speakerRole: "Инженер верфи",
    speakerColor: "#f43f5e",
    dialogue: "«На одних плавниках 3.6 километра океана быстро не объедешь! Зайди в «Город → Автопарк» и обзаведись первым транспортом — Рыбомобилем или Батискафом!»",
    lore: "Покупка первого 3D-транспорта открывает новые скорости, пушки и глубокие шахты.",
    rewardPearls: 38,
    rewardXp: 95,
  },
  {
    roman: "VI",
    title: "Рыбья Недвижимость",
    speakerName: "Скат-Риелтор Жан",
    speakerRole: "Брокер Лагуны",
    speakerColor: "#22d3ee",
    dialogue: "«Умная рыба живёт на пассивный доход! Продай находки Скупщику редких вещей и купи свой первый коттедж или виллу в разделе Недвижимость!»",
    lore: "Первая сделка со Скупщиком и покупка собственной недвижимости с доходом.",
    rewardPearls: 42,
    rewardXp: 105,
  },
  {
    roman: "VII",
    title: "Уютная Гавань и Гранд-Отель",
    speakerName: "Хозяйка Отеля Жемчужина",
    speakerRole: "Управляющая Курорта",
    speakerColor: "#f472b6",
    dialogue: "«Настоящему герою нужен отдых! Построй собственный Подводный Дом у Деревушки или загляни в наш Жемчужный Гранд-Отель на южном курорте.»",
    lore: "Строительство уютного дома или отдых в курортном Гранд-Отеле.",
    rewardPearls: 45,
    rewardXp: 115,
  },
  {
    roman: "VIII",
    title: "След Жёлтой Субмарины",
    speakerName: "Капитан Кальмар-Корсар",
    speakerRole: "Старый мореход",
    speakerColor: "#eab308",
    dialogue: "«На юго-востоке лежит пропавшая субмарина исследователей. Найди Бухту Субмарины и отыщи 2 запечатанные бутылки с тайными картами!»",
    lore: "Расследование тайны затонувшей субмарины и чтение древних посланий.",
    rewardPearls: 48,
    rewardXp: 125,
  },
  {
    roman: "IX",
    title: "Испытание Подземелья",
    speakerName: "Страж Портала Сирена",
    speakerRole: "Хранитель руин",
    speakerColor: "#a855f7",
    dialogue: "«За фиолетовым порталом у Деревушки прячется Затонувшее Подземелье. Разгадай загадки, победи стражей и открой сокровищницу!»",
    lore: "Прохождение подземелья, сражение со стражами и первый сундук сокровищ.",
    rewardPearls: 58,
    rewardXp: 145,
  },
  {
    roman: "X",
    title: "Слава Клана и Эволюция",
    speakerName: "Командир Акула-Ветеран",
    speakerRole: "Глава Совета Кланов",
    speakerColor: "#fb923c",
    dialogue: "«Пора заявить о себе! Пройди любое Клановое Испытание и вырасти до 2-й стадии эволюции — пусть весь риф уважает твой размер и силу!»",
    lore: "Укрепление авторитета в кланах и эволюция роста рыбы.",
    rewardPearls: 68,
    rewardXp: 170,
  },
  {
    roman: "XI",
    title: "Арена Чемпионов",
    speakerName: "Ведущий Турниров Марлин",
    speakerRole: "Судья Кубка Рифа",
    speakerColor: "#38bdf8",
    dialogue: "«Толпа ждёт зрелищ! Победи в любом океанском Турнире или выиграй Битву Кланов — докажи, что ты лучший боец и гонщик!»",
    lore: "Первая громкая победа в турнирах или клановых войнах.",
    rewardPearls: 75,
    rewardXp: 190,
  },
  {
    roman: "XII",
    title: "Погружение на 1000 метров",
    speakerName: "Геолог-Химера Нокс",
    speakerRole: "Исследователь Бездны",
    speakerColor: "#818cf8",
    dialogue: "«На северо-западе дно проваливается на целый километр — в Обсидиановые Шахты 1000м! Бери Батискаф или мощный свет и опустись ниже 650м!»",
    lore: "Экспедиция в километровый провал ради древнего мифрила.",
    rewardPearls: 95,
    rewardXp: 230,
  },
  {
    roman: "XIII",
    title: "Трон и Империя Океана",
    speakerName: "Королевский Герольд Омар",
    speakerRole: "Канцлер Замка",
    speakerColor: "#facc15",
    dialogue: "«Золотой Замок ждёт достойного правителя! Основай своё Королевство (или владей 3 объектами недвижимости), чтобы стать магнатом морей!»",
    lore: "Основание собственного Королевства или крупной империи недвижимости.",
    rewardPearls: 110,
    rewardXp: 260,
  },
  {
    roman: "XIV",
    title: "Повелитель Неба и Волн",
    speakerName: "Пилот Летучая Рыба Скай",
    speakerRole: "Ас облачных трасс",
    speakerColor: "#ec4899",
    dialogue: "«Океан тесен для легенды! Выпрыгни над волнами 3 раза (или взлети на Вертолёте/Самолёте) и эволюционируй до 3-й стадии!»",
    lore: "Покорение воздушного пространства над океаном и 3-я стадия эволюции.",
    rewardPearls: 125,
    rewardXp: 300,
  },
  {
    roman: "XV",
    title: "Сердце Левиафана (Финал)",
    speakerName: "Древний Дух Левиафана",
    speakerRole: "Хранитель всех глубин",
    speakerColor: "#c084fc",
    dialogue: "«Последнее испытание, герой! Открой Атлас Мира, отправься в Каньон Древнего Левиафана и собери 5 призматических кристаллов, чтобы пробудить Сердце Океана!»",
    lore: "Гранд-финал сюжетной кампании Fish Fish Live в Каньоне Левиафана.",
    rewardPearls: 200,
    rewardXp: 500,
  },
];

const TOTAL_CHAPTERS = STORY_CHAPTER_META.length;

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
        speakerName: "Древний Дух Левиафана",
        speakerRole: "Хранитель всех глубин",
        speakerColor: "#fde047",
        dialogue: "«Ты прошёл все 15 глав, покорил 1000-метровую бездну и объединил океан! Твоё имя навсегда вписано в Хроники Рифа!»",
        lore: "Все 15 глав пройдены — наслаждайся свободной игрой, автопарком и империей!",
        objectiveText: "Сюжетная кампания завершена на 100%!",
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

  const meta = STORY_CHAPTER_META[idx];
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
    progress = Math.min(4, snap.maxFlockEver);
    target = 4;
    objectiveText = `Собери стаю друзей рядом с собой (${progress}/4 рыбок)`;
    waypoint = {
      label: "Коралловая Лагуна",
      x: -108,
      z: 44,
      targetMap: "main_ocean",
      targetRegionId: "lagoon",
      color: "#38bdf8",
    };
  } else if (idx === 2) {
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
  } else if (idx === 3) {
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
  } else if (idx === 4) {
    progress = Math.min(1, snap.ownedVehiclesCount);
    target = 1;
    objectiveText = "Купи любой 3D-транспорт в «Город → Автопарк (10)»";
    waypoint = {
      label: "Верфь и Автопарк",
      x: 42,
      z: 148,
      targetMap: "main_ocean",
      targetRegionId: "fish_village",
      color: "#f43f5e",
    };
  } else if (idx === 5) {
    const sold = snap.rareSalesEver >= 1 ? 1 : 0;
    const owned = snap.ownedRealEstateCount >= 1 ? 1 : 0;
    progress = sold + owned;
    target = 2;
    objectiveText =
      sold === 0
        ? "Продай ресурс Скупщику и купи 1 Недвижимость (меню Город)"
        : "Купи любой объект рыбьей недвижимости (вкладка Недвижимость)";
    waypoint = {
      label: "Скупщик и Агентство",
      x: 10,
      z: 176,
      targetMap: "main_ocean",
      targetRegionId: "fish_village",
      color: "#22d3ee",
    };
  } else if (idx === 6) {
    const builtOrHotel = snap.homeBuilt || snap.hotelStaysEver >= 1 ? 1 : 0;
    const rested = snap.sleptInHome || snap.hotelStaysEver >= 1 ? 1 : 0;
    progress = builtOrHotel + rested;
    target = 2;
    objectiveText =
      "Построй Подводный Дом или сними номер в Отеле Жемчужного Курорта";
    waypoint = {
      label: "Жемчужный Курорт",
      x: -180,
      z: 620,
      targetMap: "main_ocean",
      targetRegionId: "pearl_resort",
      color: "#f472b6",
    };
  } else if (idx === 7) {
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
  } else if (idx === 8) {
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
  } else if (idx === 9) {
    const trialDone = snap.claimedClanChallengesCount >= 1 ? 1 : 0;
    const evoDone = snap.growthStage >= 2 ? 1 : 0;
    progress = trialDone + evoDone;
    target = 2;
    objectiveText =
      trialDone === 0
        ? "Выполни 1 Клановое Испытание и эволюционируй до 2-й стадии"
        : "Эволюционируй рыбу до 2-й стадии (вкладка Эволюция и Броня)";
    waypoint = {
      label: "Порт-Коралл (Штаб Кланов)",
      x: -760,
      z: 180,
      targetMap: "main_ocean",
      targetRegionId: "port_coral",
      color: "#fb923c",
    };
  } else if (idx === 10) {
    progress = Math.min(1, snap.tournamentOrGuildWins);
    target = 1;
    objectiveText = "Выиграй 1 океанский Турнир или Битву Кланов (меню Город)";
    waypoint = {
      label: "Арена Турниров",
      x: 355,
      z: -202,
      targetMap: "main_ocean",
      targetRegionId: "colosseum_ruins",
      color: "#38bdf8",
    };
  } else if (idx === 11) {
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
  } else if (idx === 12) {
    progress = snap.kingdomOwned ? 3 : Math.min(3, snap.ownedRealEstateCount);
    target = 3;
    objectiveText = "Основай Королевство в Золотом Замке ИЛИ купи 3 Недвижимости";
    waypoint = {
      label: "Золотой Замок Королевства",
      x: 680,
      z: 620,
      targetMap: "main_ocean",
      targetRegionId: "royal_kingdom",
      color: "#facc15",
    };
  } else if (idx === 13) {
    const jumps = Math.min(3, snap.breachJumpsEver);
    const evo3 = snap.growthStage >= 3 ? 1 : 0;
    progress = jumps + evo3;
    target = 4;
    objectiveText = `Выпрыгни из воды (${jumps}/3) и достигни 3-й стадии эволюции (${evo3}/1)`;
    waypoint = {
      label: "Открытый Океан",
      x: 0,
      z: 0,
      targetMap: "main_ocean",
      targetRegionId: "lagoon",
      color: "#ec4899",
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
      speakerName: meta.speakerName,
      speakerRole: meta.speakerRole,
      speakerColor: meta.speakerColor,
      dialogue: meta.dialogue,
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
