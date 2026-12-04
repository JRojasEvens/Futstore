JavaScript
import { useMemo, useState } from 'react'
import { Alert, Button } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import EditPostModal from '../components/EditPostModal.jsx'
import Loader from '../components/Loader.jsx'
import PostGrid from '../components/PostGrid.jsx'
import useToast from '../hooks/useToast.js'
import useFetch from '../hooks/useFetch.js'
import { api, getErrorMessage } from '../services/index.js'
import { deleteCustomPost, getCustomPosts } from '../services/customPosts.js'

export default function MyPosts() {
  const { notify } = useToast()
  const { data: apiPosts, loading, error, reload } = useFetch(() => api.getMyPosts(), [])
  const [customVersion, setCustomVersion] = useState(0)
  const [editing, setEditing] = useState(null)

  const posts = useMemo(() => {
    const custom = getCustomPosts()
    const base = Array.isArray(apiPosts) ? apiPosts : []
    const customIds = new Set(custom.map((p) => String(p.id)))
    return [...custom, ...base.filter((p) => !customIds.has(String(p.id)))]
  }, [apiPosts, customVersion])

  const remove = async (post) => {
    if (!window.confirm(`¿Eliminar la publicación "${post.title}"?`)) return
    try {
      if (post.isCustom || String(post.id).startsWith('custom-')) {
        deleteCustomPost(post.id)
        setCustomVersion((v) => v + 1)
      } else {
        await api.deletePost(post.id)
        reload()
      }
      notify('Publicación eliminada', 'secondary')
    } catch (err) {
      notify(getErrorMessage(err), 'danger')
    }
  }

  if (loading) return <Loader label="Cargando tus publicaciones…" />
  if (error) return <Alert variant="danger">{getErrorMessage(error)}</Alert>

  return (
    <>
      <PostGrid
        posts={posts}
        empty={{ title: 'Aún no tienes publicaciones', text: 'Publica una carta y empieza a vender.' }}
        renderActions={(post) => (
          <>
            {!post.isCustom && !String(post.id).startsWith('custom-') && (
              <Button variant="link" size="sm" onClick={() => setEditing(post)}>Editar</Button>
            )}
            <Button variant="link" size="sm" onClick={() => remove(post)}>Eliminar</Button>
          </>
        )}
      />
      {!posts.length && (
        <div className="text-center mt-3">
          <Button as={Link} to="/publicar" variant="primary">Publicar carta</Button>
        </div>
      )}
      {editing && (
        <EditPostModal
          post={editing}
          onHide={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            notify('Publicación actualizada')
            reload()
          }}
        />
      )}
    </>
  )
}