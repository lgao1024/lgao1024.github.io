'use strict'

// Homepage excerpts come from the rendered article body, not front-matter
// description. Walking the HTML tree avoids accidentally including opening
// blockquotes, coloured notices, code blocks, images, or list items.
const { parseDocument, DomUtils } = require('htmlparser2')

const nonBodyElements = new Set([
  'blockquote', 'aside', 'figure', 'figcaption', 'pre', 'ul', 'ol',
  'table', 'details', 'summary', 'nav', 'header', 'footer',
  'script', 'style', 'noscript', 'svg',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6'
])

const nonBodyClass = /^(?:note|callout|admonition|alert|notice|tip|warning|danger|hint|message|quote|gallery|toc|highlight|tabs|spoiler|folding)(?:$|[-_])/i
const noticeStart = /^(?:声明|免责声明|重要提示|温馨提示|注意事项|阅读须知)[：:]/u

const isNotice = node => {
  const classes = String(node.attribs?.class || '').split(/\s+/)
  return classes.some(name => nonBodyClass.test(name)) ||
    /^(?:note|alert|status)$/i.test(String(node.attribs?.role || ''))
}

function firstParagraph(node) {
  if (!node) return ''
  if (node.type === 'tag' || node.type === 'script' || node.type === 'style') {
    const tag = String(node.name || '').toLowerCase()
    if (nonBodyElements.has(tag) || isNotice(node)) return ''
    if (tag === 'p') {
      const text = DomUtils.textContent(node)
        .replace(/\u00a0/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
      return text && !noticeStart.test(text) ? text : ''
    }
  }

  for (const child of node.children || []) {
    const text = firstParagraph(child)
    if (text) return text
  }
  return ''
}

hexo.extend.helper.register('firstBodyParagraph', function (article) {
  if (article.encrypt || !article.content) return ''

  const root = parseDocument(String(article.content), { decodeEntities: true })
  const paragraph = firstParagraph(root)
  if (!paragraph) return ''

  const rawLimit = Number(this.theme?.index_post_content?.length)
  const length = Number.isFinite(rawLimit) && rawLimit > 0
    ? Math.floor(rawLimit)
    : 180
  const characters = Array.from(paragraph)
  return characters.length > length
    ? characters.slice(0, length).join('').trimEnd() + '…'
    : paragraph
})
