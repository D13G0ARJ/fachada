<div align="center">

<img src="docs/media/hero.jpg" alt="Website of a fictional watchmaker, with the movement open and its gears in view" width="100%">

# Fachada

**Interfaces that look like your business, not like an AI made them.**

[![Tests](https://github.com/D13G0ARJ/fachada/actions/workflows/tests.yml/badge.svg)](https://github.com/D13G0ARJ/fachada/actions/workflows/tests.yml)
![Node 22+](https://img.shields.io/badge/Node-22%2B-11151f)
![MIT license](https://img.shields.io/badge/license-MIT-11151f)

[Español](README.md) · **English**

</div>

Fachada is a skill for [Claude Code](https://claude.com/claude-code) that designs and builds frontend: websites, dashboards, logins, points of sale and apps, on phone, tablet and desktop.

Before drawing anything it studies what your system is about: who uses it, where, how rushed they are and what objects belong to that trade. The color, the type and one visual centerpiece that would only make sense in that business come from there. Then it checks the result in a real browser.

The skill's instructions are written in Spanish. Claude follows them just as well when you ask in English, and builds the interface in your language.

## Made with Fachada

Every business is fictional. To try them, download the repository and open the `index.html` in each folder of [examples](examples): nothing to install. Their interfaces are in Spanish.

<table>
<tr>
<td colspan="2"><img src="docs/media/watch.webp" alt="The watch comes apart layer by layer while scrolling"><br><b><a href="examples/relojeria">Watchmaker</a>.</b> Scroll down and the watch comes apart. Every wheel has the tooth count it would really need.</td>
</tr>
<tr>
<td colspan="2"><img src="docs/media/wind-farm.jpg" alt="Control room of an offshore wind farm, with the turbines and their wakes over the sea"><br><b><a href="examples/parque-eolico">Wind farm</a>.</b> The map is the farm itself: you can see which turbine takes wind from which.</td>
</tr>
<tr>
<td width="50%"><img src="docs/media/container-yard.jpg" alt="Container yard in three dimensions, with one container highlighted in its stack"><br><b><a href="examples/patio-contenedores">Container yard</a>.</b> Look up a container and it shows which ones must move to get it out.</td>
<td width="50%"><img src="docs/media/cold-room.jpg" alt="Sign-in for a cold storage warehouse seen through a strip curtain"><br><b><a href="examples/cuarto-frio">Cold storage</a>.</b> Signing in means walking through the strip curtain.</td>
</tr>
<tr>
<td><img src="docs/media/hardware-store.jpg" alt="Sign-in for a hardware store with a board of screws sorted by size"><br><b>Hardware store.</b> The sample board, every screw at its true size. Built on Laravel and Vue; picture only.</td>
<td><img src="docs/media/phones.jpg" alt="Three of the examples on a phone"><br><b>On a phone.</b> The same idea, composed again for the hand.</td>
</tr>
</table>

## What you get

| | |
| --- | --- |
| **A direction with a reason** | It first discards the predictable answer, then tells you what it chose and why. |
| **One piece worth remembering** | Light, material and motion focused in a single place. Everything else stays quiet and precise. |
| **Five options, if you ask** | Working ones you can open and choose from. Not sketches. |
| **Actually fast** | First you see it, then you use it, then it impresses. With measured limits on weight and time. |
| **Tidy code** | Small components that respect the structure and components you already have. |
| **A jury that didn't design it** | Another agent judges only the screenshots, without knowing the intent. |
| **A memory of your taste** | It notes what you approve and reject, and avoids repeating the look of your earlier projects. |

## Install

From Claude Code:

```
/plugin marketplace add D13G0ARJ/fachada
/plugin install fachada@fachada
```

To see what it builds it needs [Node 22](https://nodejs.org) or later and Chrome or Edge. Claude installs the rest the first time.

<details>
<summary>Install without the plugin</summary>

```bash
git clone https://github.com/D13G0ARJ/fachada && cd fachada
node scripts/sync.mjs
npm install --prefix ~/.claude/skills/fachada/scripts
```

This copies the skill to `~/.claude/skills/fachada`. Run the second step again to update it.

</details>

## Use it

Ask for what you need in your own words:

> Build the login for this system, with animations.

> Improve this dashboard. It looks AI-made.

> Give me 5 options for the home screen.

> I want it at the level of this page: https://…

> This form is hard to use on a phone.

Small fixes go straight to the code. The full process is saved for when the look is being decided.

## How it works

```mermaid
flowchart LR
  A[Studies<br>the trade] --> B[Decides the<br>direction]
  B --> C[Builds and<br>animates]
  C --> D[Checks it in<br>the browser]
  D --> E[Independent<br>jury]
  E -->|fixes| C
```

The checks also work on their own, on any website. Their output is in Spanish:

```bash
cd skills/fachada/scripts && npm install

node revisar.mjs https://example.com              # six sizes: overflow, contrast, touch targets
node revisar.mjs https://example.com --lento      # a modest phone on a weak connection
node revisar.mjs https://example.com --tabulador  # keyboard only
node revisar.mjs https://example.com --estres     # very long names and huge figures
node revisar.mjs https://example.com --pelicula   # an animation, frame by frame
node detectar.mjs ../../../src                    # signs of a generic interface in the code
```

## What's in the repository

```
skills/fachada/
  SKILL.md        the process, step by step
  references/     guides Claude opens only when it needs them
  assets/         dependency-free effects engine, GSAP for Vue and base styles
  scripts/        screenshots, measurements and analysis
examples/         the examples above, with their code
tests/            tests for the skill, the engine and the checkers
```

## What it doesn't do

- **It doesn't replace testing on a real phone.** It measures in a desktop browser that imitates sizes; gestures and smoothness have to be felt.
- **It checks in Chrome and Edge.** Safari and Firefox are up to you.
- **It doesn't invent proof.** Missing clients, awards and testimonials are flagged as pending.

## Contributing

Reports and improvements are welcome. Before sending a change:

```bash
npm install --prefix skills/fachada/scripts
npm test
```

The ideas and sources behind it are in [CREDITOS.md](skills/fachada/CREDITOS.md).

## License

[MIT](LICENSE). What you build with it is yours.
