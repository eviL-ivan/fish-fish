import { EXTRA_30_FISH_SKINS } from "./fishCatalog";

export type FishSkinId =
  | "clownfish"
  | "catfish"
  | "angler"
  | "lionfish"
  | "hammerhead"
  | "puffer"
  | "royal_puffer"
  | "swordfish"
  | "seadragon"
  | "bluetang"
  | "mandarin"
  | "emperor"
  | "idol"
  | "neon"
  | "great_white"
  | "orca"
  | "whale_shark"
  | "electric_eel"
  | "koi_gold"
  | "goldfish"
  | "piranha"
  | "barracuda"
  | "tuna_bolt"
  | "sturgeon_king"
  | "beluga_fish"
  | "blobfish"
  | "sunfish"
  | "manta_ray"
  | "sawfish"
  | "narwhal"
  | "moray_eel"
  | "betta_fighter"
  | "flying_fish"
  | "salmon_royal"
  | "rainbow_trout"
  | "pike_hunter"
  | "perch_striped"
  | "stonefish"
  | "neon_tetra"
  | "sterlet_gold"
  | "stingray_void"
  | "cyber_hammer"
  | "abyss_titan"
  | "leviathan_dragon"
  | "chimera_1000"
  | "miner_goby"
  | "forest_carp"
  | "emerald_pike"
  | "crystal_ray"
  | "jade_koi"
  | "magma_eel"
  | "pearl_barbel"
  | "arctic_char"
  | "golden_dorado";

export type FishBodyShape =
  | "fusiform"
  | "disc"
  | "veil"
  | "catfish"
  | "angler"
  | "lionfish"
  | "shark"
  | "puffer"
  | "royal_puffer"
  | "swordfish"
  | "seadragon";

export type TimeMode = "day" | "night";
export type CameraMode = "third" | "first";
export type RaceStatus = "idle" | "countdown" | "racing" | "finished";

export interface FishStarterStats {
  speed: number; // 1..5 display & real gameplay bonus
  stamina: number; // 1..5
  sonar: number; // 1..5
  glow: number; // 1..5
}

export interface FishSkinConfig {
  id: FishSkinId;
  name: string;
  title: string;
  subtitle: string;
  shape: FishBodyShape;
  primary: string;
  secondary: string;
  accent: string;
  finColor: string;
  emissive: string;
  pattern:
    | "clown"
    | "catfish"
    | "angler"
    | "lionfish"
    | "shark"
    | "puffer"
    | "royal_puffer"
    | "swordfish"
    | "seadragon"
    | "tang"
    | "mandarin"
    | "emperor"
    | "idol"
    | "neon"
    | "reef";
  swatch: [string, string, string];
  startRegionId: RegionId;
  startRegionName: string;
  startPos: [number, number, number];
  stats: FishStarterStats;
  storyTitle: string;
  storyText: string;
  conditionNote: string;
}

export const PLAYER_SKINS: FishSkinConfig[] = [
  {
    id: "clownfish",
    name: "Рыбка-клоун",
    title: "Странник Лагуны",
    subtitle: "Сбалансированный исследователь",
    shape: "fusiform",
    primary: "#ff6b2b",
    secondary: "#fff7ed",
    accent: "#1e1b18",
    finColor: "#ff8c42",
    emissive: "#4a1905",
    pattern: "clown",
    swatch: ["#ff6b2b", "#fff7ed", "#1e1b18"],
    startRegionId: "lagoon",
    startRegionName: "Коралловая Лагуна",
    startPos: [-105, 12, 52],
    stats: { speed: 3, stamina: 3, sonar: 3, glow: 2 },
    storyTitle: "После великого шторма",
    storyText:
      "Ночной тайфун разрушил твой старый коралловый дом и унёс стаю далеко в океан. Утром вода стала кристально чистой — пора выплыть за пределы лагуны, раскрыть тайны глубин и решить: собрать новую стаю или остаться вольной рыбкой.",
    conditionNote: "Старт на солнечном мелководье • Универсальный баланс",
  },
  {
    id: "catfish",
    name: "Глубинный Сом",
    title: "Усатый Хранитель Дна",
    subtitle: "Мощный пловец с чуткими усами",
    shape: "catfish",
    primary: "#4a5d4e",
    secondary: "#8fa68e",
    accent: "#d4a373",
    finColor: "#6b7f6e",
    emissive: "#1b2e22",
    pattern: "catfish",
    swatch: ["#4a5d4e", "#8fa68e", "#d4a373"],
    startRegionId: "kelp_forest",
    startRegionName: "Гигантский Лес Водорослей",
    startPos: [-285, 8, 228],
    stats: { speed: 2, stamina: 5, sonar: 5, glow: 2 },
    storyTitle: "Шёпот древнего ила",
    storyText:
      "Ты вырос среди гигантских зарослей ламинарии. Твои длинные чуткие усы чувствуют затонувшие сундуки, редких крабов и подземные течения за сотню метров. Сегодня ты впервые покидаешь родную рощу.",
    conditionNote: "Старт в Лесу Водорослей • +40% дальность сонара и запас сил",
  },
  {
    id: "angler",
    name: "Глубинный Удильщик",
    title: "Фонарь Бездны",
    subtitle: "Хищник с сияющим фонарём на лбу",
    shape: "angler",
    primary: "#1e1b3a",
    secondary: "#3b2d63",
    accent: "#00f5d4",
    finColor: "#4f3d82",
    emissive: "#00c8d7",
    pattern: "angler",
    swatch: ["#1e1b3a", "#00f5d4", "#ffd166"],
    startRegionId: "abyssal_trench",
    startRegionName: "Бездонная Расщелина",
    startPos: [-35, -32, -385],
    stats: { speed: 3, stamina: 4, sonar: 5, glow: 5 },
    storyTitle: "Свет во тьме расщелины",
    storyText:
      "Твой светящийся фонарь веками освещал самые тёмные пещеры на глубине ста метров. Рыбки боятся твоих клыков, но именно ты видишь спрятанные тайники и кристальных крабов там, где царит вечная мгла.",
    conditionNote: "Старт в Бездонной Расщелине • Мощный фонарь-приманка и сонар",
  },
  {
    id: "lionfish",
    name: "Крылатка-зебра",
    title: "Ядовитая Корона",
    subtitle: "Веер длинных лучей и полосатая броня",
    shape: "lionfish",
    primary: "#9b1d30",
    secondary: "#fff5e4",
    accent: "#ff6b6b",
    finColor: "#ffd6cc",
    emissive: "#520d1b",
    pattern: "lionfish",
    swatch: ["#9b1d30", "#fff5e4", "#ff6b6b"],
    startRegionId: "colosseum_ruins",
    startRegionName: "Руины Затонувшего Города",
    startPos: [345, 14, -196],
    stats: { speed: 3, stamina: 4, sonar: 4, glow: 4 },
    storyTitle: "Королева затонувшего бала",
    storyText:
      "Ни один хищник не смеет тронуть твою корону из тринадцати длинных лучей. Ты величественно паришь между мраморными колоннами древнего амфитеатра, расправляя крылья-веера в лучах солнца.",
    conditionNote: "Старт в Руинах Города • 25 подвижных лучей-вееров",
  },
  {
    id: "hammerhead",
    name: "Акула-молот",
    title: "Гроза Течений",
    subtitle: "Хищный корпус и голова-молот",
    shape: "shark",
    primary: "#4a6378",
    secondary: "#d8e6f0",
    accent: "#1e2d3b",
    finColor: "#5c768d",
    emissive: "#0f2233",
    pattern: "shark",
    swatch: ["#4a6378", "#d8e6f0", "#1e2d3b"],
    startRegionId: "shipwreck_bay",
    startRegionName: "Бухта Затонувших Кораблей",
    startPos: [148, 18, -28],
    stats: { speed: 5, stamina: 5, sonar: 4, glow: 1 },
    storyTitle: "Хозяин открытого моря",
    storyText:
      "Твоя широкая голова-молот улавливает малейшие токи воды за сотни метров. Рыбацкие баркасы обходят тебя стороной, а в Большой Гонке твой мощный хвост оставляет лишь буруны пены.",
    conditionNote: "Старт у Затонувшего Галеона • Максимум скорости и сил",
  },
  {
    id: "puffer",
    name: "Рыба-ёж Фугу",
    title: "Шипастый Шар",
    subtitle: "Надувается и расправляет шипы на рывке!",
    shape: "puffer",
    primary: "#e9b949",
    secondary: "#fff6d6",
    accent: "#7c4a1e",
    finColor: "#fde68a",
    emissive: "#4d3507",
    pattern: "puffer",
    swatch: ["#e9b949", "#fff6d6", "#7c4a1e"],
    startRegionId: "lagoon",
    startRegionName: "Коралловая Лагуна",
    startPos: [-96, 12, 54],
    stats: { speed: 3, stamina: 5, sonar: 4, glow: 3 },
    storyTitle: "Неуязвимый колючий шарик",
    storyText:
      "Милый и круглощёкий лишь на первый взгляд — стоит нажать рывок, как ты мгновенно раздуваешься в грозный шипастый шар! Весь риф знает: с таким колючим путешественником лучше дружить.",
    conditionNote: "Старт в Лагуне • Надувается и ощетинивается при рывке!",
  },
  {
    id: "royal_puffer",
    name: "Королевский Фугу",
    title: "Неоновый Иглобрюх",
    subtitle: "Сапфировый фугу со светящимися шипами",
    shape: "puffer",
    primary: "#1e3a8a",
    secondary: "#67e8f9",
    accent: "#facc15",
    finColor: "#38bdf8",
    emissive: "#0ea5e9",
    pattern: "royal_puffer",
    swatch: ["#1e3a8a", "#67e8f9", "#facc15"],
    startRegionId: "fish_village",
    startRegionName: "Рыбья Деревушка",
    startPos: [26, 10, 108],
    stats: { speed: 3, stamina: 5, sonar: 4, glow: 5 },
    storyTitle: "Защитник Рыбьей Деревушки",
    storyText:
      "Двоюродный брат знаменитого кузнеца Пыха! Твои сапфировые пятна светятся в сумерках, а при рывке и атаке ты раздуваешься в огромный золотисто-шипастый шар, от которого разбегаются даже боевые жабы Подземелья.",
    conditionNote: "Старт в Рыбьей Деревушке • Светящиеся шипы и мега-раздутие!",
  },
  {
    id: "swordfish",
    name: "Парусник-меч",
    title: "Молния Океана",
    subtitle: "Острый меч-рострум и высокий парус",
    shape: "swordfish",
    primary: "#0f3d91",
    secondary: "#e2f1ff",
    accent: "#38bdf8",
    finColor: "#2563eb",
    emissive: "#0c2b66",
    pattern: "swordfish",
    swatch: ["#0f3d91", "#38bdf8", "#e2f1ff"],
    startRegionId: "geyser_valley",
    startRegionName: "Долина Термальных Гейзеров",
    startPos: [272, 16, 276],
    stats: { speed: 5, stamina: 4, sonar: 3, glow: 3 },
    storyTitle: "Быстрее ветра и волн",
    storyText:
      "Самая стремительная рыба семи морей. Раскрой свой сапфировый спинной парус, оседлай южное течение и выпрыгни из воды прямо к облакам — пусть рыбаки провожают тебя изумлённым взглядом!",
    conditionNote: "Старт в Долине Гейзеров • Рекордная скорость и прыжки",
  },
  {
    id: "seadragon",
    name: "Морской Дракон",
    title: "Призрак Ламинарии",
    subtitle: "Изогнутый корпус и крылья из листьев",
    shape: "seadragon",
    primary: "#1b8a6b",
    secondary: "#f5c451",
    accent: "#64ffda",
    finColor: "#52e5a8",
    emissive: "#0f5c48",
    pattern: "seadragon",
    swatch: ["#1b8a6b", "#f5c451", "#64ffda"],
    startRegionId: "kelp_forest",
    startRegionName: "Гигантский Лес Водорослей",
    startPos: [-282, 10, 224],
    stats: { speed: 3, stamina: 4, sonar: 5, glow: 5 },
    storyTitle: "Хранитель живых водорослей",
    storyText:
      "Твоё изогнутое тело украшено шестнадцатью трепещущими лиственными плавниками. Ты словно ожившая ветвь зачарованного леса, способная замечать самые скрытые секретки и реликвии глубин.",
    conditionNote: "Старт в Лесу Водорослей • Максимум сонара и сияния",
  },
  {
    id: "bluetang",
    name: "Голубой хирург",
    title: "Стрела Течений",
    subtitle: "Спринтер открытых вод",
    shape: "disc",
    primary: "#1864ff",
    secondary: "#0b132b",
    accent: "#ffd60a",
    finColor: "#ffe14d",
    emissive: "#071d4a",
    pattern: "tang",
    swatch: ["#1864ff", "#0b132b", "#ffd60a"],
    startRegionId: "shipwreck_bay",
    startRegionName: "Бухта Затонувших Кораблей",
    startPos: [148, 16, -28],
    stats: { speed: 5, stamina: 4, sonar: 2, glow: 2 },
    storyTitle: "Ускользнувший от сетей",
    storyText:
      "Рыбацкие лодки в восточной бухте трижды пытались поймать тебя — и трижды ты срывался с течением. Тебя манят затонувшие галеоны и громкая слава на трассе Большой Гонки рифа.",
    conditionNote: "Старт у Затонувших Кораблей • Максимальная скорость",
  },
  {
    id: "mandarin",
    name: "Мандаринка",
    title: "Дитя Древних Руин",
    subtitle: "Узорчатый искатель тайн",
    shape: "veil",
    primary: "#ff6700",
    secondary: "#00e5ff",
    accent: "#1d3557",
    finColor: "#38f9d7",
    emissive: "#007a8a",
    pattern: "mandarin",
    swatch: ["#ff6700", "#00e5ff", "#1d3557"],
    startRegionId: "ancient_temple",
    startRegionName: "Цитадель Посейдона",
    startPos: [-375, 14, -172],
    stats: { speed: 3, stamina: 3, sonar: 4, glow: 4 },
    storyTitle: "Память затонувшего храма",
    storyText:
      "Орнамент на твоих плавниках повторяет древние символы Цитадели Посейдона. Кальмар-антиквар шепчет, что восемь великих реликвий ждут того, кто сумеет собрать их снова.",
    conditionNote: "Старт у Цитадели Посейдона • Яркий свет и чуткий сонар",
  },
  {
    id: "emperor",
    name: "Император-ангел",
    title: "Наследник Амфитеатра",
    subtitle: "Величественный вожак океана",
    shape: "disc",
    primary: "#1e3a8a",
    secondary: "#ffd166",
    accent: "#38bdf8",
    finColor: "#fbbf24",
    emissive: "#16295c",
    pattern: "emperor",
    swatch: ["#1e3a8a", "#ffd166", "#38bdf8"],
    startRegionId: "colosseum_ruins",
    startRegionName: "Руины Затонувшего Города",
    startPos: [345, 14, -198],
    stats: { speed: 4, stamina: 4, sonar: 3, glow: 3 },
    storyTitle: "Зов мраморных колонн",
    storyText:
      "Среди затонувшего амфитеатра тебя знает каждая черепаха. Пройди через подводные потоки, отстрой собственный коралловый городок и верни величие древнему рифу.",
    conditionNote: "Старт в Руинах Города • Бонус к стае и скорости",
  },
  {
    id: "idol",
    name: "Мавританский идол",
    title: "Странник Гейзеров",
    subtitle: "Лёгкий и манёвренный",
    shape: "disc",
    primary: "#fffbeb",
    secondary: "#111827",
    accent: "#facc15",
    finColor: "#fef08a",
    emissive: "#3b3207",
    pattern: "idol",
    swatch: ["#fffbeb", "#111827", "#facc15"],
    startRegionId: "geyser_valley",
    startRegionName: "Долина Термальных Гейзеров",
    startPos: [272, 14, 278],
    stats: { speed: 4, stamina: 4, sonar: 3, glow: 3 },
    storyTitle: "Танец над вулканами",
    storyText:
      "Тёплые гейзеры южной долины научили тебя взлетать к самому небу и выпрыгивать над волнами к облакам. Впереди — целый океан тайн и неизведанных впадин.",
    conditionNote: "Старт в Долине Гейзеров • Лёгкий старт у потоков",
  },
  {
    id: "neon",
    name: "Неоновая бетта",
    title: "Искра Бездны",
    subtitle: "Рождённая на глубине 100 метров",
    shape: "veil",
    primary: "#240046",
    secondary: "#00f5d4",
    accent: "#ff2a85",
    finColor: "#5efce8",
    emissive: "#00b4d8",
    pattern: "neon",
    swatch: ["#240046", "#00f5d4", "#ff2a85"],
    startRegionId: "abyssal_trench",
    startRegionName: "Бездонная Расщелина",
    startPos: [-52, -34, -392],
    stats: { speed: 3, stamina: 4, sonar: 4, glow: 5 },
    storyTitle: "Восхождение из расщелины",
    storyText:
      "Ты родилась на самом дне Бездонной Расщелины среди фиолетовых кристаллов и гигантских медуз. Поднимись к солнечному свету и облакам — и узнай, что скрывает верхний мир!",
    conditionNote: "Хардкор-старт в глубокой Расщелине • Мощный фонарь-свечение",
  },
  ...EXTRA_30_FISH_SKINS,
];

export type UpgradeId =
  | "speed"
  | "stamina"
  | "sonar"
  | "flock"
  | "aura"
  | "mining"
  | "trade"
  | "hull";

export interface UpgradeDefinition {
  id: UpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
}

export const UPGRADE_DEFS: UpgradeDefinition[] = [
  {
    id: "speed",
    name: "Мощный хвост",
    description: "+12% к скорости плавания и рывка (помогает в гонках и уходе от сетей)",
    maxLevel: 8,
    baseCost: 4,
    costStep: 3,
  },
  {
    id: "stamina",
    name: "Выносливость",
    description: "Медленнее тратится и быстрее восстанавливается энергия рывка",
    maxLevel: 8,
    baseCost: 4,
    costStep: 3,
  },
  {
    id: "sonar",
    name: "Гидролокатор глубин",
    description: "Увеличивает дальность сонара (F), находит руду, реликвии, секретки и крабов",
    maxLevel: 8,
    baseCost: 5,
    costStep: 4,
  },
  {
    id: "flock",
    name: "Зов вожака",
    description: "Привлекает больше рыбок и ускоряет сбор огромной стаи",
    maxLevel: 8,
    baseCost: 4,
    costStep: 3,
  },
  {
    id: "aura",
    name: "Свет бездны и магнит",
    description: "Освещает глубины до 1000 м и притягивает жемчуг с большего расстояния",
    maxLevel: 8,
    baseCost: 6,
    costStep: 4,
  },
  {
    id: "mining",
    name: "Кирка-плавник (Добыча)",
    description: "+1 дополнительный ресурс с каждой жилы в шахтах и подводных лесах!",
    maxLevel: 8,
    baseCost: 6,
    costStep: 5,
  },
  {
    id: "trade",
    name: "Харизма купца",
    description: "+15% к ценам у Скупщиков редких вещей и +10% дохода от недвижимости",
    maxLevel: 8,
    baseCost: 7,
    costStep: 5,
  },
  {
    id: "hull",
    name: "Крепкая чешуя",
    description: "+20 макс. HP и защита от давления глубин до 1000 м",
    maxLevel: 8,
    baseCost: 6,
    costStep: 5,
  },
];

export type UpgradeLevels = Record<UpgradeId, number>;

export type BuildingTypeId =
  | "shell_house"
  | "bio_lamp"
  | "pearl_farm"
  | "reef_beacon"
  | "speed_arch"
  | "anemone_garden"
  | "mine_drill"
  | "kelp_garden"
  | "watch_tower"
  | "cozy_hotel_pod";

export interface BuildingDefinition {
  id: BuildingTypeId;
  name: string;
  cost: number;
  description: string;
  accent: string;
}

export const BUILDING_DEFS: BuildingDefinition[] = [
  {
    id: "shell_house",
    name: "Домик-ракушка",
    cost: 3,
    description: "Уютный домик с тёплым огоньком на дне рифа",
    accent: "#f472b6",
  },
  {
    id: "bio_lamp",
    name: "Био-фонарь",
    cost: 2,
    description: "Освещает тёмные расщелины и ночные кораллы",
    accent: "#2dd4bf",
  },
  {
    id: "pearl_farm",
    name: "Жемчужная ферма",
    cost: 6,
    description: "Раз в 20 сек пассивно приносит +1 жемчуга",
    accent: "#fbbf24",
  },
  {
    id: "reef_beacon",
    name: "Маяк глубин",
    cost: 5,
    description: "Высокий кристальный маяк, виден на всей карте",
    accent: "#38bdf8",
  },
  {
    id: "speed_arch",
    name: "Арка-ускоритель",
    cost: 5,
    description: "Личное кольцо течений для мгновенного турбо-рывка",
    accent: "#fb923c",
  },
  {
    id: "anemone_garden",
    name: "Сад актиний",
    cost: 3,
    description: "Пышные светящиеся морские цветы",
    accent: "#c084fc",
  },
  {
    id: "mine_drill",
    name: "Буровая вышка",
    cost: 12,
    description: "Автоматическая шахтёрская установка: даёт +2 жемчуга за цикл!",
    accent: "#f59e0b",
  },
  {
    id: "kelp_garden",
    name: "Лесной сад",
    cost: 7,
    description: "Живая роща подводных деревьев и целебных водорослей",
    accent: "#10b981",
  },
  {
    id: "watch_tower",
    name: "Сторожевая башня",
    cost: 10,
    description: "Каменная башня деревни со светящимся шпилем",
    accent: "#60a5fa",
  },
  {
    id: "cozy_hotel_pod",
    name: "Капсула-Отель",
    cost: 14,
    description: "Мини-отель на дне: украшает твой район и приносит +2 жемчуга!",
    accent: "#ec4899",
  },
];

export interface PlacedBuilding {
  uid: string;
  type: BuildingTypeId;
  x: number;
  y: number;
  z: number;
  rotY: number;
}

export type RegionId =
  | "lagoon"
  | "fish_village"
  | "ice_lagoon"
  | "submarine_bay"
  | "mushroom_grotto"
  | "shipwreck_bay"
  | "ancient_temple"
  | "kelp_forest"
  | "geyser_valley"
  | "abyssal_trench"
  | "colosseum_ruins"
  | "port_coral"
  | "frost_town"
  | "deep_citadel"
  | "royal_kingdom"
  | "emerald_forest"
  | "gold_mine_town"
  | "pearl_resort"
  | "coral_woods"
  | "obsidian_mine_1000"
  | "bamboo_grove";

export type ExpeditionMapId =
  | "main_ocean"
  | "sunset_atoll"
  | "leviathan_canyon";

export interface ExpeditionMapDef {
  id: ExpeditionMapId;
  name: string;
  subtitle: string;
  badge: string;
  accent: string;
}

export const EXPEDITION_MAPS: ExpeditionMapDef[] = [
  {
    id: "main_ocean",
    name: "Великий Коралловый Океан",
    subtitle: "Огромный открытый мир: 11 локаций, Деревушка, Ярмарка, Дом, Подземелье и 100+ находок",
    badge: "Основной мир",
    accent: "#22d3ee",
  },
  {
    id: "sunset_atoll",
    name: "Коралловый Атолл Заката",
    subtitle: "Отдельная тропическая карта: золотые арки лотоса, скоростные кольца, кувшинки и редкий жемчуг",
    badge: "Экспедиция I",
    accent: "#fb923c",
  },
  {
    id: "leviathan_canyon",
    name: "Каньон Древнего Левиафана",
    subtitle: "Отдельная глубоководная карта: гигантский скелет левиафана, лавовые трещины и сундуки кристаллов",
    badge: "Экспедиция II",
    accent: "#c084fc",
  },
];

export interface RegionInfo {
  id: RegionId;
  name: string;
  subtitle: string;
  color: string;
  fogHex: string;
  x: number;
  z: number;
  radius: number;
}

export const OCEAN_REGIONS: RegionInfo[] = [
  {
    id: "lagoon",
    name: "Коралловая Лагуна",
    subtitle: "Солнечное мелководье, арки и причал гонщиков",
    color: "#22d3ee",
    fogHex: "#0b7a9e",
    x: -110,
    z: 45,
    radius: 74,
  },
  {
    id: "fish_village",
    name: "Рыбья Деревушка и Ярмарка",
    subtitle: "Маяк, разные домики, Колесо Обозрения, весёлые торговцы и Портал",
    color: "#fb923c",
    fogHex: "#0e7f96",
    x: 40,
    z: 122,
    radius: 96,
  },
  {
    id: "ice_lagoon",
    name: "Ледяная Лагуна Айсбергов",
    subtitle: "Бирюзовые айсберги, хрустальные сосульки и ледяные гроты",
    color: "#7dd3fc",
    fogHex: "#0c5a7a",
    x: -310,
    z: -340,
    radius: 86,
  },
  {
    id: "submarine_bay",
    name: "Бухта Затонувшей Субмарины",
    subtitle: "Гигантская жёлтая подлодка, старые якоря, пушки и водолазные шлемы",
    color: "#eab308",
    fogHex: "#0d6478",
    x: 340,
    z: 115,
    radius: 88,
  },
  {
    id: "mushroom_grotto",
    name: "Грибной Грот Биолюминесценции",
    subtitle: "Гигантские светящиеся морские грибы, споры и радужные огоньки",
    color: "#e879f9",
    fogHex: "#191c4d",
    x: 115,
    z: -325,
    radius: 84,
  },
  {
    id: "port_coral",
    name: "Порт-Коралл и Таверна «Пьяный Омар»",
    subtitle: "Большой приморский порт, таверна, доска объявлений и гараж рыбомобилей",
    color: "#fb7185",
    fogHex: "#0f718e",
    x: -760,
    z: 180,
    radius: 135,
  },
  {
    id: "frost_town",
    name: "Ледяной Городок и Таверна «Северный Кальмар»",
    subtitle: "Полярная деревня среди айсбергов, гуськи и арена гильдий",
    color: "#38bdf8",
    fogHex: "#0a4b72",
    x: 740,
    z: -680,
    radius: 135,
  },
  {
    id: "deep_citadel",
    name: "Цитадель Бездны и Таверна «Чёрная Жемчужина»",
    subtitle: "Крепость на краю Марианского провала — рядом Обсидиановая шахта 1000м!",
    color: "#a855f7",
    fogHex: "#0c1230",
    x: -690,
    z: -740,
    radius: 140,
  },
  {
    id: "royal_kingdom",
    name: "Королевство Океана (Золотой Замок)",
    subtitle: "Твоя королевская крепость: тронный зал, налоги и оборона от осад!",
    color: "#facc15",
    fogHex: "#0e7490",
    x: 680,
    z: 620,
    radius: 145,
  },
  {
    id: "shipwreck_bay",
    name: "Бухта Затонувших Кораблей",
    subtitle: "Пиратский галеон, обломки и рыбацкие лодки",
    color: "#f59e0b",
    fogHex: "#0b6c82",
    x: 165,
    z: -40,
    radius: 90,
  },
  {
    id: "colosseum_ruins",
    name: "Руины Затонувшего Города",
    subtitle: "Древний амфитеатр, акведук и секретные тайники",
    color: "#fb7185",
    fogHex: "#0f6180",
    x: 365,
    z: -210,
    radius: 80,
  },
  {
    id: "abyssal_trench",
    name: "Бездонная Расщелина",
    subtitle: "Подземелья глубиной более 100 м, удильщики и легендарные крабы",
    color: "#a855f7",
    fogHex: "#061b3a",
    x: -40,
    z: -395,
    radius: 104,
  },
  {
    id: "ancient_temple",
    name: "Цитадель Посейдона",
    subtitle: "Древний храм, колоннады и Кристалл глубин",
    color: "#818cf8",
    fogHex: "#125488",
    x: -395,
    z: -185,
    radius: 76,
  },
  {
    id: "kelp_forest",
    name: "Гигантский Лес Водорослей",
    subtitle: "Высокие рощи ламинарии, сомы и черепахи",
    color: "#34d399",
    fogHex: "#09686e",
    x: -295,
    z: 240,
    radius: 108,
  },
  {
    id: "geyser_valley",
    name: "Долина Термальных Гейзеров",
    subtitle: "Подводные вулканы, потоки и сады медуз",
    color: "#f472b6",
    fogHex: "#115580",
    x: 285,
    z: 295,
    radius: 92,
  },
  {
    id: "emerald_forest",
    name: "Лесная Деревня «Изумрудный Бор»",
    subtitle: "Густой подводный лес, домики жителей, Эко-Отель, Таверна и Продуктовый",
    color: "#10b981",
    fogHex: "#085f5b",
    x: -440,
    z: 440,
    radius: 145,
  },
  {
    id: "gold_mine_town",
    name: "Шахтёрский Посёлок «Золотая Жила»",
    subtitle: "Подводные шахты руды, Кузница «Молот Глубин», Скупщик и Таверна",
    color: "#f59e0b",
    fogHex: "#0c4f6b",
    x: 460,
    z: 320,
    radius: 145,
  },
  {
    id: "pearl_resort",
    name: "Южный Курорт «Жемчужный Отель»",
    subtitle: "Гранд-Отель, Продуктовый, Скупщик редкостей и виллы для покупки",
    color: "#ec4899",
    fogHex: "#0f6a8a",
    x: -180,
    z: 620,
    radius: 140,
  },
  {
    id: "coral_woods",
    name: "Коралловый Бор",
    subtitle: "Древний коралловый лес с целебными травами и янтарём",
    color: "#2dd4bf",
    fogHex: "#0b5c72",
    x: 340,
    z: -460,
    radius: 120,
  },
  {
    id: "obsidian_mine_1000",
    name: "Обсидиановая Шахта — Бездна 1000м",
    subtitle: "Ультра-глубина до 1000 м! Месторождения Мифрила и Глубинных кристаллов",
    color: "#c084fc",
    fogHex: "#04081c",
    x: -820,
    z: -820,
    radius: 175,
  },
  {
    id: "bamboo_grove",
    name: "Бамбуковая Роща",
    subtitle: "Светлая роща подводного бамбука, деревенька и стаи рыб",
    color: "#4ade80",
    fogHex: "#0c6e63",
    x: -240,
    z: 280,
    radius: 110,
  },
];

export type MerchantItemId =
  | "treasure_map"
  | "turbo_elixir"
  | "flock_horn"
  | "soap_breeze"
  | "heal_shell"
  | "weapon_upgrade"
  | "armor_upgrade"
  | "fair_pie"
  | "builder_pack"
  | "fair_spin"
  | "fortune_reveal";

export type NpcRole =
  | "merchant"
  | "racer"
  | "sage"
  | "village_shop"
  | "village_smith"
  | "hobo"
  | "fair_wheel"
  | "fair_chef"
  | "fair_fortune";

export interface WorldNpcInfo {
  id: string;
  name: string;
  title: string;
  role: NpcRole;
  speciesLabel: string;
  greeting: string;
  loreTip: string;
  x: number;
  z: number;
  color: string;
}

export interface RareCrabInfo {
  id: string;
  name: string;
  rarity: "обычный" | "редкий" | "эпический" | "легендарный";
  color: string;
  reward: number;
  zone: string;
  found: boolean;
}

export interface SecretSpotInfo {
  id: string;
  name: string;
  lore: string;
  zone: string;
  reward: number;
  found: boolean;
}

export interface HookCaptureState {
  active: boolean;
  progress: number;
  timeLeft: number;
  boatName: string;
}

export interface DungeonRiddle {
  gateIndex: number;
  question: string;
  options: string[];
  correctIndex: number;
  hint: string;
}

export interface DungeonHudState {
  active: boolean;
  nearPortal: boolean;
  nearReturnPortal: boolean;
  nearChest: boolean;
  nearRiddleGate: number | null;
  activeRiddle: DungeonRiddle | null;
  stage: number; // 1, 2, 3, 4 (vault)
  stageLabel: string;
  enemiesAlive: number;
  chestsOpened: number;
  totalChests: number;
  dungeonClearedCount: number;
  playerHp: number;
  playerMaxHp: number;
  weaponLevel: number;
  armorLevel: number;
}

export interface HomeResources {
  coralWood: number;
  shellStone: number;
  glowCrystal: number;
}

export const HOME_BUILD_COST: HomeResources = {
  coralWood: 6,
  shellStone: 5,
  glowCrystal: 4,
};

export type HomeFurnitureId =
  | "royal_bed"
  | "coral_sofa"
  | "pearl_lamp"
  | "starfish_table"
  | "mini_jelly_tank"
  | "treasure_chest"
  | "anemone_rug"
  | "shell_gramophone";

export interface HomeFurnitureDef {
  id: HomeFurnitureId;
  name: string;
  cost: number;
  desc: string;
}

export const HOME_FURNITURE_DEFS: HomeFurnitureDef[] = [
  {
    id: "royal_bed",
    name: "Королевское Ложе-Ракушка",
    cost: 6,
    desc: "Роскошная жемчужная кровать с шёлковыми водорослями.",
  },
  {
    id: "coral_sofa",
    name: "Коралловый Диван",
    cost: 4,
    desc: "Мягкий диванчик из розового коралла и подушек-губок.",
  },
  {
    id: "pearl_lamp",
    name: "Жемчужный Торшер",
    cost: 3,
    desc: "Тёплый золотистый светильник для уюта в доме.",
  },
  {
    id: "starfish_table",
    name: "Столик с морскими звёздами",
    cost: 4,
    desc: "Резной стол из ракушки с чаем из ламинарии.",
  },
  {
    id: "mini_jelly_tank",
    name: "Мини-аквариум с медузками",
    cost: 6,
    desc: "Стеклянный купол с живыми светящимися мини-медузами.",
  },
  {
    id: "treasure_chest",
    name: "Домашний сундук сокровищ",
    cost: 5,
    desc: "Блестящий пиратский сундук для твоих находок.",
  },
  {
    id: "anemone_rug",
    name: "Ковёр из мягких актиний",
    cost: 3,
    desc: "Пышный переливающийся ковёр в центр комнаты.",
  },
  {
    id: "shell_gramophone",
    name: "Граммофон-Раковина",
    cost: 7,
    desc: "Музыкальная раковина, выпускающая светящиеся пузырьки.",
  },
];

export type FishTattooId =
  | "none"
  | "anchor"
  | "lightning"
  | "stars"
  | "tribal"
  | "skull"
  | "heart";

export type FishAuraId =
  | "none"
  | "cyan_glow"
  | "gold_stars"
  | "fire_ember"
  | "void_violet"
  | "rainbow"
  | "aurora"
  | "galaxy";

export type FishHatId =
  | "none"
  | "crown"
  | "pirate_hat"
  | "top_hat"
  | "halo"
  | "bow"
  | "diver_helmet"
  | "coral_wreath"
  | "miner_helmet"
  | "chef_hat"
  | "knight_helm"
  | "sheriff_hat"
  | "royal_scarf"
  | "wizard_hat";

export type FishEyewearId =
  | "none"
  | "sunglasses"
  | "monocle"
  | "cyber_visor"
  | "mining_goggles"
  | "star_glasses";

export type FishBackGearId =
  | "none"
  | "fairy_wings"
  | "hero_cape"
  | "jetpack"
  | "shark_turbines"
  | "nautilus_shell"
  | "miner_pack"
  | "merchant_chest";

export interface FishCustomStyle {
  colorHex: string | null; // null = species default
  finColorHex?: string | null; // null = species default fins
  finScale?: number; // 0.75..1.65 (default 1.0)
  bodyPlumpness?: number; // 0.8..1.35 (default 1.0)
  glowBoost?: boolean; // extra neon bioluminescent sheen
  tattoo: FishTattooId;
  aura: FishAuraId;
  hat: FishHatId;
  eyewear: FishEyewearId;
  backGear: FishBackGearId;
}

export const DEFAULT_CUSTOM_STYLE: FishCustomStyle = {
  colorHex: null,
  finColorHex: null,
  finScale: 1.0,
  bodyPlumpness: 1.0,
  glowBoost: false,
  tattoo: "none",
  aura: "none",
  hat: "none",
  eyewear: "none",
  backGear: "none",
};

export const FISH_STUDIO_UNLOCK_COST = 0;

export type SaveSlotId = 1 | 2 | 3;

export interface SaveSlotSummary {
  slot: SaveSlotId;
  empty: boolean;
  nickname: string;
  skin: FishSkinId;
  level: number;
  currency: number;
  storyChapter: number;
}

export const STUDIO_COLOR_PRESETS: { name: string; hex: string | null }[] = [
  { name: "Родной окрас", hex: null },
  { name: "Золотой слиток", hex: "#fbbf24" },
  { name: "Коралловый рубин", hex: "#f43f5e" },
  { name: "Неоновый изумруд", hex: "#10b981" },
  { name: "Аметист глубин", hex: "#a855f7" },
  { name: "Ледяной сапфир", hex: "#38bdf8" },
  { name: "Розовый закат", hex: "#f472b6" },
  { name: "Обсидиан бездны", hex: "#1e1b38" },
  { name: "Жемчужный белый", hex: "#f8fafc" },
  { name: "Солнечный мандарин", hex: "#f97316" },
  { name: "Нефритовый лес", hex: "#059669" },
  { name: "Морская бирюза", hex: "#14b8a6" },
  { name: "Лаванда рифа", hex: "#c084fc" },
  { name: "Древний янтарь", hex: "#d97706" },
  { name: "Малиновый неон", hex: "#db2777" },
  { name: "Кобальт 1000м", hex: "#2563eb" },
  { name: "Серебро мифрила", hex: "#cbd5e1" },
  { name: "Медный блеск", hex: "#b45309" },
];

export const STUDIO_TATTOOS: { id: FishTattooId; name: string }[] = [
  { id: "none", name: "Нет" },
  { id: "anchor", name: "Якорь моряка" },
  { id: "lightning", name: "Молния шторма" },
  { id: "stars", name: "Звёзды глубин" },
  { id: "tribal", name: "Трайбл-волна" },
  { id: "skull", name: "Череп пирата" },
  { id: "heart", name: "Сердце рифа" },
];

export const STUDIO_AURAS: { id: FishAuraId; name: string; color: string }[] = [
  { id: "none", name: "Нет", color: "#64748b" },
  { id: "cyan_glow", name: "Бирюзовое сияние", color: "#22d3ee" },
  { id: "gold_stars", name: "Золотые звёзды", color: "#facc15" },
  { id: "fire_ember", name: "Пламя вулкана", color: "#f97316" },
  { id: "void_violet", name: "Магия бездны", color: "#c084fc" },
  { id: "rainbow", name: "Радужный призматик", color: "#f472b6" },
  { id: "aurora", name: "Северное сияние", color: "#34d399" },
  { id: "galaxy", name: "Галактика бездны", color: "#818cf8" },
];

export const STUDIO_HATS: { id: FishHatId; name: string }[] = [
  { id: "none", name: "Нет" },
  { id: "crown", name: "Золотая корона" },
  { id: "pirate_hat", name: "Пиратская треуголка" },
  { id: "top_hat", name: "Цилиндр" },
  { id: "halo", name: "Нимб ангела" },
  { id: "bow", name: "Коралловый бантик" },
  { id: "diver_helmet", name: "Шлем водолаза" },
  { id: "coral_wreath", name: "Венок из кораллов" },
  { id: "miner_helmet", name: "Каска шахтёра" },
  { id: "chef_hat", name: "Колпак повара" },
  { id: "knight_helm", name: "Рыцарский шлем" },
  { id: "sheriff_hat", name: "Шляпа шерифа" },
  { id: "royal_scarf", name: "Уютный шарф" },
  { id: "wizard_hat", name: "Колпак мага" },
];

export const STUDIO_EYEWEAR: { id: FishEyewearId; name: string }[] = [
  { id: "none", name: "Нет" },
  { id: "sunglasses", name: "Крутые очки" },
  { id: "monocle", name: "Золотой монокль" },
  { id: "cyber_visor", name: "Неоновый визор" },
  { id: "mining_goggles", name: "Очки шахтёра" },
  { id: "star_glasses", name: "Звёздные очки" },
];

export const STUDIO_BACK_GEAR: { id: FishBackGearId; name: string }[] = [
  { id: "none", name: "Нет" },
  { id: "fairy_wings", name: "Крылья феи" },
  { id: "hero_cape", name: "Плащ героя" },
  { id: "jetpack", name: "Пузырь-ранец" },
  { id: "shark_turbines", name: "Акульи турбины" },
  { id: "nautilus_shell", name: "Раковина наутилуса" },
  { id: "miner_pack", name: "Рюкзак с рудой" },
  { id: "merchant_chest", name: "Сундук купца" },
];

export interface HomeHudState {
  built: boolean;
  inside: boolean;
  nearSite: boolean;
  nearDoor: boolean;
  nearBed: boolean;
  nearExit: boolean;
  canBuild: boolean;
  resources: HomeResources;
  ownedFurniture: HomeFurnitureId[];
  sleepingFade: boolean;
  wellRestedTimer: number;
}

export interface MinimapSnapshot {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  npcs: { x: number; z: number; name: string; color: string; role: NpcRole }[];
  relics: { x: number; z: number; found: boolean; pinged: boolean }[];
  crabs: { x: number; z: number; found: boolean; rare: boolean }[];
  boats: { x: number; z: number }[];
  buildings: { x: number; z: number; type: BuildingTypeId }[];
  landmarks: { x: number; z: number; label: string; color: string }[];
  activeGate: { x: number; z: number } | null;
  dungeonPortal: { x: number; z: number };
  homeSite: { x: number; z: number; built: boolean };
  traps?: { x: number; z: number; kind: "net" | "aquarium" }[];
}

export interface RelicInfo {
  id: string;
  name: string;
  lore: string;
  reward: number;
  found: boolean;
  zone: string;
}

export interface QuestState {
  id: string;
  title: string;
  description: string;
  progress: number;
  target: number;
  reward: number;
  completed: boolean;
}

export interface RacerStanding {
  id: string;
  name: string;
  isPlayer: boolean;
  place: number;
  finished: boolean;
  finishTime: number | null;
  progress: number;
  color: string;
}

export type SpeciesAbilityId =
  | "puffer_puff"
  | "abyss_flash"
  | "hyper_torpedo"
  | "deep_vortex"
  | "reef_call";

export interface SpeciesAbilityDef {
  id: SpeciesAbilityId;
  name: string;
  desc: string;
  cooldown: number;
  duration: number;
  color: string;
}

export interface SpeciesAbilityHudState {
  def: SpeciesAbilityDef;
  cooldownLeft: number;
  activeLeft: number;
  ready: boolean;
}

export interface StoryWaypoint {
  label: string;
  x: number;
  z: number;
  targetMap: ExpeditionMapId;
  targetRegionId?: RegionId;
  color: string;
}

export interface StoryChapterHudState {
  chapterIndex: number; // 0..14 (15 chapters), 15 = completed campaign
  totalChapters: number;
  chapterRoman: string;
  title: string;
  speakerName?: string;
  speakerRole?: string;
  speakerColor?: string;
  dialogue?: string;
  lore: string;
  objectiveText: string;
  progress: number;
  target: number;
  rewardPearls: number;
  rewardXp: number;
  completedCampaign: boolean;
  waypoint: StoryWaypoint | null;
}

export interface ComboHudState {
  count: number;
  multiplier: number;
  timerRatio: number; // 0..1
  lastAction: string;
}

export interface FloatingPopup {
  id: number;
  text: string;
  color: string;
  kind: "pearl" | "xp" | "combo" | "level" | "story";
}

export type OceanEventId =
  | "calm"
  | "pearl_shower"
  | "firefly_tide"
  | "ocean_storm"
  | "ghost_galleon";

export interface OceanEventHudState {
  id: OceanEventId;
  title: string;
  subtitle: string;
  timeLeft: number;
  accent: string;
  lightningFlash: number; // 0..1 screen flash during storm
}

export interface BossHudState {
  active: boolean;
  name: string;
  hp: number;
  maxHp: number;
  defeated: boolean;
  defeatedCount: number;
  playerHp: number;
  playerMaxHp: number;
}

export type EscapeScenarioId = "atac_market" | "pet_shop" | "human_home";

export interface EscapeHudState {
  phase: "none" | "intro" | "escaping";
  scenarioId: EscapeScenarioId;
  title: string;
  locationBadge: string;
  introText: string;
  objectiveText: string;
  hazardWarning: string | null;
  progress: number;
  target: number;
  exitOpen: boolean;
  escapesCompleted: EscapeScenarioId[];
  trapNearbyName: string | null;
}

export type ArmorId =
  | "none"
  | "coral_plate"
  | "iron_scale"
  | "shark_kevlar"
  | "poseidon_gold"
  | "leviathan_crystal";

export interface ArmorDef {
  id: ArmorId;
  name: string;
  cost: number;
  bonusHp: number;
  damageReduction: number; // 0..0.65
  color: string;
  desc: string;
}

export const ARMOR_DEFS: ArmorDef[] = [
  {
    id: "none",
    name: "Без брони",
    cost: 0,
    bonusHp: 0,
    damageReduction: 0,
    color: "#64748b",
    desc: "Свободное плавание без лат",
  },
  {
    id: "coral_plate",
    name: "Коралловый Панцирь",
    cost: 15,
    bonusHp: 25,
    damageReduction: 0.15,
    color: "#f472b6",
    desc: "+25 HP и -15% урона от опасностей",
  },
  {
    id: "iron_scale",
    name: "Железная Чешуя",
    cost: 35,
    bonusHp: 50,
    damageReduction: 0.25,
    color: "#94a3b8",
    desc: "+50 HP и -25% урона в битвах гильдий",
  },
  {
    id: "shark_kevlar",
    name: "Акулий Кевлар",
    cost: 65,
    bonusHp: 85,
    damageReduction: 0.38,
    color: "#38bdf8",
    desc: "+85 HP и -38% урона от мин, акул и осад",
  },
  {
    id: "poseidon_gold",
    name: "Золотые Латы Посейдона",
    cost: 110,
    bonusHp: 130,
    damageReduction: 0.5,
    color: "#facc15",
    desc: "+130 HP и -50% урона • Королевский доспех",
  },
  {
    id: "leviathan_crystal",
    name: "Кристальная Броня Левиафана",
    cost: 180,
    bonusHp: 200,
    damageReduction: 0.65,
    color: "#c084fc",
    desc: "+200 HP и -65% урона • Легендарная защита",
  },
];

export interface GrowthStageDef {
  stage: number; // 0..5
  name: string;
  scaleMult: number;
  cost: number;
  damageBonus: number;
  desc: string;
}

export const GROWTH_STAGES: GrowthStageDef[] = [
  { stage: 0, name: "Малёк Лагуны", scaleMult: 1.0, cost: 0, damageBonus: 0, desc: "Базовый размер (1.0×)" },
  { stage: 1, name: "Рифовый Пловец", scaleMult: 1.38, cost: 16, damageBonus: 6, desc: "Рост 1.38× • +6 урон волной" },
  { stage: 2, name: "Быстрый Хищник", scaleMult: 1.85, cost: 36, damageBonus: 14, desc: "Рост 1.85× • +14 урон и таран" },
  { stage: 3, name: "Мастер Течений", scaleMult: 2.35, cost: 65, damageBonus: 24, desc: "Рост 2.35× • +1 добыча в шахтах" },
  { stage: 4, name: "Владыка Рифов", scaleMult: 2.95, cost: 110, damageBonus: 36, desc: "Рост 2.95× • устрашает врагов" },
  { stage: 5, name: "Древний Титан", scaleMult: 3.65, cost: 170, damageBonus: 52, desc: "Рост 3.65× • титан глубин!" },
  { stage: 6, name: "Хранитель Бездны 1000м", scaleMult: 4.4, cost: 240, damageBonus: 72, desc: "Рост 4.4× • покоритель километрового дна!" },
  { stage: 7, name: "Абсолютный Левиафан", scaleMult: 5.2, cost: 340, damageBonus: 95, desc: "Рост 5.2× • легендарный исполин Fish Fish Live!" },
];

export type GuildId = "none" | "golden_coral" | "abyss_sharks" | "neon_racers" | "void_keepers";

export interface GuildDef {
  id: Exclude<GuildId, "none">;
  name: string;
  motto: string;
  bonusText: string;
  color: string;
}

export const GUILD_DEFS: GuildDef[] = [
  {
    id: "golden_coral",
    name: "Орден Золотого Коралла",
    motto: "Богатство, торговля и великие стройки",
    bonusText: "+20% жемчуга за контракты и налоги",
    color: "#fbbf24",
  },
  {
    id: "abyss_sharks",
    name: "Братство Глубинных Акул",
    motto: "Сила, броня и победы в войнах гильдий",
    bonusText: "+25% урон в битвах гильдий и осадах",
    color: "#f43f5e",
  },
  {
    id: "neon_racers",
    name: "Лига Неоновых Гонщиков",
    motto: "Скорость выше течений и полёт над облаками",
    bonusText: "+15% к скорости рыб и рыбомобилей",
    color: "#22d3ee",
  },
  {
    id: "void_keepers",
    name: "Клан Хранителей Бездны",
    motto: "Тайны Марианского провала и древние артефакты",
    bonusText: "+35% дальность сонара и свет в бездне",
    color: "#c084fc",
  },
];

export type VehicleId =
  | "none"
  | "fish_car"
  | "hover_bike"
  | "mini_sub"
  | "reef_yacht"
  | "fish_tank"
  | "monster_crab"
  | "heli_jelly"
  | "pirate_brig"
  | "rocket_sled"
  | "fish_jet";

export interface VehicleDef {
  id: Exclude<VehicleId, "none">;
  name: string;
  kind: "car" | "tank" | "plane" | "bike" | "sub" | "boat" | "mech" | "heli" | "rocket";
  cost: number;
  speedMult: number;
  canFlySky: boolean;
  hasWeapons: boolean;
  miningBonus?: number;
  armorBonus?: number;
  color: string;
  desc: string;
}

export const VEHICLE_DEFS: VehicleDef[] = [
  {
    id: "fish_car",
    name: "Рыбомобиль «Коралл-Турбо»",
    kind: "car",
    cost: 28,
    speedMult: 1.85,
    canFlySky: false,
    hasWeapons: false,
    color: "#f43f5e",
    desc: "Обтекаемое подводное купе с литыми дисками, спойлером и неоном!",
  },
  {
    id: "mini_sub",
    name: "Батискаф «Наутилус-1000»",
    kind: "sub",
    cost: 38,
    speedMult: 1.65,
    canFlySky: false,
    hasWeapons: false,
    miningBonus: 1,
    armorBonus: 0.15,
    color: "#eab308",
    desc: "Глубоководная субмарина с куполом и манипуляторами: +1 к добыче руды!",
  },
  {
    id: "hover_bike",
    name: "Гидро-Байк «Неон-Скат»",
    kind: "bike",
    cost: 45,
    speedMult: 2.15,
    canFlySky: true,
    hasWeapons: true,
    color: "#22d3ee",
    desc: "Сверхманёвренный водно-воздушный байк с лазерной пушкой и полётом!",
  },
  {
    id: "reef_yacht",
    name: "Яхта «Жемчужная Волна»",
    kind: "boat",
    cost: 55,
    speedMult: 2.05,
    canFlySky: false,
    hasWeapons: false,
    color: "#38bdf8",
    desc: "Белоснежный скоростной катер с палубой, мачтой и турбо-водомётом!",
  },
  {
    id: "fish_tank",
    name: "Броневик «Акула-Танк»",
    kind: "tank",
    cost: 68,
    speedMult: 1.55,
    canFlySky: false,
    hasWeapons: true,
    armorBonus: 0.25,
    color: "#22c55e",
    desc: "Тяжёлый гусеничный броневик: сдвоенная пушка и +25% к защите!",
  },
  {
    id: "monster_crab",
    name: "Меха-Краб «Титан»",
    kind: "mech",
    cost: 82,
    speedMult: 1.65,
    canFlySky: false,
    hasWeapons: true,
    miningBonus: 1,
    armorBonus: 0.35,
    color: "#f97316",
    desc: "Бронированный краб-шагоход с клешнями: +35% защиты, пушка и +1 руды!",
  },
  {
    id: "pirate_brig",
    name: "Фрегат «Летучий Карп»",
    kind: "boat",
    cost: 88,
    speedMult: 1.95,
    canFlySky: false,
    hasWeapons: true,
    armorBonus: 0.15,
    color: "#b45309",
    desc: "Пиратский парусник с пушками, бушпритом и золотой кормой!",
  },
  {
    id: "heli_jelly",
    name: "Вертолёт «Медуза-Коптер»",
    kind: "heli",
    cost: 92,
    speedMult: 2.25,
    canFlySky: true,
    hasWeapons: true,
    color: "#c084fc",
    desc: "Био-вертолёт с двойным винтом: вертикальный взлёт над облаками и пушка!",
  },
  {
    id: "fish_jet",
    name: "Истребитель «Гидро-Стрела»",
    kind: "plane",
    cost: 105,
    speedMult: 2.65,
    canFlySky: true,
    hasWeapons: true,
    color: "#facc15",
    desc: "Реактивный стреловидный истребитель: сверхзвуковой полёт в небе и ракеты!",
  },
  {
    id: "rocket_sled",
    name: "Гипер-Торпеда «Молния»",
    kind: "rocket",
    cost: 120,
    speedMult: 2.9,
    canFlySky: true,
    hasWeapons: true,
    color: "#ec4899",
    desc: "Экспериментальная ракетная капсула — абсолютный рекорд скорости ×2.9!",
  },
];

export type TournamentId = "speed_cup" | "arena_clash" | "pearl_rush";

export interface TournamentDef {
  id: TournamentId;
  name: string;
  desc: string;
  reward: number;
  accent: string;
}

export const TOURNAMENT_DEFS: TournamentDef[] = [
  {
    id: "speed_cup",
    name: "Кубок Скорости Рифа",
    desc: "Пролети 6 золотых колец за 45 секунд (можно на Рыбомобиле или Самолёте!)",
    reward: 35,
    accent: "#38bdf8",
  },
  {
    id: "arena_clash",
    name: "Арена Чемпионов Глубин",
    desc: "Одолей 6 соперников-бойцов в открытой воде с помощью [F / клик]!",
    reward: 45,
    accent: "#f43f5e",
  },
  {
    id: "pearl_rush",
    name: "Турнир Охотников за Кубками",
    desc: "Собери 8 золотых трофеев за 45 секунд быстрее соперников!",
    reward: 40,
    accent: "#fbbf24",
  },
];

export type TavernDrinkId = "kelp_ale" | "crab_soup" | "sailor_rumor";

export interface TavernDrinkDef {
  id: TavernDrinkId;
  name: string;
  cost: number;
  desc: string;
}

export const TAVERN_DRINKS: TavernDrinkDef[] = [
  { id: "kelp_ale", name: "Эль из Ламинарии", cost: 8, desc: "+30% скорости и бодрость на 90 сек!" },
  { id: "crab_soup", name: "Королевский Суп из Краба", cost: 10, desc: "Полное HP + энергетический щит в боях!" },
  { id: "sailor_rumor", name: "Карта Слухов Таверны", cost: 12, desc: "Подсвечивает ближайший клад и даёт +20 ж. бонус-подсказку!" },
];

export interface NoticeContractDef {
  id: string;
  title: string;
  desc: string;
  reward: number;
  target: number;
}

export const NOTICE_CONTRACTS: NoticeContractDef[] = [
  { id: "bounty_geese", title: "Охота на яйца Гуськов", desc: "Найди 2 золотых яйца весёлых Гуськов на воде", reward: 22, target: 2 },
  { id: "bounty_guild", title: "Слава Гильдии", desc: "Выиграй 1 Битву Гильдий", reward: 40, target: 1 },
  { id: "bounty_tourney", title: "Чемпион Турнира", desc: "Победи в любом океанском Турнире", reward: 35, target: 1 },
  { id: "bounty_siege", title: "Защитник Трона", desc: "Отбей 1 осаду своего Королевства", reward: 55, target: 1 },
];

export type CompanionId =
  | "none"
  | "pet_goose"
  | "pet_turtle"
  | "pet_jelly"
  | "pet_dragon";

export interface CompanionDef {
  id: Exclude<CompanionId, "none">;
  name: string;
  cost: number;
  color: string;
  perk: string;
  desc: string;
}

export const COMPANION_DEFS: CompanionDef[] = [
  {
    id: "pet_goose",
    name: "Боевой Гусёк «Гоша»",
    cost: 25,
    color: "#fb923c",
    perk: "+3 ж. каждые 20 сек",
    desc: "Весёлый мини-гусёк плавает и летает рядом, гогочет и дарит золотые яйца!",
  },
  {
    id: "pet_turtle",
    name: "Мини-Черепашка «Торти»",
    cost: 40,
    color: "#34d399",
    perk: "+15% к защите брони",
    desc: "Уютная светящаяся черепашка оберегает тебя от мин, кракена и осад!",
  },
  {
    id: "pet_jelly",
    name: "Медузка «Искра»",
    cost: 55,
    color: "#38bdf8",
    perk: "Супер-магнит + свет бездны",
    desc: "Неоновая медузка освещает Марианскую Бездну и притягивает жемчуг издали!",
  },
  {
    id: "pet_dragon",
    name: "Дракончик «Леви»",
    cost: 90,
    color: "#c084fc",
    perk: "Авто-огонь по врагам",
    desc: "Мини-Левиафан сам стреляет плазмой по врагам в битвах гильдий и осадах!",
  },
];

export type WorldResourceId =
  | "ironOre"
  | "goldOre"
  | "abyssCrystal"
  | "forestHerb"
  | "ancientAmber"
  | "mithril";

export type WorldResources = Record<WorldResourceId, number>;

export const RESOURCE_META: {
  id: WorldResourceId;
  name: string;
  sellPrice: number;
  color: string;
  where: string;
}[] = [
  { id: "ironOre", name: "Железная руда", sellPrice: 5, color: "#94a3b8", where: "Шахты «Золотой Жилы»" },
  { id: "goldOre", name: "Золотой самородок", sellPrice: 12, color: "#fbbf24", where: "Глубокие шахты" },
  { id: "forestHerb", name: "Лесная ламинария", sellPrice: 6, color: "#34d399", where: "Подводные леса" },
  { id: "ancientAmber", name: "Древний янтарь", sellPrice: 16, color: "#f97316", where: "Коралловый Бор" },
  { id: "abyssCrystal", name: "Глубинный кристалл", sellPrice: 20, color: "#38bdf8", where: "Глубины 300–700 м" },
  { id: "mithril", name: "Мифрил 1000м", sellPrice: 36, color: "#c084fc", where: "Обсидиановая шахта 1000м" },
];

export type GroceryItemId = "kelp_smoothie" | "plankton_burger" | "caviar_feast" | "honey_coral";

export const GROCERY_ITEMS: {
  id: GroceryItemId;
  name: string;
  cost: number;
  desc: string;
}[] = [
  { id: "kelp_smoothie", name: "Смузи из ламинарии", cost: 6, desc: "+25% к скорости плавания на 90 сек!" },
  { id: "plankton_burger", name: "Планктон-Бургер", cost: 8, desc: "Полная выносливость и +30% к добыче руды на 2 мин!" },
  { id: "caviar_feast", name: "Деликатес «Свежий Улов»", cost: 12, desc: "+40 XP мгновенно и быстрый сбор стаи!" },
  { id: "honey_coral", name: "Медовый Коралл", cost: 10, desc: "Полное здоровье и защита в боях на 2 мин!" },
];

export type ForgeRecipeId = "pick_upgrade" | "blade_temper" | "gold_ingot" | "mithril_plate";

export const FORGE_RECIPES: {
  id: ForgeRecipeId;
  name: string;
  pearlCost: number;
  resCost: Partial<WorldResources>;
  desc: string;
}[] = [
  {
    id: "pick_upgrade",
    name: "Выковать Закалённую Кирку",
    pearlCost: 12,
    resCost: { ironOre: 3 },
    desc: "+1 ко всем ресурсам из шахт и лесов навсегда!",
  },
  {
    id: "blade_temper",
    name: "Заточить Плавник-Клинок",
    pearlCost: 18,
    resCost: { ironOre: 2, goldOre: 2 },
    desc: "+12 к урону в клановых боях, подземелье и осадах навсегда!",
  },
  {
    id: "gold_ingot",
    name: "Переплавить Золотой Слиток",
    pearlCost: 0,
    resCost: { goldOre: 3, ancientAmber: 1 },
    desc: "Кузнец выкует слиток и заплатит сразу +65 жемчуга!",
  },
  {
    id: "mithril_plate",
    name: "Ковка Мифриловой Брони",
    pearlCost: 25,
    resCost: { mithril: 2, abyssCrystal: 2 },
    desc: "+30 к урону, +1 к добыче и +80 XP!",
  },
];

export type HotelPackageId = "cozy_room" | "luxury_suite" | "abyss_penthouse";

export const HOTEL_PACKAGES: {
  id: HotelPackageId;
  name: string;
  cost: number;
  desc: string;
}[] = [
  { id: "cozy_room", name: "Уютный номер «Коралл»", cost: 8, desc: "Восстанавливает 100% сил и даёт бонус «Отдохнувший» (+20% скорость на 2 мин)" },
  { id: "luxury_suite", name: "Люкс «Жемчужный Вид»", cost: 16, desc: "+25% скорость, +50% добыча руды на 3 мин и +35 XP!" },
  { id: "abyss_penthouse", name: "Пентхаус «Гранд-Отель»", cost: 28, desc: "+35% скорость, мгновенная стая, смена времени суток и +80 XP!" },
];

export type RealEstateId =
  | "lagoon_cottage"
  | "forest_villa"
  | "miner_manor"
  | "resort_penthouse"
  | "port_trading_house"
  | "abyss_tower_1000";

export interface RealEstateDef {
  id: RealEstateId;
  name: string;
  locationName: string;
  cost: number;
  incomePerCycle: number;
  x: number;
  z: number;
  color: string;
  desc: string;
}

export const REAL_ESTATE_DEFS: RealEstateDef[] = [
  {
    id: "lagoon_cottage",
    name: "Коттедж в Лагуне",
    locationName: "Коралловая Лагуна",
    cost: 40,
    incomePerCycle: 3,
    x: -102,
    z: 52,
    color: "#22d3ee",
    desc: "Светлый домик с телепортом в центр рифа и пассивным доходом +3 ж.",
  },
  {
    id: "forest_villa",
    name: "Вилла в Изумрудном Бору",
    locationName: "Лесная Деревня",
    cost: 75,
    incomePerCycle: 6,
    x: -440,
    z: 440,
    color: "#10b981",
    desc: "Деревянная эко-вилла среди подводных деревьев (+6 ж. за цикл)",
  },
  {
    id: "miner_manor",
    name: "Особняк «Золотая Жила»",
    locationName: "Шахтёрский Посёлок",
    cost: 110,
    incomePerCycle: 9,
    x: 460,
    z: 320,
    color: "#f59e0b",
    desc: "Дом у главных шахт и Кузницы — быстрый телепорт за рудой (+9 ж.)",
  },
  {
    id: "resort_penthouse",
    name: "Апартаменты в Гранд-Отеле",
    locationName: "Южный Курорт",
    cost: 150,
    incomePerCycle: 13,
    x: -180,
    z: 620,
    color: "#ec4899",
    desc: "Престижная курортная недвижимость у Скупщика и Отеля (+13 ж.)",
  },
  {
    id: "port_trading_house",
    name: "Торговый Дом Порт-Коралла",
    locationName: "Порт-Коралл",
    cost: 210,
    incomePerCycle: 18,
    x: -760,
    z: 180,
    color: "#fb7185",
    desc: "Крупная контора в порту — стабильная прибыль от торговцев (+18 ж.)",
  },
  {
    id: "abyss_tower_1000",
    name: "Обсидиановая Башня 1000м",
    locationName: "Обсидиановая Шахта 1000м",
    cost: 320,
    incomePerCycle: 28,
    x: -820,
    z: -820,
    color: "#c084fc",
    desc: "Элитная база на краю бездны 1000м — телепорт прямо к мифрилу (+28 ж.!)",
  },
];

export interface ClanChallengeDef {
  id: string;
  title: string;
  desc: string;
  rewardPearls: number;
  rewardRating: number;
  target: number;
  metric:
    | "ores"
    | "herbs"
    | "depth"
    | "rareSales"
    | "forge"
    | "flock"
    | "realEstate"
    | "guildWins";
}

export const CLAN_CHALLENGES: ClanChallengeDef[] = [
  { id: "clan_mine_1", title: "Шахтёрская Смена", desc: "Добудь 6 единиц руды или кристаллов в шахтах", rewardPearls: 30, rewardRating: 35, target: 6, metric: "ores" },
  { id: "clan_forest_1", title: "Дары Подводного Леса", desc: "Собери 5 целебных водорослей или янтаря в лесах", rewardPearls: 28, rewardRating: 30, target: 5, metric: "herbs" },
  { id: "clan_flock_1", title: "Великий Косяк", desc: "Собери стаю минимум из 10 рыбок", rewardPearls: 35, rewardRating: 40, target: 10, metric: "flock" },
  { id: "clan_trade_1", title: "Караван Скупщика", desc: "Продай редкие находки Скупщику 3 раза", rewardPearls: 32, rewardRating: 35, target: 3, metric: "rareSales" },
  { id: "clan_forge_1", title: "Заказ Кузницы", desc: "Выкуй 2 улучшения в Кузнице", rewardPearls: 45, rewardRating: 50, target: 2, metric: "forge" },
  { id: "clan_estate_1", title: "Магнат Недвижимости", desc: "Купи 2 объекта рыбьей недвижимости", rewardPearls: 60, rewardRating: 65, target: 2, metric: "realEstate" },
  { id: "clan_depth_800", title: "Покоритель Бездны 800м+", desc: "Опустись на глубину 800 метров в Обсидиановой шахте", rewardPearls: 75, rewardRating: 85, target: 800, metric: "depth" },
  { id: "clan_war_3", title: "Легенда Клановых Войн", desc: "Одержи 3 победы в Битвах Кланов", rewardPearls: 90, rewardRating: 110, target: 3, metric: "guildWins" },
];

export interface EmpireHudState {
  nickname: string;
  depthZoneLabel: string;
  armorId: ArmorId;
  ownedArmors: ArmorId[];
  growthStage: number;
  guildId: GuildId;
  guildRating: number;
  guildWins: number;
  tournamentWins: number;
  kingdomOwned: boolean;
  kingdomUnderSiege: boolean;
  kingdomLost: boolean;
  kingdomTreasury: number;
  siegesDefended: number;
  ownedVehicles: Exclude<VehicleId, "none">[];
  activeVehicle: VehicleId;
  ownedCompanions: Exclude<CompanionId, "none">[];
  activeCompanion: CompanionId;
  geeseEggsFound: number;
  claimedContracts: string[];
  // 6.0 Fish Fish Live Economy, Real Estate, Venues & Clan Challenges
  resources: WorldResources;
  ownedRealEstate: RealEstateId[];
  realEstateIncomeVault: number;
  forgeMiningLevel: number;
  forgeWeaponLevel: number;
  hotelBuffTimer: number;
  groceryBuffTimer: number;
  claimedClanChallenges: string[];
  nearbyVenueLabel: string | null;
  maxDepthReached: number;
  oresMinedEver: number;
  herbsGatheredEver: number;
  rareSalesEver: number;
  hotelStaysEver: number;
  forgeCraftsEver: number;
  // Active live 3D activity (Guild Battle / Tournament / Kingdom Siege!)
  activeActivity: {
    kind: "none" | "guild_war" | "kingdom_siege" | "kingdom_reconquest" | "tournament";
    title: string;
    subtitle: string;
    progress: number;
    target: number;
    timeLeft: number;
    playerHp: number;
    playerMaxHp: number;
  };
}

export type AchievementId =
  | "sky_leaper"
  | "shell_bandit"
  | "bottle_reader"
  | "reef_architect"
  | "combo_master"
  | "kraken_slayer"
  | "ghost_plunderer"
  | "home_sweet_home"
  | "dungeon_raider"
  | "ocean_guardian"
  | "master_escapist";

export interface AchievementDef {
  id: AchievementId;
  title: string;
  desc: string;
  reward: number;
  accent: string;
}

export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  {
    id: "sky_leaper",
    title: "Прыжок к облакам",
    desc: "Выпрыгни из воды в небо 3 раза",
    reward: 10,
    accent: "#38bdf8",
  },
  {
    id: "shell_bandit",
    title: "Вор ракушек",
    desc: "Угони ракушку у краба-отшельника",
    reward: 12,
    accent: "#fb923c",
  },
  {
    id: "bottle_reader",
    title: "Почтальон глубин",
    desc: "Прочитай 3 бутылки с записками",
    reward: 15,
    accent: "#2dd4bf",
  },
  {
    id: "reef_architect",
    title: "Архитектор рифа",
    desc: "Построй 2 сооружения на дне океана",
    reward: 15,
    accent: "#a78bfa",
  },
  {
    id: "combo_master",
    title: "Король Дрифта ×4",
    desc: "Набери множитель Комбо ×4 или выше",
    reward: 18,
    accent: "#fbbf24",
  },
  {
    id: "home_sweet_home",
    title: "Уютное гнёздышко",
    desc: "Построй Подводный Дом и поспи в ракушке",
    reward: 20,
    accent: "#f472b6",
  },
  {
    id: "dungeon_raider",
    title: "Покоритель Загадок",
    desc: "Открой сундук с сокровищами в Подземелье",
    reward: 25,
    accent: "#c084fc",
  },
  {
    id: "ghost_plunderer",
    title: "Охотник за Призраком",
    desc: "Открой клад Призрачного Галеона или штормовой сундук",
    reward: 25,
    accent: "#34d399",
  },
  {
    id: "kraken_slayer",
    title: "Покоритель Кракена",
    desc: "Победи Древнего Кракена в Каньоне Левиафана",
    reward: 40,
    accent: "#f43f5e",
  },
  {
    id: "ocean_guardian",
    title: "Легенда Океана",
    desc: "Пройди все 5 глав кампании «Хроники Сердца Океана»",
    reward: 50,
    accent: "#fde047",
  },
  {
    id: "master_escapist",
    title: "Мастер Побега",
    desc: "Сбеги из всех 3 мест плена: АТАК, Зоомагазин и Квартира людей",
    reward: 60,
    accent: "#fb7185",
  },
];

export interface HudState {
  started: boolean;
  showIntroStory: boolean;
  paused: boolean;
  activeSaveSlot: SaveSlotId;
  saveSlots: SaveSlotSummary[];
  currency: number;
  fishLevel: number;
  fishXp: number;
  fishXpNext: number;
  upgrades: UpgradeLevels;
  // Exploration, Regions, NPCs, Building, Crabs, Secrets, Boats, Currents
  currentRegion: RegionInfo;
  regionBanner: RegionInfo | null;
  nearbyNpc: WorldNpcInfo | null;
  activeNpc: WorldNpcInfo | null;
  buildings: PlacedBuilding[];
  crabs: RareCrabInfo[];
  crabsFound: number;
  totalCrabs: number;
  secrets: SecretSpotInfo[];
  secretsFound: number;
  totalSecrets: number;
  hookCapture: HookCaptureState;
  inCurrentName: string | null;
  aboveWater: boolean;
  pendingFlockCount: number;
  turboElixirTimer: number;
  treasureMapTimer: number;
  hoboFollowing: boolean;
  hoboAsked: boolean;
  dungeon: DungeonHudState;
  home: HomeHudState;
  nearHermitCrabName: string | null;
  wearingShellColor: string | null;
  shellsStolenCount: number;
  studioUnlocked: boolean;
  customStyle: FishCustomStyle;
  activeMap: ExpeditionMapId;
  bottlesFound: number;
  totalBottles: number;
  // 2.0 Story, Signature Ability, Combo & Navigation
  story: StoryChapterHudState;
  ability: SpeciesAbilityHudState;
  combo: ComboHudState;
  popups: FloatingPopup[];
  boosting: boolean;
  // 2.5 Ocean Weather Events, Kraken Boss & Achievements
  oceanEvent: OceanEventHudState;
  boss: BossHudState;
  escape: EscapeHudState;
  empire: EmpireHudState;
  unlockedAchievements: AchievementId[];
  minimap: MinimapSnapshot;
  // World Stats
  pearls: number;
  totalPearls: number;
  relics: RelicInfo[];
  relicsFound: number;
  totalRelics: number;
  landmarksFound: string[];
  quests: QuestState[];
  activeQuest: QuestState | null;
  nearestRelicHint: { name: string; distance: number } | null;
  flockCount: number;
  maxFlockEver: number;
  depth: number;
  stamina: number;
  speed: number;
  ringsPassed: number;
  timeMode: TimeMode;
  dayPhaseLabel: string;
  cameraMode: CameraMode;
  muted: boolean;
  skin: FishSkinId;
  toast: string | null;
  // Race state
  raceStatus: RaceStatus;
  raceCountdown: number;
  raceGate: number;
  raceTotalGates: number;
  racePosition: number;
  raceTotalRacers: number;
  raceTime: number;
  bestRaceTime: number | null;
  raceStandings: RacerStanding[];
}
