(() => {
  "use strict"

  const ids = Array.from({ length: 14 }, (_, index) => index + 1)
  const apiBase = "https://nisco-ai.speedhome7852.workers.dev/vehicle-comments"
  const commentsCache = new Map()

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

2016 Madurai KK Nagar — ₹16.50L — 1,11,000 km (owner)
https://www.carwale.com/used/madurai/ford-endeavour/kvistsms/

2017 Chennai Alwarpet — ₹23.50L — 88,200 km (dealer)
https://www.carwale.com/used/chennai/ford-endeavour/z4mz7v69/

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
    if (target.dataset.saveNote) postComment(Number(target.dataset.saveNote))
    if (target.dataset.copyNote) copyText(readNote(Number(target.dataset.copyNote)), "Comment copied")
    if (target.dataset.action === "share") {
      const message = "Please review this Ford Endeavour 3.2L 4WD shortlist on NISCO: " + window.location.href
      window.open("https://wa.me/?text=" + encodeURIComponent(message), "_blank", "noopener")
    }
    if (target.dataset.action === "copy-list") copyText(shortlistText(), "Shortlist copied. Paste it into WhatsApp.")
    if (target.dataset.action === "export") exportNotes()
    if (target.dataset.action === "print") window.print()
  })

  ids.forEach(loadComments)
})()