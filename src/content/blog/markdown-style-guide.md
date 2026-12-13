---
title: Markdown Style Guide
description: A working reference for the syntax this journal supports, written in the syntax it describes.
pubDate: 2026-04-04
---

This page is both a reference and a test. Every element below is rendered by the same pipeline that renders a real entry, so if something looks wrong here, it is probably wrong everywhere. The source file is short enough to read alongside the page: open it in the editor and compare the marks with the result.

## Headings

The title at the top of the page comes from the frontmatter, so body headings start at `##`. Use `###` and `####` to break up a long section. Deeper levels exist, but a journal entry rarely needs more than three tiers; if it does, the section probably wants to be two entries.

### A third-level heading

Third-level headings sit closer to the text they introduce and take less space above them.

#### A fourth-level heading

Fourth-level headings are for small turns inside a section, such as a list of materials or a change of scene.

## Text and emphasis

Paragraphs are separated by a blank line. Within a paragraph, *italics* carry emphasis and **bold** carries insistence. Use ***both*** sparingly, when a sentence has already given up on being subtle. Strikethrough is written with ~~two tildes~~ and is best reserved for corrections that are worth showing.

Inline code looks like `pubDate` or `formatLogDate()`. It is the right choice for field names, file paths, commands and anything else that must be read literally. Escape a character with a backslash when it would otherwise be markup: \*this stays inside the asterisks\*.

Links use square brackets and parentheses: [the Astro documentation](https://docs.astro.build/). A bare URL between angle brackets becomes a link on its own: <https://astro.build/>. Descriptive link text is better than "click here", both for readers who skim and for anyone using a screen reader.

## Lists

Unordered lists are for things without a natural order. Keep items roughly parallel in length, and keep each one on a single line in the source when you can.

- A waterproof notebook
- Two pencils, one of them short
- A headlamp with fresh batteries
- Something to eat that does not mind being squashed

Ordered lists are for sequences, and the numbers are renumbered automatically. Start every item at `1.` if you like; the renderer will count for you.

1. Fill the stove.
2. Light it and leave the damper open.
3. Wait until the metal ticks.
4. Close the damper halfway.

Lists nest with four spaces of indentation. Mixed nesting works, though a list inside a list inside a list is usually a sign that a table would be clearer.

- The morning round
  - Water from the stream
  - Wood from under the eave
- The evening round
  1. Sweep the floor
  2. Bank the fire
  3. Write the day down

Task lists are supported and render as disabled checkboxes, which makes them useful for a packing list but not for anything interactive.

- [x] Patch the left boot
- [x] Rewaterproof the jacket
- [ ] Replace the map

## Quotes

Blockquotes are written with a leading `>`. They are for words that belong to someone else, or to an earlier version of yourself: a line from a logbook, a sign at a trailhead, a sentence copied out of a book.

> The thing to be known grows with the knowing.

A blank quoted line separates paragraphs inside the same blockquote.

> Water at the second bridge.
>
> Do not trust the forecast above the treeline.

Nesting a quote inside a quote uses two angle brackets. It is rarely necessary, and it is included here only so that the reference is complete.

> The warden's note read:
>
> > Leave the east shutter open a crack.

## Tables

Tables need a header row, a delimiter row, and then the body. Alignment is set with colons in the delimiter: `:---` for left, `:---:` for centre and `---:` for right. Alignment is a hint for the reader, not a rule about the content, so keep columns narrow enough to scan.

| Item | Weight | Notes |
| :--- | ---: | :--- |
| Shelter | 1.4 kg | Two poles, one peg missing |
| Sleeping bag | 900 g | Rated to zero, tested to five |
| Stove and fuel | 620 g | Half a bottle left |
| Food, three days | 2.1 kg | Includes the sad onion |

Numbers in a table read best right-aligned; short labels read best left-aligned; anything longer than a sentence belongs in a paragraph under the table instead. Cells can hold inline markup like `code`, **bold** and [links](https://docs.astro.build/), but not block-level elements.

## Code

Inline code handles single identifiers. Anything that spans several lines goes in a fenced block, with the language named after the opening fence so the highlighter knows what it is looking at.

```js
const gaps = readings
  .map((value, index) => value - readings[index - 1])
  .filter((gap) => gap > 0);

console.log(`Longest climb: ${Math.max(...gaps)} m`);
```

Stylesheets are highlighted the same way, which is handy when a note is mostly about one property.

```css
.journal {
  max-width: 47rem;
  padding-inline: clamp(1.25rem, 5vw, 3.1rem);
  background: var(--j-paper);
}
```

Commands and paths belong in a plain fenced block or in `bash`. A block without a language is left unhighlighted, which is the honest choice for output that is not code at all.

```bash
bun run build
```

Keep lines under about eighty characters. A code block scrolls sideways rather than wrapping, and a horizontal scrollbar in the middle of a page is a small unkindness.

## Images

Images resolve relative to the entry file, not to the site root, and they must point into the album folder with a `../album/<work>/<file>` path. A path containing spaces goes between angle brackets, exactly as written on disk:

```md
![Moon above the ridge](<../album/moonrise/Moon above the ridge.webp>)
```

Rendered, it looks like this:

![Moon above the ridge](<../album/moonrise/Moon above the ridge.webp>)

There is no figure or caption element in the output, so a caption is an italic paragraph directly under the image, separated by a blank line. Alt text should describe what is visible rather than repeat the caption; the two serve different readers.

*The ridge at moonrise, taken from the hut door.*

## Rules, footnotes and frontmatter

A horizontal rule is three hyphens on their own line, and it is useful for separating an entry from an appended note.

---

Footnotes are written inline and defined anywhere in the file.[^note] They keep a digression out of the paragraph without losing it entirely.

[^note]: The definition can sit at the bottom of the source; the renderer moves it into the notes section at the end of the page.

Frontmatter is plain YAML between two fences, and only these fields are read:

```yaml
title: Three Days in the Mountains
description: One sentence for the index and the page metadata.
pubDate: 2026-04-06
updatedDate: 2026-04-07
draft: false
```

`title` and `description` are required, `pubDate` drives the ordering on the journal page, and `draft: true` hides an entry from the production build while leaving it visible in development. `heroImage` accepts a path relative to the entry and renders above the body.

That is the whole vocabulary. When in doubt, use less: a paragraph, a heading and a good photograph will carry more than three kinds of emphasis and a table of contents.
