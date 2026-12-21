// PNG / SVG export from the editor's live <svg>: the content group is cloned, editor-only parts
// (marked data-ui) are dropped and the view is cropped to the diagram with a white margin.

import { bounds, FONT } from './model';

const PAD = 24;

export function svgString(svgEl, diagram) {
  const shown = new Set(diagram.layers.filter((l) => l.visible).map((l) => l.id));
  const nodes = diagram.nodes.filter((n) => shown.has(n.layer));
  const b = nodes.length ? bounds(nodes) : { x: 0, y: 0, w: 200, h: 100 };
  // labels of arrows can stick out a little: add room
  const w = Math.ceil(b.w + PAD * 2);
  const h = Math.ceil(b.h + PAD * 2);
  const content = svgEl.querySelector('[data-content]');
  const clone = content.cloneNode(true);
  clone.querySelectorAll('[data-ui]').forEach((el) => el.remove());
  clone.setAttribute('transform', `translate(${PAD - b.x} ${PAD - b.y})`);
  clone.removeAttribute('data-content');
  const ns = 'http://www.w3.org/2000/svg';
  const out = document.createElementNS(ns, 'svg');
  out.setAttribute('xmlns', ns);
  out.setAttribute('width', w);
  out.setAttribute('height', h);
  out.setAttribute('viewBox', `0 0 ${w} ${h}`);
  out.setAttribute('font-family', FONT);
  const bg = document.createElementNS(ns, 'rect');
  bg.setAttribute('width', w);
  bg.setAttribute('height', h);
  bg.setAttribute('fill', '#ffffff');
  out.appendChild(bg);
  out.appendChild(clone);
  return { text: new XMLSerializer().serializeToString(out), w, h };
}

export function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function pngBlob(svgEl, diagram, scale = 2) {
  const { text, w, h } = svgString(svgEl, diagram);
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(new Blob([text], { type: 'image/svg+xml;charset=utf-8' }));
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      const ctx = canvas.getContext('2d');
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Trình duyệt không tạo được ảnh PNG.'))), 'image/png');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Không vẽ được ảnh từ sơ đồ.'));
    };
    img.src = url;
  });
}
