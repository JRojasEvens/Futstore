import { normalizarRareza } from '../utils/cardTheme.js'

const CUSTOM_POSTS_KEY = 'futstore_custom_posts'

export function normalizeRarity(rareza) {
  const norm = normalizarRareza(rareza)
  return {
    name: norm.name,
    slug: norm.slug,
    color: norm.color,
  }
}

export function ensureSafePost(post) {
  if (!post || typeof post !== 'object') return null

  const cardData = post.card && typeof post.card === 'object' ? post.card : {}
  const playerName =
    cardData.player_name || post.player_name || post.nombre || post.title || 'Jugador'
  const overall = Number(cardData.overall ?? post.overall ?? post.media ?? post.rating ?? 80) || 80
  const position = cardData.position || post.position || post.posicion || 'DC'
  const rarity = normalizeRarity(cardData.rarity ?? post.rarity ?? post.rareza)
  const imageUrl = post.image_url || post.imagen || post.image || cardData.image_url || ''
  const price = Number(post.price ?? post.precio ?? 0) || 0
  const sellerObj = post.seller && typeof post.seller === 'object' ? post.seller : {}

  return {
    ...post,
    id: post.id ?? `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: post.title || `${playerName} (${position})`,
    price,
    image_url: imageUrl,
    status: post.status || 'available',
    seller: {
      id: sellerObj.id ?? 'local-user',
      username: sellerObj.username || sellerObj.name || 'Tú',
      picture: sellerObj.picture || sellerObj.avatar || '',
    },
    card: {
      ...cardData,
      player_name: playerName,
      overall,
      position,
      rarity,
    },
  }
}

export function getCustomPosts() {
  try {
    const raw = localStorage.getItem(CUSTOM_POSTS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    const cleaned = parsed.map(ensureSafePost).filter(Boolean)
    localStorage.setItem(CUSTOM_POSTS_KEY, JSON.stringify(cleaned))
    return cleaned
  } catch {
    return []
  }
}

export function buildCustomPostObject(data) {
  return ensureSafePost({
    id: data.id || `custom-${Date.now()}`,
    isCustom: true,
    nombre: data.nombre,
    media: data.media,
    posicion: data.posicion,
    rareza: data.rareza,
    imagen: data.imagen,
    precio: data.precio,
    description: data.description || data.descripcion || '',
    status: data.status || 'available',
  })
}

export function createCustomPost(data, { replacePrevious = false } = {}) {
  const newPost = buildCustomPostObject(data)
  const nextList = replacePrevious ? [newPost] : [newPost, ...getCustomPosts()]
  localStorage.setItem(CUSTOM_POSTS_KEY, JSON.stringify(nextList))
  return newPost
}

export function clearCustomPosts() {
  localStorage.removeItem(CUSTOM_POSTS_KEY)
}

export function deleteCustomPost(postId) {
  const filtered = getCustomPosts().filter((p) => String(p.id) !== String(postId))
  localStorage.setItem(CUSTOM_POSTS_KEY, JSON.stringify(filtered))
  return filtered
}

export function getCustomPostById(postId) {
  const found = getCustomPosts().find((p) => String(p.id) === String(postId))
  if (!found) return null

  const baseStat = Number(found.card?.overall ?? 75)
  const clampStat = (n) => Math.max(40, Math.min(99, n))

  return {
    ...found,
    description: found.description || 'Carta personalizada creada en FutStore.',
    seller: {
      id: found.seller?.id ?? 'local-user',
      username: found.seller?.username ?? 'Tú',
      picture: found.seller?.picture ?? '',
    },
    card: {
      ...found.card,
      club: found.card?.club || 'Personalizado',
      nation: found.card?.nation || '—',
      stats: found.card?.stats || {
        pac: clampStat(baseStat),
        sho: clampStat(baseStat - 2),
        pas: clampStat(baseStat - 3),
        dri: clampStat(baseStat),
        def: clampStat(baseStat - 20),
        phy: clampStat(baseStat - 5),
      },
    },
  }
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
  return normalizeRarity(post.card?.rarity ?? post.rareza ?? post.rarity).name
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
    const filtroNorm = normalizeRarity(filters.rareza).name
    if (getPostRarityName(post) !== filtroNorm) return false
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
  const apiResults = (Array.isArray(apiData.results) ? apiData.results : [])
    .map(ensureSafePost)
    .filter(Boolean)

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
    limit,
  }
}