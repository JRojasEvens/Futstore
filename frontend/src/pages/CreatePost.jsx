import { useState } from 'react'
import { Alert, Button, Col, Form, Row } from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'
import PlayerCard from '../components/PlayerCard.jsx'
import useToast from '../hooks/useToast.js'
import { createCustomPost } from '../services/customPosts.js'
import { POSITIONS, RARITIES } from '../utils/constants.js'

const INITIAL_FORM = {
  nombre: '',
  media: 85,
  posicion: 'DC',
  rareza: RARITIES[0]?.name || 'Común',
  precio: 10000,
  imagen: '',
  descripcion: '',
}

export default function CreatePost() {
  const navigate = useNavigate()
  const { notify } = useToast()
  const [form, setForm] = useState(INITIAL_FORM)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({
      ...prev,
      [name]: name === 'media' || name === 'precio' ? Number(value) : value,
    }))
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, imagen: reader.result }))
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')

    if (!form.nombre.trim()) {
      setError('Ingresa el nombre del jugador.')
      return
    }

    setSubmitting(true)
    try {
      createCustomPost(
        {
          ...form,
          nombre: form.nombre.trim(),
          media: Number(form.media) || 80,
          precio: Number(form.precio) || 0,
        },
        { replacePrevious: true }
      )
      notify('Carta publicada y anteriores limpiadas')
      navigate('/tienda')
    } catch {
      setError('No se pudo guardar la carta personalizada.')
    } finally {
      setSubmitting(false)
    }
  }

  const previewPost = {
    id: 'preview-card',
    title: `${form.nombre || 'Jugador'} (${form.posicion})`,
    price: Number(form.precio) || 0,
    image_url: form.imagen,
    status: 'available',
    seller: { username: 'Tú' },
    card: {
      player_name: form.nombre || 'Jugador',
      overall: Number(form.media) || 80,
      position: form.posicion,
      rarity: { name: form.rareza },
    },
  }

  return (
    <Row className="g-4 py-4">
      <Col lg={7}>
        <div className="form-panel">
          <h1 className="h3 mb-3">Crear carta personalizada</h1>
          {error && <Alert variant="danger">{error}</Alert>}

          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3" controlId="cardNombre">
              <Form.Label>Nombre del jugador</Form.Label>
              <Form.Control
                type="text"
                name="nombre"
                value={form.nombre}
                onChange={handleChange}
                placeholder="Ej. Alexis Sánchez"
              />
            </Form.Group>

            <Row className="g-3 mb-3">
              <Col sm={4}>
                <Form.Group controlId="cardMedia">
                  <Form.Label>Media (OVR)</Form.Label>
                  <Form.Control
                    type="number"
                    name="media"
                    min={40}
                    max={99}
                    value={form.media}
                    onChange={handleChange}
                  />
                </Form.Group>
              </Col>

              <Col sm={4}>
                <Form.Group controlId="cardPosicion">
                  <Form.Label>Posición</Form.Label>
                  <Form.Select name="posicion" value={form.posicion} onChange={handleChange}>
                    {POSITIONS.map((pos) => (
                      <option key={pos} value={pos}>
                        {pos}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>

              <Col sm={4}>
                <Form.Group controlId="cardRareza">
                  <Form.Label>Rareza</Form.Label>
                  <Form.Select name="rareza" value={form.rareza} onChange={handleChange}>
                    {RARITIES.map((rarity) => (
                      <option key={rarity.id ?? rarity.name} value={rarity.name}>
                        {rarity.name}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>

            <Row className="g-3 mb-3">
              <Col sm={6}>
                <Form.Group controlId="cardPrecio">
                  <Form.Label>Precio (monedas)</Form.Label>
                  <Form.Control
                    type="number"
                    name="precio"
                    min={0}
                    step={100}
                    value={form.precio}
                    onChange={handleChange}
                  />
                </Form.Group>
              </Col>

              <Col sm={6}>
                <Form.Group controlId="cardImagenArchivo">
                  <Form.Label>Subir imagen</Form.Label>
                  <Form.Control type="file" accept="image/*" onChange={handleFileChange} />
                </Form.Group>
              </Col>
            </Row>

            <Form.Group className="mb-3" controlId="cardImagenUrl">
              <Form.Label>O URL de imagen</Form.Label>
              <Form.Control
                type="text"
                name="imagen"
                value={form.imagen}
                onChange={handleChange}
                placeholder="https://..."
              />
            </Form.Group>

            <Form.Group className="mb-4" controlId="cardDescripcion">
              <Form.Label>Descripción</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                name="descripcion"
                value={form.descripcion}
                onChange={handleChange}
                placeholder="Detalles de la carta..."
              />
            </Form.Group>

            <div className="d-flex gap-2">
              <Button type="submit" variant="primary" disabled={submitting}>
                {submitting ? 'Publicando…' : 'Publicar carta'}
              </Button>
              <Button
                type="button"
                variant="outline-secondary"
                onClick={() => setForm(INITIAL_FORM)}
              >
                Limpiar formulario
              </Button>
            </div>
          </Form>
        </div>
      </Col>

      <Col lg={5}>
        <div className="preview-card">
          <h2 className="h6 text-secondary mb-2 text-center">Vista previa</h2>
          <PlayerCard post={previewPost} preview size="lg" />
        </div>
      </Col>
    </Row>
  )
}