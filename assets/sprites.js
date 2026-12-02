/**
 * Generator Item, Proyektil, & Lantai Bata 16-Bit
 * (Karakter utama, preman, anjing, dan emak dimuat dari assets/characters/*.png)
 */
function generateGameTextures(scene) {
  const palette = {
    '.': null,
    'K': '#111116',
    'k': '#2c3e50',
    'W': '#ffffff',
    'S': '#f5cba7',
    's': '#e59866',
    'R': '#e74c3c',
    'r': '#922b21',
    'Y': '#f1c40f',
    'y': '#d35400',
    'O': '#e67e22',
    'G': '#2ecc71',
    'g': '#1e8449',
    'H': '#5d6d7e',
    'h': '#95a5a6'
  };

  function createPixelTexture(key, grid, scale = 2) {
    if (scene.textures.exists(key)) return;
    const h = grid.length;
    const w = grid[0].length;
    const canvas = document.createElement('canvas');
    canvas.width = w * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext('2d');

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const char = grid[y][x];
        if (palette[char]) {
          ctx.fillStyle = palette[char];
          ctx.fillRect(x * scale, y * scale, scale, scale);
        }
      }
    }
    scene.textures.addCanvas(key, canvas);
  }

  // ITEM & PROYEKTIL
  createPixelTexture('food', [
    "....KKKKKKKK....",
    "..KKOOOOOOOOKK..",
    ".KOOYOOOOOOYOOK.",
    "KOOOOOOOOOOOOOOK",
    "KGGGGGGGGGGGGGGK",
    "KrrrrrrrrrrrrrrK",
    "KYYYYYYYYYYYYYYK",
    "KOOOOOOOOOOOOOOK",
    ".KyyyyyyyyyyyyK.",
    "..KKKKKKKKKKKK.."
  ], 2);

  createPixelTexture('milktea', [
    "......KKKK......",
    "......KRRK......",
    ".....KRRK.......",
    "..KKKKKKKKKK....",
    ".KWWWWWWWWWWK...",
    "..KSSSSSSSSK....",
    "..KSSSSsSSSK....",
    "..KSSSSsSSSK....",
    "..KSSKkSSKkK....",
    "..KSSkkSSkkK....",
    "...KKKKKKKK....."
  ], 2);

  createPixelTexture('batu', [
    "....KKKKKK....",
    "..KKhhhhhhKK..",
    ".KhhhhHHhhhhK.",
    "KhhhHHHHHHhhhK",
    "KhhHHHHHHHHhhK",
    ".KHHHHHHHHHHK.",
    "..KKKKKKKKKK.."
  ], 2);

  createPixelTexture('kertas100', [
    "KKKKKKKKKKKKKK",
    "KWWWWWWWWWWWWK",
    "KWKWKKKWKKKWKK",
    "KWKWKWKWKWKWKK",
    "KWKWKWKWKWKWKK",
    "KWKWKKKWKKKWKK",
    "KWWWWWWWWWWWWK",
    "KWrrrrrrWWWWWK",
    "KWWWWWWWWWWWWK",
    "KKKKKKKKKKKKKK"
  ], 2);

  createPixelTexture('sendal', [
    "...KKKKKK...",
    "..KGGGGGGK..",
    ".KGGgGGgGGK.",
    "KGGGGGGGGGGK",
    ".KKKKKKKKKK."
  ], 2);

  // LANTAI TROTOAR & JALAN ASPAL 16-BIT (Pengganti brick_floor)
  createPixelTexture('brick_floor', [
    "KKKKKKKKKKKKKKKK",
    "hhhhhhhhhhhhhhhh",
    "hhhhhhKhhhhhhhhK",
    "HHHHHHKHHHHHHHHK",
    "YYYYYYYYKKKKKKKK",
    "YYYYYYYYKKKKKKKK",
    "KKKKKKKKKKKKKKKK",
    "kkkkkHkkkkkkkkkk",
    "kkkkkkkkkkkHkkkk",
    "kkkkkkkkkkkkkkkk",
    "kkkHkkkkkkkkkHkk",
    "kkkkkkkkkkkkkkkk",
    "kkkkkkkHkkkkkkkk",
    "kkkkkkkkkkkkHkkk",
    "kkkkkkkkkkkkkkkk",
    "KKKKKKKKKKKKKKKK"
  ], 3);

  // PLATFORM MELAYANG (Balkon / Kanopi Beton Trotoar)
  createPixelTexture('platform_block', [
    "KKKKKKKKKKKKKKKK",
    "KYYYYYYYYYYYYYYK",
    "KYWWWWWWKWWWWWYK",
    "KYOOOOOOKOOOOOYK",
    "KYyyyyyyKyyyyyyK",
    "KKKKKKKKKKKKKKKK"
  ], 3);}