(() => {
  "use strict"

  const ids = Array.from({ length: 14 }, (_, index) => index + 1)
  const apiBase = "https://nisco-ai.speedhome7852.workers.dev/vehicle-comments"
  const commentsCache = new Map()
  const shortlistKey = "nisco-endeavour-shortlist-v1"
  const selectedVehicles = new Set()

  function updateShortlistUI() {
    document.querySelectorAll("[data-shortlist]").forEach(button => {
      const id = Number(button.dataset.shortlist)
      const selected = selectedVehicles.has(id)
      button.setAttribute("aria-pressed", String(selected))
      button.textContent = selected ? "✕ Remove from shortlist" : "＋ Add to shortlist"
      const rank = document.getElementById("selection-rank-" + id)
      if (rank) {
        const order = Array.from(selectedVehicles).indexOf(id)
        rank.hidden = !selected
        rank.textContent = selected ? "✓ SELECTED · LIST " + (order + 1) : ""
      }
    })
    const count = document.getElementById("shortlist-count")
    if (count) count.textContent = selectedVehicles.size + (selectedVehicles.size === 1 ? " vehicle selected" : " vehicles selected")
  }

  function loadShortlist() {
    try {
      const saved = JSON.parse(localStorage.getItem(shortlistKey) || "[]")
      saved.forEach(id => { if (Number.isInteger(id) && id >= 1 && id <= 14) selectedVehicles.add(id) })
    } catch (_) {}
    updateShortlistUI()
  }

  function selectedShortlistText() {
    if (!selectedVehicles.size) return ""
    return Array.from(selectedVehicles).sort((a, b) => a - b).map(id => {
      const card = document.querySelector('[data-shortlist="' + id + '"]')?.closest(".car")
      if (!card) return ""
      const title = card.querySelector("h2")?.textContent.trim() || "Vehicle " + id
      const place = card.querySelector(".place")?.textContent.trim() || ""
      const price = card.querySelector(".price")?.textContent.trim() || ""
      const facts = Array.from(card.querySelectorAll(".facts span")).map(item => item.textContent.trim()).join(" | ")
      const link = card.querySelector(".links a")?.href || ""
      return ["LISTING #" + String(id).padStart(2, "0"), title, place, price, facts, link].filter(Boolean).join("\\n")
    }).filter(Boolean).join("\\n\\n")
  }

  function setStatus(id, message) {
    const status = document.getElementById("saved" + id)
    if (status) status.textContent = message
  }

  function readNote(id) {
    const field = document.getElementById("note" + id)
    return field ? field.value : ""
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char])
  }

  function formatDate(value) {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return "Date unavailable"
    return date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" })
  }

  function renderComments(id, comments) {
    commentsCache.set(id, comments)
    const container = document.getElementById("comments" + id)
    if (!container) return
    if (!comments.length) {
      container.innerHTML = '<h3>Shared discussion</h3><div class="empty-comments">No comments yet. Be the first to add one.</div>'
      return
    }
    container.innerHTML = '<h3>Shared discussion (' + comments.length + ')</h3>' + comments.map(item =>
      '<div class="comment-item"><div class="comment-meta"><strong>' + escapeHtml(item.author || "Guest") + '</strong> · ' + escapeHtml(formatDate(item.created_at)) + '</div><div class="comment-body">' + escapeHtml(item.comment) + '</div></div>'
    ).join("")
  }

  async function request(url, options) {
    const response = await fetch(url, { cache: "no-store", ...options, headers: { "Content-Type": "application/json", ...(options && options.headers || {}) } })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(data.error || "Request failed with HTTP " + response.status)
    return data
  }

  async function loadComments(id) {
    try {
      const data = await request(apiBase + "?vehicle_id=" + id)
      renderComments(id, data.comments || [])
      setStatus(id, "Visible to everyone")
    } catch (error) {
      setStatus(id, "Could not load shared comments")
      const container = document.getElementById("comments" + id)
      if (container) container.innerHTML = '<h3>Shared discussion</h3><div class="empty-comments">Unable to load comments. Please refresh and try again.</div>'
    }
  }

  async function postComment(id) {
    const field = document.getElementById("note" + id)
    const authorField = document.getElementById("author" + id)
    const button = document.querySelector('[data-save-note="' + id + '"]')
    const comment = field ? field.value.trim() : ""
    const author = authorField ? authorField.value.trim() : ""
    if (!comment) {
      setStatus(id, "Enter a comment first")
      return
    }
    if (button) {
      button.disabled = true
      button.textContent = "Posting..."
    }
    setStatus(id, "Sending to shared database...")
    try {
      await request(apiBase, { method: "POST", body: JSON.stringify({ vehicle_id: id, author, comment }) })
      if (field) field.value = ""
      setStatus(id, "Posted and shared with everyone ✓")
      await loadComments(id)
    } catch (error) {
      setStatus(id, error.message || "Could not post comment")
    } finally {
      if (button) {
        button.disabled = false
        button.textContent = "Post comment"
      }
    }
  }

  function shortlistText() {
    return `Ford Endeavour 3.2L 4WD shortlist — Tamil Nadu

2016 Chennai Anna Nagar — ₹19.50L — 80,000 km
https://www.olx.in/item/cars-c84-used-ford-endeavour-in-anna-nagar-chennai-iid-1863700950

2017 Erode Rangampalaiyam — ₹19.40L — 71,300 km
https://www.olx.in/item/cars-c84-used-ford-endeavour-in-rangampalaiyam-erode-iid-1854941673

2017 Coimbatore Ganapathi — ₹18.99L — 1,01,000 km
https://www.olx.in/item/cars-c84-used-ford-endeavour-in-ganapathi-coimbatore-iid-1855147365

2016 Chennai Iyappanthangal — ₹17L — 1,20,000 km
https://www.olx.in/item/cars-c84-used-ford-endeavour-in-iyappanthangal-evp-park-avenue-chennai-iid-1852090004/

2017 Coimbatore Kovaipudur — ₹12.70L — 2,07,000 km
https://www.cars24.com/buy-used-ford-endeavour-2017-cars-coimbatore-13789909717/

Other candidate leads are shown on the page. Verify every advertisement, availability, engine and 4WD before visiting.`
  }

  async function copyText(value, successMessage) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value)
      } else {
        const helper = document.createElement("textarea")
        helper.value = value
        helper.setAttribute("readonly", "")
        helper.style.position = "fixed"
        helper.style.opacity = "0"
        document.body.appendChild(helper)
        helper.select()
        const copied = document.execCommand("copy")
        helper.remove()
        if (!copied) throw new Error("Clipboard unavailable")
      }
      window.alert(successMessage)
    } catch (error) {
      window.prompt("Copy the text below", value)
    }
  }

  function exportNotes() {
    const output = ids.map(id => {
      const items = commentsCache.get(id) || []
      return "Vehicle " + id + "\n" + items.map(item => item.author + " · " + item.created_at + "\n" + item.comment).join("\n\n")
    }).join("\n\n")
    const blob = new Blob([output], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = "nisco-endeavour-shared-comments.txt"
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  }

  document.addEventListener("click", event => {
    const target = event.target.closest("button")
    if (!target) return
    if (target.dataset.shortlist) {
      const id = Number(target.dataset.shortlist)
      if (selectedVehicles.has(id)) selectedVehicles.delete(id)
      else selectedVehicles.add(id)
      try { localStorage.setItem(shortlistKey, JSON.stringify(Array.from(selectedVehicles))) } catch (_) {}
      updateShortlistUI()
    }
    if (target.dataset.saveNote) postComment(Number(target.dataset.saveNote))
    if (target.dataset.copyNote) copyText(readNote(Number(target.dataset.copyNote)), "Comment copied")
    if (target.dataset.action === "share") {
      const message = "Please review this Ford Endeavour 3.2L 4WD shortlist on NISCO: " + window.location.href
      window.open("https://wa.me/?text=" + encodeURIComponent(message), "_blank", "noopener")
    }
    if (target.dataset.action === "copy-list") {
      const value = selectedShortlistText()
      if (!value) {
        window.alert("Select at least one vehicle using Add to shortlist.")
        return
      }
      copyText("My selected Ford Endeavour vehicles\\n\\n" + value, "Selected vehicles copied. Paste them into WhatsApp.")
    }
    if (target.dataset.action === "export") exportNotes()
    if (target.dataset.action === "print") window.print()
  })

  loadShortlist()
  ids.forEach(loadComments)
})()