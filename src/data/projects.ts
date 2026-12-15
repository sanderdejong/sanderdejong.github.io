import type { ImageMetadata } from "astro";
import trailNotebookImg from "../assets/projects/trail-notebook.jpg";
import deployLogImg from "../assets/projects/deploy-log.jpg";
import readingShelfImg from "../assets/projects/reading-shelf.jpg";

export interface ProjectImage {
  src: ImageMetadata;
  alt: string;
  fit?: "cover" | "contain";
  position?: string;
}

export interface Project {
  slug: string;
  title: string;
  description: string;
  tags: string[];
  websiteUrl?: string;
  githubUrl?: string;
  image?: ProjectImage;
}

export const getMonogram = (title: string) =>
  title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

export const projects: Project[] = [
  {
    slug: "trail-notebook",
    title: "Trail notebook",
    description:
      "A notebook for planning hikes and remembering what the map leaves out. Save a route, mark useful waypoints, and jot down trail conditions, water stops, or the turn you missed. View past hikes by area when you want to go back.",
    tags: ["Astro", "TypeScript", "Leaflet", "IndexedDB"],
    // TODO: add websiteUrl / githubUrl once real project content is ready
    image: {
      src: trailNotebookImg,
      alt: "Wooden staircase steps climbing through a misty forest trail",
      position: "45% 60%",
    },
  },
  {
    slug: "deploy-log",
    title: "Deploy log",
    description:
      "A searchable deployment history that brings together the commit, environment, and outcome for every release. Compare runs across environments and follow the record back to the change that shipped.",
    tags: ["Java", "AWS Lambda", "DynamoDB", "Terraform"],
    // TODO: add githubUrl once real project content is ready
    image: {
      src: deployLogImg,
      alt: "Close-up of a silver laptop resting on a wooden desk",
      position: "60% 50%",
    },
  },
  {
    slug: "reading-shelf",
    title: "Reading shelf",
    description:
      "A personal reading log for keeping track of books, saving notes, and finding something to read next.",
    tags: ["TypeScript", "SQLite", "HTML", "CSS"],
    image: {
      src: readingShelfImg,
      alt: "Narrow aisle between tall wooden bookshelves lined with books",
      position: "50% 50%",
    },
  },
];
