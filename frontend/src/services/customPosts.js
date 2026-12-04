const CUSTOM_POSTS_KEY = 'futstore_custom_posts'

export function getCustomPosts() {
  try {
    const raw = localStorage.getItem(CUSTOM_POSTS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function createCustomPost({ nombre, media, posicion, rareza, imagen, precio }) {
  const posts = getCustomPosts()
  const numericRating = Number(media) || 80
  const numericPrice = precio === '' || precio == null ? 0 : Number(precio)

  const newPost = {
    id: `custom-${Date.now()}`,
    isCustom: true,
    // Campos habituales para carta / publicación
    nombre: nombre.trim(),
    title: nombre.trim(),
    playerName: nombre.trim(),
    media: numericRating,
    rating: numericRating,
    posicion,
    position: posicion,
    rareza,
    rarity: rareza,
    imagen,
    image: imagen,
    precio: numericPrice,
    price: numericPrice,
    createdAt: new Date().toISOString()
  }

  localStorage.setItem(CUSTOM_POSTS_KEY, JSON.stringify([newPost, ...posts]))
  return newPost
}

function matchesFilters(post, filters = {}) {
  const search = (filters.search || filters.q || '').trim().toLowerCase()
  if (search) {
    const haystack = `${post.nombre ?? ''} ${post.title ?? ''} ${post.posicion ?? ''} ${post.rareza ?? ''}`.toLowerCase()
    if (!haystack.includes(search)) return false
  }

  if (filters.posicion && filters.posicion !== 'all') {
    if ((post.posicion || post.position) !== filters.posicion) return false
  }

  if (filters.rareza && filters.rareza !== 'all') {
    if ((post.rareza || post.rarity) !== filters.rareza) return false
  }

  if (filters.minMedia !== undefined && filters.minMedia !== '') {
    if (Number(post.media ?? post.rating ?? 0) < Number(filters.minMedia)) return false
  }

  if (filters.maxMedia !== undefined && filters.maxMedia !== '') {
    if (Number(post.media ?? post.rating ?? 0) > Number(filters.maxMedia)) return false
  }

  if (filters.minPrice !== undefined && filters.minPrice !== '') {
    if (Number(post.precio ?? post.price ?? 0) < Number(filters.minPrice)) return false
  }

  if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
    if (Number(post.precio ?? post.price ?? 0) > Number(filters.maxPrice)) return false
  }

  return true
}

function sortPosts(list, sort = '') {
  const copy = [...list]
  switch (sort) {
    case 'price_asc':
    case 'precio_asc':
      return copy.sort((a, b) => Number(a.precio ?? a.price ?? 0) - Number(b.precio ?? b.price ?? 0))
    case 'price_desc':
    case 'precio_desc':
      return copy.sort((a, b) => Number(b.precio ?? b.price ?? 0) - Number(a.precio ?? a.price ?? 0))
    case 'rating_desc':
    case 'media_desc':
      return copy.sort((a, b) => Number(b.media ?? b.rating ?? 0) - Number(a.media ?? a.rating ?? 0))
    case 'rating_asc':
    case 'media_asc':
      return copy.sort((a, b) => Number(a.media ?? a.rating ?? 0) - Number(b.media ?? b.rating ?? 0))
    default:
      return copy
  }
}

export function mergeStoreResponse(apiData, filters, page, limit, sort) {
  if (!apiData) return null

  const matchingCustom = getCustomPosts().filter((post) => matchesFilters(post, filters))
  const apiResults = Array.isArray(apiData.results) ? apiData.results : []

  // Evita duplicados si el backend ya devolvió el mismo id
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