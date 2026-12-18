/**
 * Dev-only stress fixtures for the `/dev-data/<mode>` toggle (see DevDataToggle.astro).
 * Every value is something real content could plausibly become.
 * Never imported by production paths: `getDataMode` returns "demo" outside dev.
 */
import { contactChannels, type ContactChannel } from "./contact";
import { photoCategories, type PhotoCategory } from "./photography";
import { projects, type Project } from "./projects";
import {
  boulderStat,
  buildBoulderStat,
  buildStepsStat,
  stepsStat,
  type BoulderSession,
  type WalkActivity,
} from "./stats";

export const DATA_MODES = ["demo", "worst", "empty", "one", "many"] as const;
export type DataMode = (typeof DATA_MODES)[number];

export function getDataMode(url: URL): DataMode {
  if (!import.meta.env.DEV) return "demo";
  const mode = /^\/dev-data\/([a-z]+)/.exec(url.pathname)?.[1];
  return (DATA_MODES as readonly string[]).includes(mode ?? "")
    ? (mode as DataMode)
    : "demo";
}

const [p0, p1, p2] = projects;

const worstProjects: Project[] = [
  {
    slug: "energy-dashboard",
    title:
      "Neighbourhood energy dashboard for housing cooperatives in Rotterdam-Zuid",
    description:
      "A shared dashboard that lets housing cooperatives compare solar yield, heat-pump usage, and grid import per building, per month. Residents get a plain-language summary of where their energy went, board members get exports for the yearly meeting, and the installer gets an alert when an inverter goes quiet for more than a day. Built to run on a single small VPS with nightly imports from three different meter vendors, each with its own idea of what a timestamp is.",
    tags: [
      "TypeScript",
      "React Server Components",
      "PostgreSQL",
      "TimescaleDB",
      "Cloudflare Workers",
      "Playwright",
      "GitHub Actions",
    ],
    websiteUrl: "https://energie.example.nl",
    githubUrl: "https://github.com/example/energy-dashboard",
  },
  {
    slug: "jo",
    title: "Jo",
    description: "Tiny CLI.",
    tags: ["Go"],
    githubUrl: "https://github.com/example/jo",
    image: { ...p1.image!, fit: "contain" },
  },
  {
    slug: "kartenarchiv",
    title: "Überlingen–Ölmühle Kartenarchiv",
    description:
      "Digitised survey maps from a regional archive, searchable by parcel.",
    tags: [],
    image: p2.image,
  },
];

const manyProjects: Project[] = Array.from({ length: 12 }, (_, i) => {
  const base = projects[i % projects.length];
  return {
    ...base,
    slug: `${base.slug}-${i}`,
    title: `${base.title} ${i + 1}`,
  };
});

const worstContacts: ContactChannel[] = [
  {
    ...contactChannels[0],
    description: "sander.de.jong@sanderdejong-photography-studio.example.com",
    href: "mailto:sander.de.jong@sanderdejong-photography-studio.example.com",
  },
  {
    ...contactChannels[1],
    description:
      "My experience, recommendations from colleagues, and the easiest way to reach me about freelance work.",
  },
  { ...contactChannels[2], name: "GitHub & Codeberg mirrors" },
  {
    ...contactChannels[3],
    name: "Instagram (photography portfolio)",
  },
];

const manyContacts: ContactChannel[] = Array.from({ length: 8 }, (_, i) => ({
  ...contactChannels[i % contactChannels.length],
  id: `${contactChannels[i % contactChannels.length].id}-${i}`,
}));

const [landscapes, travels, birds] = photoCategories;
const morePhotos = (cat: PhotoCategory, count: number) =>
  Array.from({ length: count }, (_, i) => {
    const base = cat.photos[i % cat.photos.length];
    return {
      ...base,
      id: `${base.id}-x${i}`,
      title: `${cat.title} ${String(i + 1).padStart(2, "0")}`,
    };
  });

const worstPhotoCategories: PhotoCategory[] = [
  {
    ...landscapes,
    title: "Mountains, glaciers & high passes",
    summary:
      "Early starts above the tree line in the Alps, the Dolomites, and Lofoten, mostly shot handheld while trying to keep up.",
    photos: [
      {
        ...landscapes.photos[0],
        location:
          "Parc National des Écrins, Provence-Alpes-Côte d'Azur, France",
        lens: "AF-S NIKKOR 200–500mm f/5.6E ED VR + TC-14E III",
        settings: "700mm · f/8 · 1/3200s · ISO 6400 · −0.7 EV",
      },
      { ...landscapes.photos[1], src: undefined, aspect: "4 / 5" },
      {
        id: "no-meta",
        title: "Untitled",
        alt: "Fog over a valley",
        src: landscapes.photos[2].src,
      },
      ...morePhotos(landscapes, 37),
    ],
  },
  { ...travels, photos: [travels.photos[0]] },
  { ...birds, coverIndex: 3, photos: birds.photos.slice(0, 2) },
  { ...photoCategories[3], photos: [] },
];

const worstBoulderSessions: BoulderSession[] = [
  {
    id: "w1",
    date: `${new Date().getFullYear()}-02-14`,
    gym: { id: "g", name: "Energiehaven" },
    grades: [
      { grade: "4A", tops: 1284, flashes: 1199 },
      { grade: "6C+", tops: 37, flashes: 0 },
      { grade: "8A+", tops: 1, flashes: 1 },
    ],
  },
];

const year = new Date().getFullYear();
const worstWalks: WalkActivity[] = Array.from({ length: 12 }, (_, m) => ({
  id: `w${m}`,
  date: `${year}-${String(m + 1).padStart(2, "0")}-10`,
  distanceKm: 107.3,
  movingTimeSec: 90_000,
  elevationGainM: 900,
  steps: 103_456 + m * 1_111,
})).filter((a) => Number(a.date.slice(5, 7)) - 1 <= new Date().getMonth());

const oneBoulderSession: BoulderSession[] = [
  {
    id: "o1",
    date: `${year}-01-03`,
    gym: { id: "g", name: "Energiehaven" },
    grades: [{ grade: "5A", tops: 1, flashes: 1 }],
  },
];

const oneWalk: WalkActivity[] = [
  {
    id: "o1",
    date: `${year}-01-03`,
    distanceKm: 1,
    movingTimeSec: 600,
    elevationGainM: 1,
    steps: 1,
  },
];

export function getProjects(mode: DataMode): Project[] {
  switch (mode) {
    case "worst":
      return worstProjects;
    case "empty":
      return [];
    case "one":
      return [p0];
    case "many":
      return manyProjects;
    default:
      return projects;
  }
}

export function getContactChannels(mode: DataMode): ContactChannel[] {
  switch (mode) {
    case "worst":
      return worstContacts;
    case "empty":
      return [];
    case "one":
      return [contactChannels[0]];
    case "many":
      return manyContacts;
    default:
      return contactChannels;
  }
}

export function getPhotoCategories(mode: DataMode): PhotoCategory[] {
  switch (mode) {
    case "worst":
      return worstPhotoCategories;
    case "empty":
      return [];
    case "one":
      return [{ ...landscapes, photos: [landscapes.photos[0]] }];
    case "many":
      return [
        ...photoCategories,
        ...photoCategories.map((c) => ({ ...c, photos: morePhotos(c, 60) })),
      ];
    default:
      return photoCategories;
  }
}

/** Section ids with nothing to show; their sections and nav links are omitted. */
export function getEmptySectionIds(mode: DataMode): Set<string> {
  const empty = new Set<string>();
  if (getProjects(mode).length === 0) empty.add("projects");
  if (!getPhotoCategories(mode).some((c) => c.photos.length > 0))
    empty.add("photography");
  if (getContactChannels(mode).length === 0) empty.add("contact");
  return empty;
}

export function getBoulderStat(mode: DataMode): typeof boulderStat {
  switch (mode) {
    case "worst":
      return buildBoulderStat(year, worstBoulderSessions);
    case "empty":
      return buildBoulderStat(year, []);
    case "one":
      return buildBoulderStat(year, oneBoulderSession);
    default:
      return boulderStat;
  }
}

export function getStepsStat(mode: DataMode): typeof stepsStat {
  const now = new Date();
  switch (mode) {
    case "worst":
      return buildStepsStat(now, worstWalks);
    case "empty":
      return buildStepsStat(now, []);
    case "one":
      return buildStepsStat(now, oneWalk);
    default:
      return stepsStat;
  }
}
