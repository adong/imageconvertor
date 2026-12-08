'use strict';
const $ = id => document.getElementById(id);
const entries = []; let selected = null, view = 'original', busy = false, nextId = 1;
const fmt = bytes => bytes >= 1000000 ? `${(bytes / 1000000).toFixed(2)} MB` : `${(bytes / 1000).toFixed(1)} KB`;
const changeText = (before, after) => { const change = (1 - after / before) * 100; return `${Math.min(change >= 0 ? 99.9 : Infinity, Math.abs(change)).toFixed(1)}% ${change >= 0 ? 'smaller' : 'larger'}`; };
const message = text => { $('status').textContent = text; };
const settings = () => ({quality: +$('quality').value, scale: +$('scale').value, maxWidth: +$('max-width').value || 0, target: $('target-enabled').checked ? +$('target').value * 1000 : 0, background: $('background').value});
function revoke(entry) { if (entry.preview) URL.revokeObjectURL(entry.preview); if (entry.url) URL.revokeObjectURL(entry.url); }
function lock(value) { busy = value; $('controls').disabled = value; $('browse').disabled = value; $('demo').disabled = value; render(); }
function invalidate() {
  for (const entry of entries) { if(entry.url) URL.revokeObjectURL(entry.url); entry.url = null; entry.output = null; if (!entry.error) entry.state = 'Ready to convert'; }
  view = 'original'; render();
  if (entries.length) message('Settings changed. Convert again to update your JPEGs.');
}
function refreshLabels() {
  $('quality-value').textContent = `${$('quality').value}%`; $('scale-value').textContent = `${$('scale').value}%`;
  document.querySelectorAll('[data-quality]').forEach(b => b.classList.toggle('active', b.dataset.quality === $('quality').value));
  $('target').disabled = !$('target-enabled').checked;
}
$('controls').addEventListener('input', () => { refreshLabels(); invalidate(); });
document.querySelectorAll('[data-quality]').forEach(b => b.addEventListener('click', () => { $('quality').value = b.dataset.quality; refreshLabels(); invalidate(); }));
$('browse').onclick = () => $('files').click();
$('files').onchange = () => { const files = [...$('files').files]; $('files').value = ''; addFiles(files); };
$('drop').ondragover = e => { e.preventDefault(); $('drop').classList.add('dragging'); };
$('drop').ondragleave = () => $('drop').classList.remove('dragging');
$('drop').ondrop = e => { e.preventDefault(); $('drop').classList.remove('dragging'); addFiles([...e.dataTransfer.files]); };
document.addEventListener('dragover', e => e.preventDefault());
document.addEventListener('drop', e => e.preventDefault());
$('clear').onclick = () => { entries.forEach(revoke); entries.length = 0; selected = null; render(); message('Your originals stay untouched. Nothing is uploaded.'); };
$('original').onclick = () => { view = 'original'; renderPreview(); };
$('result').onclick = () => { view = 'result'; renderPreview(); };
$('help').onclick = () => $('details').showModal(); $('close-help').onclick = () => $('details').close();
async function addFiles(files) {
  if (busy || !files.length) return;
  lock(true); const skipped = [];
  for (const file of files) {
    if (entries.length >= 30) { skipped.push('30-file limit reached'); break; }
    if (file.size + entries.reduce((sum, e) => sum + e.file.size, 0) > 100 * 1024 * 1024) { skipped.push(`${file.name}: batch exceeds 100 MB`); continue; }
    const entry = {id: nextId++, file, state: 'Reading image…'}; entries.push(entry); render();
    let source;
    try {
      source = await ImageConverter.decode(file);
      entry.width = source.width; entry.height = source.height;
      entry.preview = URL.createObjectURL(await ImageConverter.thumbnail(source));
      entry.state = 'Ready to convert'; selected = entry.id;
    } catch (error) { entry.error = error.message || 'Could not read image.'; }
    finally { source?.image.close?.(); }
  }
  view = 'original'; lock(false);
  message(skipped.length ? skipped.join(' · ') : 'Choose your settings, then convert. Your originals stay untouched.');
}
function renderPreview() {
  const entry = entries.find(e => e.id === selected);
  $('preview').hidden = !entry?.preview;
  if (!entry?.preview) { $('preview-image').removeAttribute('src'); return; }
  if (!entry.output) view = 'original';
  $('preview-name').textContent = entry.file.name;
  $('preview-image').src = view === 'result' ? entry.url : entry.preview;
  $('preview-image').alt = `${view === 'result' ? 'Converted JPEG' : 'Original'} preview of ${entry.file.name}`;
  $('result').disabled = !entry.output;
  for (const key of ['original', 'result']) { $(key).classList.toggle('active', view === key); $(key).setAttribute('aria-pressed', String(view === key)); }
  $('preview-info').textContent = view === 'result' ? `${entry.output.width} × ${entry.output.height} px · ${fmt(entry.output.blob.size)} · ${entry.output.quality}% quality` : `${entry.width} × ${entry.height} px · ${fmt(entry.file.size)} · Preview scaled to fit`;
}
function render() {
  $('count').textContent = entries.length; $('clear').disabled = busy || !entries.length;
  $('drop').classList.toggle('compact', !!entries.length); $('browse').textContent = entries.length ? 'Add more images' : 'Choose images';
  $('convert').disabled = busy || !entries.some(e => !e.error);
  const queue = $('queue'); queue.replaceChildren();
  for (const entry of entries) {
    const row = document.createElement('div'); row.className = 'file-row' + (selected === entry.id ? ' selected' : '');
    const select = document.createElement('button'); select.className = 'file-select'; select.disabled = !entry.preview;
    const name = document.createElement('strong'); name.textContent = entry.file.name;
    const info = document.createElement('small'); info.textContent = entry.error || entry.state; if(entry.error) info.className = 'error';
    select.append(name, info); select.onclick = () => { selected = entry.id; render(); }; row.append(select);
    if (entry.output) { const a = document.createElement('a'); a.className = 'row-download'; a.href = entry.url; a.download = entry.filename; a.textContent = 'Save JPEG'; a.setAttribute('aria-label', `Save ${entry.filename}`); row.append(a); }
    const remove = document.createElement('button'); remove.className = 'remove'; remove.textContent = '×'; remove.disabled = busy; remove.setAttribute('aria-label', `Remove ${entry.file.name}`);
    remove.onclick = () => { revoke(entry); entries.splice(entries.indexOf(entry), 1); if(selected === entry.id) selected = entries.find(e=>e.preview)?.id; render(); }; row.append(remove); queue.append(row);
  }
  const done = entries.filter(e => e.output); $('batch').hidden = !done.length; $('zip').disabled = busy || !done.length;
  const before = done.reduce((s,e) => s + e.file.size, 0), after = done.reduce((s,e) => s + e.output.blob.size, 0);
  $('totals').textContent = `${done.length} JPEG${done.length === 1 ? '' : 's'} ready · ${fmt(after)} total${before ? ` · ${changeText(before, after)}` : ''}`;
  renderPreview();
}
$('convert').onclick = async () => {
  if (busy) return;
  const opts = settings();
  if (!$('max-width').checkValidity() || ($('target-enabled').checked && (!$('target').value || !$('target').checkValidity()))) { message('Enter a valid maximum width (1–16,000 px) and target (1–100,000 KB).'); return; }
  lock(true); const used = new Set();
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i]; if (entry.error) continue;
    entry.state = 'Converting…'; message(`Converting ${i + 1} of ${entries.length}…`); render();
    let source;
    try {
      source = await ImageConverter.decode(entry.file);
      const output = await ImageConverter.convert(source, opts);
      if(entry.url) URL.revokeObjectURL(entry.url);
      entry.output = output; entry.url = URL.createObjectURL(output.blob);
      const base = (entry.file.name.replace(/\.[^.]+$/, '').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_') || 'image') + '-converted';
      let filename = base + '.jpg', suffix = 2;
      while (used.has(filename.toLowerCase())) filename = `${base}-${suffix++}.jpg`;
      used.add(filename.toLowerCase()); entry.filename = filename;
      entry.state = `${fmt(entry.file.size)} → ${fmt(output.blob.size)} · ${changeText(entry.file.size, output.blob.size)} · ${output.width} × ${output.height}${output.targetMet ? '' : ' · Target could not be met'}`;
    } catch (e) { entry.error = e.message || 'Conversion failed.'; }
    finally { source?.image.close?.(); }
  }
  view = 'result'; lock(false);
  const done = entries.filter(e=>e.output).length, failed = entries.filter(e=>e.error).length;
  message(`${done} JPEG${done === 1 ? '' : 's'} ready.${failed ? ` ${failed} file${failed === 1 ? '' : 's'} could not be converted; see details above.` : ' Preview the result, then save your files.'}`);
};
$('zip').onclick = async () => {
  if (busy) return; lock(true); message('Preparing your ZIP…');
  try {
    const files = Object.create(null);
    for (const entry of entries.filter(e=>e.output)) files[entry.filename] = new Uint8Array(await entry.output.blob.arrayBuffer());
    const blob = new Blob([fflate.zipSync(files, { level: 0 })], {type:'application/zip'});
    const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = 'ImageConvertor-JPEGs.zip'; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url), 60000);
    message('ZIP download started. Your originals stay untouched.');
  } catch(e) { message('Could not create the ZIP. Save each JPEG individually.'); }
  finally { lock(false); }
};
$('demo').onclick = async () => {
  const c = document.createElement('canvas'); c.width = 1800; c.height = 1200; const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0,0,0,1200); g.addColorStop(0,'#769aa8'); g.addColorStop(1,'#e6cbb0'); ctx.fillStyle = g; ctx.fillRect(0,0,1800,1200);
  ctx.fillStyle = '#f8d7a4'; ctx.beginPath(); ctx.arc(1320,330,130,0,Math.PI*2); ctx.fill();
  for (const [color, y, peak] of [['#849c9c',800,420],['#426c78',980,550],['#214e61',1200,740]]) { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0,y); ctx.bezierCurveTo(450,peak-350,800,peak+350,1150,peak); ctx.bezierCurveTo(1500,peak-200,1650,peak,1800,peak-100); ctx.lineTo(1800,1200); ctx.lineTo(0,1200); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.font = '500 36px sans-serif'; ctx.fillText('A LITTLE SPACE TO BREATHE',100,1080);
  c.toBlob(blob => { if(blob) addFiles([new File([blob], 'Mountain-sample.png', {type:'image/png'})]); });
};
refreshLabels(); render();
