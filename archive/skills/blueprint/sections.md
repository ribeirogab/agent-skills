# Sections of `blueprint.html`

`blueprint.html` is the source of the page, the video and the agents that build from it. You write its content as an HTML fragment; `build_page.py` wraps it into the page, with the styles, the table of contents, the change legends, the folding of tree directories, the glossary hints, the diagram viewer and Mermaid. On a built page, edit only the content between `<main class="design" id="design">` and its `</main>`; the build regenerates the rest.

Keep the section headings below in English. Write everything else in the language of your conversation with the user, and every name (file, table, column, route, command, screen) exactly as the code spells it. Skip a section the change does not touch. A section that applies only to some changes says when it applies, so the change decides which sections the page has. The video narrates Summary, How it works, Architecture, Screens, Numbers, Data model, Contracts, Edge cases, Risks and Decided for you. Every section except Summary, Out of scope and Extra context for agents opens with a takeaway: one sentence that states what the section shows, as a fact ("One process owns all the data."), never as a description of the section.

## Writing for the reader

The visible sections are for the user, who reads the page once before approving it. The reader knows the product and the goal, but not this code. Put the conclusion first. One idea per sentence, about 20 words or fewer, active voice, present tense. A sentence names at most three items; four or more go into a list. One term for one concept, every time. Say what changes and why; implementation detail goes into Extra context for agents.

## Markup

- Open with one `<h1>` (the title of the change, which also titles the page) and one `<p class="lede">` that states the change in one or two plain sentences.
- Wrap each section in `<section data-anchor="section:<key>">` with one `<h2>` heading.
- Give a `data-anchor` to each decision, tree entry, table row, diagram, screen, risk and scope item, as `<kind>:<key>` from stable names: `decision:d1`, `file:src/orders/status.ts`, `component:OrderStatusBadge`, `entity:Order`, `column:Order.status`, `diagram:architecture`, `screen:checkout`, `number:monthly-revenue`, `contract:order-paid`, `case:empty-cart`, `risk:double-charge`.
- Mark change state with `data-change="added|changed|removed|moved|unchanged"` on tree entries and table rows. The page draws the marker (`+ ~ − →`) and a one-line legend under the takeaway of each section that uses markers.
- Write each diagram as `<script type="text/x-mermaid" data-anchor="diagram:<key>" data-caption="<one line>">…</script>`, with a caption that states what the diagram shows as a conclusion. The script element keeps `<`, `>` and `&` literal, so write Mermaid as is.

| Component | Markup |
| --- | --- |
| Takeaway | `<p class="takeaway">`, the first element after the section's `<h2>` |
| Before and after | `<div class="before-after"><div><h3>today label</h3><ul>…</ul></div><div><h3>after label</h3><ul>…</ul></div></div>`, with both labels in the language of the conversation |
| Screen pair | a before-and-after block with `data-anchor="screen:<name>"`, and in each half an `<img src="screens/<name>-<state>.png" alt="<what the screen shows, with the texts that change>">` in place of the list. The files sit in `<folder>/screens/` |
| Steps | `<ol class="story">` with one `<li>` per step |
| File or component tree | `<ul class="tree">`; directory `<li class="dir"><code>src/orders/</code><ul>…</ul></li>`; entry `<li data-anchor="file:<path>" data-change="…"><code>name</code><span class="note">responsibility or change</span></li>` |
| Table | `<table>` with `<thead>`; anchored rows `<tr data-anchor="…" data-change="…">` |
| Risk list | `<ul class="risks">`, each `<li data-anchor="risk:<key>">` with the risk and a `<p class="mitigation">` |
| Closed block | `<details class="more"><summary>label</summary>…</details>`, closed until the reader opens it. Never put a diagram inside it, because a closed diagram does not draw |
| Query | a closed block with the query or command in `<pre><code>`, under the table it fills |
| Callout | `<aside class="callout">`, or `class="callout warning"` for a hazard |

## Sections

1. **`section:summary`, `Summary`:** what changes, for a reader who reads nothing else. No takeaway. A before-and-after block: two to four short lines each on what happens now and the problem it causes, and on what happens after and the goal it meets. Then the highest risk of the change and its mitigation, in one `<aside class="callout warning">`, when the change has one.
2. **`section:decided-for-you`, `Decided for you`:** each choice you made because the conversation left it open, as a table with the columns `#`, `Decision`, `Why` and `Override`. `Why` names the principle that decided it when one did, or the probe, the convention or the reason. `Override` quotes the words the user types to choose the other way. Each row is `<tr data-anchor="decision:dN">`. The page highlights this section.
3. **`section:how-it-works`, `How it works`:** always. The behavior after the change, as steps, as the people or systems that meet it see it. Name each rule with its real values, such as prices, limits and states. Walk one worked example from real data, such as an order or a request, through the steps. Screens and Numbers reuse it.
4. **`section:screens`, `Screens`:** when the change alters what a person sees or reads. One screen pair per screen, email or message, in the order the person meets them, with a sentence under it that quotes the texts that change. An after you built says "mock-up" in its label. When no screen could be captured, a table of the texts today and after.
5. **`section:numbers`, `Numbers`:** when the change moves money or volume, changes how many records, people or requests meet a behavior, or touches records that exist today. The figures from step 2 of the skill, in tables, with the period and the date of the query. A query block under each table. A warning callout when a number differs from one the conversation accepted.
6. **`section:architecture`, `Architecture`:** one Mermaid `flowchart` of the components the change touches and how they talk, in their target state. At most 12 nodes in the first diagram; draw an overview first when there are more. Group components into shallow subgraphs by responsibility or system boundary. Append `:::added`, `:::changed` or `:::removed` to a node the change touches. Label each edge with the mechanism and the operation: `POST /orders`, `SQL UPDATE`, `SendMessage · OrderPaid`. Add a Mermaid `sequenceDiagram` after it only when order, retries or transactions decide the behavior.
7. **`section:changes`, `Changes`:** the planned files on their real paths, as a tree. Show only the directories on the path to a change. A `changed`, `removed` or `moved` entry names a path that exists today; a `moved` entry notes its old path. Give each entry a note of about 12 words; a new route, message or job is named in its note. Include the tests, migrations and configuration the change needs. One tree per repository, with the repository name as its root.
8. **`section:data-model`, `Data model`:** a Mermaid `erDiagram` of the touched entities and their direct neighbors, with `"added"` or `"changed"` as the comment of each touched attribute. Then a table with one `column:<Entity>.<column>` row per added, changed or removed column (entity, column, type and constraints, migration note), and the migration notes: additive or destructive, backfill, defaults, indexes, deploy order.
9. **`section:contracts`, `Contracts`:** when the change adds or changes a route, message, job, webhook or call between systems. A table with one `contract:<key>` row per contract: the contract, who sends and who receives it, what changes, and whether today's callers keep working. Payloads go into Extra context for agents.
10. **`section:edge-cases`, `Edge cases`:** each state or input the change must handle, as a table of the case and the expected behavior, one `case:<key>` row each.
11. **`section:delivery`, `Delivery`:** always. The units of work in order, as steps, each ending in its check. Then the tests, as the behaviors they check, and the proof on the real app. Then the deploy order when it matters.
12. **`section:risks`, `Risks`:** every risk with its mitigation, highest impact first, as a risk list. Summary keeps the highest one.
13. **`section:out-of-scope`, `Out of scope`:** what this change leaves out, as a plain list with one `scope:<key>` anchor per item.
14. **`section:agent-context`, `Extra context for agents`:** everything the agent that implements the change needs, for an agent that reads only this file, after the conversation is gone. No takeaway. Write it in Markdown inside one `<script type="text/markdown">` after the `<h2>`; the script keeps `<`, `>` and `&` literal, so write code as is, and write `<\/script` for the one string that would close it. The page shows it as a closed block of raw Markdown. Give each part below a `##` heading with its name, in this order, and skip a part only when it has nothing to say. There is no length limit: more context is better here. Write exact names, paths with line numbers, signatures and code. Mark each inference as an inference. In the parts Edge cases, Order of work, Testing and proof and Risks, write only what the visible sections leave out: commands, fixtures, code and line pointers.
   - **Decided by you:** each decision the conversation settled, with the user's words.
   - **Terms:** the glossary terms the change uses, as `GLOSSARY.md` defines them, plus each other term an agent may not know.
   - **Code today:** how the touched code works today, with file and line pointers. Copy the parts of `facts-how.md` that matter, not a pointer to it.
   - **Why it is this way:** the commits, pull requests and issues behind the touched code, with the authors' words. Copy the parts of `facts-why.md` that matter.
   - **Design:** the picked design: types, signatures, module boundaries and the data flow, with code blocks, and the principles that decided it.
   - **Rejected designs:** each design you considered and rejected, and why, so the agent does not pick it again.
   - **File by file:** for each entry of Changes, what changes in it: functions, types, signatures, and a code sketch where it helps.
   - **Contracts:** each new or changed route, message, job or webhook: the payload shape, auth, errors and idempotency.
   - **Data and migrations:** the migration itself, backfill, defaults, indexes, locks and the deploy order.
   - **Edge cases:** each state or input the change must handle, and the expected behavior.
   - **Order of work:** small units, each ending in a check, in the order that proves the work. The agent that implements decides the pull requests.
   - **Testing and proof:** each test to write, as the behavior it checks from the outside; the fixtures and the similar tests to follow; the repository's commands that run them; and how to prove the change on the real app.
   - **Conventions:** the rules from `AGENTS.md`, `CLAUDE.md`, `docs/` and the ADRs that apply to this change.
   - **Risks:** every risk with its mitigation, highest impact first.
   - **Unproven:** what the probes did not settle.
   - **Sources:** the paths of `brief.md`, the facts files, `rubric.md` and the drafts, and the links of the issue, pull requests and docs you read.
