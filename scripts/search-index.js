'use strict'
// Generates the search.json file consumed by Butterfly's local_search.
hexo.extend.generator.register('search-index', function (locals) {
  const strip = html => String(html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
  const index = locals.posts.toArray()
    .filter(post => post.title && post.published !== false)
    .map(post => ({
      title: strip(post.title),
      content: strip(post.content),
      url: '/' + String(post.path || '').replace(/^\/+/, '')
    }))
  return { path: 'search.json', data: JSON.stringify(index) }
})
