(() => {
  'use strict';

  // Store each JPEG directly in a ZIP so one click downloads the whole card.
  function albumZip(photos) {
    const u16 = n => [n & 255, n >>> 8 & 255];
    const u32 = n => [...u16(n), ...u16(n >>> 16)];
    const chunks = [], directory = [];
    let offset = 0;
    for (const {url, name} of photos) {
      const bytes = Uint8Array.from(atob(url.split(',')[1]), c => c.charCodeAt(0));
      let crc = -1;
      for (const byte of bytes) {
        crc ^= byte;
        for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
      }
      const filename = new TextEncoder().encode(name);
      const fields = [20,0, 0,0, 0,0, 0,0, 33,0, ...u32(~crc),
        ...u32(bytes.length), ...u32(bytes.length), ...u16(filename.length), 0,0];
      const header = new Uint8Array([80,75,3,4, ...fields, ...filename]);
      chunks.push(header, bytes);
      directory.push(80,75,1,2, 20,0, ...fields, ...Array(10).fill(0), ...u32(offset), ...filename);
      offset += header.length + bytes.length;
    }
    const n = u16(photos.length);
    chunks.push(new Uint8Array([...directory, 80,75,5,6, 0,0,0,0, ...n, ...n,
      ...u32(directory.length), ...u32(offset), 0,0]));
    return new Blob(chunks, {type:'application/zip'});
  }

  window.bindCamera = function bindCamera(sim, river, notify) {
    const $ = id => document.getElementById(id);
    const canvas = $('camera'), record = $('sdRecord'), interval = $('sdInterval');
    const presets = [['smooth',320,20], ['balanced',640,12], ['sharp',1024,9]];
    const photos = [], limit = 20;
    const fallback = !river.setCamera || !river.snapCamera;
    const ctx = fallback ? canvas.getContext('2d') : null;
    let active = true, recording = false, quality = 12, nextShot = 0, nextFrame = 0;
    let lastStatus, serial = 0, dialog;

    function download(url, name) {
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
    }

    function openDialog(title, content) {
      dialog?.close();
      const box = dialog = document.createElement('dialog');
      box.setAttribute('aria-label', title);
      box.style.cssText = 'background:#1c1c1c;color:#eee;border:1px solid #555;border-radius:14px;' +
        'padding:18px;width:min(92vw,520px);max-height:85dvh;overflow:auto;color-scheme:dark';
      box.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px">' +
        '<strong>' + title + '</strong><button type="button" autofocus>Đóng</button></div>' + content;
      box.querySelector('button').onclick = () => box.close();
      box.onclose = () => box.remove();
      document.body.append(box);
      box.showModal();
      return box;
    }

    function gallery() {
      const box = openDialog('Ảnh trên thẻ SD mô phỏng',
        '<div class="row"><button class="primary">Tải tất cả (.zip)</button><button>Xóa ảnh</button></div>' +
        '<div class="album" style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-top:16px"></div>');
      const [save, clear] = box.querySelectorAll('.row button');
      save.onclick = () => {
        const url = URL.createObjectURL(albumZip(photos));
        download(url, 'anh-thuyen.zip');
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      };
      clear.onclick = () => {
        if (!confirm('Xóa toàn bộ ảnh trên thẻ SD mô phỏng?')) return;
        photos.length = 0;
        recording = false;
        box.close();
        update();
      };
      const grid = box.querySelector('.album');
      for (const {url, name} of photos) {
        const link = document.createElement('a');
        link.href = url;
        link.download = name;
        link.style.cssText = 'color:#8ac5ff;font-size:14px';
        const img = new Image();
        img.src = url;
        img.alt = name;
        img.style.cssText = 'width:100%;border-radius:6px;display:block;margin-bottom:4px';
        link.append(img, 'Tải ' + name);
        grid.append(link);
      }
    }

    function update() {
      const status = [active, recording, sim.paused, sim.done, photos.length].join('/');
      if (lastStatus === status) return;
      lastStatus = status;
      const full = photos.length >= limit;
      canvas.hidden = !active;
      $('preview').textContent = active ? 'Tắt stream' : 'Bật stream';
      $('capture').disabled = !active;
      $('connection').textContent = !active ? 'Đã tắt' : recording ? 'Đang chụp' : 'Camera mô phỏng';
      $('connection').classList.toggle('rec', recording);
      $('cameraNote').hidden = active && !sim.paused && !sim.done;
      $('cameraNote').textContent = !active ? 'Đã tắt stream' : sim.done ? 'Đã kết thúc' : 'Tạm dừng';
      record.textContent = recording ? 'Dừng chụp' : 'Chụp liên tục';
      record.setAttribute('aria-pressed', String(recording));
      record.disabled = !active || full || sim.done;
      interval.disabled = recording;
      $('sdCount').hidden = false;
      $('sdCount').textContent = 'Đã lưu ' + photos.length + ' ảnh';
      $('sdNote').textContent = 'Thẻ SD mô phỏng · ' + photos.length + '/' + limit + ' ảnh' +
        (full ? ' · Đã đầy' : '') + ' ';
      if (photos.length) {
        const view = document.createElement('button');
        view.type = 'button';
        view.style.padding = '5px 9px';
        view.textContent = 'Xem ảnh';
        view.onclick = () => { recording = false; update(); gallery(); };
        $('sdNote').append(view);
      }
    }

    function configure(width, q) {
      quality = q;
      canvas.width = width;
      canvas.height = width * .75;
      if (!fallback) river.setCamera?.(active ? canvas : null);
      nextFrame = 0;
      $('qualityInfo').textContent = width + '×' + canvas.height + ' · JPEG ' + q;
      for (const [id, w, compression] of presets) {
        $(id).disabled = false;
        $(id).setAttribute('aria-pressed', String(width === w && q === compression));
        $(id).title = w + '×' + (w * .75) + ' · JPEG ' + compression;
      }
      update();
    }

    for (const [id, width, q] of presets) $(id).onclick = () => configure(width, q);
    document.querySelector('.stage-link').onclick = event => {
      event.preventDefault();
      const box = openDialog('Cài đặt camera',
        '<label>Độ phân giải ảnh<select></select></label>' +
        '<label style="margin:16px 0"><span>Nén JPEG · <output></output></span>' +
        '<input type="range" min="4" max="63"><span class="hint">Số càng nhỏ, ảnh càng rõ.</span></label>' +
        '<button class="primary wide">Áp dụng</button>');
      const select = box.querySelector('select'), slider = box.querySelector('input');
      for (const w of [320,640,800,1024,1280,1600]) select.add(new Option(w + '×' + (w * .75), w));
      select.value = String(canvas.width);
      slider.value = quality;
      slider.oninput = () => { box.querySelector('output').value = slider.value; };
      slider.oninput();
      box.querySelector('.primary').onclick = () => {
        configure(Number(select.value), Number(slider.value));
        box.close();
      };
    };

    function shot(save) {
      try {
        const frame = fallback ? canvas : river.snapCamera?.();
        if (!frame?.width) throw new Error();
        const url = frame.toDataURL('image/jpeg', 1 - quality / 100);
        if (!url.startsWith('data:image/jpeg')) throw new Error();
        const name = 'thuyen-' + String(++serial).padStart(3, '0') + '.jpg';
        if (save) {
          photos.push({url, name});
          if (photos.length >= limit) {
            recording = false;
            notify('Thẻ SD mô phỏng đã đầy. Đã dừng chụp.');
          }
        } else {
          download(url, name);
          $('shotNote').textContent = 'Đã chụp ' + name;
        }
      } catch {
        recording = false;
        notify('Chưa có hình từ camera. Hãy thử lại.');
      }
      update();
    }

    $('preview').onclick = () => {
      active = !active;
      if (!active) recording = false;
      if (!fallback) river.setCamera?.(active ? canvas : null);
      nextFrame = 0;
      update();
    };
    $('capture').onclick = () => shot(false);
    record.onclick = () => {
      recording = !recording;
      nextShot = sim.time;
      update();
    };

    function tick() {
      if (sim.done) recording = false;
      update();
      if (!active) return;
      if (ctx && performance.now() >= nextFrame) {
        const source = document.querySelector('#viewport canvas');
        if (source?.width && source.height) {
          const scale = Math.max(canvas.width / source.width, canvas.height / source.height);
          const w = source.width * scale, h = source.height * scale;
          ctx.drawImage(source, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
          nextFrame = performance.now() + 125;
        }
      }
      if (recording && !sim.paused && sim.time >= nextShot) {
        shot(true);
        nextShot = sim.time + Number(interval.value) / 1000;
      }
    }

    function reset() {
      if (dialog?.open) dialog.close();
      active = true;
      recording = false;
      interval.value = '1000';
      $('shotNote').textContent = 'Ảnh chụp tải về máy. Ảnh chụp liên tục chỉ lưu đến khi tải lại trang.';
      configure(640, 12);
    }
    reset();
    return {tick, reset, get active() { return active; }};
  };
})();
