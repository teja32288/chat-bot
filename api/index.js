import { readFile } from 'fs/promises';
import path from 'path';

export default async function handler(_req, res) {
  try {
    const rootPath = path.join(process.cwd(), 'index.html');
    const publicPath = path.join(process.cwd(), 'public', 'index.html');

    let html;
    try {
      html = await readFile(rootPath, 'utf8');
    } catch {
      html = await readFile(publicPath, 'utf8');
    }

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(200).send(html);
  } catch (error) {
    return res.status(500).send(`Failed to load index.html: ${error.message}`);
  }
}
