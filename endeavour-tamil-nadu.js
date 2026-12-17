(() => {
  "use strict"

  // Claude version of the Endeavour shortlist. Comments and shortlists are
  // stored by the nisco-ai worker under page "endeavour-tn", keyed by each
  // listing's CarWale id, separately from the ChatGPT version's comments.
  const API = "https://nisco-ai.speedhome7852.workers.dev"
  const PAGE = "endeavour-tn"
  const PAGE_URL = "https://nisco-website.pages.dev/endeavour-tamil-nadu"
  const KEY_DEVICE = "nisco-device-id"
  const KEY_NAME = "nisco-name"
  const KEY_MINE = "nisco-endeavour-tn-shortlist"

  const $ = id => document.getElementById(id)
  const cards = Array.from(document.querySelectorAll("article.car"))
  const byItem = new Map(cards.map(card => [card.dataset.item, card]))
  let comments = new Map()
  let picks = new Map()
  let filter = "all"
  let loaded = false

  function store(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key)
      localStorage.setItem(key, value)
    } catch (error) { /* private mode: keep working without saving */ }
    return null
  }

  function newId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID()
    const b = new Uint8Array(16)
    crypto.getRandomValues(b)
    b[6] = (b[6] & 15) | 64
    b[8] = (b[8] & 63) | 128
    const h = Array.from(b, x => x.toString(16).padStart(2, "0")).join("")
    return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20)
  }

  const device = store(KEY_DEVICE) || newId()
  store(KEY_DEVICE, device)
  let mine = new Set()
  try { mine = new Set(JSON.parse(store(KEY_MINE) || "[]").filter(item => byItem.has(item))) } catch (error) { mine = new Set() }
  const saveMine = () => store(KEY_MINE, JSON.stringify(Array.from(mine)))

  const nameField = $("myname")
  nameField.value = store(KEY_NAME) || ""
  nameField.addEventListener("change", () => store(KEY_NAME, nameField.value.trim()))
  const myName = () => nameField.value.trim().slice(0, 40)

  function toast(message) {
    $("toast").textContent = message
  }

  function setStatus(item, message) {
    const el = $("saved-" + item)
    if (el) el.textContent = message
  }

  function when(value) {
    const d = new Date(value)
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleString([], { dateStyle: "medium", timeStyle: "short" })
  }

  async function request(path, options) {
    const response = await fetch(API + path, { cache: "no-store", ...options, headers: { "Content-Type": "application/json" } })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(data.error || "Request failed (HTTP " + response.status + ")")
    return data
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag)
    if (cls) node.className = cls
    if (text !== undefined) node.textContent = text
    return node
  }

  function renderCard(card) {
    const item = card.dataset.item
    const on = mine.has(item)
    const star = card.querySelector("[data-star]")
    star.setAttribute("aria-pressed", String(on))
    star.textContent = on ? "★ Shortlisted" : "☆ Shortlist"
    card.classList.toggle("mine", on)

    const names = picks.get(item) || []
    $("who-" + item).textContent = names.length
      ? "Shortlisted by " + names.length + ": " + names.slice(0, 4).join(", ") + (names.length > 4 ? " and " + (names.length - 4) + " more" : "")
      : ""

    if (!loaded) return
    const box = $("comments-" + item)
    const list = comments.get(item) || []
    box.replaceChildren(el("h3", "", list.length ? "Shared discussion (" + list.length + ")" : "Shared discussion"))
    if (!list.length) box.append(el("div", "empty-comments", "No comments yet. Be the first to add one."))
    list.forEach(c => {
      const row = el("div", "comment-item")
      const meta = el("div", "comment-meta")
      meta.append(el("strong", "", c.author || "Guest"), document.createTextNode(" · " + when(c.created_at)))
      row.append(meta, el("div", "comment-body", c.comment))
      box.append(row)
    })
  }

  function render() {
    cards.forEach(renderCard)
    $("f-mine").textContent = "★ My shortlist (" + mine.size + ")"
    $("f-picked").textContent = "Shortlisted by anyone (" + cards.filter(c => (picks.get(c.dataset.item) || []).length).length + ")"
    applyFilter()
  }

  function applyFilter() {
    document.querySelectorAll(".filters button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.engine === filter)))
    cards.forEach(card => {
      const item = card.dataset.item
      let show = true
      if (filter === "mine") show = mine.has(item)
      else if (filter === "picked") show = (picks.get(item) || []).length > 0
      else if (filter !== "all") show = card.dataset.engine === filter
      card.hidden = !show
    })
  }

  async function load() {
    try {
      const data = await request("/page-comments?page=" + PAGE)
      comments = new Map()
      picks = new Map()
      ;(data.comments || []).forEach(c => {
        if (!comments.has(c.item)) comments.set(c.item, [])
        comments.get(c.item).push(c)
      })
      ;(data.shortlists || []).forEach(s => {
        if (!picks.has(s.item)) picks.set(s.item, [])
        picks.get(s.item).push(s.name || "Guest")
      })
      loaded = true
      cards.forEach(card => setStatus(card.dataset.item, "Visible to everyone"))
      render()
    } catch (error) {
      cards.forEach(card => {
        setStatus(card.dataset.item, "Could not load shared comments")
        const box = $("comments-" + card.dataset.item)
        box.replaceChildren(el("h3", "", "Shared discussion"), el("div", "empty-comments", "Unable to load comments. Please refresh and try again."))
      })
      render()
    }
  }

  async function postComment(item, button) {
    const field = $("note-" + item)
    const comment = field.value.trim()
    if (!comment) { setStatus(item, "Enter a comment first"); return }
    button.disabled = true
    button.textContent = "Posting..."
    setStatus(item, "Sending...")
    try {
      const data = await request("/page-comments", { method: "POST", body: JSON.stringify({ page: PAGE, item, author: myName(), comment }) })
      field.value = ""
      if (!comments.has(item)) comments.set(item, [])
      comments.get(item).push(data.comment)
      loaded = true
      renderCard(byItem.get(item))
      setStatus(item, "Posted and shared with everyone ✓")
    } catch (error) {
      setStatus(item, error.message || "Could not post comment")
    } finally {
      button.disabled = false
      button.textContent = "Post comment"
    }
  }

  async function toggleShortlist(item) {
    const on = !mine.has(item)
    on ? mine.add(item) : mine.delete(item)
    saveMine()
    const names = (picks.get(item) || []).slice()
    if (on) names.push(myName() || "Guest")
    else {
      const i = names.lastIndexOf(myName() || "Guest")
      if (i >= 0) names.splice(i, 1)
    }
    picks.set(item, names)
    render()
    try {
      await request("/page-shortlist", { method: "POST", body: JSON.stringify({ page: PAGE, item, device, name: myName(), on }) })
      toast(on ? "Added #" + byItem.get(item).dataset.num + " to your shortlist." : "Removed #" + byItem.get(item).dataset.num + " from your shortlist.")
      load()
    } catch (error) {
      on ? mine.delete(item) : mine.add(item)
      saveMine()
      toast("Shortlist not saved: " + (error.message || "please try again."))
      load()
    }
  }

  function line(card) {
    const d = card.dataset
    return "#" + d.num + " " + d.title + " — " + d.price + " — " + d.km + " km — " + d.place + "\n" + d.link
  }

  async function copy(text, done) {
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(text)
      else {
        const helper = document.createElement("textarea")
        helper.value = text
        helper.setAttribute("readonly", "")
        helper.style.position = "fixed"
        helper.style.opacity = "0"
        document.body.appendChild(helper)
        helper.select()
        const ok = document.execCommand("copy")
        helper.remove()
        if (!ok) throw new Error("Clipboard unavailable")
      }
      toast(done)
    } catch (error) {
      window.prompt("Copy the text below", text)
    }
  }

  function exportComments() {
    const out = cards.map(card => {
      const list = comments.get(card.dataset.item) || []
      const names = picks.get(card.dataset.item) || []
      return line(card) + "\nShortlisted by: " + (names.join(", ") || "nobody yet") + "\n" +
        (list.map(c => (c.author || "Guest") + " · " + when(c.created_at) + "\n" + c.comment).join("\n\n") || "No comments")
    }).join("\n\n----\n\n")
    const blob = new Blob(["Ford Endeavour 4x4 · Tamil Nadu · Claude version\n" + PAGE_URL + "\n\n" + out], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "endeavour-claude-version-comments.txt"
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  document.addEventListener("click", event => {
    const b = event.target.closest("button")
    if (!b) return
    if (b.dataset.post) postComment(b.dataset.post, b)
    else if (b.dataset.star) toggleShortlist(b.dataset.star)
    else if (b.dataset.engine) { filter = b.dataset.engine; applyFilter() }
    else if (b.dataset.action === "copy-mine") {
      const chosen = cards.filter(c => mine.has(c.dataset.item))
      if (!chosen.length) { toast("Tap ☆ Shortlist on a car first."); return }
      copy("My Endeavour 4x4 shortlist (" + chosen.length + ")\n\n" + chosen.map(line).join("\n\n") + "\n\nFull list and comments: " + PAGE_URL, "Your shortlist is copied. Paste it into WhatsApp.")
    } else if (b.dataset.action === "copy-list") {
      copy("Ford Endeavour 4x4 shortlist, Tamil Nadu (Claude version)\n\n" + cards.map(line).join("\n\n") + "\n\nComments: " + PAGE_URL, "Full list copied. Paste it into WhatsApp.")
    } else if (b.dataset.action === "export") exportComments()
    else if (b.dataset.action === "print") window.print()
  })

  render()
  load()
})()
