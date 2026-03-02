import { readFile } from 'fs/promises';
import path from 'path';

export default async function handler(_req, res) {
  try {
    const rootPath = path.join(process.cwd(), 'style.css');
    const publicPath = path.join(process.cwd(), 'public', 'style.css');

    let css;
    try {
      css = await readFile(rootPath, 'utf8');
    } catch {
      css = await readFile(publicPath, 'utf8');
    }

    res.setHeader('Content-Type', 'text/css; charset=utf-8');
    return res.status(200).send(css);
  } catch (error) {
    return res.status(500).send(`Failed to load style.css: ${error.message}`);
  }
}
