import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const slugs = [
  'postoyanno-techet-voda-v-unitaze',
];

const categories = JSON.parse(readFileSync('content/categories.json', 'utf8'));
const usedImageHashes = new Set();

for (const slug of slugs) {
  test(`${slug}: substantial original article with three distinct photos`, () => {
    const file = `content/articles/${slug}.json`;
    assert.ok(existsSync(file), `missing article ${file}`);
    const article = JSON.parse(readFileSync(file, 'utf8'));
    assert.equal(article.slug, slug);
    assert.equal(article.status, 'published');
    assert.ok(article.seoTitle?.length >= 25);
    assert.ok(article.description?.length >= 90);
    assert.ok(article.intro?.length >= 200);
    assert.ok(article.sections?.length >= 10, 'need ten or more useful sections');
    assert.ok(article.faqs?.length >= 6, 'need six useful FAQs');
    const wordCount = [article.intro, ...article.sections.flatMap(s => s.paragraphs || []), ...article.faqs.map(f => f.answer || f.a)].join(' ').split(/\s+/).length;
    assert.ok(wordCount >= 1100, `article too shallow: ${wordCount} words`);

    const category = categories.find(c => c.id === article.categoryIds?.[0]);
    assert.ok(category && category.articles.includes(article.id), 'article not registered in category');

    const photos = [article.image, ...article.sections.filter(s => s.image).map(s => s.image)];
    assert.equal(photos.length, 3, 'hero plus two standalone in-article photos required');
    assert.equal(new Set(photos).size, 3);
    for (const photo of photos) {
      assert.match(photo, /\.webp$/);
      const path = `assets/images/${photo}`;
      assert.ok(existsSync(path), `missing ${path}`);
      const buffer = readFileSync(path);
      assert.ok(buffer.byteLength >= 25000, `implausibly small photo: ${photo}`);
      assert.equal(buffer.subarray(0, 4).toString('ascii'), 'RIFF');
      assert.equal(buffer.subarray(8, 12).toString('ascii'), 'WEBP');
      const hash = createHash('sha256').update(buffer).digest('hex');
      assert.ok(!usedImageHashes.has(hash), `photo reused: ${photo}`);
      usedImageHashes.add(hash);
    }
  });
}
