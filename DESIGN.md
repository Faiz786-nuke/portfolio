---
version: alpha
name: Faishal Imtiaz Portfolio
description: A realistic circuit board that works as the index of a portfolio.
colors:
  primary: "#141216"
  on-primary: "#FFFFFF"
  board: "#0F7A44"
  trace: "#56B981"
  tin: "#D5D8DA"
  paste: "#8B9296"
  pad: "#D4AF57"
  on-pad: "#141216"
  chip: "#39353D"
  on-chip: "#FFFFFF"
  surface: "#FFFFFF"
  surface-alt: "#F5F3EE"
  on-surface: "#141216"
  muted: "#5F5A63"
  line: "#DDD8CF"
  error: "#B3261E"
  on-error: "#FFFFFF"
  dark:
    primary: "#1A171D"
    surface: "#0C0B0D"
    surface-alt: "#171519"
    on-surface: "#F3F0EA"
    muted: "#ADA7B0"
    line: "#36313A"
    link: "#E3C777"
    error: "#FFB4AB"
typography:
  display:
    fontFamily: Barlow Semi Condensed
    fontSize: 120px
    fontWeight: 700
    lineHeight: 0.95
  headline-lg:
    fontFamily: Barlow Semi Condensed
    fontSize: 72px
    fontWeight: 600
    lineHeight: 1
  title:
    fontFamily: Barlow Semi Condensed
    fontSize: 44px
    fontWeight: 600
    lineHeight: 1.05
  headline-md:
    fontFamily: Barlow Semi Condensed
    fontSize: 26px
    fontWeight: 600
    lineHeight: 1.2
  body-lg:
    fontFamily: Barlow
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.5
  body-md:
    fontFamily: Barlow
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.6
  label-md:
    fontFamily: Barlow
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.3
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 48px
  section: 96px
rounded:
  sm: 4px
  md: 8px
  lg: 24px
motion:
  quick:
    duration: 150ms
    timingFunction: ease-out
  trace:
    duration: 900ms
    timingFunction: ease-in-out
  reveal:
    duration: 700ms
    timingFunction: cubic-bezier(0.2, 0.8, 0.2, 1)
  spring:
    duration: 450ms
    timingFunction: cubic-bezier(0.3, 1.5, 0.5, 1)
  signal:
    duration: 1400ms
    timingFunction: linear
components:
  hero:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.display}"
    padding: 48px
  button-primary:
    backgroundColor: "{colors.pad}"
    textColor: "{colors.on-pad}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
    padding: 14px
    height: 48px
  button-primary-hover:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
    padding: 14px
    height: 48px
  board-chip:
    backgroundColor: "{colors.chip}"
    textColor: "{colors.on-chip}"
    typography: "{typography.headline-md}"
    rounded: "{rounded.sm}"
    padding: 16px
  board-chip-hover:
    backgroundColor: "{colors.pad}"
    textColor: "{colors.on-pad}"
  demo-panel:
    backgroundColor: "{colors.surface-alt}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    padding: 24px
  test-cell-fail:
    backgroundColor: "{colors.error}"
    textColor: "{colors.on-error}"
    rounded: "{rounded.sm}"
    size: 16px
  caption:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.label-md}"
---

## Overview

Two readers use this site. HR gives it ten seconds, usually on a phone. An interviewer reads one or two projects closely on a laptop. Both should find what they need without hunting.

The idea is a circuit board, because both internships were in electronics manufacturing. The board in the hero is the site's index. It should look like a photograph of a real one: green solder mask, silver solder, black chips with names printed on them, lit like a product shot. It's switched on, so signals run through the copper, and it can be picked up and turned. Everything else on the page moves for a reason too, because it shows how a project works or where the reader is.

It should feel alive and precise, like a good piece of equipment that has just been powered up.

## Colors

Black, white and gold. Simple, sleek and a little royal. The page itself uses no green or blue. The only green is the circuit board, because that's the colour a real one is.

- **Primary (#141216):** near-black. Fills the top bar, the hero and the contact section, and colours links on white, always underlined.
- **Pad (#D4AF57):** gold. The main button, the switches and the active step. The only accent. Never gold text on white.
- **Board (#0F7A44), trace (#56B981), tin (#D5D8DA) and paste (#8B9296):** the circuit board, in 3D and in the PCB line. Green solder mask, copper under it, bare solder and solder paste. Never gold, never text, never used for anything else.
- **Chip (#39353D):** parts, filter buttons and labels on the drawing.
- **Surface (#FFFFFF) and surface alt (#F5F3EE):** reading sections and demo panels.
- **Error (#B3261E):** failed test cells only, always with a cross or the word "Fail".
- **Dark theme:** use the `dark` group. The room lights go down and the board's own lights stay on. Links turn pale gold (#E3C777).

## Typography

Barlow Semi Condensed for headings, because it looks like the lettering printed on equipment. Barlow for everything else. Sentence case everywhere. Display is for the name only, headline-lg for sections and title for project names. On phones, display drops to 56px, headline-lg to 40px and title to 34px, and they scale with the window in between. Body lines stay under 70 characters. No text below 15px.

## Layout

An 8px scale. Colour bands run the full width and content stops at 1200px. Side gutters are 16px on phones and 48px on laptops. Sections are 96px apart, or 56px on phones.

In the hero, text takes the left 42% and the board fills the right. Below 800px the board sits under the text. Name, role and the main button must be visible on a phone without scrolling.

A bar stays at the top with the section links and two switches, Lights and Motion. On laptops a copper line runs down the left gutter and fills as the reader scrolls, with a pad at each project and section.

Projects are full-width rows with text beside a picture and a demo. The shorter side stays in view while the longer one scrolls. They are not a grid of identical cards.

## Elevation & Depth

The board is the only thing on the page with depth. It's rendered in 3D, with real reflections and shadows from one studio light at the top left. Everything else is flat, with no shadows, so the board stands out. Sections are separated by colour or a 1px line.

## Shapes

4px corners on buttons and chips, 8px on demo panels and screenshots, Traces turn at 45 degrees, never in curves.

## Motion & Micro-interaction

- **Power-up:** on load the board swings up, the parts drop onto it, the lens opens and the name rises letter by letter. Name, role and main button are readable within a second.
- **Signals:** pulses of light keep running along the copper while the board is on screen. The light drifts, so reflections slide along the metal.
- **Parts:** hovering or focusing one lifts it off the board and lights its copper. Dragging anywhere turns the whole board, and it settles back after a moment.
- **Lights:** the switch, or a click on the lens, changes the theme in a circle that spreads from where it was pressed, while the light on the board dims or comes up.
- **Scrolling:** headings, text and pictures arrive once, from below, over 700ms. The copper line moves with the scroll.
- **Pictures:** a round loupe magnifies a screenshot under the pointer. Screenshots stay light in both themes.
- **PCB line:** it runs through once by itself when it comes into view, with a Stop button. After that it moves only when someone presses something.
- **Demos:** they start when someone presses a button, and pieces travel from where they were to where they end up.
- **Motion switch:** it stops all of this at once and is remembered. It starts off for anyone who asks their device for reduced motion. With it off, everything is visible and demos jump to their result.
- Move things with transform, opacity and clip-path, so scrolling stays smooth. The exceptions are the 3D board, which draws itself, and short colour changes.

## Voice & Content Strategy

First person, short sentences, contractions. Each project opens with what it does in one sentence, then the decisions worth asking about, then my part. Buttons say what they do: "View certificate", "Copy email", "Run test". Limits are stated plainly, such as "Only run in simulation so far".

## Components

- **Board index:** a 3D board with a camera lens in the middle, four chips for the projects and two metal cans for the internships. Names are printed on the parts, and a real link sits over each one. If 3D isn't available, a still picture and plain buttons take its place. Labels stay at 15px or larger on a 360px screen.
- **Buttons:** one gold button per section at most. "Copy email" changes to "Copied" for two seconds.
- **Project row:** name, one-line summary, picture or demo, up to three decisions, tools, my part, link.
- **Switch:** Lights and Motion in the top bar. A button with a word and a sliding pad, never an icon alone.
- **PCB line:** below the internships, one board seen from above travels through seven machines, from laser marking to post AOI, and changes at each one. The steps are numbered because their order matters. Every step's name and sentence is always visible, and pressing one jumps the board there. It shows the usual process, never a customer's line.
- **Skill filter:** chips that show only the tools used in one place.
- **Parameter lists:** under the Dashcam Tester, ICT and FCT side by side, each group with its count. The counts add up to 150 and 90.
- **Demo panel:** controls on top, result below in words as well as colour, and a line saying it's a simplified version.
- **Certificate viewer:** opens over the page, closes with Escape, a Close button or a click outside, then returns focus to the button that opened it.

## Do's and Don'ts

- Do keep text contrast at 4.5:1 or better in both themes.
- Do make every control at least 44px tall with a visible focus ring.
- Do show pass and fail with a word or symbol as well as colour.
- Do keep every fact readable with motion off and with JavaScript off.
- Don't move anything in a loop without the Motion switch being able to stop it.
- Don't repeat the circuit board as a background in other sections. The copper line in the gutter is the only copper outside the hero.
- Don't use gradients, glass effects or glows on the page itself. Light belongs to the board.
- Don't use emoji icons or skill percentage bars.
- Don't use all-caps labels, numbered section headings or a slogan in the hero.
