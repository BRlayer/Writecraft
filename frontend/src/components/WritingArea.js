import { createReadOnlyEditor, setEditorMarkdown } from '../editor/createEditor.js'

let editorInstance = null

export function mountWritingArea(container) {
  container.innerHTML = `
    <div class="writing-area">
      <div class="writing-doc" id="writing-doc"></div>
    </div>
  `
  const target = document.getElementById('writing-doc')
  editorInstance = createReadOnlyEditor(target, '')
  return editorInstance
}

export function showDocument(markdown) {
  if (!editorInstance) return
  setEditorMarkdown(editorInstance, markdown || '')
}

export function destroyWritingArea() {
  if (editorInstance) {
    editorInstance.destroy()
    editorInstance = null
  }
}