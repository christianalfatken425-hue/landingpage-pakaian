// Harga dalam dolar AS. Harga, diskon, ukuran, dan kupon masih contoh: ganti di sini, semua halaman ikut berubah.
export const hoodie = { name: 'Hoodie', price: 89 }
export const kargo = { name: 'Cargos', price: 110 }
export const sepatu = { name: 'Shoes', price: 140 }

// id = nama gambar di public/hoodie, public/celana, dan public/sepatu; discount dalam persen
export const hoodies = [
  { id: 'hitam', name: 'Black', price: 89 },
  { id: 'abu', name: 'Gray', price: 89, discount: 20 },
  { id: 'krem', name: 'Cream', price: 89 },
  { id: 'cokelat', name: 'Brown', price: 95, discount: 30 },
  { id: 'marun', name: 'Burgundy', price: 95 },
  { id: 'zaitun', name: 'Olive', price: 89 },
  { id: 'sage', name: 'Sage', price: 95, discount: 15 },
  { id: 'navy', name: 'Navy', price: 89 },
]
export const pants = [
  { id: 'hitam', name: 'Black', price: 120 },
  { id: 'krem', name: 'Cream', price: 110, discount: 25 },
  { id: 'zaitun', name: 'Olive', price: 115 },
  { id: 'khaki', name: 'Khaki', price: 110, discount: 15 },
  { id: 'abu', name: 'Gray', price: 110 },
]
// price = harga ukuran terkecil; tiap naik satu ukuran bertambah sizeStep dolar. mirrored = ujung sepatu depannya di kanan
export const shoes = [
  { id: 'putih', name: 'White', price: 140, sizeStep: 5, title: 'The pair that fixes any fit', text: 'Plain tee, regular jeans, done. Let the shoes do the work.' },
  { id: 'hitam', name: 'Black', price: 130, sizeStep: 5, discount: 15, title: '9 a.m. class, 9 p.m. plans', text: 'One black pair for your whole day. No running home just to change shoes.' },
  { id: 'zaitun', mirrored: true, name: 'Olive', price: 110, sizeStep: 5, title: 'Low-key, but people ask', text: 'Olive green, brown sole. Different enough to get noticed, chill enough for class.' },
  { id: 'khaki', mirrored: true, name: 'Khaki', price: 150, sizeStep: 5, discount: 20, title: 'Running late? Run.', text: 'Grippy sole, sturdy build. From the parking lot to a fourth-floor class, you still look put together.' },
]
export const sizes = ['S', 'M', 'L', 'XL']
export const shoeSizes = [7, 8, 9, 10, 11] // ukuran pria US

// shortcut: kode kupon terbaca di kode halaman, pindahkan pengecekannya ke server begitu ada pembayaran
const COUPONS = { UNKNOWN10: 10 }

/** Kupon yang cocok (huruf besar/kecil dan spasi di ujung diabaikan), atau null. */
export function findCoupon(input) {
  const code = input.trim().toUpperCase()
  return Object.hasOwn(COUPONS, code) ? { code, percent: COUPONS[code] } : null
}

/** Harga setelah diskon produk, lalu potongan kupon, dibulatkan ke sen. */
export const finalPrice = ({ price, discount = 0 }, couponPercent = 0) =>
  Math.round(price * (100 - discount) * (100 - couponPercent) / 100) / 100

/** Total beberapa barang setelah diskon masing-masing, dan total sebelum diskon. */
export const bundlePrice = (items) => ({
  total: Math.round(items.reduce((sum, item) => sum + finalPrice(item), 0) * 100) / 100,
  before: items.reduce((sum, { price }) => sum + price, 0),
})

/** Barang dengan harga untuk ukuran ke-n; tanpa sizeStep semua ukuran sama harganya. */
export const atSize = (item, n) => ({ ...item, price: item.price + (item.sizeStep ?? 0) * n })

export const dollars = (amount) => `$${Number.isInteger(amount) ? amount : amount.toFixed(2)}`
