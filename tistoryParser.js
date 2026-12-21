import { writeFileSync } from 'node:fs';
import Parser from "rss-parser";
import { fetchRss } from './fetchRss.js';

let text = `## 📕 Latest Blog Posts
[![Readme Update](https://github.com/fullth/fullth/actions/workflows/main.yml/badge.svg)](https://github.com/fullth/fullth/actions/workflows/main.yml)</br>
`;

const parser = new Parser();

(async () => {
  const xml = await fetchRss('https://fullth.tistory.com/rss');
  const feed = await parser.parseString(xml);

  for (let i = 0; i < 5; i++) {
    const {title, link} = feed.items[i];
    console.log(`${i + 1}번째 게시물`);
    console.log(`추가될 제목: ${title}`);
    console.log(`추가될 링크: ${link}`);
    text += `<a href=${link}>${title}</a></br>`;
  }

  // README.md 파일 작성
  writeFileSync('README.md', text, 'utf8', (e) => {
    console.log(e)
  })
})();
