const CUSTOM_POSTS_KEY = 'futstore_custom_posts'

const RARITY_MAP = {
  Bronce: { name: 'Bronce', slug: 'bronze' },
  Plata: { name: 'Plata', slug: 'silver' },
  'Oro Común': { name: 'Oro Común', slug: 'gold_common' },
  'Oro Único': { name: 'Oro Único', slug: 'gold_rare' },
  Especial: { name: 'Especial', slug: 'special' },
  Ícono: { name: 'Ícono', slug: 'icon' }
}

export function normalizeRarity(rareza) {
  if (rareza && typeof rareza === 'object') {
    return {
      name: rareza.name || rareza.label || 'Oro Único',
      slug: rareza.slug || 'gold_rare'
    }
  }
  if (typeof rareza === 'string' && RARITY_MAP[rareza]) {
    return RARITY_MAP[rareza]
  }
  const label = typeof rareza === 'string' && rareza.trim() ? rareza.trim() : 'Oro Único'
  return {
    name: label,
    slug: label.toLowerCase().replace(/\s+/g, '_')
  }
}

export function getCustomPosts() {
  try {
    const raw = localStorage.getItem(CUSTOM_POSTS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function buildCustomPostObject({ id, nombre, media, posicion, rareza, imagen, precio, status = 'available' }) {
  const cleanName = (nombre || '').trim() || 'Jugador sin nombre'
  const numericRating = Number(media) || 80
  const numericPrice = precio === '' || precio == null ? 0 : Number(precio) || 0
  const rarityObj = normalizeRarity(rareza)

  return {
    id: id || `custom-${Date.now()}`,
    isCustom: true,
    title: `${cleanName} (${posicion})`,
    price: numericPrice,
    image_url: imagen || '',
    status,
    seller: { username: 'Tú' },
    card: {
      player_name: cleanName,
      overall: numericRating,
      position: posicion || 'DC',
      rarity: rarityObj
    },
    // Alias por si algún filtro o vista los consulta directamente
    nombre: cleanName,
    media: numericRating,
    posicion: posicion || 'DC',
    rareza: rarityObj.name,
    imagen: imagen || '',
    precio: numericPrice,
    createdAt: new Date().toISOString()
  }
}

export function createCustomPost(data) {
  const posts = getCustomPosts()
  const newPost = buildCustomPostObject(data)
  localStorage.setItem(CUSTOM_POSTS_KEY, JSON.stringify([newPost, ...posts]))
  return newPost
}

function getPostRating(post) {
  return Number(post.card?.overall ?? post.media ?? post.rating ?? 0)
}

function getPostPrice(post) {
  return Number(post.price ?? post.precio ?? 0)
}

function getPostPosition(post) {
  return post.card?.position ?? post.posicion ?? post.position ?? ''
}

function getPostRarityName(post) {
  return post.card?.rarity?.name ?? post.rareza ?? post.rarity ?? ''
}

function matchesFilters(post, filters = {}) {
  const search = (filters.search || filters.q || '').trim().toLowerCase()
  if (search) {
    const playerName = post.card?.player_name ?? post.nombre ?? post.title ?? ''
    const haystack = `${playerName} ${post.title ?? ''} ${getPostPosition(post)} ${getPostRarityName(post)}`.toLowerCase()
    if (!haystack.includes(search)) return false
  }

  if (filters.posicion && filters.posicion !== 'all') {
    if (getPostPosition(post) !== filters.posicion) return false
  }

  if (filters.rareza && filters.rareza !== 'all') {
    if (getPostRarityName(post) !== filters.rareza) return false
  }

  if (filters.minMedia !== undefined && filters.minMedia !== '') {
    if (getPostRating(post) < Number(filters.minMedia)) return false
  }

  if (filters.maxMedia !== undefined && filters.maxMedia !== '') {
    if (getPostRating(post) > Number(filters.maxMedia)) return false
  }

  if (filters.minPrice !== undefined && filters.minPrice !== '') {
    if (getPostPrice(post) < Number(filters.minPrice)) return false
  }

  if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
    if (getPostPrice(post) > Number(filters.maxPrice)) return false
  }

  return true
}

function sortPosts(list, sort = '') {
  const copy = [...list]
  switch (sort) {
    case 'price_asc':
    case 'precio_asc':
      return copy.sort((a, b) => getPostPrice(a) - getPostPrice(b))
    case 'price_desc':
    case 'precio_desc':
      return copy.sort((a, b) => getPostPrice(b) - getPostPrice(a))
    case 'rating_desc':
    case 'media_desc':
      return copy.sort((a, b) => getPostRating(b) - getPostRating(a))
    case 'rating_asc':
    case 'media_asc':
      return copy.sort((a, b) => getPostRating(a) - getPostRating(b))
    default:
      return copy
  }
}

export function mergeStoreResponse(apiData, filters, page, limit, sort) {
  if (!apiData) return null

  const matchingCustom = getCustomPosts().filter((post) => matchesFilters(post, filters))
  const apiResults = Array.isArray(apiData.results) ? apiData.results : []

  const customIds = new Set(matchingCustom.map((p) => String(p.id)))
  const combined = [...matchingCustom, ...apiResults.filter((p) => !customIds.has(String(p.id)))]
  const sorted = sortPosts(combined, sort)

  const extraCount = matchingCustom.length
  const total = (Number(apiData.total) || apiResults.length) + extraCount
  const start = (page - 1) * limit
  const paginated = sorted.slice(start, start + limit)

  return {
    ...apiData,
    results: paginated,
    total,
    page,
    limit
  }
}