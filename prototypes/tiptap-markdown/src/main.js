import { runAllFixtures } from './run.js'

const summaryEl = document.getElementById('summary')
const listEl = document.getElementById('fixtures')

function renderSummary(results) {
  const total = results.length
  const pass = results.filter(r => r.status === 'pass').length
  const partial = results.filter(r => r.status === 'partial').length
  const fail = results.filter(r => r.status === 'fail').length

  summaryEl.innerHTML = `
    <strong>${pass}/${total} pass</strong> ·
    ${partial} partial ·
    ${fail} fail
  `
}

function badge(status) {
  return `<span class="badge ${status}">${status.toUpperCase()}</span>`
}

function renderFixture(r) {
  const details = r.status === 'pass'
    ? ''
    : `
      <details>
        <summary>Diff (input vs output)</summary>
        <pre>${r.diffHtml || '<span class="empty">(no diff)</span>'}</pre>
      </details>
    `

  return `
    <section class="fixture">
      <header>
        <code>${r.name}</code>
        ${badge(r.status)}
      </header>
      <div class="body">
        <div class="col">
          <h3>Input (Markdown)</h3>
          <pre>${escapeHtml(r.input)}</pre>
        </div>
        <div class="col">
          <h3>Output (Markdown)</h3>
          <pre>${escapeHtml(r.output)}</pre>
        </div>
      </div>
      ${details}
    </section>
  `
}

function escapeHtml(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

async function main() {
  try {
    const results = await runAllFixtures()
    renderSummary(results)
    listEl.innerHTML = results.map(renderFixture).join('')
    // Exponer en consola para inspección
    window.__spikeResults = results
    console.log('Spike results:', results)
  } catch (err) {
    summaryEl.innerHTML = `<span style="color:#b71c1c">Error: ${escapeHtml(String(err))}</span>`
    console.error(err)
  }
}

main()