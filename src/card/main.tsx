import { createRoot } from 'react-dom/client'
import { Card } from './Card'
import { dress } from './dress'
import './card.css'

dress({})
createRoot(document.getElementById('root')!).render(<Card />)
