---
title: How browsers work
track: frontend
section: 01-internet
group: Internet
roadmap: https://roadmap.sh/frontend
status: draft
last_reviewed:
---

# How browsers work

> **TL;DR:** A browser turns a URL into a page you can use. It fetches the HTML, parses it into the DOM and the CSS into the CSSOM, combines them into a render tree, works out the layout, paints pixels and composites the layers onto the screen. JavaScript runs on the same main thread, so long scripts block both rendering and user input. Knowing this pipeline explains most frontend performance advice.

## Why it matters

Why does one script make a page appear blank for two seconds? Why does an animation stutter? Why does reading an element's height inside a loop make it slow? The answers are all in how the browser builds and updates a page. Performance tools like Lighthouse and the DevTools Performance panel only make sense once you know the steps.

## How it works

### 1. Navigation

When you enter a URL, the browser checks its caches, looks up the domain with DNS, opens a connection (TCP and TLS, or QUIC), sends an HTTP request and starts receiving the HTML. Modern browsers split this work across processes: in Chrome, a browser process handles the address bar and the network, and each site's pages run in their own **renderer process**, so a crashing or malicious tab can't take down or read the others.

### 2. Building the page

![The rendering pipeline: from HTML and CSS to pixels on screen](diagrams/rendering-pipeline.drawio.svg)

HTML and CSS are built into two trees that combine into what actually gets drawn; JavaScript can change either tree, which can restart the later steps.

1. **Parse HTML into the DOM.** The HTML is parsed as it arrives, piece by piece, into the *Document Object Model*: a tree of elements. A *preload scanner* looks ahead for images, styles and scripts so they can start downloading early.
2. **Parse CSS into the CSSOM.** All styles are parsed into the *CSS Object Model*. CSS is **render-blocking**: the browser won't paint until the CSS it knows about has loaded, so pages don't flash unstyled.
3. **Run JavaScript.** A plain `<script>` stops HTML parsing until it has downloaded and run, because it might change the document. `defer` and `async` avoid that (see below).
4. **Build the render tree.** The DOM and CSSOM are combined into the elements that will actually be shown, with their computed styles. Elements with `display: none` are left out.
5. **Layout.** The browser calculates each element's size and position. Changing sizes later means doing layout again (*reflow*).
6. **Paint.** Text, colours, borders and images are drawn into layers.
7. **Composite.** The layers are combined, often on the GPU, into the final image. Changes to `transform` and `opacity` can often skip layout and paint and go straight to compositing, which is why smooth animations use them.

### 3. The main thread and the event loop

JavaScript, style calculation, layout and most painting share one **main thread**. The browser runs one task at a time from a queue (the *event loop*): a script, a click handler, a timer, a network callback. While a task runs, nothing else on the main thread can, including responding to clicks. Tasks over 50 ms are called *long tasks* and are what makes a page feel frozen.

### Script loading

| Tag | Downloads | Runs | Blocks HTML parsing? |
|---|---|---|---|
| `<script src>` | Immediately | As soon as downloaded | Yes, while downloading and running |
| `<script defer src>` | In parallel with parsing | After parsing finishes, in order | No |
| `<script async src>` | In parallel with parsing | As soon as downloaded, in any order | Only while running |
| `<script type="module" src>` | In parallel with parsing | Like `defer` by default | No |

### Browser engines

| Engine | Used by | JavaScript engine |
|---|---|---|
| Blink | Chrome, Edge, Opera, Brave and other Chromium-based browsers | V8 |
| WebKit | Safari, and most browsers on iOS | JavaScriptCore |
| Gecko | Firefox | SpiderMonkey |

Different engines occasionally behave differently, which is why sites are tested in more than one browser.

## In practice

Load scripts so they don't block the first render:

```html
<head>
  <link rel="stylesheet" href="/styles.css" />
  <!-- runs after the HTML is parsed, without blocking it -->
  <script defer src="/app.js"></script>
</head>
```

Avoid forcing layout repeatedly (*layout thrashing*). Reading a size right after changing styles makes the browser do layout immediately, every time:

```js
// Slow: each read forces a fresh layout because the previous line changed styles
for (const box of boxes) {
  box.style.width = `${container.offsetWidth / 2}px`;
}

// Better: read once, then write
const half = container.offsetWidth / 2;
for (const box of boxes) {
  box.style.width = `${half}px`;
}
```

To see the pipeline yourself, open DevTools, go to the **Performance** panel, record a page load, and look for *Parse HTML*, *Recalculate Style*, *Layout*, *Paint* and long tasks marked in red.

## My experience

> _For the owner to fill in: where I've used this, what surprised me, what I'd do differently._

## Pitfalls

- **Blocking scripts in the `<head>`.** A plain `<script>` there delays everything after it. Use `defer` or `type="module"`.
- **Huge CSS files.** All of it must load before the first paint. Split it, remove what's unused, and inline only the critical part when it really matters.
- **Layout thrashing.** Alternating style changes and size reads in a loop forces layout on every pass. Batch reads first, then writes.
- **Long tasks.** Heavy work in one go freezes the page. Split it up, move it to a Web Worker, or do it on the server.
- **Animating layout properties.** Animating `width`, `top` or `margin` redoes layout every frame; animate `transform` and `opacity` instead.

## Self-check

1. What's the difference between the DOM and the render tree?
2. When would you use `defer`, and when `async`?
3. Why can a JavaScript loop that runs for one second make a button stop responding?
4. Why are `transform` and `opacity` preferred for animations?

<details>
<summary>Answers</summary>

1. The DOM contains every element in the document. The render tree contains only what will be displayed, combined with computed styles; for example, elements with `display: none` are in the DOM but not the render tree.
2. `defer` for scripts that need the full DOM or depend on each other's order (most app code). `async` for independent scripts that don't care about order or the DOM, such as analytics.
3. JavaScript runs on the main thread, and the event loop runs one task at a time. Until the loop finishes, the click handler can't run and the page can't repaint.
4. Changes to them can usually be handled in the compositing step, skipping layout and paint, so the browser can animate them smoothly, often on the GPU.

</details>

## Related

- [How the internet works](how-the-internet-works.md): how the bytes reach the browser.
- [HTTP](http.md): the requests the browser makes for each resource.
- [Domain names and DNS](domain-names-and-dns.md): the first step of navigation.
- [Hosting](hosting.md): where the files come from.
- Measuring web performance and the DOM and events (later Frontend sections, not written yet).

## References

- [Populating the page: how browsers work (MDN)](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/How_browsers_work): navigation, parsing, rendering and interactivity.
- [Critical rendering path (MDN)](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Critical_rendering_path) and [Critical Rendering Path (web.dev)](https://web.dev/articles/critical-rendering-path): the steps from HTML to pixels and how to speed them up.
- [Inside look at modern web browser, part 1](https://developer.chrome.com/blog/inside-browser-part1), [part 2](https://developer.chrome.com/blog/inside-browser-part2) and [part 3](https://developer.chrome.com/blog/inside-browser-part3): Chrome's processes, navigation and rendering, explained by the Chrome team.
- [How browsers work (web.dev)](https://web.dev/articles/howbrowserswork): a deep dive into browser internals.
- [Inspect network activity (Chrome DevTools)](https://developer.chrome.com/docs/devtools/network): using the Network panel.
