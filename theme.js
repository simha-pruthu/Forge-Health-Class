'use strict'

const themeKey = 'forge-class-theme'
try {
  document.documentElement.dataset.theme = localStorage.getItem(themeKey) === 'white' ? 'white' : 'black'
} catch {}

document.addEventListener('DOMContentLoaded', () => {
  const picker = document.getElementById('theme')
  picker.value = document.documentElement.dataset.theme || 'black'
  picker.addEventListener('change', () => {
    document.documentElement.dataset.theme = picker.value
    try { localStorage.setItem(themeKey, picker.value) } catch {}
  })
})
