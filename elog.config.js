// Elog: sync published Notion articles to Hexo (no credentials in git).
module.exports = {
  write: {
    platform: 'notion',
    notion: {
      token: process.env.NOTION_TOKEN,
      databaseId: process.env.NOTION_DATABASE_ID,
      filter: {
        property: 'status',
        select: { equals: '已发布' },
      },
      limit: 2,
    },
  },
  deploy: {
    platform: 'local',
    local: {
      outputDir: './source/_posts/notion',
      filename: 'title',
      format: 'markdown',
      frontMatter: {
        enable: true,
        include: [
          'title',
          'date',
          'updated',
          'categories',
          'tags',
          'description',
          'permalink',
          'cover',
        ],
      },
    },
  },
  image: {
    enable: true,
    platform: 'local',
    local: {
      outputDir: './source/images',
      prefixKey: '/images',
    },
  },
};
