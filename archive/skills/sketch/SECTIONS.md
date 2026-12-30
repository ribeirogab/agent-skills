# Sections of `sketch.html`

You write the content of `sketch.html` as an HTML fragment, and `<skill>/page/build.py` wraps it into the page with the styles, the side menu, the change legends, the diagram viewer and Mermaid. On a built page, edit only what sits between `<main class="design" id="design">` and its `</main>`; the build makes the rest again.

## Writing for the reader

The reader knows the product and the goal, not this code, and reads the page once before the ok.

- Keep the section headings and the `Override` column header in English. Write the rest in the user's language, and every name (file, table, column, route, command, screen) as the code spells it.
- Conclusion first. One idea per sentence, about 20 words or fewer, active voice, present tense. Four items or more go into a list.
- One term for one concept, every time.
- Say what changes and why. Signatures, payloads and code stay out of the page.
- The page holds at most 1300 words, so it reads in about five minutes.
- Every section but Summary and Out of scope opens with a **takeaway**: one sentence that states what the section shows, as a fact ("A new table receives the copy."), never as a description of the section.

## Markup

- Open with one `<h1>`, the title of the change, and one `<p class="lede">` that states the change in one or two plain sentences.
- Wrap each section in `<section data-anchor="section:<key>">` with one `<h2>`.
- Give a `data-anchor` to each decision, tree entry, table row, diagram, screen, risk and scope item, as `<kind>:<key>`: `decision:d1`, `file:src/orders/status.ts`, `column:Order.status`, `diagram:architecture`, `screen:checkout`, `number:monthly-orders`, `risk:double-charge`, `scope:hub`.
- Mark change state with `data-change="added|changed|removed|moved"` on tree entries and table rows. The page draws the marker and its legend.
- Write each diagram as `<script type="text/x-mermaid" data-anchor="diagram:<key>" data-caption="<one line>">…</script>`, with a caption that states a conclusion. The script keeps `<`, `>` and `&` literal, so write Mermaid as is.

| Component | Markup |
| --- | --- |
| Takeaway | `<p class="takeaway">`, the first element after the `<h2>` |
| Before and after | `<div class="before-after"><div><h3>Today</h3><ul>…</ul></div><div><h3>After</h3><ul>…</ul></div></div>`, with both labels in the user's language |
| Screen pair | a before-and-after block with `data-anchor="screen:<name>"`, each half holding `<img src="screens/<name>-<state>.png" alt="<what the screen shows, with the texts that change>">`. A mock's label says it is a mock-up |
| Steps | `<ol class="story">`, one `<li>` per step |
| File tree | `<ul class="tree">`; directory `<li class="dir"><code>src/orders/</code><ul>…</ul></li>`; entry `<li data-anchor="file:<path>" data-change="…"><code>name</code><span class="note">the change</span></li>` |
| Table | `<table>` with `<thead>`; anchored rows `<tr data-anchor="…" data-change="…">` |
| Risk list | `<ul class="risks">`, each `<li data-anchor="risk:<key>">` with the risk and a `<p class="mitigation">` |
| Closed block | `<details class="more"><summary>label</summary>…</details>`. A diagram never goes inside it, because a closed diagram does not draw |
| Callout | `<aside class="callout">`, or `class="callout warning"` for a hazard |

## Sections

In this order. A section marked "when" appears only when the change calls for it; the others always appear. `check_sketch.py` refuses any other section.

1. **`section:summary`, `Summary`.** A before-and-after block: two to four short lines each, on what happens today and the problem it causes, and on what happens after. Then the highest risk and its mitigation in one `<aside class="callout warning">`, when the change has one.
2. **`section:decided-for-you`, `Decided for you`.** When you decided anything. A table with the columns `#`, Decision, Why and `Override`, the middle two in the user's language. Why names the probe, the convention, the principle or the reason. `Override` holds, in `<code>`, the short phrase the user sends to choose the other way. Each row is `<tr data-anchor="decision:dN">`. The page shows only `#` and Decision, and a click on a row opens its Why and `Override`.
3. **`section:how-it-works`, `How it works`.** The behavior after the change, as steps, as the people or systems that meet it see it. Name each rule with its real values. Walk one real example, such as an order or a request, through the steps.
4. **`section:screens`, `Screens`.** When the change alters what a person sees. One screen pair per screen, in the order the person meets them, with a sentence under it. When a design pull request will make the final screen, say so.
5. **`section:numbers`, `Numbers`.** When the change touches records that exist today, or moves money or volume. One table of measure and value, with the period. The queries go in a closed block under it, with the date they ran.
6. **`section:architecture`, `Architecture`.** When the change crosses more than one module or system. One Mermaid `flowchart` of at most 6 boxes in their target state, grouped in shallow subgraphs by system. Append `:::added`, `:::changed` or `:::removed` to a box the change touches. Label each edge with the mechanism, such as `SELECT, once`, `INSERT` or `GET /orders/:id`.
7. **`section:changes`, `Changes`.** The planned files on their real paths, one tree per repository with its name as the root. Show only the directories on the path to a change. A `changed`, `removed` or `moved` entry names a path that exists today, and a `moved` entry anchors on its old path. Each entry has a note of about 12 words. Include the migrations, tests and docs the change needs.
8. **`section:data-model`, `Data model`.** Whenever the change touches the database: a migration, a schema file or a new column. `check_sketch.py` fails a page whose Changes has a schema or migration path and no Data model. Three parts:
   - a Mermaid `erDiagram` of the touched tables and their direct neighbors, with `"added"` or `"changed"` as the comment of each touched attribute;
   - a table with the columns Entity, Column, Type and rule, and Note, in the user's language, one `<tr data-anchor="column:<Entity>.<column>" data-change="…">` per added, changed or removed column;
   - the migration notes, as a list: additive or destructive, how the data gets filled, the indexes, the deploy order, and how to undo it.
9. **`section:delivery`, `Delivery`.** The units of work in order, as steps. Each step ends in its check, written as "Done when …" in the user's language.
10. **`section:risks`, `Risks`.** When the change has any. Each risk with its mitigation, highest impact first. Summary keeps the highest one.
11. **`section:out-of-scope`, `Out of scope`.** What the change leaves out, one `scope:<key>` item each.
