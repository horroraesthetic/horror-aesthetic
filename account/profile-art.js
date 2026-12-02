const maxUpload = 15 * 1024 * 1024;
const maxStored = 512 * 1024;
const sizes = {avatar: [384, 384], cover: [1280, 400]};
const pathPattern = /^[a-f0-9]{32}\/(avatar|cover)$/;
const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

async function makeImage(file, kind) {
  if (!file || file.size > maxUpload || (file.type && !allowedTypes.has(file.type))) throw new Error('image');
  const bitmap = await createImageBitmap(file);
  const [width, height] = sizes[kind];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const crop = Math.min(bitmap.width / width, bitmap.height / height);
  const sourceWidth = width * crop;
  const sourceHeight = height * crop;
  try {
    context.fillStyle = '#100a10';
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, (bitmap.width - sourceWidth) / 2, (bitmap.height - sourceHeight) / 2,
      sourceWidth, sourceHeight, 0, 0, width, height);
  } finally { bitmap.close(); }
  for (const [type, quality] of [['image/webp', .86], ['image/webp', .58], ['image/jpeg', .72]]) {
    const blob = await new Promise(resolve => canvas.toBlob(resolve, type, quality));
    if (blob?.type === type && blob.size <= maxStored) return blob;
  }
  throw new Error('image');
}

const imageStates = new WeakMap();

function setImage(element, path, blob) {
  URL.revokeObjectURL(imageStates.get(element)?.url || '');
  const url = blob ? URL.createObjectURL(blob) : '';
  const token = {path, url};
  imageStates.set(element, token);
  element.hidden = !url;
  if (url) element.src = url;
  else element.removeAttribute('src');
  return token;
}

export async function showImage(client, element, path) {
  const valid = typeof path === 'string' && pathPattern.test(path) ? path : '';
  if (imageStates.get(element)?.path === valid) return;
  const token = setImage(element, valid);
  if (!valid) return;
  try {
    const {data, error} = await client.storage.from('profile-art').download(valid);
    if (imageStates.get(element) !== token) return;
    if (error || !data?.size) throw error || new Error('image');
    setImage(element, valid, data);
  } catch (_) {
    if (imageStates.get(element) === token) setImage(element, '');
  }
}

export function profileArt(getOwner, t) {
  const status = document.getElementById('acc-art-status');
  const controls = Object.entries(sizes).map(([kind]) => ({
    kind,
    field: document.getElementById('acc-upload-' + kind),
    remove: document.getElementById('acc-remove-' + kind),
    preview: document.getElementById('acc-edit-' + kind),
  }));
  let current;
  async function change(control, file) {
    const context = current;
    if (!context || context.owner !== getOwner() || control.field.disabled) return;
    const {kind, field, remove, preview} = control;
    field.disabled = remove.disabled = true;
    status.textContent = file ? t('Загрузка изображения…', 'Uploading image…') : t('Удаляем изображение…', 'Removing image…');
    const active = () => context === current && getOwner() === context.owner;
    const path = context.directory + '/' + kind;
    let prepared;
    try {
      if (file) {
        try { prepared = await makeImage(file, kind); }
        catch (_) {
          if (active()) status.textContent = t('Выбери читаемый JPG, PNG или WebP до 15 МБ.', 'Choose a readable JPG, PNG or WebP up to 15 MB.');
          return;
        }
      }
      if (!active()) return;
      const bucket = context.client.storage.from('profile-art');
      const result = prepared
        ? await bucket.upload(path, prepared, {upsert:true, contentType:prepared.type, cacheControl:'0'})
        : await bucket.remove([path]);
      if (result.error) throw result.error;
      if (!active()) return;
      setImage(preview, prepared ? path : '', prepared);
      remove.hidden = !prepared;
      status.textContent = prepared ? t('Изображение сохранено.', 'Image saved.') : t('Изображение удалено.', 'Image removed.');
    } catch (_) {
      if (active()) status.textContent = t('Не удалось сохранить изображение. Попробуй ещё раз.', 'Could not save the image. Please try again.');
    } finally {
      if (active()) {
        field.value = '';
        field.disabled = remove.disabled = false;
      }
    }
  }

  for (const control of controls) {
    control.field.addEventListener('change', () => {
      if (control.field.files[0]) change(control, control.field.files[0]);
    });
    control.remove.addEventListener('click', () => change(control));
  }

  return {
    load(client, owner, data) {
      current = data && /^[a-f0-9]{32}$/.test(data.directory) ? {client, owner, directory:data.directory} : null;
      status.textContent = '';
      for (const {kind, field, remove, preview} of controls) {
        const path = current && data[kind];
        field.value = '';
        field.disabled = remove.disabled = !current;
        remove.hidden = !path;
        showImage(client, preview, path);
      }
    },
  };
}

export const themes = {
  crimson: ['Красная лампа', 'Red lamp'],
  kairo: ['Синий сигнал', 'Blue signal'],
  ash: ['Пепел', 'Ash'],
};
