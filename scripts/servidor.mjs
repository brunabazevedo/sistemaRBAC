// Servidor local de arquivos estáticos. Uso: npm start [-- porta]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const porta = Number(process.argv[2] ?? process.env.PORT ?? 5154);
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.csv': 'text/csv; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.pdf': 'application/pdf' };

createServer(async (req, res) => {
  try {
    const caminho = decodeURIComponent(new URL(req.url, 'http://local').pathname);
    const arquivo = normalize(join(raiz, caminho === '/' ? 'index.html' : caminho));
    if (!arquivo.startsWith(raiz) || arquivo.slice(raiz.length).split(sep).some((p) => p.startsWith('.'))) throw new Error('fora da pasta');
    const dados = await readFile(arquivo);
    res.writeHead(200, { 'content-type': tipos[extname(arquivo)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); res.end(dados);
  } catch { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); res.end('Arquivo não encontrado'); }
}).on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `A porta ${porta} está em uso. Tente: npm start -- ${porta + 1}` : e.message); process.exit(1); })
  .listen(porta, '127.0.0.1', () => console.log(`AeroSim 154 em http://localhost:${porta}`));
