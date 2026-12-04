import { useMemo, useState } from 'react'
import { Alert, Button, Card, Col, Container, Form, Row } from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'
import PlayerCard from '../components/PlayerCard.jsx'
import { buildCustomPostObject, createCustomPost } from '../services/customPosts.js'

const POSICIONES = ['POR', 'DFC', 'LI', 'LD', 'MCD', 'MC', 'MCO', 'EI', 'ED', 'DC']
const RAREZAS = ['Bronce', 'Plata', 'Oro Común', 'Oro Único', 'Especial', 'Ícono']

export default function CreatePost() {
  const navigate = useNavigate()

  const [nombre, setNombre] = useState('')
  const [media, setMedia] = useState(82)
  const [posicion, setPosicion] = useState('DC')
  const [rareza, setRareza] = useState('Oro Único')
  const [imagen, setImagen] = useState('')
  const [imagenUrl, setImagenUrl] = useState('')
  const [precio, setPrecio] = useState('')
  const [error, setError] = useState('')

  const previewImg = imagen || imagenUrl

  const previewPost = useMemo(
    () =>
      buildCustomPostObject({
        id: 'preview',
        nombre: nombre.trim() || 'Nombre del jugador',
        media,
        posicion,
        rareza,
        imagen: previewImg.trim(),
        precio
      }),
    [nombre, media, posicion, rareza, previewImg, precio]
  )

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('Selecciona un archivo de imagen válido (JPG, PNG, WEBP, etc.).')
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      setError('La imagen debe pesar menos de 2 MB para guardarse en el navegador.')
      return
    }

    setError('')
    const reader = new FileReader()
    reader.onload = () => {
      setImagen(String(reader.result || ''))
      setImagenUrl('')
    }
    reader.readAsDataURL(file)
  }

  const handleUrlChange = (e) => {
    const value = e.target.value
    setImagenUrl(value)
    if (value.trim()) {
      setImagen('')
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    if (!nombre.trim()) {
      setError('Ingresa el nombre del jugador.')
      return
    }

    const mediaNum = Number(media)
    if (Number.isNaN(mediaNum) || mediaNum < 40 || mediaNum > 99) {
      setError('La media debe ser un número entre 40 y 99.')
      return
    }

    if (!previewImg.trim()) {
      setError('Sube una imagen o pega una URL de imagen.')
      return
    }

    setError('')
    createCustomPost({
      nombre,
      media: mediaNum,
      posicion,
      rareza,
      imagen: previewImg.trim(),
      precio
    })

    navigate('/tienda')
  }

  return (
    <Container className="py-4">
      <Row className="g-4">
        <Col lg={7}>
          <Card bg="dark" text="light" className="border-secondary">
            <Card.Body className="p-4">
              <h1 className="h3 mb-1">Crear carta personalizada</h1>
              <p className="text-secondary mb-4">
                Define el nombre, media, posición, rareza e imagen de tu carta.
              </p>

              {error && <Alert variant="danger">{error}</Alert>}

              <Form onSubmit={handleSubmit} noValidate>
                <Form.Group controlId="cardName" className="mb-3">
                  <Form.Label>Nombre del jugador</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Ej. Lautaro Martínez"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    required
                  />
                </Form.Group>

                <Row className="g-3 mb-3">
                  <Col sm={4}>
                    <Form.Group controlId="cardMedia">
                      <Form.Label>Media (40–99)</Form.Label>
                      <Form.Control
                        type="number"
                        min={40}
                        max={99}
                        value={media}
                        onChange={(e) => setMedia(e.target.value)}
                        required
                      />
                    </Form.Group>
                  </Col>

                  <Col sm={4}>
                    <Form.Group controlId="cardPosition">
                      <Form.Label>Posición</Form.Label>
                      <Form.Select value={posicion} onChange={(e) => setPosicion(e.target.value)}>
                        {POSICIONES.map((pos) => (
                          <option key={pos} value={pos}>
                            {pos}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>

                  <Col sm={4}>
                    <Form.Group controlId="cardRarity">
                      <Form.Label>Rareza</Form.Label>
                      <Form.Select value={rareza} onChange={(e) => setRareza(e.target.value)}>
                        {RAREZAS.map((rar) => (
                          <option key={rar} value={rar}>
                            {rar}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                </Row>

                <Form.Group controlId="cardImageFile" className="mb-3">
                  <Form.Label>Imagen (subir archivo)</Form.Label>
                  <Form.Control type="file" accept="image/*" onChange={handleFileChange} />
                </Form.Group>

                <Form.Group controlId="cardImageUrl" className="mb-3">
                  <Form.Label>O URL de la imagen</Form.Label>
                  <Form.Control
                    type="url"
                    placeholder="https://.../jugador.png"
                    value={imagenUrl}
                    onChange={handleUrlChange}
                  />
                </Form.Group>

                <Form.Group controlId="cardPrice" className="mb-4">
                  <Form.Label>Precio (opcional)</Form.Label>
                  <Form.Control
                    type="number"
                    min={0}
                    placeholder="Ej. 25000"
                    value={precio}
                    onChange={(e) => setPrecio(e.target.value)}
                  />
                </Form.Group>

                <Button type="submit" variant="primary" className="w-100">
                  Guardar y publicar en tienda
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={5}>
          <Card bg="dark" text="light" className="border-secondary">
            <Card.Body className="p-4 d-flex flex-column align-items-center">
              <h2 className="h5 mb-3">Vista previa</h2>
              <PlayerCard post={previewPost} preview size="md" />
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  )
}