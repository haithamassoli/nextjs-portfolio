# Haitham Assoli — Portfolio

My portfolio for web and mobile work, with project case studies, experience, and a way to get in touch. Browse it in [English](https://assoli.site/en) or [Arabic](https://assoli.site/ar).

![Preview of Haitham Assoli's portfolio homepage](public/og.png)

## Built with

Next.js 16, React 19, TypeScript, Tailwind CSS, and Motion. The site supports both left-to-right and right-to-left layouts, light and dark themes, and reduced-motion preferences.

## Run locally

```bash
npm ci
npm run dev
```

Open [http://localhost:3000/en](http://localhost:3000/en). For a production build, run `npm run build` followed by `npm run start`.

## Update the content

- Edit the bio and experience in [`src/content/profile.ts`](src/content/profile.ts).
- Edit project case studies in [`src/content/projects.ts`](src/content/projects.ts).
- Edit interface translations in [`src/libs/ui.ts`](src/libs/ui.ts).

## The journey at `/new`

`/en/new` and `/ar/new` hold a second design of the same portfolio: one day over Jordan, from Fajr to nightfall, in eight three.js scenes you fly between by scrolling. It has its own root layout and stylesheet, so it shares only content with the classic site.

- [`src/app/[lang]/new`](src/app/[lang]/new) has the routes. A project opens as a sheet over the scene, or as a page when its link is opened directly.
- [`src/journey/data.ts`](src/journey/data.ts) decides which project stands in which scene.
- [`src/journey/copy.ts`](src/journey/copy.ts) has the words the journey adds, in both languages.
- [`src/content/new-projects.ts`](src/content/new-projects.ts) has the projects that only the journey shows so far.
- [`src/journey/engine`](src/journey/engine) runs the scenes. In development, `__j.pin(world, stop)` in the console holds one still.

The pages are `noindex` while the classic site is the main one.

## Contact

[Website](https://assoli.site) · [GitHub](https://github.com/haithamassoli) · [LinkedIn](https://www.linkedin.com/in/haithamassoli/) · [Email](mailto:haitham.b.assoli@gmail.com)
