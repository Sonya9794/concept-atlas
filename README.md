# Concept Atlas

Concept Atlas is an interactive map for studying how mathematical ideas relate.

## Development Approach

This project is developed using AI-assisted coding with OpenAI Codex (GPT 5.6-Sol Medium). I define project purpose and requirements, generate and choose ideas, guide feature development, review versions, and study the application's architecture to understand how its components work together.

The project is a work in progress. The current version is 1.1, and planned improvements include additional features (editing, subjects, flagging, reference mode) and deployment. I am also planning to receive user feedback from peers who will try out Concept Atlas for varying subjects, including different levels of math.

## Motivation

This project is inspired by how I study for Math 55, prepare for PSets, and think through proofs for my PSets. To come up with solutions for the PSets, I often work backwards through connected concepts until I find a train of thought that solves the question. To that end, I currently handwrite a mental map of relevant concepts and draw arrows and annotations explaining what concepts mean and how they are connected, and reference this mental map as I work. 

With that in mind, I have 2 main goals motivating this project. The first is to learn how to productively code with AI. The second is to create a website or app that I, and potentially others, genuinely use to aid in studies and mathematic conceptualization. Ultimately, I decided to have Codex assist me in developing a website for a more organized version of my mental map.

## Current status

Stage 1 establishes the React and TypeScript foundation, the map data model, and a selectable sample map with pan and zoom. Editing, persistence, and rendered LaTeX are intentionally reserved for later stages in the project brief.

## Local development

```sh
pnpm install
pnpm dev
```

The development server prints the local URL to open in a browser.

## Checks

```sh
pnpm lint
pnpm build
```

The production build is written to `dist/`.



README last updated: 10/25/26
