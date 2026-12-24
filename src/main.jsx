import { createRoot } from 'react-dom/client'
import '@fontsource/anton/latin.css'
import '@fontsource-variable/archivo/wght.css'
import './index.css'
import Closing from './Closing'
import ClothesRail from './ClothesRail'
import Collection from './Collection'
import Fashion from './Fashion'
import Hero from './Hero'
import Outfit from './Outfit'
import Shoes from './Shoes'
import Sidebar from './Sidebar'
import { hoodies, pants } from './products'

createRoot(document.getElementById('root')).render(
  <>
    <Sidebar />
    <main>
      <Hero />
      <Collection />
      <ClothesRail id="hoodie" kind="Hoodie" title="One color is enough" items={hoodies} />
      <ClothesRail id="celana" kind="Cargos" title="Cargos, kept simple" items={pants} className="bg-steel [--veil:var(--color-steel)]" />
      <Shoes />
      <Fashion />
      <Outfit />
      <Closing />
    </main>
  </>,
)
