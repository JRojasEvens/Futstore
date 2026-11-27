import { Container } from 'react-bootstrap'
import { isMockMode } from '../services/index.js'

export default function Footer() {
  return (
    <footer className="app-footer">
      <Container className="d-flex flex-column flex-md-row justify-content-between gap-1">
        <span>FutStore · Marketplace de cartas virtuales</span>
        <span>
          Proyecto Desafío Latam · {isMockMode ? 'Modo demostración (datos locales)' : 'Conectado a la API'}
        </span>
      </Container>
    </footer>
  )
}
